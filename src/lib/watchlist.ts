import type { WatchlistItem } from "@/lib/types";

/** Combines two lists without duplicate films, most recently added first. */
export function mergeWatchlist(
  current: WatchlistItem[],
  incoming: WatchlistItem[],
): WatchlistItem[] {
  const byFilm = new Map(
    [...current, ...incoming].map((item) => [item.movie.tmdbId, item]),
  );
  return [...byFilm.values()].sort((left, right) =>
    right.addedAt.localeCompare(left.addedAt),
  );
}

/**
 * Picks a film at random. The film already on screen is left out, so asking
 * again always suggests something else unless it is the only one listed.
 */
export function pickFromWatchlist(
  items: WatchlistItem[],
  currentTmdbId: number | null = null,
  random: () => number = Math.random,
): WatchlistItem | null {
  const others = items.filter((item) => item.movie.tmdbId !== currentTmdbId);
  const pool = others.length > 0 ? others : items;
  return pool[Math.floor(random() * pool.length)] ?? null;
}
