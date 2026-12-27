import { auth } from "@clerk/nextjs/server";

import { addToWatchlist, listWatchlist } from "@/db/watchlist";
import { getMovieDetails, TmdbError } from "@/lib/tmdb";
import { addToWatchlistSchema } from "@/lib/validation";

export const runtime = "nodejs";

const PRIVATE_NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: PRIVATE_NO_STORE },
    );
  }

  try {
    const items = await listWatchlist(userId);
    return Response.json({ items }, { headers: PRIVATE_NO_STORE });
  } catch (error) {
    console.error("Failed to list watchlist", error);
    return Response.json(
      { error: "Unable to load your watchlist" },
      { status: 500, headers: PRIVATE_NO_STORE },
    );
  }
}

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: PRIVATE_NO_STORE },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON body" },
      { status: 400, headers: PRIVATE_NO_STORE },
    );
  }

  const parsed = addToWatchlistSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid film" },
      { status: 400, headers: PRIVATE_NO_STORE },
    );
  }

  try {
    const details = await getMovieDetails(parsed.data.tmdbId);
    const item = await addToWatchlist(userId, details);
    return Response.json(
      { item },
      { status: 201, headers: PRIVATE_NO_STORE },
    );
  } catch (error) {
    if (error instanceof TmdbError) {
      return Response.json(
        { error: error.publicMessage, code: error.code },
        { status: error.statusCode, headers: PRIVATE_NO_STORE },
      );
    }

    console.error("Failed to add to watchlist", error);
    return Response.json(
      { error: "Unable to add this film to your watchlist" },
      { status: 500, headers: PRIVATE_NO_STORE },
    );
  }
}
