"""Count words for the public-domain texts used by read-aloud marathons.

Writes data/marathons/texts/<text>.json:
    {"id", "name", "source", "unit", "books": [{"name", "chapters": [[words per unit], ...]}]}
where a unit is a verse (scripture) or a paragraph (prose). Turns on the role sheet
end at a unit break.

Download these into one folder first (all public domain):
  en_kjv.json                github.com/thiagobodruk/bible (json/en_kjv.json)
  book-of-mormon.json        github.com/bcbooks/scriptures-json
  doctrine-and-covenants.json github.com/bcbooks/scriptures-json
  46.txt                     Project Gutenberg 46, A Christmas Carol (via GITenberg)
  120.txt                    Project Gutenberg 120, Treasure Island (via GITenberg)
  1728.txt                   Project Gutenberg 1728, The Odyssey, Butcher & Lang (via GITenberg)

Word counts are only used for pacing. Groups may read any edition or translation.

Usage: python scripts/count_marathon_words.py <download folder>
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "data", "marathons", "texts")


def words(s):
    return len(s.split())


def write(data):
    with open(os.path.join(OUT, data["id"] + ".json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")


def lines_of(path, encoding="utf-8"):
    with open(path, encoding=encoding, errors="replace") as f:
        return f.read().replace("\r", "").split("\n")


def paragraphs(lines):
    out, cur = [], []
    for ln in lines + [""]:
        if ln.strip():
            cur.append(ln.strip())
        elif cur:
            n = words(" ".join(cur))
            if n:
                out.append(n)
            cur = []
    return out


def prose(lines, heading, end, name):
    """Split lines into chapters at lines matching `heading`, stopping at `end`."""
    starts = [i for i, ln in enumerate(lines) if re.fullmatch(heading, ln.strip())]
    stop = next(i for i, ln in enumerate(lines) if i > starts[-1] and re.search(end, ln))
    bounds = starts + [stop]
    return [{"name": name, "chapters": [paragraphs(lines[a + 1 : b]) for a, b in zip(bounds, bounds[1:])]}]


def main(d):
    kjv = json.load(open(os.path.join(d, "en_kjv.json"), encoding="utf-8-sig"))
    for tid, name, books in (("kjv-old-testament", "Old Testament (King James Version)", kjv[:39]),
                             ("kjv-new-testament", "New Testament (King James Version)", kjv[39:])):
        write({"id": tid, "name": name, "source": "https://github.com/thiagobodruk/bible", "unit": "verse",
               "books": [{"name": b["name"], "chapters": [[words(v) for v in c] for c in b["chapters"]]} for b in books]})

    bom = json.load(open(os.path.join(d, "book-of-mormon.json"), encoding="utf-8"))
    write({"id": "book-of-mormon", "name": "The Book of Mormon", "source": "https://github.com/bcbooks/scriptures-json", "unit": "verse",
           "books": [{"name": b["book"], "chapters": [[words(v["text"]) for v in c["verses"]] for c in b["chapters"]]} for b in bom["books"]]})

    dc = json.load(open(os.path.join(d, "doctrine-and-covenants.json"), encoding="utf-8"))
    write({"id": "doctrine-and-covenants", "name": "The Doctrine and Covenants", "source": "https://github.com/bcbooks/scriptures-json", "unit": "verse",
           "books": [{"name": "D&C", "chapters": [[words(v["text"]) for v in s["verses"]] for s in dc["sections"]]}]})

    write({"id": "christmas-carol", "name": "A Christmas Carol (Project Gutenberg 46)", "source": "https://www.gutenberg.org/ebooks/46", "unit": "paragraph",
           "books": prose(lines_of(os.path.join(d, "46.txt")), r"STAVE [IV]+:\s+.*", r"End of the Project Gutenberg", "Stave")})
    write({"id": "treasure-island", "name": "Treasure Island (Project Gutenberg 120)", "source": "https://www.gutenberg.org/ebooks/120", "unit": "paragraph",
           "books": prose(lines_of(os.path.join(d, "120.txt"))[140:], r"\d{1,2}", r"END OF THIS PROJECT GUTENBERG", "Chapter")})
    write({"id": "odyssey", "name": "The Odyssey, Butcher and Lang translation (Project Gutenberg 1728)", "source": "https://www.gutenberg.org/ebooks/1728", "unit": "paragraph",
           "books": prose(lines_of(os.path.join(d, "1728.txt"), "latin-1"), r"Book [IVXL]+", r"End of Project Gutenberg", "Book")})


if __name__ == "__main__":
    main(sys.argv[1])
