"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

/* ======================================================
   PRODUCT sub-navigation
   Clicking PRODUCT opens SKINCARE / BEAUTY DEVICE / WELLNESS.
   Desktop: a small panel under PRODUCT.
   Mobile (≤900px): the links open inline in the
   scrollable link row, right after PRODUCT.
====================================================== */

export const PRODUCT_LINKS = [
  { id: "skincare", label: "SKINCARE", href: "/skincare" },
  { id: "device", label: "BEAUTY DEVICE", href: "/device" },
  { id: "wellness", label: "WELLNESS", href: "/wellness" },
] as const;

export type ProductPage = (typeof PRODUCT_LINKS)[number]["id"];

type ProductNavMenuProps = {
  /** which product page is currently shown (underlines PRODUCT) */
  current?: ProductPage | null;
};

export function ProductNavMenu({ current = null }: ProductNavMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    // mobile: the sub-links open inside the horizontally scrolling row — bring them into view
    if (window.matchMedia("(max-width: 900px)").matches) {
      const row = rootRef.current?.closest(".terrainNavLinks");
      const last = rootRef.current?.querySelector(".productNavPanel a:last-child");
      if (row && last) {
        const overflow = last.getBoundingClientRect().right - row.getBoundingClientRect().right;
        if (overflow > 0) row.scrollBy({ left: overflow + 8, behavior: "smooth" });
      }
    }
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span
      ref={rootRef}
      className={`productNavItem ${open ? "isOpen" : ""}`}
      data-current={current ? "true" : "false"}
    >
      <button
        type="button"
        className="productNavTrigger"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        PRODUCT
      </button>
      <span id={menuId} className="productNavPanel">
        {PRODUCT_LINKS.map((link) => (
          <Link
            key={link.id}
            href={link.href}
            aria-current={current === link.id ? "page" : undefined}
            tabIndex={open ? 0 : -1}
            onClick={() => setOpen(false)}
          >
            {link.label}
          </Link>
        ))}
      </span>
    </span>
  );
}
