import type { Metadata } from "next";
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
  return (
    <html lang="en">
      <body>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
