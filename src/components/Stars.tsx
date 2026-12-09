export function Stars({ value, size = 18, label }: { value: number; size?: number; label?: string }) {
  return (
    <span role="img" aria-label={label ?? `${value} out of 5 stars`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"
            fill={n <= value ? "var(--accent)" : "none"}
            stroke={n <= value ? "var(--accent-deep)" : "var(--line-strong)"}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}
