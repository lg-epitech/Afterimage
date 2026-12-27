import { Star } from "lucide-react";
import Image from "next/image";
import type { ComponentProps, ReactNode } from "react";
import { clsx } from "clsx";
import type { Film } from "@/lib/movie-types";
import { backdropUrl, MoviePoster, posterUrl } from "@/components/movie-poster";

function Rating({ value }: { value: number }) {
  return (
    <span className="rating" aria-label={`Rated ${value.toFixed(1)} out of 10 on TMDB`}>
      <Star size={11} strokeWidth={0} fill="currentColor" aria-hidden="true" />
      {value.toFixed(1)}
    </span>
  );
}

export function FilmMeta({ film }: { film: Film }) {
  const year = film.releaseDate?.slice(0, 4);
  return (
    <p className="film-meta">
      {year && <span>{year}</span>}
      {film.runtimeMinutes ? <span>{film.runtimeMinutes} min</span> : null}
      {film.genres.slice(0, 2).map((genre) => (
        <span key={genre}>{genre}</span>
      ))}
      {film.voteAverage ? <Rating value={film.voteAverage} /> : null}
    </p>
  );
}

/** The large film panel. Its children sit under the synopsis. */
export function FilmHero({
  film,
  active = false,
  children,
  ...props
}: { film: Film; active?: boolean } & Omit<ComponentProps<"article">, "className">) {
  const backdrop = backdropUrl(film.backdropPath);
  const poster = posterUrl(film.posterPath, "w500");
  const art = backdrop ?? poster;

  return (
    <article className={clsx("hero", active && "hero--active")} {...props}>
      <div className={clsx("hero__art", !backdrop && poster && "hero__art--poster")}>
        {art ? (
          <Image
            src={art}
            alt=""
            fill
            sizes="(max-width: 720px) 100vw, 560px"
            preload
          />
        ) : (
          <span className="hero__initial" aria-hidden="true">
            {film.title.slice(0, 1)}
          </span>
        )}
      </div>
      <div className="hero__body">
        <h3 className="hero__title">{film.title}</h3>
        {film.originalTitle !== film.title && (
          <p className="hero__original">{film.originalTitle}</p>
        )}
        <FilmMeta film={film} />
        <p className="hero__overview">
          {film.overview || "TMDB has no synopsis for this film yet."}
        </p>
        {children}
      </div>
    </article>
  );
}

/** A poster in a rail. `action` is a second control in the poster's corner. */
export function FilmCard({
  film,
  active,
  action,
  ...props
}: { film: Film; active: boolean; action?: ReactNode } & Omit<
  ComponentProps<"button">,
  "className" | "type" | "children"
>) {
  return (
    <div className={clsx("card", active && "card--active")}>
      <button className="card__open" type="button" {...props}>
        <MoviePoster
          path={film.posterPath}
          title={film.title}
          className="card__poster"
          size="w342"
          sizes="(max-width: 520px) 132px, 168px"
        />
        {film.voteAverage ? (
          <span className="card__rating">
            <Rating value={film.voteAverage} />
          </span>
        ) : null}
        <span className="card__text">
          <strong>{film.title}</strong>
          <small>{film.releaseDate?.slice(0, 4) || "Year unknown"}</small>
        </span>
      </button>
      {action}
    </div>
  );
}
