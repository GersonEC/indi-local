import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LocalProfile } from "@/components/milano/profile";
import { profileById, profiles } from "@/components/milano/profiles";

export function generateStaticParams() {
  return profiles.map((profile) => ({ local: profile.id }));
}

export async function generateMetadata({ params }: PageProps<"/milano/[local]">): Promise<Metadata> {
  const profile = profileById((await params).local);
  if (!profile) return {};
  return { title: `${profile.name} · INDI Milano`, description: profile.bio };
}

export default function LocalPage({ params }: PageProps<"/milano/[local]">) {
  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <Profile params={params} />
    </Suspense>
  );
}

async function Profile({ params }: Pick<PageProps<"/milano/[local]">, "params">) {
  const profile = profileById((await params).local);
  if (!profile) notFound();
  return <LocalProfile p={profile} />;
}
