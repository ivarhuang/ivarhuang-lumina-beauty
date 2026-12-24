import { useLayoutEffect, type RefObject } from "react";

/**
 * ABOUT opening film (computers only): plays through once each time ABOUT is
 * entered or reloaded, then fades back to the normal page. Phones and tablets never
 * request the file, because the <video> only gets its src here.
 *
 * State lives in `data-intro` on the page element ("playing" | "ending" | absent)
 * so that the inline script can set it before the first paint.
 */
const INTRO_SRC = "/about/terrain-intro.mp4";
// 701px is the site's desktop breakpoint; hover + fine pointer rules out phones held sideways and tablets
const DESKTOP = "(min-width: 701px) and (hover: hover) and (pointer: fine)";
const REDUCED = "(prefers-reduced-motion: reduce)";
/** Give up and show the page if the film makes no progress for this long. */
const STALL_MS = 6000;
/** Matches the CSS transition in globals.css. */
const FADE_MS = 1200;

function shouldPlay() {
  return matchMedia(DESKTOP).matches && !matchMedia(REDUCED).matches;
}

/** Runs while the HTML is parsed, so the normal page never flashes before the film.
    Clears itself if the page's JavaScript never takes over. */
export const introScript = `(function(){try{var m=document.currentScript.parentElement;if(matchMedia("${DESKTOP}").matches&&!matchMedia("${REDUCED}").matches){m.dataset.intro="playing";setTimeout(function(){var v=m.querySelector("video");if(!v||!v.getAttribute("src"))delete m.dataset.intro},${STALL_MS})}}catch(e){}})()`;

export function useAboutIntro(
  pageRef: RefObject<HTMLElement | null>,
  videoRef: RefObject<HTMLVideoElement | null>,
) {
  // layout effect: on in-site navigation the film covers the page before it is painted
  useLayoutEffect(() => {
    const page = pageRef.current;
    const video = videoRef.current;
    if (!page || !video) return;

    let stallTimer: number | undefined;
    let fadeTimer: number | undefined;
    let events = new AbortController();

    const reset = () => {
      events.abort();
      window.clearTimeout(stallTimer);
      window.clearTimeout(fadeTimer);
      if (video.hasAttribute("src")) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
      delete page.dataset.intro;
    };

    const finish = () => {
      if (page.dataset.intro !== "playing") return;
      window.clearTimeout(stallTimer);
      page.dataset.intro = "ending";
      fadeTimer = window.setTimeout(reset, FADE_MS);
    };

    const watch = () => {
      window.clearTimeout(stallTimer);
      // a hidden tab pauses the film; that is not a stall
      stallTimer = window.setTimeout(() => (document.hidden ? watch() : finish()), STALL_MS);
    };

    const start = () => {
      reset();
      if (!shouldPlay()) return;
      events = new AbortController();
      const { signal } = events;

      page.dataset.intro = "playing";
      video.addEventListener("timeupdate", watch, { signal });
      video.addEventListener("ended", finish, { signal });
      video.addEventListener("error", finish, { signal });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden || page.dataset.intro !== "playing") return;
        watch();
        video.play().catch(() => {});
      }, { signal });
      // window narrowed to the mobile layout part-way through
      matchMedia(DESKTOP).addEventListener("change", (event) => {
        if (!event.matches) reset();
      }, { signal });

      video.muted = true; // browsers only allow autoplay without sound
      video.src = INTRO_SRC;
      watch();
      video.play().catch((error: DOMException) => {
        if (error.name === "NotAllowedError" && !document.hidden) finish();
      });
    };

    // back/forward from another site or STUDIO can restore the page as it was left, without re-running effects
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) start();
    };
    window.addEventListener("pageshow", onPageShow);
    start();

    // also runs when Next.js hides (but keeps) this page on navigation
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      reset();
    };
  }, [pageRef, videoRef]);
}
