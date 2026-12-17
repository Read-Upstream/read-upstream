"""Printable listening games for one level of a read-a-thon edition (US Letter), for the kids: how to play, the
journey map, who's who and a listening bingo card for every session. Answer keys are only in the leader's book.

Usage: python scripts/print_games_html.py src/data/editions/<id> out.html data/editions/<id> <level 1-3> ["DRAFT 1"]
       node scripts/print_edition_pdf.js out.html out.pdf
"""
import html, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from edition_extras import PEOPLE_CSS, bingo_card, journey_svg, people_pages  # noqa: E402

D, OUT, SRC, LEVEL = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
DRAFT = sys.argv[5] if len(sys.argv) > 5 else "DRAFT"
e = html.escape
ix = json.load(open(f"{D}/index.json"))
bingo = json.load(open(f"{SRC}/bingo.json"))
stops = json.load(open(f"{SRC}/journey.json"))["stops"]
people = json.load(open(f"{SRC}/people.json"))["people"]
names = json.load(open(f"{SRC}/names.json"))["names"]
LV = bingo["levels"][LEVEL]

CSS = """
@page { size: 8.5in 11in; margin: 0.5in; }
html { font-family: Inter, Arial, sans-serif; font-size: 9pt; line-height: 1.35; color: #111; }
body { margin: 0; }
h1 { font-family: Newsreader, Georgia, serif; font-size: 26pt; margin: 0; }
h2 { font-family: Newsreader, Georgia, serif; font-size: 16pt; margin: 0 0 4pt; }
.page { break-before: page; }
.mappage { break-before: page; }
.mappage svg { display: block; margin: 0 auto; }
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
.small { font-size: 8pt; color: #333; }
p { margin: 4pt 0; }
"""

o = [f"""<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&display=block" rel="stylesheet">
<style>{CSS}{PEOPLE_CSS}</style></head><body>"""]
o.append(f'<section class="title"><div class="kicker">{e(ix["title"])} · read-a-thon</div><h1>Listening games</h1><p style="font-size:13pt">Level {LEVEL}: {e(LV)}</p><p class="small" style="margin-top:2.6in">Name ______________________________</p><p class="small" style="margin-top:0.4in">{e(DRAFT)} · not for sale</p></section>')
o.append('<section class="page"><h2>How to play</h2>')
o.append("<p><b>Listening bingo.</b> Each session has a card. Every square asks a question that the reading will answer. When you hear the answer, circle it. Three right in a row, across, down or corner to corner, is a bingo. Your leader checks cards at the break.</p>")
o.append("<p><b>Treasure verses.</b> Before each session your leader names two or three treasure verses. Listen for them. At the break, say what you think they mean.</p>")
o.append("<p><b>The journey map.</b> Put a marker on stop 1. Move it only when the story moves to a new place.</p>")
o.append("<p><b>Who's who.</b> The people pages show who's who. When someone new shows up, find them there.</p></section>")
o.append(f'<section class="mappage"><h2>The journey map</h2>{journey_svg(stops, max_height=9.2)}</section>')
o.append(people_pages(people, names, f"{SRC}/people"))
for s0 in ix["sessions"]:
    n = str(s0["n"])
    qs = bingo["sessions"].get(n, {}).get(LEVEL)
    if not qs:
        continue
    card = bingo_card(s0["n"], LEVEL, qs)
    cells = [f'<td><div class="sq-n">{i + 1}</div><div class="sq-q">{e(c["q"])}</div>' + "".join(f'<div class="opt"><span class="l">{"ABC"[j]}</span><span>{e(x)}</span></div>' for j, x in enumerate(c["opts"])) + "</td>" for i, c in enumerate(card)]
    rows = "".join("<tr>" + "".join(cells[r * 3:r * 3 + 3]) + "</tr>" for r in range(3))
    o.append(f'<section class="page"><div class="card-head"><div><div class="kicker">Session {n} of {len(ix["sessions"])} · {e(s0["label"])} · Level {LEVEL}</div><h2>Listening bingo</h2></div><div class="name">Name</div></div>')
    o.append('<p class="how">Circle the answer when you hear it. Three right in a row is a bingo. Check at the break.</p>')
    o.append(f'<table class="grid">{rows}</table></section>')
o.append("</body></html>")
open(OUT, "w").write("\n".join(o))
