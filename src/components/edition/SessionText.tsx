import { Fragment } from "react";
import { TIDBIT_LABEL, type Block, type Session, type Tidbit } from "@/lib/editions";

/** One session of a read-a-thon edition. Defined words open their meaning in a native popover (no script); names
 *  show how to say them the first time they come up; tidbits sit after their verse; hand-off marks every few minutes. */
export function SessionText({ s }: { s: Session }) {
  const words = new Map(s.glossary.map((g) => [g.id, g]));
  const names = new Map(s.names.map((n) => [n.name, n.say]));
  return (
    <div className="serif max-w-reading leading-relaxed group-data-[large=on]/ed:text-subheading group-data-[large=on]/ed:leading-relaxed">
      {s.blocks.map((b, i) => (
        <BlockView key={i} b={b} words={words} names={names} />
      ))}
    </div>
  );
}

function BlockView({ b, words, names }: { b: Block; words: Map<number, Session["glossary"][number]>; names: Map<string, string> }) {
  switch (b.t) {
    case "book":
      return (
        <div className="mt-10 first:mt-0">
          <h2 className="text-headline">{b.title}</h2>
          {b.heading && <p className="mt-3 text-base italic text-fg-muted">{b.heading}</p>}
        </div>
      );
    case "chapter":
      return (
        <div className="mt-8">
          <h3 className="font-sans text-subheading font-semibold">
            {b.book} {b.n}
          </h3>
          {b.heading && <p className="mt-2 text-base italic text-fg-muted">{b.heading}</p>}
        </div>
      );
    case "v":
      return (
        <p id={`v${b.ref.replace(/[^0-9a-z]+/gi, "-")}`} className="mt-3">
          <sup className="mr-1 font-sans text-xs text-fg-muted">{b.v}</sup>
          {b.s.map((seg, i) => {
            if (seg.length === 1) return <Fragment key={i}>{seg[0]}</Fragment>;
            if (seg[1] === "n") {
              return (
                <Fragment key={i}>
                  {seg[0]}
                  <span className="ml-1 font-sans text-xs text-fg-muted group-data-[names=off]/ed:hidden">({names.get(seg[2])})</span>
                </Fragment>
              );
            }
            const g = words.get(seg[2]);
            if (!g) return <Fragment key={i}>{seg[0]}</Fragment>;
            const id = `w${g.id}`;
            return (
              <Fragment key={i}>
                <button
                  type="button"
                  popoverTarget={id}
                  className="cursor-pointer underline decoration-accent decoration-dotted decoration-2 underline-offset-4 group-data-[words=off]/ed:pointer-events-none group-data-[words=off]/ed:no-underline"
                >
                  {seg[0]}
                </button>
                <span id={id} popover="auto" className="m-auto w-[min(22rem,90vw)] rounded-lg border border-line bg-surface p-5 text-fg shadow-md backdrop:bg-fg/20">
                  <span className="block font-sans text-subheading font-semibold">{g.word}</span>
                  {g.say && <span className="mt-1 block font-sans text-sm text-fg-muted">Say it: {g.say}</span>}
                  <span className="mt-2 block text-base">{g.def}</span>
                </span>
              </Fragment>
            );
          })}
        </p>
      );
    case "tidbit":
      return <TidbitCard t={b} />;
    case "pass":
      return (
        <div role="separator" className="my-6 flex items-center gap-3 font-sans text-sm text-fg-muted">
          <span /* section-edge: a dashed "pass it on" marker */ className="h-0 flex-1 border-t-2 border-dashed border-line-strong" />
          <span>
            Pass it on · turn {b.reader} · about {b.minute} min in
          </span>
          <span /* section-edge */ className="h-0 flex-1 border-t-2 border-dashed border-line-strong" />
        </div>
      );
  }
}

export function TidbitCard({ t }: { t: Tidbit }) {
  return (
    <aside className="card my-5 p-4 font-sans group-data-[tidbits=off]/ed:hidden">
      <p className="eyebrow">{TIDBIT_LABEL[t.kind]}</p>
      <p className="mt-1 font-semibold">{t.title}</p>
      <p className="mt-1 text-base">{t.text}</p>
      {t.sources.length > 0 && <p className="mt-2 text-xs text-fg-muted">Source: {t.sources.join("; ")}</p>}
    </aside>
  );
}
