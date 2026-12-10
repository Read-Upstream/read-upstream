"""Book slugs exactly as src/lib/books.ts builds them (BOOKS), so the analysis files line up with /books/[slug]."""

from __future__ import annotations

import json
import re
import time
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOOKS_JSON = ROOT / "src" / "data" / "books.json"


def slugify(s: str) -> str:
    s = unicodedata.normalize("NFKD", s)
    s = re.sub(r"[̀-ͯ]", "", s)
    s = re.sub(r"[’']", "", s).lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    s = re.sub(r"^-|-$", "", s)
    return s[:80]


def _last_name(a: str) -> str:
    first = re.split(r",| and | with ", a)[0].strip()
    parts = first.split()
    return parts[-1] if parts else first


def load_books() -> list[dict]:
    rows = json.loads(BOOKS_JSON.read_text())["books"]
    counts: dict[str, int] = {}
    for b in rows:
        k = slugify(b["t"])
        counts[k] = counts.get(k, 0) + 1
    used: set[str] = set()
    out = []
    for b in rows:
        slug = slugify(b["t"]) or f"book-{b['id']}"
        if counts.get(slug, 0) > 1:
            slug = f"{slug}-{slugify(_last_name(b['a']))}"
        while slug in used:
            slug = f"{slug}-{b['id']}"
        used.add(slug)
        out.append({**b, "slug": slug})
    return out


def public_domain_year() -> int:
    """Same as publicDomainYear() in src/lib/books.ts: 1930 in 2026, 1931 from 1 Jan 2027."""
    return time.gmtime().tm_year - 96


def is_kids(b: dict) -> bool:
    """Same as isKidsBook in src/lib/books.ts."""
    if "k" in b:
        return bool(b["k"])
    lists = json.loads(BOOKS_JSON.read_text())["lists"]
    kids = {l["id"] for l in lists if l.get("audience") == "kids"}
    return all(i in kids for i in b["l"])
