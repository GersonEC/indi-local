import posthog from "posthog-js";
import { tripById } from "@/components/destinations/trips";

export type TrackedEvent =
  | "destination_chosen"
  | "questionnaire_completed"
  | "itinerary_viewed"
  | "itinerary_download_clicked"
  | "itinerary_pay_clicked"
  | "meeting_clicked"
  | "meeting_pay_clicked";

const UID_KEY = "indi:uid";

/** An anonymous id kept in this browser, so the admin can count people and not just clicks. */
function visitorId(): string {
  try {
    const saved = window.localStorage.getItem(UID_KEY);
    if (saved) return saved;
    const fresh = crypto.randomUUID();
    window.localStorage.setItem(UID_KEY, fresh);
    return fresh;
  } catch {
    return "anonymous";
  }
}

/**
 * Records one event with the destination and its region. It is sent as a
 * beacon, so a click that navigates away right after still arrives.
 */
export function track(event: TrackedEvent, destinationId: string, props: Record<string, string | number | boolean> = {}) {
  if (typeof window === "undefined") return;
  const region = tripById(destinationId)?.region ?? "sconosciuta";
  const body = JSON.stringify({ uid: visitorId(), event, destinationId, props });
  const sent = navigator.sendBeacon?.("/api/events", new Blob([body], { type: "application/json" }));
  if (!sent) {
    fetch("/api/events", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  }
  if (posthog.__loaded) posthog.capture(event, { destinationId, region, ...props });
}
