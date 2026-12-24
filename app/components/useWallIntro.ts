import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** drawn anew for every column on every visit: cards per second, and seconds at that steady speed */
const SPEED = [1, 1.5] as const;
const CRUISE = [3, 3.8] as const;
/** seconds to slow down from the steady speed to a stop */
const SETTLE = 1.8;
/** a parabola: starts at exactly the steady speed, so the change is not visible */
const SETTLE_EASE = "cubic-bezier(0.3333, 0.6667, 0.6667, 1)";
/** longest wait for the photos before the columns start anyway */
const PHOTO_WAIT = 1200;

const between = ([min, max]: readonly [number, number]) => min + Math.random() * (max - min);

/**
 * Opening motion of the creator wall. The columns roll steadily, each at its own
 * speed and neighbours in opposite directions (first up, second down, ...), then
 * slow down and settle in the normal layout.
 *
 * The list items move, never the cards inside them, so this cannot clash with
 * the filter and open/close animations. A column rolling up needs photos above
 * its first card: it borrows its own last ones, which are far below the screen.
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
      const rowsOnScreen = Math.ceil(window.innerHeight / pitch);

      const moves: { item: HTMLElement; to: number; travel: number; cruise: number; borrowed: boolean }[] = [];
      const photos: HTMLImageElement[] = [];
      for (let column = 0; column < columnCount; column += 1) {
        const cells = items.filter((_, index) => index % columnCount === column);
        const cruise = between(CRUISE);
        // never so far that the column runs out of photos
        const cards = Math.max(0, Math.min(between(SPEED) * (cruise + SETTLE / 2), cells.length - rowsOnScreen - 2));
        const rollsUp = column % 2 === 0;
        const travel = cards * pitch * (rollsUp ? 1 : -1);
        const borrowedCount = rollsUp ? Math.ceil(cards) + 1 : 0;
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
