import type { Metadata } from "next";
import { Landing } from "@/components/landing/landing";

export const metadata: Metadata = {
  title: "Viaggia con un local · INDI",
  description: "Non viaggiare da turista. Scegli i posti dai video di chi ci vive e vivili con un local.",
};

export default function Home() {
  return <Landing />;
}
