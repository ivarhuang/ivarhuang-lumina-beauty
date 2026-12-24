import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** cards per second in turn: a fast column, then a slow one (measured from ivar's reference video) */
const SPEEDS = [1.7, 1.23] as const;
/** drawn anew for every column on every visit: speed variation, and seconds at the steady speed */
const VARIATION = [0.92, 1.08] as const;
const CRUISE = [2.6, 3.2] as const;
/** seconds to slow down from the steady speed to a stop */
const SETTLE = 1.8;
/** a parabola: starts at exactly the steady speed, so the change is not visible */
const SETTLE_EASE = "cubic-bezier(0.3333, 0.6667, 0.6667, 1)";
/** longest wait for the photos before the columns start anyway */
const PHOTO_WAIT = 1200;

const between = ([min, max]: readonly [number, number]) => min + Math.random() * (max - min);

/**
 * Opening motion of the creator wall. All columns roll upwards at a steady pace,
 * fast and slow ones side by side, then slow down and settle in the normal layout.
 *
 * The list items move, never the cards inside them, so this cannot clash with
 * the filter and open/close animations. A rolling column needs photos above its
 * first card: it borrows its own last ones, which are far below the screen.
 */
export function useWallIntro(wallRef: RefObject<HTMLUListElement | null>) {
  /** "waiting" is also what the server renders: the wall is hidden until it can move */
  const [phase, setPhase] = useState<"waiting" | "playing" | "done">("waiting");
  const animations = useRef<Animation[]>([]);
  const ended = useRef(false);

  const endIntro = useCallback(() => {
    ended.current = true;
    animations.current.forEach((animation) => animation.cancel());
    animations.current = [];
    setPhase("done");
  }, []);

  /** hold the columns while a creator card is open */
  const pauseIntro = useCallback(() => animations.current.forEach((animation) => animation.pause()), []);
  const resumeIntro = useCallback(() => animations.current.forEach((animation) => animation.play()), []);

  useEffect(() => {
    let cancelled = false;
    ended.current = false;

    const start = async () => {
      const wall = wallRef.current;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // coming back to a scrolled page: leave the visitor where they were
      if (!wall || still || window.scrollY > 40) return endIntro();

      const items = [...wall.children] as HTMLElement[];
      const style = getComputedStyle(wall);
      const columnCount = style.gridTemplateColumns.split(" ").length;
      const pitch = items[0].offsetHeight + parseFloat(style.rowGap);
      const rowsOnScreen = Math.ceil((window.innerHeight - wall.getBoundingClientRect().top) / pitch);

      const moves: { item: HTMLElement; to: number; travel: number; cruise: number; borrowed: boolean }[] = [];
      const photos: HTMLImageElement[] = [];
      for (let column = 0; column < columnCount; column += 1) {
        const cells = items.filter((_, index) => index % columnCount === column);
        const speed = SPEEDS[column % SPEEDS.length] * between(VARIATION);
        // stop earlier, not slower, when the column would run out of photos
        const mostCards = Math.max(1, cells.length - rowsOnScreen - 2);
        const cruise = Math.max(0, Math.min(between(CRUISE), mostCards / speed - SETTLE / 2));
        const cards = speed * (cruise + SETTLE / 2);
        const travel = cards * pitch;
        const borrowedCount = Math.ceil(cards) + 1;
        cells.forEach((item, row) => {
          const borrowed = row >= cells.length - borrowedCount;
          const to = borrowed ? -cells.length * pitch : 0;
          moves.push({ item, to, travel, cruise, borrowed });
          const photo = item.querySelector("img");
          if (photo && (borrowed || row < rowsOnScreen + Math.ceil(cards))) photos.push(photo);
        });
      }

      photos.forEach((photo) => {
        photo.loading = "eager";
      });
      await Promise.race([
        Promise.all(photos.map((photo) => photo.decode().catch(() => {}))),
        new Promise((resolve) => window.setTimeout(resolve, PHOTO_WAIT)),
      ]);
      if (cancelled || ended.current) return;

      animations.current = moves.flatMap(({ item, to, travel, cruise, borrowed }) => {
        const duration = (cruise + SETTLE) * 1000;
        const left = (travel * (SETTLE / 2)) / (cruise + SETTLE / 2);
        const roll = item.animate(
          [
            { transform: `translateY(${to + travel}px)`, easing: "linear" },
            { transform: `translateY(${to + left}px)`, easing: SETTLE_EASE, offset: cruise / (cruise + SETTLE) },
            { transform: `translateY(${to}px)` },
          ],
          { duration, fill: "both" },
        );
        if (!borrowed) return [roll];
        // a borrowed photo has to be gone before it returns to the bottom
        return [roll, item.animate({ opacity: [1, 0] }, { delay: duration - 500, duration: 500, fill: "both" })];
      });
      setPhase("playing");
      Promise.all(animations.current.map((animation) => animation.finished)).then(endIntro, () => {});
    };

    start();
    return () => {
      cancelled = true;
      animations.current.forEach((animation) => animation.cancel());
      animations.current = [];
    };
  }, [wallRef, endIntro]);

  return { phase, endIntro, pauseIntro, resumeIntro };
}
