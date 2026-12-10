import { CalendarIcon } from "./ClubIcons";

/**
 * "Add to calendar": Google Calendar in a new tab when signed in, or the sign-in page first when not.
 * Apple and Outlook people get the .ics file from the small link under it.
 */
export function CalendarButtons({ slug, number, signedIn, className = "" }: { slug: string; number: number; signedIn: boolean; className?: string }) {
  const href = `/c/${slug}/m/${number}/calendar`;
  return (
    <span className={`inline-flex flex-col items-start ${className}`}>
      <a href={href} {...(signedIn ? { target: "_blank", rel: "noopener" } : {})} className="btn-secondary gap-2">
        <CalendarIcon size={20} />
        Add to Google Calendar
      </a>
      {signedIn && (
        <a href={`${href}?as=ics`} className="mt-1.5 text-sm text-fg-muted underline underline-offset-2">
          Apple or Outlook calendar
        </a>
      )}
    </span>
  );
}
