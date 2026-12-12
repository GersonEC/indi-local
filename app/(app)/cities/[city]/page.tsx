import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { cities, liveCity } from "@/components/cities/cities";
import { MilanoLocals } from "@/components/milano/locals";
import { readProfile } from "@/lib/db";

export function generateStaticParams() {
  return cities.filter((c) => c.live).map((c) => ({ city: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/cities/[city]">): Promise<Metadata> {
  const city = liveCity((await params).city);
  if (!city) return {};
  return { title: `${city.name} · INDI`, description: `I locals di ${city.name} e i loro posti, su una mappa.` };
}

export default function CityPage({ params }: PageProps<"/cities/[city]">) {
  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <SavedCity params={params} />
    </Suspense>
  );
}

async function SavedCity({ params }: Pick<PageProps<"/cities/[city]">, "params">) {
  const city = liveCity((await params).city);
  if (!city) notFound();
  await io();
  const local = readProfile()?.answers?.role === "live";
  return <MilanoLocals title={local ? `Chi racconta ${city.name} con te` : `Ecco i locals di ${city.name}`} />;
}
