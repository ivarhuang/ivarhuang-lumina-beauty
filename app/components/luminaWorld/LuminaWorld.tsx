"use client";

import { useEffect, useRef, useState } from "react";
import type { WorldHandle } from "./buildWorld";
import styles from "../ExperienceV2.module.css";

const MOBILE_BREAKPOINT = 700;

/**
 * LUMINA BEAUTY WORLD canvas. The heavy scene module is only imported and
 * built once the section is near the viewport, so mounting this component
 * costs nothing on the homepage's first load.
 */
export default function LuminaWorld() {
  const hostRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<WorldHandle | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let world: WorldHandle | null = null;
    let frame = 0;
    let visible = false;
    let last = performance.now();
    let resizeObserver: ResizeObserver | null = null;
    let idle = 0;

    const loop = () => {
      frame = 0;
      if (!world || !visible || disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      world.frame(dt);
      frame = requestAnimationFrame(loop);
    };
    const startLoop = () => {
      if (frame || !world || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    const build = async () => {
      const { buildWorld } = await import("./buildWorld");
      if (disposed) return;
      world = buildWorld(host, { mobile: window.innerWidth <= MOBILE_BREAKPOINT });
      worldRef.current = world;
      if (process.env.NODE_ENV !== "production") {
        (window as unknown as { __luminaWorld?: WorldHandle }).__luminaWorld = world;
      }
      const resize = () => world?.setSize(Math.max(1, host.clientWidth), Math.max(1, host.clientHeight));
      resize();
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
      setReady(true);
      startLoop();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible && !world && !idle) {
          // Build when the browser is idle, never inside the homepage intro.
          const run = () => { void build(); };
          idle = typeof window.requestIdleCallback === "function"
            ? window.requestIdleCallback(run, { timeout: 600 })
            : (setTimeout(run, 120) as unknown as number);
        }
        if (visible) startLoop();
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(host);

    return () => {
      disposed = true;
      observer.disconnect();
      resizeObserver?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      if (idle && "cancelIdleCallback" in window) window.cancelIdleCallback(idle);
      world?.dispose();
      worldRef.current = null;
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className={styles.worldHost}
      data-ready={ready ? "true" : "false"}
      aria-label="LUMINA BEAUTY WORLD, an interactive 3D miniature town"
    >
      <div className={styles.globeHint}>DRAG TO ROTATE · SELECT A LOCATION</div>
      <div className={styles.worldControls}>
        <button type="button" aria-label="Zoom in" onClick={() => worldRef.current?.zoomBy(1.4)}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => worldRef.current?.zoomBy(1 / 1.4)}>−</button>
        <button type="button" aria-label="Back to the starting view" onClick={() => worldRef.current?.resetView()}>
          <span aria-hidden="true" className={styles.recenterIcon} />
        </button>
      </div>
    </div>
  );
}
