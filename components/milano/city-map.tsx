"use client";

import { useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as LeafletMap, Marker, PointTuple } from "leaflet";
import "leaflet/dist/leaflet.css";
import { cn } from "@/lib/utils";
import type { CityData } from "./city-data";
import { localOf, type Stop } from "./giro";

type Leaflet = typeof import("leaflet");

export type Pin = {
  stop: Stop;
  added: boolean;
  /** A stop of the assistant's itinerary, not yet added by the visitor. */
  planned?: boolean;
  number: number | null;
};

export type MapPadding = { topLeft: PointTuple; bottomRight: PointTuple };

/**
 * Brings one place into focus: highlights its pin and flies to it. The token
 * changes on every request, so asking for the same place twice flies again.
 */
export type MapFocus = { id: string; token: number };

/** Zoom level that shows a place with its neighbourhood around it. */
const FOCUS_ZOOM = 15;

function popupFor(pin: Pin, onToggle: () => void, onEscape: () => void) {
  const local = localOf(pin.stop.localId);
  const root = document.createElement("div");
  root.className = "mil-pop";
  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    onEscape();
  });

  const who = document.createElement("span");
  who.className = "mil-pop-who";
  who.style.background = local.tint;
  who.style.color = local.ink;
  who.textContent = local.name;

  const name = document.createElement("strong");
  name.textContent = pin.stop.name;
  root.append(who, name);

  if (pin.stop.tagline) {
    const tagline = document.createElement("span");
    tagline.className = "mil-pop-tag";
    tagline.textContent = pin.stop.tagline;
    root.append(tagline);
  }

  const button = document.createElement("button");
  button.type = "button";
  button.className = "mil-pop-btn";
  button.dataset.added = String(pin.added);
  button.textContent = pin.added ? "Togli dall’itinerario" : "Aggiungi all’itinerario";
  button.addEventListener("click", onToggle);
  root.append(button);
  return root;
}

export function CityMap({
  city,
  pins,
  route,
  plan,
  both = false,
  choosing = false,
  onToggle,
  fitKey,
  fit,
  padding,
  focus,
  onClearFocus,
  touchDrag = true,
  className,
}: {
  city: CityData;
  pins: Pin[];
  route: Stop[];
  /** The assistant's itinerary, day by day, drawn as a line through the stops of each day. */
  plan?: Stop[][] | null;
  /** The visitor's own itinerary is drawn too, so it is styled apart from the assistant's. */
  both?: boolean;
  /** The assistant is choosing places: pins light up and shrink in a random order. */
  choosing?: boolean;
  onToggle: (stop: Stop) => void;
  /** The map refits to the pins only when this changes, not on every add or remove. */
  fitKey: string;
  /** Frame these stops instead of every pin. Must be referentially stable. */
  fit?: Stop[];
  padding: (width: number) => MapPadding;
  /** The place to highlight. It must also be in `pins`. */
  focus?: MapFocus | null;
  /** The visitor clicked the empty map, so the highlight can go. */
  onClearFocus?: () => void;
  /** False where the map sits in a scrolling page: one finger scrolls the page, two still zoom. */
  touchDrag?: boolean;
  className?: string;
}) {
  const [L, setL] = useState<Leaflet | null>(null);
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const markers = useRef<Map<string, Marker>>(new Map());
  const lastKey = useRef<string | null>(null);
  const toggleRef = useRef(onToggle);
  const paddingRef = useRef(padding);
  const clearFocusRef = useRef(onClearFocus);
  /** The stop whose popup button was used from the keyboard; its pin gets focus back once the pins are redrawn. */
  const refocus = useRef<string | null>(null);
  const focusId = focus?.id ?? null;
  const { center, zoom } = city;

  useEffect(() => {
    toggleRef.current = onToggle;
    paddingRef.current = padding;
    clearFocusRef.current = onClearFocus;
  });

  useEffect(() => {
    let live = true;
    import("leaflet").then((mod) => {
      if (live) setL(mod.default ?? mod);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const node = el.current;
    if (!L || !node) return;
    const dragging = touchDrag || !window.matchMedia("(pointer: coarse)").matches;
    const m = L.map(node, { zoomControl: false, zoomSnap: 0.5, dragging }).setView(center, zoom);
    L.control.zoom({ position: "bottomright" }).addTo(m);
    L.tileLayer("https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png", {
      attribution: "© Stadia Maps · © OpenMapTiles · © OpenStreetMap",
      maxZoom: 19,
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    m.on("click", () => clearFocusRef.current?.());
    map.current = m;
    lastKey.current = null;
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(node);
    return () => {
      observer.disconnect();
      m.remove();
      map.current = null;
      layer.current = null;
    };
  }, [L, center, zoom, touchDrag]);

  useEffect(() => {
    const m = map.current;
    const group = layer.current;
    if (!L || !m || !group) return;
    const fresh = lastKey.current !== fitKey;
    lastKey.current = fitKey;
    group.clearLayers();
    markers.current.clear();
    const pad = paddingRef.current(el.current?.clientWidth ?? 1024);

    if (route.length > 1) {
      L.polyline(
        route.map((s) => [s.lat, s.lng] as PointTuple),
        { className: "mil-route", weight: 3, dashArray: "1 9", lineCap: "round", interactive: false },
      ).addTo(group);
    }

    // The days are joined too: a lighter line from the last stop of one day
    // to the first of the next, so the whole itinerary reads as one route.
    const days = (plan ?? []).filter((day) => day.length > 0);
    // Once the last pin has started to land: the pins' stagger stops growing after the seventh (milano.css).
    const planned = days.reduce((n, day) => n + day.length, 0);
    const routeDelay = Math.min(Math.max(planned - 1, 0), 6) * 160 + 300;
    for (let d = 1; d < days.length; d++) {
      const from = days[d - 1][days[d - 1].length - 1];
      const to = days[d][0];
      L.polyline(
        [
          [from.lat, from.lng],
          [to.lat, to.lng],
        ],
        { className: "mil-route-plan mil-route-link", weight: 3, lineCap: "round", interactive: false },
      ).addTo(group);
    }
    for (const day of days) {
      if (day.length < 2) continue;
      const line = L.polyline(
        day.map((s) => [s.lat, s.lng] as PointTuple),
        { className: "mil-route-plan", weight: 4, lineCap: "round", lineJoin: "round", interactive: false },
      ).addTo(group);
      const path = line.getElement() as SVGElement | undefined;
      if (path) {
        path.setAttribute("pathLength", "1");
        // Draw after the pins have dropped, and only the first time.
        if (fresh) {
          path.setAttribute("data-draw", "");
          path.style.setProperty("--route-delay", `${routeDelay}ms`);
        }
      }
    }

    pins.forEach((pin, i) => {
      const local = localOf(pin.stop.localId);
      const icon = L.divIcon({
        className: "mil-pin-icon",
        iconSize: [44, 44],
        iconAnchor: [22, 22],
        popupAnchor: [0, -14],
        html: `<span class="mil-pin" ${fresh && !pin.planned ? "data-drop" : ""} data-added="${pin.added}" ${pin.planned ? `data-plan="true" ${fresh ? "data-plan-in" : ""}` : ""} data-focus="${pin.stop.id === focusId}" style="--pin-bg:${local.tint};--pin-ink:${local.ink};--i:${i};--n:${(pin.number ?? 1) - 1}">${pin.number ?? ""}</span>`,
      });
      const marker = L.marker([pin.stop.lat, pin.stop.lng], {
        icon,
        title: pin.stop.name,
        riseOnHover: true,
        zIndexOffset: pin.stop.id === focusId ? 2000 : pin.planned ? 1500 : pin.added ? 1000 : 0,
      })
        .bindPopup(
          () =>
            popupFor(
              pin,
              () => {
                if (document.activeElement?.closest(".mil-popup")) refocus.current = pin.stop.id;
                toggleRef.current(pin.stop);
                m.closePopup();
              },
              () => {
                m.closePopup();
                marker.getElement()?.focus();
              },
            ),
          {
            closeButton: false,
            className: "mil-popup",
            maxWidth: 260,
            minWidth: 220,
            // Keep the popup clear of the floating locals bar and side panel.
            autoPanPaddingTopLeft: pad.topLeft,
            autoPanPaddingBottomRight: pad.bottomRight,
          },
        )
        .addTo(group);
      // Leaflet leaves focus on the pin; opened from the keyboard, the popup's button takes it.
      marker.on("popupopen", (event) => {
        if (document.activeElement !== marker.getElement()) return;
        event.popup.getElement()?.querySelector<HTMLElement>(".mil-pop-btn")?.focus();
      });
      markers.current.set(pin.stop.id, marker);
    });

    if (refocus.current) {
      const target = markers.current.get(refocus.current)?.getElement() ?? el.current;
      refocus.current = null;
      target?.focus();
    }

    if (fresh) {
      const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const framed = fit ?? pins.map((p) => p.stop);
      if (framed.length) {
        const bounds = L.latLngBounds(framed.map((s) => [s.lat, s.lng] as PointTuple));
        m.fitBounds(bounds, { paddingTopLeft: pad.topLeft, paddingBottomRight: pad.bottomRight, maxZoom: 15, animate });
      } else {
        m.setView(center, zoom, { animate });
      }
    }
  }, [L, pins, route, plan, fitKey, fit, focusId, center, zoom]);

  // Flies to the focused place once its pin is on the map, then opens its
  // popup. The pins and the route are left as they are.
  useEffect(() => {
    const m = map.current;
    const marker = focusId ? markers.current.get(focusId) : undefined;
    if (!L || !m || !marker) return;
    const at = marker.getLatLng();
    const pad = paddingRef.current(el.current?.clientWidth ?? 1024);
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const openPopup = () => marker.openPopup();
    m.once("moveend", openPopup);
    m.fitBounds(L.latLngBounds([at, at]), {
      paddingTopLeft: pad.topLeft,
      paddingBottomRight: pad.bottomRight,
      maxZoom: FOCUS_ZOOM,
      animate,
    });
    return () => {
      m.off("moveend", openPopup);
    };
    // The token is the trigger: the same place can be asked for again.
  }, [L, focusId, focus?.token]);

  // While the assistant is choosing, a few random pins light up and shrink
  // every beat. Each beat looks the markers up again, since a redraw replaces them.
  useEffect(() => {
    if (!choosing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers = new Set<number>();
    const pinned = markers.current;
    const beat = window.setInterval(() => {
      const all = [...pinned.values()];
      for (let n = 0; n < 2 && all.length > 0; n++) {
        const pin = all[Math.floor(Math.random() * all.length)].getElement()?.querySelector<HTMLElement>(".mil-pin");
        if (!pin) continue;
        // The drop-in animation would come back when the pulse ends.
        pin.removeAttribute("data-drop");
        pin.dataset.pulse = "";
        const clear = window.setTimeout(() => {
          delete pin.dataset.pulse;
          timers.delete(clear);
        }, 720);
        timers.add(clear);
      }
    }, 170);
    return () => {
      window.clearInterval(beat);
      timers.forEach((timer) => window.clearTimeout(timer));
      for (const marker of pinned.values()) delete marker.getElement()?.querySelector<HTMLElement>(".mil-pin")?.dataset.pulse;
    };
  }, [choosing]);

  return <div ref={el} role="region" aria-label={`Mappa di ${city.name}`} data-plan={plan && plan.length > 0 ? "" : undefined} data-both={both ? "" : undefined} className={cn("mil-citymap isolate bg-muted", className)} />;
}
