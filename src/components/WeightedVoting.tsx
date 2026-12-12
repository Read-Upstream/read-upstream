import { InfoTip } from "./InfoTip";

/** The name of the book-pick method (Jordan, 12 Dec), always with its explanation one tap away. */
export const WEIGHTED_VOTING = "Weighted representation voting";

export function WeightedVotingTip() {
  return (
    <InfoTip label="About weighted representation voting">
      Each member earns weight from the last 12 months: half a point for each meeting they come to, half for each book they finish. A vote for a
      first choice adds their weight to that book, a last choice takes it away. The job of proposing the three options is shared out the same way:
      members propose in proportion to their weight, and whoever is furthest behind their share goes next.
    </InfoTip>
  );
}
