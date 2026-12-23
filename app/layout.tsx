import type { Metadata } from "next";
import { preload } from "react-dom";
import "./globals.css";
import CartProvider from "./components/CartProvider";

export const metadata: Metadata = {
  title: "TERRAIN",
  description:
    "TERRAIN advanced beauty technology for personalized skincare experiences.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // fetch the web fonts with the HTML so text paints in its real face (no swap jump)
  for (const file of [
    "instrument-serif-400-normal",
    "instrument-serif-400-italic",
    "instrument-sans-400-normal",
    "instrument-sans-500-normal",
  ]) {
    preload(`/assets/fonts/${file}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }

  return (
    <html lang="en">
      <body>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
