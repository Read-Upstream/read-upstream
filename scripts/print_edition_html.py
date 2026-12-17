"""Print layout (US Letter, two columns) for a read-a-thon edition, for home printing while the text is drafted.

Verses run on in paragraphs. A paragraph ends only where a verse needs a note under it (a word explained or a name
respelled, each once in the whole book) or a tidbit follows it, and at each chapter.

Usage: python scripts/print_edition_html.py src/data/editions/<id> out.html data/editions/<id>
       node scripts/print_edition_pdf.js out.html out.pdf
"""
import json, html, sys

D, OUT, SRC = sys.argv[1], sys.argv[2], sys.argv[3]
ix = json.load(open(f"{D}/index.json"))
words = json.load(open(f"{SRC}/words.json"))
names = json.load(open(f"{SRC}/names.json"))["names"]
DRAFT = sys.argv[4] if len(sys.argv) > 4 else "DRAFT"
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
.gloss { font-family: Inter, sans-serif; font-size: 6pt; color: #333; margin: 1.5pt 0 0 6pt; line-height: 1.35; }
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
"""

o = [f"""<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&display=block" rel="stylesheet">
<style>{CSS}</style></head><body>"""]
o.append(f'<section class="title"><h1>{e(ix["title"])}</h1><p>Read-a-thon edition for kids and families</p><p class="sans small" style="margin-top:3in">{e(DRAFT)} · not for sale</p></section>')

o.append('<section class="front cols"><h2>How to use this book</h2>')
o.append(f'<p>{e(ix["about"])}</p><p>Each session opens with the story so far and the new names in it. Each session ends with a question for the kids.</p>')
o.append('<h2 style="margin-top:10pt">How the old words work</h2><dl class="gl">')
for k, v in ix["oldWords"]:
    o.append(f"<div><dt>{e(k)}:</dt> <dd>{e(v)}</dd></div>")
o.append(f'</dl><p class="small">Underlined words are explained just below the verse the first time they come up. Names show how to say them the first time too. {e(ix["names"])}</p>')
o.append('<h2 style="margin-top:10pt">The sessions</h2><table class="toc">')
for s in ix["sessions"]:
    o.append(f'<tr><td>{s["n"]}.</td><td>{e(s["label"])}</td><td style="text-align:right">about {s["minutes"]} min</td></tr>')
o.append("</table>")
tp = ix.get("titlePage")
if tp:
    o.append(f'<h2 style="margin-top:10pt">From the front of the book</h2><p style="font-size:9.5pt">{e(tp["subtitle"])}</p>' + "".join(f"<p>{e(t)}</p>" for t in tp["text"]))
    for w in ix["witnesses"]:
        o.append(f'<h3 style="font-size:9pt;margin-top:6pt">{e(w["title"])}</h3><p>{e(w["text"])}</p>')
o.append("</section>")

for s0 in ix["sessions"]:
    s = json.load(open(f'{D}/{s0["n"]}.json'))
    g = {x["id"]: x for x in s["glossary"]}
    hard = " · harder text, for confident readers" if s["difficulty"] >= 4 else ""
    o.append(f'<section class="session"><div class="session-head"><div class="kicker">Session {s["n"]} of {len(ix["sessions"])}</div><h2>{e(s["label"])}</h2><div class="meta">About {s["minutes"]} minutes aloud{hard}</div></div>')
    sofar = f'<div class="box sofar"><div class="k">The story so far</div><p>{e(s["storySoFar"])}</p>' + (f'<p class="setup">{e(s["setup"])}</p>' if s["setup"] else "") + "</div>"
    nm = ('<div class="names"><b>New names in this session</b>' + "<br>".join(f'{e(n["name"])}: {e(n["say"])}' for n in s["names"]) + "</div>") if s["names"] else ""
    o.append(f'<div class="top">{sofar}{nm}</div><div class="cols">')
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
            o.append(f'<div class="chap"><h4>{e(b["book"])} {b["n"]}</h4>' + (f'<p class="hd">{e(b["heading"])}</p>' if b["heading"] else "") + "</div>")
        elif t == "v":
            parts, notes = [], []
            for sg in b["s"]:
                if len(sg) == 1:
                    parts.append(e(sg[0]))
                elif sg[1] == "n":
                    parts.append(e(sg[0]))
                    notes.append(f"<b>{e(sg[0])}</b>: say {e(names.get(sg[2], ''))}")
                else:
                    w = g[sg[2]]
                    parts.append(f'<span class="w">{e(sg[0])}</span>')
                    notes.append(f'<b>{e(sg[0])}</b>{" (say " + e(w["say"]) + ")" if w.get("say") else ""}: {e(w["def"])}')
            para.append(f'<sup>{b["v"]}</sup>{"".join(parts)}')
            nxt = blocks[i + 1]["t"] if i + 1 < len(blocks) else None
            if notes or nxt == "tidbit":
                close()
            if notes:
                o.append(f'<div class="gloss">{" · ".join(notes)}</div>')
        elif t == "tidbit":
            close()
            src = f'<div class="src">Source: {e("; ".join(b["sources"]))}</div>' if b["sources"] else ""
            o.append(f'<div class="box tb"><div class="k">{LABEL[b["kind"]]}</div><div class="t">{e(b["title"])}</div><div>{e(b["text"])}</div>{src}</div>')
    close()
    o.append(f'<div class="box q"><div class="k">Good place to stop · question for the kids</div><p>{e(s["question"]["q"])}</p><p class="a"><i>An answer:</i> {e(s["question"]["a"])}</p></div></div></section>')

o.append('<section class="front cols"><h2>Words explained in this book</h2><dl class="gl">')
for w in sorted(words, key=lambda x: x["word"].lower()):
    o.append(f'<div><dt>{e(w["word"])}</dt>{" (say " + e(w["say"]) + ")" if w.get("say") else ""}: <dd>{e(w["def"])}</dd></div>')
o.append('</dl><h2 style="margin-top:10pt">How to say the names</h2><dl class="gl">')
for n in sorted(names):
    o.append(f"<div><dt>{e(n)}</dt>: <dd>{e(names[n])}</dd></div>")
o.append(f'</dl><h2 style="margin-top:10pt">About this edition</h2><p>{e(ix["textNote"])}</p><p>{e(ix["independent"])}</p><p>{e(ix["credits"])}</p></section></body></html>')
open(OUT, "w").write("\n".join(o))
