"""Print layout (US Letter, two columns) for a read-a-thon edition, for home printing while the text is drafted.

Verses run on in paragraphs. A paragraph ends only where a verse needs a note under it (a word explained or a name
respelled, each once in the whole book) or a tidbit follows it, and at each chapter.

Usage: python scripts/print_edition_html.py src/data/editions/<id> out.html data/editions/<id>
       node scripts/print_edition_pdf.js out.html out.pdf
"""
import json, html, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from edition_extras import icon_svg, journey_svg, parse_ref  # noqa: E402

D, OUT, SRC = sys.argv[1], sys.argv[2], sys.argv[3]
ix = json.load(open(f"{D}/index.json"))
words = json.load(open(f"{SRC}/words.json"))
names = json.load(open(f"{SRC}/names.json"))["names"]
DRAFT = sys.argv[4] if len(sys.argv) > 4 else "DRAFT"
treasures = json.load(open(f"{SRC}/treasures.json"))["sessions"] if os.path.exists(f"{SRC}/treasures.json") else []
stops = json.load(open(f"{SRC}/journey.json"))["stops"] if os.path.exists(f"{SRC}/journey.json") else []
STAR = {}  # (book, chapter, verse) -> True for the first verse of each treasure verse
for ss in treasures:
    for t in ss:
        bk, c, v1, v2 = parse_ref(t["ref"])
        for v in range(v1, v2 + 1):
            STAR[(bk, c, v)] = v == v1
people = json.load(open(f"{SRC}/people.json"))["people"] if os.path.exists(f"{SRC}/people.json") else []
pics = json.load(open(f"{SRC}/pictures.json")) if os.path.exists(f"{SRC}/pictures.json") else None
PIC = {}  # (book, chapter, verse) -> picture shown after that verse
for pc in (pics or {}).get("pictures", []):
    bk, c, v1, _ = parse_ref(pc["ref"])
    PIC[(bk, c, v1)] = pc
MOVE = {}  # (book, chapter, verse) -> stop number where the map marker moves
for k, st in enumerate(stops, 1):
    bk, c, v1, _ = parse_ref(st["ref"])
    MOVE[(bk, c, v1)] = k
LABEL = {"history": "Real history", "word": "Word story", "look": "Look closer", "evidence": "Evidence"}
e = html.escape

CSS = """
@page { size: 8.5in 11in; margin: 0.6in 0.6in 0.7in 0.6in; }
html { font-family: Newsreader, Georgia, serif; font-size: 8.25pt; line-height: 1.38; color: #111; }
body { margin: 0; }
.sans { font-family: Inter, Arial, sans-serif; }
h1, h2, h3, h4 { font-weight: 600; margin: 0; break-after: avoid; }
.title { break-after: page; text-align: center; padding-top: 3in; }
.title h1 { font-size: 28pt; line-height: 1.1; }
.title p { font-size: 11pt; }
.front { break-before: page; }
.front h2 { font-size: 14pt; margin-bottom: 6pt; }
.cols { columns: 2; column-gap: 0.3in; }
.session { break-before: page; }
.kicker { font-family: Inter, sans-serif; font-size: 6.5pt; letter-spacing: .12em; text-transform: uppercase; color: #555; }
.session-head h2 { font-size: 18pt; line-height: 1.15; margin-top: 2pt; }
.meta { font-family: Inter, sans-serif; font-size: 6.5pt; color: #555; margin-top: 2pt; }
.box { border: 0.6pt solid #333; border-radius: 3pt; padding: 5pt 7pt; margin: 6pt 0; break-inside: avoid; }
.box .k { font-family: Inter, sans-serif; font-size: 5.5pt; letter-spacing: .12em; text-transform: uppercase; color: #444; }
.top { display: grid; grid-template-columns: 1.3fr 1fr; gap: 0.3in; margin: 6pt 0 8pt; align-items: start; }
.sofar p { font-size: 9.5pt; margin: 2pt 0 0; }
.setup { font-family: Inter, sans-serif; font-size: 6.5pt; color: #333; }
.names { font-family: Inter, sans-serif; font-size: 6.5pt; line-height: 1.45; }
.names b { display: block; margin-bottom: 1pt; }
.book { break-inside: avoid; margin-top: 10pt; }
.book:first-child { margin-top: 0; }
.book h3 { font-size: 12pt; }
.hd { font-style: italic; font-size: 7.5pt; color: #333; margin: 2pt 0 0; }
.chap { margin-top: 8pt; break-after: avoid; }
.chap h4 { font-family: Inter, sans-serif; font-size: 7.5pt; }
p.v { margin: 2pt 0 0; orphans: 2; widows: 2; }
sup { font-family: Inter, sans-serif; font-size: 5pt; color: #555; vertical-align: 2.5pt; line-height: 0; margin-right: 1pt; }
.w { text-decoration: underline dotted; text-underline-offset: 1.5pt; }
.gloss { font-family: Inter, sans-serif; font-size: 7.5pt; color: #333; margin: 1.5pt 0 0 6pt; line-height: 1.35; }
.gloss b { font-weight: 600; }
.tb { font-family: Inter, sans-serif; font-size: 6.5pt; line-height: 1.38; }
.tb .t { font-weight: 600; font-size: 7pt; margin-top: 1pt; }
.tb .src { font-size: 5.5pt; color: #555; margin-top: 2pt; }
.q { margin-top: 10pt; }
.q p { margin: 2pt 0 0; }
.q .a { font-size: 7pt; color: #333; }
dl.gl { font-size: 7.5pt; } dl.gl dt { font-weight: 600; display: inline; } dl.gl dd { display: inline; margin: 0; } dl.gl div { margin: 0 0 2pt; break-inside: avoid; }
.small { font-size: 7pt; }
table.toc { width: 100%; border-collapse: collapse; font-family: Inter, sans-serif; font-size: 7.5pt; }
table.toc td { padding: 1pt 0; }
.star { font-weight: 600; }
.star sup { color: #111; font-weight: 600; }
.tv { font-family: Inter, sans-serif; font-size: 6.5pt; line-height: 1.45; margin-top: 5pt; }
.mapnote { font-family: Inter, sans-serif; font-size: 7.5pt; font-weight: 600; margin: 1.5pt 0 0 6pt; }
.mappage { break-before: page; break-after: page; }
.mappage svg { display: block; margin: 0 auto; }
.people { break-before: page; }
.people h2 { font-size: 14pt; margin-bottom: 6pt; }
.pgrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10pt 12pt; }
.person { break-inside: avoid; text-align: center; font-family: Inter, sans-serif; }
.person .ic { border: 1pt solid #111; border-radius: 50%; width: 0.95in; height: 0.95in; margin: 0 auto 3pt; display: flex; align-items: center; justify-content: center; }
.person .nm { font-family: Newsreader, Georgia, serif; font-size: 10.5pt; font-weight: 600; line-height: 1.15; }
.person .say { font-size: 6.5pt; color: #555; }
.person .rl { font-size: 7pt; line-height: 1.35; margin-top: 2pt; text-align: left; }
.person .ss { font-size: 6pt; color: #555; margin-top: 2pt; }
.pic { border: 1.6pt solid #111; border-radius: 3pt; padding: 5pt 7pt; margin: 6pt 0; break-inside: avoid; font-family: Inter, sans-serif; display: flex; gap: 7pt; align-items: center; }
.pic .num { font-size: 16pt; font-weight: 600; line-height: 1; min-width: 26pt; text-align: center; }
.pic .k { font-size: 5.5pt; letter-spacing: .12em; text-transform: uppercase; color: #444; }
.pic .t { font-size: 8pt; font-weight: 600; }
.bring { border: 1.6pt solid #111; border-radius: 3pt; padding: 6pt 8pt; margin: 0 0 8pt; break-inside: avoid; }
.mappage h2 { font-size: 14pt; margin-bottom: 2pt; }
"""

o = [f"""<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&display=block" rel="stylesheet">
<style>{CSS}</style></head><body>"""]
o.append(f'<section class="title"><h1>{e(ix["title"])}</h1><p>Read-a-thon edition for kids and families</p><p class="sans small" style="margin-top:3in">{e(DRAFT)} · not for sale</p></section>')

if pics:
    bring = (f'<div class="bring" style="margin-top:10pt"><div class="kicker">Bring this book with you</div><p style="font-size:10pt;margin:3pt 0"><b>{e(pics["book"])}</b> ({e(pics["publisher"])}, {pics["year"]}). Free online at {e(pics["online"])}.</p><p class="small" style="margin:0">The text shows a box with a number, like <b>67</b>, where a picture fits. That is the number of that picture in the {e(pics["book"])}, printed with each picture. The book is numbered by picture, not by page. Hold it up, or show it on a screen, while that part is read.</p></div>')
o.append('<section class="front cols"><h2>How to use this book</h2>')
o.append(f'<p>{e(ix["about"])}</p><p>Each session opens with the story so far and the new names in it. Each session ends with a question for the kids.</p>'
         '<h2 style="margin-top:10pt">Treasure verses</h2><p>Each session names two or three treasure verses before you start. They are marked ★ and set in bold in the text. Listen for them, then talk about them at the break.</p>'
         '<h2 style="margin-top:10pt">The journey map</h2><p>The map after this page shows every place the story goes. Put a marker on stop 1. Move it only when the story moves to a new place; the text says ▸ Map where that happens.</p>')
o.append('<h2 style="margin-top:10pt">How the old words work</h2><dl class="gl">')
for k, v in ix["oldWords"]:
    o.append(f"<div><dt>{e(k)}:</dt> <dd>{e(v)}</dd></div>")
o.append(f'</dl><p class="small">Underlined words are explained just below the verse the first time they come up. How to say each new name is listed at the top of its session. {e(ix["names"])}</p>')
o.append('<h2 style="margin-top:10pt">The sessions</h2><table class="toc">')
for s in ix["sessions"]:
    o.append(f'<tr><td>{s["n"]}.</td><td>{e(s["label"])}</td><td style="text-align:right">about {s["minutes"]} min</td></tr>')
o.append("</table>")
if pics:
    o.append(bring)
o.append("</section>")
if stops:
    o.append(f'<section class="mappage"><h2>The journey map</h2>{journey_svg(stops, max_height=8.9)}</section>')
if people:
    def say(nm):
        if " and " in nm:
            return ", ".join(x for x in (say(part) for part in nm.split(" and ")) if x)
        for k in sorted(names, key=len, reverse=True):
            if k in nm:
                return names[k]
        return ""
    for half in (people[:16], people[16:]):
        o.append('<section class="people"><h2>Who\'s who</h2><div class="pgrid">')
        for p in half:
            sy = say(p["name"])
            o.append(f'<div class="person"><div class="ic">{icon_svg(p["icon"])}</div><div class="nm">{e(p["name"])}</div>' + (f'<div class="say">say {e(sy)}</div>' if sy and p["name"] != "Jesus Christ" else "") + f'<div class="rl">{e(p["role"])}</div><div class="ss">Sessions {e(p["sessions"])}</div></div>')
        o.append("</div></section>")

for s0 in ix["sessions"]:
    s = json.load(open(f'{D}/{s0["n"]}.json'))
    g = {x["id"]: x for x in s["glossary"]}
    hard = " · harder text, for confident readers" if s["difficulty"] >= 4 else ""
    o.append(f'<section class="session"><div class="session-head"><div class="kicker">Session {s["n"]} of {len(ix["sessions"])}</div><h2>{e(s["label"])}</h2><div class="meta">About {s["minutes"]} minutes aloud{hard}</div></div>')
    sofar = f'<div class="box sofar"><div class="k">The story so far</div><p>{e(s["storySoFar"])}</p>' + (f'<p class="setup">{e(s["setup"])}</p>' if s["setup"] else "") + "</div>"
    nm = ('<div class="names"><b>New names in this session</b>' + "<br>".join(f'{e(n["name"])}: {e(n["say"])}' for n in s["names"]) + "</div>") if s["names"] else ""
    tl = treasures[s["n"] - 1] if len(treasures) >= s["n"] else []
    here = [k for k, st in enumerate(stops, 1) if st["session"] < s["n"]]
    moves = [k for k, st in enumerate(stops, 1) if st["session"] == s["n"] and k > 1]
    start = f'the marker starts at stop {here[-1]}' if here else 'put the marker on stop 1'
    mp = f'Map: {start}' + (f', then moves to {", ".join(map(str, moves))}.' if moves else '. The story stays put this session.')
    sp = [pc for pc in (pics or {}).get("pictures", []) if pc["ref"] in {b["ref"] for b in s["blocks"] if b["t"] == "v"}]
    pl = (f'<br><b>Pictures this session (Gospel Art Book):</b> ' + ", ".join(f'no. {pc["n"]}' for pc in sp)) if sp else ""
    tv = ('<div class="tv"><b>★ Treasure verses</b><br>' + " · ".join(e(t["ref"]) for t in tl) + f'<br><span style="color:#444">{mp}</span>{pl}</div>') if tl else ""
    o.append(f'<div class="top">{sofar}<div>{nm}{tv}</div></div><div class="cols">')
    cur = {"book": None, "ch": None}
    tp = ix.get("titlePage")
    if s["n"] == 1 and tp:  # the book's own front pages are read aloud at the start of session 1
        o.append(f'<div class="book"><h3>The title page</h3></div><p class="v" style="font-style:italic">{e(tp["subtitle"])}</p>' + "".join(f'<p class="v">{e(t)}</p>' for t in tp["text"]))
        for w in ix["witnesses"]:
            o.append(f'<div class="book"><h3>{e(w["title"])}</h3></div><p class="v">{e(w["text"])}</p>')
    para = []  # verses waiting to be closed into one paragraph

    def close():
        if para:
            o.append(f'<p class="v">{" ".join(para)}</p>')
            para.clear()

    blocks = s["blocks"]
    for i, b in enumerate(blocks):
        t = b["t"]
        if t == "book":
            close()
            o.append(f'<div class="book"><h3>{e(b["title"])}</h3>' + (f'<p class="hd">{e(b["heading"])}</p>' if b["heading"] else "") + "</div>")
        elif t == "chapter":
            close()
            cur["book"], cur["ch"] = b["book"], b["n"]
            o.append(f'<div class="chap"><h4>{e(b["book"])} {b["n"]}</h4>' + (f'<p class="hd">{e(b["heading"])}</p>' if b["heading"] else "") + "</div>")
        elif t == "v":
            parts, notes = [], []
            for sg in b["s"]:
                if len(sg) == 1:
                    parts.append(e(sg[0]))
                elif sg[1] == "n":
                    parts.append(e(sg[0]))  # names are respelled in the session header only
                else:
                    w = g[sg[2]]
                    parts.append(f'<span class="w">{e(sg[0])}</span>')
                    notes.append(f'<b>{e(sg[0])}</b>{" (say " + e(w["say"]) + ")" if w.get("say") else ""}: {e(w["def"])}')
            key = (cur["book"], cur["ch"], b["v"])
            if key in MOVE and MOVE[key] > 1:
                notes.append(f'▸ Map: move to stop {MOVE[key]}, {e(stops[MOVE[key] - 1]["place"])}')
            if key in STAR:
                para.append(f'<span class="star">{"★ " if STAR[key] else ""}<sup>{b["v"]}</sup>{"".join(parts)}</span>')
            else:
                para.append(f'<sup>{b["v"]}</sup>{"".join(parts)}')
            nxt = blocks[i + 1]["t"] if i + 1 < len(blocks) else None
            pc = PIC.get(key)
            if notes or nxt == "tidbit" or pc:
                close()
            if notes:
                o.append(f'<div class="gloss">{" · ".join(notes)}</div>')
            if pc:
                o.append(f'<div class="pic"><div class="num">{pc["n"]}</div><div><div class="k">Show the picture · Gospel Art Book no. {pc["n"]}</div><div class="t">{e(pc["title"])}</div></div></div>')
        elif t == "tidbit":
            close()
            src = f'<div class="src">Source: {e("; ".join(b["sources"]))}</div>' if b["sources"] else ""
            o.append(f'<div class="box tb"><div class="k">{LABEL[b["kind"]]}</div><div class="t">{e(b["title"])}</div><div>{e(b["text"])}</div>{src}</div>')
    close()
    talk = "".join(f'<p><b>★ {e(t["ref"])}</b> {e(t["talk"])}</p>' for t in tl)
    o.append(f'<div class="box q"><div class="k">Good place to stop · question for the kids</div><p>{e(s["question"]["q"])}</p><p class="a"><i>An answer:</i> {e(s["question"]["a"])}</p>' + (f'<div class="k" style="margin-top:5pt">Talk about the treasure verses</div>{talk}' if talk else "") + '</div></div></section>')

o.append('<section class="front cols"><h2>Words explained in this book</h2><dl class="gl">')
for w in sorted(words, key=lambda x: x["word"].lower()):
    o.append(f'<div><dt>{e(w["word"])}</dt>{" (say " + e(w["say"]) + ")" if w.get("say") else ""}: <dd>{e(w["def"])}</dd></div>')
o.append('</dl><h2 style="margin-top:10pt">How to say the names</h2><dl class="gl">')
for n in sorted(names):
    o.append(f"<div><dt>{e(n)}</dt>: <dd>{e(names[n])}</dd></div>")
o.append(f'</dl><h2 style="margin-top:10pt">About this edition</h2><p>{e(ix["textNote"])}</p><p>{e(ix["independent"])}</p><p>{e(ix["credits"])}</p></section></body></html>')
open(OUT, "w").write("\n".join(o))
