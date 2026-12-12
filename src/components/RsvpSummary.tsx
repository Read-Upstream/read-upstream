/**
 * Who's coming to a meeting, for the people who run it: a bar split into coming, maybe, can't and haven't
 * answered, with a key under it. The organizer dashboard's Next meeting card and My Events (on meetings you
 * organize) both use it, so the two read the same.
 */
export type RsvpCounts = { yes: number; maybe: number; no: number; none: number; noneNames?: string[] };

export function RsvpSummary({ rsvp, names = true, className = "" }: { rsvp: RsvpCounts; /** List who hasn't answered (up to 8). */ names?: boolean; className?: string }) {
  const total = rsvp.yes + rsvp.maybe + rsvp.no + rsvp.none;
  const seg = (x: number) => `${total ? (x / total) * 100 : 0}%`;
  if (!total) return <p className={`text-sm text-fg-muted ${className}`}>No members yet. Share the invite link from Edit.</p>;
  // A container, so the key stacks two to a row where the summary is narrow (a phone's My Events card) and runs in one line where it's wide.
  return (
    <div className={`@container ${className}`}>
      <div
        className="flex h-3 gap-0.5 overflow-hidden rounded-full"
        role="img"
        aria-label={`${rsvp.yes} coming, ${rsvp.maybe} maybe, ${rsvp.no} can't, ${rsvp.none} haven't answered`}
      >
        <span className="bg-fg" style={{ width: seg(rsvp.yes) }} title={`${rsvp.yes} coming`} />
        <span className="bg-accent" style={{ width: seg(rsvp.maybe) }} title={`${rsvp.maybe} maybe`} />
        <span className="bg-line-strong" style={{ width: seg(rsvp.no) }} title={`${rsvp.no} can't`} />
        <span className="bg-line" style={{ width: seg(rsvp.none) }} title={`${rsvp.none} haven't answered`} />
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm @sm:flex @sm:flex-wrap">
        <Key cls="bg-fg" text={`${rsvp.yes} coming`} />
        <Key cls="bg-accent" text={`${rsvp.maybe} maybe`} />
        <Key cls="bg-line-strong" text={`${rsvp.no} can't`} />
        <Key cls="bg-line" text={`${rsvp.none} haven't answered`} />
      </ul>
      {names && rsvp.noneNames && rsvp.none > 0 && rsvp.none <= 8 && <p className="mt-2 text-sm text-fg-muted">Not yet: {rsvp.noneNames.join(", ")}</p>}
    </div>
  );
}

function Key({ cls, text }: { cls: string; text: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden="true" className={`inline-block size-2.5 rounded-full ${cls}`} />
      {text}
    </li>
  );
}
