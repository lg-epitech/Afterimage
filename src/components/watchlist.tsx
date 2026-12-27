"use client";

import { Dices, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { Film } from "@/lib/movie-types";
import { tmdbMovieUrl } from "@/lib/movie-types";
import type { WatchlistItem } from "@/lib/types";
import { pickFromWatchlist } from "@/lib/watchlist";
import { FilmCard, FilmHero } from "@/components/film";
import { Rail } from "@/components/rail";

export function Watchlist({
  items,
  loading,
  error,
  onRetry,
  onRemove,
  onJournal,
}: {
  items: WatchlistItem[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onRemove: (tmdbId: number) => Promise<void>;
  onJournal: (film: Film) => void;
}) {
  const panelId = useId();
  const pickButtonRef = useRef<HTMLButtonElement>(null);
  const [shownId, setShownId] = useState<number | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const shown = items.find((item) => item.movie.tmdbId === shownId)?.movie ?? null;

  function show(tmdbId: number | null) {
    setShownId(tmdbId);
    setRemoveError(null);
  }

  function close() {
    show(null);
    pickButtonRef.current?.focus();
  }

  async function remove(tmdbId: number) {
    if (removing) return;
    setRemoving(true);
    setRemoveError(null);
    try {
      await onRemove(tmdbId);
      pickButtonRef.current?.focus();
    } catch (failure) {
      setRemoveError(
        failure instanceof Error ? failure.message : "This film could not be removed.",
      );
    } finally {
      setRemoving(false);
    }
  }

  return (
    <section
      className="watchlist"
      id="watchlist"
      aria-labelledby="watchlist-title"
      aria-busy={loading}
    >
      <div className="section-head section-head--action">
        <h2 id="watchlist-title">Watchlist</h2>
        {items.length > 0 && (
          <>
            <p className="section-head__aside">
              {items.length === 1 ? "1 film" : `${items.length} films`}
            </p>
            <button
              ref={pickButtonRef}
              className="btn btn--primary"
              type="button"
              onClick={() =>
                show(pickFromWatchlist(items, shownId)?.movie.tmdbId ?? null)
              }
            >
              <Dices size={18} strokeWidth={2} aria-hidden="true" />
              Pick for me
            </button>
          </>
        )}
      </div>

      {error && (
        <div className="notice notice--error notice--row" role="alert">
          <span>{error}</span>
          <button type="button" className="link-button" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}

      <p className="sr-only" role="status">
        {shown ? `Showing ${shown.title}` : ""}
      </p>

      {shown && (
        <div className="watchlist__shown" id={panelId}>
          <FilmHero key={shown.tmdbId} film={shown}>
            <div className="hero__actions">
              <button
                className="btn btn--primary"
                type="button"
                onClick={() => onJournal(shown)}
              >
                Add to journal
              </button>
              <a
                className="btn btn--ghost"
                href={tmdbMovieUrl(shown.tmdbId)}
                target="_blank"
                rel="noreferrer"
              >
                Open on TMDB
              </a>
            </div>
            <div className="watchlist__remove">
              <button
                className="link-button link-button--danger"
                type="button"
                disabled={removing}
                onClick={() => void remove(shown.tmdbId)}
              >
                {removing ? "Removing" : "Remove from watchlist"}
              </button>
              {removeError && (
                <span className="form-error" role="alert">
                  {removeError}
                </span>
              )}
            </div>
          </FilmHero>
          <button
            className="watchlist__close"
            type="button"
            aria-label={`Close ${shown.title}`}
            onClick={close}
          >
            <X size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      )}

      {items.length > 0 ? (
        <Rail>
          {items.map(({ movie }) => (
            <FilmCard
              key={movie.tmdbId}
              film={movie}
              active={movie.tmdbId === shownId}
              aria-expanded={movie.tmdbId === shownId}
              aria-controls={movie.tmdbId === shownId ? panelId : undefined}
              onClick={() => show(movie.tmdbId === shownId ? null : movie.tmdbId)}
            />
          ))}
        </Rail>
      ) : loading ? (
        <div className="skeleton-row" role="status">
          <span className="sr-only">Loading your watchlist</span>
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div className="skeleton skeleton--card" key={item} aria-hidden="true" />
          ))}
        </div>
      ) : error ? null : (
        <div className="empty">
          <h3>Nothing on your watchlist yet.</h3>
          <p>Search a film above and add it here for later.</p>
        </div>
      )}
    </section>
  );
}
