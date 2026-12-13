export type ItineraryOrder = {
  kind: "itinerario";
  destinationId: string;
  days: number;
  stops: number;
  email: string;
  amount: number;
};

export type MeetingOrder = {
  kind: "incontro";
  destinationId: string;
  localId: string;
  /** "2026-12-24" */
  date: string;
  people: number;
  email: string;
  amount: number;
};

type Order = ItineraryOrder | MeetingOrder;

function key(kind: Order["kind"], id: string) {
  return `indi:ordine:${kind}:${id}`;
}

export function saveOrder(order: Order) {
  const id = order.kind === "incontro" ? order.localId : order.destinationId;
  try {
    window.sessionStorage.setItem(key(order.kind, id), JSON.stringify(order));
  } catch {}
}

export function readOrderRaw(kind: Order["kind"], id: string): string | null {
  try {
    return window.sessionStorage.getItem(key(kind, id));
  } catch {
    return null;
  }
}

export function parseOrder<K extends Order["kind"]>(kind: K, raw: string | null): Extract<Order, { kind: K }> | null {
  try {
    const order = raw ? (JSON.parse(raw) as Order) : null;
    return order?.kind === kind ? (order as Extract<Order, { kind: K }>) : null;
  } catch {
    return null;
  }
}

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
