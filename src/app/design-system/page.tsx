import { Fact, SavedFacts } from "@/components/Saved";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import tokens from "@/design/tokens.json";
import retired from "@/design/retired.json";
import glossary from "@/design/glossary.json";
import { contrast } from "@/design/contrast";
import { Mark } from "@/components/Mark";
import { Stars } from "@/components/Stars";
import { Cover } from "@/components/Cover";
import { bookById, coverFor } from "@/lib/books";
import type { CoverShape } from "@/lib/covers";
import { BookCarousel } from "@/components/BookCarousel";
import { DemoPhone } from "@/components/DemoPhone";
import { BookGrid, BookTile } from "@/components/BookTile";
import { EventRow } from "@/components/EventRow";
import { IconLists, IconGoRound, IconChapter, IconRecord, IconInvite, IconRate, CurrentDivider } from "@/components/Icons";
import { CalendarIcon, ShareIcon, PinIcon, KeyIcon, FishBullet } from "@/components/ClubIcons";
import { SITE } from "@/lib/site";
import { PageTitle } from "@/components/PageTitle";
import { StepCards } from "@/components/Steps";
import { GenreTag } from "@/components/GenreIcons";
import { GENRES } from "@/lib/genres";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CopyShare } from "@/components/CopyShare";
import { CalendarButtons } from "@/components/CalendarButtons";
import { RsvpSummary } from "@/components/RsvpSummary";
import { ReviewQuote } from "@/components/ReviewQuote";

/** One real book for each cover frame (ids from src/data/books.json). */
const COVER_SHAPES: [string, number, CoverShape][] = [
  ["Portrait (2:3)", 8, "portrait"],
  ["Square", 79, "square"],
  ["Wide (4:3)", 26, "landscape"],
];

export const metadata: Metadata = {
  title: "Design system",
  description: "The Read Upstream design system: tokens, type, colour in light and dark, and every component the site uses. Open source.",
};

type ColorName = keyof typeof tokens.color;
const COLORS = Object.entries(tokens.color).filter(([k]) => k !== "shadow") as [ColorName, { light: string; dark: string; usage: string }][];

const SECTIONS = [
  ["principles", "Principles"],
  ["standards", "Standards"],
  ["architecture", "How it's built"],
  ["color", "Colour"],
  ["contrast", "Contrast"],
  ["type", "Type"],
  ["space", "Space and layout"],
  ["shape", "Radius, shadow, motion"],
  ["components", "Components"],
  ["imagery", "Marks, icons, covers"],
  ["voice", "Voice"],
  ["words", "Words"],
  ["map", "Retired names"],
] as const;

/**
 * The site's design standards: each is a rule, what it does for the people using the site, and the one
 * shared piece that carries it. `npm run lint` fails on the one-off versions where it can see them.
 */
const STANDARDS: { rule: string; why: string; use: ReactNode; lint?: boolean }[] = [
  {
    rule: "One body width",
    why: "Every page lines up with the header and footer, so moving between pages never jumps.",
    use: <><Code>page</Code> on every page&rsquo;s outer box. Narrow things sit inside it, on the left: <Code>page-form</Code>, <Code>page-reading</Code>.</>,
    lint: true,
  },
  {
    rule: "One page title",
    why: "Every page starts the same way: the title, then the first row of controls at the same distance on every page, so Books and Book lists (and every other page) line up as you move between them.",
    use: <><Code>{"<PageTitle>"}</Code> for every page&rsquo;s title, with its breadcrumbs, lead and main action. Breadcrumbs sit <Code>space.crumbs</Code> (16px) above the title; whatever comes next sits <Code>space.title</Code> (32px) below the block and drops its own top margin. No eyebrow above a page title: say it under the title instead.</>,
    lint: true,
  },
  {
    rule: "Seven type styles",
    why: "Fewer sizes make every page calmer and easier to scan: a heading looks like a heading everywhere, and body text is one size.",
    use: <>Only the seven type tokens below: <Code>text-title</Code>, <Code>text-headline</Code>, <Code>text-heading</Code>, <Code>text-subheading</Code>, <Code>text-base</Code>, <Code>text-sm</Code>, <Code>text-xs</Code>. The homepage hero is <Code>text-title</Code> like every page title; a lead paragraph is body size. No one-off <Code>{"text-[…]"}</Code> sizes.</>,
    lint: true,
  },
  {
    rule: "No divider lines, but keep section edges",
    why: "Lines between rows and blocks add clutter without adding meaning; space does that job. A line at the edge of a section is different: it marks where the header, a band or a panel starts and ends.",
    use: <>Separate blocks with margin and padding (<Code>mt-*</Code>, <Code>pt-*</Code>), and list rows with <Code>py-*</Code> or <Code>space-y-*</Code>, never <Code>divide-y</Code> or <Code>{"<hr>"}</Code>. Keep the rule under the header, the top and bottom of a full-width band, a banner, a panel&rsquo;s header, a table&rsquo;s head row, and mark each <Code>section-edge</Code>. Cards keep their outline; a chart keeps its baseline.{/* token-exempt: names the rule, not a divider */}</>,
    lint: true,
  },
  {
    rule: "Book rows drift left, edge to edge",
    why: "A row of books reads as a current carrying books past, the same on every page. Nobody has to find the scroll.",
    use: <><Code>{"<BookCarousel>"}</Code> for every horizontal row of books. It has no switches: it always runs the full width of the device and always drifts. It stops for a hand on it and for anyone who asks for less motion.</>,
  },
  {
    rule: "Grids of books share one tile",
    why: "A catalog page, a shelf and a list of similar books all look and read the same.",
    use: <><Code>{"<BookGrid>"}</Code> + <Code>{"<BookTile>"}</Code>: two across on a phone, four on a tablet, six on a computer.</>,
  },
  {
    rule: "Covers sit on one line",
    why: "Square and wide picture-book covers line up with tall ones, so the titles under them are level.",
    use: <>Covers in a row or grid go in a <Code>{"<CoverBox>"}</Code> (BookCarousel and BookTile do it for you). Size a <Code>{"<Cover>"}</Code> by width only; its words scale with it.</>,
    lint: true,
  },
  {
    rule: "Fish bullets, never hyphens",
    why: "Lists carry the brand's salmon swimming upstream instead of a generic dot or dash.",
    use: <><Code>list-fish</Code> on a <Code>{"<ul>"}</Code>, or <Code>{"<FishBullet>"}</Code> beside custom list items. No dots, no typed hyphens.</>,
    lint: true,
  },
  {
    rule: "Ghost buttons for secondary actions",
    why: "One filled salmon button per view shows the main thing to do; everything else steps back.",
    use: <><Code>btn-primary</Code> once per view; <Code>btn-secondary</Code> (the outlined ghost button) for every other action, <Code>btn-sm</Code> in tight rows. On a dark band it outlines in the band&rsquo;s colour by itself.</>,
    lint: true,
  },
  {
    rule: "Jumps within the page are links, not buttons",
    why: "A button promises an action. Scrolling to another part of the same page is navigation, and a ghost button makes it look more important than it is (Jordan, 12 Dec).",
    use: <>An <Code>{"href=\"#…\""}</Code> takes <Code>link</Code>, never <Code>btn-secondary</Code>. Beside a <Code>btn-primary</Code>, centre the row (<Code>items-center</Code>).</>,
  },
  {
    rule: "Saved information shows read-only",
    why: "People see what they saved as plain facts, and fields appear only when they choose Edit, so nothing changes by accident.",
    use: <><a className="link" href="#saved-then-edit">Saved, then edit</a>: <Code>SavedFacts</Code> and <Code>Fact</Code>, then one Edit button that opens the fields with Save and Cancel (<Code>EditActions</Code>).</>,
  },
  {
    rule: "One row for events",
    why: "A club meeting and a read-a-thon look the same wherever they are listed, so people learn the shape once.",
    use: <><Code>{"<EventRow>"}</Code>: cover, date eyebrow, title, detail, your status, and one Manage button for whoever runs it. On a phone the card stacks: cover and title, then the RSVP summary across the card, then a full-width Edit or Manage button.</>,
  },
  {
    rule: "One look for each kind of box",
    why: "The same thing is drawn the same way everywhere, so people can tell at a glance what a box does.",
    use: <><Code>card</Code> groups content, <Code>card-link</Code> is a card you click, <Code>option-card</Code> a card you choose, <Code>inset</Code> a small box inside a card, <Code>result-list</Code> search results, <Code>tag</Code> a theme or genre, <Code>disclosure</Code> a show-more.</>,
    lint: true,
  },
  {
    rule: "Every page opens in under 3 seconds",
    why: "A page that makes people wait feels broken, especially on a phone. Three seconds from tap to a usable page is the budget for every page, on a phone over mobile data.",
    use: <>Pages everyone sees the same way are cached (<Code>export const revalidate = 60</Code>; only pages that show each person their own things render per request). A page fetches its data in at most two database rounds. Each section has a <Code>loading.tsx</Code> (<Code>{"<PageLoading>"}</Code>), so a click shows the new page&rsquo;s shape at once while the header stays put.</>,
    lint: true,
  },
  {
    rule: "Labels are plain, not capitals",
    why: "Fewer text styles make a page calmer. A label in small capitals shouts and is harder to read than the words beside it.",
    use: <>A label over a value, a group or a block is <Code>font-semibold</Code> (<Code>text-sm font-semibold</Code> in a dense panel or dashboard tile), as in <Code>{"<Fact>"}</Code>. <Code>eyebrow</Code> is kept for one job: the short kicker over a card or a section heading (a date, a club&rsquo;s name, &ldquo;Our mission&rdquo;). No other <Code>uppercase</Code>.</>,
    lint: true,
  },
  {
    rule: "A middle dot between facts",
    why: "Facts on one line read as a calm list, the same on every page: Dad Book Club · Provo · Monthly.",
    use: <>Put <Code>{" · "}</Code> (a middle dot with a space each side) between facts on one line, in text and in eyebrows. Never a hyphen, dash or bar. An en dash stays for ranges (Fri, Jan 1 &ndash; Sun, Jan 3; pages 4&ndash;9).</>,
    lint: true,
  },
  {
    rule: "The page's action sits top right",
    why: "Whoever runs a club or event always finds Edit in the same place, without scrolling past the page.",
    use: <>Pass it as <Code>{"<PageTitle action>"}</Code>: Edit club, Edit read-a-thon, Manage. It is a secondary button (never the filled one), stays at the right of the title on tablets and computers however long the lead, and drops under the title on a phone.</>,
  },
  {
    rule: "Breadcrumbs show where you are",
    why: "People deep inside a club or meeting can see the way back up, instead of a lone Back link.",
    use: <><Code>{"<PageTitle crumbs>"}</Code> with <Code>{"<Breadcrumbs>"}</Code> items, built from <Code>clubRoot</Code>, <Code>meetingCrumb</Code> and <Code>eventsRoot</Code>: My Account › Dad Book Club › No. 2 · How the West Won. Every crumb but the last is a link.</>,
  },
  {
    rule: "Genres always carry their icon",
    why: "Each genre has a picture people learn to spot, on shelves, club cards and book pages alike.",
    use: <><Code>{"<GenreTag>"}</Code> wherever a genre is named, or <Code>{"<GenreIcon>"}</Code> beside a label that already names it. The icons and names come from <Code>src/lib/genres.ts</Code>.</>,
  },
  {
    rule: "One phone menu",
    why: "On a phone, every page is one tap from anywhere, in a menu that looks like the rest of the site rather than a cramped dropdown.",
    use: <><Code>{"<MobileMenu>"}</Code> opens full screen with its own header and Close button. Links sit in card groups (Read Upstream, Books, My Account), each group&rsquo;s name over a <Code>card</Code> of rows; the page you&rsquo;re on is filled in, and the page behind stops scrolling. Dark mode (or Light mode) is the last row of the My Account card.</>,
  },
  {
    rule: "One footer",
    why: "Every page ends by saying what Read Upstream is: free and open source, no ads, who runs it and who supports it.",
    use: <><Code>{"<Footer>"}</Code> (in <Code>Chrome.tsx</Code>) on a <Code>band</Code>: &ldquo;Read Upstream is free and open source&rdquo; with links to the code, developers and the club network, then the 21st Century Parenting Foundation, the founding supporter, no ads and Privacy. Supporters come from <Code>SITE</Code>, not typed into the page.</>,
  },
  {
    rule: "Share the link, nothing else",
    why: "The link's preview already shows the page's title and picture, so a “Join me at…” line only gets in the way (Jordan, 12 Dec).",
    use: <><Code>{"<CopyShare>"}</Code> is the one Share button: the phone&rsquo;s share sheet with only the link, or, where there is no share sheet (most desktops), it copies the link and says &ldquo;Link copied&rdquo;. Never a Copy link button beside it. Every page people share needs its own Open Graph title and picture (<Code>shareMeta</Code> and an <Code>opengraph-image</Code>).</>,
  },
  {
    rule: "Same question, same form piece",
    why: "Starting a club and inviting families to a read-a-thon ask the same things the same way, so a second form feels familiar.",
    use: <>From <Code>FormChoices.tsx</Code>: <Code>{"<OptionCards>"}</Code> for one choice among a few cards, <Code>{"<AudiencePicker>"}</Code> for &ldquo;Who is it for?&rdquo;, <Code>{"<OrganizerEmail>"}</Code> for the organizer&rsquo;s email. <Code>{"<BookPicker>"}</Code> to choose a book, <Code>{"<AddressInput>"}</Code> for a street address.</>,
  },
  {
    rule: "Meeting parts are shared",
    why: "A meeting looks the same on the club page, the meeting page and My Events, and adding it to a calendar works the same everywhere.",
    use: <><Code>{"<MeetingWhen>"}</Code> for the date eyebrow (No. 2 · Sat, Dec 12, 8 PM), <Code>{"<MeetingRecord>"}</Code> for what a meeting decided, <Code>{"<RsvpSummary>"}</Code> for who&rsquo;s coming, <Code>{"<CalendarButtons>"}</Code> for Add to calendar (switched off until there is an exact day), <Code>{"<ReviewQuote>"}</Code> for a member&rsquo;s take.</>,
  },
];

function Section({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-6 pt-10">
      <h2 id={`${id}-h`} className="text-headline">{title}</h2>
      {intro && <div className="mt-3 max-w-2xl text-fg-muted">{intro}</div>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** A specimen shown in both themes side by side, using the real tokens. */
function BothThemes({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {(["light", "dark"] as const).map((t) => (
        <div key={t} data-theme={t} className={`rounded-lg border border-line bg-page p-5 text-fg ${className}`}>
          <p className="eyebrow mb-4">{t === "light" ? "Light" : "Dark"}</p>
          {children}
        </div>
      ))}
    </div>
  );
}

function Code({ children }: { children: ReactNode }) {
  return <code className="rounded-sm bg-line/60 px-1 py-0.5 font-mono">{children}</code>;
}

function Ratio({ v, min }: { v: number; min: number }) {
  const ok = v >= min;
  return (
    <span className="whitespace-nowrap">
      <span className="font-semibold tabular-nums">{v.toFixed(2)}:1</span>{" "}
      <span className={ok ? "text-fg-muted" : "font-semibold text-accent-text"}>{ok ? (v >= 7 && min >= 4.5 ? "AAA" : "AA") : "fails"}</span>
    </span>
  );
}

export default function DesignSystem() {
  return (
    <div className="page py-10">
      <PageTitle
        title="Design system"
        lead={<>
          Every colour, size and component on readupstream.org comes from this system. It is open source like the rest of the site, so
          anyone starting a club, or building on our code, can use it.
        </>}
      >
        <p className="mt-3 max-w-2xl text-fg-muted">
          Use the moon or sun button in the header to see the whole site, including this page, in dark mode.
        </p>
      </PageTitle>

      <nav aria-label="On this page">
        <ul className="flex flex-wrap gap-2">
          {SECTIONS.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="chip min-h-10 text-sm font-normal">{label}</a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-12 space-y-14">
        <Section id="principles" title="Principles" intro="The brand personality, turned into rules a page can follow.">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Steady", "One accent, one primary button per view, generous space. Nothing blinks or competes."],
              ["Literate", "Newsreader for headlines and book titles; book covers are the main imagery. Text is set to be read, not scanned past."],
              ["Resolute", "Headlines are solid ink and high contrast. Every text pairing meets WCAG AA in both themes."],
              ["Warm", "Paper, not white. Salmon, not red. Dark mode is ink-blue night, not black."],
              ["Unpretentious", "Plain words, plain controls, no stock photos of people, no tricks. Free means free."],
              ["Consistent", "Tokens, not one-off values. If a page needs something new, it's added here first."],
            ].map(([h, b]) => (
              <li key={h} className="card p-5">
                <h3 className="text-subheading">{h}</h3>
                <p className="mt-2 text-sm text-fg-muted">{b}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="standards"
          title="Standards"
          intro="Each pattern is defined once and used everywhere. When a page needs something these don't cover, it is added here first, then used."
        >
          <ul className="grid gap-4 md:grid-cols-2">
            {STANDARDS.map((x) => (
              <li key={x.rule} className="card p-5">
                <h3 className="text-subheading">{x.rule}</h3>
                <p className="mt-2">{x.why}</p>
                <p className="mt-2 text-sm text-fg-muted">{x.use}</p>
                {x.lint && <p className="mt-3"><span className="badge">Checked by npm run lint</span></p>}
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="architecture"
          title="How it's built"
          intro="Three layers. Change a value once and it changes everywhere, in both themes."
        >
          <ol className="grid gap-4 md:grid-cols-3">
            <li className="card p-5">
              <p className="eyebrow">1 · Brand</p>
              <p className="mt-2">Four fixed colours and two typefaces. They never change with the theme.</p>
              <p className="help">
                <Code>tokens.json → brand</Code>
              </p>
            </li>
            <li className="card p-5">
              <p className="eyebrow">2 · Semantic tokens</p>
              <p className="mt-2">Roles like <Code>page</Code>, <Code>fg</Code>, <Code>accent</Code>, each with a light and a dark value, plus type, radius, shadow, space and motion.</p>
              <p className="help">
                <Code>bg-page</Code> <Code>text-fg</Code> <Code>text-title</Code> <Code>rounded-md</Code>
              </p>
            </li>
            <li className="card p-5">
              <p className="eyebrow">3 · Components</p>
              <p className="mt-2">Shared classes built only from tokens: buttons, fields, chips, cards, bands, badges.</p>
              <p className="help">
                <Code>btn-primary</Code> <Code>field</Code> <Code>chip</Code> <Code>card</Code>
              </p>
            </li>
          </ol>
          <div className="mt-6 max-w-reading space-y-2 text-sm text-fg-muted">
            <p>
              The source of truth is <a className="link" href={`${SITE.repo}/blob/main/src/design/tokens.json`}>src/design/tokens.json</a>.{" "}
              <Code>npm run tokens</Code> writes it into CSS variables and Tailwind theme values (<Code>src/app/tokens.css</Code>); this page reads the same file.
              Shared components live in <Code>src/app/globals.css</Code>.
            </p>
            <p>
              Tailwind&rsquo;s default colours and type sizes are switched off, and <Code>npm run lint</Code> fails on any raw colour or retired class
              name, so nothing off-system can ship.
            </p>
          </div>
        </Section>

        <Section id="color" title="Colour" intro="Brand colours are fixed. Pages use semantic roles, which switch between light and dark.">
          <h3 className="text-heading">Brand</h3>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(tokens.brand).map(([k, c]) => (
              <li key={k} className="card overflow-hidden">
                <div className="h-20" style={{ background: c.value }} />
                <div className="p-4">
                  <p className="font-semibold">{c.name}</p>
                  <p className="font-mono text-sm text-fg-muted">{c.value}</p>
                  <p className="mt-2 text-sm">{c.usage}</p>
                </div>
              </li>
            ))}
          </ul>

          <h3 className="mt-10 text-heading">Semantic roles</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead>
                <tr /* section-edge */ className="border-b border-fg">
                  <th className="py-2 pr-4 font-semibold">Token</th>
                  <th className="py-2 pr-4 font-semibold">Light</th>
                  <th className="py-2 pr-4 font-semibold">Dark</th>
                  <th className="py-2 font-semibold">Use for</th>
                </tr>
              </thead>
              <tbody>
                {COLORS.map(([k, c]) => (
                  <tr key={k} className="align-top">
                    <td className="py-3 pr-4">
                      <Code>{k}</Code>
                    </td>
                    {(["light", "dark"] as const).map((m) => (
                      <td key={m} className="py-3 pr-4">
                        <span className="flex items-center gap-2">
                          <span className="size-6 shrink-0 rounded-sm border border-line-strong/50" style={{ background: c[m] }} />
                          <span className="font-mono">{c[m]}</span>
                        </span>
                      </td>
                    ))}
                    <td className="py-3 text-fg-muted">{c.usage}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="help">
            In code: <Code>bg-page</Code>, <Code>text-fg-muted</Code>, <Code>border-line</Code>, or <Code>var(--accent)</Code> inside SVG.
          </p>
        </Section>

        <Section
          id="contrast"
          title="Contrast"
          intro="Checked against WCAG 2.2 from the token values every time this page builds. Body text needs 4.5:1; large text and control borders need 3:1."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead>
                <tr /* section-edge */ className="border-b border-fg">
                  <th className="py-2 pr-4 font-semibold">Text or mark</th>
                  <th className="py-2 pr-4 font-semibold">On</th>
                  <th className="py-2 pr-4 font-semibold">Needs</th>
                  <th className="py-2 pr-4 font-semibold">Light</th>
                  <th className="py-2 font-semibold">Dark</th>
                </tr>
              </thead>
              <tbody>
                {(tokens.contrastPairs as [ColorName, ColorName, number][]).map(([a, b, min]) => (
                  <tr key={a + b}>
                    <td className="py-2 pr-4"><Code>{a}</Code></td>
                    <td className="py-2 pr-4"><Code>{b}</Code></td>
                    <td className="py-2 pr-4">{min}:1</td>
                    <td className="py-2 pr-4"><Ratio v={contrast(tokens.color[a].light, tokens.color[b].light)} min={min} /></td>
                    <td className="py-2"><Ratio v={contrast(tokens.color[a].dark, tokens.color[b].dark)} min={min} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="help">
            Salmon is never used for small text on paper. When salmon-family text is needed it uses <Code>accent-text</Code>. Buttons put ink on salmon.
          </p>
        </Section>

        <Section id="type" title="Type" intro="Seven type styles, no more. Newsreader (weight 500) for headlines, book titles and numerals. Inter for everything else. Headline sizes are fluid: one token covers phone to desktop.">
          <div className="grid gap-4 sm:grid-cols-2">
            {Object.entries(tokens.font).map(([k, f]) => (
              <div key={k} className="card p-5">
                <p className={`${k === "serif" ? "serif" : "font-sans"} text-headline`}>{f.name}</p>
                <p className="mt-2 text-sm text-fg-muted">{f.usage}</p>
                <p className="help"><Code>{k === "serif" ? ".serif / h1–h3" : "font-sans (default)"}</Code></p>
              </div>
            ))}
          </div>
          <ul className="mt-8">
            {Object.entries(tokens.text).map(([k, t]) => (
              <li key={k} className="grid gap-2 py-5 md:grid-cols-[12rem_1fr] md:items-baseline">
                <div className="text-sm">
                  <Code>text-{k}</Code>
                  <p className="mt-1 text-fg-muted">{t.usage}</p>
                </div>
                <p className={`text-${k} ${t.family === "serif" ? "serif" : ""}`}>
                  {t.family === "serif" ? "Put the phone down and pick up a book" : "Everything a book club needs, free forever: good books, a simple format, and a record of what you read together."}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="card p-5">
              <p className="eyebrow">Eyebrow</p>
              <p className="help"><Code>eyebrow</Code>: the short kicker over a card or a section&rsquo;s heading (a date, a club&rsquo;s name). Never above a page title (<Code>{"<PageTitle>"}</Code>), and never as a label for a value or group: those are plain <Code>font-semibold</Code>.</p>
            </div>
            <div className="card p-5">
              <p className="font-semibold">Label</p>
              <p className="mt-1">Dad Book Club</p>
              <p className="help"><Code>font-semibold</Code>: a label over a value or a group, as in <Code>{"<Fact>"}</Code>. No capitals.</p>
            </div>
            <div className="card p-5">
              <p>Dad Book Club · Provo · Monthly</p>
              <p className="help">The middle dot, <Code>{" · "}</Code>, between facts on one line. Never a hyphen, dash or bar.</p>
            </div>
            <div className="card p-5">
              <p>
                Inline <a href="#type" className="link">text link</a> inside body copy.
              </p>
              <p className="help"><Code>link</Code>: always underlined, so it never relies on colour alone.</p>
            </div>
            <div className="card p-5">
              <p className="font-semibold">A point with a link under it</p>
              <a href="#type" className="link-quiet">See more</a>
              <p className="help"><Code>link-quiet</Code>: small, regular weight and muted, for a link under a point or heading so it doesn&rsquo;t compete with it.</p>
            </div>
          </div>
        </Section>

        <Section id="space" title="Space and layout" intro="A 4px step. Use the scale, never one-off pixel values.">
          <ul className="space-y-2">
            {[1, 2, 3, 4, 6, 8, 10, 12, 16].map((n) => (
              <li key={n} className="flex items-center gap-4 text-sm">
                <span className="w-24 font-mono text-fg-muted">{n} · {n * 4}px</span>
                <span className="h-3 rounded-sm bg-accent" style={{ width: `calc(var(--spacing) * ${n})` }} />
              </li>
            ))}
          </ul>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {Object.entries({ ...tokens.layout, ...Object.fromEntries(Object.entries(tokens.space).filter(([k]) => k !== "base")) }).map(([k, v]) => (
              <div key={k} className="card p-5">
                <p className="font-semibold capitalize">{k.replace("-", " ")}</p>
                <p className="font-mono text-sm text-fg-muted">{v.value}</p>
                <p className="mt-2 text-sm">{v.usage}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section id="shape" title="Radius, shadow, motion">
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {Object.entries(tokens.radius).map(([k, r]) => (
              <div key={k} className="text-sm">
                <div className="h-20 border-[1.5px] border-fg bg-surface" style={{ borderRadius: r.value }} />
                <p className="mt-2"><Code>rounded-{k}</Code></p>
                <p className="mt-1 text-fg-muted">{r.usage}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {Object.entries(tokens.shadow).map(([k, s]) => (
              <div key={k} className="text-sm">
                <div className={`h-20 rounded-lg bg-surface shadow-${k}`} />
                <p className="mt-3"><Code>shadow-{k}</Code></p>
                <p className="mt-1 text-fg-muted">{s.usage}</p>
              </div>
            ))}
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-3">
            {Object.entries(tokens.motion).map(([k, m]) => (
              <li key={k} className="card p-5 text-sm">
                <p className="font-semibold capitalize">{k}</p>
                <p className="font-mono text-fg-muted">{m.value}</p>
                <p className="mt-2">{m.usage}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="components" title="Components" intro="Shown in both themes. These classes are the only way the site draws these things.">
          <div className="space-y-10">
            <div>
              <h3 className="text-heading">Buttons</h3>
              <p className="help">
                <Code>btn-primary</Code> once per view for the main action, <Code>btn-secondary</Code> for the alternative, <Code>btn-quiet</Code> for
                low-stakes actions. Add <Code>btn-sm</Code> in tight spots. Minimum height 48px.
              </p>
              <div className="mt-4">
                <BothThemes>
                  <div className="flex flex-wrap gap-3">
                    <button type="button" className="btn-primary">Start a book club</button>
                    <button type="button" className="btn-secondary">See the lists</button>
                    <button type="button" className="btn-quiet">Not now</button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button type="button" className="btn-primary btn-sm">Save</button>
                    <button type="button" className="btn-secondary btn-sm">Share</button>
                    <button type="button" className="btn-primary" disabled>Disabled</button>
                  </div>
                </BothThemes>
              </div>
            </div>

            <div>
              <h3 className="text-heading">Fields</h3>
              <p className="help">
                <Code>label</Code> + <Code>field</Code> for inputs, selects and textareas (selects get the chevron automatically). <Code>help</Code> under a
                field. <Code>check</Code> on checkboxes and radios. Text is 16px so phones don&rsquo;t zoom.
              </p>
              <div className="mt-4">
                <BothThemes>
                  <div className="space-y-4">
                    <div>
                      <label className="label">
                        Club name
                        <input className="field mt-1 font-normal" placeholder="e.g. Dad Book Club" />
                      </label>
                      <p className="help">You can change it later.</p>
                    </div>
                    <div>
                      <label className="label">
                        How often
                        <select className="field mt-1 font-normal" defaultValue="monthly">
                          <option value="monthly">Monthly</option>
                          <option value="two">Every two weeks</option>
                        </select>
                      </label>
                    </div>
                    <div>
                      <label className="label">
                        Notes
                        <textarea className="field mt-1 font-normal" rows={2} placeholder="e.g. Bring a question for the group." />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-5">
                      <label className="flex items-center gap-2"><input type="checkbox" className="check" defaultChecked /> I&rsquo;m a parent</label>
                      <label className="flex items-center gap-2"><input type="radio" name="ds-example" className="check" defaultChecked /> Either</label>
                    </div>
                  </div>
                </BothThemes>
              </div>
            </div>

            <div id="placeholders" className="scroll-mt-6">
              <h3 className="text-heading">Placeholders</h3>
              <p className="help">
                A field never starts filled in with a made-up answer: no sample names, no house rules, no &ldquo;Free&rdquo;, and no
                default city. It starts empty. If an example helps, it goes in the placeholder and starts with{" "}
                <strong>e.g.</strong>, and <Code>field</Code> shows it lighter and in italics, so it can&rsquo;t be mistaken for
                something already typed. A placeholder may instead say what to type (&ldquo;Title or author&rdquo;, &ldquo;Start
                typing the street address&rdquo;), or, where a blank field falls back to the club&rsquo;s usual value, show it as{" "}
                <strong>Usual: &hellip;</strong>. Lint fails on any other placeholder text. Saved answers are the only values a field
                opens with (see Saved, then edit).
              </p>
              <div className="mt-4">
                <BothThemes>
                  <div className="space-y-4">
                    <div>
                      <label className="label">
                        House rules (optional)
                        <textarea className="field mt-1 font-normal" rows={2} placeholder="e.g. Phones go in a bin at the door. One voice at a time." />
                      </label>
                    </div>
                    <div>
                      <label className="label">
                        Cost (optional)
                        <input className="field mt-1 font-normal" defaultValue="$5 a family" />
                      </label>
                      <p className="help">What someone typed reads as solid text; the example above reads as an example.</p>
                    </div>
                  </div>
                </BothThemes>
              </div>
            </div>

            <div id="saved-then-edit" className="scroll-mt-6">
              <h3 className="text-heading">Saved, then edit</h3>
              <p className="help">
                Once something is saved it reads as information, never as a form. Show it with <Code>SavedFacts</Code> and{" "}
                <Code>Fact</Code> (from <Code>@/components/Saved</Code>) and one <strong>Edit</strong> button. Open fields appear only in the
                Edit view, with Save and Cancel (<Code>EditActions</Code>), and close again when saved. A blank form is fine for
                something not saved yet. On/off switches that save the moment they change are settings, not forms, and stay as they are.
              </p>
              <div className="mt-4">
                <BothThemes>
                  <SavedFacts preview>
                    <Fact label="Club name">Dad Book Club</Fact>
                    <Fact label="City">Springfield, Illinois</Fact>
                    <Fact label="When">Saturdays at 8 PM, about once a month</Fact>
                    <Fact label="Meeting since">November 2026</Fact>
                  </SavedFacts>
                </BothThemes>
              </div>
            </div>

            <div>
              <h3 className="text-heading">Lists</h3>
              <p className="help">
                Bulleted lists use <Code>list-fish</Code>: the salmon fish heading upstream, as on the homepage. Never a hyphen,
                dash or disc bullet (lint fails on them). Steps in order stay numbered.
              </p>
              <div className="mt-4">
                <BothThemes>
                  <ul className="list-fish space-y-2">
                    <li>On Audible, 8 to 18 hours long</li>
                    <li>Fiction welcome</li>
                    <li>Ties back to fatherhood or manhood</li>
                  </ul>
                </BothThemes>
              </div>
            </div>

            <div>
              <h3 className="text-heading">Numbered steps and sections</h3>
              <p className="help">
                One way to number things in order (Jordan, 12 Dec). <Code>StepNumber</Code> is the plain serif digit in rust, on a row of its own:
                no circle, no badge. Numbered page sections put it above their title. <Code>StepCards</Code> (<Code>src/components/Steps.tsx</Code>)
                puts it top left of each card, the icon below it and the title and text to the right of the icon, two cards per row,
                one per row on phones.
              </p>
              <div className="mt-4">
                <BothThemes>
                  <StepCards
                    items={[
                      { Icon: IconInvite, title: "Invite a few people", body: "Three is enough to start." },
                      { Icon: IconRate, title: "Rate it and say your piece", body: "Each person in turn rates the book from 1 to 5." },
                    ]}
                  />
                </BothThemes>
              </div>
            </div>

            <div>
              <h3 className="text-heading">Chips and segmented controls</h3>
              <p className="help">
                <Code>chip</Code> for picking among a few options (selected via <Code>aria-pressed</Code>, <Code>aria-expanded</Code> or a checked input inside).
                <Code>segmented</Code> + <Code>segment</Code> for a switch between views.
              </p>
              <div className="mt-4">
                <BothThemes>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="chip" aria-pressed="true">One day</button>
                    <button type="button" className="chip" aria-pressed="false">Weekend</button>
                    <button type="button" className="chip" aria-pressed="false">Custom</button>
                  </div>
                  <div className="segmented mt-4" role="group" aria-label="Who the books are for (example)">
                    <button type="button" className="segment" aria-pressed="true">All books</button>
                    <button type="button" className="segment" aria-pressed="false">Adults</button>
                    <button type="button" className="segment" aria-pressed="false">Kids</button>
                  </div>
                </BothThemes>
              </div>
            </div>

            <div>
              <h3 className="text-heading">Surfaces</h3>
              <p className="help">
                <Code>card</Code> for grouped content, <Code>panel</Code> for menus that float, <Code>band</Code> for full-width dark sections (footer,
                closing call to action). Bands stay ink in both themes. Use <Code>badge</Code> for a short tag.
              </p>
              <div className="mt-4">
                <BothThemes>
                  <div className="card p-4">
                    <p className="eyebrow">Next meeting</p>
                    <p className="serif mt-1 text-subheading">The Count of Monte Cristo</p>
                    <p className="mt-1 text-sm text-fg-muted">Alexandre Dumas · Thursday, 7 January</p>
                    <p className="mt-2"><span className="badge">Harder text</span></p>
                  </div>
                  <div className="panel mt-3 p-4 text-sm">A panel floats above the page, like an open menu.</div>
                  <div className="band mt-3 rounded-lg p-4">
                    <p className="serif text-subheading">Start a book club</p>
                    <p className="mt-1 text-sm opacity-80">Bands carry closing calls to action.</p>
                    <button type="button" className="btn-primary btn-sm mt-3">Start one</button>
                  </div>
                </BothThemes>
              </div>
            </div>

            <div>
              <h3 className="text-heading">Ratings</h3>
              <p className="help">
                <Code>{"<Stars>"}</Code> draws a rating out of 5, in halves, with a <Code>label</Code> for screen readers. The words always say
                &ldquo;rating&rdquo; (&ldquo;rated 4 out of 5&rdquo;), never &ldquo;stars&rdquo;.
              </p>
              <div className="mt-4">
                <BothThemes>
                  <Stars value={4} size={22} />
                </BothThemes>
              </div>
            </div>

            <div>
              <h3 className="text-heading">Book row</h3>
              <p className="help">
                <Code>{"<BookCarousel>"}</Code> for every horizontal row of books, on every page. It always runs edge to edge of the device
                (the window, or the screen inside a <Code>{"<DemoPhone>"}</Code>) and always drifts slowly left; there are no switches to turn
                either off. It opens on the middle book (or <Code>center</Code>), loops when scrolled, stops for a hand on it, and has arrow
                buttons on wider screens. When every book fits on screen it sits still. Each book can carry a link, a rating and a short note; give{" "}
                <Code>noteTitle</Code> the full detail behind the note (&ldquo;3 clubs&rdquo; lists every club on hover).
              </p>
              <div className="mt-4">
                <BookCarousel
                  label="Example book row"
                  books={[
                    { t: "With the Old Breed", a: "E. B. Sledge", src: null, rating: 5, note: "Man Book Club" },
                    { t: "The Anxious Generation", a: "Jonathan Haidt", src: null, rating: 4, note: "2 clubs", noteTitle: "Man Book Club, 21st Century Parenting Book Club" },
                    { t: "The Screwtape Letters", a: "C. S. Lewis", src: null, rating: 5, note: "Man Book Club" },
                    { t: "Endurance", a: "Alfred Lansing", src: null, rating: 5, note: "Man Book Club" },
                    { t: "The New Dark Ages", a: "James Marriott", src: null, rating: 4.5, note: "Dad Book Club" },
                  ]}
                />
              </div>
            </div>

            <div>
              <h3 className="text-heading">Book grid</h3>
              <p className="help">
                <Code>{"<BookGrid>"}</Code> of <Code>{"<BookTile>"}</Code> when there are more books than fit in a row. Covers sit at the bottom of a
                2:3 <Code>{"<CoverBox>"}</Code>, so a square or wide cover lines up with the tall ones and the titles are level.
              </p>
              <div className="mt-4">
                <BookGrid label="Example book grid">
                  {COVER_SHAPES.concat([["Portrait (2:3)", 12, "portrait"], ["Portrait (2:3)", 30, "portrait"], ["Portrait (2:3)", 44, "portrait"]]).map(([, id, shape]) => {
                    const b = bookById(id);
                    return b ? (
                      <BookTile key={id} href="#components" cover={<Cover src={coverFor(b)} title={b.t} author={b.a} shape={shape} className="w-full" />} title={b.t} lines={[b.a]} />
                    ) : null;
                  })}
                </BookGrid>
              </div>
            </div>

            <div>
              <h3 className="text-heading">Event row</h3>
              <p className="help">
                <Code>{"<EventRow>"}</Code> for every listed club meeting or read-a-thon. The whole row opens the event; whoever runs it gets one{" "}
                <Code>Manage</Code> button. Leave out <Code>href</Code> for a private event with no page.
              </p>
              <div className="mt-4 max-w-2xl space-y-3">
                <EventRow
                  href="#components"
                  art={<Cover title="The New Dark Ages" author="James Marriott" className="w-14" />}
                  eyebrow="Thursday, 7 January, 7:00 PM"
                  title="The New Dark Ages"
                  sub="Provo Dads Book Club · Provo"
                  status="You're going"
                  manage={{ href: "#components" }}
                />
                <EventRow
                  art={<Cover title="A Christmas Carol" author="Charles Dickens" className="w-14" />}
                  eyebrow="Read-a-thon · 19 December"
                  title="A Christmas Carol"
                  sub="Private group · Sundance"
                />
              </div>
            </div>

            <div id="page-top" className="scroll-mt-6">
              <h3 className="text-heading">Page title, breadcrumbs and the page&rsquo;s action</h3>
              <p className="help">
                The top of this page is a live <Code>{"<PageTitle>"}</Code>. Breadcrumbs sit 16px above the title; the page&rsquo;s one action (Edit
                club, Manage) sits top right as a secondary button and drops under the title on a phone; the first row of controls sits 32px below.
              </p>
              <div className="mt-4">
                <BothThemes>
                  <Breadcrumbs items={[{ label: "My Account", href: "#page-top" }, { label: "Dad Book Club", href: "#page-top" }, { label: "No. 2 · How the West Won" }]} />
                  <div className="mt-crumbs flex flex-wrap items-start justify-between gap-4">
                    <p className="serif text-title">How the West Won</p>
                    <span className="btn-secondary btn-sm">Edit club</span>
                  </div>
                </BothThemes>
              </div>
            </div>

            <div>
              <h3 className="text-heading">Meeting parts</h3>
              <p className="help">
                <Code>{"<RsvpSummary>"}</Code> shows organizers who&rsquo;s coming as one bar with a key (two to a row where it&rsquo;s narrow).{" "}
                <Code>{"<CalendarButtons>"}</Code> stays switched off until the meeting has an exact day. <Code>{"<ReviewQuote>"}</Code> is a
                member&rsquo;s take as visitors see it, with the rating and a first name.
              </p>
              <div className="mt-4">
                <BothThemes>
                  <RsvpSummary rsvp={{ yes: 5, maybe: 2, no: 1, none: 3, noneNames: ["Sam", "Luis", "Ben"] }} />
                  <CalendarButtons slug="example" number={2} signedIn={false} dated={false} className="mt-5" />
                  <div className="mt-5">
                    <ReviewQuote r={{ text: "The best argument for reading aloud I have heard.", by: "Sam", club: "Dad Book Club", stars: 5 }} />
                  </div>
                </BothThemes>
              </div>
            </div>

            <div>
              <h3 className="text-heading">Share and copy</h3>
              <p className="help">
                <Code>{"<CopyShare>"}</Code> is the one Share button. It opens the phone&rsquo;s share sheet with only the link, or copies the link
                and says &ldquo;Link copied&rdquo; where there is no share sheet. Pass <Code>secondary</Code> where the page&rsquo;s main action is something else.
              </p>
              <div className="mt-4">
                <BothThemes>
                  <CopyShare url={`${SITE.url}/design-system`} secondary />
                </BothThemes>
              </div>
            </div>

            <div>
              <h3 className="text-heading">Header, phone menu, footer, feedback</h3>
              <p className="help">The parts around every page, each drawn once:</p>
              <ul className="mt-3 max-w-2xl list-fish space-y-1 text-sm text-fg-muted">
                <li>
                  <Code>{"<HeaderNav>"}</Code>: every header item has a dropdown; the section you&rsquo;re in is underlined (pages say which with{" "}
                  <Code>{"<SubNav>"}</Code>, which draws nothing). The header&rsquo;s bottom rule is a section edge.
                </li>
                <li>
                  <Code>{"<MobileMenu>"}</Code> on phones: full screen, its own header and Close button, links in card groups, the page you&rsquo;re on
                  filled in, the page behind locked.
                </li>
                <li>
                  <Code>{"<Footer>"}</Code> on a band: &ldquo;Read Upstream is free and open source&rdquo;, the foundation and founding supporter, no
                  ads, Privacy.
                </li>
                <li>
                  <Code>{"<Feedback>"}</Code> on every page: a tab on the left edge on wide screens, a small round button bottom left on phones. On
                  a book page it becomes &ldquo;Suggest a change&rdquo; for that book.
                </li>
                <li>
                  <Code>{"<PageLoading>"}</Code> in each section&rsquo;s <Code>loading.tsx</Code>: a thin salmon bar along the top and the page&rsquo;s
                  shape in grey, shown the moment a link is tapped.
                </li>
                <li>
                  <Code>{"<ScrollToTop>"}</Code>, and <Code>{"<ThemeToggle row>"}</Code>: Dark mode or Light mode as a row of the account menu,
                  between Settings and Sign out, exactly as tall as they are (the last row of My Account on a phone; also on Settings).
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-heading">Boxes</h3>
              <p className="help">
                <Code>card-link</Code> a card you click, <Code>option-card</Code> a card you choose (it wraps a radio), <Code>inset</Code> a small box inside
                a card, <Code>result-list</Code> search results under a field, <Code>tag</Code> a theme or genre that links to more,{" "}
                <Code>disclosure</Code> a show-more. A ghost button on a band outlines in the band&rsquo;s colour by itself.
              </p>
              <div className="mt-4">
                <BothThemes>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <a href="#components" className="card-link p-4">
                      <span className="font-semibold">Card link</span>
                      <span className="mt-1 block text-sm text-fg-muted">Hover: the border darkens.</span>
                    </a>
                    <label className="option-card flex flex-col gap-1 p-4">
                      <input type="radio" name="ds-option" className="sr-only" defaultChecked />
                      <span className="font-semibold">Option card</span>
                      <span className="text-sm text-fg-muted">Chosen: ring and border.</span>
                    </label>
                  </div>
                  <div className="inset mt-3 text-sm">An inset: one date option, one reply, a message to copy.</div>
                  <ul className="result-list mt-3 text-sm">
                    <li className="px-3 py-2">Result one</li>
                    <li className="px-3 py-2">Result two</li>
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href="#components" className="tag">Courage</a>
                    <a href="#components" className="tag">History</a>
                  </div>
                  <details className="disclosure mt-3">
                    <summary>Show more</summary>
                    <p className="text-sm">The rest of it, inside the same card.</p>
                  </details>
                  <div className="band mt-3 rounded-lg p-4">
                    <button type="button" className="btn-secondary btn-sm">Ghost on a band</button>
                  </div>
                </BothThemes>
              </div>
            </div>

            <div>
              <h3 className="text-heading">Demo phone</h3>
              <p className="help">
                <Code>{"<DemoPhone label=…>"}</Code> for every phone mockup, so they are all one size. Put the real page component inside, never a
                drawn copy, so the demo keeps up with the app: the homepage puts <Code>ClubPageView</Code> (the club page) and{" "}
                <Code>RecordClient demo</Code> (the meeting record) in it. The contents are laid out at a 375px phone width and scaled to fit, so they
                show their phone layout; use container queries (<Code>@container</Code>, <Code>@xl:</Code>), not <Code>sm:</Code>, for anything that
                should change inside it. The contents are <Code>inert</Code>: nothing can be clicked or typed in, but the screen still scrolls.
              </p>
              <div className="mt-4">
                <DemoPhone label="Example demo phone">
                  <div className="px-4 py-10">
                    <p className="eyebrow">Book club · Dads</p>
                    <p className="mt-2 text-title">A page in a phone</p>
                    <p className="mt-3">Try to press the button or type in the field. Nothing happens, but you can scroll.</p>
                    <button type="button" className="btn-primary mt-6 w-full">Nothing happens</button>
                    <label className="label mt-6 block">
                      Your first name
                      <input className="field mt-1 font-normal" placeholder="e.g. Sarah" />
                    </label>
                    {Array.from({ length: 6 }, (_, i) => (
                      <div key={i} className="card mt-4 p-4">Card {i + 1}</div>
                    ))}
                  </div>
                </DemoPhone>
              </div>
            </div>
          </div>
        </Section>

        <Section
          id="imagery"
          title="Marks, icons, covers"
          intro="The mark is always ink, paper and salmon. Line icons draw in the theme's text colour with one salmon accent, like a woodcut."
        >
          <BothThemes>
            <div className="flex flex-wrap items-end gap-6">
              <Mark size={64} />
              <IconLists className="size-12" />
              <IconGoRound className="size-12" />
              <IconChapter className="size-12" />
              <IconRecord className="size-12" />
              <IconInvite className="size-12" />
              <IconRate className="size-12" />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-fg">
              <CalendarIcon />
              <ShareIcon />
              <PinIcon />
              <KeyIcon />
              <FishBullet />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {GENRES.map((g) => <GenreTag key={g.code} code={g.code} />)}
            </div>
            <CurrentDivider className="mt-4" />
            <div className="mt-4 flex flex-wrap items-start gap-4">
              {COVER_SHAPES.map(([label, id, shape]) => {
                const b = bookById(id);
                return b ? (
                  <figure key={label} className="w-24">
                    <Cover src={coverFor(b)} title={b.t} author={b.a} shape={shape} className="w-24" />
                    <figcaption className="mt-1 text-xs text-fg-muted">{label}</figcaption>
                  </figure>
                ) : null;
              })}
              <figure className="w-24">
                <Cover title="Gilead" author="Marilynne Robinson" className="w-24" />
                <figcaption className="mt-1 text-xs text-fg-muted">No cover found</figcaption>
              </figure>
            </div>
          </BothThemes>
          <ul className="mt-6 max-w-2xl list-fish space-y-1 text-sm text-fg-muted">
            <li>
              Every genre has its own icon. Wherever a genre is named, show it as <Code>&lt;GenreTag&gt;</Code> (icon and name, from{" "}
              <Code>src/components/GenreIcons.tsx</Code>), or <Code>&lt;GenreIcon&gt;</Code> beside a label that already names it.
            </li>
            <li>Book covers are the main imagery. No stock photos of people.</li>
            <li>
              <Code>&lt;Cover&gt;</Code> has three frames: <strong>portrait</strong> (2:3, most books), <strong>square</strong> (many picture
              books) and <strong>wide</strong> (4:3, The Very Hungry Caterpillar). Pass <Code>shape</Code> when known
              (<Code>coverShape(id)</Code>, measured by the <Code>book-covers</Code> run); otherwise the frame is read from the picture as it loads.
            </li>
            <li>Covers come from one place, <Code>coverFor(book)</Code>: the newest edition&rsquo;s cover from Open Library or Google Books, then Internet Archive, Wikidata, Library of Congress and a theme picture.</li>
            <li>When a cover is missing, the typographic cover (title on an ink band) stands in.</li>
            <li>QR codes and the mark keep fixed brand colours in both themes, from <Code>BRAND</Code> in <Code>src/design/brand.ts</Code>.</li>
          </ul>
        </Section>

        <Section id="voice" title="Voice" intro="How the words should sound, so copy is as consistent as the pixels.">
          <ul className="grid gap-4 sm:grid-cols-2">
            {[
              ["Say less, mean it", "Short sentences, concrete nouns. One idea per paragraph."],
              ["One word for one thing", "The same thing always has the same name. The words are listed below, under Words."],
              ["Don't assume", "Clubs meet whenever suits them, so never say “tonight” or “evening”."],
              ["No selling", "Free forever, no ads, no affiliate links. Plain Amazon links with no tags."],
            ].map(([h, b]) => (
              <li key={h} className="card p-5">
                <h3 className="text-subheading">{h}</h3>
                <p className="mt-2 text-sm text-fg-muted">{b}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="words"
          title="Words"
          intro={<>One word for one thing, everywhere: pages, emails and the announcement bar. The list lives in <Code>src/design/glossary.json</Code>; a word marked checked fails <Code>npm run lint</Code> wherever people would read it.</>}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead>
                <tr /* section-edge */ className="border-b border-fg">
                  <th className="py-2 pr-4 font-semibold">Say</th>
                  <th className="py-2 pr-4 font-semibold">Never</th>
                  <th className="py-2 pr-4 font-semibold">Meaning</th>
                  <th className="py-2 font-semibold">Checked</th>
                </tr>
              </thead>
              <tbody>
                {glossary.terms.map((t) => (
                  <tr key={t.use} className="align-top">
                    <td className="py-3 pr-4 font-semibold whitespace-pre">{t.use === " · " ? "·  (middle dot)" : t.use}</td>
                    <td className="py-3 pr-4 text-fg-muted">{t.not.map((w) => w.trim() || w).join(", ")}</td>
                    <td className="py-3 pr-4">{t.means} <span className="text-fg-muted">({t.ruling})</span></td>
                    <td className="py-3">{"lint" in t || "checkedBy" in t ? <span className="badge">Lint</span> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="map" title="Retired names" intro="Older code used brand names directly. They no longer exist; use the role instead.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead>
                <tr /* section-edge */ className="border-b border-fg">
                  <th className="py-2 pr-4 font-semibold">Was</th>
                  <th className="py-2 font-semibold">Now</th>
                </tr>
              </thead>
              <tbody>
                {retired.retired.map(([a, b]) => (
                  <tr key={a}>
                    <td className="py-2 pr-4"><Code>{a}</Code></td>
                    <td className="py-2"><Code>{b}</Code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="help">
            <Code>node scripts/tokens-codemod.mjs</Code> rewrites old names automatically.
          </p>
        </Section>
      </div>

      <p className="mt-14 text-sm text-fg-muted">
        Questions or ideas? The design system is part of the <a className="link" href={SITE.repo}>open-source repo</a>.
      </p>
    </div>
  );
}
