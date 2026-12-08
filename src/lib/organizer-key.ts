/** Browser-only helpers: remember a club's organizer key on this device. */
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

export function organizerUrl(origin: string, slug: string, key: string) {
  return `${origin}/c/${slug}/organize?k=${encodeURIComponent(key)}`;
}
