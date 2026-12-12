"use client";

import { useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as LeafletMap, PointTuple } from "leaflet";
import "leaflet/dist/leaflet.css";
import { cn } from "@/lib/utils";
import { localOf, type Stop } from "./giro";

type Leaflet = typeof import("leaflet");

export type Pin = { stop: Stop; added: boolean; number: number | null };

export type MapPadding = { topLeft: PointTuple; bottomRight: PointTuple };

const MILANO: PointTuple = [45.4642, 9.19];

function popupFor(pin: Pin, onToggle: () => void) {
  const local = localOf(pin.stop.localId);
  const root = document.createElement("div");
  root.className = "mil-pop";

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
  pins,
  route,
  onToggle,
  fitKey,
  fit,
  padding,
  className,
}: {
  pins: Pin[];
  route: Stop[];
  onToggle: (stop: Stop) => void;
  /** The map refits to the pins only when this changes, not on every add or remove. */
  fitKey: string;
  /** Frame these stops instead of every pin. Must be referentially stable. */
  fit?: Stop[];
  padding: (width: number) => MapPadding;
  className?: string;
}) {
  const [L, setL] = useState<Leaflet | null>(null);
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const lastKey = useRef<string | null>(null);
  const toggleRef = useRef(onToggle);
  const paddingRef = useRef(padding);

  useEffect(() => {
    toggleRef.current = onToggle;
    paddingRef.current = padding;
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
    const m = L.map(node, { zoomControl: false, zoomSnap: 0.5 }).setView(MILANO, 13);
    L.control.zoom({ position: "bottomright" }).addTo(m);
    L.tileLayer("https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png", {
      attribution: "© Stadia Maps · © OpenMapTiles · © OpenStreetMap",
      maxZoom: 19,
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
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
  }, [L]);

  useEffect(() => {
    const m = map.current;
    const group = layer.current;
    if (!L || !m || !group) return;
    const fresh = lastKey.current !== fitKey;
    lastKey.current = fitKey;
    group.clearLayers();

    if (route.length > 1) {
      L.polyline(
        route.map((s) => [s.lat, s.lng] as PointTuple),
        { className: "mil-route", weight: 3, dashArray: "1 9", lineCap: "round", interactive: false },
      ).addTo(group);
    }

    pins.forEach((pin, i) => {
      const local = localOf(pin.stop.localId);
      const icon = L.divIcon({
        className: "mil-pin-icon",
        iconSize: [44, 44],
        iconAnchor: [22, 22],
        popupAnchor: [0, -14],
        html: `<span class="mil-pin" ${fresh ? "data-drop" : ""} data-added="${pin.added}" style="--pin-bg:${local.tint};--pin-ink:${local.ink};--i:${i}">${pin.number ?? ""}</span>`,
      });
      L.marker([pin.stop.lat, pin.stop.lng], {
        icon,
        title: pin.stop.name,
        riseOnHover: true,
        zIndexOffset: pin.added ? 1000 : 0,
      })
        .bindPopup(
          () =>
            popupFor(pin, () => {
              toggleRef.current(pin.stop);
              m.closePopup();
            }),
          { closeButton: false, className: "mil-popup", maxWidth: 260, minWidth: 220 },
        )
        .addTo(group);
    });

    if (fresh) {
      const pad = paddingRef.current(el.current?.clientWidth ?? 1024);
      const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const framed = fit ?? pins.map((p) => p.stop);
      if (framed.length) {
        const bounds = L.latLngBounds(framed.map((s) => [s.lat, s.lng] as PointTuple));
        m.fitBounds(bounds, { paddingTopLeft: pad.topLeft, paddingBottomRight: pad.bottomRight, maxZoom: 15, animate });
      } else {
        m.setView(MILANO, 13, { animate });
      }
    }
  }, [L, pins, route, fitKey, fit]);

  return <div ref={el} role="region" aria-label="Mappa di Milano" className={cn("mil-citymap isolate bg-muted", className)} />;
}
