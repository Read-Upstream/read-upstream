"""Find the newest edition's cover for every book on Read Upstream, so covers look current and as few books as
possible fall back to the plain title cover.

Runs in the GitHub Action `book-covers` (the Claude cloud workspace cannot reach these services) and writes
src/data/book-covers.json, keyed by catalog book id, plus "m:<id>" for each read-a-thon book.

How a cover is chosen (Jordan, 10 Dec: "prioritize the most recent book edition cover"):
  1. Gather dated candidates from the two big catalogs:
       Open Library: every edition of the work that has a cover (English or unmarked),
       Google Books: title + author matches with a cover (English).
     The NEWEST edition wins, whichever source it comes from. Study guides, summaries, commentaries and the like
     are skipped, and so are print-on-demand reprints (plain stock covers), which would otherwise always be newest.
  2. Only if neither has a cover, fall through, first hit wins:
       Internet Archive (a scanned copy), Wikidata (a picture of the work or an edition, from Wikimedia Commons),
       Library of Congress (a digitized copy), then a theme picture from Commons for books given a theme in
       data/covers/hints.json (e.g. Rembrandt's Moses for Genesis).
  3. Only then does the site show the plain title cover.

Every chosen image is downloaded and checked (a real picture, at least 100 px wide) and its shape recorded as `r`
(width / height), so the site draws square and wide books (The Very Hungry Caterpillar) in their own shape.
Commons pictures keep their licence and author, shown on /books/cover-credits.

Cache: the committed file. A book is looked at again after 180 days (newer editions appear), a book with no cover
after 30 days, and a book whose Google Books step was skipped (rate limit) on the next run.
Hints and hand fixes go in data/covers/hints.json:
  {"<book id or m:id>": {"q": "search title", "a": "search author", "theme": "Commons search", "url": "fixed image",
   "sources": ["theme"], "none": true}}
  "sources" limits the steps (open library, google books, internet archive, wikidata, library of congress, theme),
  for a title too common to search by name, like Genesis.

    python scripts/find_covers.py              # books due a look
    python scripts/find_covers.py --all        # every book, now
    python scripts/find_covers.py 12 m:genesis # some books
    python scripts/find_covers.py --limit=300  # at most 300 (the Action commits after each batch)
"""

from __future__ import annotations

import datetime as dt
import io
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

try:
    from PIL import Image
except ImportError:  # pragma: no cover - the Action installs Pillow
    Image = None

ROOT = Path(__file__).resolve().parent.parent
BOOKS = ROOT / "src" / "data" / "books.json"
MARATHONS = ROOT / "src" / "data" / "marathons.json"
ENRICH = ROOT / "src" / "data" / "book-enrichment.json"
HINTS = ROOT / "data" / "covers" / "hints.json"
OUT = ROOT / "src" / "data" / "book-covers.json"
REMAINING = Path(os.environ.get("RUNNER_TEMP", "/tmp")) / "covers-remaining"  # for the Action's loop
TRIED = ROOT / "data" / "covers" / "tried.json"  # key -> date of the last search that found nothing
UA = "ReadUpstream-covers/1.0 (https://readupstream.org; open source book club tools)"
GKEY = os.environ.get("GOOGLE_BOOKS_API_KEY", "").strip()
RULES = 4  # bump when the choosing rules change: every book is looked at again on the next run
REFRESH_DAYS = 180
RETRY_DAYS = 30
THIS_YEAR = dt.date.today().year
OK_LICENCE = re.compile(r"^(public domain|pd|cc0|cc[- ]by(-sa)?( \d\.\d)?|cc by(-sa)? \d\.\d)", re.I)
NOT_THE_BOOK = re.compile(r"\b(study guide|summary|sparknotes|cliffs ?notes|coles notes|york notes|analysis of|workbook|"
                          r"coloring|colouring|teacher|lesson plan|quiz|trivia|companion to|unofficial|insights|"
                          r"by instaread|key takeaways|bookrags|novel units|literature guide|commentary|introduction|"
                          r"reader's guide|handbook|retold|abridged|adapted|graphic novel)\b", re.I)
# Print-on-demand reprint houses: their "new" editions of old books have plain stock covers (a title on a
# coloured board), so they never count as the newest edition.
REPRINT_HOUSE = re.compile(r"(legare street|creative media partners|franklin classics|wentworth|hansebooks|andesite|"
                           r"palala|forgotten books|kessinger|bibliolife|biblio ?bazaar|nabu|arkose|sagwan|scholar'?s choice|"
                           r"fb ?& ?c|gale ecco|trieste|independently published|createspace|lulu|blurb|alpha editions|"
                           r"outlook verlag|literary licensing|hard ?press|general books|read books|pinnacle press|"
                           r"wallachia|bibliotech|ulan press|leopold classic|book on demand|books on demand|"
                           r"generic|dalcassian|myers press|athena press|repressed publishing|hutchinson's? classics)", re.I)

COUNTS: dict[str, int] = {}
GOOGLE = {"on": True, "fails": 0}


# ---------- helpers ----------

def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    s = s.replace("&", " and ")
    s = re.sub(r"[’']", "", s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def short_title(t: str) -> str:
    return re.sub(r"\s*[:(].*$", "", t).strip() or t


def surname(a: str) -> str:
    first = re.split(r",| and | with | & ", a or "")[0]
    words = norm(first).split()
    return words[-1] if words else ""


def title_ok(want: str, got: str) -> bool:
    """The same book, not a sequel or a guide to it. After an article and any subtitle, the title is the one
    wanted, or ends with it ("The Adventures of Tom Sawyer" for "Tom Sawyer"), or goes on only with an
    alternative title ("Frankenstein, or the Modern Prometheus"). "Tom Sawyer, Detective" is another book."""
    bad = NOT_THE_BOOK.search(got or "")
    if bad and bad.group(0).lower() not in (want or "").lower():
        return False
    strip = lambda s: re.sub(r"^(the|a|an) ", "", norm(re.split(r"\s*[:;(\[/]", s or "")[0] or s or ""))
    w, g = strip(want), strip(got)
    if not w or not g:
        return False
    return g == w or g.endswith(" " + w) or g.startswith(w + " or ") or w.endswith(" " + g) and len(g.split()) >= 2


def author_ok(want: str, got: list[str] | str | None) -> bool:
    s = surname(want)
    if not s:
        return True  # no author to check (scripture, anonymous)
    have = norm(" ".join(got) if isinstance(got, list) else (got or ""))
    return bool(re.search(rf"\b{re.escape(s)}\b", have))


def year_of(s) -> int | None:
    m = re.search(r"\b(1[5-9]\d\d|20\d\d)\b", str(s or ""))
    y = int(m.group(1)) if m else None
    return y if y and y <= THIS_YEAR else None


def fetch(url: str, params: dict | None = None, raw: bool = False, tries: int = 2):
    if params:
        url = url + ("&" if "?" in url else "?") + urllib.parse.urlencode(params, doseq=True)
    for _ in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*" if raw else "application/json"})
            with urllib.request.urlopen(req, timeout=15) as r:
                body = r.read()
                return body if raw else json.loads(body.decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code in (400, 403, 404):
                return None
            if e.code == 429 and "googleapis" in url:
                raise
            time.sleep(10 if e.code == 429 else 3)
        except Exception:  # noqa: BLE001
            time.sleep(2)
    return None


def plain(img) -> bool:
    """True for a blank library binding: the middle of the picture is one flat colour."""
    w, h = img.size
    mid = img.convert("L").crop((w // 5, h // 5, w - w // 5, h - h // 5))
    hist = mid.histogram()
    total, seen, lo, hi = sum(hist), 0, None, None
    for v, n in enumerate(hist):
        seen += n
        if lo is None and seen >= total * 0.1:
            lo = v
        if hi is None and seen >= total * 0.9:
            hi = v
    return (hi or 0) - (lo or 0) < 25


def blank(img) -> bool:
    """True for a page that is almost all one colour: Google's "reproduction of a library book" notice, an
    empty endpaper, a grey placeholder. A real cover is never 88% a single flat colour."""
    small = img.convert("L").resize((60, 90))
    hist = small.histogram()
    mode = max(range(256), key=lambda v: hist[v])
    near = sum(hist[max(0, mode - 10):mode + 11])
    return near / (60 * 90) > 0.88


def measure(url: str, scan: bool = False) -> float | None:
    """Width / height of a real picture at least 100 px wide; None for placeholders, 1x1 pixels and failures.
    scan=True (Internet Archive) also refuses a blank binding, which is what many old scans start with."""
    body = fetch(url, raw=True)
    if not body or len(body) < 2500:
        return None
    if Image is None:
        return 0.667
    try:
        img = Image.open(io.BytesIO(body))
        w, h = img.size
        if blank(img) or (scan and plain(img)):
            return None
    except Exception:  # noqa: BLE001
        return None
    return round(w / h, 3) if w >= 100 and h >= 60 else None


def checked(hit: dict, scan: bool = False) -> bool:
    """Download the picture: keep it only if it is real, and record its shape."""
    if hit.get("r"):
        return True
    r = measure(hit["u"], scan)
    if r:
        hit["r"] = r
    return bool(r)


# ---------- 1. Open Library: every edition of the work ----------

def ol_url(cover_id: int, size: str = "M") -> str:
    return f"https://covers.openlibrary.org/b/id/{cover_id}-{size}.jpg"


def ol_work(c: dict) -> str | None:
    if c.get("olWork"):
        return c["olWork"]
    params = {"title": short_title(c["q"]), "fields": "key,title,author_name", "limit": 10}
    if surname(c["a"]):
        params["author"] = surname(c["a"])
    res = fetch("https://openlibrary.org/search.json", params)
    time.sleep(0.4)
    for d in (res or {}).get("docs", []):
        if title_ok(c["q"], d.get("title", "")) and author_ok(c["a"], d.get("author_name")):
            return d["key"].rsplit("/", 1)[-1]
    return None


def open_library(c: dict) -> list[dict]:
    work = ol_work(c)
    if not work:
        return []
    out = []
    for offset in (0, 100):
        res = fetch(f"https://openlibrary.org/works/{work}/editions.json", {"limit": 100, "offset": offset})
        time.sleep(0.4)
        entries = (res or {}).get("entries", [])
        for e in entries:
            covers = [x for x in e.get("covers") or [] if isinstance(x, int) and x > 0]
            langs = [x.get("key", "") for x in e.get("languages") or []]
            if not covers or (langs and "/languages/eng" not in langs) or not title_ok(c["q"], e.get("title", "") or c["q"]):
                continue
            if REPRINT_HOUSE.search(" ".join(e.get("publishers") or [])):
                continue
            out.append({"u": ol_url(covers[0]), "s": "Open Library", "y": year_of(e.get("publish_date")),
                        "p": f"https://openlibrary.org{e.get('key', '')}"})
        if len(entries) < 100:
            break
    return out


# ---------- 2. Google Books ----------

def google_books(c: dict) -> list[dict]:
    if not GOOGLE["on"]:
        raise RuntimeError("google off")
    q = f'intitle:"{short_title(c["q"])}"' + (f" inauthor:{surname(c['a'])}" if surname(c["a"]) else "")
    params = {"q": q, "maxResults": 20, "printType": "books", "langRestrict": "en", "orderBy": "newest",
              "fields": "items(id,volumeInfo(title,authors,publisher,publishedDate,imageLinks))"}
    if GKEY:
        params["key"] = GKEY
    try:
        res = fetch("https://www.googleapis.com/books/v1/volumes", params)
        GOOGLE["fails"] = 0
    except urllib.error.HTTPError:
        GOOGLE["fails"] += 1
        time.sleep(30)
        if GOOGLE["fails"] >= 3:
            GOOGLE["on"] = False
            print("  Google Books keeps refusing (daily limit); skipping it for the rest of this run", flush=True)
        raise RuntimeError("google rate limited")
    time.sleep(0.3 if GKEY else 1.0)
    out = []
    for it in (res or {}).get("items", []):
        v = it.get("volumeInfo", {})
        if REPRINT_HOUSE.search(v.get("publisher") or ""):
            continue
        if (v.get("imageLinks") or {}).get("thumbnail") and title_ok(c["q"], v.get("title", "")) and author_ok(c["a"], v.get("authors")):
            url = f"https://books.google.com/books/content?id={it['id']}&printsec=frontcover&img=1&zoom=1&source=gbs_api"
            out.append({"u": url, "s": "Google Books", "y": year_of(v.get("publishedDate")), "p": f"https://books.google.com/books?id={it['id']}"})
    return out


# ---------- 3. Internet Archive ----------

def internet_archive(c: dict) -> dict | None:
    t = short_title(c["q"]).replace('"', "")
    q = f'title:("{t}") AND mediatype:texts'
    if surname(c["a"]):
        q += f" AND creator:({surname(c['a'])})"
    res = fetch("https://archive.org/advancedsearch.php", {"q": q, "fl[]": ["identifier", "title", "creator", "year"], "rows": 8, "sort[]": "downloads desc", "output": "json"})
    time.sleep(0.4)
    for d in ((res or {}).get("response") or {}).get("docs", []):
        if title_ok(c["q"], d.get("title", "")) and author_ok(c["a"], d.get("creator")):
            hit = {"u": f"https://archive.org/services/img/{d['identifier']}", "s": "Internet Archive", "y": year_of(d.get("year")), "p": f"https://archive.org/details/{d['identifier']}"}
            if checked(hit, scan=True):
                return hit
    return None


# ---------- 4. Wikidata / Wikimedia Commons ----------

def commons_file(name: str) -> dict | None:
    """A Commons file's 400px URL, licence and author, if the licence is free."""
    res = fetch("https://commons.wikimedia.org/w/api.php", {
        "action": "query", "format": "json", "titles": f"File:{name}", "prop": "imageinfo",
        "iiprop": "url|extmetadata|size", "iiurlwidth": 400,
    })
    for p in (((res or {}).get("query") or {}).get("pages") or {}).values():
        ii = (p.get("imageinfo") or [None])[0]
        if not ii:
            continue
        meta = ii.get("extmetadata") or {}
        lic = re.sub("<[^>]+>", "", (meta.get("LicenseShortName") or {}).get("value", "")).strip()
        if not OK_LICENCE.search(lic):
            return None
        artist = re.sub(r"\s+", " ", re.sub("<[^>]+>", "", (meta.get("Artist") or {}).get("value", ""))).strip()[:120]
        w, h = ii.get("thumbwidth") or ii.get("width"), ii.get("thumbheight") or ii.get("height")
        return {
            "u": ii.get("thumburl") or ii["url"],
            "s": "Wikimedia Commons",
            "p": ii.get("descriptionurl"),
            "cr": f"{artist or 'Unknown author'}, {lic}, via Wikimedia Commons",
            "r": round(w / h, 3) if w and h else None,
        }
    return None


def wikidata(c: dict) -> dict | None:
    qid = c.get("wd")
    if not qid:
        return None
    res = fetch("https://www.wikidata.org/w/api.php", {"action": "wbgetentities", "ids": qid, "props": "claims", "format": "json"})
    claims = (((res or {}).get("entities") or {}).get(qid) or {}).get("claims") or {}
    names = [x["mainsnak"]["datavalue"]["value"] for x in claims.get("P18", []) if "datavalue" in x["mainsnak"]]
    if not names:  # an edition's picture (P747 has edition)
        eds = [x["mainsnak"]["datavalue"]["value"]["id"] for x in claims.get("P747", [])[:20] if "datavalue" in x["mainsnak"]]
        if eds:
            r2 = fetch("https://www.wikidata.org/w/api.php", {"action": "wbgetentities", "ids": "|".join(eds), "props": "claims", "format": "json"})
            for e in ((r2 or {}).get("entities") or {}).values():
                names += [x["mainsnak"]["datavalue"]["value"] for x in (e.get("claims") or {}).get("P18", []) if "datavalue" in x["mainsnak"]]
    time.sleep(0.3)
    for n in names[:5]:
        f = commons_file(n)
        if f and f["r"] and f["r"] <= 1.1:
            return f
    return None


# ---------- 5. Library of Congress ----------

def library_of_congress(c: dict) -> dict | None:
    q = short_title(c["q"]) + (f" {surname(c['a'])}" if surname(c["a"]) else "")
    res = fetch("https://www.loc.gov/books/", {"q": q, "fo": "json", "c": 10, "at": "results"})
    time.sleep(0.8)
    for r in (res or {}).get("results", []):
        imgs = [u for u in r.get("image_url") or [] if u.startswith("http")]
        if not imgs or not title_ok(c["q"], r.get("title", "")) or not author_ok(c["a"], r.get("contributor")):
            continue
        hit = {"u": re.sub(r"#.*$", "", imgs[-1]), "s": "Library of Congress", "y": year_of(r.get("date")), "p": r.get("url") or r.get("id")}
        if checked(hit):
            return hit
    return None


# ---------- 6. A theme picture from Commons ----------

def theme(c: dict) -> dict | None:
    if not c.get("theme"):
        return None
    res = fetch("https://commons.wikimedia.org/w/api.php", {
        "action": "query", "format": "json", "list": "search", "srnamespace": 6, "srlimit": 15,
        "srsearch": f"{c['theme']} filetype:bitmap",
    })
    for hit in ((res or {}).get("query") or {}).get("search", []):
        f = commons_file(hit["title"].removeprefix("File:"))
        time.sleep(0.3)
        if f and f["r"] and 0.5 <= f["r"] <= 1.0:  # a picture that sits well in a book-shaped frame
            f["s"] = "Wikimedia Commons (theme)"
            return f
    return None


# ---------- choosing ----------

def candidates() -> list[dict]:
    books = json.loads(BOOKS.read_text())["books"]
    marathons = json.loads(MARATHONS.read_text())["marathons"]
    hints = json.loads(HINTS.read_text()) if HINTS.exists() else {}
    enrich = json.loads(ENRICH.read_text()) if ENRICH.exists() else {}
    out = []
    for b in books:
        e = enrich.get(str(b["id"])) or {}
        out.append({"key": str(b["id"]), "q": b["t"], "a": b.get("a") or "", "c": b.get("c") or e.get("olCover"),
                    "olWork": e.get("olWork"), "wd": e.get("wd")})
    for m in marathons:
        author = "" if m.get("shelf") == "Scripture" else (m.get("tradition") or "")
        out.append({"key": f"m:{m['id']}", "q": m["title"], "a": author})
    # A read-a-thon of a catalog book uses that book's identity (its Open Library work, cover and Wikidata
    # item), so the two always find the same cover. Searching separately is how the Frankenstein read-a-thon
    # fell through to an old scan while the catalog's Frankenstein had a 2022 edition.
    by_title = {}
    for c in out:
        if not c["key"].startswith("m:"):
            by_title.setdefault(norm(c["q"]), c)
    for c in out:
        b = by_title.get(norm(c["q"])) if c["key"].startswith("m:") else None
        if b and author_ok(c["a"], b["a"]):
            c["book"] = b["key"]
    keys = {c["key"] for c in out}
    for k, h in hints.items():  # a read-a-thon on its way (hinted before it is in marathons.json)
        if k.startswith("m:") and k not in keys:
            out.append({"key": k, "q": h.get("q", k[2:]), "a": ""})
    for c in out:
        h = hints.get(c["key"]) or {}
        c.update({k: h[k] for k in ("q", "a", "wd", "olWork") if k in h})
        c["theme"], c["url"], c["none"], c["sources"] = h.get("theme"), h.get("url"), h.get("none", False), h.get("sources")
    books_by_key = {c["key"]: c for c in out}
    for c in out:  # after hints, so a hint on the catalog book reaches its read-a-thon too
        b = books_by_key.get(c.pop("book", None) or "")
        if b and c["key"] not in hints:
            c.update({k: b.get(k) for k in ("c", "olWork", "wd")})
    return out


def find(c: dict) -> dict | None:
    if c["none"]:
        return None
    if c["url"]:
        hit = {"u": c["url"], "s": "Hand-picked"}
        checked(hit)
        return hit
    use = lambda name: not c["sources"] or name in c["sources"]
    dated: list[dict] = []
    partial = False
    for name, fn in [("open library", open_library), ("google books", google_books)]:
        if not use(name):
            continue
        try:
            dated += fn(c)
        except Exception as e:  # noqa: BLE001 - one bad source must not stop the run
            partial = partial or name == "google books"
            if "google" not in str(e):
                print(f"    {name} failed: {e}", flush=True)
    # Newest edition first; Open Library before Google Books in a tie (larger pictures).
    dated.sort(key=lambda h: (h.get("y") or 0, h["s"] == "Open Library"), reverse=True)
    pick = next((h for h in dated[:6] if checked(h)), None)
    if not pick and c.get("c") and use("open library"):  # the catalog's own cover, undated
        h = {"u": ol_url(c["c"]), "s": "Open Library"}
        pick = h if checked(h) else None
    if pick:
        if partial:
            pick["g"] = 0  # Google Books not asked yet: look again next run
        return pick
    for name, fn in [("internet archive", internet_archive), ("wikidata", wikidata),
                     ("library of congress", library_of_congress), ("theme", theme)]:
        if not use(name):
            continue
        try:
            hit = fn(c)
        except Exception as e:  # noqa: BLE001
            print(f"    {name} failed: {e}", flush=True)
            hit = None
        if hit:
            return hit
    return None


def due(c: dict, covers: dict, tried: dict, today: dt.date) -> bool:
    k = c["key"]
    got = covers.get(k)
    if c["url"] or c["none"]:
        return (got or {}).get("u") != c["url"]
    if got:
        if got.get("v") != RULES:
            return True
        if got.get("g") == 0 and got.get("at") != today.isoformat():
            return True  # Google Books was skipped on an earlier day: ask it now
        at = got.get("at")
        return not at or (today - dt.date.fromisoformat(at)).days >= REFRESH_DAYS
    last = tried.get(k)
    return not last or (today - dt.date.fromisoformat(last)).days >= RETRY_DAYS


def main(argv: list[str]) -> None:
    every = "--all" in argv
    only = {a for a in argv if not a.startswith("--")}
    covers: dict = json.loads(OUT.read_text()) if OUT.exists() else {}
    tried: dict = json.loads(TRIED.read_text()) if TRIED.exists() else {}
    today = dt.date.today()
    allc = candidates()
    if only:
        todo = [c for c in allc if c["key"] in only]
    else:
        fresh = lambda c: ((covers.get(c["key"]) or {}).get("at") == today.isoformat() and (covers.get(c["key"]) or {}).get("v") == RULES) or tried.get(c["key"]) == today.isoformat()
        todo = [c for c in allc if not fresh(c)] if every else [c for c in allc if due(c, covers, tried, today)]
    due_count = len(todo)
    limit = next((int(a.split("=")[1]) for a in argv if a.startswith("--limit=")), None)
    todo = todo[:limit] if limit else todo
    print(f"Looking at {len(todo)} of {due_count} books due (Google Books key: {'yes' if GKEY else 'no'})", flush=True)
    with ThreadPoolExecutor(max_workers=3) as pool:
        for i, (c, hit) in enumerate(zip(todo, pool.map(find, todo))):
            k = c["key"]
            if hit:
                hit["at"], hit["v"] = today.isoformat(), RULES
                covers[k] = {x: hit[x] for x in ("u", "s", "y", "r", "p", "cr", "g", "at", "v") if hit.get(x) is not None}
                tried.pop(k, None)
                COUNTS[hit["s"]] = COUNTS.get(hit["s"], 0) + 1
                print(f"  [{i + 1}/{len(todo)}] {k} {c['q'][:50]}: {hit['s']} {hit.get('y') or ''}", flush=True)
            else:
                covers.pop(k, None)
                tried[k] = today.isoformat()
                COUNTS["none"] = COUNTS.get("none", 0) + 1
                print(f"  [{i + 1}/{len(todo)}] {k} {c['q'][:50]}: none", flush=True)
            if (i + 1) % 25 == 0:
                save(covers, tried)
    REMAINING.write_text(str(due_count - len(todo)))
    save(covers, tried)
    print("Found by source:", json.dumps(COUNTS), flush=True)
    keys = {c["key"] for c in allc}
    print(f"Books and read-a-thons: {len(keys)}; with a cover: {len(keys & covers.keys())}; still none: {len(keys - covers.keys())}")


def order(k: str):
    return (1, k) if k.startswith("m:") else (0, int(k))


def save(covers: dict, tried: dict) -> None:
    lines = [f"{json.dumps(k)}: {json.dumps(covers[k], ensure_ascii=False)}" for k in sorted(covers, key=order)]
    OUT.write_text("{\n" + ",\n".join(lines) + "\n}\n")
    TRIED.parent.mkdir(parents=True, exist_ok=True)
    lines = [f"{json.dumps(k)}: {json.dumps(tried[k])}" for k in sorted(tried, key=order)]
    TRIED.write_text("{\n" + ",\n".join(lines) + "\n}\n")


if __name__ == "__main__":
    main(sys.argv[1:])
