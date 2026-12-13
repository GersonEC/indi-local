"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Play, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type Clip = {
  id: string;
  src: string;
  poster?: string;
  title: string;
  eyebrow?: string;
  /** Top left of the clip, usually the local's chip. */
  badge?: ReactNode;
  /** Bottom right of the clip, usually the add or show button. */
  action?: ReactNode;
};

const ICON_BUTTON =
  "mil-press grid size-11 cursor-pointer place-items-center rounded-full bg-white/15 text-white backdrop-blur-md select-none hover:bg-white/25";

/** One clip at a time, centered and large, over the blurred page. Arrows and swipes move through `clips`. */
export function VideoStage({ clips, current, onChange }: { clips: Clip[]; current: string; onChange: (id: string | null) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [muted, setMuted] = useState(false);
  const index = clips.findIndex((clip) => clip.id === current);
  const clip = clips[index];
  const prev = clips[index - 1];
  const next = clips[index + 1];

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, []);

  if (!clip) return null;

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.current?.close();
    }
    if (event.key === "ArrowLeft" && prev) onChange(prev.id);
    if (event.key === "ArrowRight" && next) onChange(next.id);
  }

  return (
    <dialog
      ref={dialog}
      aria-label={`Video: ${clip.title}`}
      onClose={() => onChange(null)}
      onKeyDown={onKeyDown}
      className="m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden bg-transparent p-0 text-white backdrop:bg-black/60 backdrop:backdrop-blur-xl"
    >
      <button type="button" aria-label="Chiudi il video" onClick={() => dialog.current?.close()} className={cn(ICON_BUTTON, "absolute top-4 right-4 z-10")}>
        <X aria-hidden="true" className="size-5" />
      </button>
      <div
        className="grid h-full w-full place-items-center p-4 md:p-8"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="mil-stage flex items-center gap-5">
          <button
            type="button"
            aria-label="Video precedente"
            disabled={!prev}
            onClick={() => prev && onChange(prev.id)}
            className={cn(ICON_BUTTON, "max-md:hidden disabled:invisible")}
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <Player
            key={clip.id}
            clip={clip}
            muted={muted}
            onMuted={setMuted}
            onSwipe={(dir) => {
              const to = dir === "next" ? next : prev;
              if (to) onChange(to.id);
            }}
          />
          <button
            type="button"
            aria-label="Video successivo"
            disabled={!next}
            onClick={() => next && onChange(next.id)}
            className={cn(ICON_BUTTON, "max-md:hidden disabled:invisible")}
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
        </div>
      </div>
    </dialog>
  );
}

function Player({
  clip,
  muted,
  onMuted,
  onSwipe,
}: {
  clip: Clip;
  muted: boolean;
  onMuted: (muted: boolean) => void;
  onSwipe: (dir: "prev" | "next") => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const start = useRef<number | null>(null);
  const swiped = useRef(false);
  const bar = useRef<HTMLSpanElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const el = video.current;
      if (el?.duration && bar.current) bar.current.style.transform = `scaleX(${el.currentTime / el.duration})`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    el.muted = muted;
  }, [muted]);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    el.play().catch((error: unknown) => {
      if (!(error instanceof DOMException) || error.name !== "NotAllowedError") return;
      // Browsers refuse sound without a recent tap; fall back to a silent start.
      el.muted = true;
      onMuted(true);
      el.play().catch(() => setPaused(true));
    });
  }, [onMuted]);

  function toggle() {
    const el = video.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }

  return (
    <figure className="relative aspect-[9/16] h-[min(88dvh,calc((100vw-2rem)*16/9))] overflow-hidden rounded-3xl bg-black shadow-[0_24px_80px_-12px_rgb(0_0_0/0.6)]">
      <video
        ref={video}
        src={clip.src}
        poster={clip.poster}
        playsInline
        loop
        preload="auto"
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <button
        type="button"
        aria-label={paused ? "Riproduci" : "Metti in pausa"}
        onPointerDown={(event) => {
          start.current = event.clientX;
          swiped.current = false;
        }}
        onPointerUp={(event) => {
          if (start.current === null) return;
          const dx = event.clientX - start.current;
          start.current = null;
          if (Math.abs(dx) < 50) return;
          swiped.current = true;
          onSwipe(dx < 0 ? "next" : "prev");
        }}
        onClick={() => {
          if (!swiped.current) toggle();
        }}
        className="absolute inset-0 cursor-pointer touch-pan-y select-none"
      >
        <span
          className={cn(
            "pointer-events-none absolute top-1/2 left-1/2 grid size-16 -translate-1/2 place-items-center rounded-full bg-black/45 backdrop-blur-sm transition-opacity duration-150",
            paused ? "opacity-100" : "opacity-0",
          )}
        >
          <Play aria-hidden="true" className="ml-1 size-6 fill-current" strokeWidth={0} />
        </span>
      </button>
      <span className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/50 to-transparent" />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 to-transparent" />
      <span className="pointer-events-none absolute inset-0 rounded-3xl outline outline-1 -outline-offset-1 outline-white/10" />
      {clip.badge ? <div className="absolute top-3 left-3 max-w-[calc(100%-4.5rem)]">{clip.badge}</div> : null}
      <button
        type="button"
        aria-label={muted ? "Attiva l’audio" : "Togli l’audio"}
        aria-pressed={!muted}
        onClick={() => onMuted(!muted)}
        className="mil-press absolute top-3 right-3 grid size-10 cursor-pointer place-items-center rounded-full bg-black/45 backdrop-blur-sm select-none"
      >
        {muted ? <VolumeX aria-hidden="true" className="size-[18px]" /> : <Volume2 aria-hidden="true" className="size-[18px]" />}
      </button>
      <figcaption className={cn("pointer-events-none absolute inset-x-0 bottom-0 pb-5 pl-5", clip.action ? "pr-20" : "pr-5")}>
        {clip.eyebrow ? (
          <span className="block text-[11px] font-semibold tracking-[0.06em] text-white/75 uppercase">{clip.eyebrow}</span>
        ) : null}
        <span className="block text-xl leading-snug font-semibold text-balance">{clip.title}</span>
      </figcaption>
      {clip.action ? <div className="absolute right-4 bottom-4">{clip.action}</div> : null}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/20">
        <span ref={bar} className="block h-full origin-left bg-white" style={{ transform: "scaleX(0)" }} />
      </span>
    </figure>
  );
}
