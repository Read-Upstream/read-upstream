"""Print layout (6x9 in) for a read-a-thon edition. Usage: python scripts/print_edition_html.py src/data/editions/<id> out.html data/editions/<id>"""
import json, html, os, sys
D = sys.argv[1]; OUT = sys.argv[2]; SRC = sys.argv[3]
ix = json.load(open(f"{D}/index.json"))
words = json.load(open(f"{SRC}/words.json"))
names = json.load(open(f"{SRC}/names.json"))["names"]
LABEL = {"history": "Real history", "word": "Word story", "look": "Look closer", "evidence": "Evidence"}
e = html.escape
o = []
o.append("""<!doctype html><html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&display=block" rel="stylesheet">
<style>
@page { size: 6in 9in; margin: 0.7in 0.6in 0.75in 0.75in; }
@page :left { margin: 0.7in 0.75in 0.75in 0.6in; }
html { font-family: Newsreader, Georgia, serif; font-size: 10.25pt; line-height: 1.36; color: #111; }
body { margin: 0; }
.sans { font-family: Inter, Arial, sans-serif; }
h1,h2,h3 { font-weight: 600; margin: 0; break-after: avoid; }
.title { break-after: page; text-align: center; padding-top: 2in; }
.title h1 { font-size: 30pt; line-height: 1.1; }
.title p { font-size: 12pt; }
.front { break-before: page; }
.front h2 { font-size: 16pt; margin-bottom: 8pt; }
.session { break-before: page; }
.session-head .kicker { font-family: Inter, sans-serif; font-size: 8pt; letter-spacing: .12em; text-transform: uppercase; color: #555; }
.session-head h2 { font-size: 20pt; line-height: 1.15; margin-top: 4pt; }
.session-head .meta { font-family: Inter, sans-serif; font-size: 8pt; color: #555; margin-top: 4pt; }
.box { border: 0.75pt solid #333; border-radius: 4pt; padding: 7pt 9pt; margin: 10pt 0; break-inside: avoid; }
.box .k { font-family: Inter, sans-serif; font-size: 7pt; letter-spacing: .12em; text-transform: uppercase; color: #444; }
.sofar p { font-size: 11.5pt; margin: 3pt 0 0; }
.setup { font-size: 9pt; color: #333; margin-top: 4pt !important; }
.names { font-family: Inter, sans-serif; font-size: 7.5pt; columns: 2; column-gap: 14pt; margin: 8pt 0 0; }
.names div { break-inside: avoid; }
.book { margin-top: 16pt; }
.book h3 { font-size: 15pt; }
.book .hd, .chap .hd { font-style: italic; font-size: 9.5pt; color: #333; margin: 4pt 0 0; }
.chap { margin-top: 12pt; }
.chap h4 { font-family: Inter, sans-serif; font-size: 9.5pt; font-weight: 600; margin: 0; break-after: avoid; }
p.v { margin: 3pt 0 0; orphans: 2; widows: 2; }
sup { font-family: Inter, sans-serif; font-size: 6.5pt; color: #555; }
.w { text-decoration: underline dotted; text-underline-offset: 2pt; }
.say { font-family: Inter, sans-serif; font-size: 7pt; color: #444; }
.gloss { font-family: Inter, sans-serif; font-size: 7.5pt; color: #333; margin: 1pt 0 0 10pt; line-height: 1.35; }
.gloss b { font-weight: 600; }
.tb { font-family: Inter, sans-serif; font-size: 8.5pt; line-height: 1.38; }
.tb .t { font-weight: 600; font-size: 9pt; margin-top: 2pt; }
.tb .src { font-size: 6.5pt; color: #555; margin-top: 3pt; }
.pass { display: flex; align-items: center; gap: 6pt; font-family: Inter, sans-serif; font-size: 7pt; color: #555; margin: 8pt 0; break-after: avoid; }
.pass:before, .pass:after { content: ""; flex: 1; border-top: 1pt dashed #777; }
.q p { margin: 3pt 0 0; }
.q .a { font-size: 9pt; color: #333; }
dl.gl { font-size: 9pt; } dl.gl dt { font-weight: 600; display: inline; } dl.gl dd { display: inline; margin: 0; } dl.gl div { margin: 0 0 3pt; break-inside: avoid; }
.two { columns: 2; column-gap: 14pt; }
.small { font-size: 8.5pt; }
</style></head><body>""")
o.append(f'<section class="title"><h1>{e(ix["title"])}</h1><p>Read-a-thon edition for kids and families</p><p class="sans small" style="margin-top:3in">DRAFT 1 · not for sale</p></section>')
o.append('<section class="front"><h2>How to use this book</h2>')
o.append(f'<p>{e(ix["about"])}</p><p>Each session opens with the story so far and a list of the names in it, with how to say them. A dashed line about every three minutes is a good place to pass the book to the next reader. Each session ends with a question for the kids.</p>')
o.append('<h2 style="margin-top:14pt">How the old words work</h2><dl class="gl">')
for k, v in ix["oldWords"]:
    o.append(f'<div><dt>{e(k)}:</dt> <dd>{e(v)}</dd></div>')
o.append(f'</dl><p class="small">Underlined words are explained just below the verse the first time they come up in each session. {e(ix["names"])}</p>')
o.append('<h2 style="margin-top:14pt">The sessions</h2><table class="sans small" style="width:100%;border-collapse:collapse">')
for s in ix["sessions"]:
    o.append(f'<tr><td>{s["n"]}.</td><td>{e(s["label"])}</td><td style="text-align:right">about {s["minutes"]} min</td></tr>')
o.append('</table></section>')
tp = ix.get("titlePage")
if tp:
    o.append(f'<section class="front"><h2>From the front of the book</h2><p style="font-size:12pt">{e(tp["subtitle"])}</p>' + "".join(f"<p>{e(t)}</p>" for t in tp["text"]))
    for w in ix["witnesses"]:
        o.append(f'<h3 style="font-size:11pt;margin-top:10pt">{e(w["title"])}</h3><p>{e(w["text"])}</p>')
    o.append("</section>")

for s0 in ix["sessions"]:
    s = json.load(open(f'{D}/{s0["n"]}.json'))
    g = {x["id"]: x for x in s["glossary"]}
    o.append(f'<section class="session"><div class="session-head"><div class="kicker">Session {s["n"]} of {len(ix["sessions"])}</div><h2>{e(s["label"])}</h2><div class="meta">About {s["minutes"]} minutes aloud{" · harder text, for confident readers" if s["difficulty"]>=4 else ""}</div></div>')
    o.append(f'<div class="box sofar"><div class="k">The story so far</div><p>{e(s["storySoFar"])}</p>' + (f'<p class="setup">{e(s["setup"])}</p>' if s["setup"] else "") + "</div>")
    if s["names"]:
        o.append('<div class="names"><b>Names in this session</b>' + "".join(f'<div>{e(n["name"])}: {e(n["say"])}</div>' for n in s["names"]) + "</div>")
    for b in s["blocks"]:
        t = b["t"]
        if t == "book":
            o.append(f'<div class="book"><h3>{e(b["title"])}</h3>' + (f'<p class="hd">{e(b["heading"])}</p>' if b["heading"] else "") + "</div>")
        elif t == "chapter":
            o.append(f'<div class="chap"><h4>{e(b["book"])} {b["n"]}</h4>' + (f'<p class="hd">{e(b["heading"])}</p>' if b["heading"] else "") + "</div>")
        elif t == "v":
            parts, gl = [], []
            for sg in b["s"]:
                if len(sg) == 1: parts.append(e(sg[0]))
                elif sg[1] == "n": parts.append(f'{e(sg[0])} <span class="say">({e(names.get(sg[2], ""))})</span>')
                else:
                    w = g[sg[2]]; parts.append(f'<span class="w">{e(sg[0])}</span>')
                    gl.append(f'<b>{e(sg[0])}</b>{" (" + e(w["say"]) + ")" if w.get("say") else ""}: {e(w["def"])}')
            o.append(f'<p class="v"><sup>{b["v"]}</sup> {"".join(parts)}</p>')
            if gl: o.append(f'<div class="gloss">{" · ".join(gl)}</div>')
        elif t == "tidbit":
            src = f'<div class="src">Source: {e("; ".join(b["sources"]))}</div>' if b["sources"] else ""
            o.append(f'<div class="box tb"><div class="k">{LABEL[b["kind"]]}</div><div class="t">{e(b["title"])}</div><div>{e(b["text"])}</div>{src}</div>')
        elif t == "pass":
            o.append(f'<div class="pass">Pass it on · turn {b["reader"]}</div>')
    o.append(f'<div class="box q"><div class="k">Good place to stop · question for the kids</div><p>{e(s["question"]["q"])}</p><p class="a"><i>An answer:</i> {e(s["question"]["a"])}</p></div></section>')

o.append('<section class="front"><h2>Words explained in this book</h2><dl class="gl two">')
for w in sorted(words, key=lambda x: x["word"].lower()):
    o.append(f'<div><dt>{e(w["word"])}</dt>{" (" + e(w["say"]) + ")" if w.get("say") else ""}: <dd>{e(w["def"])}</dd></div>')
o.append('</dl></section><section class="front"><h2>How to say the names</h2><dl class="gl two">')
for n in sorted(names):
    o.append(f'<div><dt>{e(n)}</dt>: <dd>{e(names[n])}</dd></div>')
o.append(f'</dl></section><section class="front"><h2>About this edition</h2><p>{e(ix["textNote"])}</p><p>{e(ix["independent"])}</p><p>{e(ix["credits"])}</p></section></body></html>')
open(OUT, "w").write("\n".join(o))
