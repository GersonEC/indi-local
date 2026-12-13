"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** /cities/<city> and its itinerary: their map reaches the top, with the logo floating over it. */
const MAP_PAGE = /^\/cities\/[^/]+(\/itinerario)?\/?$/;

export function RoutedHeader() {
  return <HeaderBar overMap={MAP_PAGE.test(usePathname())} />;
}

export function HeaderBar({ overMap }: { overMap: boolean }) {
  return (
    <header
      className={cn(
        "z-30 shrink-0 print:hidden",
        overMap ? "pointer-events-none fixed inset-x-0 top-0" : "sticky top-0 border-b border-border bg-background",
      )}
    >
      <div className={cn("flex items-center", overMap ? "p-3 md:p-4" : "h-16 px-4 sm:h-20 sm:px-6")}>
        <Link
          href="/"
          aria-label="INDI. Locals and travelers connected."
          className={cn(
            "rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground",
            overMap && "pointer-events-auto bg-background shadow-[var(--shadow-float)]",
          )}
        >
          <Image
            src="/INDI-logo-lockup.png"
            alt="INDI. Locals and travelers connected."
            width={1678}
            height={359}
            sizes="(min-width: 640px) 262px, 187px"
            loading="eager"
            className={cn("h-10 w-auto", overMap ? "md:h-14" : "sm:h-14")}
          />
        </Link>
      </div>
    </header>
  );
}
