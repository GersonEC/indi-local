"use client";

import { useState, type KeyboardEvent, type RefObject } from "react";
import { Search, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { OPEN_PLACES, SOON_PLACES, useCitySearch, type Place, type SearchStatus } from "./city-search";

type Group = { label?: string; items: Place[] };

const LIST_ID = "city-list";

export function CityBadge({ place }: { place: Place }) {
  if (place.live) {
    return (
      <span className="shrink-0 rounded-full bg-[oklch(0.88_0.15_122)] px-2.5 py-0.5 text-sm font-semibold text-[oklch(0.3_0.07_125)]">
        Aperta ora
      </span>
    );
  }
  if (place.soon) {
    return (
      <span className="shrink-0 rounded-full border border-dashed border-current px-2.5 py-0.5 text-sm opacity-70">
        In arrivo
      </span>
    );
  }
  return null;
}

export function CityField({
  id,
  value,
  invalid,
  describedBy,
  inputRef,
  onPick,
  onClear,
}: {
  id: string;
  value: Place | null;
  invalid?: boolean;
  describedBy?: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onPick: (place: Place) => void;
  onClear: () => void;
}) {
  const [query, setQuery] = useState(value?.name ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const search = useCitySearch(query);
  const groups: Group[] = query.trim()
    ? [{ items: search.results }]
    : [
        { label: "Aperta ora", items: OPEN_PLACES },
        { label: "In arrivo", items: SOON_PLACES },
      ];
  const flat = groups.flatMap((group) => group.items);

  function show() {
    setOpen(true);
    setActive(-1);
  }

  function pick(place: Place) {
    setQuery(place.name);
    setOpen(false);
    setActive(-1);
    onPick(place);
  }

  function move(next: number) {
    setActive(next);
    requestAnimationFrame(() => document.getElementById(`${LIST_ID}-${next}`)?.scrollIntoView({ block: "nearest" }));
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (!open) return;
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        show();
        return;
      }
      if (!flat.length) return;
      const down = event.key === "ArrowDown";
      move(down ? (active < flat.length - 1 ? active + 1 : 0) : active > 0 ? active - 1 : flat.length - 1);
      return;
    }
    if (event.key === "Enter" && open && active >= 0 && active < flat.length) {
      event.preventDefault();
      pick(flat[active]);
    }
  }

  return (
    <div className="relative z-10">
      <Label htmlFor={id} className="mb-2">
        Città
      </Label>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <input
          ref={inputRef}
          id={id}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={LIST_ID}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 ? `${LIST_ID}-${active}` : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          data-1p-ignore
          data-lpignore="true"
          placeholder="Milano, Lisbona, Tokyo…"
          className="onb-field h-12 w-full scroll-mt-24 rounded-xl border border-input bg-card pr-12 pl-11 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive [&::-webkit-search-cancel-button]:hidden"
          value={query}
          onFocus={(event) => {
            // A filled field stays closed when focus comes back to it, e.g. from the waitlist dialog.
            if (value) return;
            show();
            if (window.matchMedia("(pointer: coarse)").matches) {
              event.currentTarget.scrollIntoView({ block: "start", behavior: "smooth" });
            }
          }}
          onClick={() => {
            if (!open) show();
          }}
          onBlur={() => setOpen(false)}
          onChange={(event) => {
            setQuery(event.target.value);
            show();
            if (value) onClear();
          }}
          onKeyDown={onKeyDown}
        />
        {query ? (
          <button
            type="button"
            aria-label="Cancella"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setQuery("");
              onClear();
              show();
              inputRef.current?.focus();
            }}
            className="onb-press absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted-foreground"
          >
            <X aria-hidden className="size-5" />
          </button>
        ) : null}
      </div>
      {value && !open ? (
        <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <span className="min-w-0 truncate">{value.where}</span>
          <CityBadge place={value} />
        </p>
      ) : null}
      {open ? (
        <div
          onMouseDown={(event) => event.preventDefault()}
          className="onb-pop absolute inset-x-0 top-full z-10 mt-2 max-h-[min(22rem,55dvh)] overflow-y-auto overscroll-contain rounded-[20px] bg-popover p-1.5 text-popover-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_rgb(0_0_0/0.06),0_12px_28px_-8px_rgb(0_0_0/0.18)]"
        >
          <Results
            groups={groups}
            status={search.status}
            query={query}
            active={active}
            selectedId={value?.id}
            onActive={setActive}
            onPick={pick}
            retry={search.retry}
          />
        </div>
      ) : null}
    </div>
  );
}

function Results({
  groups,
  status,
  query,
  active,
  selectedId,
  onActive,
  onPick,
  retry,
}: {
  groups: Group[];
  status: SearchStatus;
  query: string;
  active: number;
  selectedId?: number;
  onActive: (index: number) => void;
  onPick: (place: Place) => void;
  retry: () => void;
}) {
  const count = groups.reduce((n, group) => n + group.items.length, 0);
  const starts = groups.map((_, g) => groups.slice(0, g).reduce((n, prev) => n + prev.items.length, 0));

  return (
    <>
      <ul role="listbox" id={LIST_ID} aria-label="Città" className="flex flex-col">
        {groups.map((group, g) => (
          <li key={group.label ?? g} role="presentation" className="flex flex-col">
            {group.label ? (
              <p
                role="presentation"
                className="px-3 pt-3 pb-1.5 text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase"
              >
                {group.label}
              </p>
            ) : null}
            <ul role="presentation" className="flex flex-col">
              {group.items.map((place, k) => {
                const index = starts[g] + k;
                return (
                  <li
                    key={place.id}
                    id={`${LIST_ID}-${index}`}
                    role="option"
                    aria-selected={place.id === selectedId}
                    onMouseDown={(event) => event.preventDefault()}
                    onPointerMove={() => onActive(index)}
                    onClick={() => onPick(place)}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 select-none",
                      index === active && "bg-muted",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base leading-snug font-medium">{place.name}</span>
                      {place.where ? (
                        <span className="block truncate text-sm leading-snug text-muted-foreground">{place.where}</span>
                      ) : null}
                    </span>
                    <CityBadge place={place} />
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
      {status === "loading" ? (
        <p className="flex min-h-12 items-center px-3 text-sm text-muted-foreground">Cerco nel mondo…</p>
      ) : null}
      {status === "done" && count === 0 ? (
        <p className="px-3 py-3 text-sm leading-snug text-pretty text-muted-foreground">
          Nessuna città si chiama «{query.trim()}». Prova con il nome in italiano o in inglese.
        </p>
      ) : null}
      {status === "error" ? (
        <div className="flex min-h-12 items-center justify-between gap-3 px-3 py-2">
          <p className="text-sm leading-snug text-muted-foreground">La ricerca non risponde.</p>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={retry}
            className="onb-press h-10 shrink-0 rounded-full px-3 text-sm font-medium underline underline-offset-4"
          >
            Riprova
          </button>
        </div>
      ) : null}
      <p className="sr-only" aria-live="polite">
        {status === "done" ? `${count} ${count === 1 ? "città" : "città trovate"}` : ""}
      </p>
    </>
  );
}
