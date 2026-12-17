"""Text counts for the Book of Mormon read-a-thon edition's appendix.

Counts only the verse text in data/editions/book-of-mormon/text.json (1981 wording,
no headings or study aids), so our numbers differ a little from published counts.

Usage:
  python scripts/edition_analysis.py [KJV_OLD_TESTAMENT_JSON]

The optional file is old-testament.json from github.com/bcbooks/scriptures-json;
with it, the Isaiah counts are refreshed. Writes data/editions/book-of-mormon/analysis.json.
"""
import json, os, re, sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "data", "editions", "book-of-mormon")
OUT = os.path.join(SRC, "analysis.json")

SHORT = {"1 Nephi": "1 Nephi", "2 Nephi": "2 Nephi", "Words of Mormon": "W of M"}
WAR = {"battle", "battles", "sword", "swords", "army", "armies", "war", "wars", "slain", "slew", "fight", "fought", "warfare", "battle"}
DIVINE = [  # longest first, so "Lamb of God" is not also counted as "God"
    "Holy One of Israel", "Lamb of God", "Son of God", "Jesus Christ", "Holy Ghost", "Holy Spirit",
    "Messiah", "Redeemer", "Savior", "Creator", "Lamb", "Christ", "Jesus", "Lord", "God", "Father", "Son",
]


def words(t):
    return re.findall(r"[A-Za-z']+", t)


def main():
    tx = json.load(open(os.path.join(SRC, "text.json"), encoding="utf-8"))
    old = json.load(open(OUT)) if os.path.exists(OUT) else {}
    books, chapters, freq = [], [], Counter()
    divine = Counter()
    divine_book = []
    try:
        from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
        sia = SentimentIntensityAnalyzer()
    except ImportError:
        sia = None
    verses_all = []
    for b in tx["books"]:
        name = b["book"]
        bw = bcp = bv = bd = 0
        for c in b["chapters"]:
            cw = cwar = 0
            moods = []
            for v in c["verses"]:
                ws = words(v)
                lw = [w.lower() for w in ws]
                freq.update(lw)
                cw += len(ws)
                cwar += sum(1 for w in lw if w in WAR)
                bcp += len(re.findall(r"\bcame to pass\b", v))
                bv += 1
                rest = v
                for t in DIVINE:
                    n = len(re.findall(r"\b" + t + r"\b", rest))
                    if n:
                        divine[t] += n
                        bd += n
                        rest = re.sub(r"\b" + t + r"\b", " ", rest)
                if sia:
                    moods.append(sia.polarity_scores(v)["compound"])
                verses_all.append((name, c["n"], v))
            bw += cw
            ch = {"book": name, "n": c["n"], "words": cw, "war": cwar}
            if sia:
                ch["mood"] = round(sum(moods) / len(moods), 3)
            chapters.append(ch)
        books.append({"book": name, "words": bw, "verses": bv, "cameToPass": bcp, "divine": bd})
    total = sum(b["words"] for b in books)
    out = {
        "note": "Counted from the verse text only (1981 wording). Made by scripts/edition_analysis.py.",
        "totalWords": total,
        "totalVerses": sum(b["verses"] for b in books),
        "books": books,
        "chapters": chapters,
        "topWords": freq.most_common(12),
        "divine": divine.most_common(),
    }

    # Isaiah: a Book of Mormon verse quotes Isaiah when it shares at least half its
    # five-word runs with one KJV Isaiah verse.
    if len(sys.argv) > 1:
        ot = json.load(open(sys.argv[1], encoding="utf-8"))
        isa = next(b for b in ot["books"] if b["book"] == "Isaiah")
        grams = {}
        isa_len = {}
        for c in isa["chapters"]:
            isa_len[c["chapter"]] = len(c["verses"])
            for v in c["verses"]:
                lw = [w.lower() for w in words(v["text"])]
                for i in range(len(lw) - 4):
                    grams.setdefault(tuple(lw[i:i + 5]), set()).add((c["chapter"], v["verse"]))
        hit_isa = set()
        bom_hits = Counter()
        for name, cn, v in verses_all:
            lw = [w.lower() for w in words(v)]
            g = [tuple(lw[i:i + 5]) for i in range(len(lw) - 4)]
            if not g:
                continue
            cnt = Counter()
            for x in g:
                for ref in grams.get(x, ()):
                    cnt[ref] += 1
            if cnt:
                ref, n = cnt.most_common(1)[0]
                if n >= max(2, len(g) // 2):
                    hit_isa.add(ref)
                    bom_hits[name] += 1
        out["isaiah"] = {
            "chapters": [{"n": c, "verses": isa_len[c], "quoted": sum(1 for r in hit_isa if r[0] == c)} for c in sorted(isa_len)],
            "bomVerses": dict(bom_hits),
            "totalIsaiahVersesQuoted": len(hit_isa),
        }
    elif "isaiah" in old:
        out["isaiah"] = old["isaiah"]
    json.dump(out, open(OUT, "w"), indent=1, ensure_ascii=False)
    print("words", total, "verses", out["totalVerses"], "isaiah", out.get("isaiah", {}).get("totalIsaiahVersesQuoted"))


if __name__ == "__main__":
    main()
