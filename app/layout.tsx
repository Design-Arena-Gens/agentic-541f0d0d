import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DreamCanvas Studio",
  description:
    "Generate images using a suite of state-of-the-art diffusion models including Nano Banana, Imagen, and more."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
