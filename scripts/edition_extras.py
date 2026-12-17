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
