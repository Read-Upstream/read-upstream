"""Build src/data/books.json from an .xlsx export of the "Most Noteworthy Books"
sheet plus src/data/foundation-list.json.

Usage: python scripts/build_books.py path/to/books.xlsx [covers.json]
Requires openpyxl. Then merges the extra lists in data/lists/ (see add_lists.py). Affiliate parameters are stripped from every Amazon link.
"""
import json, re, sys, unicodedata, os

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "src", "data")

LISTS = [
    # id, column in "Book Appearance", name, publisher, url, audience
    ("bestsellers", 1, "List of Best-Selling Books", "Wikipedia", "https://en.wikipedia.org/wiki/List_of_best-selling_books", "all"),
    ("britannica-12", 3, "12 Novels Considered the “Greatest Book Ever Written”", "Encyclopaedia Britannica", "https://www.britannica.com/list/12-novels-considered-the-greatest-book-ever-written", "adult"),
    ("oedb-50", 5, "The 50 Most Influential Books of All Time", "Open Education Database", "https://oedb.org/ilibrarian/50_books_that_changed_the_world/", "adult"),
    ("bokklubben", 7, "Bokklubben World Library", "Norwegian Book Clubs", "https://en.wikipedia.org/wiki/Bokklubben_World_Library", "adult"),
    ("tjed-children", 9, "The Classics: Children and Family Reading", "TJEd", "https://tjed.org/resources/classics/", "kids"),
    ("tjed-youth", 11, "The Classics: Youth", "TJEd", "https://tjed.org/resources/classics/", "kids"),
    ("tjed-adults", 13, "The Classics: Adults", "TJEd", "https://tjed.org/resources/classics/", "adult"),
    ("aom-100", 15, "100 Books Every Man Should Read", "The Art of Manliness", "https://www.artofmanliness.com/articles/100-books-every-man-read/", "adult"),
    ("peterson", 17, "Jordan Peterson’s Great Books", "Jordan B. Peterson", "https://www.jordanbpeterson.com/great-books/", "adult"),
    ("bbc-11", 19, "The 11 Greatest Children’s Books", "BBC Culture", "http://www.bbc.com/culture/story/20150402-the-11-greatest-childrens-books", "kids"),
    ("booktrust-100", 21, "100 Best Books for Children", "BookTrust", "https://www.booktrust.org.uk/books-and-reading/our-recommendations/100-best-books/", "kids"),
    ("nypl-110", 23, "110 Best Books for Kids 2020", "New York Public Library", "https://www.nypl.org/childrens100", "kids"),
    ("rd-25", 25, "25 Best Children’s Books Ever Written", "Reader’s Digest", "https://www.rd.com/culture/the-best-childrens-books-ever-written/", "kids"),
    ("time-100", 27, "The 100 Best Children’s Books of All Time", "TIME", "https://time.com/100-best-childrens-books/", "kids"),
    ("reedsy-125", 29, "125 Best Children’s Books of All Time", "Reedsy Discovery", "https://reedsy.com/discovery/blog/best-childrens-books", "kids"),
    ("csm-50", 31, "50 Books All Kids Should Read Before They’re 12", "Common Sense Media", "https://www.commonsensemedia.org/lists/50-books-all-kids-should-read-before-theyre-12", "kids"),
]


def norm(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\(.*?\)", "", s)
    s = re.sub(r"^(the|a|an) ", "", s.strip())
    return re.sub(r"[^a-z0-9]+", "", s)


def clean_title(t):
    if isinstance(t, float):
        t = str(int(t))
    return re.sub(r"\s+", " ", str(t)).strip().replace("’", "’")


def plain_amazon(url):
    if not url or "amazon." not in str(url):
        return None
    m = re.search(r"/(?:gp/product|dp)/([0-9A-Z]{10})", str(url))
    return f"https://www.amazon.com/dp/{m.group(1)}" if m else None


def asin(url):
    m = re.search(r"/(?:gp/product|dp)/([0-9A-Z]{10})", str(url or ""))
    return m.group(1) if m else None


def year(v):
    try:
        y = int(float(v))
        return y if -3000 < y < 2100 else None
    except (TypeError, ValueError):
        return None


def main(xlsx, covers_path=None):
    import openpyxl

    wb = openpyxl.load_workbook(xlsx, data_only=True)
    master = {}
    for r in list(wb["Master List"].iter_rows(values_only=True))[1:]:
        if r[1] is None:
            continue
        master[norm(clean_title(r[1]))] = r

    books = {}
    for r in list(wb["Book Appearance"].iter_rows(values_only=True))[1:]:
        if r[0] is None:
            continue
        title = clean_title(r[0])
        lists = [lid for lid, col, *_ in LISTS if r[col]]
        if not lists:
            continue
        m = master.get(norm(title))
        amz = plain_amazon(m[9]) if m else None
        isbn = None
        a = asin(m[9]) if m else None
        if a and a[0].isdigit():
            isbn = a
        b = {
            "t": title,
            "a": (str(r[35]).strip() if r[35] else (m[2] if m else "")) or "",
            "y": year(r[36]),
            "l": lists,
        }
        if amz:
            b["amz"] = amz
        aud = plain_amazon(m[11]) if m else None
        if aud:
            b["aud"] = aud
        if isbn:
            b["isbn"] = isbn
        if m and m[19] in ("Children", "Adult"):
            b["k"] = m[19] == "Children"
        key = norm(title)
        if key in books:
            books[key]["l"] = sorted(set(books[key]["l"]) | set(lists))
        else:
            books[key] = b

    # The foundation's own list
    with open(os.path.join(DATA, "foundation-list.json")) as f:
        foundation = json.load(f)
    lists_out = [
        {"id": lid, "name": name, "by": by, "url": url, "audience": aud}
        for lid, _c, name, by, url, aud in LISTS
    ]
    lists_out.insert(0, {
        "id": foundation["id"], "name": foundation["name"], "by": foundation["by"],
        "url": foundation.get("url"), "audience": "adult", "note": foundation["note"],
    })
    for fb in foundation["books"]:
        key = norm(fb["t"])
        if key in books:
            books[key]["l"] = [foundation["id"]] + books[key]["l"]
        else:
            b = {"t": fb["t"], "a": fb["a"], "y": fb.get("y"), "l": [foundation["id"]]}
            books[key] = b
        if fb.get("topic"):
            books[key]["topic"] = fb["topic"]
        if fb.get("hours"):
            books[key]["hrs"] = fb["hours"]

    covers = {}
    if covers_path and os.path.exists(covers_path):
        with open(covers_path) as f:
            covers = json.load(f)
    out_books = []
    for key, b in books.items():
        c = covers.get(key)
        if c:
            b["c"] = c
        out_books.append(b)
    out_books.sort(key=lambda b: (-len(b["l"]), norm(b["t"])))
    for i, b in enumerate(out_books):
        b["id"] = i
    with open(os.path.join(DATA, "books.json"), "w") as f:
        json.dump({"lists": lists_out, "books": out_books}, f, ensure_ascii=False, separators=(",", ":"))
    print(len(out_books), "books,", len(lists_out), "lists,", sum(1 for b in out_books if "c" in b), "covers")

    # The extra lists kept as text files in data/lists/
    sys.path.insert(0, HERE)
    from add_lists import merge
    merge()
    apply_fixes()


def apply_fixes():
    """Hand corrections from data/catalog/fixes.json (wrong author, year or edition in the source sheet)."""
    path = os.path.join(HERE, "..", "data", "catalog", "fixes.json")
    if not os.path.exists(path):
        return
    with open(path) as f:
        fixes = {k: v for k, v in json.load(f).items() if not k.startswith("_")}
    out = os.path.join(DATA, "books.json")
    with open(out) as f:
        data = json.load(f)
    for b in data["books"]:
        for k, v in fixes.get(b["t"], {}).items():
            if k.startswith("_"):
                continue
            if v is None:
                b.pop(k, None)
            else:
                b[k] = v
    with open(out, "w") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    if sys.argv[1:] == ["--fixes"]:
        apply_fixes()
        sys.exit()
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
