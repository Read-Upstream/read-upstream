import tokens from "./tokens.json";

/**
 * Fixed brand colours, for the few places that can't use a theme-aware CSS
 * variable: the mark (it is always ink, paper and salmon), QR codes (must stay
 * dark-on-light to scan), and browser/app metadata. Everything else uses the
 * semantic tokens (bg-page, text-fg, var(--accent) ...).
 */
export const BRAND = {
  ink: tokens.brand.ink.value,
  paper: tokens.brand.paper.value,
  salmon: tokens.brand.salmon.value,
  stream: tokens.brand.stream.value,
  card: tokens.color.surface.light,
  nightPage: tokens.color.page.dark,
} as const;

export const QR_COLORS = { dark: BRAND.ink, light: BRAND.card } as const;
