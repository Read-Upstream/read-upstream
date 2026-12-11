"""Direct links to each catalog book's own page on Goodreads, Amazon, StoryGraph and LibraryThing.

Runs in the GitHub Action `store-links` (the Claude cloud workspace cannot reach these services). Writes
src/data/store-links.json, keyed by book slug (the /books/[slug] slug, see scripts/book_slugs.py).

Only open data is read, never the stores themselves (their robots rules forbid crawling search pages):
  1. Wikidata (CC0), for books matched in src/data/book-enrichment.json (`wd`):
     P2969 Goodreads edition ID, P1085 LibraryThing work ID, P5749 Amazon ASIN, and any StoryGraph property.
  2. Open Library, for the book's work (`olWork`, else a title + author search): its editions. We pick one
     English print edition (the catalog's ISBN if it has one, else the one with the most identifiers) and keep its
     ISBN and its Goodreads and Amazon ids, filling a missing Goodreads or LibraryThing id from other editions.
  Books clubs added that are on no list come from readupstream.org/api/book-queue and are looked up the same way.
  3. data/store-links/overrides.json: hand fixes, which always win. A field set to null removes it.
     {"<slug>": {"goodreads": "12345", "storygraph": "<uuid>", "librarything": "678", "asin": "B0...", "isbn13": "978..."}}

The site builds the URLs (src/lib/store-links.ts). A book with no ID for a site gets the next best thing:
an ISBN link that the site redirects to the book's page (Goodreads, LibraryThing, Amazon), else a search.

    python scripts/find_store_links.py               # books not looked up yet (no "checked" date), plus overrides
    python scripts/find_store_links.py --all         # look every book up again
    python scripts/find_store_links.py the-hobbit    # some slugs
"""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from book_slugs import load_books  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
ENRICH = ROOT / "src" / "data" / "book-enrichment.json"
OUT = ROOT / "src" / "data" / "store-links.json"
OVERRIDES = ROOT / "data" / "store-links" / "overrides.json"
UA = "ReadUpstream-store-links/1.0 (https://readupstream.org; open source book club tools)"
SPARQL = "https://query.wikidata.org/sparql"
FIELDS = ("isbn13", "isbn10", "asin", "goodreads", "storygraph", "librarything")


def get(url: str, params: dict | None = None, tries: int = 4):
    if params:
        url = f"{url}?{urllib.parse.urlencode(params)}"
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read().decode())
        except Exception as e:  # noqa: BLE001
            if getattr(e, "code", None) == 404:
                return None
            time.sleep(3 * (i + 1))
    return None


def sparql(q: str):
    body = urllib.parse.urlencode({"query": q}).encode()
    for i in range(4):
        try:
            req = urllib.request.Request(SPARQL, data=body, headers={"User-Agent": UA, "Accept": "application/sparql-results+json"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.loads(r.read().decode())["results"]["bindings"]
        except Exception:  # noqa: BLE001
            time.sleep(10 * (i + 1))
    return []


def isbn10_of(isbn13: str) -> str | None:
    if not (len(isbn13) == 13 and isbn13.startswith("978") and isbn13.isdigit()):
        return None
    core = isbn13[3:12]
    s = sum((10 - i) * int(d) for i, d in enumerate(core))
    check = (11 - s % 11) % 11
    return core + ("X" if check == 10 else str(check))


def isbn13_of(isbn10: str) -> str | None:
    if not re.fullmatch(r"\d{9}[\dX]", isbn10):
        return None
    core = "978" + isbn10[:9]
    s = sum((1 if i % 2 == 0 else 3) * int(d) for i, d in enumerate(core))
    return core + str((10 - s % 10) % 10)


def clean_isbn(s: str | None) -> str | None:
    s = re.sub(r"[^0-9X]", "", (s or "").upper())
    return s if len(s) in (10, 13) else None


# ---------- Wikidata ----------


def storygraph_props() -> list[str]:
    """Any Wikidata property whose URL formatter points at StoryGraph (none existed in Dec 2026)."""
    rows = sparql('SELECT ?p WHERE { ?p wdt:P1630 ?f . FILTER(CONTAINS(STR(?f), "thestorygraph.com/books")) }')
    return [r["p"]["value"].rsplit("/", 1)[-1] for r in rows]


def wd_ids(qids: list[str]) -> dict[str, dict]:
    sg = storygraph_props()
    out: dict[str, dict] = {}
    props = {"P2969": "goodreads", "P1085": "librarything", "P5749": "asin", **{p: "storygraph" for p in sg}}
    for i in range(0, len(qids), 150):
        batch = qids[i : i + 150]
        values = " ".join(f"wd:{q}" for q in batch)
        unions = " UNION ".join(f"{{ ?item wdt:{p} ?v . BIND(\"{p}\" AS ?p) }}" for p in props)
        rows = sparql(f"SELECT ?item ?p ?v WHERE {{ VALUES ?item {{ {values} }} {unions} }}")
        for r in rows:
            q = r["item"]["value"].rsplit("/", 1)[-1]
            field = props[r["p"]["value"]]
            out.setdefault(q, {}).setdefault(field, r["v"]["value"])
        time.sleep(1)
    return out


# ---------- Open Library ----------


def surnames(a: str) -> list[str]:
    out = []
    for part in re.split(r",| and | with | & ", a.lower()):
        words = re.sub(r"[^a-z ]", " ", part).split()
        if words:
            out.append(words[-1])
    return out


def ol_work_by_search(b: dict) -> str | None:
    r = get("https://openlibrary.org/search.json", {"title": b["t"], "author": b["a"], "fields": "key,author_name", "limit": 5})
    for d in (r or {}).get("docs", []):
        names = " ".join(d.get("author_name") or []).lower()
        if any(s in names for s in surnames(b["a"])):
            return d["key"].rsplit("/", 1)[-1]
    return None


def editions(work: str) -> list[dict]:
    """Up to 1,000 editions of a work, English (or unknown language) only."""
    out: list[dict] = []
    for offset in range(0, 1000, 200):
        r = get(f"https://openlibrary.org/works/{work}/editions.json", {"limit": 200, "offset": offset})
        page = (r or {}).get("entries", [])
        out += page
        if len(page) < 200:
            break
        time.sleep(0.3)
    english = []
    for e in out:
        langs = [l.get("key", "") for l in e.get("languages") or []]
        if not langs or "/languages/eng" in langs:
            english.append(e)
    return english


def isbns_of(e: dict) -> list[str]:
    return [i for i in (clean_isbn(x) for x in (e.get("isbn_13") or []) + (e.get("isbn_10") or [])) if i]


def pick(eds: list[dict], isbn: str | None) -> dict:
    """ISBN and store ids, preferring one print edition that has them all, then filling gaps from any edition."""
    def ebook(e):
        fmt = (e.get("physical_format") or "").lower()
        return any(w in fmt for w in ("ebook", "audio", "cd", "kindle", "mp3"))

    def score(e):
        ids = e.get("identifiers") or {}
        return 3 * bool(ids.get("goodreads")) + 3 * bool(isbns_of(e)) + bool(ids.get("librarything")) + bool(ids.get("amazon")) - 4 * ebook(e)

    best = None
    if isbn:
        want = {isbn, isbn13_of(isbn), isbn10_of(isbn)}
        best = next((e for e in eds if want & set(isbns_of(e))), None)
    if best is None and eds:
        best = max(eds, key=score)
    rec: dict = {}
    order = ([best] if best else []) + sorted(eds, key=score, reverse=True)
    for e in order:
        ids = e.get("identifiers") or {}
        if "isbn" not in rec and isbns_of(e) and not ebook(e):
            rec["isbn"] = next((i for i in isbns_of(e) if len(i) == 13), isbns_of(e)[0])
            # Amazon and Goodreads ids from the same edition as the ISBN, when it has them.
            for key, field in (("goodreads", "goodreads"), ("amazon", "asin")):
                if ids.get(key) and field not in rec:
                    rec[field] = ids[key][0]
        for key, field in (("goodreads", "goodreads"), ("librarything", "librarything")):
            if ids.get(key) and field not in rec:
                rec[field] = ids[key][0]
    return rec


# ---------- Main ----------


def asin_from(url: str | None) -> str | None:
    m = re.search(r"/dp/([A-Z0-9]{10})", url or "")
    return m.group(1) if m else None


def club_books() -> list[dict]:
    """Books clubs added that are on no list, from the live book queue (src/lib/book-queue.ts)."""
    r = get("https://readupstream.org/api/book-queue", {"limit": 1})
    return [{"slug": x["slug"], "t": x["title"], "a": x["author"], "id": None} for x in (r or {}).get("clubs", []) if not x.get("lists")]


def main(argv: list[str]):
    books = load_books()
    known = {b["slug"] for b in books}
    books += [b for b in club_books() if b["slug"] not in known]
    enrich = json.loads(ENRICH.read_text()) if ENRICH.exists() else {}
    overrides = json.loads(OVERRIDES.read_text()) if OVERRIDES.exists() else {}
    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    have = old.get("books", {})
    every = "--all" in argv
    only = {a for a in argv if not a.startswith("--")}
    todo = [b for b in books if b["slug"] in only] if only else [b for b in books if every or not have.get(b["slug"], {}).get("checked")]
    print(f"{len(todo)} books to look up")

    qids = sorted({enrich.get(str(b["id"]), {}).get("wd") for b in todo} - {None})
    wd = wd_ids(qids) if qids else {}
    print(f"Wikidata: ids for {len(wd)} of {len(qids)} matched books")

    for n, b in enumerate(todo):
        e = enrich.get(str(b["id"]), {})
        rec: dict = {}
        isbn = clean_isbn(b.get("isbn"))
        w = wd.get(e.get("wd") or "", {})
        rec.update(w)
        work = e.get("olWork") or ol_work_by_search(b)
        if work:
            got = pick(editions(work), isbn)
            if not isbn:
                isbn = got.pop("isbn", None)
            for k, v in got.items():
                if k != "isbn":
                    rec.setdefault(k, v)
        if isbn:
            rec["isbn13"] = isbn if len(isbn) == 13 else isbn13_of(isbn)
            rec["isbn10"] = isbn if len(isbn) == 10 else isbn10_of(isbn)
        asin = asin_from(b.get("amz"))
        if asin:
            rec["asin"] = asin
        rec = {k: str(v) for k, v in rec.items() if k in FIELDS and v}
        rec["checked"] = time.strftime("%Y-%m-%d")
        have[b["slug"]] = rec
        if n % 100 == 0:
            print(f"  {n}/{len(todo)} {b['slug']}: {rec}")
        time.sleep(0.4)

    for slug, fix in overrides.items():
        if slug.startswith("_"):
            continue
        rec = dict(have.get(slug, {}))
        for k, v in fix.items():
            if k in FIELDS:
                if v is None:
                    rec.pop(k, None)
                else:
                    rec[k] = str(v)
        have[slug] = rec

    have = {k: have[k] for k in sorted(have)}
    counts = {f: sum(1 for r in have.values() if r.get(f)) for f in FIELDS}
    out = {
        "_about": "Direct store IDs per book slug, from Wikidata and Open Library (scripts/find_store_links.py). "
        "URLs are built in src/lib/store-links.ts. Hand fixes: data/store-links/overrides.json.",
        "updated": time.strftime("%Y-%m-%d"),
        "counts": {"books": len(have), **counts},
        "books": have,
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=0, separators=(",", ":")) + "\n")
    print(json.dumps(out["counts"]))


if __name__ == "__main__":
    main(sys.argv[1:])
