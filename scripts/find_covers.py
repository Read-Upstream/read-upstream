"""Find a cover for every book on Read Upstream, so as few as possible fall back to the plain title cover.

Runs in the GitHub Action `book-covers` (the Claude cloud workspace cannot reach these services) and writes
src/data/book-covers.json, keyed by catalog book id, plus "m:<id>" for each read-a-thon book.

The cascade, first hit wins:
  1. Open Library: the cover the enrichment run already found (src/data/book-enrichment.json, no request),
     then an ISBN search, then a title + author search.
  2. Google Books: title + author search (set GOOGLE_BOOKS_API_KEY for a higher daily limit; works without).
  3. Internet Archive: a scanned copy of the book (title + author), its cover thumbnail.
  4. Wikidata: an image of the work or one of its editions, from Wikimedia Commons (free licences only).
  5. Library of Congress: a digitized copy (title + author).
  6. A theme picture: a public-domain or openly licensed image of the book's subject from Wikimedia Commons,
     only for books given a theme in data/covers/hints.json (e.g. Michelangelo's Moses for Genesis).
Only then does the site show the plain title cover.

Every image is downloaded once and checked: it must be a real picture, at least 80 px wide, and taller than wide
(or nearly square). Covers from Commons keep their licence and author, shown on /books/cover-credits.

The result is cached in the committed file: a book that already has a cover is never looked up again, and a book
with none is tried again after 30 days. Hints and hand fixes go in data/covers/hints.json:
  {"<book id or m:id>": {"q": "search title", "a": "search author", "theme": "Commons search", "url": "fixed image",
   "sources": ["theme"], "none": true}}
  "sources" limits the cascade to some steps (open library, google books, internet archive, wikidata,
  library of congress, theme), for a title too common to search by name, like Genesis.

    python scripts/find_covers.py              # every book still without a cover
    python scripts/find_covers.py --all        # look again at every book with no cover, however recently tried
    python scripts/find_covers.py 12 m:genesis # some books (always looked up again)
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
import urllib.parse
import urllib.request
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
TRIED = ROOT / "data" / "covers" / "tried.json"  # key -> date of the last search that found nothing
UA = "ReadUpstream-covers/1.0 (https://readupstream.org; open source book club tools)"
GKEY = os.environ.get("GOOGLE_BOOKS_API_KEY", "").strip()
RETRY_DAYS = 30
OK_LICENCE = re.compile(r"^(public domain|pd|cc0|cc[- ]by(-sa)?( \d\.\d)?|cc by(-sa)? \d\.\d)", re.I)

COUNTS: dict[str, int] = {}


# ---------- helpers ----------

def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[’']", "", s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def short_title(t: str) -> str:
    return re.sub(r"\s*[:(].*$", "", t).strip() or t


def surname(a: str) -> str:
    first = re.split(r",| and | with | & ", a or "")[0]
    words = norm(first).split()
    return words[-1] if words else ""


def title_ok(want: str, got: str) -> bool:
    """The first two words of the title (after an article) match."""
    strip = lambda s: re.sub(r"^(the|a|an) ", "", norm(short_title(s)))
    w, g = strip(want).split()[:2], strip(got).split()[:2]
    return bool(w) and w == g


def author_ok(want: str, got: list[str] | str | None) -> bool:
    s = surname(want)
    if not s:
        return True  # no author to check (scripture, anonymous)
    have = norm(" ".join(got) if isinstance(got, list) else (got or ""))
    return bool(re.search(rf"\b{re.escape(s)}\b", have))


def fetch(url: str, params: dict | None = None, raw: bool = False, tries: int = 3):
    if params:
        url = url + ("&" if "?" in url else "?") + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*" if raw else "application/json"})
            with urllib.request.urlopen(req, timeout=40) as r:
                body = r.read()
                return body if raw else json.loads(body.decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code in (404, 400):
                return None
            wait = 20 if e.code == 429 else 4 * (i + 1)
            print(f"    {e.code} {url[:100]}; waiting {wait}s", flush=True)
            time.sleep(wait)
        except Exception as e:  # noqa: BLE001
            print(f"    {type(e).__name__} {url[:100]}", flush=True)
            time.sleep(3 * (i + 1))
    return None


def image_ok(url: str) -> bool:
    """A real picture, at least 80 px wide, not much wider than tall. Placeholders and 1x1 pixels fail."""
    body = fetch(url, raw=True, tries=2)
    if not body or len(body) < 2500:
        return False
    if Image is None:
        return True
    try:
        im = Image.open(io.BytesIO(body))
        w, h = im.size
    except Exception:  # noqa: BLE001
        return False
    return w >= 80 and h >= w * 0.9


# ---------- 1. Open Library ----------

def ol_url(cover_id: int) -> str:
    return f"https://covers.openlibrary.org/b/id/{cover_id}-M.jpg"


def open_library(b: dict) -> dict | None:
    if b.get("isbn"):
        res = fetch("https://openlibrary.org/search.json", {"q": f"isbn:{b['isbn']}", "fields": "cover_i", "limit": 1})
        time.sleep(0.5)
        cid = ((res or {}).get("docs") or [{}])[0].get("cover_i")
        if cid:
            return {"u": ol_url(cid), "s": "Open Library"}
    params = {"title": short_title(b["q"]), "fields": "title,author_name,cover_i", "limit": 10}
    if surname(b["a"]):
        params["author"] = surname(b["a"])
    res = fetch("https://openlibrary.org/search.json", params)
    time.sleep(0.5)
    for d in (res or {}).get("docs", []):
        if d.get("cover_i") and title_ok(b["q"], d.get("title", "")) and author_ok(b["a"], d.get("author_name")):
            return {"u": ol_url(d["cover_i"]), "s": "Open Library"}
    return None


# ---------- 2. Google Books ----------

def google_books(b: dict) -> dict | None:
    q = f'intitle:"{short_title(b["q"])}"' + (f" inauthor:{surname(b['a'])}" if surname(b["a"]) else "")
    params = {"q": q, "maxResults": 10, "printType": "books", "fields": "items(volumeInfo(title,authors,imageLinks))"}
    if GKEY:
        params["key"] = GKEY
    res = fetch("https://www.googleapis.com/books/v1/volumes", params)
    time.sleep(0.4 if GKEY else 1.2)
    for it in (res or {}).get("items", []):
        v = it.get("volumeInfo", {})
        img = (v.get("imageLinks") or {}).get("thumbnail")
        if img and title_ok(b["q"], v.get("title", "")) and author_ok(b["a"], v.get("authors")):
            url = img.replace("http://", "https://").replace("&edge=curl", "")
            if image_ok(url):
                return {"u": url, "s": "Google Books"}
    return None


# ---------- 3. Internet Archive ----------

def internet_archive(b: dict) -> dict | None:
    t = short_title(b["q"]).replace('"', "")
    q = f'title:("{t}") AND mediatype:texts'
    if surname(b["a"]):
        q += f" AND creator:({surname(b['a'])})"
    res = fetch("https://archive.org/advancedsearch.php", {"q": q, "fl[]": ["identifier", "title", "creator"], "rows": 8, "sort[]": "downloads desc", "output": "json"})
    time.sleep(0.5)
    for d in ((res or {}).get("response") or {}).get("docs", []):
        if title_ok(b["q"], d.get("title", "")) and author_ok(b["a"], d.get("creator")):
            url = f"https://archive.org/services/img/{d['identifier']}"
            if image_ok(url):
                return {"u": url, "s": "Internet Archive", "p": f"https://archive.org/details/{d['identifier']}"}
    return None


# ---------- 4. Wikidata / Wikimedia Commons ----------

def commons_file(name: str) -> dict | None:
    """A Commons file's 400px URL, licence and author, if the licence is free."""
    res = fetch("https://commons.wikimedia.org/w/api.php", {
        "action": "query", "format": "json", "titles": f"File:{name}", "prop": "imageinfo",
        "iiprop": "url|extmetadata|size", "iiurlwidth": 400,
    })
    pages = ((res or {}).get("query") or {}).get("pages") or {}
    for p in pages.values():
        ii = (p.get("imageinfo") or [None])[0]
        if not ii:
            continue
        meta = ii.get("extmetadata") or {}
        lic = re.sub("<[^>]+>", "", (meta.get("LicenseShortName") or {}).get("value", "")).strip()
        if not OK_LICENCE.search(lic):
            return None
        artist = re.sub("<[^>]+>", "", (meta.get("Artist") or {}).get("value", "")).strip()
        artist = re.sub(r"\s+", " ", artist)[:120]
        return {
            "u": ii.get("thumburl") or ii["url"],
            "p": ii.get("descriptionurl"),
            "cr": ", ".join(x for x in [artist or "Unknown author", lic] if x) + ", via Wikimedia Commons",
            "w": ii.get("thumbwidth") or ii.get("width"),
            "h": ii.get("thumbheight") or ii.get("height"),
        }
    return None


def wikidata(b: dict, qid: str | None) -> dict | None:
    if not qid:
        return None
    res = fetch("https://www.wikidata.org/w/api.php", {"action": "wbgetentities", "ids": qid, "props": "claims", "format": "json"})
    claims = (((res or {}).get("entities") or {}).get(qid) or {}).get("claims") or {}
    names = [c["mainsnak"]["datavalue"]["value"] for c in claims.get("P18", []) if "datavalue" in c["mainsnak"]]
    if not names:  # an edition's picture (P747 has edition)
        eds = [c["mainsnak"]["datavalue"]["value"]["id"] for c in claims.get("P747", [])[:20] if "datavalue" in c["mainsnak"]]
        if eds:
            r2 = fetch("https://www.wikidata.org/w/api.php", {"action": "wbgetentities", "ids": "|".join(eds), "props": "claims", "format": "json"})
            for e in ((r2 or {}).get("entities") or {}).values():
                names += [c["mainsnak"]["datavalue"]["value"] for c in (e.get("claims") or {}).get("P18", []) if "datavalue" in c["mainsnak"]]
    time.sleep(0.3)
    for n in names[:5]:
        f = commons_file(n)
        if f and f["h"] and f["w"] and f["h"] >= f["w"] * 0.9:
            return {"u": f["u"], "s": "Wikimedia Commons", "p": f["p"], "cr": f["cr"]}
    return None


# ---------- 5. Library of Congress ----------

def library_of_congress(b: dict) -> dict | None:
    q = short_title(b["q"]) + (f" {surname(b['a'])}" if surname(b["a"]) else "")
    res = fetch("https://www.loc.gov/books/", {"q": q, "fo": "json", "c": 10, "at": "results"})
    time.sleep(1.0)
    for r in (res or {}).get("results", []):
        imgs = [u for u in r.get("image_url") or [] if u.startswith("http")]
        if not imgs or not title_ok(b["q"], r.get("title", "")) or not author_ok(b["a"], r.get("contributor")):
            continue
        url = re.sub(r"#.*$", "", imgs[-1])
        if image_ok(url):
            return {"u": url, "s": "Library of Congress", "p": r.get("url") or r.get("id")}
    return None


# ---------- 6. A theme picture from Commons ----------

def theme(b: dict) -> dict | None:
    if not b.get("theme"):
        return None
    res = fetch("https://commons.wikimedia.org/w/api.php", {
        "action": "query", "format": "json", "list": "search", "srnamespace": 6, "srlimit": 15,
        "srsearch": f"{b['theme']} filetype:bitmap",
    })
    for hit in ((res or {}).get("query") or {}).get("search", []):
        f = commons_file(hit["title"].removeprefix("File:"))
        time.sleep(0.3)
        if f and f["h"] and f["w"] and f["h"] >= f["w"] * 0.9:
            return {"u": f["u"], "s": "Wikimedia Commons (theme)", "p": f["p"], "cr": f["cr"]}
    return None


# ---------- main ----------

def candidates() -> list[dict]:
    books = json.loads(BOOKS.read_text())["books"]
    marathons = json.loads(MARATHONS.read_text())["marathons"]
    hints = json.loads(HINTS.read_text()) if HINTS.exists() else {}
    enrich = json.loads(ENRICH.read_text()) if ENRICH.exists() else {}
    out = []
    for b in books:
        if b.get("c"):
            continue  # the catalog already has an Open Library cover
        e = enrich.get(str(b["id"])) or {}
        out.append({"key": str(b["id"]), "q": b["t"], "a": b.get("a") or "", "isbn": b.get("isbn"), "ol": e.get("olCover"), "wd": e.get("wd")})
    for m in marathons:
        tradition = m.get("tradition") or ""
        author = "" if m.get("shelf") == "Scripture" else tradition
        out.append({"key": f"m:{m['id']}", "q": m["title"], "a": author, "isbn": None, "ol": None, "wd": None})
    keys = {c["key"] for c in out}
    for k, h in hints.items():  # a read-a-thon on its way (hinted before it is in marathons.json)
        if k.startswith("m:") and k not in keys:
            out.append({"key": k, "q": h.get("q", k[2:]), "a": "", "isbn": None, "ol": None, "wd": None})
    for c in out:
        h = hints.get(c["key"]) or {}
        c["q"] = h.get("q", c["q"])
        c["a"] = h.get("a", c["a"])
        c["wd"] = h.get("wd", c["wd"])
        c["theme"] = h.get("theme")
        c["url"] = h.get("url")
        c["none"] = h.get("none", False)
        c["sources"] = h.get("sources")  # e.g. ["theme"]: a title too common to search for by name
    return out


def find(c: dict) -> dict | None:
    if c["none"]:
        return None
    if c["url"]:
        return {"u": c["url"], "s": "Hand-picked"}
    if c["ol"]:
        return {"u": ol_url(c["ol"]), "s": "Open Library"}
    for name, fn in [
        ("Open Library", lambda: open_library(c)),
        ("Google Books", lambda: google_books(c)),
        ("Internet Archive", lambda: internet_archive(c)),
        ("Wikidata", lambda: wikidata(c, c["wd"])),
        ("Library of Congress", lambda: library_of_congress(c)),
        ("Theme", lambda: theme(c)),
    ]:
        if c["sources"] and name.lower() not in c["sources"]:
            continue
        try:
            hit = fn()
        except Exception as e:  # noqa: BLE001 - one bad source must not stop the run
            print(f"    {name} failed: {e}", flush=True)
            hit = None
        if hit:
            return hit
    return None


def main(argv: list[str]) -> None:
    every = "--all" in argv
    only = {a for a in argv if not a.startswith("--")}
    covers: dict = json.loads(OUT.read_text()) if OUT.exists() else {}
    tried: dict = json.loads(TRIED.read_text()) if TRIED.exists() else {}
    today = dt.date.today()
    todo = []
    for c in candidates():
        k = c["key"]
        if only:
            if k in only:
                todo.append(c)
            continue
        if k in covers and not c["url"] and not c["none"]:
            continue  # cached
        last = tried.get(k)
        if last and not every and not c["url"] and (today - dt.date.fromisoformat(last)).days < RETRY_DAYS:
            continue
        todo.append(c)
    print(f"Looking for {len(todo)} covers (Google Books key: {'yes' if GKEY else 'no'})", flush=True)
    for i, c in enumerate(todo):
        hit = find(c)
        k = c["key"]
        if hit:
            covers[k] = hit
            tried.pop(k, None)
            COUNTS[hit["s"]] = COUNTS.get(hit["s"], 0) + 1
            print(f"  [{i + 1}/{len(todo)}] {k} {c['q'][:50]}: {hit['s']}", flush=True)
        else:
            covers.pop(k, None)
            tried[k] = today.isoformat()
            COUNTS["none"] = COUNTS.get("none", 0) + 1
            print(f"  [{i + 1}/{len(todo)}] {k} {c['q'][:50]}: none", flush=True)
        if (i + 1) % 25 == 0:
            save(covers, tried)
    save(covers, tried)
    print("Found by source:", json.dumps(COUNTS, indent=1), flush=True)
    keys = {c["key"] for c in candidates()}
    print(f"Books and read-a-thons without a catalog cover: {len(keys)}; covered now: {len(keys & covers.keys())}; still none: {len(keys - covers.keys())}")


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
