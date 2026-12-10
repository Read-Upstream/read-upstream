/**
 * Short club addresses: readupstream.org/<name>. Lowercase letters, numbers and
 * dashes, 3 to 30 characters. Site pages and a few common words are reserved.
 */

// Every top-level page or folder of the site, plus words we may want later.
export const RESERVED = new Set([
  "about", "api", "books", "bring", "c", "clubs", "design-system", "forgot", "home-screen", "lists", "marathons", "me",
  "reset", "signin", "signup", "start", "unsubscribe", "video", "icon", "apple-icon", "favicon", "manifest", "robots",
  "sitemap", "admin", "app", "blog", "club", "contact", "donate", "faq", "help", "join", "login", "logout", "mail",
  "new", "news", "privacy", "rate", "read", "readupstream", "read-upstream", "search", "settings", "static", "support",
  "terms", "www", "account", "dashboard", "events", "e", "m", "u", "org", "foundation", "patrol", "patrolfamily",
]);

export function normalizeShortName(input: string) {
  return String(input ?? "")
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** An error message, or null if the name can be used (uniqueness is checked separately). */
export function shortNameProblem(name: string): string | null {
  if (name.length < 3) return "Use at least 3 letters or numbers.";
  if (name.length > 30) return "Keep it to 30 characters or fewer.";
  if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(name)) return "Use letters, numbers and dashes only.";
  if (RESERVED.has(name)) return "That one is saved for the site. Try another.";
  return null;
}
