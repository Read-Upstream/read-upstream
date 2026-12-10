"""Write estimated word counts for books whose text we haven't counted (no text is used or stored).

In-copyright books stay estimated. The public-domain seasonal books (Frankenstein,
The Secret Garden, Tom Sawyer, The Chimes, Pride and Prejudice, Douglass's Narrative,
Common Sense, The Red Badge of Courage, Little Women) can move to exact counts in count_marathon_words.py.

Chapter lengths are rough estimates from each book's published length, split into
~150-word parts so the role sheet can hand out turns. Pages say they're estimates;
groups time their own pace on the marathon page.

Usage: python scripts/estimate_marathon_words.py
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "data", "marathons", "texts")

BOOKS = {
    "the-hobbit": {
        "name": "The Hobbit (estimated word counts)",
        "books": [("Chapter", [8700, 5400, 3200, 4600, 6300, 6700, 8600, 7600, 5100, 3900, 2700, 6300, 4800, 3000, 4300, 2800, 4800, 3800, 2400])],
    },
    "anxious-generation": {
        "name": "The Anxious Generation (estimated word counts)",
        "books": [
            ("Introduction", [3500]),
            ("Chapter", [6000, 6000, 7000, 6000, 8000, 7000, 7000, 6000, 4500, 5000, 5500, 7000]),
            ("Conclusion", [2000]),
        ],
    },
    "frankenstein": {
        "name": "Frankenstein, 1818 text (estimated word counts)",
        "books": [("Letter", [1500, 1300, 300, 2300]), ("Chapter", [2900] * 24)],
    },
    "secret-garden": {
        "name": "The Secret Garden (estimated word counts)",
        "books": [("Chapter", [2980] * 27)],
    },
    "tom-sawyer": {
        "name": "The Adventures of Tom Sawyer (estimated word counts)",
        "books": [("Chapter", [2010] * 35), ("Conclusion", [250])],
    },
    "the-chimes": {
        "name": "The Chimes (estimated word counts)",
        "books": [("Quarter", [8400, 7900, 8700, 6500])],
    },
    "pride-and-prejudice": {
        "name": "Pride and Prejudice (estimated word counts)",
        "books": [("Chapter", [2000] * 61)],
    },
    "frederick-douglass": {
        "name": "Narrative of the Life of Frederick Douglass (estimated word counts)",
        "books": [("Preface", [3600]), ("Chapter", [1400, 1900, 1700, 1300, 1500, 1700, 3300, 1800, 2100, 11800, 4500]), ("Appendix", [2300])],
    },
    "common-sense": {
        "name": "Common Sense (estimated word counts)",
        "books": [("Introduction", [500]), ("Section", [3000, 4500, 7500, 3800]), ("Appendix", [2500])],
    },
    "red-badge-of-courage": {
        "name": "The Red Badge of Courage (estimated word counts)",
        "books": [("Chapter", [1960] * 24)],
    },
    "little-women": {
        "name": "Little Women, both parts (estimated word counts)",
        "books": [("Chapter", [3940] * 47)],
    },
}


def parts(n, size=150):
    k = max(1, math.ceil(n / size))
    base = [n // k] * k
    for i in range(n % k):
        base[i] += 1
    return base


for tid, b in BOOKS.items():
    data = {
        "id": tid,
        "name": b["name"],
        "source": "Estimated from the published book; no text is stored",
        "unit": "part",
        "estimated": True,
        "books": [{"name": name, "chapters": [parts(n) for n in chs]} for name, chs in b["books"]],
    }
    with open(os.path.join(OUT, tid + ".json"), "w", encoding="utf-8") as f:
        json.dump(data, f, separators=(",", ":"))
        f.write("\n")
    print(tid, sum(sum(chs) for _, chs in b["books"]))
