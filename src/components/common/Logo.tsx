interface LogoMarkProps {
  size?: number;
  className?: string;
}

/** SeatScene brand mark: an auditorium arc over a seat row. */
export function LogoMark({ size = 30, className }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="SeatScene"
    >
      <rect width="64" height="64" rx="15" fill="currentColor" />
      <path
        d="M13 43c0-10.5 8.5-19 19-19s19 8.5 19 19"
        fill="none"
        style={{ stroke: "var(--bg)" }}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M22 47.5h20"
        stroke="#14b8a6"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <circle cx="32" cy="20.5" r="4.5" style={{ fill: "var(--bg)" }} />
    </svg>
  );
}

export function Brand({
  compact = false,
  tagline,
}: {
  compact?: boolean;
  tagline?: string;
}) {
  return (
    <span className="brand">
      <LogoMark size={30} className="brand-mark" />
      <span>SeatScene</span>
      {!compact && (
        <span className="brand-tag">{tagline ?? "3D seat booking"}</span>
      )}
    </span>
  );
}
