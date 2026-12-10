"""Word stats for books we can't read in full: HathiTrust Extracted Features (P18).

Runs in the GitHub Action `book-analysis` after scripts/find_sources.py. For every book that sources.json maps to a
HathiTrust volume, it fetches that volume's Extracted Features file by rsync from the HathiTrust Research Center.
The file holds, for each page, how many times each word appears and how many sentences there are; never the text.
From that we compute length, reading time, reading grade, vocabulary, a rough mood arc and the most-named people,
and write src/data/book-analysis/<slug>.json in the same shape as scripts/analyze_text.py, with
"method": "word-counts". Books already analyzed from the same volume are skipped; pass --force to redo them.

    pip install vaderSentiment wordfreq
    python scripts/analyze_features.py                 # all
    python scripts/analyze_features.py to-kill-a-mockingbird
    LIMIT=20 python scripts/analyze_features.py        # first 20 books not yet done
"""

from __future__ import annotations

import bz2
import json
import os
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
import time
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from analyze_text import ALOUD_WPM, ARC_POINTS, NOT_NAMES, OUT, SILENT_WPM, WORD, smooth, syllables, vocabulary, write_index  # noqa: E402
from book_slugs import is_kids, load_books  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ROOT / "data" / "book-analysis" / "sources.json"
ENRICH = ROOT / "src" / "data" / "book-enrichment.json"
HOST = "data.analytics.hathitrust.org"
SLICES = 10
BATCH = 100


def features_module() -> str:
    """The newest features-YYYY.MM rsync module."""
    try:
        r = subprocess.run(["rsync", f"{HOST}::"], capture_output=True, text=True, timeout=120)
        mods = sorted(re.findall(r"^(features-\d{4}\.\d{2})\b", r.stdout, re.M))
        if mods:
            return mods[-1]
        print(f"rsync module list: {r.stdout[:500]} {r.stderr[:500]}", flush=True)
    except Exception as e:  # noqa: BLE001
        print(f"could not list rsync modules: {e}", flush=True)
    return "features-2025.04"


def stubby_path(htid: str) -> str:
    """Stubbytree path: hvd.32044140344292 -> hvd/34449/hvd.32044140344292.json.bz2"""
    lib, _, rest = htid.partition(".")
    clean = rest.replace(":", "+").replace("/", "=")
    return f"{lib}/{clean[::3]}/{lib}.{clean}.json.bz2"


def fetch_batch(module: str, htids: list[str], dest: Path) -> None:
    listing = dest / "files.txt"
    listing.write_text("\n".join(stubby_path(h) for h in htids) + "\n")
    for attempt in range(3):
        r = subprocess.run(
            ["rsync", "-a", "--timeout=300", f"--files-from={listing}", f"{HOST}::{module}/", str(dest)],
            capture_output=True, text=True,
        )
        if r.returncode in (0, 23, 24):  # 23: some files missing, which is fine
            return
        print(f"rsync exit {r.returncode}: {r.stderr[:400]}", flush=True)
        time.sleep(10 * (attempt + 1))


def page_body(p: dict) -> dict:
    return p.get("body") or p


def stats(ef: dict, htid: str, slug: str) -> dict | None:
    pages = (ef.get("features") or {}).get("pages") or []
    meta = ef.get("metadata") or {}
    bodies = []
    for p in pages:
        b = page_body(p)
        tpc = b.get("tokenPosCount") or {}
        alpha = {}
        for tok, pos in tpc.items():
            if not WORD.fullmatch(tok):
                continue
            n = sum(pos.values()) if isinstance(pos, dict) else int(pos)
            alpha[tok] = (n, pos if isinstance(pos, dict) else {})
        bodies.append({"tokens": alpha, "n": sum(v[0] for v in alpha.values()), "sent": int(b.get("sentenceCount") or 0),
                       "lang": p.get("calculatedLanguage") or b.get("calculatedLanguage")})
    content = [i for i, b in enumerate(bodies) if b["n"] >= 60]
    if not content:
        return None
    # the story: first to last full page (drops title pages, blank leaves, most of the index)
    body = bodies[content[0]: content[-1] + 1]
    langs = Counter(b["lang"] for b in body if b["lang"])
    if langs and langs.most_common(1)[0][0] not in ("en", "eng"):
        return None
    total = sum(b["n"] for b in body)
    sents = sum(b["sent"] for b in body) or 1
    syl = sum(syllables(t) * c for b in body for t, (c, _) in b["tokens"].items())
    wps = total / sents
    spw = syl / max(1, total)
    fk = 0.39 * wps + 11.8 * spw - 15.59
    # vocabulary() wants running words; per-page bags in page order are close enough for its 1,000-word windows
    ws: list[str] = []
    for b in body:
        for t, (c, _) in b["tokens"].items():
            ws.extend([t] * c)
    out = {
        "slug": slug,
        "source": {
            "name": "HathiTrust",
            "id": htid,
            "title": (meta.get("title") or "")[:160],
            "url": f"https://babel.hathitrust.org/cgi/pt?id={htid}",
        },
        "method": "word-counts",
        "auto": True,
        "role": "page",
        "label": None,
        "words": total,
        "sentences": sents,
        "pages": len(body),
        "hours_silent": round(total / SILENT_WPM / 60, 1),
        "hours_aloud": round(total / ALOUD_WPM / 60, 1),
        "difficulty": {
            "fk_grade": round(fk, 1),
            "words_per_sentence": round(wps, 1),
            "median_sentence": None,
            "long_sentence_share": None,
            "syllables_per_word": round(spw, 2),
        },
        "dialogue_share": None,
        "generated": time.strftime("%Y-%m-%d"),
        "vocabulary": vocabulary(ws),
    }
    edition = meta.get("pubDate") or meta.get("datePublished")
    if edition:
        out["source"]["edition"] = str(edition)[:4]
    out["arc"] = arc(body, total)
    cast = names(body, total)
    if cast:
        out["cast"] = cast
    return out


def arc(body: list[dict], total: int) -> dict:
    from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

    lex = SentimentIntensityAnalyzer().lexicon
    bins = [[0.0, 0] for _ in range(ARC_POINTS)]
    at = 0
    for b in body:
        val = sum(lex.get(t.lower(), 0.0) * c for t, (c, _) in b["tokens"].items())
        hits = sum(c for t, (c, _) in b["tokens"].items() if t.lower() in lex)
        k = min(ARC_POINTS - 1, int((at + b["n"] / 2) / max(total, 1) * ARC_POINTS))
        bins[k][0] += val
        bins[k][1] += hits
        at += b["n"]
    raw = [v / n if n else 0.0 for v, n in bins]
    sm = smooth(smooth(raw, 9), 9)
    mu = statistics.fmean(sm)
    sd = statistics.pstdev(sm) or 1
    return {"points": [round((x - mu) / sd, 3) for x in sm], "chapter_marks": [],
            "method": "VADER word sentiment on each page's word counts (no text), 100 equal slices, smoothed, z-scored"}


def names(body: list[dict], total: int, limit: int = 12) -> dict | None:
    proper: Counter = Counter()
    lower: Counter = Counter()
    for b in body:
        for t, (c, pos) in b["tokens"].items():
            if t[0].islower():
                lower[t] += c
            elif pos.get("NNP", 0) >= c * 0.6:
                proper[t] += pos.get("NNP", 0)
    picked = [w for w, c in proper.most_common(300)
              if c >= 15 and len(w) >= 3 and w not in NOT_NAMES and not w.isupper() and lower[w.lower()] <= c * 0.03][:limit]
    if len(picked) < 3:
        return None
    by_slice = {w: [0] * SLICES for w in picked}
    first: dict[str, int] = {}
    edges: Counter = Counter()
    at = 0
    for b in body:
        k = min(SLICES - 1, int((at + b["n"] / 2) / max(total, 1) * SLICES))
        on_page = [w for w in picked if w in b["tokens"]]
        for w in on_page:
            by_slice[w][k] += b["tokens"][w][0]
            first.setdefault(w, k + 1)
        for i in range(len(on_page)):
            for j in range(i + 1, len(on_page)):
                edges[tuple(sorted((on_page[i], on_page[j])))] += 1
        at += b["n"]
    nodes = [{"id": w, "mentions": sum(by_slice[w]), "first_chapter": first.get(w), "by_chapter": by_slice[w]} for w in picked]
    nodes.sort(key=lambda n: -n["mentions"])
    return {
        "nodes": nodes,
        "edges": [{"a": a, "b": b, "w": w} for (a, b), w in edges.most_common() if w >= 3],
        "slices": SLICES,
        "method": "The most-named proper nouns in HathiTrust's per-page word counts (can include places). Two are linked when named on the same page 3+ times. Columns are tenths of the book.",
    }


def plausible(res: dict, book: dict, enrich: dict) -> bool:
    """Catch the wrong volume: a scan bound with other works, a different book with the same title, an anthology."""
    words = res["words"]
    e = enrich.get(str(book["id"])) or {}
    pages = e.get("pages") or e.get("wdPages")
    kids = is_kids(book)
    if words < (100 if kids or (pages and pages <= 64) else 3000):
        return False
    if kids and words > 120_000:
        return False
    if res.get("pages") and words / res["pages"] > 650:
        return False
    if pages:
        if not (0.25 <= words / (pages * 275) <= 1.8):
            return False
        if res.get("pages") and not (0.4 <= res["pages"] / pages <= 2.2):
            return False
    return 2 <= res["difficulty"]["words_per_sentence"] <= 80


def up_to_date(slug: str, htid: str, book: dict, enrich: dict) -> bool | None:
    """True: keep. False: analyze. None: the saved result fails today's checks; delete it and try the other volumes."""
    f = OUT / f"{slug}.json"
    if not f.exists():
        return False
    try:
        old = json.loads(f.read_text())
    except ValueError:
        return False
    # a full-text analysis always wins over word counts
    if old.get("method", "full-text") == "full-text":
        return True
    if not plausible(old, book, enrich):
        f.unlink()
        return None
    return old.get("source", {}).get("id") == htid


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv
    limit = int(os.environ.get("LIMIT") or 0)
    sources = json.loads(SOURCES.read_text())
    enrich = json.loads(ENRICH.read_text()) if ENRICH.exists() else {}
    books = {b["slug"]: b for b in load_books()}
    for f in OUT.glob("*.json"):
        src = sources.get(f.stem, {})
        if "htid" not in src:
            try:
                if json.loads(f.read_text()).get("method") == "word-counts":
                    f.unlink()
                    print(f"  {f.stem}: no longer matched, removed", flush=True)
            except ValueError:
                pass
    todo = []
    for slug, src in sources.items():
        if "htid" not in src or slug not in books:
            continue
        if args and slug not in args:
            continue
        ids = [src["htid"], *src.get("alternates", [])]
        state = up_to_date(slug, src["htid"], books[slug], enrich)
        if state is None:
            ids = ids[1:]  # the first choice already failed
        elif not force and not args and state:
            continue
        if ids:
            todo.append((slug, ids))
    if limit:
        todo = todo[:limit]
    print(f"{len(todo)} books to analyze from HathiTrust word counts", flush=True)
    if not todo:
        write_index()
        return
    module = features_module()
    print(f"rsync module: {module}", flush=True)
    done, failed = 0, []
    all_slugs = [s for s, _ in todo]
    ok: set[str] = set()
    tmp = Path(tempfile.mkdtemp(prefix="ef-"))
    # first choice for every book, then alternates for the ones that didn't work
    for rnd in range(3):
        batch_items = [(s, ids[rnd]) for s, ids in todo if len(ids) > rnd]
        todo_next = []
        for i in range(0, len(batch_items), BATCH):
            chunk = batch_items[i:i + BATCH]
            d = tmp / f"r{rnd}-{i}"
            d.mkdir(parents=True)
            fetch_batch(module, [h for _, h in chunk], d)
            for slug, htid in chunk:
                f = d / stubby_path(htid)
                res = None
                if f.exists():
                    try:
                        res = stats(json.loads(bz2.decompress(f.read_bytes())), htid, slug)
                    except Exception as e:  # noqa: BLE001
                        print(f"  {slug}: could not read {htid}: {e}", flush=True)
                if res and plausible(res, books[slug], enrich):
                    (OUT / f"{slug}.json").write_text(json.dumps(res, indent=1, ensure_ascii=False) + "\n")
                    done += 1
                    ok.add(slug)
                    print(f"{slug}: {htid} {res['words']} words, {res['pages']} pages, grade {res['difficulty']['fk_grade']}, "
                          f"{len(res.get('cast', {}).get('nodes', []))} names", flush=True)
                else:
                    why = "no file" if not f.exists() else "unreadable" if res is None else f"implausible ({res['words']} words)"
                    print(f"  {slug}: {htid} {why}", flush=True)
                    todo_next.append(slug)
            shutil.rmtree(d, ignore_errors=True)
        todo = [(s, ids) for s, ids in todo if s in set(todo_next)]
        if not todo:
            break
    failed = [s for s in all_slugs if s not in ok]
    write_index()
    print(f"HathiTrust: analyzed {done}; no usable volume for {len(failed)}: {', '.join(failed)}")


if __name__ == "__main__":
    main()
