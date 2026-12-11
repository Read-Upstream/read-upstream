/**
 * A book's title as a key: the same book under "The Hobbit", "Hobbit" or "The Hobbit: or There and Back Again"
 * gets one key. Kept free of the catalog so the browser can use it (the read-count badges on covers).
 */
export function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export function titleKey(t: string) {
  return slugify(t.replace(/^(the|a|an)\s+/i, "").replace(/[:(].*$/, ""));
}
