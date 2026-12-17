"""Build read-a-thon editions: the full text of a book, split into the same sessions as its
read-a-thon, with kid-friendly word help, name pronunciations, tidbits, a "story so far"
to open each session, a question at each break and reader hand-off marks.

Source files, all in data/editions/<id>/ (CC BY 4.0, except the text, which is public domain):
  edition.json   title, which read-a-thon it follows, notes on the text and credits
  text.json      the text: books > chapters > verses (made once with --import-bom)
  words.json     [{word, forms, def, say?}]   hard words, defined at first use in each session
  names.json     {names: {Name: respelling}}  names, respelled at first use in each session
  sessions.json  {sessions: [{storySoFar, question: {q, a}}]}, one per read-a-thon chunk
  tidbits.json   {tidbits: [{ref, kind, title, text, sources}]}

Writes src/data/editions/<id>/index.json (the edition and its session list) and
src/data/editions/<id>/<n>.json (one session, ready to render).

Usage:
  python scripts/build_editions.py                      build every edition
  python scripts/build_editions.py --import-bom FILE    make data/editions/book-of-mormon/text.json
                                                        from github.com/bcbooks/scriptures-json
                                                        book-of-mormon.json (verse text and the
                                                        book headings only; no study aids)
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
SRC = os.path.join(ROOT, "data", "editions")
OUT = os.path.join(ROOT, "src", "data", "editions")
MARATHONS = os.path.join(ROOT, "data", "marathons")
SITE_MARATHONS = os.path.join(ROOT, "src", "data", "marathons.json")  # run build_marathons.py first

WPM = 160  # keep in step with STEADY_WPM in src/lib/marathons.ts
HANDOFF_WORDS = 480  # about three minutes aloud: pass the book on at the first verse end after this


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def dump(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")


def import_bom(path):
    d = load(path)
    tp = d["title_page"]
    text = {
        "title": tp["title"],
        "titlePage": {"subtitle": tp["subtitle"], "text": tp["text"], "translatedBy": tp.get("translated_by", "")},
        "witnesses": [{"title": t["title"], "text": t["text"]} for t in d.get("testimonies", [])],
        "books": [],
    }
    for b in d["books"]:
        book = {"book": b["book"], "fullTitle": b.get("full_title", b["book"]), "heading": b.get("heading", ""), "chapters": []}
        for c in b["chapters"]:
            ch = {"n": c["chapter"], "verses": [v["text"] for v in c["verses"]]}
            if c.get("heading"):
                ch["heading"] = c["heading"]
            book["chapters"].append(ch)
        text["books"].append(book)
    out = os.path.join(SRC, "book-of-mormon", "text.json")
    dump(out, text)
    print(f"Wrote {os.path.relpath(out, ROOT)}")


def parse_ref(ref):
    m = re.fullmatch(r"(.+?)\s+(\d+)(?::(\d+))?", ref.strip())
    if not m:
        sys.exit(f"Can't read reference: {ref!r}")
    return m.group(1), int(m.group(2)), int(m.group(3)) if m.group(3) else None


def count(s):
    return len(s.split())


def matcher(words, names):
    """One regex for every word form and name. Longest first so phrases win over single words."""
    keys = {}
    for i, w in enumerate(words):
        for f in w["forms"]:
            keys[f.lower()] = ("w", i)
    for n in names:
        keys[n] = ("n", n)
    pats = sorted(keys, key=len, reverse=True)
    rx = re.compile(r"(?<![A-Za-z'-])(" + "|".join(re.escape(p) for p in pats) + r")(?![A-Za-z'-])", re.IGNORECASE)
    return rx, keys


def segments(text, rx, keys, seen):
    """Split a verse into plain text and the first use (in this session) of each word or name."""
    out, pos = [], 0
    for m in rx.finditer(text):
        hit = m.group(1)
        key = keys.get(hit) or keys.get(hit.lower())
        if key is None:
            continue
        kind, ident = key
        if kind == "n" and hit != ident:  # names match only with their capital letter
            continue
        mark = (kind, ident)
        if mark in seen:
            continue
        seen.add(mark)
        if m.start() > pos:
            out.append([text[pos:m.start()]])
        out.append([hit, kind, ident])
        pos = m.end()
    if pos < len(text):
        out.append([text[pos:]])
    return out


def build(eid):
    src = os.path.join(SRC, eid)
    ed = load(os.path.join(src, "edition.json"))
    text = load(os.path.join(src, "text.json"))
    words = load(os.path.join(src, "words.json"))
    names = load(os.path.join(src, "names.json"))
    sess = load(os.path.join(src, "sessions.json"))["sessions"]
    tidbits = load(os.path.join(src, "tidbits.json"))["tidbits"]
    marathon = load(os.path.join(MARATHONS, ed["readAThon"] + ".json"))
    chunks = marathon["chunks"]
    # Labels as the read-a-thon page shows them ("1 Nephi 1–11"), from the built read-a-thon data.
    built = next(m for m in load(SITE_MARATHONS)["marathons"] if m["id"] == ed["readAThon"])
    labels = [c["label"] for c in built["chunks"]]
    if len(chunks) != len(sess):
        sys.exit(f"{eid}: {len(chunks)} read-a-thon chunks but {len(sess)} sessions in sessions.json")

    books = [b["book"] for b in text["books"]]
    order = {}  # (book, chapter) -> position
    for b in text["books"]:
        for c in b["chapters"]:
            order[(b["book"], c["n"])] = len(order)
    flat = list(order)

    verses = {}
    for b in text["books"]:
        for c in b["chapters"]:
            for i, v in enumerate(c["verses"], 1):
                verses[f'{b["book"]} {c["n"]}:{i}'] = v

    by_ref = {}
    kinds = {"history", "word", "look", "evidence"}
    for t in tidbits:
        if t["ref"] not in verses:
            sys.exit(f"{eid}: tidbit {t['title']!r} points at {t['ref']}, which isn't in the text")
        if t["kind"] not in kinds:
            sys.exit(f"{eid}: tidbit {t['title']!r} has kind {t['kind']!r}; use one of {sorted(kinds)}")
        by_ref.setdefault(t["ref"], []).append({k: t[k] for k in ("kind", "title", "text", "sources")})

    rx, keys = matcher(words, names["names"])
    name_list = names["names"]
    sessions, placed = [], 0
    for n, (c, s) in enumerate(zip(chunks, sess), 1):
        a, b = parse_ref(c["from"])[:2], parse_ref(c["to"])[:2]
        if a not in order or b not in order:
            sys.exit(f"{eid}: chunk {n} ({c['from']} to {c['to']}) isn't in the text")
        chapters = flat[order[a]:order[b] + 1]
        blocks, seen, total, since, reader = [], set(), 0, 0, 1
        used_words, used_names = [], []
        last_book = None
        for bk, ch in chapters:
            book = text["books"][books.index(bk)]
            chap = book["chapters"][ch - 1]
            if bk != last_book and ch == 1:
                blocks.append({"t": "book", "title": book["fullTitle"], "heading": book.get("heading", "")})
            last_book = bk
            blocks.append({"t": "chapter", "book": bk, "n": ch, "heading": chap.get("heading", "")})
            for i, v in enumerate(chap["verses"], 1):
                ref = f"{bk} {ch}:{i}"
                segs = segments(v, rx, keys, seen)
                for sg in segs:
                    if len(sg) == 3:
                        (used_words if sg[1] == "w" else used_names).append(sg[2])
                blocks.append({"t": "v", "ref": ref, "v": i, "s": segs})
                for tb in by_ref.get(ref, []):
                    blocks.append({"t": "tidbit", **tb})
                    placed += 1
                w = count(v)
                total += w
                since += w
                if since >= HANDOFF_WORDS:
                    reader += 1
                    blocks.append({"t": "pass", "reader": reader, "minute": round(total / WPM)})
                    since = 0
        if blocks and blocks[-1]["t"] == "pass":
            blocks.pop()
        sessions.append({
            "n": n,
            "label": labels[n - 1],
            "difficulty": c.get("difficulty", 3),
            "setup": c.get("setup", ""),
            "storySoFar": s["storySoFar"],
            "question": s["question"],
            "words": total,
            "minutes": round(total / WPM),
            "handoffs": reader - 1,
            "names": [{"name": nm, "say": name_list[nm]} for nm in used_names],
            "glossary": [{"id": i, **{k: words[i][k] for k in ("word", "def", "say") if k in words[i]}} for i in used_words],
            "blocks": blocks,
        })

    if placed != len(tidbits):
        sys.exit(f"{eid}: placed {placed} of {len(tidbits)} tidbits; some refs fall outside every session")

    index = {
        **{k: ed[k] for k in ed if k != "readAThon"},
        "id": eid,
        "readAThon": ed["readAThon"],
        "title": ed.get("title") or text["title"],
        "titlePage": text.get("titlePage"),
        "witnesses": text.get("witnesses", []),
        "names": names.get("note", ""),
        "words": sum(x["words"] for x in sessions),
        "tidbits": len(tidbits),
        "glossarySize": len(words),
        "sessions": [{k: x[k] for k in ("n", "label", "difficulty", "storySoFar", "words", "minutes")} for x in sessions],
    }
    out = os.path.join(OUT, eid)
    dump(os.path.join(out, "index.json"), index)
    for x in sessions:
        dump(os.path.join(out, f'{x["n"]}.json'), {"edition": eid, **x})
    print(f"{eid}: {len(sessions)} sessions, {index['words']:,} words, {len(tidbits)} tidbits, {len(words)} glossary words")


def main():
    if len(sys.argv) == 3 and sys.argv[1] == "--import-bom":
        import_bom(sys.argv[2])
        return
    for eid in sorted(os.listdir(SRC)):
        if os.path.exists(os.path.join(SRC, eid, "edition.json")):
            build(eid)


if __name__ == "__main__":
    main()
