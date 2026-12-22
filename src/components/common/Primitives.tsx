import type { ReactNode } from "react";
import { useState } from "react";
import { qrMatrix } from "../../services/qrService";

export function Spinner({ dark = false }: { dark?: boolean }) {
  return (
    <span
      className={`spinner${dark ? " on-dark" : ""}`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function EmptyState({
  icon,
  title,
  desc,
  action,
}: {
  icon: ReactNode;
  title: string;
  desc: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div style={{ display: "grid", placeItems: "center" }}>{icon}</div>
      <h3>{title}</h3>
      <p>{desc}</p>
      {action}
    </div>
  );
}

/** QR-code-style visual generated from a demo reference string. */
export function QrVisual({
  value,
  size = 92,
}: {
  value: string;
  size?: number;
}) {
  const m = qrMatrix(value, 25);
  return (
    <div
      className="qr"
      style={{
        width: size,
        height: size,
        gridTemplateColumns: "repeat(25, 1fr)",
      }}
      role="img"
      aria-label={`Demo QR pattern for ${value}`}
    >
      {m.flatMap((row, y) =>
        row.map((on, x) => <i key={`${y}-${x}`} className={on ? "on" : ""} />),
      )}
    </div>
  );
}

/** Movie poster with graceful CSS fallback if the image is missing. */
export function Poster({
  src,
  alt,
  title,
}: {
  src: string;
  alt: string;
  title: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="poster">
      {failed ? (
        <div className="poster-fallback">{title}</div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

interface BoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

/** Keeps a broken 3D subtree from taking down the whole page. */
export class ErrorBoundary extends React.Component<
  BoundaryProps,
  BoundaryState
> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[SeatScene] scene error:", error);
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

import React from "react";
