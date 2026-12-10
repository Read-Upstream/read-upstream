/**
 * P20: a map of the books, linked by shared lists. Books on two or more lists are nodes; each links to the four
 * books most often listed alongside it (the same similarity as "Often listed with"). Positions come from a small
 * deterministic force layout, computed once per server instance.
 */
import { BOOKS, type Book, similarBooks } from "@/lib/books";

export type MapNode = { book: Book; x: number; y: number };
export type MapGraph = { nodes: MapNode[]; edges: [number, number][]; byId: Map<number, number> };

let GRAPH: MapGraph | null = null;

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function bookMap(): MapGraph {
  if (GRAPH) return GRAPH;
  const books = BOOKS.filter((b) => b.l.length >= 2);
  const byId = new Map(books.map((b, i) => [b.id, i]));
  const seen = new Set<string>();
  const edges: [number, number][] = [];
  for (const [i, b] of books.entries()) {
    for (const s of similarBooks(b, 4)) {
      const j = byId.get(s.book.id);
      if (j === undefined) continue;
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([i, j]);
    }
  }
  const n = books.length;
  const r = rng(7);
  const x = books.map(() => (r() - 0.5) * 800);
  const y = books.map(() => (r() - 0.5) * 800);
  const ITER = 300;
  for (let it = 0; it < ITER; it++) {
    const t = 1 - it / ITER;
    const dx = new Float64Array(n);
    const dy = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let ex = x[i] - x[j];
        let ey = y[i] - y[j];
        const d2 = ex * ex + ey * ey + 0.01;
        if (d2 > 90000) continue;
        const f = 900 / d2;
        ex *= f;
        ey *= f;
        dx[i] += ex; dy[i] += ey; dx[j] -= ex; dy[j] -= ey;
      }
    }
    for (const [i, j] of edges) {
      const ex = x[j] - x[i];
      const ey = y[j] - y[i];
      const d = Math.sqrt(ex * ex + ey * ey) + 0.01;
      const f = (d - 30) * 0.05;
      dx[i] += (ex / d) * f; dy[i] += (ey / d) * f; dx[j] -= (ex / d) * f; dy[j] -= (ey / d) * f;
    }
    for (let i = 0; i < n; i++) {
      dx[i] -= x[i] * 0.01;
      dy[i] -= y[i] * 0.01;
      const m = Math.sqrt(dx[i] ** 2 + dy[i] ** 2);
      const cap = 20 * t + 0.5;
      const s = m > cap ? cap / m : 1;
      x[i] += dx[i] * s;
      y[i] += dy[i] * s;
    }
  }
  GRAPH = { nodes: books.map((b, i) => ({ book: b, x: x[i], y: y[i] })), edges, byId };
  return GRAPH;
}
