"""Count words per verse for the public-domain texts used by read-aloud marathons.

Writes data/marathons/texts/<text>.json:
    {"id", "name", "source", "books": [{"name", "chapters": [[words per verse], ...]}]}

Sources (both public domain, fetched as JSON):
  - King James Version: github.com/thiagobodruk/bible (json/en_kjv.json)
  - Book of Mormon (1981 text): github.com/bcbooks/scriptures-json (book-of-mormon.json)

Word counts are only used for pacing. Groups may read any translation; counts
differ by a few percent between translations, which the pacing tools absorb.

Usage: python scripts/count_marathon_words.py <downloaded en_kjv.json> <downloaded book-of-mormon.json>
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "data", "marathons", "texts")


def words(s):
    return len(s.split())


def write(name, data):
    with open(os.path.join(OUT, name + ".json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")


def main(kjv_path, bom_path):
    kjv = json.load(open(kjv_path, encoding="utf-8-sig"))
    write("kjv-new-testament", {
        "id": "kjv-new-testament",
        "name": "New Testament (King James Version)",
        "source": "https://github.com/thiagobodruk/bible",
        "books": [{"name": b["name"], "chapters": [[words(v) for v in c] for c in b["chapters"]]} for b in kjv[39:]],
    })
    bom = json.load(open(bom_path, encoding="utf-8"))
    write("book-of-mormon", {
        "id": "book-of-mormon",
        "name": "The Book of Mormon",
        "source": "https://github.com/bcbooks/scriptures-json",
        "books": [{"name": b["book"], "chapters": [[words(v["text"]) for v in c["verses"]] for c in b["chapters"]]} for b in bom["books"]],
    })


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
