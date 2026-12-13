import type { Metadata } from "next";
import { Figtree, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { cn } from "@/lib/utils";
import "./globals.css";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "INDI",
  description: "Un percorso fatto da chi ci vive.",
  icons: {
    icon: { url: "/indi-icon.png", type: "image/png" },
    apple: { url: "/indi-icon.png", type: "image/png" },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="it"
      className={cn(
        "h-full antialiased [font-synthesis:none]",
        figtree.variable,
        geistMono.variable,
      )}
    >
      <body className="flex min-h-dvh flex-col font-sans">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
