"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

/** A horizontally scrolling row of film cards with arrows at its open ends. */
export function Rail({ children }: { children: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const count = Children.count(children);

  function measure() {
    const track = trackRef.current;
    if (!track) return;
    setEdges({
      start: track.scrollLeft <= 12,
      end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 12,
    });
  }

  // Also fires when a hidden rail is shown again, which a resize listener misses.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [count]);

  function scroll(direction: -1 | 1) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({
      left: direction * Math.max(track.clientWidth - 120, 200),
      behavior: "smooth",
    });
  }

  return (
    <div className="rail">
      <div className="rail__track" ref={trackRef} onScroll={measure}>
        {children}
      </div>
      <button
        className="rail__arrow rail__arrow--prev"
        type="button"
        aria-label="Scroll films left"
        hidden={edges.start}
        onClick={() => scroll(-1)}
      >
        <ChevronLeft size={20} aria-hidden="true" />
      </button>
      <button
        className="rail__arrow rail__arrow--next"
        type="button"
        aria-label="Scroll films right"
        hidden={edges.end}
        onClick={() => scroll(1)}
      >
        <ChevronRight size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
