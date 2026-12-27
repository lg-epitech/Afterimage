"use client";

import {
  Check,
  ChevronDown,
  Heart,
  LoaderCircle,
  Search,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import type { KeyboardEvent, Ref } from "react";
import { clsx } from "clsx";
import { filmFromSearch, tmdbMovieUrl } from "@/lib/movie-types";
import type { Film, MovieSearchResult } from "@/lib/movie-types";
import type { MemoryEntry, Reaction } from "@/lib/types";
import { FilmCard, FilmHero, FilmMeta } from "@/components/film";
import { MoviePoster } from "@/components/movie-poster";
import { Rail } from "@/components/rail";
import { WatchlistButton } from "@/components/watchlist-button";

const reactionOptions: Array<{
  value: Reaction;
  label: string;
  Icon: typeof Heart;
}> = [
  { value: "didnt_like", label: "Didn't like", Icon: ThumbsDown },
  { value: "liked", label: "Liked", Icon: ThumbsUp },
  { value: "loved", label: "Loved", Icon: Heart },
];

function localDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseList(
  value: string,
  label: string,
  maxItems: number,
  maxItemLength: number,
) {
  const items = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  if (items.length > maxItems) {
    return {
      items: [],
      error: `${label} can hold at most ${maxItems} names, separated by commas.`,
    };
  }

  const tooLong = items.find((item) => item.length > maxItemLength);
  if (tooLong) {
    return {
      items: [],
      error: `Each item in ${label.toLowerCase()} must be ${maxItemLength} characters or fewer.`,
    };
  }

  return { items, error: null };
}

function ResultsSkeleton() {
  return (
    <div className="results__skeleton" aria-hidden="true">
      <div className="skeleton skeleton--label" />
      <div className="skeleton skeleton--hero" />
      <div className="skeleton skeleton--label" />
      <div className="skeleton-row">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div className="skeleton skeleton--card" key={item} />
        ))}
      </div>
    </div>
  );
}

export interface QuickAddHandle {
  /** Opens the journal form for a film chosen outside the search. */
  compose: (film: Film) => void;
}

export function QuickAdd({
  ref,
  onCreated,
  onActiveChange,
  listedIds,
  onAddToWatchlist,
  onRemoveFromWatchlist,
}: {
  ref?: Ref<QuickAddHandle>;
  onCreated: (entry: MemoryEntry) => void;
  onActiveChange?: (active: boolean) => void;
  listedIds: ReadonlySet<number>;
  onAddToWatchlist: (tmdbId: number) => Promise<void>;
  onRemoveFromWatchlist: (tmdbId: number) => Promise<void>;
}) {
  const listboxId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const latestQueryRef = useRef("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Film[]>([]);
  const [selected, setSelected] = useState<Film | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchAttempt, setSearchAttempt] = useState(0);
  const [reaction, setReaction] = useState<Reaction | null>(null);
  const [notes, setNotes] = useState("");
  const [watchedOn, setWatchedOn] = useState(localDate());
  const [watchContext, setWatchContext] = useState("home");
  const [locationLabel, setLocationLabel] = useState("");
  const [venueName, setVenueName] = useState("");
  const [platform, setPlatform] = useState("");
  const [companions, setCompanions] = useState("");
  const [tags, setTags] = useState("");
  const [mood, setMood] = useState("");
  const [isRewatch, setIsRewatch] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedTitle, setSavedTitle] = useState<string | null>(null);
  const [watchlistError, setWatchlistError] = useState<string | null>(null);

  const trimmedQuery = query.trim();
  const showResults = !selected && trimmedQuery.length >= 2;
  const active = showResults || selected !== null;

  useEffect(() => {
    onActiveChange?.(active);
  }, [active, onActiveChange]);

  useEffect(() => {
    if (selected || trimmedQuery.length < 2) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);

      try {
        const response = await fetch(
          `/api/movies/search?q=${encodeURIComponent(trimmedQuery)}`,
          { signal: controller.signal },
        );
        const body = (await response.json()) as {
          results?: MovieSearchResult[];
          error?: string;
        };

        if (!response.ok) {
          throw new Error(body.error || "Film search is unavailable right now.");
        }

        if (controller.signal.aborted || latestQueryRef.current !== trimmedQuery) return;

        setResults((body.results ?? []).map(filmFromSearch));
        setActiveIndex(0);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (latestQueryRef.current !== trimmedQuery) return;
        setResults([]);
        setSearchError(error instanceof Error ? error.message : "Film search failed.");
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [trimmedQuery, selected, searchAttempt]);

  function clearEntryFields() {
    setReaction(null);
    setNotes("");
    setWatchedOn(localDate());
    setWatchContext("home");
    setLocationLabel("");
    setVenueName("");
    setPlatform("");
    setCompanions("");
    setTags("");
    setMood("");
    setIsRewatch(false);
    setSaveError(null);
  }

  function changeQuery(value: string) {
    const trimmed = value.trim();

    if (selected) clearEntryFields();

    latestQueryRef.current = trimmed;
    setQuery(value);
    setSelected(null);
    setResults([]);
    setActiveIndex(0);
    setSearchError(null);
    setSearching(trimmed.length >= 2);
    setSavedTitle(null);
    setWatchlistError(null);
  }

  function chooseFilm(film: Film) {
    latestQueryRef.current = "";
    setSelected(film);
    setQuery(film.title);
    setResults([]);
    setSearchError(null);
    setSaveError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  useImperativeHandle(ref, () => ({ compose: chooseFilm }));

  async function toggleWatchlist(film: Film) {
    setWatchlistError(null);
    try {
      if (listedIds.has(film.tmdbId)) await onRemoveFromWatchlist(film.tmdbId);
      else await onAddToWatchlist(film.tmdbId);
    } catch (error) {
      setWatchlistError(
        error instanceof Error ? error.message : "Your watchlist could not be updated.",
      );
    }
  }

  function handleSearchKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (query) {
        event.preventDefault();
        resetComposer();
      }
      return;
    }

    if (!showResults || !results.length) return;

    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      chooseFilm(results[activeIndex]);
    }
  }

  function resetComposer(preserveSavedTitle = false) {
    latestQueryRef.current = "";
    setSelected(null);
    setQuery("");
    setResults([]);
    setActiveIndex(0);
    setSearchError(null);
    setSearching(false);
    setWatchlistError(null);
    clearEntryFields();
    if (!preserveSavedTitle) setSavedTitle(null);
    window.setTimeout(() => searchInputRef.current?.focus(), 0);
  }

  async function saveMemory() {
    if (!selected || !reaction || saving) return;

    const companionList = parseList(companions, "Watched with", 20, 100);
    const tagList = parseList(tags, "Tags", 30, 50);
    const listError = companionList.error || tagList.error;
    if (listError) {
      setSaveError(listError);
      return;
    }

    setSaving(true);
    setSaveError(null);

    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const localNoon = new Date(`${watchedOn}T12:00:00`);
    const utcOffsetMinutes = -localNoon.getTimezoneOffset();

    try {
      const response = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tmdbId: selected.tmdbId,
          reaction,
          notes: notes.trim(),
          watchedOn,
          watchedTimezone: timezone,
          utcOffsetMinutes,
          watchContext,
          locationLabel: locationLabel.trim() || null,
          venueName: venueName.trim() || null,
          platform: platform.trim() || null,
          mood: mood.trim() || null,
          companions: companionList.items,
          tags: tagList.items,
          isRewatch,
        }),
      });

      const body = (await response.json()) as {
        entry?: MemoryEntry;
        error?: string;
        issues?: Array<{ path: string; message: string }>;
      };
      if (!response.ok || !body.entry) {
        const issueMessage = body.issues
          ?.map((issue) => `${issue.path || "Entry"}: ${issue.message}`)
          .join("; ");
        throw new Error(issueMessage || body.error || "The entry could not be saved.");
      }

      setSavedTitle(selected.title);
      onCreated(body.entry);
      resetComposer(true);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "The entry could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  const topResult = results[0];
  const moreResults = results.slice(1);
  const optionId = (film: Film) => `${listboxId}-${film.tmdbId}`;

  return (
    <section className="add" aria-labelledby="add-title">
      <h1 id="add-title" className="sr-only">
        Add a film to your journal or watchlist
      </h1>

      <div className={clsx("searchbar", active && "searchbar--active")}>
        <Search className="searchbar__icon" size={26} strokeWidth={2} aria-hidden="true" />
        <input
          ref={searchInputRef}
          className="searchbar__input"
          value={query}
          onChange={(event) => changeQuery(event.target.value)}
          onKeyDown={handleSearchKeys}
          placeholder="Search a film"
          aria-label="Search a film"
          role="combobox"
          aria-expanded={showResults}
          aria-controls={showResults ? listboxId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={
            showResults && results[activeIndex] ? optionId(results[activeIndex]) : undefined
          }
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
        />
        {searching ? (
          <LoaderCircle className="searchbar__spinner spin" size={22} aria-label="Searching" />
        ) : query ? (
          <button
            className="searchbar__clear"
            type="button"
            onClick={() => resetComposer()}
            aria-label={selected ? "Clear the film and start over" : "Clear search"}
          >
            <X size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {showResults && (
        <div
          className="results"
          id={listboxId}
          role="listbox"
          aria-label="Search results"
          aria-busy={searching}
        >
          {watchlistError && (
            <div className="notice notice--error" role="alert">
              {watchlistError}
            </div>
          )}

          {searching && !results.length && !searchError ? (
            <ResultsSkeleton />
          ) : topResult ? (
            <>
              <h2 className="results__label">Top result</h2>
              <FilmHero
                film={topResult}
                active={activeIndex === 0}
                id={optionId(topResult)}
                role="option"
                aria-selected={activeIndex === 0}
                onMouseEnter={() => setActiveIndex(0)}
              >
                <div className="hero__actions">
                  <button
                    className="btn btn--primary"
                    type="button"
                    onClick={() => chooseFilm(topResult)}
                  >
                    Add to journal
                  </button>
                  <WatchlistButton
                    key={topResult.tmdbId}
                    title={topResult.title}
                    listed={listedIds.has(topResult.tmdbId)}
                    onToggle={() => toggleWatchlist(topResult)}
                  />
                  <a
                    className="btn btn--ghost"
                    href={tmdbMovieUrl(topResult.tmdbId)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open on TMDB
                  </a>
                </div>
              </FilmHero>

              {moreResults.length > 0 && (
                <>
                  <h2 className="results__label">More results</h2>
                  <Rail>
                    {moreResults.map((film, offset) => {
                      const index = offset + 1;
                      return (
                        <FilmCard
                          key={film.tmdbId}
                          film={film}
                          active={index === activeIndex}
                          id={optionId(film)}
                          role="option"
                          aria-selected={index === activeIndex}
                          tabIndex={-1}
                          onMouseDown={(event) => event.preventDefault()}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => chooseFilm(film)}
                          action={
                            <WatchlistButton
                              compact
                              title={film.title}
                              listed={listedIds.has(film.tmdbId)}
                              onToggle={() => toggleWatchlist(film)}
                              tabIndex={index === activeIndex ? 0 : -1}
                            />
                          }
                        />
                      );
                    })}
                  </Rail>
                </>
              )}
            </>
          ) : searchError ? (
            <div className="results__message results__message--error" role="alert">
              <p>{searchError}</p>
              <button
                className="btn btn--ghost"
                type="button"
                onClick={() => setSearchAttempt((attempt) => attempt + 1)}
              >
                Try again
              </button>
            </div>
          ) : !searching ? (
            <div className="results__message" role="status">
              <p>
                Nothing found for “{trimmedQuery}”. Check the spelling or try the
                original title.
              </p>
            </div>
          ) : null}
        </div>
      )}

      {selected && (
        <div className="compose">
          <div className="compose__film">
            <MoviePoster
              path={selected.posterPath}
              title={selected.title}
              className="compose__poster"
              size="w342"
              sizes="(max-width: 720px) 96px, 200px"
              preload
            />
            <div className="compose__film-text">
              <h2 className="compose__title">{selected.title}</h2>
              {selected.originalTitle !== selected.title && (
                <p className="compose__original">{selected.originalTitle}</p>
              )}
              <FilmMeta film={selected} />
              <p className="compose__overview">
                {selected.overview || "TMDB has no synopsis for this film yet."}
              </p>
              <button className="link-button" type="button" onClick={() => resetComposer()}>
                Choose a different film
              </button>
            </div>
          </div>

          <form
            className="compose__form"
            onSubmit={(event) => {
              event.preventDefault();
              void saveMemory();
            }}
          >
            <fieldset className="field">
              <legend className="field__label">How did it leave you?</legend>
              <div className="segmented segmented--reaction">
                {reactionOptions.map(({ value, label, Icon }) => (
                  <button
                    key={value}
                    className={clsx(
                      "segmented__option",
                      `segmented__option--${value}`,
                      reaction === value && "segmented__option--on",
                    )}
                    type="button"
                    aria-pressed={reaction === value}
                    onClick={() => setReaction(value)}
                  >
                    <Icon size={15} strokeWidth={2} aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="field field--note">
              <span className="field__label">What stayed with you?</span>
              <textarea
                className="field__input field__input--note"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="A scene, a line, the conversation on the way home."
                rows={5}
                maxLength={5000}
              />
              <small className="field__count">{notes.length} / 5000</small>
            </label>

            <div className="field field--date">
              <label>
                <span className="field__label">Watched on</span>
                <input
                  className="field__input"
                  type="date"
                  value={watchedOn}
                  max={localDate()}
                  onChange={(event) => setWatchedOn(event.target.value)}
                  required
                />
              </label>
              <div className="date-quick" aria-label="Date shortcuts">
                <button
                  type="button"
                  className={clsx(watchedOn === localDate() && "date-quick--on")}
                  onClick={() => setWatchedOn(localDate())}
                >
                  Today
                </button>
                <button
                  type="button"
                  className={clsx(watchedOn === localDate(-1) && "date-quick--on")}
                  onClick={() => setWatchedOn(localDate(-1))}
                >
                  Yesterday
                </button>
              </div>
            </div>

            <details className="more">
              <summary>
                <span>Where, who, and how</span>
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <div className="more__grid">
                <label className="field">
                  <span className="field__label">Setting</span>
                  <select
                    className="field__input"
                    value={watchContext}
                    onChange={(event) => setWatchContext(event.target.value)}
                  >
                    <option value="home">At home</option>
                    <option value="cinema">At the cinema</option>
                    <option value="festival">At a festival</option>
                    <option value="travel">While travelling</option>
                    <option value="other">Somewhere else</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field__label">Place</span>
                  <input
                    className="field__input"
                    value={locationLabel}
                    onChange={(event) => setLocationLabel(event.target.value)}
                    placeholder="Montreal"
                    maxLength={160}
                  />
                </label>
                <label className="field">
                  <span className="field__label">Venue</span>
                  <input
                    className="field__input"
                    value={venueName}
                    onChange={(event) => setVenueName(event.target.value)}
                    placeholder="Cinéma du Parc"
                    maxLength={160}
                  />
                </label>
                <label className="field">
                  <span className="field__label">Platform</span>
                  <input
                    className="field__input"
                    value={platform}
                    onChange={(event) => setPlatform(event.target.value)}
                    placeholder="MUBI, Blu-ray, a friend's projector"
                    maxLength={100}
                  />
                </label>
                <label className="field">
                  <span className="field__label">Watched with</span>
                  <input
                    className="field__input"
                    value={companions}
                    onChange={(event) => setCompanions(event.target.value)}
                    placeholder="Names, separated by commas"
                    maxLength={500}
                  />
                </label>
                <label className="field">
                  <span className="field__label">Mood</span>
                  <input
                    className="field__input"
                    value={mood}
                    onChange={(event) => setMood(event.target.value)}
                    placeholder="Restless, hopeful, tired"
                    maxLength={100}
                  />
                </label>
                <label className="field more__wide">
                  <span className="field__label">Tags</span>
                  <input
                    className="field__input"
                    value={tags}
                    onChange={(event) => setTags(event.target.value)}
                    placeholder="late night, comfort film, separated by commas"
                    maxLength={500}
                  />
                </label>
                <label className="switch more__wide">
                  <input
                    type="checkbox"
                    checked={isRewatch}
                    onChange={(event) => setIsRewatch(event.target.checked)}
                  />
                  <span className="switch__track" aria-hidden="true" />
                  <span className="switch__text">
                    <strong>This was a rewatch</strong>
                    <small>Each viewing is its own entry.</small>
                  </span>
                </label>
              </div>
            </details>

            {saveError && (
              <p className="form-error" role="alert">
                {saveError}
              </p>
            )}

            <div className="compose__actions">
              <button
                className="btn btn--primary btn--large"
                type="submit"
                disabled={!reaction || !watchedOn || saving}
              >
                {saving ? (
                  <>
                    <LoaderCircle className="spin" size={18} aria-hidden="true" /> Saving
                  </>
                ) : (
                  "Save to journal"
                )}
              </button>
              {!reaction && <span className="form-hint">Pick a reaction first.</span>}
            </div>
          </form>
        </div>
      )}

      {savedTitle && !active && (
        <div className="toast" role="status">
          <Check size={16} strokeWidth={2.4} aria-hidden="true" />
          <span>Saved {savedTitle} to your journal.</span>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setSavedTitle(null)}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
