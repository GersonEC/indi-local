import * as React from "react"
import { Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

/** Marks content the AI made. The text defaults to "AI"; pass a longer label as children. */
function AiBadge({ className, children = "AI", ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="ai-badge"
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-xl bg-ai px-2.5 py-1.5 text-xs leading-tight font-semibold text-balance text-ai-foreground ring-1 ring-ai-foreground/15 ring-inset",
        className
      )}
      {...props}
    >
      <Sparkles aria-hidden="true" className="pointer-events-none size-3.5 shrink-0" />
      {children}
    </span>
  )
}

export { AiBadge }
