import type { ReactNode } from "react";
import { DemoPhone } from "@/components/DemoPhone";
import { Planner } from "@/app/read-a-thons/[id]/Planner";
import { EventForm } from "@/app/read-a-thons/invite/EventForm";
import { EventInviteView } from "@/app/read-a-thons/e/[slug]/EventInviteView";
import { EventOrganizer } from "@/app/read-a-thons/e/[slug]/organize/EventOrganizer";
import type { Marathon } from "@/lib/marathons";
import { DEFAULT_RULES, type EventDetails, type Response } from "@/lib/marathon-event-types";

/**
 * /read-a-thons: an organizer's journey, one stage per demo phone. Every phone holds the real
 * component from that stage's page (Planner, EventForm, the invite page, EventOrganizer), so
 * the demo changes whenever the app does. Only the example answers are made up, and nothing is saved.
 */

/** The next three Saturdays that are at least a week away: the date options on the sample invite. */
function sampleDates(now: Date) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 7));
  d.setUTCDate(d.getUTCDate() + ((6 - d.getUTCDay() + 7) % 7));
  return [0, 7, 14].map((k) => new Date(d.getTime() + k * 864e5).toISOString().slice(0, 10));
}

function sample(m: Marathon, now: Date) {
  const preset = m.presets[0];
  const dates = sampleDates(now);
  const details: EventDetails = {
    marathonId: m.id,
    presetId: preset.id,
    group: "Maple Grove Youth Group",
    host: "Sarah",
    audience: "Kids ages 10 to 15, and their parents",
    dates,
    days: preset.days,
    placeName: "The church building",
    town: "Provo, Utah",
    overnight: preset.days.length > 1,
    sleeping: "",
    chaperones: ["Sarah (organizer)", "Mike", "Dana"],
    food: "Dinner and a snack table provided. Tell us about allergies when you reply.",
    cost: "Free",
    bring: "Your own copy of the book if you have one (we'll have spares) and a water bottle.",
    rules: DEFAULT_RULES,
    formsUrl: "",
    replyBy: new Date(Date.parse(dates[0]) - 5 * 864e5).toISOString().slice(0, 10),
    note: `We've never read a whole book together out loud. Let's try ${m.title}, start to finish, in one go.`,
    timeFormat: "12h",
  };
  const [a, b, c] = dates;
  const reply = (id: string, name: string, kids: string[], adults: number, ans: Response["dates"], helps: Response["helps"], note: string | null = null): Response => ({
    id,
    name,
    contact: `${name.toLowerCase()}@example.com`,
    adults,
    kids: kids.map((k) => ({ name: k, strength: 2 })),
    dates: ans,
    helps,
    foodNeeds: null,
    note,
    createdAt: now.toISOString(),
  });
  const responses: Response[] = [
    reply("r1", "Emily", ["Jack", "Lucy"], 1, { [a]: "yes", [b]: "yes", [c]: "maybe" }, ["food"]),
    reply("r2", "David", ["Sam"], 1, { [a]: "yes", [b]: "no", [c]: "yes" }, ["chaperone", "drive"]),
    reply("r3", "Rachel", ["Ava", "Noah", "Ella"], 2, { [a]: "yes", [b]: "maybe", [c]: "no" }, ["setup"], "Ava is excited to read the ghosts."),
    reply("r4", "Tom", ["Ben"], 1, { [a]: "maybe", [b]: "yes", [c]: "yes" }, []),
  ];
  return { details, responses };
}

function Stage({ n, title, body, children }: { n: number; title: string; body: string; children: ReactNode }) {
  return (
    <li className="flex flex-col items-center gap-5">
      <div className="w-full max-w-[320px]">
        <p className="flex items-center gap-2 text-lg font-semibold">
          <span className="serif flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm text-fg" aria-hidden="true">{n}</span>
          {title}
        </p>
        <p className="mt-1 text-fg-muted">{body}</p>
      </div>
      {children}
    </li>
  );
}

export function ReadathonJourney({ m, now = new Date() }: { m: Marathon; now?: Date }) {
  const { details, responses } = sample(m, now);
  const slug = "example";
  return (
    <ol className="grid justify-center gap-x-10 gap-y-14 md:grid-cols-2">
      <Stage n={1} title="Pick a book, plan the day" body="Set your times and breaks. Every chunk gets a done-by time, ready to print as a wall chart.">
        <DemoPhone label={`Example: planning a ${m.title} read-a-thon on a phone`}>
          <div className="px-4 py-6">
            <p className="eyebrow">Read-a-thons · {m.tradition}</p>
            <p className="serif mt-2 text-title">{m.title}</p>
            <div className="mt-6">
              <Planner m={m} />
            </div>
          </div>
        </DemoPhone>
      </Stage>
      <Stage n={2} title="Make the invite" body="Date options, the place, food, chaperones and house rules. Free, and no account needed.">
        <DemoPhone label="Example: filling in a read-a-thon invite on a phone">
          <div className="px-4 py-6">
            <p className="serif text-title">Invite people to a read-a-thon</p>
            <div className="mt-6">
              <EventForm sample={{ details, priv: { address: "", email: "" }, visibility: "listed" }} />
            </div>
          </div>
        </DemoPhone>
      </Stage>
      <Stage n={3} title="Share one link" body="Families open the invite, say which dates work, who's coming and how they can help.">
        <DemoPhone label="Example: the invite page families see, on a phone">
          <EventInviteView ev={{ slug, details, finalDate: null, address: null, createdAt: now.toISOString() }} m={m} />
        </DemoPhone>
      </Stage>
      <Stage n={4} title="Get the headcount, set the date" body="See every reply in one place, pick the date that works best, and the invite updates itself.">
        <DemoPhone label="Example: the organizer's replies and date picker, on a phone">
          <EventOrganizer
            slug={slug}
            orgKey=""
            bookTitle={m.title}
            isNew={false}
            demo
            initial={{
              slug,
              details,
              finalDate: null,
              address: null,
              createdAt: now.toISOString(),
              priv: { address: "", email: "" },
              responses,
              visibility: "listed",
            }}
          />
        </DemoPhone>
      </Stage>
    </ol>
  );
}
