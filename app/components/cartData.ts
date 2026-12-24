export type ShopProduct = {
  id: "device" | "u27" | "v34" | "pdrn";
  /** product name on the SHOP page and in its bottom selector */
  name: string;
  /** product name in the shopping bag */
  subtitle: string;
  slogan: string;
  description: string;
  /** thumbnail in the shopping bag */
  image: string;
  /** transparent cut-out on the SHOP page: public/shop/<cutout> */
  cutout: string;
  /** opacity of the cut-out on the SHOP page, 1 when left out */
  cutoutOpacity?: number;
  price: number | null;
};

/* Slogans are the HOME slide headlines. The ids are stored in visitors' bags
   (localStorage), so keep them when a name changes. */
export const shopProducts: readonly ShopProduct[] = [
  {
    id: "device",
    name: "Beauty Device",
    subtitle: "Facial beauty device",
    slogan: "Beauty, Your Way.",
    description:
      "Personalized beauty technology, designed to complement your daily skincare ritual.",
    image: "/shop-v4-device.webp",
    cutout: "beauty-device.webp",
    cutoutOpacity: 0.95,
    price: null,
  },
  {
    id: "v34",
    name: "Serum",
    subtitle: "Serum Recovery System",
    slogan: "Beauty Begins with Balance.",
    description:
      "A serum designed to complement your everyday skincare routine.",
    image: "/shop-v4-v34.png",
    cutout: "serum.webp",
    price: null,
  },
  {
    id: "u27",
    name: "Sunscreen",
    subtitle: "Tinted Sunscreen",
    slogan: "Face the Day, Beautifully.",
    description: "A daily skincare essential for your morning ritual.",
    image: "/shop-v4-u27.png",
    cutout: "sunscreen.webp",
    price: null,
  },
  {
    id: "pdrn",
    name: "PDRN Gel",
    subtitle: "PDRN Gel",
    slogan: "Better Together.",
    description: "Designed to pair with your TERRAIN Beauty Device.",
    image: "/shop/pren-gel.webp",
    cutout: "pren-gel.webp",
    price: null,
  },
];

export type ShopProductId = (typeof shopProducts)[number]["id"];

export function formatPrice(price: number | null) {
  if (price === null) return "TBA";

  return new Intl.NumberFormat("en-TW", {
    style: "currency",
    currency: "TWD",
    maximumFractionDigits: 0,
  }).format(price);
}
