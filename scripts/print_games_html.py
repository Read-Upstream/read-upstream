"""Printable listening games for a read-a-thon edition (US Letter): listening bingo cards at three levels for each
session, answer keys, the journey map and the treasure verse list for leaders.

Usage: python scripts/print_games_html.py src/data/editions/<id> out.html data/editions/<id> ["DRAFT 1"]
       node scripts/print_edition_pdf.js out.html out.pdf
"""
import html, json, os, random, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from edition_extras import journey_svg  # noqa: E402

D, OUT, SRC = sys.argv[1], sys.argv[2], sys.argv[3]
DRAFT = sys.argv[4] if len(sys.argv) > 4 else "DRAFT"
e = html.escape
ix = json.load(open(f"{D}/index.json"))
bingo = json.load(open(f"{SRC}/bingo.json"))
treasures = json.load(open(f"{SRC}/treasures.json"))["sessions"]
stops = json.load(open(f"{SRC}/journey.json"))["stops"]
LETTERS = "ABC"

CSS = """
@page { size: 8.5in 11in; margin: 0.5in; }
html { font-family: Inter, Arial, sans-serif; font-size: 9pt; line-height: 1.35; color: #111; }
body { margin: 0; }
h1 { font-family: Newsreader, Georgia, serif; font-size: 24pt; margin: 0; }
h2 { font-family: Newsreader, Georgia, serif; font-size: 16pt; margin: 0 0 4pt; }
.page { break-before: page; }
.kicker { font-size: 7pt; letter-spacing: .12em; text-transform: uppercase; color: #555; }
.title { text-align: center; padding-top: 3in; }
.card-head { display: flex; justify-content: space-between; align-items: end; margin-bottom: 6pt; }
.card-head h2 { margin: 0; }
.how { font-size: 8pt; color: #333; margin: 0 0 8pt; }
.name { font-size: 8pt; border-bottom: 0.6pt solid #333; width: 2.2in; padding-top: 10pt; }
table.grid { width: 100%; border-collapse: collapse; table-layout: fixed; }
table.grid td { border: 1.2pt solid #111; vertical-align: top; padding: 7pt; height: 2.55in; }
.sq-n { font-size: 7pt; color: #777; }
.sq-q { font-family: Newsreader, Georgia, serif; font-size: 11.5pt; line-height: 1.25; font-weight: 600; margin: 2pt 0 6pt; }
.opt { font-size: 9pt; margin: 4pt 0; display: flex; gap: 5pt; align-items: baseline; }
.opt .l { display: inline-block; width: 13pt; height: 13pt; border: 1pt solid #111; border-radius: 50%; text-align: center; line-height: 13pt; font-size: 7.5pt; font-weight: 600; flex: none; }
table.key { width: 100%; border-collapse: collapse; font-size: 8pt; margin-top: 6pt; }
table.key th, table.key td { text-align: left; padding: 2pt 4pt; vertical-align: top; border-bottom: 0.4pt solid #bbb; /* section-edge */ }
.tv p { margin: 2pt 0; }
.small { font-size: 8pt; color: #333; }
"""

o = [f"""<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&display=block" rel="stylesheet">
<style>{CSS}</style></head><body>"""]
o.append(f'<section class="title"><div class="kicker">{e(ix["title"])} · read-a-thon edition</div><h1>Listening games</h1><p>Listening bingo, treasure verses and the journey map</p><p class="small" style="margin-top:3in">{e(DRAFT)} · not for sale</p></section>')

lv = bingo["levels"]
o.append('<section class="page"><h2>How to play</h2>')
o.append('<p><b>Listening bingo.</b> Before a session, hand out one card per kid at the right level. Each square asks a question the reading will answer. When you hear the answer, circle it. Three right in a row, across, down or corner to corner, is a bingo. Check cards at the break with the answer key. Kids can play at different levels in the same room:</p><ul>')
for k, v in lv.items():
    o.append(f"<li>Level {k}: {e(v)}</li>")
o.append("</ul><p><b>Treasure verses.</b> Read out the two or three treasure verses before each session. They are marked ★ in the book. At the break, talk about them with the question given.</p>")
o.append('<p><b>The journey map.</b> Put a marker (a coin, a button) on stop 1. Move it only when the story moves to a new place; the book says ▸ Map at that verse. The map shows a path through the story, not real land: no one knows where most of these places were.</p>')
o.append("<h2 style=\"margin-top:12pt\">Treasure verses for every session</h2><div class=\"tv\">")
for s0, tl in zip(ix["sessions"], treasures):
    o.append(f'<p><b>{s0["n"]}. {e(s0["label"])}:</b> ' + " · ".join(e(t["ref"]) for t in tl) + "</p>")
o.append("</div></section>")
o.append(f'<section class="page"><h2>The journey map</h2>{journey_svg(stops)}</section>')

for s0 in ix["sessions"]:
    n = str(s0["n"])
    if n not in bingo["sessions"]:
        continue
    levels = bingo["sessions"][n]
    keys = {}
    for lvl, qs in levels.items():
        rng = random.Random(f"{n}-{lvl}")
        cells, key = [], []
        for i, q in enumerate(qs):
            opts = [q["right"]] + q["wrong"]
            rng.shuffle(opts)
            key.append(LETTERS[opts.index(q["right"])])
            cells.append(f'<td><div class="sq-n">{i + 1}</div><div class="sq-q">{e(q["q"])}</div>' + "".join(f'<div class="opt"><span class="l">{LETTERS[j]}</span><span>{e(x)}</span></div>' for j, x in enumerate(opts)) + "</td>")
        keys[lvl] = (key, qs)
        rows = "".join("<tr>" + "".join(cells[r * 3:r * 3 + 3]) + "</tr>" for r in range(3))
        o.append(f'<section class="page"><div class="card-head"><div><div class="kicker">Session {n} · {e(s0["label"])} · Level {lvl}: {e(lv[lvl])}</div><h2>Listening bingo</h2></div><div class="name">Name</div></div>')
        o.append('<p class="how">Circle the answer when you hear it. Three right in a row is a bingo. Check at the break.</p>')
        o.append(f'<table class="grid">{rows}</table></section>')
    o.append(f'<section class="page"><div class="kicker">Session {n} · {e(s0["label"])}</div><h2>Answer key</h2>')
    for lvl, (key, qs) in keys.items():
        o.append(f'<p style="margin:8pt 0 0"><b>Level {lvl}: {e(lv[lvl])}</b></p><table class="key"><tr><th>#</th><th>Question</th><th>Answer</th><th>Where</th></tr>')
        for i, (k, q) in enumerate(zip(key, qs), 1):
            o.append(f'<tr><td>{i}</td><td>{e(q["q"])}</td><td><b>{k}</b> · {e(q["right"])}</td><td>{e(q["ref"])}</td></tr>')
        o.append("</table>")
    o.append("</section>")
o.append("</body></html>")
open(OUT, "w").write("\n".join(o))
