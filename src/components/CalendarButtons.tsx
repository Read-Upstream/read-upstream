import { CalendarIcon } from "./ClubIcons";

/**
 * "Add to calendar": Google and Outlook open in a new tab with the meeting filled in; Apple downloads an .ics file.
 * Signed out, each goes to the sign-in page first. Until the meeting has an exact day (not just "February 2027"),
 * the buttons are shown but switched off, so nobody saves the wrong date.
 */
export function CalendarButtons({
  slug,
  number,
  signedIn,
  dated,
  className = "",
}: {
  slug: string;
  number: number;
  signedIn: boolean;
  /** The meeting has an exact day. */
  dated: boolean;
  className?: string;
}) {
  const href = `/c/${slug}/m/${number}/calendar`;
  const tab = signedIn ? { target: "_blank", rel: "noopener" } : {};
  const buttons = [
    { label: "Google", href, extra: tab },
    { label: "Apple", href: `${href}?as=ics`, extra: {} },
    { label: "Outlook", href: `${href}?as=outlook`, extra: tab },
  ];
  return (
    <div className={`basis-full ${className}`}>
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <CalendarIcon size={18} />
        Add to calendar
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {buttons.map((b) =>
          dated ? (
            <a key={b.label} href={b.href} {...b.extra} className="btn-secondary btn-sm" aria-label={`Add to ${b.label} Calendar`}>
              {b.label}
            </a>
          ) : (
            <button key={b.label} type="button" disabled className="btn-secondary btn-sm cursor-not-allowed opacity-40 hover:bg-transparent hover:text-fg">
              {b.label}
            </button>
          ),
        )}
      </div>
      {!dated && <p className="mt-1.5 text-sm text-fg-muted">These turn on once the exact date is set.</p>}
    </div>
  );
}
