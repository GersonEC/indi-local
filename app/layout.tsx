import type { Metadata } from "next";
import { Figtree, Geist_Mono } from "next/font/google";
import { Header } from "@/components/header";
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
        <Header />
        <main className="flex flex-1 flex-col">{children}</main>
      </body>
    </html>
  );
}
