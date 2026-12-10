"""Enrichment for Read Upstream book pages: Wikidata (CC0) and Open Library facts for every book on a list.

Runs in the GitHub Action `book-enrichment` (the Claude cloud workspace cannot reach these services).
Writes src/data/book-enrichment.json, keyed by book id. Only facts are kept (ids, years, page counts,
places, prizes, adaptations, genres), never descriptions or other text from either source.

Matching: Wikidata by exact English title + author surname (SPARQL, batches of 40 titles), falling back to
the search API; Open Library by title + author search. A match is kept only when the author surname matches.
Hand corrections go in data/enrichment/overrides.json: {"<book id>": {"wd": "Q123" | null, "ol": "OL45W" | null}}.

    python scripts/enrich_books.py            # all books
    python scripts/enrich_books.py 0 100 412  # some book ids (merged into the existing file)
"""

from __future__ import annotations

import json
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOOKS = ROOT / "src" / "data" / "books.json"
OVERRIDES = ROOT / "data" / "enrichment" / "overrides.json"
OUT = ROOT / "src" / "data" / "book-enrichment.json"
MATCHES = ROOT / "data" / "enrichment" / "wd-matches.json"  # cache: book id -> Wikidata id (null = searched, none found)
UA = "ReadUpstream-book-pages/1.0 (https://readupstream.org; open source book club tools)"
SPARQL = "https://query.wikidata.org/sparql"
WD_API = "https://www.wikidata.org/w/api.php"

# What counts as an adaptation: films, series, plays, operas, musicals, animations.
ADAPT_KIND = {
    "Q11424": "Film", "Q24869": "Film", "Q506240": "TV film", "Q202866": "Animated film", "Q5398426": "TV series",
    "Q1259759": "Miniseries", "Q581714": "Animated series", "Q21191270": "TV episode", "Q25379": "Play",
    "Q1344": "Opera", "Q2743": "Musical", "Q7889": "Video game", "Q24862": "Short film", "Q117467246": "TV series",
}


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[’']", "", s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def surnames(a: str) -> list[str]:
    out = []
    for part in re.split(r",| and | with | & ", a):
        words = norm(part).split()
        if words:
            out.append(words[-1])
    return out


def author_ok(book_author: str, candidates: list[str]) -> bool:
    want = surnames(book_author)
    have = " ".join(norm(c) for c in candidates)
    return any(w and re.search(rf"\b{re.escape(w)}\b", have) for w in want)


def get(url: str, params: dict | None = None, tries: int = 4, accept: str = "application/json"):
    if params:
        url = url + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # noqa: BLE001
            wait = 5 * (i + 1)
            print(f"  retry {i + 1} {url[:90]}: {e}; waiting {wait}s", flush=True)
            time.sleep(wait)
    return None


def sparql(q: str):
    data = None
    for i in range(4):
        try:
            body = urllib.parse.urlencode({"query": q, "format": "json"}).encode()
            req = urllib.request.Request(SPARQL, data=body, headers={"User-Agent": UA, "Accept": "application/sparql-results+json"})
            with urllib.request.urlopen(req, timeout=120) as r:
                data = json.loads(r.read().decode("utf-8"))
                break
        except Exception as e:  # noqa: BLE001
            print(f"  sparql retry {i + 1}: {e}", flush=True)
            time.sleep(10 * (i + 1))
    time.sleep(1)
    if not data:
        return []
    return [{k: v["value"] for k, v in row.items()} for row in data["results"]["bindings"]]


def qid(uri: str) -> str:
    return uri.rsplit("/", 1)[-1]


def lit(s: str) -> str:
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'


def title_variants(t: str) -> list[str]:
    v = {t, t.split(":")[0].strip(), re.sub(r"\s*\(.*?\)\s*", " ", t).strip()}
    return [x for x in v if x]


# ---------- Wikidata matching ----------

def wd_match_by_label(books: list[dict]) -> dict[int, str]:
    """Exact English label match on written works, confirmed by author surname."""
    found: dict[int, str] = {}
    by_label: dict[str, list[dict]] = {}
    for b in books:
        for v in title_variants(b["t"]):
            by_label.setdefault(v, []).append(b)
    labels = list(by_label)
    for i in range(0, len(labels), 40):
        chunk = labels[i : i + 40]
        values = " ".join(lit(x) + "@en" for x in chunk)
        q = f"""
        SELECT ?item ?label ?authorLabel ?date WHERE {{
          VALUES ?label {{ {values} }}
          ?item rdfs:label ?label .
          ?item wdt:P50 ?author .
          OPTIONAL {{ ?item wdt:P577 ?date }}
          ?author rdfs:label ?authorLabel . FILTER(LANG(?authorLabel) = "en")
        }}"""
        rows = sparql(q)
        print(f"  wikidata labels {i + len(chunk)}/{len(labels)}: {len(rows)} rows", flush=True)
        cands: dict[str, list[dict]] = {}
        for r in rows:
            cands.setdefault(r["label"], []).append(r)
        for label, rs in cands.items():
            for b in by_label.get(label, []):
                if b["id"] in found:
                    continue
                good = [r for r in rs if author_ok(b["a"], [r["authorLabel"]])]
                if not good:
                    continue
                # Prefer the item whose date is closest to the list year (work, not a later edition).
                def score(r):
                    y = int(r["date"][:4]) if r.get("date", "")[:4].lstrip("-").isdigit() else None
                    return abs((y or 9999) - (b["y"] or y or 0))
                good.sort(key=lambda r: (score(r), int(qid(r["item"])[1:])))
                found[b["id"]] = qid(good[0]["item"])
    return found


def wd_match_by_search(books: list[dict]) -> dict[int, str]:
    """Fallback: Wikidata search on the title, keep the first hit whose author matches."""
    found: dict[int, str] = {}
    for n, b in enumerate(books):
        res = get(WD_API, {"action": "wbsearchentities", "search": b["t"], "language": "en", "type": "item", "limit": 7, "format": "json"})
        time.sleep(0.3)
        ids = [h["id"] for h in (res or {}).get("search", [])]
        if not ids:
            continue
        values = " ".join("wd:" + x for x in ids)
        rows = sparql(f"""
        SELECT ?item ?authorLabel WHERE {{
          VALUES ?item {{ {values} }}
          ?item wdt:P50 ?author .
          ?author rdfs:label ?authorLabel . FILTER(LANG(?authorLabel) = "en")
        }}""")
        for x in ids:
            names = [r["authorLabel"] for r in rows if qid(r["item"]) == x]
            if names and author_ok(b["a"], names):
                found[b["id"]] = x
                break
        if n % 50 == 0:
            print(f"  wikidata search {n}/{len(books)}: {len(found)} found", flush=True)
    return found


def resolve_editions(ids: list[str]) -> dict[str, str | None]:
    """Editions and translations ("1984", Italian edition) map to their work via P629 "edition or translation of".
    Returns {edition id: work id, or None when the edition names no work}."""
    out: dict[str, str | None] = {}
    for i in range(0, len(ids), 80):
        values = " ".join("wd:" + x for x in ids[i : i + 80])
        rows = sparql(f"""
        SELECT ?item ?work WHERE {{
          VALUES ?item {{ {values} }}
          {{ ?item wdt:P31 wd:Q3331189 }} UNION {{ ?item wdt:P629 ?w0 }}
          OPTIONAL {{ ?item wdt:P629 ?work }}
        }}""")
        for r in rows:
            x = qid(r["item"])
            w = qid(r["work"]) if r.get("work") else None
            if x not in out or (w and not out[x]):
                out[x] = w
    return out


# ---------- Wikidata facts ----------

def wd_facts(ids: list[str]) -> dict[str, dict]:
    facts: dict[str, dict] = {x: {} for x in ids}

    def each(q_body: str, fn, size: int = 60):
        for i in range(0, len(ids), size):
            values = " ".join("wd:" + x for x in ids[i : i + size])
            for r in sparql(q_body.replace("%VALUES%", values)):
                fn(qid(r["item"]), r)

    def add(key):
        def f(x, r):
            facts[x].setdefault(key, []).append(r)
        return f

    each("""SELECT ?item ?place ?placeLabel ?coord WHERE { VALUES ?item { %VALUES% }
      ?item wdt:P840 ?place . OPTIONAL { ?place wdt:P625 ?coord }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }""", add("setting"))
    each("""SELECT ?item ?award ?awardLabel ?when WHERE { VALUES ?item { %VALUES% }
      ?item p:P166 ?st . ?st ps:P166 ?award . OPTIONAL { ?st pq:P585 ?when }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }""", add("awards"))
    each("""SELECT ?item ?ad ?adLabel ?cls ?date WHERE { VALUES ?item { %VALUES% }
      ?ad wdt:P144 ?item . ?ad wdt:P31 ?cls . OPTIONAL { ?ad wdt:P577 ?date }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }""", add("adaptations"))
    each("""SELECT ?item ?o ?oLabel WHERE { VALUES ?item { %VALUES% }
      ?item wdt:P495 ?o . SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }""", add("origin"))
    each("""SELECT ?item ?c ?cLabel WHERE { VALUES ?item { %VALUES% }
      ?item wdt:P50 ?au . ?au wdt:P27 ?c . SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }""", add("authorCountry"))
    each("""SELECT ?item ?g ?gLabel WHERE { VALUES ?item { %VALUES% }
      ?item wdt:P136 ?g . SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }""", add("genres"))
    each("""SELECT ?item ?s ?sLabel WHERE { VALUES ?item { %VALUES% }
      ?item wdt:P921 ?s . SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }""", add("subjects"))
    each("""SELECT ?item ?date ?start ?end ?periodLabel ?pages ?ol ?pg ?langLabel WHERE { VALUES ?item { %VALUES% }
      OPTIONAL { ?item wdt:P577 ?date }
      OPTIONAL { ?item wdt:P2408 ?period . OPTIONAL { ?period wdt:P580 ?start } OPTIONAL { ?period wdt:P582 ?end } }
      OPTIONAL { ?item wdt:P1104 ?pages }
      OPTIONAL { ?item wdt:P648 ?ol }
      OPTIONAL { ?item wdt:P2034 ?pg }
      OPTIONAL { ?item wdt:P407 ?lang }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }""", add("misc"))
    return facts


def year_of(s: str | None) -> int | None:
    if not s:
        return None
    m = re.match(r"(-?\d{1,4})", s)
    return int(m.group(1)) if m else None


LISTLIKE = re.compile(r"\b(\d{2,3}|greatest|hits|century|all[- ]time|list|books of|best books|best novels|must read)\b", re.I)


def tidy_wd(raw: dict) -> dict:
    out: dict = {}
    seen = set()
    setting = []
    for r in raw.get("setting", []):
        name = r.get("placeLabel", "")
        if not name or re.fullmatch(r"Q\d+", name) or name in seen:
            continue
        seen.add(name)
        p = {"name": name, "q": qid(r["place"])}
        m = re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", r.get("coord", ""))
        if m:
            p["lon"], p["lat"] = round(float(m.group(1)), 3), round(float(m.group(2)), 3)
        setting.append(p)
    if setting:
        out["setting"] = setting[:8]

    awards = {}
    for r in raw.get("awards", []):
        name = r.get("awardLabel", "")
        # Skip list memberships recorded as awards ("Le Monde's 100 Books of the Century"): our lists cover those.
        if not name or re.fullmatch(r"Q\d+", name) or LISTLIKE.search(name):
            continue
        awards.setdefault(name, {"name": name, "q": qid(r["award"]), "year": year_of(r.get("when"))})
    if awards:
        out["awards"] = sorted(awards.values(), key=lambda a: (a["year"] or 9999, a["name"]))

    ads: dict[str, dict] = {}
    for r in raw.get("adaptations", []):
        kind = ADAPT_KIND.get(qid(r["cls"]))
        name = r.get("adLabel", "")
        if not kind or not name or re.fullmatch(r"Q\d+", name):
            continue
        a = ads.setdefault(qid(r["ad"]), {"title": name, "q": qid(r["ad"]), "kind": kind, "year": None})
        y = year_of(r.get("date"))
        if y and (a["year"] is None or y < a["year"]):
            a["year"] = y
    if ads:
        out["adaptations"] = sorted(ads.values(), key=lambda a: (a["year"] or 9999, a["title"]))[:24]

    for key, label in (("genres", "gLabel"), ("subjects", "sLabel"), ("origin", "oLabel"), ("authorCountry", "cLabel")):
        vals = []
        for r in raw.get(key, []):
            v = r.get(label, "")
            if v and not re.fullmatch(r"Q\d+", v) and v not in vals:
                vals.append(v)
        if vals:
            out[key] = vals[:10]

    misc = raw.get("misc", [])
    years = [y for y in (year_of(r.get("date")) for r in misc if r.get("date")) if y is not None]
    if years:
        out["published"] = min(years)
    for r in misc:
        if r.get("start") or r.get("end"):
            out["storyYears"] = [year_of(r.get("start")), year_of(r.get("end"))]
            if r.get("periodLabel") and not re.fullmatch(r"Q\d+", r["periodLabel"]):
                out["storyPeriod"] = r["periodLabel"]
            break
    for r in misc:
        if r.get("periodLabel") and "storyPeriod" not in out and not re.fullmatch(r"Q\d+", r["periodLabel"]):
            out["storyPeriod"] = r["periodLabel"]
    pages = [int(float(r["pages"])) for r in misc if r.get("pages", "").replace(".", "").isdigit()]
    if pages:
        out["wdPages"] = max(pages)
    ols = [r["ol"] for r in misc if r.get("ol", "").endswith("W")]
    if ols:
        out["olWork"] = ols[0]
    pgs = sorted({int(r["pg"]) for r in misc if r.get("pg", "").isdigit()})
    if pgs:
        out["gutenberg"] = pgs[0]
    langs = []
    for r in misc:
        v = r.get("langLabel")
        if v and not re.fullmatch(r"Q\d+", v) and v not in langs:
            langs.append(v)
    if langs:
        out["language"] = langs[0]
    return out


# ---------- Open Library ----------

OL_FIELDS = "key,title,author_name,first_publish_year,number_of_pages_median,edition_count,subject,cover_i,id_project_gutenberg,id_librivox,ratings_count"


def ol_lookup(b: dict, work: str | None) -> dict | None:
    if work:
        res = get("https://openlibrary.org/search.json", {"q": f"key:/works/{work}", "fields": OL_FIELDS, "limit": 1})
    else:
        title = re.sub(r"\s*\(.*?\)\s*", " ", b["t"]).strip()
        res = get("https://openlibrary.org/search.json", {"title": title, "author": surnames(b["a"])[0] if surnames(b["a"]) else b["a"], "fields": OL_FIELDS, "limit": 5})
    time.sleep(0.4)
    docs = (res or {}).get("docs", [])
    for d in docs:
        if work or author_ok(b["a"], d.get("author_name", [])):
            if not work and norm(d.get("title", "")).split()[:2] != norm(b["t"]).split()[:2]:
                continue
            return d
    return None


SUBJECT_SKIP = re.compile(r"(fiction, general|accessible book|protected daisy|in library|large type|reading level|nyt:|new york times|open library|lending library|translations into|textbooks|juvenile literature$|^fiction$|^english|^american|^literature|classic literature|^novel$|long now)", re.I)


def tidy_ol(d: dict) -> dict:
    out: dict = {"olWork": d["key"].rsplit("/", 1)[-1]}
    if d.get("first_publish_year"):
        out["olFirst"] = d["first_publish_year"]
    if d.get("number_of_pages_median"):
        out["pages"] = d["number_of_pages_median"]
    if d.get("edition_count"):
        out["editions"] = d["edition_count"]
    if d.get("cover_i"):
        out["olCover"] = d["cover_i"]
    if d.get("id_project_gutenberg"):
        ids = sorted(int(x) for x in d["id_project_gutenberg"] if str(x).isdigit())
        if ids:
            out["olGutenberg"] = ids[0]
    if d.get("id_librivox"):
        out["librivox"] = str(d["id_librivox"][0])
    subj = []
    for s in d.get("subject", []):
        s2 = s.strip()
        if len(s2) > 40 or SUBJECT_SKIP.search(s2) or s2.lower() in (x.lower() for x in subj):
            continue
        subj.append(s2)
        if len(subj) >= 12:
            break
    if subj:
        out["olSubjects"] = subj
    return out


def main(argv: list[str]) -> None:
    data = json.loads(BOOKS.read_text())
    books = data["books"]
    argv = [a for a in argv if not a.startswith("--")]
    if argv:
        want = {int(x) for x in argv}
        books = [b for b in books if b["id"] in want]
    overrides = json.loads(OVERRIDES.read_text()) if OVERRIDES.exists() else {}
    print(f"Enriching {len(books)} books", flush=True)

    wd: dict[int, str] = {}
    cache = {} if "--rematch" in sys.argv else (json.loads(MATCHES.read_text()) if MATCHES.exists() else {})
    for k, v in cache.items():
        if v:
            wd[int(k)] = v
    todo = [b for b in books if str(b["id"]) not in cache and (str(b["id"]) not in overrides or "wd" not in overrides[str(b["id"])])]
    wd.update(wd_match_by_label(todo))
    rest = [b for b in todo if b["id"] not in wd]
    print(f"Wikidata label matches: {len(wd)}; searching {len(rest)} more", flush=True)
    wd.update(wd_match_by_search(rest))
    for b in todo:
        cache[str(b["id"])] = wd.get(b["id"])
    MATCHES.write_text(json.dumps({k: cache[k] for k in sorted(cache, key=int)}, indent=0) + "\n")
    eds = resolve_editions(sorted(set(wd.values())))
    for bid, q in list(wd.items()):
        if q in eds:
            if eds[q]:
                wd[bid] = eds[q]
            else:
                wd.pop(bid)
            cache[str(bid)] = wd.get(bid)
    print(f"Editions resolved to works: {sum(1 for v in eds.values() if v)}; dropped: {sum(1 for v in eds.values() if not v)}", flush=True)
    MATCHES.write_text(json.dumps({k: cache[k] for k in sorted(cache, key=int)}, indent=0) + "\n")
    for k, v in overrides.items():
        if "wd" in v:
            if v["wd"]:
                wd[int(k)] = v["wd"]
            else:
                wd.pop(int(k), None)
    print(f"Wikidata matches: {len(wd)} of {len(books)}", flush=True)

    facts = wd_facts(sorted(set(wd.values())))
    tidy = {}
    for x, f in facts.items():
        try:
            tidy[x] = tidy_wd(f)
        except Exception as e:  # noqa: BLE001  one odd item must not sink the run
            print(f"  could not tidy {x}: {e}", flush=True)

    out = json.loads(OUT.read_text()) if (argv and OUT.exists()) else {}
    ol_hits = 0
    for n, b in enumerate(books):
        rec: dict = {}
        q = wd.get(b["id"])
        if q:
            rec["wd"] = q
            rec.update(tidy.get(q, {}))
        ov = overrides.get(str(b["id"]), {})
        work = ov.get("ol", rec.get("olWork")) if "ol" in ov else rec.get("olWork")
        if "ol" in ov and ov["ol"] is None:
            d = None
        else:
            d = ol_lookup(b, work)
        if d:
            try:
                rec.update(tidy_ol(d))
                ol_hits += 1
            except Exception as e:  # noqa: BLE001
                print(f"  could not tidy Open Library record for {b['id']}: {e}", flush=True)
        if rec:
            out[str(b["id"])] = rec
        else:
            out.pop(str(b["id"]), None)
        if n % 100 == 0:
            print(f"  open library {n}/{len(books)}: {ol_hits} found", flush=True)
    print(f"Open Library matches: {ol_hits} of {len(books)}", flush=True)

    ordered = {k: out[k] for k in sorted(out, key=int)}
    OUT.write_text(json.dumps(ordered, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"Wrote {OUT.relative_to(ROOT)} ({len(ordered)} books)")


if __name__ == "__main__":
    main(sys.argv[1:])
