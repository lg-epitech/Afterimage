import { and, desc, eq, inArray } from "drizzle-orm";

import { getDb } from "@/db";
import { upsertMovie } from "@/db/movies";
import {
  movies,
  profiles,
  watchlistItems,
  type Movie,
  type WatchlistRow,
} from "@/db/schema";
import type { MovieDetails } from "@/lib/movie-types";
import type { WatchlistItem } from "@/lib/types";

function toWatchlistItem(row: WatchlistRow, movie: Movie): WatchlistItem {
  return {
    addedAt: row.createdAt.toISOString(),
    movie: {
      id: movie.id,
      tmdbId: movie.tmdbId,
      imdbId: movie.imdbId,
      title: movie.title,
      originalTitle: movie.originalTitle,
      overview: movie.overview,
      releaseDate: movie.releaseDate,
      runtimeMinutes: movie.runtimeMinutes,
      posterPath: movie.posterPath,
      backdropPath: movie.backdropPath,
      originalLanguage: movie.originalLanguage,
      genres: movie.genres,
      directors: movie.directors,
      cast: movie.cast,
      countries: movie.countries,
      providerFetchedAt: movie.providerFetchedAt.toISOString(),
    },
  };
}

/** Returns the whole list, newest first, so a random pick can reach any film. */
export async function listWatchlist(userId: string): Promise<WatchlistItem[]> {
  const rows = await getDb()
    .select({ row: watchlistItems, movie: movies })
    .from(watchlistItems)
    .innerJoin(movies, eq(watchlistItems.movieId, movies.id))
    .where(eq(watchlistItems.userId, userId))
    .orderBy(desc(watchlistItems.createdAt), desc(watchlistItems.movieId));

  return rows.map(({ row, movie }) => toWatchlistItem(row, movie));
}

/** Adding a film that is already listed keeps its original place. */
export async function addToWatchlist(
  userId: string,
  details: MovieDetails,
): Promise<WatchlistItem> {
  return getDb().transaction(async (tx) => {
    await tx
      .insert(profiles)
      .values({ clerkUserId: userId })
      .onConflictDoNothing();

    const movie = await upsertMovie(tx, details);

    const [row] = await tx
      .insert(watchlistItems)
      .values({ userId, movieId: movie.id })
      .onConflictDoUpdate({
        target: [watchlistItems.userId, watchlistItems.movieId],
        set: { movieId: movie.id },
      })
      .returning();

    if (!row) throw new Error("Watchlist insert did not return a row");

    return toWatchlistItem(row, movie);
  });
}

export async function removeFromWatchlist(userId: string, tmdbId: number) {
  const db = getDb();

  await db
    .delete(watchlistItems)
    .where(
      and(
        eq(watchlistItems.userId, userId),
        inArray(
          watchlistItems.movieId,
          db
            .select({ id: movies.id })
            .from(movies)
            .where(eq(movies.tmdbId, tmdbId)),
        ),
      ),
    );
}
