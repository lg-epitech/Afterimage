import type { Database } from "@/db";
import { movies, type Movie } from "@/db/schema";
import type { MovieDetails } from "@/lib/movie-types";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Stores the latest provider metadata for a film and returns its row. */
export async function upsertMovie(
  tx: Transaction,
  details: MovieDetails,
): Promise<Movie> {
  const providerFetchedAt = new Date(details.providerFetchedAt);

  if (Number.isNaN(providerFetchedAt.getTime())) {
    throw new Error("Movie provider returned an invalid fetch timestamp");
  }

  const metadata = {
    imdbId: details.imdbId,
    title: details.title,
    originalTitle: details.originalTitle,
    overview: details.overview,
    releaseDate: details.releaseDate,
    runtimeMinutes: details.runtime,
    posterPath: details.posterPath,
    backdropPath: details.backdropPath,
    originalLanguage: details.originalLanguage,
    genres: details.genres,
    directors: details.directors,
    cast: details.cast,
    countries: details.countries,
    providerFetchedAt,
  };

  const [movie] = await tx
    .insert(movies)
    .values({ tmdbId: details.tmdbId, ...metadata })
    .onConflictDoUpdate({
      target: movies.tmdbId,
      set: { ...metadata, updatedAt: new Date() },
    })
    .returning();

  if (!movie) throw new Error("Movie upsert did not return a row");

  return movie;
}
