"use client";

import Link from "next/link";
import BrandLogo from "./BrandLogo";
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

  return (
    <header className="siteHeader">
      <nav className="terrainNav" aria-label="Primary navigation">
        <Link className="terrainNavLogo" href="/#home" aria-label="TERRAIN home">
          <BrandLogo />
        </Link>
        <div className="terrainNavLinks">
          {LINKS_BEFORE.map(renderLink)}
          <ProductNavMenu current={active === "products" ? productPage ?? "device" : null} />
          {LINKS_AFTER.map(renderLink)}
        </div>
      </nav>
    </header>
  );
}
