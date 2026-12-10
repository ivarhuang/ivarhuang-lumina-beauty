"use client";

import { useState } from "react";
import BrandLogo from "./BrandLogo";

/* ======================================================
   TERRAIN PAGE HEADER
   Same logo, size, position, nav type, active underline,
   cart icon and mobile menu as the HOME header — used on
   inner pages (currently PRODUCT). No search icon.
====================================================== */

const NAV_ITEMS = [
  { id: "home", label: "HOME", href: "#home" },
  { id: "products", label: "PRODUCT", href: "#products" },
  { id: "technology", label: "EXPERIENCE", href: "#technology" },
  { id: "about", label: "ABOUT", href: "#about" },
  { id: "shop", label: "SHOP", href: "#shop" },
  { id: "studio", label: "STUDIO", href: "/studio/index.html" },
] as const;

type TerrainPageHeaderProps = {
  active: (typeof NAV_ITEMS)[number]["id"];
  variant?: "black" | "white";
  className?: string;
};

export default function TerrainPageHeader({
  active,
  variant = "black",
  className = "",
}: TerrainPageHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div
      className={`terrainPageHeader terrainPageHeader--${variant} ${className}`.trim()}
    >
      <header className="terrainHeader terrainPageHeaderBar">
        <a className="terrainHeaderLogo" href="#home" aria-label="TERRAIN home">
          <BrandLogo variant={variant} />
        </a>
        <nav className="terrainPageNav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              aria-current={item.id === active ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="terrainActions">
          <a href="#shop" aria-label="Shopping bag">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M7 11h18l-1.5 17h-15z" />
              <path d="M11.5 12V8.5a4.5 4.5 0 0 1 9 0V12" />
            </svg>
          </a>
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
        className={`terrainMobileMenu ${menuOpen ? "isOpen" : ""}`}
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => (
          <a
            key={item.id}
            href={item.href}
            aria-current={item.id === active ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
