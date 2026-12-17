"""The leader's guide page and the "by the numbers" appendix for the Book of Mormon read-a-thon edition.

Charts are plain SVG in black and grays so they print on any home printer. Our own counts come from
data/editions/book-of-mormon/analysis.json (scripts/edition_analysis.py); published figures are quoted
as numbers with their source under each chart.
"""
import html, json, os

e = html.escape
PX = 96  # px per inch
INK, MID, LIGHT, FAINT = "#111", "#8a8a8a", "#cfcfcf", "#efefef"
FONT = 'font-family="Inter, Arial, sans-serif"'

CSS = """
.lead { break-before: page; font-size: 10pt; line-height: 1.45; }
.lead h1 { font-size: 24pt; line-height: 1.1; margin: 0 0 4pt; }
.lead .sub { font-family: Inter, sans-serif; font-size: 9pt; color: #333; margin: 0 0 10pt; }
.lead h2 { font-size: 13pt; margin: 12pt 0 4pt; }
.lead ol { margin: 0; padding-left: 16pt; }
.lead li { margin: 0 0 4pt; }
.lead .two { display: grid; grid-template-columns: 1fr 1fr; gap: 0.3in; }
.lead .callout { border: 1.6pt solid #111; border-radius: 3pt; padding: 7pt 9pt; margin: 8pt 0; break-inside: avoid; }
.lead .chartpage { break-before: page; }
.appx { break-before: page; font-size: 9pt; line-height: 1.42; }
.appx h1 { font-size: 22pt; line-height: 1.1; margin: 0 0 4pt; }
.appx .intro { font-size: 9.5pt; margin: 0 0 8pt; }
.fig { break-inside: avoid; margin: 0 0 14pt; }
.fig h2 { font-size: 12.5pt; margin: 0 0 2pt; }
.fig p { margin: 2pt 0; }
.fig svg { display: block; margin: 4pt 0; }
.fig .src { font-family: Inter, sans-serif; font-size: 6.5pt; color: #444; margin-top: 3pt; }
.fig .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0.25in; }
"""

SHORT = {"1 Nephi": "1 Ne", "2 Nephi": "2 Ne", "Jacob": "Jacob", "Enos": "Enos", "Jarom": "Jarom", "Omni": "Omni",
         "Words of Mormon": "W of M", "Mosiah": "Mosiah", "Alma": "Alma", "Helaman": "Hel", "3 Nephi": "3 Ne",
         "4 Nephi": "4 Ne", "Mormon": "Morm", "Ether": "Ether", "Moroni": "Moro"}


def fmt(n):
    return f"{n:,}"


def hbars(rows, width_in=7.3, bar_h=11, gap=4, label_w=110, value_w=70, series=None):
    """rows: [(label, [v1, v2...], value_text)]. Stacked when more than one value. series: [(name, color)]."""
    W = width_in * PX
    series = series or [("", INK)]
    mx = max(sum(r[1]) for r in rows) or 1
    plot = W - label_w - value_w
    top = 16 if len(series) > 1 else 2
    H = top + len(rows) * (bar_h + gap) + 4
    out = [f'<svg width="{W:.0f}" height="{H:.0f}" viewBox="0 0 {W:.0f} {H:.0f}" {FONT}>']
    if len(series) > 1:  # legend
        x = label_w
        for name, col in series:
            out.append(f'<rect x="{x}" y="3" width="9" height="9" rx="2" fill="{col}"/><text x="{x + 13}" y="11" font-size="9">{e(name)}</text>')
            x += 18 + len(name) * 5.6
    for i, (label, vals, vt) in enumerate(rows):
        y = top + i * (bar_h + gap)
        out.append(f'<text x="{label_w - 6}" y="{y + bar_h - 2}" font-size="8.5" text-anchor="end">{e(label)}</text>')
        x = label_w
        for (name, col), v in zip(series, vals):
            w = plot * v / mx
            if w > 0:
                out.append(f'<rect x="{x:.1f}" y="{y}" width="{max(w - 1, 1):.1f}" height="{bar_h}" rx="2" fill="{col}"/>')
            x += w
        out.append(f'<text x="{x + 5:.1f}" y="{y + bar_h - 2}" font-size="8.5">{e(vt)}</text>')
    out.append(f'<line x1="{label_w}" y1="{top - 1}" x2="{label_w}" y2="{H - 3}" stroke="{INK}" stroke-width="0.8"/>')
    out.append("</svg>")
    return "".join(out)


def chapter_line(chapters, key, width_in=7.3, height_in=1.9, smooth=5, zero_line=False, labels=()):
    """A line across all chapters in order, with each book shaded in turn and named above."""
    W, H = width_in * PX, height_in * PX
    top, bottom, left = 16, 14, 4
    vals = [c[key] for c in chapters]
    sm = []
    for i in range(len(vals)):
        win = vals[max(0, i - smooth // 2): i + smooth // 2 + 1]
        sm.append(sum(win) / len(win))
    lo, hi = min(sm + ([0] if zero_line else [])), max(sm)
    span = (hi - lo) or 1
    n = len(chapters)
    dx = (W - left * 2) / (n - 1)
    X = lambda i: left + i * dx
    Y = lambda v: top + (H - top - bottom) * (1 - (v - lo) / span)
    out = [f'<svg width="{W:.0f}" height="{H:.0f}" viewBox="0 0 {W:.0f} {H:.0f}" {FONT}>']
    start = 0
    shade = False
    for i in range(1, n + 1):
        if i == n or chapters[i]["book"] != chapters[start]["book"]:
            x0, x1 = X(start) - dx / 2, X(i - 1) + dx / 2
            if shade:
                out.append(f'<rect x="{x0:.1f}" y="{top}" width="{x1 - x0:.1f}" height="{H - top - bottom}" fill="{FAINT}"/>')
            if x1 - x0 > 24:
                out.append(f'<text x="{(x0 + x1) / 2:.1f}" y="{top - 4}" font-size="7.5" text-anchor="middle" fill="#333">{e(SHORT[chapters[start]["book"]])}</text>')
            shade = not shade
            start = i
    if zero_line:
        out.append(f'<line x1="{left}" y1="{Y(0):.1f}" x2="{W - left}" y2="{Y(0):.1f}" stroke="{MID}" stroke-width="0.8" stroke-dasharray="3 2"/>')
    pts = " ".join(f"{X(i):.1f},{Y(v):.1f}" for i, v in enumerate(sm))
    out.append(f'<polyline points="{pts}" fill="none" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>')
    for (bk, ch, text, anchor) in labels:
        i = next(k for k, c in enumerate(chapters) if c["book"] == bk and c["n"] == ch)
        out.append(f'<circle cx="{X(i):.1f}" cy="{Y(sm[i]):.1f}" r="3.5" fill="{INK}" stroke="#fff" stroke-width="1.5"/>')
        y = Y(sm[i])
        ty = y + 12 if y < top + 14 else y - 6  # below the point near the top, above it elsewhere
        tx = X(i) + (6 if anchor == "start" else -6)
        out.append(f'<text x="{tx:.1f}" y="{ty:.1f}" font-size="8" text-anchor="{anchor}">{e(text)}</text>')
    out.append(f'<line x1="{left}" y1="{H - bottom}" x2="{W - left}" y2="{H - bottom}" stroke="{INK}" stroke-width="0.8"/>')
    out.append(f'<text x="{left}" y="{H - 2}" font-size="7.5" fill="#333">1 Nephi 1</text><text x="{W - left}" y="{H - 2}" font-size="7.5" fill="#333" text-anchor="end">Moroni 10</text>')
    out.append("</svg>")
    return "".join(out)


def isaiah_strip(chapters, width_in=7.3):
    """Isaiah 1-66 as a row of cells, shaded by how much of each chapter is quoted."""
    W = width_in * PX
    n = len(chapters)
    cw = (W - 2) / n
    H = 46
    out = [f'<svg width="{W:.0f}" height="{H}" viewBox="0 0 {W:.0f} {H}" {FONT}>']
    steps = [(0, "#ffffff"), (0.01, LIGHT), (0.5, MID), (0.9, INK)]
    for i, c in enumerate(chapters):
        share = c["quoted"] / c["verses"]
        col = [s for s in steps if share >= s[0]][-1][1]
        out.append(f'<rect x="{1 + i * cw:.1f}" y="2" width="{cw - 1.2:.1f}" height="22" rx="1.5" fill="{col}" stroke="{MID}" stroke-width="0.5"/>')
        if c["n"] in (1, 10, 20, 30, 40, 50, 60, 66):
            out.append(f'<text x="{1 + i * cw + cw / 2:.1f}" y="34" font-size="7.5" text-anchor="middle">{c["n"]}</text>')
    x = 1
    for lab, col in (("not quoted", "#ffffff"), ("some verses", LIGHT), ("half or more", MID), ("nearly all", INK)):
        out.append(f'<rect x="{x}" y="38" width="8" height="8" rx="1.5" fill="{col}" stroke="{MID}" stroke-width="0.5"/><text x="{x + 11}" y="45.5" font-size="7.5">{lab}</text>')
        x += 20 + len(lab) * 4.6
    out.append("</svg>")
    return "".join(out).replace(f'height="{H}" viewBox="0 0 {W:.0f} {H}"', f'height="{H + 2}" viewBox="0 0 {W:.0f} {H + 2}"')


def waffle(pct, cols=20, rows=5, cell=12):
    W, H = cols * cell, rows * cell
    out = [f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}">']
    k = 0
    for c in range(cols):
        for r in range(rows):
            k += 1
            col = INK if k <= pct else FAINT
            out.append(f'<rect x="{c * cell + 1}" y="{r * cell + 1}" width="{cell - 2}" height="{cell - 2}" rx="2" fill="{col}" stroke="{LIGHT}" stroke-width="0.5"/>')
    out.append("</svg>")
    return "".join(out)


def chiasm(lines):
    """Indented mirror outline: lines are (indent, ref, text)."""
    out = ['<div style="font-family: Inter, sans-serif; font-size: 8pt; line-height: 1.5; margin: 4pt 0">']
    for ind, ref, text in lines:
        out.append(f'<div style="margin-left:{ind * 16}pt"><b>{e(ref)}</b> {e(text)}</div>')
    out.append("</div>")
    return "".join(out)


def session_of(ref, session_chapters):
    bk, rest = ref.rsplit(" ", 1)
    ch = int(rest.split(":")[0])
    for n, chs in session_chapters.items():
        if (bk, ch) in chs:
            return n
    return None


# ---------------------------------------------------------------- leader's guide

def lead_pages(ix, sessions, about, pics):
    """sessions: the per-session JSON dicts, in order."""
    o = ['<section class="lead">']
    o.append('<h1>How to Lead a Book of Mormon Read-a-thon</h1>')
    o.append(f'<p class="sub">{e(about)}</p>')
    o.append('<div class="two"><div>')
    o.append('<h2>What to bring</h2><ol>'
             '<li><b>This book</b>, for whoever leads. The bingo answer keys are only in here, at the end of each session, so the kids can\'t peek.</li>'
             + (f'<li><b>The {e(pics["book"])}</b>, or a screen with it open. The text shows a numbered box where a picture fits.</li>' if pics else "")
             + '<li><b>A games packet for each kid</b>, printed at their level (1 for about 8 to 11, 2 for 12 to 14, 3 for 15 and up), and a pencil.</li>'
             '<li><b>A coin or button</b> for each journey map.</li></ol>')
    o.append('<h2>Before each session</h2><ol>'
             '<li>Read <b>The story so far</b> aloud. It takes under a minute.</li>'
             '<li>Read the <b>new names</b> at the top of the session and have everyone say them back once.</li>'
             '<li>Read out the <b>treasure verses</b> for the session (marked ★ and bold in the text) so the kids know to listen for them.</li></ol>')
    o.append('</div><div>')
    o.append('<h2>While you read</h2><ol>'
             '<li>Pass the book on at each paragraph, or whenever the reader wants a break.</li>'
             '<li>An <b>underlined word</b> is explained just under its verse. Read the note aloud in a few words and carry on.</li>'
             '<li>At <b>▸ Map</b>, move the marker to the next stop.</li>'
             '<li>At a <b>numbered picture box</b>, hold up that picture while the next part is read.</li>'
             '<li>Kids mark their <b>bingo</b> cards as they hear the answers.</li></ol>')
    o.append('<h2>At the break</h2><ol>'
             '<li>Ask the <b>question for the kids</b> at the end of the session. One answer is printed under it.</li>'
             '<li>Talk about the <b>treasure verses</b> for a minute or two.</li>'
             '<li>Read the <b>bingo answer key</b> for each level and let the kids check their cards.</li></ol>')
    o.append('</div></div>')

    names = [len(s["names"]) for s in sessions]
    wordsn = [len(s["glossary"]) for s in sessions]
    first_total = names[0] + wordsn[0]
    rest_avg = sum(names[1:] + wordsn[1:]) / (len(sessions) - 1)
    o.append('<div class="callout"><h2 style="margin-top:0">Why session 1 matters most</h2>'
             '<p style="margin:2pt 0">Each name is respelled and each old word is explained <b>once</b>: in the session where it first comes up, '
             'at the first verse it appears in. After that it is never explained again, because by then the listeners know it. '
             f'So the early sessions carry the most new names and words. Session 1 has {first_total} of them; later sessions average about {rest_avg:.0f}.</p>'
             '<p style="margin:2pt 0">Session 1 lays the foundation. Go slowly, say every name together, and make sure everyone knows who Lehi, Sariah, Laman, Lemuel, Sam and Nephi are before you move on. '
             'If a kid can follow session 1, they can follow the rest. Session 25 has a smaller bump of its own: it starts the Jaredites, an older story with a new cast.</p>'
             '<p style="margin:2pt 0">Every name and word is also listed at the back of the book, if anyone needs a reminder.</p></div>')
    rows = [(f'{s["n"]} · {s["label"]}', [names[i], wordsn[i]], str(names[i] + wordsn[i])) for i, s in enumerate(sessions)]
    o.append('<div class="fig chartpage"><h2>New names and words in each session</h2><p>Each bar counts the names respelled and the words explained for the first time in that session. Session 1 lays the foundation; after it, most sessions add only a handful.</p>'
             + hbars(rows, label_w=170, bar_h=17, gap=7, series=[("New names", INK), ("Words explained", MID)]) + '</div>')
    o.append('</section>')
    return "\n".join(o)


# ---------------------------------------------------------------- appendix

ALMA36 = [
    (0, "v. 1–2", "My son, hear my words; remember what God did for our fathers."),
    (1, "v. 3", "Whoever trusts in God will be supported in trials."),
    (2, "v. 6–11", "I was struck down; I could not move or speak."),
    (3, "v. 12–16", "I was racked with torment for my sins."),
    (4, "v. 17–18", "I remembered Jesus Christ, the Son of God, and called on him."),
    (3, "v. 19–21", "My pain was gone; I was filled with joy."),
    (2, "v. 22–24", "I stood on my feet and spoke, and worked to bring others to God."),
    (1, "v. 27", "God has supported me in trials of every kind."),
    (0, "v. 29–30", "Remember what God did for our fathers; keep his commandments."),
]

CONFERENCE = [("Mosiah 3:19", 50), ("3 Nephi 27:27", 46), ("Moroni 10:32", 40), ("2 Nephi 31:20", 39),
              ("Alma 41:10", 37), ("1 Nephi 3:7", 34), ("2 Nephi 2:27", 34)]
VOICES = [("Mormon", 97591), ("Nephi", 28166), ("Alma the Younger", 20051), ("Moroni", 19513), ("Jesus Christ", 14161)]


def appendix(a, sessions):
    session_chapters = {s["n"]: {(b["book"], b["n"]) for b in s["blocks"] if b["t"] == "chapter"} for s in sessions}
    books = a["books"]
    ch = a["chapters"]
    tw, tv = a["totalWords"], a["totalVerses"]
    o = ['<section class="appx">']
    o.append('<h1>Appendix: The Book of Mormon by the numbers</h1>')
    o.append('<p class="intro">People have been counting and charting the Book of Mormon for more than fifty years. These pages bring together some of the most interesting findings. '
             'Where we could, we counted the text in this book ourselves (the verses only, without headings) and set our count beside the published one. '
             'Counts differ a little from study to study because editions, headings and ways of counting words differ. Each source is named under its chart.</p>')

    # 1 length
    rows = [(b["book"], [b["words"]], fmt(b["words"])) for b in books]
    alma = next(b for b in books if b["book"] == "Alma")
    o.append('<div class="fig"><h2>1. How long is each book?</h2>'
             f'<p>The verses hold {fmt(tw)} words in {fmt(tv)} verses, by our count. Alma alone is {alma["words"] * 100 // tw}% of the whole book. '
             'Read aloud at a steady pace, the whole book takes about 28 hours, which is why this edition splits it into 27 sessions.</p>'
             + hbars(rows) +
             '<p class="src">Our count. Published counts: 269,510 words in the earliest text (Royal Skousen); 269,320 in the 1830 edition. '
             'See Scripture Central, "Word Count" (Evidence #254), scripturecentral.org/evidence/word-count.</p></div>')

    # 2 voices
    o.append('<div class="fig"><h2>2. Who is speaking?</h2>'
             '<p>John Hilton III tagged every word with the person speaking it. He found 149 different speakers, and the voice changes more than 1,700 times. '
             'Mormon, who abridged most of the record, speaks over a third of the words. Jesus Christ is fifth.</p>'
             + hbars([(n, [v], f"{fmt(v)} words") for n, v in VOICES], value_w=90) +
             '<p class="src">John Hilton III, "Voices in the Book of Mormon," RSC Review (Winter 2024), rsc.byu.edu/winter-2024/voices-book-mormon; '
             'and his book of the same name (BYU Religious Studies Center). Figures are his.</p></div>')

    # 3 came to pass
    ctp = sum(b["cameToPass"] for b in books)
    rows = [(b["book"], [round(b["cameToPass"] * 1000 / b["words"], 1)], f'{b["cameToPass"]} times') for b in books]
    o.append('<div class="fig"><h2>3. "And it came to pass"</h2>'
             f'<p>"Came to pass" appears {fmt(ctp)} times by our count, about once every {tw // ctp} words. Mormon and Nephi, who tell the story, use it most. '
             'Moroni\'s own book never uses it, and Isaiah\'s chapters hardly do. The bars show how often it comes per 1,000 words.</p>'
             + hbars(rows, value_w=70) +
             '<p class="src">Our count. Published: 1,353 (Book of Mormon Explorer, visible-language.github.io/bomex-static). Donald W. Parry counts 1,494 in the original text, before some were taken out in the 1837 edition '
             '("It Came to Pass," in Preserved in Translation, BYU Religious Studies Center, rsc.byu.edu/preserved-translation/it-came-pass).</p></div>')

    # 4 common words
    top = a["topWords"][:10]
    andn = dict(top).get("and", 0)
    o.append('<div class="fig"><h2>4. The most common words</h2>'
             f'<p>"And" comes {fmt(andn)} times, about one word in {tw // andn}. Sentences that string ideas together with "and" are common in ancient Hebrew writing too. '
             '"Unto," an older word you rarely hear today, is in the top ten.</p>'
             + hbars([(w, [n], fmt(n)) for w, n in top]) +
             '<p class="src">Our count. Donald W. Parry counts 16,349 uses of "and" ("Repetition of And," Preserved in Translation, BYU Religious Studies Center).</p></div>')

    # 5 names of God
    dv = a["divine"]
    total_dv = sum(n for _, n in dv)
    o.append('<div class="fig"><h2>5. Names and titles for God and Christ</h2>'
             f'<p>We found {fmt(total_dv)} names and titles for God and Jesus Christ in {fmt(tv)} verses: one every {tv / total_dv:.1f} verses. '
             'Some of the less common ones are Redeemer, Holy One of Israel, Lamb of God and Creator.</p>'
             + hbars([(t, [n], fmt(n)) for t, n in dv[:12]]) +
             '<p class="src">Our count of the titles shown (a "Lord" or "God" can mean the Father or the Son; we did not split them). '
             'Dru H. Brown counts 4,151 names and titles, one every 1.6 verses ("Names and Titles of Heavenly Father and Jesus Christ in the Book of Mormon," Religious Educator 24:3, 2023, rsc.byu.edu). '
             'Susan Easton found 101 different names for Christ, one every 1.7 verses (Ensign, July 1978).</p></div>')

    # 6 Isaiah
    isa = a.get("isaiah")
    if isa:
        q = [c for c in isa["chapters"] if c["quoted"]]
        bv = isa["bomVerses"]
        o.append('<div class="fig"><h2>6. Isaiah inside the Book of Mormon</h2>'
                 f'<p>Nephi, Jacob, Abinadi and Jesus Christ all quote the prophet Isaiah, often whole chapters at a time. We matched every verse against the King James Bible: '
                 f'{fmt(isa["totalIsaiahVersesQuoted"])} verses of Isaiah, from {len(q)} of its 66 chapters, are quoted closely. '
                 f'{bv.get("2 Nephi", 0)} of the Book of Mormon verses that quote Isaiah are in 2 Nephi (sessions 4 and 5). Each box below is one chapter of Isaiah.</p>'
                 + isaiah_strip(isa["chapters"]) +
                 '<p class="src">Our count: a verse counts when most of its five-word runs match one verse of Isaiah (King James text from github.com/bcbooks/scriptures-json). '
                 'Verses that are reworded more freely are missed, so published counts are higher. See Kent P. Jackson, "Isaiah in the Book of Mormon," '
                 'in Reason, Faith, and Revelation (BYU Religious Studies Center, 2016), rsc.byu.edu/reason-faith/isaiah-book-mormon.</p></div>')

    # 7 war
    o.append('<div class="fig"><h2>7. The war chapters</h2>'
             '<p>The line counts war words (battle, army, sword, war, fight, slain and the like) per 1,000 words, chapter by chapter, smoothed over five chapters. '
             'The long war in Alma 43 to 62 stands out, and so does the end of the Jaredites in Ether. John W. Welch lists at least 15 major wars in the book.</p>'
             + chapter_line([dict(c, warrate=c["war"] * 1000 / c["words"]) for c in ch], "warrate", labels=[("Alma", 52, "Alma 43–62", "end"), ("Ether", 14, "Ether 13–15", "end"), ("Mormon", 4, "Mormon 1–6", "start")]) +
             '<p class="src">Our count. John W. Welch, "Why Study Warfare in the Book of Mormon?" in Warfare in the Book of Mormon (1990); '
             'Scripture Central, KnoWhy #157, scripturecentral.org/knowhy/why-are-there-so-many-war-chapters-in-the-book-of-mormon.</p></div>')

    # 8 mood
    if "mood" in ch[0]:
        sm = sorted(range(len(ch)), key=lambda i: ch[i]["mood"])
        o.append('<div class="fig"><h2>8. The mood of the story</h2>'
                 '<p>A computer can score each verse as more hopeful or more grim from its words. The line is the average for each chapter, smoothed. '
                 'Above the dashed line the words lean hopeful; below, grim. Watch it fall through the wars and the last battles, and rise with the sermons, '
                 'the visit of Jesus Christ in 3 Nephi, and Moroni\'s last words.</p>'
                 + chapter_line([dict(c) for c in ch], "mood", zero_line=True, labels=[("3 Nephi", 17, "Jesus blesses the kids", "end"), ("Ether", 15, "Last Jaredite battle", "end"), ("Moroni", 7, "Faith, hope and charity", "end")]) +
                 '<p class="src">Our scores, using the open VADER word list (C. J. Hutto and Eric Gilbert, 2014). The idea comes from J. Max Wilson, '
                 '"The Book of Mormon for Geeks: Sentiment Analysis," Sixteen Small Stones (2012), sixteensmallstones.org. A word list can\'t understand a story, so treat it as a rough sketch.</p></div>')

    # 9 time
    wy = {b["book"]: b["words"] for b in books}
    o.append('<div class="fig"><h2>9. Some books race through centuries</h2>'
             '<p>The books don\'t move through time at the same speed. A few pages of 4 Nephi cover almost three centuries of peace, while Alma spends about four pages on every year.</p>'
             + hbars([("4 Nephi · 286 years", [wy["4 Nephi"] / 286], f'{wy["4 Nephi"] / 286:.0f} words a year'),
                      ("Omni · about 230 years", [wy["Omni"] / 230], f'{wy["Omni"] / 230:.0f} words a year'),
                      ("Alma · 39 years", [wy["Alma"] / 39], f'{fmt(round(wy["Alma"] / 39))} words a year')], label_w=150, value_w=110) +
             '<p class="src">Years from John W. Welch and J. Gregory Welch, Charting the Book of Mormon (FARMS, 1999), chart 23, byustudies.byu.edu; words are our count.</p></div>')

    # 10 names / translation / manuscript
    o.append('<div class="fig"><div class="pair"><div>'
             '<h2>10. Names found nowhere else</h2>'
             '<p>The book has 337 proper names. 188 of them appear only in the Book of Mormon, such as Nephi, Moroni, Zarahemla and Teancum; the other 149 are also in the Bible.</p>'
             + hbars([("Only in the Book of Mormon", [188], "188"), ("Also in the Bible", [149], "149")], width_in=3.5, label_w=118, value_w=30) +
             '<p class="src">BYU Book of Mormon Onomasticon, "Fun Facts," onoma.lib.byu.edu.</p></div><div>'
             '<h2>11. How much of the first manuscript survives</h2>'
             '<p>Joseph Smith dictated the book to scribes. Most of that first manuscript was later ruined by water in a cornerstone; about 28% survives. '
             'The printer\'s copy made from it survives almost whole.</p>'
             + waffle(28) +
             '<p class="src">Each square is 1% of the manuscript. Royal Skousen, "The Book of Mormon Critical Text Project" (BYU Religious Studies Center, 1993), rsc.byu.edu.</p></div></div></div>')

    days_lo, days_hi = 57, 63
    o.append('<div class="fig"><h2>12. How fast it was dictated</h2>'
             f'<p>Almost all of the book was dictated between April 7 and June 30, 1829. Taking out travel and other work, John W. Welch counts about {days_lo} to {days_hi} working days. '
             f'That is about {269510 // days_hi:,} to {269510 // days_lo:,} words a day, with no going back to revise. '
             f'One of our read-a-thon sessions averages about {fmt(round(tw / 27, -2))} words, so each day\'s dictation was close to half a session.</p>'
             '<p class="src">John W. Welch, "Timing the Translation of the Book of Mormon," BYU Studies Quarterly 57:4 (2018), byustudies.byu.edu; word count from Royal Skousen.</p></div>')

    o.append('<div class="fig"><h2>13. A mirror in Alma 36</h2>'
             '<p>In 1967 John W. Welch noticed that some passages are built like a mirror: ideas go in, reach a center, then come back out in reverse order. '
             'Hebrew writers called this chiasmus. In Alma 36, where Alma tells his son about his conversion, the center is Jesus Christ. Here is a simple version:</p>'
             + chiasm(ALMA36) +
             '<p class="src">Outline in our own words. John W. Welch, "Chiasmus in the Book of Mormon," in Book of Mormon Authorship (BYU Religious Studies Center, 1982), rsc.byu.edu. '
             'Scholars disagree about how many other chiasms were meant on purpose: Scripture Central, KnoWhy #337, "What Counts as Chiasmus?"</p></div>')

    rows = []
    for ref, n in CONFERENCE:
        s = session_of(ref, session_chapters)
        rows.append((f"{ref} · session {s}", [n], str(n)))
    o.append('<div class="fig"><h2>14. The verses quoted most by Church leaders</h2>'
             '<p>Three researchers counted every scripture citation in General Conference talks by prophets and apostles from 1965 to 2014. These Book of Mormon verses were quoted most. '
             'Listen for them in the sessions shown.</p>'
             + hbars(rows, label_w=150, value_w=30) +
             '<p class="src">Sharon Black, Brad Wilcox and Kyle Lyons, "Book of Mormon Citations in General Conference, 1965–2014," Religious Educator 17:3 (2016), rsc.byu.edu. '
             'Live data: BYU Scripture Citation Index, scriptures.byu.edu.</p></div>')

    o.append('<div class="fig"><h2>15. Who wrote it? A long debate in numbers</h2>'
             '<p>"Wordprint" studies compare how often writers use small words like "of," "and" and "the," which people use without thinking. '
             'A 1980 study found the main Book of Mormon writers had distinct wordprints, unlike Joseph Smith\'s own writing. A 2008 study pointed to two other men instead; '
             'a 2011 reply argued its method could only pick from the names it was given, and when that was fixed, none of them fit. '
             'Scholars still disagree, and readers will weigh the evidence for themselves.</p>'
             '<p class="src">Wayne A. Larsen, Alvin C. Rencher and Tim Layton, BYU Studies 20:3 (1980); Matthew L. Jockers, Daniela M. Witten and Craig S. Criddle, Literary and Linguistic Computing 23:4 (2008); '
             'G. Bruce Schaalje, Paul J. Fields, Matthew Roper and Gregory L. Snow, Literary and Linguistic Computing 26:1 (2011).</p></div>')
    o.append('</section>')
    return "\n".join(o)
