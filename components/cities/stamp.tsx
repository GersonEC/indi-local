import { cn } from "@/lib/utils";

/** Circular rubber stamp. `id` must be unique on the page: it names the text path. */
export function Stamp({ id, words, className }: { id: string; words: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={cn("pointer-events-none select-none", className)}>
      <defs>
        <path id={id} d="M50 50 m-37 0 a37 37 0 1 1 74 0 a37 37 0 1 1 -74 0" />
      </defs>
      <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <text fontSize="9.5" fontWeight="700" letterSpacing="1" fill="currentColor" style={{ textTransform: "uppercase" }}>
        <textPath href={`#${id}`} textLength="232" lengthAdjust="spacing">
          {words}
        </textPath>
      </text>
      <text x="50" y="56" textAnchor="middle" fontSize="17" fontWeight="800" fill="currentColor" letterSpacing="-0.5">
        indi
      </text>
    </svg>
  );
}
