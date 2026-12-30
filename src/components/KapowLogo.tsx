/**
 * Kapow!'s logo: its own mark (public/kapow-logo.png, supplied by Jordan 30 Dec, used unchanged) with the name beside
 * it in the site's own type. Only on My Account › Settings → Connected apps.
 */
export function KapowLogo() {
  return (
    <span className="inline-flex items-center gap-3">
      <img src="/kapow-logo.png" alt="" width={40} height={40} className="shrink-0 rounded-sm" />
      <span className="text-subheading font-semibold">Kapow!</span>
    </span>
  );
}
