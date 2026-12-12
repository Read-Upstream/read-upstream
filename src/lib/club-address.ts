// A club's web address: /c/<where>-<name>, like /c/provo-dad-book-club or /c/virtual-21st-century-parenting-book-club
// (Jordan, 12 Dec). It used to be the town plus the audience (/c/provo-dads), made once when the club started from
// the Start form's generic name, so it never said which club it was. Old addresses redirect for good
// (club_address_history, migration 0050, and src/proxy.ts).
//
// No imports: scripts/check_club_addresses.mjs loads this file directly with Node.

/** Longest address part we make. The database allows 60 characters. */
export const ADDRESS_MAX = 60;
const ADDRESS_MIN = 3;

/** Lowercase words joined by hyphens: "Dad Book Club" -> "dad-book-club", "São Paulo" -> "sao-paulo". */
export function addressWords(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Cuts at the last whole word that fits. */
function fit(s: string, max = ADDRESS_MAX) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const at = cut.lastIndexOf("-");
  return (at >= ADDRESS_MIN ? cut.slice(0, at) : cut).replace(/-+$/g, "");
}

/**
 * The address for a club: where it meets, then its name. Virtual clubs say "virtual" (Jordan, 12 Dec), whatever city
 * they list. The place isn't repeated when the name already starts with it ("Provo Book Club" -> provo-book-club,
 * "Virtual Parents Book Club" -> virtual-parents-book-club).
 */
export function clubAddress(name: string, town: string | null, virtual: boolean) {
  const where = virtual ? "virtual" : addressWords((town ?? "").split(",")[0]);
  const what = addressWords(name) || "book-club";
  if (!where || what === where || what.startsWith(`${where}-`)) return fit(what);
  return fit(`${where}-${what}`);
}

/** The next address to try when one is taken: provo-dad-book-club-2, -3, ... */
export function numbered(base: string, n: number) {
  if (n <= 1) return base;
  const tail = `-${n}`;
  return `${fit(base, ADDRESS_MAX - tail.length)}${tail}`;
}

/** What an organizer typed in Edit club, made into an address, or an error to show them. */
export function typedAddress(input: string): { ok: true; slug: string } | { ok: false; error: string } {
  const slug = addressWords(input.replace(/^.*\/c\//, ""));
  if (slug.length < ADDRESS_MIN) return { ok: false, error: "Make the web address at least 3 letters or numbers." };
  if (slug.length > ADDRESS_MAX) return { ok: false, error: `Keep the web address to ${ADDRESS_MAX} characters or fewer.` };
  return { ok: true, slug };
}

/** Club paths an old address can appear in: pages under /c/ and the open data API. */
const CLUB_PATH = /^(\/c\/|\/api\/v1\/clubs\/)([^/]+)(\/.*)?$/;

/**
 * Where an old club address now lives, keeping everything after it: /c/bentonville-readers/organize ->
 * /c/bentonville-man-book-club/organize. Null when the path isn't an old address. The query string is the caller's
 * to keep (the proxy copies the whole URL).
 */
export function movedPath(pathname: string, moved: ReadonlyMap<string, string>): string | null {
  const m = CLUB_PATH.exec(pathname);
  if (!m) return null;
  let slug = m[2];
  try {
    slug = decodeURIComponent(slug);
  } catch {
    return null;
  }
  const to = moved.get(slug.toLowerCase());
  if (!to || to === slug) return null;
  return `${m[1]}${to}${m[3] ?? ""}`;
}
