"""Build read-aloud marathon data for the site from data/marathons/.

Each marathon is data/marathons/<id>.json (listed in marathons.json). A chunk is a
range of whole chapters, "from" and "to" written like "2 Nephi 12". An optional
"books" list limits the marathon to some books of the text (e.g. the Gospels). The script
checks that the chunks cover the whole text, in order, with nothing skipped,
then adds word and verse counts from data/marathons/texts/.

Writes:
  src/data/marathons.json        what the pages need (no per-verse counts)
  public/read-a-thons/<id>.json     the same plus per-verse word counts, served at
                                 readupstream.org/read-a-thons/<id>.json as open data
                                 (CC BY 4.0) and used by the role sheet

Usage: python scripts/build_marathons.py
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
SRC = os.path.join(ROOT, "data", "marathons")
OUT_SITE = os.path.join(ROOT, "src", "data", "marathons.json")
OUT_PUBLIC = os.path.join(ROOT, "public", "read-a-thons")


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


# Standard formats offered for every book whose length fits, after the book's own
# presets. Breaks land at the chunk boundary nearest each meal time; the planner
# stretches the pace to fit. A format fits if the group reads 130 to 215 words a minute.
FORMATS = [
    ("evening", "One evening", [("Evening", "18:00", "21:30")], [("Hot cocoa", "19:45", 15)]),
    ("morning", "One morning", [("Morning", "08:30", "11:30")], [("Snack", "10:00", 15)]),
    ("afternoon", "One afternoon", [("Afternoon", "12:30", "17:30")], [("Snack", "15:00", 15)]),
    ("day", "One day", [("Saturday", "08:30", "18:00")], [("Activity", "10:45", 20), ("Lunch", "12:30", 45), ("Activity", "15:30", 20)]),
    ("long-day", "One long day", [("Saturday", "07:30", "21:30")], [("Activity", "10:15", 20), ("Lunch", "12:30", 45), ("Activity", "15:30", 20), ("Dinner", "18:00", 45)]),
    ("fri-sat", "Friday night and Saturday", [("Friday", "18:00", "21:30"), ("Saturday", "08:30", "18:00")], [("Lunch", "12:30", 45), ("Activity", "15:30", 20)]),
    ("weekend", "Weekend read-a-thon", [("Friday", "17:00", "24:00"), ("Saturday", "07:00", "20:00")], [("Dinner", "18:45", 45), ("Lunch", "12:30", 45), ("Activity", "15:30", 20)]),
    ("two-evenings", "Two evenings", [("Evening 1", "18:00", "21:30"), ("Evening 2", "18:00", "21:30")], [("Snack", "19:45", 15), ("Snack", "19:45", 15)]),
    ("two-long-days", "Two long days", [("Day 1", "07:00", "22:30"), ("Day 2", "07:00", "22:30")], [("Lunch", "12:30", 45), ("Dinner", "18:00", 45), ("Lunch", "12:30", 45), ("Dinner", "18:00", 45)]),
    ("two-days", "Two full days", [("Day 1", "08:00", "20:00"), ("Day 2", "08:00", "20:00")], [("Lunch", "12:30", 45), ("Dinner", "17:30", 45), ("Lunch", "12:30", 45), ("Dinner", "17:30", 45)]),
]
# 175 at most: reading as fast as he could, Jordan managed about 196 words a minute, beyond what
# his young men could follow (11 Dec). Keep in step with WPM_HIGH in src/lib/book-marathon.ts.
WPM_LOW, WPM_HIGH, WPM_STEADY = 130, 175, 160


def mins(t):
    h, m = t.split(":")
    return int(h) * 60 + int(m)


def standard_formats(chunks, own):
    """Formats from FORMATS that fit this book and aren't already among its own presets."""
    words = sum(c["words"] for c in chunks)
    names = {p["name"] for p in own}
    ids = {p["id"] for p in own}
    out = []
    for fid, name, days, meals in FORMATS:
        if name in names:
            continue
        span = sum((mins(e) if mins(e) > mins(s) else mins(e) + 1440) - mins(s) for _, s, e in days)
        avail = span - sum(m for *_, m in meals)
        wpm = words / max(1, avail)
        if not WPM_LOW <= wpm <= WPM_HIGH:
            continue
        # Walk the chunks at this pace, splitting days by share of words, and put each
        # break after the chunk that ends nearest its time on its day.
        day_words = [((mins(e) if mins(e) > mins(s) else mins(e) + 1440) - mins(s)) for _, s, e in days]
        total = sum(day_words)
        breaks, n, used = [], 0, 0
        meal_iter = list(meals)
        for di, (_, s, e) in enumerate(days):
            share = words * day_words[di] / total if di < len(days) - 1 else words - used
            t, w, day_chunks = mins(s), 0, []
            while n < len(chunks) and (w < share * 0.98 or di == len(days) - 1):
                w += chunks[n]["words"]
                t += chunks[n]["words"] / wpm
                day_chunks.append((chunks[n]["n"], t))
                n += 1
            used += w
            end = mins(e) if mins(e) > mins(s) else mins(e) + 1440
            for label, at, length in list(meal_iter):
                target = mins(at)
                if not mins(s) < target < end:
                    continue
                meal_iter.remove((label, at, length))
                cands = [(abs(ct - target), cn) for cn, ct in day_chunks if cn < len(chunks)]
                if cands:
                    after = min(cands)[1]
                    if all(b["after"] != after for b in breaks):
                        breaks.append({"after": after, "label": label, "minutes": length})
        fid2 = fid if fid not in ids else f"{fid}-std"
        out.append({
            "id": fid2, "name": name,
            "days": [{"label": l, "start": s, "end": e} for l, s, e in days],
            "breaks": sorted(breaks, key=lambda b: b["after"]),
        })
    # Always offer your own times, one day or two; the planner fits the pace.
    for fid, name, days, mid in (("own-1", "Your own times: one day", [("The day", "09:00", "17:00")], 0.5),
                                 ("own-2", "Your own times: two days", [("Day 1", "09:00", "17:00"), ("Day 2", "09:00", "17:00")], 0.25)):
        k = max(1, min(len(chunks) - 1, round(len(chunks) * mid)))
        out.append({"id": fid, "name": name, "days": [{"label": l, "start": a, "end": b} for l, a, b in days],
                    "breaks": [{"after": k, "label": "Lunch", "minutes": 45}] if len(chunks) > 1 else []})
    return out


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
    spec["presets"] = spec.get("presets", []) + standard_formats(chunks, spec.get("presets", []))
    meta = {k: spec[k] for k in ("id", "title", "shelf", "season", "tradition", "about", "edition", "contributors", "presets") if k in spec}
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
