import type { ComponentType, ReactNode } from "react";

/**
 * The one way the site numbers things in order (Jordan, 12 Dec): a plain serif digit in rust, on a row of its own,
 * with no circle or badge. Used by numbered page sections and by `StepCards`, so every numbered step looks the same.
 */
export function StepNumber({ n, className = "" }: { n: number; className?: string }) {
  return (
    <span className={`serif block text-headline leading-none text-accent-text ${className}`} aria-hidden="true">
      {n}
    </span>
  );
}

export type Step = {
  title: string;
  body: ReactNode;
  /** Optional illustration; sits under the number with the text to its right. */
  Icon?: ComponentType<{ className?: string }>;
};

/**
 * Numbered step cards: the number top left, the icon below it, the title and text to the right of the icon.
 * Two cards per row, one per row on phones.
 */
export function StepCards({ items, label, className = "" }: { items: Step[]; label?: string; className?: string }) {
  return (
    <div className={className}>
      {label && <h4 className="label mb-3 text-base">{label}</h4>}
      <ol className="grid gap-4 sm:grid-cols-2">
        {items.map(({ title, body, Icon }, i) => (
          <li key={title} className="card p-5">
            <StepNumber n={i + 1} />
            <div className="mt-4 flex items-start gap-4">
              {Icon && <Icon className="size-16 shrink-0" />}
              <div className="min-w-0 flex-1">
                <p className="serif text-subheading leading-tight">{title}</p>
                <div className="mt-1.5">{body}</div>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
