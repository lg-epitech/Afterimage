"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  AddToWatchlistResponse,
  WatchlistItem,
  WatchlistResponse,
} from "@/lib/types";
import { mergeWatchlist } from "@/lib/watchlist";

export function useWatchlist() {
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const listedIds = useMemo(
    () => new Set(items.map((item) => item.movie.tmdbId)),
    [items],
  );

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch("/api/watchlist", { cache: "no-store" });
        const body = (await response.json()) as Partial<WatchlistResponse> & {
          error?: string;
        };
        if (!response.ok) {
          throw new Error(body.error || "Your watchlist could not be loaded.");
        }
        if (!active) return;
        // A film may have been added while this request was on its way.
        setItems((current) => mergeWatchlist(current, body.items ?? []));
        setError(null);
      } catch (loadError) {
        if (!active) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Your watchlist could not be loaded.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  function retry() {
    setLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  }

  /** Drops a film from the list on screen, once the server has let go of it. */
  function forget(tmdbId: number) {
    setItems((current) => current.filter((item) => item.movie.tmdbId !== tmdbId));
  }

  async function add(tmdbId: number) {
    const response = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tmdbId }),
    });
    const body = (await response.json()) as Partial<AddToWatchlistResponse> & {
      error?: string;
    };
    if (!response.ok || !body.item) {
      throw new Error(body.error || "That film could not be added to your watchlist.");
    }
    const { item } = body;
    setItems((current) => mergeWatchlist(current, [item]));
  }

  async function remove(tmdbId: number) {
    const response = await fetch(`/api/watchlist/${tmdbId}`, { method: "DELETE" });
    if (!response.ok) {
      const body = (await response.json()) as { error?: string };
      throw new Error(
        body.error || "That film could not be removed from your watchlist.",
      );
    }
    forget(tmdbId);
  }

  return { items, listedIds, loading, error, retry, add, remove, forget };
}
