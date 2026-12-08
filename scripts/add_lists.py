"""Merge the extra book lists in data/lists/ into src/data/books.json.

Each list is a plain-text file named in data/lists/lists.json, one book per line:
    Title | Author | Year            (Year optional)
    Title | Author | Year | =Existing Title   (to match a book already on the site
                                              under another title)
Award lists ("award": true) use "Award year | Title | Author"; the publication
year is taken as the year before the award.

Safe to run again: books from these lists are removed and re-added each time.
build_books.py calls this at the end, so a full rebuild keeps them.

Usage: python scripts/add_lists.py
"""
import json, os, re, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "src", "data")
LISTS_DIR = os.path.join(HERE, "..", "data", "lists")


def norm(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\(.*?\)", "", s)
    s = re.sub(r"^(the|a|an) ", "", s.strip())
    return re.sub(r"[^a-z0-9]+", "", s)


def surname(a):
    first = re.split(r",| and | illustrated by ", a or "")[0].split()
    return norm(first[-1]) if first else ""


def same_author(a, b):
    sa, sb = surname(a), surname(b)
    return not sa or not sb or sa in norm(b) or sb in norm(a)


def curly(s):
    return s.replace("'", "’")


def read_list(meta):
    rows = []
    with open(os.path.join(LISTS_DIR, meta["file"]), encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = [p.strip() for p in line.split("|")]
            alias = next((p[1:] for p in parts if p.startswith("=")), None)
            parts = [p for p in parts if not p.startswith("=")]
            if meta.get("award"):
                award, title, author = parts[0], parts[1], parts[2]
                year = int(award) - 1
            else:
                title, author = parts[0], parts[1]
                year = int(parts[2]) if len(parts) > 2 and parts[2] else None
            rows.append({"t": curly(title), "a": author, "y": year, "alias": alias})
    return rows


def merge(books_path=os.path.join(DATA, "books.json")):
    with open(os.path.join(LISTS_DIR, "lists.json"), encoding="utf-8") as f:
        metas = json.load(f)
    with open(books_path, encoding="utf-8") as f:
        data = json.load(f)
    ids = {m["id"] for m in metas}

    books = []
    for b in data["books"]:
        b["l"] = [l for l in b["l"] if l not in ids]
        if b["l"]:
            books.append(b)
    by_key = {}
    for b in books:
        by_key.setdefault(norm(b["t"]), b)

    for m in metas:
        for r in read_list(m):
            key = norm(r["alias"] or r["t"])
            b = by_key.get(key)
            if b is not None and not r["alias"] and not same_author(b["a"], r["a"]):
                # Same title, different book (e.g. two books called "Life After Life")
                key = key + "|" + surname(r["a"])
                b = by_key.get(key)
            if b is None:
                b = {"t": r["t"], "a": r["a"], "y": r["y"], "l": []}
                books.append(b)
                by_key[key] = b
            if m["id"] not in b["l"]:
                b["l"].append(m["id"])

    data["lists"] = [l for l in data["lists"] if l["id"] not in ids] + [
        {"id": m["id"], "name": m["name"], "by": m["by"], "url": m["url"], "audience": m["audience"]}
        for m in metas
    ]
    books.sort(key=lambda b: (-len(b["l"]), norm(b["t"])))
    for i, b in enumerate(books):
        b["id"] = i
    data["books"] = books
    with open(books_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print(len(books), "books,", len(data["lists"]), "lists after adding", len(metas), "extra lists")


if __name__ == "__main__":
    merge()
