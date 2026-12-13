import Image from "next/image";
import { cn } from "@/lib/utils";

/** INDI's mark, standing for the assistant wherever it speaks. */
export function IndiMark({ className }: { className?: string }) {
  return (
    <Image
      src="/indi-icon.png"
      alt=""
      aria-hidden="true"
      width={64}
      height={64}
      className={cn("object-contain", className)}
    />
  );
}
