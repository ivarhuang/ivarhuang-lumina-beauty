export type ShopProduct = {
  id: "device" | "u27" | "v34";
  tab: string;
  category: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  hero?: string;
  price: number | null;
};

export const shopProducts: readonly ShopProduct[] = [
  {
    id: "device",
    tab: "Beauty device",
    category: "01 / Beauty technology",
    title: "Beauty, in your own rhythm.",
    subtitle: "Facial beauty device",
    description:
      "Personalized beauty technology, designed to complement your daily skincare ritual.",
    image: "/shop-v4-device.webp",
    hero: "/shop-v4-device-hero-model-02.webp",
    price: null,
  },
  {
    id: "u27",
    tab: "U27",
    category: "02 / Daily protection",
    title: "U27",
    subtitle: "Tinted Sunscreen",
    description: "A daily skincare essential for your morning ritual.",
    image: "/shop-v4-u27.png",
    hero: "/shop-v4-u27-hero.webp",
    price: null,
  },
  {
    id: "v34",
    tab: "V34",
    category: "03 / Daily skincare",
    title: "V34",
    subtitle: "Serum Recovery System",
    description:
      "A serum designed to complement your everyday skincare routine.",
    image: "/shop-v4-v34.png",
    hero: "/shop-v4-v34-hero.webp",
    price: null,
  },
] as const;

export type ShopProductId = (typeof shopProducts)[number]["id"];

export function formatPrice(price: number | null) {
  if (price === null) return "TBA";

  return new Intl.NumberFormat("en-TW", {
    style: "currency",
    currency: "TWD",
    maximumFractionDigits: 0,
  }).format(price);
}
