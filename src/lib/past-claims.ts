import { isUndated } from "./dates";
import type { Meeting } from "./types";

/**
 * Which meetings a member can claim on "Your past meetings": those already held, and every meeting from the club's
 * brought history (some of those have no recorded date).
 */
export const isPast = (m: Pick<Meeting, "date" | "imported">, today: string) => Boolean(m.imported) || (!isUndated(m.date) && m.date <= today);
