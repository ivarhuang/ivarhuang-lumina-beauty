"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import BrandLogo from "./BrandLogo";
import { useCart } from "./CartProvider";
import { ProductNavMenu, type ProductPage } from "./ProductNav";

type NavPage = "home" | "products" | "technology" | "about" | "shop";

const LINKS_BEFORE = [{ id: "home", label: "HOME", href: "/#home" }] as const;

const LINKS_AFTER = [
  { id: "technology", label: "EXPERIENCE", href: "/#technology" },
  { id: "about", label: "ABOUT", href: "/#about" },
  { id: "shop", label: "SHOP", href: "/#shop" },
  { id: "studio", label: "STUDIO", href: "/studio/index.html" },
] as const;

/**
 * The only site-wide brand header.
 *
 * Every page or full-screen section renders this same component in normal
 * document flow. Pages can identify the current destination, but cannot alter
 * the logo, placement, sizing, spacing, colour, or navigation treatment.
 */
type SiteHeaderProps = {
  active: NavPage;
  productPage?: ProductPage;
};

/** Shopping bag (same icon + "Bag (n)" label as the SHOP V4 design). */
function HeaderBag() {
  const { totalCount, openCart, isOpen } = useCart();
  return (
    <button
      type="button"
      className="terrainNavBag"
      aria-label={`Open shopping bag, ${totalCount} ${totalCount === 1 ? "item" : "items"}`}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      onClick={openCart}
    >
      <svg width="23" height="25" viewBox="0 0 24 26" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
        <path d="M4 8h16l2 16H2z M8 9V5a4 4 0 0 1 8 0v4" />
      </svg>
      <span className="terrainNavBagLabel" aria-hidden="true">
        Bag (<span>{totalCount}</span>)
      </span>
    </button>
  );
}

export default function SiteHeader({ active, productPage }: SiteHeaderProps) {

  const renderLink = (item: { id: string; label: string; href: string }) => {
    const ariaCurrent = item.id === active ? ("page" as const) : undefined;

    return item.href.startsWith("/studio") ? (
      <a key={item.id} href={item.href} aria-current={ariaCurrent}>
        {item.label}
      </a>
    ) : (
      <Link key={item.id} href={item.href} aria-current={ariaCurrent}>
        {item.label}
      </Link>
    );
  };

  const headerRef = useRef<HTMLElement | null>(null);

  /* EXPERIENCE: the header and the page's gradient hero paint one continuous
     gradient (no colour band). Share both heights with the CSS. */
  useEffect(() => {
    if (active !== "technology") return;
    const header = headerRef.current;
    const section = header?.parentElement;
    const hero = header?.nextElementSibling?.firstElementChild as HTMLElement | null | undefined;
    if (!header || !section || !hero || typeof ResizeObserver === "undefined") return;
    const sync = () => {
      section.style.setProperty("--site-header-h", `${header.offsetHeight}px`);
      section.style.setProperty("--experience-hero-h", `${hero.offsetHeight}px`);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(header);
    observer.observe(hero);
    return () => observer.disconnect();
  }, [active]);

  return (
    <header ref={headerRef} className="siteHeader">
      <nav className="terrainNav" aria-label="Primary navigation">
        <Link className="terrainNavLogo" href="/#home" aria-label="TERRAIN home">
          <BrandLogo />
        </Link>
        <div className="terrainNavLinks">
          {LINKS_BEFORE.map(renderLink)}
          <ProductNavMenu current={active === "products" ? productPage ?? "device" : null} />
          {LINKS_AFTER.map(renderLink)}
        </div>
        <HeaderBag />
      </nav>
    </header>
  );
}
