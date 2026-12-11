const STAR = "M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z";

/** 1 to 5 stars; halves (e.g. 4.5, a club's own past rating) show a half-filled star. */
export function Stars({ value, size = 18, label }: { value: number; size?: number; label?: string }) {
  return (
    <span role="img" aria-label={label ?? `Rated ${value} out of 5`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const full = n <= value;
        const half = !full && n - 0.5 <= value;
        return (
          <svg key={n} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            {half && (
              <>
                {/* Same geometry everywhere, so a repeated id is harmless. */}
                <clipPath id="ru-star-half">
                  <rect x="0" y="0" width="12" height="24" />
                </clipPath>
                <path d={STAR} fill="var(--accent)" clipPath="url(#ru-star-half)" />
              </>
            )}
            <path
              d={STAR}
              fill={full ? "var(--accent)" : "none"}
              stroke={full || half ? "var(--accent-deep)" : "var(--line-strong)"}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
    </span>
  );
}
