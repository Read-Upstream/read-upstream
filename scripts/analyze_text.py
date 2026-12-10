"""Text analysis for public domain books on Read Upstream book pages.

Runs in the GitHub Action `book-analysis` (the Claude cloud workspace cannot reach Project Gutenberg).
For every entry in data/book-analysis/texts.json it downloads the plain text from Project Gutenberg,
computes statistics and writes src/data/book-analysis/<slug>.json. The text itself is never written out:
only numbers, chapter titles, character names and single words.

    pip install vaderSentiment wordfreq
    python scripts/analyze_text.py            # all texts
    python scripts/analyze_text.py anne-of-green-gables
"""

from __future__ import annotations

import json
import math
import re
import statistics
import sys
import time
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path

from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from wordfreq import zipf_frequency

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "data" / "book-analysis" / "texts.json"
OUT = ROOT / "src" / "data" / "book-analysis"

SILENT_WPM = 250  # adult silent reading, words per minute
ALOUD_WPM = 150  # comfortable read-aloud pace
ARC_POINTS = 100

WORD = re.compile(r"[A-Za-z]+(?:['’][A-Za-z]+)*")
SENT_SPLIT = re.compile(r"(?<=[.!?])[\"'”’)\]]*\s+(?=[\"'“‘(\[]*[A-Z])")
ABBREV_I = re.compile(r"\b(MR|MRS|DR|ST)\.")
ABBREV = re.compile(r"\b(Mr|Mrs|Ms|Dr|St|Jr|Sr|Mt|Rev|Capt|Col|Gen|Lt|Prof)\.")

STOP = set(
    """a about above after again against all am an and any are as at be because been before being below between both
    but by can could did do does doing down during each few for from further had has have having he her here hers herself
    him himself his how i if in into is it its itself just me more most my myself no nor not now of off on once only or
    other our ours ourselves out over own same she should so some such than that the their theirs them themselves then
    there these they this those through to too under until up very was we were what when where which while who whom why
    will with would you your yours yourself yourselves said says say upon shall must may might one two""".split()
)


def fetch(n: int) -> str:
    urls = [
        f"https://www.gutenberg.org/cache/epub/{n}/pg{n}.txt",
        f"https://www.gutenberg.org/files/{n}/{n}-0.txt",
    ]
    last = None
    for url in urls:
        for attempt in range(3):
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "ReadUpstream-analysis/1.0"})
                with urllib.request.urlopen(req, timeout=60) as r:
                    return r.read().decode("utf-8-sig", errors="replace")
            except Exception as e:  # noqa: BLE001
                last = e
                time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"could not download Gutenberg #{n}: {last}")


def strip_gutenberg(raw: str) -> tuple[str, str]:
    text = raw.replace("\r\n", "\n")
    title = ""
    m = re.search(r"^Title:\s*(.+)$", text, re.M)
    if m:
        title = m.group(1).strip()
    s = re.search(r"^\*\*\* ?START OF.*$", text, re.M)
    e = re.search(r"^\*\*\* ?END OF.*$", text, re.M)
    if s:
        text = text[s.end():]
        if e:
            e = re.search(r"^\*\*\* ?END OF.*$", text, re.M)
            text = text[: e.start()] if e else text
    return text.strip(), title


def words(s: str) -> list[str]:
    return WORD.findall(s)


def sentences(s: str) -> list[str]:
    s = ABBREV.sub(lambda m: m.group(1) + "․", s)  # protect abbreviations
    s = re.sub(r"\s+", " ", s)
    return [x for x in SENT_SPLIT.split(s) if len(words(x)) > 0]


def syllables(w: str) -> int:
    w = w.lower().replace("’", "'")
    w = re.sub(r"'s$", "", w)
    if len(w) <= 3:
        return 1
    w = re.sub(r"(?:[^laeiouy]es|ed|[^laeiouy]e)$", "", w)
    w = re.sub(r"^y", "", w)
    return max(1, len(re.findall(r"[aeiouy]{1,2}", w)))


def split_chapters(text: str, pattern: str | None) -> list[dict]:
    """Split into chapters. Headings in a table of contents produce tiny segments; those are dropped,
    and when a heading repeats, the longest segment wins."""
    if not pattern:
        return [{"n": 1, "label": "Whole book", "title": None, "text": text}]
    rx = re.compile(pattern, re.M)
    marks = list(rx.finditer(text))
    if not marks:
        return [{"n": 1, "label": "Whole book", "title": None, "text": text}]
    segs = []
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        heading_line = text[m.start(): text.find("\n", m.start())].strip()
        body = text[m.end(): end]
        # chapter title: rest of heading line, or the next non-empty short line
        title = heading_line[len(m.group(0).strip()):].strip(" .:-—")
        if not title:
            nxt = next((ln.strip() for ln in body.split("\n")[:4] if ln.strip()), "")
            if 0 < len(nxt) < 70 and not nxt.endswith((".", ",", ";")) and len(words(nxt)) <= 10:
                title = nxt
        segs.append({"label": m.group(0).strip(), "title": title or None, "text": body})
    best: dict[str, dict] = {}
    order: list[str] = []
    for s in segs:
        if len(words(s["text"])) < 300:
            continue
        k = s["label"]
        if k not in best:
            order.append(k)
            best[k] = s
        elif len(s["text"]) > len(best[k]["text"]):
            best[k] = s
    out = []
    for i, k in enumerate(order, 1):
        s = best[k]
        out.append({"n": i, "label": k, "title": s["title"], "text": s["text"]})
    return out


def smooth(xs: list[float], w: int) -> list[float]:
    out = []
    for i in range(len(xs)):
        lo, hi = max(0, i - w // 2), min(len(xs), i + w // 2 + 1)
        out.append(sum(xs[lo:hi]) / (hi - lo))
    return out


def arc(text: str, chapter_starts: list[int], total_words: int) -> dict:
    sia = SentimentIntensityAnalyzer()
    sents = sentences(text)
    scores, pos, at = [], [], 0
    for s in sents:
        n = len(words(s))
        scores.append(sia.polarity_scores(s)["compound"])
        pos.append(at + n / 2)
        at += n
    bins: list[list[float]] = [[] for _ in range(ARC_POINTS)]
    for s, p in zip(scores, pos):
        bins[min(ARC_POINTS - 1, int(p / max(at, 1) * ARC_POINTS))].append(s)
    raw = [statistics.fmean(b) if b else 0.0 for b in bins]
    sm = smooth(smooth(raw, 9), 9)
    mu = statistics.fmean(sm)
    sd = statistics.pstdev(sm) or 1
    z = [round((x - mu) / sd, 3) for x in sm]
    marks = [round(c / max(total_words, 1) * 100, 2) for c in chapter_starts]
    return {"points": z, "chapter_marks": marks, "method": "VADER sentence sentiment, 100 equal slices, smoothed, z-scored"}


def cast_network(chapters: list[dict], cast: dict[str, list[str]]) -> dict:
    rx = {name: re.compile(r"\b(?:" + "|".join(alts) + r")\b") for name, alts in cast.items()}
    mentions: Counter = Counter()
    first: dict[str, int] = {}
    per_chapter: dict[str, list[int]] = defaultdict(lambda: [0] * len(chapters))
    edges: Counter = Counter()
    for ci, ch in enumerate(chapters):
        for para in re.split(r"\n\s*\n", ch["text"]):
            present = []
            for name, r in rx.items():
                c = len(r.findall(para))
                if c:
                    mentions[name] += c
                    per_chapter[name][ci] += c
                    first.setdefault(name, ch["n"])
                    present.append(name)
            for i in range(len(present)):
                for j in range(i + 1, len(present)):
                    a, b = sorted((present[i], present[j]))
                    edges[(a, b)] += 1
    nodes = [
        {"id": n, "mentions": mentions[n], "first_chapter": first.get(n), "by_chapter": per_chapter[n]}
        for n in cast
        if mentions[n] > 0
    ]
    nodes.sort(key=lambda x: -x["mentions"])
    e = [{"a": a, "b": b, "w": w} for (a, b), w in edges.most_common() if w >= 2]
    return {"nodes": nodes, "edges": e, "method": "Name mentions; two characters are linked when named in the same paragraph (2+ times)."}


def vocabulary(ws: list[str]) -> dict:
    lower = [w.lower().replace("’", "'") for w in ws]
    counts = Counter(lower)
    # how often each word appears all in lower case; names and titles rarely do
    low = Counter(w.lower().replace("\u2019", "'") for w in ws if w.islower())
    total = len(lower)
    types = len(counts)
    # share of running words that are rare in modern English (Zipf < 3: fewer than ~1 per million words)
    zipf = {w: zipf_frequency(w, "en") for w in counts}
    rare_tokens = sum(c for w, c in counts.items() if zipf[w] < 3.0 and zipf[w] > 0)
    distinctive = []
    for w, c in counts.items():
        if c < 8 or w in STOP or len(w) < 4 or "'" in w:
            continue
        if low[w] < c * 0.5:  # mostly capitalised: a name
            continue
        zf = zipf[w]
        if zf <= 0:
            continue
        p_book = c / total * 1e9
        score = math.log10(p_book) - zf  # zipf = log10(frequency per billion)
        distinctive.append((score, w, c))
    distinctive.sort(reverse=True)
    words_to_know = sorted(
        ((c, w) for w, c in counts.items() if 2.0 <= zipf[w] < 3.3 and c >= 3 and len(w) > 4 and "'" not in w
         and low[w] >= c * 0.5),
        reverse=True,
    )
    # type-token ratio on fixed 1,000-word windows (comparable across lengths)
    ttrs = [len(set(lower[i:i + 1000])) / 1000 for i in range(0, max(0, total - 1000), 1000)]
    return {
        "unique_words": types,
        "ttr_1000": round(statistics.fmean(ttrs), 3) if ttrs else None,
        "rare_share": round(rare_tokens / total, 4),
        "distinctive": [{"w": w, "n": c} for _, w, c in distinctive[:24]],
        "words_to_know": [{"w": w, "n": c} for c, w in words_to_know[:30]],
    }


def dialogue_share(text: str) -> float:
    t = text.replace("“", '"').replace("”", '"')
    inside = re.findall(r'"([^"]{1,3000})"', t)
    return round(sum(len(words(x)) for x in inside) / max(1, len(words(t))), 3)


HIST_BINS = [(1, 5), (6, 10), (11, 15), (16, 20), (21, 25), (26, 30), (31, 40), (41, 50), (51, 9999)]


def sentence_hist(lens: list[int]) -> list[float]:
    """Share of sentences in each length band (words): 1-5, 6-10, ... 41-50, 51+."""
    n = max(1, len(lens))
    return [round(sum(1 for x in lens if lo <= x <= hi) / n, 4) for lo, hi in HIST_BINS]


def first_line(text: str) -> str | None:
    """The opening sentence (public domain texts only), skipping headings and epigraph-like lines."""
    paras = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    for p in paras[:12]:
        flat = re.sub(r"\s+", " ", p)
        if len(words(flat)) < 8 or flat.isupper() or flat.startswith(("[", "_", "*")):
            continue
        parts = sentences(ABBREV_I.sub(lambda m: m.group(1).capitalize() + ".", flat))
        s = parts[0] if parts else flat
        ws = s.replace("\u2024", ".").split()
        if ws and len(ws[0]) > 1 and ws[0].rstrip(".,").isupper():  # small-caps opening word: "MRS." -> "Mrs."
            ws[0] = ws[0][0] + ws[0][1:].lower()
        return " ".join(ws[:70]) + ("…" if len(ws) > 70 else "")
    return None


def analyze(entry: dict) -> dict:
    raw = fetch(entry["gutenberg"])
    text, title = strip_gutenberg(raw)
    chapters = split_chapters(text, entry.get("chapters"))
    body = "\n\n".join(c["text"] for c in chapters) if len(chapters) > 1 else text
    ws = words(body)
    sents = sentences(body)
    sent_lens = [len(words(s)) for s in sents]
    syl = sum(syllables(w) for w in ws)
    wps = len(ws) / max(1, len(sents))
    spw = syl / max(1, len(ws))
    fk = 0.39 * wps + 11.8 * spw - 15.59
    out = {
        "slug": entry["slug"],
        "source": {
            "name": "Project Gutenberg",
            "id": entry["gutenberg"],
            "title": title,
            "url": f"https://www.gutenberg.org/ebooks/{entry['gutenberg']}",
        },
        "role": entry.get("role", "page"),
        "label": entry.get("label"),
        "words": len(ws),
        "sentences": len(sents),
        "hours_silent": round(len(ws) / SILENT_WPM / 60, 1),
        "hours_aloud": round(len(ws) / ALOUD_WPM / 60, 1),
        "difficulty": {
            "fk_grade": round(fk, 1),
            "words_per_sentence": round(wps, 1),
            "median_sentence": statistics.median(sent_lens) if sent_lens else None,
            "long_sentence_share": round(sum(1 for n in sent_lens if n >= 40) / max(1, len(sent_lens)), 3),
            "syllables_per_word": round(spw, 2),
        },
        "sentence_hist": sentence_hist(sent_lens),
        "dialogue_share": dialogue_share(body),
        "generated": time.strftime("%Y-%m-%d"),
    }
    out.update({"vocabulary": vocabulary(ws)})
    if out["role"] == "page":
        cw = [len(words(c["text"])) for c in chapters]
        starts, acc = [], 0
        for w in cw:
            starts.append(acc)
            acc += w
        out["chapters"] = [
            {"n": c["n"], "label": c["label"], "title": c["title"], "words": w,
             "aloud_min": round(w / ALOUD_WPM), "silent_min": round(w / SILENT_WPM)}
            for c, w in zip(chapters, cw)
        ]
        first = first_line(chapters[0]["text"] if chapters else body)
        if first:
            out["first_line"] = first
        out["arc"] = arc(body, starts, len(ws))
        if entry.get("cast"):
            out["cast"] = cast_network(chapters, entry["cast"])
    return out


def write_index() -> None:
    """src/data/book-analysis/index.ts: one static import per result, so the site bundles them without fs."""
    files = sorted(p for p in OUT.glob("*.json"))
    lines = ["// Generated by scripts/analyze_text.py. Do not edit.", 'import type { TextAnalysis } from "@/lib/book-analysis-types";']
    for i, f in enumerate(files):
        lines.append(f'import a{i} from "./{f.name}";')
    lines.append("")
    lines.append("export const ANALYSES: Record<string, TextAnalysis> = {")
    for i, f in enumerate(files):
        lines.append(f'  "{f.stem}": a{i} as unknown as TextAnalysis,')
    lines.append("};")
    (OUT / "index.ts").write_text("\n".join(lines) + "\n")


def main() -> None:
    cfg = json.loads(CONFIG.read_text())
    only = set(sys.argv[1:])
    OUT.mkdir(parents=True, exist_ok=True)
    failed = []
    for entry in cfg["texts"]:
        if only and entry["slug"] not in only:
            continue
        try:
            res = analyze(entry)
        except Exception as e:  # noqa: BLE001
            print(f"FAILED {entry['slug']}: {e}", file=sys.stderr)
            failed.append(entry["slug"])
            continue
        (OUT / f"{entry['slug']}.json").write_text(json.dumps(res, indent=1, ensure_ascii=False) + "\n")
        n_ch = len(res.get("chapters", []))
        print(f"{entry['slug']}: '{res['source']['title']}' {res['words']} words, {n_ch} chapters, grade {res['difficulty']['fk_grade']}")
    write_index()
    if failed:
        sys.exit(f"failed: {', '.join(failed)}")


if __name__ == "__main__":
    main()
