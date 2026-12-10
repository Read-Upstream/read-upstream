"""Build read-aloud marathon data for the site from data/marathons/.

Each marathon is data/marathons/<id>.json (listed in marathons.json). A chunk is a
range of whole chapters, "from" and "to" written like "2 Nephi 12". An optional
"books" list limits the marathon to some books of the text (e.g. the Gospels). The script
checks that the chunks cover the whole text, in order, with nothing skipped,
then adds word and verse counts from data/marathons/texts/.

Writes:
  src/data/marathons.json        what the pages need (no per-verse counts)
  public/marathons/<id>.json     the same plus per-verse word counts, served at
                                 readupstream.org/marathons/<id>.json as open data
                                 (CC BY 4.0) and used by the role sheet

Usage: python scripts/build_marathons.py
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
SRC = os.path.join(ROOT, "data", "marathons")
OUT_SITE = os.path.join(ROOT, "src", "data", "marathons.json")
OUT_PUBLIC = os.path.join(ROOT, "public", "marathons")


def parse_ref(ref):
    m = re.fullmatch(r"(.+?)\s+(\d+)", ref.strip())
    if not m:
        sys.exit(f"Can't read reference: {ref!r} (write it like '2 Nephi 12')")
    return m.group(1), int(m.group(2))


def label_for(c, a, b):
    if c.get("label"):
        return c["label"]
    (ba, ca), (bb, cb) = a, b
    if ba == bb:
        return f"{ba} {ca}" if ca == cb else f"{ba} {ca}–{cb}"
    return f"{ba} {ca} – {bb} {cb}"


def build_one(mid):
    spec = json.load(open(os.path.join(SRC, mid + ".json"), encoding="utf-8"))
    text = json.load(open(os.path.join(SRC, "texts", spec["text"] + ".json"), encoding="utf-8"))
    books = [b for b in text["books"] if not spec.get("books") or b["name"] in spec["books"]]
    order = [(b["name"], i + 1) for b in books for i in range(len(b["chapters"]))]
    verses = {(b["name"], i + 1): ch for b in text["books"] for i, ch in enumerate(b["chapters"])}
    index = {k: n for n, k in enumerate(order)}
    nchap = {b["name"]: len(b["chapters"]) for b in books}
    pos = 0
    chunks, public_chunks = [], []
    for n, c in enumerate(spec["chunks"], 1):
        a, b = parse_ref(c["from"]), parse_ref(c["to"])
        for r, raw in ((a, c["from"]), (b, c["to"])):
            if r not in index:
                sys.exit(f"{mid}: chunk {n}: no such chapter {raw!r} in {spec['text']}")
        if index[a] != pos:
            sys.exit(f"{mid}: chunk {n} starts at {c['from']} but the previous chunk ended before {order[pos][0]} {order[pos][1]}. Chunks must cover every chapter in order.")
        if index[b] < index[a]:
            sys.exit(f"{mid}: chunk {n} ends before it starts")
        chs = order[index[a]: index[b] + 1]
        pos = index[b] + 1
        words = sum(sum(verses[k]) for k in chs)
        out = {
            "n": n,
            "label": label_for(c, a, b),
            "from": c["from"],
            "to": c["to"],
            "words": words,
            "verses": sum(len(verses[k]) for k in chs),
            "difficulty": int(c.get("difficulty", 3)),
        }
        if c.get("setup"):
            out["setup"] = c["setup"]
        chunks.append(out)
        public_chunks.append({**out, "chapters": [{"book": k[0], "chapter": k[1], "words": verses[k], **({"single": True} if nchap[k[0]] == 1 else {})} for k in chs]})
    if pos != len(order):
        sys.exit(f"{mid}: chunks stop at {order[pos - 1][0]} {order[pos - 1][1]}; the text continues to {order[-1][0]} {order[-1][1]}. A marathon reads every chapter.")
    for p in spec.get("presets", []):
        for br in p.get("breaks", []):
            if not 1 <= br["after"] <= len(chunks):
                sys.exit(f"{mid}: preset {p['id']}: break after chunk {br['after']} doesn't exist")
    meta = {k: spec[k] for k in ("id", "title", "shelf", "season", "tradition", "about", "edition", "finish", "contributors", "presets") if k in spec}
    meta["unit"] = text.get("unit", "verse")
    meta["estimated"] = bool(text.get("estimated"))
    meta["textName"] = text["name"]
    meta["textSource"] = text["source"]
    meta["words"] = sum(c["words"] for c in chunks)
    meta["chapters"] = len(order)
    site = {**meta, "chunks": chunks}
    public = {**meta, "license": "CC BY 4.0, Read Upstream (readupstream.org)", "chunks": public_chunks}
    with open(os.path.join(OUT_PUBLIC, mid + ".json"), "w", encoding="utf-8") as f:
        json.dump(public, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print(f"{mid}: {len(chunks)} chunks, {meta['words']:,} words, {meta['chapters']} chapters")
    return site


def main():
    os.makedirs(OUT_PUBLIC, exist_ok=True)
    ids = json.load(open(os.path.join(SRC, "marathons.json")))["marathons"]
    site = [build_one(mid) for mid in ids]
    with open(OUT_SITE, "w", encoding="utf-8") as f:
        json.dump({"marathons": site}, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
