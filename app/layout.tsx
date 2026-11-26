import type { Metadata } from "next";
import { Inter, Jost } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/lib/config";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const jost = Jost({ subsets: ["latin"], weight: ["200", "300", "400", "500"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: `${siteConfig.name} — ${siteConfig.tagline}`, template: `%s — ${siteConfig.name}` },
  description: siteConfig.description,
  openGraph: {
    type: "website", siteName: siteConfig.name, title: siteConfig.name,
    description: siteConfig.description, images: [{ url: siteConfig.ogImage }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jost.variable}`}>
      <body>{children}</body>
    </html>
  );
}
