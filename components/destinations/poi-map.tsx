"use client";

import { useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as LeafletMap, Marker, PointTuple } from "leaflet";
import "leaflet/dist/leaflet.css";
import { cn } from "@/lib/utils";
import {
  avatarOf,
  latLng,
  lookOf,
  posterOf,
  profileHref,
  videoIsApprox,
  videoOf,
  type Destination,
  type LocalProfile,
  type Poi,
} from "./catalog";

type Leaflet = typeof import("leaflet");

export type PoiPin = { poi: Poi; local: LocalProfile | null };

export type MapPadding = { topLeft: PointTuple; bottomRight: PointTuple };

/** Brings one point into focus. A new token flies there again, even for the same point. */
export type PoiFocus = { id: string; token: number };

const FOCUS_ZOOM = 12;

function popupFor(pin: PoiPin, onOpenLocal: (href: string) => void) {
  const root = document.createElement("div");
  root.className = "dst-pop";

  const src = videoOf(pin.poi.id);
  if (src) {
    const frame = document.createElement("div");
    frame.className = "dst-pop-media";
    const video = document.createElement("video");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    video.src = src;
    video.poster = posterOf(pin.poi.id);
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "");
    video.preload = "auto";
    video.autoplay = !still;
    video.controls = still;
    video.setAttribute("aria-label", `Video: ${pin.poi.name}`);
    frame.append(video);
    if (videoIsApprox(pin.poi.id)) {
      const note = document.createElement("span");
      note.className = "dst-pop-note";
      note.textContent = "Video della zona";
      frame.append(note);
    }
    root.append(frame);
  }

  const city = document.createElement("span");
  city.className = "dst-pop-city";
  city.textContent = pin.poi.city;

  const name = document.createElement("strong");
  name.textContent = pin.poi.name;

  const text = document.createElement("p");
  text.textContent = pin.poi.description;
  root.append(city, name, text);

  if (pin.local) {
    const href = profileHref(pin.local);
    const link = document.createElement("a");
    link.className = "dst-pop-local";
    link.href = href;
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      onOpenLocal(href);
    });
    const face = document.createElement("img");
    face.src = avatarOf(pin.local);
    face.alt = "";
    face.width = 28;
    face.height = 28;
    const label = document.createElement("span");
    label.textContent = `Vivi questa tappa con ${pin.local.name}`;
    link.append(face, label);
    root.append(link);
  }
  return root;
}

export function PoiMap({
  destination,
  pins,
  plan,
  frame,
  padding,
  focus,
  onClearFocus,
  onOpenLocal,
  className,
}: {
  destination: Destination;
  pins: PoiPin[];
  /** An itinerary, day by day: its points are numbered in order and joined by a route, the other pins step back. */
  plan?: Poi[][] | null;
  /** The map reframes only when the key changes. Without points it shows the destination's own center and zoom. */
  frame: { key: string; pois?: Poi[] };
  padding: (width: number) => MapPadding;
  focus?: PoiFocus | null;
  onClearFocus?: () => void;
  onOpenLocal: (href: string) => void;
  className?: string;
}) {
  const [L, setL] = useState<Leaflet | null>(null);
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const markers = useRef<Map<string, Marker>>(new Map());
  const lastKey = useRef<string | null>(null);
  const paddingRef = useRef(padding);
  const clearFocusRef = useRef(onClearFocus);
  const openLocalRef = useRef(onOpenLocal);
  const focusId = focus?.id ?? null;
  const look = lookOf(destination);

  useEffect(() => {
    paddingRef.current = padding;
    clearFocusRef.current = onClearFocus;
    openLocalRef.current = onOpenLocal;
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
    const m = L.map(node, { zoomControl: false, zoomSnap: 0.1, zoomDelta: 1, wheelPxPerZoomLevel: 120 }).setView(
      latLng(destination.map.center),
      destination.map.zoom,
    );
    L.control.zoom({ position: "bottomright" }).addTo(m);
    L.tileLayer("https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png", {
      attribution: "© Stadia Maps · © OpenMapTiles · © OpenStreetMap",
      maxZoom: 19,
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    m.on("click", () => clearFocusRef.current?.());
    m.on("popupopen", (event) => {
      const video = event.popup.getElement()?.querySelector("video");
      if (video?.autoplay) video.play().catch(() => {});
    });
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
  }, [L, destination]);

  useEffect(() => {
    const m = map.current;
    const group = layer.current;
    if (!L || !m || !group) return;
    const fresh = lastKey.current !== frame.key;
    lastKey.current = frame.key;
    group.clearLayers();
    markers.current.clear();
    const pad = paddingRef.current(el.current?.clientWidth ?? 1024);

    const days = (plan ?? []).filter((day) => day.length > 0);
    const numbers = new Map(days.flat().map((poi, i) => [poi.id, i + 1]));
    // From the last stop of one day to the first of the next: the travel between them.
    for (let d = 1; d < days.length; d++) {
      const from = days[d - 1][days[d - 1].length - 1];
      L.polyline([latLng(from.coords), latLng(days[d][0].coords)], {
        className: "mil-route-plan mil-route-link",
        weight: 3,
        lineCap: "round",
        interactive: false,
      }).addTo(group);
    }
    for (const day of days) {
      if (day.length < 2) continue;
      const line = L.polyline(
        day.map((poi) => latLng(poi.coords)),
        { className: "mil-route-plan", weight: 4, lineCap: "round", lineJoin: "round", interactive: false },
      ).addTo(group);
      const path = line.getElement() as SVGElement | undefined;
      if (path) {
        path.setAttribute("pathLength", "1");
        // Drawn once the numbered pins are down, and only the first time.
        if (fresh) {
          path.setAttribute("data-draw", "");
          path.style.setProperty("--route-delay", `${Math.min(numbers.size, 16) * 90 + 300}ms`);
        }
      }
    }

    pins.forEach((pin, i) => {
      const focused = pin.poi.id === focusId;
      const number = numbers.get(pin.poi.id);
      const html = number
        ? `<span class="dst-pin dst-pin-num" ${fresh ? "data-plan-in" : ""} data-focus="${focused}" style="--pin-ring:${look.tint};--n:${number - 1}">${number}</span>`
        : pin.local
          ? `<span class="dst-pin dst-pin-face" ${fresh ? "data-drop" : ""} data-focus="${focused}" style="--i:${i}"><img src="${avatarOf(pin.local)}" alt="" width="34" height="34"></span>`
          : `<span class="dst-pin dst-pin-dot" ${fresh ? "data-drop" : ""} data-focus="${focused}" style="--pin-bg:${look.ink};--i:${i}"></span>`;
      const size = number ? 36 : pin.local ? 40 : 24;
      const icon = L.divIcon({
        className: "dst-pin-icon",
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        popupAnchor: [0, -size / 2 + 4],
        html,
      });
      const marker = L.marker(latLng(pin.poi.coords), {
        icon,
        title: number
          ? `Tappa ${number}: ${pin.poi.name}`
          : pin.local
            ? `${pin.poi.name} · consigliato da ${pin.local.name}`
            : pin.poi.name,
        alt: pin.poi.name,
        riseOnHover: true,
        zIndexOffset: focused ? 2000 : number ? 1500 : pin.local ? 500 : 0,
      })
        .bindPopup(() => popupFor(pin, (href) => openLocalRef.current(href)), {
          closeButton: true,
          className: "mil-popup dst-popup",
          maxWidth: 280,
          minWidth: 240,
          autoPanPaddingTopLeft: pad.topLeft,
          autoPanPaddingBottomRight: pad.bottomRight,
        })
        .addTo(group);
      // Otherwise a numbered pin is read out as just its number.
      if (number) marker.getElement()?.setAttribute("aria-label", `Tappa ${number}: ${pin.poi.name}`);
      markers.current.set(pin.poi.id, marker);
    });

    if (!fresh) return;
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size = m.getSize();
    const room = L.point(size.x - pad.topLeft[0] - pad.bottomRight[0], size.y - pad.topLeft[1] - pad.bottomRight[1]);
    if (frame.pois?.length) {
      const bounds = L.latLngBounds(frame.pois.map((poi) => latLng(poi.coords)));
      m.fitBounds(bounds, { paddingTopLeft: pad.topLeft, paddingBottomRight: pad.bottomRight, maxZoom: FOCUS_ZOOM, animate });
      return;
    }
    // The destination's own center and zoom, placed in the middle of the part of the
    // map the panels leave free. On a small screen it zooms out until every point fits.
    const all = L.latLngBounds(destination.pois.map((poi) => latLng(poi.coords)));
    const fitting = room.x > 0 && room.y > 0 ? m.getBoundsZoom(all, false, L.point(size.x - room.x, size.y - room.y)) : destination.map.zoom;
    const zoom = Math.min(destination.map.zoom, fitting);
    const shift = L.point((pad.topLeft[0] - pad.bottomRight[0]) / 2, (pad.topLeft[1] - pad.bottomRight[1]) / 2);
    const center = m.unproject(m.project(latLng(destination.map.center), zoom).subtract(shift), zoom);
    m.setView(center, zoom, { animate });
  }, [L, pins, plan, frame, focusId, destination, look.ink, look.tint]);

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
    // The token is the trigger: the same point can be asked for again.
  }, [L, focusId, focus?.token]);

  return (
    <div
      ref={el}
      role="region"
      aria-label={`Mappa: ${destination.name}`}
      data-plan={plan?.length ? "" : undefined}
      className={cn("mil-citymap dst-map isolate bg-muted", className)}
    />
  );
}
