"""Find a text source for every book in the catalog, for the in-depth analysis pages.

Runs in the GitHub Action `book-analysis` (the Claude cloud workspace cannot reach these hosts).

  * Public domain books (published 1930 or earlier): a Project Gutenberg ebook. Taken from the enrichment run
    (Wikidata / Open Library) when it found one, otherwise matched by title and author in Gutenberg's catalog.
  * Every other book, and public domain books Gutenberg doesn't have: a HathiTrust volume, matched by ISBN or by
    title and author in the monthly Hathifile. Its Extracted Features (per-page word counts, no text) feed
    scripts/analyze_features.py.

Writes data/book-analysis/sources.json: {slug: {"gutenberg": id} | {"htid": id, "how": "isbn"|"title", ...}}.
Hand fixes go in data/book-analysis/source-overrides.json ({slug: {"gutenberg": id} | {"htid": "..."} | {"none": true}}).

    python scripts/find_sources.py
"""

from __future__ import annotations

import csv
import gzip
import io
import json
import re
import sys
import time
import unicodedata
import urllib.request
from difflib import SequenceMatcher
from pathlib import Path

from book_slugs import load_books, public_domain_year

ROOT = Path(__file__).resolve().parent.parent
ENRICH = ROOT / "src" / "data" / "book-enrichment.json"
OUT = ROOT / "data" / "book-analysis" / "sources.json"
OVERRIDES = ROOT / "data" / "book-analysis" / "source-overrides.json"
HAND = ROOT / "data" / "book-analysis" / "texts.json"

UA = {"User-Agent": "ReadUpstream-analysis/1.0 (book club reference pages; contact via github.com/Read-Upstream)"}
PG_CATALOG = "https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz"
HATHI_LIST = "https://www.hathitrust.org/files/hathifiles/hathi_file_list.json"
HATHI_FIELDS = "https://www.hathitrust.org/files/hathifiles/hathi_field_list.txt"

PD_YEAR = public_domain_year()


def get(url: str, timeout: int = 120) -> bytes:
    last = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(3 * (attempt + 1))
    raise RuntimeError(f"could not download {url}: {last}")


def norm_title(t: str) -> str:
    t = re.sub(r"['’‘`]", "", t)
    t = re.sub(r"\s*\([^)]*\)", "", t)  # "The Alchemist (O Alquimista)"
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()
    t = re.split(r"\s/\s|\s*[:;\[\n\r]|\s*,? or,? ", t)[0]
    t = t.replace("&", " and ")
    t = re.sub(r"[^a-z0-9 ]+", " ", t)
    t = re.sub(r"^(the|a|an) ", "", t.strip())
    return re.sub(r"\s+", " ", t).strip()


def title_keys(t: str) -> set[str]:
    """A catalog title and its shorter forms: 'Charlottes web. Pictures by Garth Williams' also as 'charlottes web';
    'Walden, and On the Duty of Civil Disobedience' also as 'walden'."""
    keys = {norm_title(t)}
    head = re.split(r"\s/\s|\n", t)[0]
    for m in re.finditer(r"\.\s+(?=[A-Z])|,\s", head):
        k = norm_title(head[: m.start()])
        if len(k) >= 3:
            keys.add(k)
    keys.discard("")
    return keys


SUFFIX = {"jr", "sr", "ii", "iii", "phd", "md"}


def last_name(author: str) -> str:
    a = unicodedata.normalize("NFKD", author).encode("ascii", "ignore").decode().lower()
    a = re.split(r",| and | & |;", a)[0]
    parts = [p for p in re.sub(r"[^a-z ]+", " ", a).split() if p not in SUFFIX]
    return parts[-1] if parts else ""


def author_matches(ours: str, theirs: str) -> bool:
    """theirs is a catalog main entry like 'Montgomery, L. M. (Lucy Maud), 1874-1942'."""
    mine = last_name(ours)
    if not mine:
        return False
    t = unicodedata.normalize("NFKD", theirs).encode("ascii", "ignore").decode().lower()
    surnames = [re.sub(r"[^a-z ]+", " ", x.split(",")[0]).split() for x in re.split(r";|\|", t) if x.strip()]
    for s in surnames:
        for cand in s:
            if len(cand) > 2 and (cand == mine or SequenceMatcher(None, cand, mine).ratio() >= 0.8):
                return True
    return False


def isbn13(s: str) -> str | None:
    d = re.sub(r"[^0-9Xx]", "", s or "").upper()
    if re.fullmatch(r"97[89]\d{10}", d):
        return d
    if re.fullmatch(r"\d{9}[\dX]", d):
        core = "978" + d[:9]
        tot = sum(int(c) * (1 if i % 2 == 0 else 3) for i, c in enumerate(core))
        return core + str((10 - tot % 10) % 10)
    return None


# ---------- Project Gutenberg ----------

def gutenberg_catalog() -> dict[str, list[dict]]:
    raw = gzip.decompress(get(PG_CATALOG))
    rows = csv.DictReader(io.StringIO(raw.decode("utf-8", errors="replace")))
    by_title: dict[str, list[dict]] = {}
    for r in rows:
        if r.get("Type") != "Text":
            continue
        langs = (r.get("Language") or "").split(";")
        if "en" not in [x.strip() for x in langs]:
            continue
        for key in title_keys(r.get("Title") or ""):
            by_title.setdefault(key, []).append({"id": int(r["Text#"]), "authors": r.get("Authors") or "", "title": r.get("Title") or ""})
    return by_title


def find_gutenberg(b: dict, cat: dict[str, list[dict]]) -> dict | None:
    rows = {r["id"]: r for r in cat.get(norm_title(b["t"]), []) if author_matches(b["a"], r["authors"])}.values()
    rows = list(rows)
    if not rows:
        return None
    rows.sort(key=lambda r: r["id"])  # the oldest transcription is usually the complete, canonical one
    return {"gutenberg": rows[0]["id"], "how": "title", "matched": rows[0]["title"].split("\n")[0][:120]}


# ---------- HathiTrust ----------

MULTI = re.compile(r"\b(v|vol|pt|bd|t|no)\.?\s*\d", re.I)


def hathifile_url() -> str:
    files = json.loads(get(HATHI_LIST))
    full = sorted((f for f in files if f.get("full") and f["filename"].startswith("hathi_full_")), key=lambda f: f["filename"])
    if not full:
        raise RuntimeError("no hathi_full file listed")
    f = full[-1]
    return f.get("url") or f"https://www.hathitrust.org/files/hathifiles/{f['filename']}"


def scan_hathifile(want_titles: dict[str, list[dict]], want_isbns: dict[str, list[dict]]) -> dict[str, list[dict]]:
    """Stream the Hathifile once; collect candidate volumes per slug."""
    fields = get(HATHI_FIELDS).decode().strip().split("\t")
    ix = {name: i for i, name in enumerate(fields)}
    print(f"Hathifile fields: {fields}", flush=True)
    url = hathifile_url()
    print(f"Scanning {url}", flush=True)
    cands: dict[str, list[dict]] = {}
    req = urllib.request.Request(url, headers=UA)
    n = 0
    with urllib.request.urlopen(req, timeout=600) as r, gzip.open(r, "rt", encoding="utf-8", errors="replace") as fh:
        for line in fh:
            n += 1
            if n % 2_000_000 == 0:
                print(f"  {n:,} rows", flush=True)
            row = line.rstrip("\n").split("\t")
            if len(row) < len(fields):
                continue
            title = row[ix["title"]]
            try:
                isbns = [isbn13(x) for x in row[ix["isbn"]].split(",") if x.strip()]
            except Exception:  # noqa: BLE001
                isbns = []
            hits: list[tuple[dict, str]] = []
            for key in title_keys(title):
                for b in want_titles.get(key, []):
                    hits.append((b, "title"))
            for i13 in isbns:
                for b in want_isbns.get(i13 or "", []):
                    hits.append((b, "isbn"))
            if not hits:
                continue
            fmt = row[ix["bib_fmt"]] if "bib_fmt" in ix else "BK"
            if fmt != "BK":
                continue
            desc = row[ix["description"]]
            author = row[ix["author"]] if "author" in ix else ""
            lang = row[ix["lang"]] if "lang" in ix else ""
            year = row[ix["rights_date_used"]] if "rights_date_used" in ix else ""
            for b, how in hits:
                if how == "title" and not author_matches(b["a"], author):
                    continue
                cands.setdefault(b["slug"], []).append({
                    "htid": row[ix["htid"]], "how": how, "title": title[:120], "author": author[:80],
                    "lang": lang, "year": int(year) if year.isdigit() and year != "9999" else None,
                    "multi": bool(desc and MULTI.search(desc)), "desc": desc[:40],
                })
    print(f"  {n:,} rows scanned, candidates for {len(cands)} books", flush=True)
    return cands


def rank(b: dict, c: dict) -> tuple:
    y = b.get("y")
    after = c["year"] is not None and (y is None or c["year"] >= y)
    near = abs((c["year"] or 3000) - (y or 1950))
    return (
        c["multi"],                      # single volumes first
        c["lang"] not in ("eng", ""),    # English editions first
        c["how"] != "isbn",              # the edition clubs buy
        not after,                       # not an earlier, different work with the same title
        near if c["how"] != "isbn" else 0,  # close to first publication
    )


def main() -> None:
    books = load_books()
    enrich = json.loads(ENRICH.read_text()) if ENRICH.exists() else {}
    overrides = json.loads(OVERRIDES.read_text()) if OVERRIDES.exists() else {}
    overrides.pop("$comment", None)
    hand = {t["slug"]: t for t in json.loads(HAND.read_text())["texts"]}
    out: dict[str, dict] = {}

    # 1. Gutenberg for public domain books
    cat = gutenberg_catalog()
    print(f"Gutenberg catalog: {sum(len(v) for v in cat.values()):,} English texts", flush=True)
    for b in books:
        s = b["slug"]
        if s in overrides:
            continue
        if s in hand:
            out[s] = {"gutenberg": hand[s]["gutenberg"], "how": "hand"}
            continue
        if (b.get("y") or 9999) > PD_YEAR:
            continue
        e = enrich.get(str(b["id"]), {})
        g = e.get("gutenberg") or e.get("olGutenberg")
        if g:
            out[s] = {"gutenberg": int(g), "how": "wikidata" if e.get("gutenberg") else "openlibrary"}
            continue
        hit = find_gutenberg(b, cat)
        if hit:
            out[s] = hit
    print(f"Gutenberg: {len(out)} books", flush=True)
    pd_missing = [f"{b['t']} ({b['a']})" for b in books if (b.get("y") or 9999) <= PD_YEAR and b["slug"] not in out]
    print(f"Public domain, no Gutenberg match ({len(pd_missing)}): " + "; ".join(pd_missing), flush=True)

    # 2. HathiTrust for the rest
    want_titles: dict[str, list[dict]] = {}
    want_isbns: dict[str, list[dict]] = {}
    for b in books:
        if b["slug"] in out or b["slug"] in overrides:
            continue
        want_titles.setdefault(norm_title(b["t"]), []).append(b)
        i13 = isbn13(b.get("isbn") or "")
        if i13:
            want_isbns.setdefault(i13, []).append(b)
    cands = scan_hathifile(want_titles, want_isbns)
    by_slug = {b["slug"]: b for b in books}
    # a volume belongs to one book: when two books match the same scan (March Book One and Two), neither gets it
    claims: dict[str, int] = {}
    for cs in cands.values():
        for h in {c["htid"] for c in cs}:
            claims[h] = claims.get(h, 0) + 1
    for s, cs in cands.items():
        b = by_slug[s]
        uniq = [c for c in {c["htid"]: c for c in cs}.values() if claims[c["htid"]] == 1]
        if not uniq:
            continue
        ranked = sorted(uniq, key=lambda c: rank(b, c))
        best = ranked[0]
        out[s] = {"htid": best["htid"], "how": best["how"], "matched": best["title"], "year": best["year"],
                  "alternates": [c["htid"] for c in ranked[1:4]]}

    for s, o in overrides.items():
        if not o.get("none"):
            out[s] = {**o, "how": "override"}

    missing = [b["slug"] for b in books if b["slug"] not in out]
    OUT.write_text(json.dumps(dict(sorted(out.items())), indent=1, ensure_ascii=False) + "\n")
    g = sum(1 for v in out.values() if "gutenberg" in v)
    h = sum(1 for v in out.values() if "htid" in v)
    print(f"sources.json: {g} Gutenberg, {h} HathiTrust, {len(missing)} with no source")
    print("No source: " + ", ".join(missing[:200]))


if __name__ == "__main__":
    sys.exit(main())
