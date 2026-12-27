import { auth } from "@clerk/nextjs/server";

import { removeFromWatchlist } from "@/db/watchlist";
import { tmdbIdParamSchema } from "@/lib/validation";

export const runtime = "nodejs";

const PRIVATE_NO_STORE = { "Cache-Control": "private, no-store" };

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ tmdbId: string }> },
) {
  const { userId } = await auth();

  if (!userId) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: PRIVATE_NO_STORE },
    );
  }

  const parsedId = tmdbIdParamSchema.safeParse((await params).tmdbId);

  if (!parsedId.success) {
    return Response.json(
      { error: "Invalid film" },
      { status: 400, headers: PRIVATE_NO_STORE },
    );
  }

  try {
    await removeFromWatchlist(userId, parsedId.data);
    return new Response(null, { status: 204, headers: PRIVATE_NO_STORE });
  } catch (error) {
    console.error("Failed to remove from watchlist", error);
    return Response.json(
      { error: "Unable to remove this film from your watchlist" },
      { status: 500, headers: PRIVATE_NO_STORE },
    );
  }
}
