"""Shared pieces for the printed edition and its games: the journey map drawing and ref helpers."""
import html, re

e = html.escape


def parse_ref(ref):
    """'Alma 56:47-48' -> ('Alma', 56, 47, 48). 'Mosiah 23:3-4' etc. A ref with no verse covers the whole chapter."""
    m = re.match(r"(.+?) (\d+)(?::(\d+)(?:-(\d+))?)?$", ref)
    bk, c = m.group(1), int(m.group(2))
    v1 = int(m.group(3) or 1)
    v2 = int(m.group(4) or (m.group(3) or 999))
    return bk, c, v1, v2


def journey_svg(stops, width=7.3, max_height=8.9):
    """A story path: the stops in order along a winding road, numbered, with the session each is reached in.
    Two roads: Lehi's family and their descendants, then the Jaredites (an older story Moroni tells near the end)."""
    W = width * 96
    first_j = next(i for i, s in enumerate(stops) if s["session"] >= 25)
    roads = [("Lehi's family and the Nephites", stops[:first_j]), ("The Jaredites (an older story, told by Moroni)", stops[first_j:])]
    per_row = 5
    out = []
    y = 18
    n = 0
    for title, ss in roads:
        out.append(f'<text x="0" y="{y}" font-size="11" font-weight="600">{e(title)}</text>')
        y += 26
        rows = [ss[i:i + per_row] for i in range(0, len(ss), per_row)]
        dx = (W - 80) / (per_row - 1)
        pts = []
        for r, row in enumerate(rows):
            for k, s in enumerate(row):
                col = k if r % 2 == 0 else per_row - 1 - k
                pts.append((40 + col * dx, y + r * 104, s))
        d = " ".join(("M" if i == 0 else "L") + f"{x:.1f},{yy:.1f}" for i, (x, yy, _) in enumerate(pts))
        out.append(f'<path d="{d}" fill="none" stroke="#999" stroke-width="2.5" stroke-dasharray="7 5"/>')
        for x, yy, s in pts:
            n += 1
            out.append(f'<circle cx="{x:.1f}" cy="{yy:.1f}" r="13" fill="#fff" stroke="#111" stroke-width="1.4"/>')
            out.append(f'<text x="{x:.1f}" y="{yy + 4:.1f}" font-size="11" font-weight="600" text-anchor="middle">{n}</text>')
            words, lines, cur = s["place"].split(), [], ""
            for w in words:
                if len(cur) + len(w) > 18 and cur:
                    lines.append(cur)
                    cur = w
                else:
                    cur = (cur + " " + w).strip()
            lines.append(cur)
            for j, ln in enumerate(lines):
                out.append(f'<text x="{x:.1f}" y="{yy + 28 + j * 11:.1f}" font-size="9" text-anchor="middle">{e(ln)}</text>')
            out.append(f'<text x="{x:.1f}" y="{yy + 28 + len(lines) * 11:.1f}" font-size="7.5" fill="#555" text-anchor="middle">session {s["session"]} · {e(s["ref"])}</text>')
        y += len(rows) * 104 + 18
    H = y
    h_in = min(max_height, H / 96)
    w_in = W * h_in / H
    head = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" width="{w_in:.2f}in" height="{h_in:.2f}in" font-family="Inter, Arial, sans-serif">'
    return head + "".join(out) + "</svg>"



PEOPLE_CSS = """
.people { break-before: page; }
.people h2 { font-family: Newsreader, Georgia, serif; font-size: 14pt; margin: 0 0 8pt; }
.pgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 12pt 18pt; }
.person { break-inside: avoid; display: grid; grid-template-columns: 1.75in 1fr; gap: 8pt; align-items: start; font-family: Inter, Arial, sans-serif; }
.person .ph { width: 1.75in; height: 1.75in; border: 1pt solid #111; border-radius: 4pt; display: flex; align-items: center; justify-content: center; overflow: hidden; color: #999; font-size: 7pt; text-align: center; }
.person .ph img { width: 100%; height: 100%; object-fit: cover; }
.person .nm { font-family: Newsreader, Georgia, serif; font-size: 13pt; font-weight: 600; line-height: 1.15; }
.person .say { font-size: 7.5pt; color: #555; margin-top: 1pt; }
.person .rl { font-size: 8.5pt; line-height: 1.4; margin-top: 4pt; }
.person .ss { font-size: 7pt; color: #555; margin-top: 4pt; }
"""


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def people_pages(people, names, img_dir, per_page=8):
    """Who's who: per_page people a page, a framed picture (from img_dir/<slug>.png or .jpg when it exists) beside the
    name, how to say it, the role and the sessions."""
    import base64
    import os

    def say(nm):
        if nm == "Jesus Christ":
            return ""
        if " and " in nm:
            return ", ".join(x for x in (say(p) for p in nm.split(" and ")) if x)
        for k in sorted(names, key=len, reverse=True):
            if re.search(rf"\b{re.escape(k)}\b", nm):
                return names[k]
        return ""

    out = []
    for i in range(0, len(people), per_page):
        out.append(f'<section class="people"><h2>Who\'s who{" (continued)" if i else ""}</h2><div class="pgrid">')
        for p in people[i:i + per_page]:
            pic = ""
            for ext, mime in (("png", "image/png"), ("jpg", "image/jpeg")):
                f = os.path.join(img_dir, f"{slug(p['name'])}.{ext}")
                if os.path.exists(f):
                    pic = f'<img src="data:{mime};base64,{base64.b64encode(open(f, "rb").read()).decode()}" alt="">'
                    break
            ph = pic or f"Picture of<br>{e(p['name'])}"
            sy = say(p["name"])
            out.append(f'<div class="person"><div class="ph">{ph}</div><div><div class="nm">{e(p["name"])}</div>' + (f'<div class="say">say {e(sy)}</div>' if sy else "") + f'<div class="rl">{e(p["role"])}</div><div class="ss">Sessions {e(p["sessions"])}</div></div></div>')
        out.append("</div></section>")
    return "".join(out)


def bingo_card(session, level, qs):
    """One bingo card: each question with its three answers in a fixed shuffled order, and the letter of the right one.
    Right answers are spread evenly over A, B and C so guessing one letter doesn't pay. The same order is used on the
    kids' card and in the answer key in the leader's book."""
    import random
    rng = random.Random(f"{session}-{level}")
    slots = ([0, 1, 2] * ((len(qs) + 2) // 3))[:len(qs)]
    rng.shuffle(slots)
    out = []
    for q, at in zip(qs, slots):
        wrong = list(q["wrong"])
        rng.shuffle(wrong)
        opts = wrong[:at] + [q["right"]] + wrong[at:]
        out.append({"q": q["q"], "opts": opts, "key": "ABC"[at], "ref": q["ref"], "right": q["right"]})
    return out
