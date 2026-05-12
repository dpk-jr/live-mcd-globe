import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Live McDonald's Globe — A 3D map of every McDonald's on Earth",
  description:
    "An interactive, live 3D globe of McDonald's restaurants worldwide, powered by OpenStreetMap data. Spin, search, and explore the Golden Arches across the planet.",
  keywords: [
    "McDonald's",
    "3D globe",
    "live map",
    "OpenStreetMap",
    "Overpass API",
    "Next.js",
    "react-globe.gl",
    "Vercel",
  ],
  authors: [{ name: "dpk-jr" }],
  openGraph: {
    title: "Live McDonald's Globe",
    description:
      "A live, interactive 3D globe of every McDonald's on Earth. Powered by OpenStreetMap.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Live McDonald's Globe",
    description:
      "A live, interactive 3D globe of every McDonald's on Earth.",
  },
};

export const viewport: Viewport = {
  themeColor: "#02030a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="starfield grain">{children}</body>
    </html>
  );
}
