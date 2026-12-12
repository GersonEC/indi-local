import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { liveCity } from "@/components/cities/cities";
import { LocalProfile } from "@/components/milano/profile";
import { profileById, profiles } from "@/components/milano/profiles";

export function generateStaticParams() {
  return profiles.map((profile) => ({ city: "milano", local: profile.id }));
}

export async function generateMetadata({ params }: PageProps<"/cities/[city]/[local]">): Promise<Metadata> {
  const { city, local } = await params;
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
  const profile = profileById(local);
  if (!profile || !liveCity(city)) notFound();
  return <LocalProfile p={profile} />;
}
