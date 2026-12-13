import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { liveCity } from "@/components/cities/cities";
import { destinationById, destinations, localsOf } from "@/components/destinations/catalog";
import { DestinationLocalProfile } from "@/components/destinations/local-profile";
import { LocalProfile } from "@/components/milano/profile";
import { profileById, profiles } from "@/components/milano/profiles";

export function generateStaticParams() {
  return [
    ...profiles.map((profile) => ({ city: "milano", local: profile.id })),
    ...destinations.flatMap((d) => localsOf(d.id).map((local) => ({ city: d.id, local: local.id }))),
  ];
}

function destinationLocal(city: string, local: string) {
  const destination = destinationById(city);
  const found = destination ? localsOf(destination.id).find((item) => item.id === local) : undefined;
  return destination && found ? { destination, local: found } : null;
}

export async function generateMetadata({ params }: PageProps<"/cities/[city]/[local]">): Promise<Metadata> {
  const { city, local } = await params;
  const match = destinationLocal(city, local);
  if (match) return { title: `${match.local.name} · INDI ${match.destination.name}`, description: match.local.bio };
  const profile = profileById(local);
  const place = liveCity(city);
  if (!profile || !place) return {};
  return { title: `${profile.name} · INDI ${place.name}`, description: profile.bio };
}

export default function LocalPage({ params }: PageProps<"/cities/[city]/[local]">) {
  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <Profile params={params} />
    </Suspense>
  );
}

async function Profile({ params }: Pick<PageProps<"/cities/[city]/[local]">, "params">) {
  const { city, local } = await params;
  if (destinationLocal(city, local)) return <DestinationLocalProfile id={local} destinationId={city} />;
  const profile = profileById(local);
  if (!profile || !liveCity(city)) notFound();
  return <LocalProfile p={profile} />;
}
