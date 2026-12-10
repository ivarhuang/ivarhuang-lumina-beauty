"use client";

import Link from "next/link";
import { useState } from "react";
import BrandLogo from "./BrandLogo";
import { ProductMobileMenu, ProductNavMenu, type ProductPage } from "./ProductNav";

/* ======================================================
   TERRAIN PAGE HEADER
   Same logo, size, position, nav type, spacing, active
   underline, cart icon and mobile menu as the HOME header.
   Absolutely positioned at the top of its page, exactly
   like HOME. Only the ink colour follows the background.
====================================================== */

const LINKS_BEFORE = [{ id: "home", label: "HOME", href: "/#home" }] as const;

const LINKS_AFTER = [
  { id: "technology", label: "EXPERIENCE", href: "/#technology" },
  { id: "about", label: "ABOUT", href: "/#about" },
  { id: "shop", label: "SHOP", href: "/#shop" },
  { id: "studio", label: "STUDIO", href: "/studio/index.html" },
] as const;

type PageId = "products" | "technology" | "about" | "shop";

type TerrainPageHeaderProps = {
  active: PageId;
  /** for PRODUCT pages: which product page this is */
  productPage?: ProductPage;
  variant?: "black" | "white";
};

export default function TerrainPageHeader({
  active,
  productPage,
  variant = "black",
}: TerrainPageHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const current = active === "products" ? productPage ?? "device" : null;

  const link = (item: { id: string; label: string; href: string }, mobile = false) => {
    const props = {
      "aria-current": item.id === active ? ("page" as const) : undefined,
      onClick: mobile ? () => setMenuOpen(false) : undefined,
    };
    // STUDIO is a separate static app, so it stays a plain link
    return item.href.startsWith("/studio") ? (
      <a key={item.id} href={item.href} {...props}>
        {item.label}
      </a>
    ) : (
      <Link key={item.id} href={item.href} {...props}>
        {item.label}
      </Link>
    );
  };

  return (
    <>
      <header className={`terrainHeader terrainPageHeaderBar terrainInk--${variant}`}>
        <Link className="terrainHeaderLogo" href="/#home" aria-label="TERRAIN home">
          <BrandLogo variant={variant} />
        </Link>
        <nav className="terrainPageNav" aria-label="Primary navigation">
          {LINKS_BEFORE.map((item) => link(item))}
          <ProductNavMenu current={current} />
          {LINKS_AFTER.map((item) => link(item))}
        </nav>
        <div className="terrainActions">
          <Link href="/#shop" aria-label="Shopping bag">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M7 11h18l-1.5 17h-15z" />
              <path d="M11.5 12V8.5a4.5 4.5 0 0 1 9 0V12" />
            </svg>
          </Link>
          <button
            className="terrainMenuButton"
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
          </button>
        </div>
      </header>

      <nav
        className={`terrainMobileMenu terrainInk--${variant} ${menuOpen ? "isOpen" : ""}`}
        aria-label="Mobile navigation"
      >
        {LINKS_BEFORE.map((item) => link(item, true))}
        <ProductMobileMenu current={current} onNavigate={() => setMenuOpen(false)} />
        {LINKS_AFTER.map((item) => link(item, true))}
      </nav>
    </>
  );
}
