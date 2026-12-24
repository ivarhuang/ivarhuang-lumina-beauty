import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** cards travelled, and milliseconds taken, by each column: drawn anew per column and visit */
const DISTANCE = [1.5, 3.2] as const;
const DURATION = [2300, 3500] as const;
/** longest wait for the photos before the columns start anyway */
const PHOTO_WAIT = 1200;
const EASE = "cubic-bezier(0.2, 0.7, 0.15, 1)";

const between = ([min, max]: readonly [number, number]) => min + Math.random() * (max - min);

/**
 * Opening motion of the creator wall. Neighbouring columns roll in opposite
 * directions (first up, second down, ...) and settle in the normal layout.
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

      const moves: { item: HTMLElement; from: number; to: number; borrowed: boolean; duration: number }[] = [];
      const photos: HTMLImageElement[] = [];
      for (let column = 0; column < columnCount; column += 1) {
        const cells = items.filter((_, index) => index % columnCount === column);
        const cards = between(DISTANCE);
        const duration = between(DURATION);
        const rollsUp = column % 2 === 0;
        const travel = cards * pitch * (rollsUp ? 1 : -1);
        const borrowedCount = rollsUp ? Math.ceil(cards) + 1 : 0;
        cells.forEach((item, row) => {
          const borrowed = row >= cells.length - borrowedCount;
          const to = borrowed ? -cells.length * pitch : 0;
          moves.push({ item, from: to + travel, to, borrowed, duration });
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

      animations.current = moves.map(({ item, from, to, borrowed, duration }) =>
        item.animate(
          [
            { transform: `translateY(${from}px)`, opacity: 1 },
            { opacity: 1, offset: 0.7 },
            // a borrowed photo has to be gone before it returns to the bottom
            { transform: `translateY(${to}px)`, opacity: borrowed ? 0 : 1 },
          ],
          { duration, easing: EASE, fill: "both" },
        ),
      );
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

  return { phase, endIntro };
}
