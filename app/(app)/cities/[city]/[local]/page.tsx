import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cityData } from "@/components/milano/city-data";
import { LocalProfile } from "@/components/milano/profile";
import { allProfiles, profileById } from "@/components/milano/profiles";

export function generateStaticParams() {
  return allProfiles.map((profile) => ({ city: profile.city, local: profile.id }));
}

function profileIn(city: string, local: string) {
  const profile = profileById(local);
  return profile && profile.city === city ? profile : null;
}

export async function generateMetadata({ params }: PageProps<"/cities/[city]/[local]">): Promise<Metadata> {
  const { city, local } = await params;
  const profile = profileIn(city, local);
  if (!profile) return {};
  return { title: `${profile.name} · INDI ${cityData(city)?.name ?? ""}`, description: profile.bio };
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
  const profile = profileIn(city, local);
  if (!profile) notFound();
  return <LocalProfile p={profile} />;
}
