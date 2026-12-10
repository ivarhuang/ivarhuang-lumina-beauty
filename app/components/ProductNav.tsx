"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

/* ======================================================
   PRODUCT sub-navigation
   Clicking PRODUCT opens BEAUTY DEVICE / SKINCARE.
   Used inside the HOME header and every page header, so
   the bar itself keeps the HOME look and position.
====================================================== */

export const PRODUCT_LINKS = [
  { id: "device", label: "BEAUTY DEVICE", href: "/#products" },
  { id: "skincare", label: "SKINCARE", href: "/skincare" },
] as const;

export type ProductPage = (typeof PRODUCT_LINKS)[number]["id"];

type ProductNavMenuProps = {
  /** which product page is currently shown (underlines PRODUCT) */
  current?: ProductPage | null;
};

/** Desktop: PRODUCT button + small dropdown under it. */
export function ProductNavMenu({ current = null }: ProductNavMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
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
      <span id={menuId} className="productNavPanel" role="list">
        {PRODUCT_LINKS.map((link) => (
          <span role="listitem" key={link.id}>
            <Link
              href={link.href}
              aria-current={current === link.id ? "page" : undefined}
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          </span>
        ))}
      </span>
    </span>
  );
}

type ProductMobileMenuProps = ProductNavMenuProps & {
  onNavigate?: () => void;
};

/** Mobile menu row: PRODUCT expands to its two pages. */
export function ProductMobileMenu({ current = null, onNavigate }: ProductMobileMenuProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  return (
    <div className={`productMobileGroup ${open ? "isOpen" : ""}`}>
      <button
        type="button"
        className="productMobileTrigger"
        aria-expanded={open}
        aria-controls={listId}
        aria-current={current ? "page" : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        PRODUCT
        <i aria-hidden="true" />
      </button>
      <div id={listId} className="productMobileList" hidden={!open}>
        {PRODUCT_LINKS.map((link) => (
          <Link
            key={link.id}
            href={link.href}
            aria-current={current === link.id ? "page" : undefined}
            onClick={() => {
              setOpen(false);
              onNavigate?.();
            }}
          >
            {link.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
