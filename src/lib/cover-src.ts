/**
 * Book covers come from Open Library and a few publishers, which can take several seconds a picture (the homepage's
 * 120 covers took 7 seconds from a fast server, Jordan saw 10 on a phone; 12 Dec). Covers from those hosts are served
 * through /cover instead, which keeps each one in Vercel's cache for a year, so after the first visitor every cover
 * comes from a nearby Vercel server.
 */
export const COVER_HOSTS = [
  "covers.openlibrary.org",
  "archive.org",
  "ia800000.us.archive.org",
  "upload.wikimedia.org",
  "images1.penguinrandomhouse.com",
  "images.penguinrandomhouse.com",
  "books.google.com",
  "m.media-amazon.com",
  "images-na.ssl-images-amazon.com",
];

export function coverHostAllowed(host: string) {
  return COVER_HOSTS.includes(host) || host.endsWith(".archive.org");
}

/** The address to put in an <img> for a cover: through /cover for the slow hosts, as is for anything else. */
export function coverSrc(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && coverHostAllowed(u.host) ? `/cover?u=${encodeURIComponent(url)}` : url;
  } catch {
    return url;
  }
}
