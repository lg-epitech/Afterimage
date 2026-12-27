import { describe, expect, it } from "vitest";

import type { WatchlistItem } from "./types";
import { mergeWatchlist, pickFromWatchlist } from "./watchlist";

function item(tmdbId: number, addedAt: string): WatchlistItem {
  return {
    addedAt,
    movie: {
      id: `movie-${tmdbId}`,
      tmdbId,
      imdbId: null,
      title: `Film ${tmdbId}`,
      originalTitle: `Film ${tmdbId}`,
      overview: "",
      releaseDate: null,
      runtimeMinutes: null,
      posterPath: null,
      backdropPath: null,
      originalLanguage: "en",
      genres: [],
      directors: [],
      cast: [],
      countries: [],
      providerFetchedAt: addedAt,
    },
  };
}

const oldest = item(1, "2026-10-01T20:00:00.000Z");
const middle = item(2, "2026-11-01T20:00:00.000Z");
const newest = item(3, "2026-12-01T20:00:00.000Z");
const list = [newest, middle, oldest];

const ids = (items: WatchlistItem[]) => items.map(({ movie }) => movie.tmdbId);

describe("pickFromWatchlist", () => {
  it("can reach every film on the list", () => {
    const picks = [0, 0.34, 0.99].map(
      (roll) => pickFromWatchlist(list, null, () => roll)?.movie.tmdbId,
    );
    expect(picks).toEqual([3, 2, 1]);
  });

  it("never suggests the film already on screen while there are others", () => {
    const picks = [0, 0.49, 0.5, 0.99].map(
      (roll) => pickFromWatchlist(list, 2, () => roll)?.movie.tmdbId,
    );
    expect(picks).toEqual([3, 3, 1, 1]);
  });

  it("keeps suggesting the only film, and nothing for an empty list", () => {
    expect(pickFromWatchlist([oldest], 1)).toBe(oldest);
    expect(pickFromWatchlist([])).toBeNull();
  });
});

describe("mergeWatchlist", () => {
  it("keeps one copy of each film, most recently added first", () => {
    expect(ids(mergeWatchlist([middle], [oldest, newest, middle]))).toEqual([3, 2, 1]);
  });
});
