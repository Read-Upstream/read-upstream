/**
 * Browser-only helpers for organizer keys saved on this device. Clubs no longer hand out keys (organizers sign in,
 * Jordan 12 Dec); an old club key is read once so it can be claimed, then forgotten. Read-a-thons still use theirs.
 */
const k = (slug: string) => `ru-organizer:${slug}`;

export function rememberKey(slug: string, key: string) {
  try {
    localStorage.setItem(k(slug), key);
  } catch {}
}

export function recallKey(slug: string): string | null {
  try {
    return localStorage.getItem(k(slug));
  } catch {
    return null;
  }
}

export function forgetKey(slug: string) {
  try {
    localStorage.removeItem(k(slug));
  } catch {}
}
