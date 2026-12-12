"use client";

export function Greeting({ hint }: { hint: string }) {
  return (
    <div className="flex flex-col items-center px-4">
      <h2 className="animate-[fade-up_0.5s_cubic-bezier(0.22,1,0.36,1)_0.15s_both] text-center font-semibold text-2xl tracking-tight text-foreground md:text-3xl">
        What can I help with?
      </h2>
      <p className="mt-3 animate-[fade-up_0.5s_cubic-bezier(0.22,1,0.36,1)_0.3s_both] text-center text-muted-foreground/80 text-sm">
        {hint}
      </p>
    </div>
  );
}
