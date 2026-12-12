import type { Metadata } from "next";
import { MilanoItinerary } from "@/components/milano/itinerary-view";

export const metadata: Metadata = {
  title: "Il tuo itinerario · INDI Milano",
  description: "Le tappe che hai scelto a Milano e i locals che te le consigliano.",
};

export default function ItineraryPage() {
  return <MilanoItinerary />;
}
