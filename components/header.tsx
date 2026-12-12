import Image from "next/image";
import Link from "next/link";

export function Header() {
  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-border bg-background">
      <div className="flex h-16 items-center px-4 sm:h-20 sm:px-6">
        <Link
          href="/"
          aria-label="INDI. Locals and travelers connected."
          className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground"
        >
          <Image
            src="/INDI-logo-lockup.png"
            alt="INDI. Locals and travelers connected."
            width={1678}
            height={359}
            sizes="(min-width: 640px) 262px, 187px"
            loading="eager"
            className="h-10 w-auto sm:h-14"
          />
        </Link>
      </div>
    </header>
  );
}
