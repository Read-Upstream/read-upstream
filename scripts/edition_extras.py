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


# Line drawings for the people pages: one small emblem per person, drawn for this edition after the scene artists most
# often paint for them (Lehi's tree, Nephi's ship, Moroni's title of liberty, Samuel on the wall). 100 x 100 viewBox,
# black strokes, no fill, so they print cleanly on a home printer.
_S = 'fill="none" stroke="#111" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"'
ICONS = {
    "tree": '<path d="M50 88V55M50 70l-10-8M50 64l10-9"/><circle cx="50" cy="38" r="24"/><circle cx="42" cy="34" r="3" fill="#111"/><circle cx="58" cy="30" r="3" fill="#111"/><circle cx="54" cy="46" r="3" fill="#111"/><circle cx="40" cy="47" r="3" fill="#111"/><path d="M18 88h64"/>',
    "tent": '<path d="M50 18L16 82h68z"/><path d="M50 18l-8 64M50 18l8 64"/><path d="M50 18l-4-8M50 18l4-8"/><path d="M10 82h80"/>',
    "ship": '<path d="M16 62h68l-10 16H26z"/><path d="M50 62V16"/><path d="M50 20l24 34H50"/><path d="M50 24L30 54h20"/><path d="M10 86c8-4 14 4 22 0s14-4 22 0 14 4 22 0 10-2 14 0"/>',
    "two": '<circle cx="34" cy="26" r="9"/><path d="M34 35v26M34 44l-12 8M34 44l12-6M34 61l-8 20M34 61l8 20"/><circle cx="66" cy="26" r="9"/><path d="M66 35v26M66 44l12 8M66 44l-12-6M66 61l-8 20M66 61l8 20"/>',
    "olive": '<path d="M20 84C40 64 56 40 80 18"/><ellipse cx="40" cy="60" rx="10" ry="4" transform="rotate(-50 40 60)"/><ellipse cx="54" cy="46" rx="10" ry="4" transform="rotate(30 54 46)"/><ellipse cx="62" cy="32" rx="10" ry="4" transform="rotate(-50 62 32)"/><ellipse cx="32" cy="70" rx="10" ry="4" transform="rotate(30 32 70)"/><circle cx="48" cy="56" r="3" fill="#111"/><circle cx="66" cy="40" r="3" fill="#111"/>',
    "night": '<path d="M62 18a26 26 0 1 0 20 40 22 22 0 0 1-20-40z"/><path d="M28 22l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M24 70l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/>',
    "tower": '<path d="M38 88V40h24v48"/><path d="M32 40h36v-8H32z"/><path d="M36 32v-8M44 32v-8M56 32v-8M64 32v-8"/><path d="M38 56h24M38 72h24"/><path d="M14 88h72"/><circle cx="50" cy="16" r="5"/>',
    "crown": '<path d="M20 70V34l15 16 15-24 15 24 15-16v36z"/><path d="M20 78h60"/><circle cx="50" cy="56" r="4"/><circle cx="33" cy="60" r="3"/><circle cx="67" cy="60" r="3"/>',
    "fire": '<path d="M50 86c-18 0-26-12-24-26 2-12 12-16 12-30 10 8 12 16 12 22 4-6 4-12 2-20 14 10 22 22 22 32 0 12-8 22-24 22z"/><path d="M50 86c-8 0-12-6-10-12 2-6 8-8 8-14 8 6 12 12 12 16 0 6-4 10-10 10z"/>',
    "water": '<path d="M10 40c8-6 16 6 24 0s16-6 24 0 16 6 24 0 8-4 10-2"/><path d="M10 58c8-6 16 6 24 0s16-6 24 0 16 6 24 0 8-4 10-2"/><path d="M10 76c8-6 16 6 24 0s16-6 24 0 16 6 24 0 8-4 10-2"/><path d="M28 24c4-8 10-8 14 0"/>',
    "wings": '<path d="M50 40C40 22 24 16 10 20c6 8 6 18 14 24-6 0-10 4-12 8 10 4 22 4 30-2"/><path d="M50 40c10-18 26-24 40-20-6 8-6 18-14 24 6 0 10 4 12 8-10 4-22 4-30-2"/><path d="M50 40v26"/><path d="M44 74l6-8 6 8"/><path d="M50 86V74"/>',
    "sheep": '<path d="M30 62c-8 0-12-8-8-14-4-8 4-16 12-12 4-8 16-8 20 0 8-4 16 4 12 12 4 6 0 14-8 14z"/><path d="M68 48c6-2 12 2 12 8s-6 8-10 6"/><circle cx="74" cy="54" r="1.5" fill="#111"/><path d="M34 62v18M44 62v18M54 62v18M62 62v18"/>',
    "crown2": '<path d="M24 60V36l13 12 13-18 13 18 13-12v24z"/><path d="M24 66h52"/><path d="M50 12v8M34 16l4 6M66 16l-4 6M22 26l6 4M78 26l-6 4"/><path d="M18 84h64"/>',
    "lamp": '<path d="M24 62c0-10 12-14 26-14s28 4 28 14-14 12-28 12-26-2-26-12z"/><path d="M78 60l10-6"/><path d="M50 48v-6"/><path d="M88 54c0-8-4-14-4-20 6 4 8 12 4 20z"/><path d="M36 84h28M50 74v10"/>',
    "buried": '<path d="M10 62h80"/><path d="M50 80V24"/><path d="M38 34h24"/><path d="M50 24l-4-8h8z"/><path d="M18 70l8 6M74 72l8-4M34 76l6 4M60 78l6-2"/>',
    "house": '<path d="M18 48L50 20l32 28"/><path d="M26 42v40h48V42"/><path d="M44 82V62h12v20"/><path d="M32 52h8v8h-8zM60 52h8v8h-8z"/>',
    "coins": '<ellipse cx="40" cy="74" rx="20" ry="6"/><path d="M20 74v-8M60 74v-8"/><ellipse cx="40" cy="66" rx="20" ry="6"/><path d="M20 66v-8M60 66v-8"/><ellipse cx="40" cy="58" rx="20" ry="6"/><circle cx="72" cy="34" r="14"/><path d="M72 26v16M67 30h8M67 38h8"/>',
    "silent": '<path d="M18 22h64v40H46L32 76V62H18z"/><path d="M38 32l24 20M62 32L38 52"/>',
    "shield": '<path d="M50 14l30 10v22c0 20-14 34-30 40-16-6-30-20-30-40V24z"/><path d="M50 14v72M24 44h52"/>',
    "banner": '<path d="M24 90V10"/><path d="M24 14h50l-8 14 8 14H24"/><path d="M32 22h28M32 30h22"/><circle cx="24" cy="10" r="3"/>',
    "dagger": '<path d="M50 14l6 44H44z"/><path d="M34 58h32"/><path d="M50 58v20"/><circle cx="50" cy="82" r="4"/><path d="M28 30l8 6M72 30l-8 6"/>',
    "spear": '<path d="M20 84L74 30"/><path d="M74 30l10-14-14 10z"/><path d="M14 74c10 0 14 4 14 14"/><path d="M60 82l20 0M66 76l8 12"/>',
    "letter": '<path d="M24 16h44l10 10v58H24z"/><path d="M68 16v10h10"/><path d="M32 36h36M32 46h36M32 56h36M32 66h22"/>',
    "mask": '<path d="M12 40c10-8 26-8 38 2 12-10 28-10 38-2-2 16-12 24-24 22-6-1-10-6-14-6s-8 5-14 6c-12 2-22-6-24-22z"/><path d="M28 46c4-4 10-4 14 0M58 46c4-4 10-4 14 0"/>',
    "rain": '<path d="M28 52c-10 0-14-12-6-18 0-10 12-16 20-10 6-10 24-10 28 2 10-2 18 6 14 16-2 6-6 10-12 10z"/><path d="M34 62l-4 10M50 62l-4 10M66 62l-4 10M42 76l-4 10M58 76l-4 10"/>',
    "wall": '<path d="M12 88V56h76v32"/><path d="M12 66h76M12 76h76M30 56v10M52 56v10M74 56v10M20 66v10M42 66v10M64 66v10M30 76v12M52 76v12M74 76v12"/><circle cx="50" cy="26" r="6"/><path d="M50 32v14M50 36l-10-8M50 36l10-8M50 46l-6 10M50 46l6 10"/><path d="M80 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
    "light": '<circle cx="50" cy="50" r="14"/><path d="M50 12v14M50 74v14M12 50h14M74 50h14M23 23l10 10M67 67l10 10M77 23L67 33M33 67L23 77"/>',
    "plates": '<path d="M22 22h52v60H22z"/><path d="M28 22v60"/><circle cx="25" cy="34" r="2"/><circle cx="25" cy="52" r="2"/><circle cx="25" cy="70" r="2"/><path d="M36 34h30M36 42h30M36 50h30M36 58h24M36 66h30M36 74h18"/><path d="M74 28l6 2v58l-50 0-2-6"/>',
    "hill": '<path d="M8 84c12-30 26-46 42-46s30 16 42 46z"/><path d="M40 70h20v12H40z"/><path d="M40 70l10-8 10 8"/>',
    "stones": '<circle cx="34" cy="58" r="8"/><circle cx="56" cy="62" r="8"/><circle cx="46" cy="42" r="8"/><circle cx="68" cy="44" r="8"/><path d="M46 22v8M24 34l6 4M70 24l-4 8M84 36l-8 4M18 56h8M84 62h-8"/><path d="M14 80h72"/>',
    "cave": '<path d="M10 84c4-28 18-54 40-54s36 26 40 54"/><path d="M34 84c0-16 6-30 16-30s16 14 16 30"/><path d="M6 84h88"/><path d="M46 70h8v14h-8z"/>',
    "broken": '<path d="M22 78l22-22"/><path d="M48 52l4-4"/><path d="M58 42l20-20 4-6-6 4-20 20"/><path d="M16 72l12 12M12 82l6 6"/><path d="M50 58l4 6M54 48l6 2"/>',
}


def icon_svg(key, size="0.8in"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="{size}" height="{size}"><g {_S}>{ICONS[key]}</g></svg>'
