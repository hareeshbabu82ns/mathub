import type { Metadata, Viewport } from "next";
import { Andika, Fredoka, Noto_Sans_Devanagari, Noto_Sans_Telugu } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-fredoka" });
// Handwriting practice fonts (model letters, tracing lanes, worksheets).
const andika = Andika({ subsets: ["latin"], weight: ["400"], variable: "--font-andika" });
const telugu = Noto_Sans_Telugu({ subsets: ["telugu"], weight: ["400"], variable: "--font-telugu" });
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400"], variable: "--font-devanagari" });

export const metadata: Metadata = {
  title: "MathHub – Math games & practice for kids",
  description: "Fun math practice for kids: quick tests, mini math games and brain puzzles.",
  applicationName: "MathHub",
  icons: { icon: "/favicon.svg", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "MathHub", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#8b5cf6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fredoka.variable} ${andika.variable} ${telugu.variable} ${devanagari.variable}`} suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
