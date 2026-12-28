/**
 * How a member's name shows to the rest of their clubs. Members choose (My Account › Settings): the name as they
 * typed it, or the first name and last initial. Visitors never see a club's member list, only how many there are.
 */

/** "JC" for Jordan Clive; two letters for a one-word name. */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts.length === 1 ? parts[0].slice(0, 2) : `${parts[0][0]}${parts.at(-1)![0]}`).toUpperCase();
}

/** "Jordan C." when they chose last initial only; otherwise the name as they typed it. */
export function shownName(name: string, lastInitial: boolean | null | undefined) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!lastInitial || parts.length < 2) return name.trim() || name;
  return `${parts[0]} ${parts.at(-1)![0].toUpperCase()}.`;
}
