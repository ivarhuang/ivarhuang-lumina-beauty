"use client";

import Link from "next/link";
import BrandLogo from "./BrandLogo";
import { ProductNavMenu, type ProductPage } from "./ProductNav";

/* ======================================================
   TERRAIN NAV — the one site-wide top navigation.
   Links follow the TERRAIN v13 design (Instrument Sans,
   11px / 500 / .16em, hover underline grows left→right).
   The logo is the original TERRAIN logo image, unchanged:
   only its position follows the v13 layout (far left,
   vertically centred with the links).
====================================================== */

export type NavPage = "home" | "products" | "technology" | "about" | "shop";

const LINKS_BEFORE = [{ id: "home", label: "HOME", href: "/#home" }] as const;

const LINKS_AFTER = [
  { id: "technology", label: "EXPERIENCE", href: "/#technology" },
  { id: "about", label: "ABOUT", href: "/#about" },
  { id: "shop", label: "SHOP", href: "/#shop" },
  { id: "studio", label: "STUDIO", href: "/studio/index.html" },
] as const;

type TerrainNavProps = {
  active: NavPage;
  /** for PRODUCT pages: which product page is shown */
  productPage?: ProductPage;
  /** original logo colour for this page's background */
  logoVariant?: "black" | "white";
  /** overlay: sits on top of the page; inline: takes its own row */
  placement?: "overlay" | "inline";
  logoPriority?: boolean;
};

export default function TerrainNav({
  active,
  productPage,
  logoVariant = "black",
  placement = "overlay",
  logoPriority = false,
}: TerrainNavProps) {
  const current = active === "products" ? productPage ?? "device" : null;

  const link = (item: { id: string; label: string; href: string }) => {
    const ariaCurrent = item.id === active ? ("page" as const) : undefined;
    // STUDIO is a separate static app, so it stays a plain link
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
    <nav className={`terrainNav terrainNav--${placement}`} aria-label="Primary navigation">
      <Link className="terrainNavLogo" href="/#home" aria-label="TERRAIN home">
        <BrandLogo variant={logoVariant} priority={logoPriority} />
      </Link>
      <div className="terrainNavLinks">
        {LINKS_BEFORE.map(link)}
        <ProductNavMenu current={current} />
        {LINKS_AFTER.map(link)}
      </div>
    </nav>
  );
}
