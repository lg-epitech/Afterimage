"use client";

import { Bookmark, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { clsx } from "clsx";

/** Adds a film to the watchlist, or takes it off again. */
export function WatchlistButton({
  title,
  listed,
  onToggle,
  compact = false,
  tabIndex,
}: {
  title: string;
  listed: boolean;
  onToggle: () => Promise<void>;
  compact?: boolean;
  tabIndex?: number;
}) {
  const [pending, setPending] = useState(false);

  async function toggle() {
    if (pending) return;
    setPending(true);
    try {
      await onToggle();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      className={clsx(
        compact ? "card__mark" : "btn btn--ghost",
        listed && (compact ? "card__mark--on" : "btn--on"),
      )}
      type="button"
      aria-pressed={listed}
      aria-busy={pending}
      aria-label={compact ? `Watchlist: ${title}` : undefined}
      title={compact ? (listed ? "On your watchlist" : "Add to watchlist") : undefined}
      tabIndex={tabIndex}
      onClick={() => void toggle()}
    >
      {pending ? (
        <LoaderCircle className="spin" size={17} strokeWidth={2} aria-hidden="true" />
      ) : (
        <Bookmark
          size={17}
          strokeWidth={2}
          fill={listed ? "currentColor" : "none"}
          aria-hidden="true"
        />
      )}
      {compact ? null : listed ? "On your watchlist" : "Add to watchlist"}
    </button>
  );
}
