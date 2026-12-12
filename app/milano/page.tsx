import { Suspense } from "react";
import { io } from "next/cache";
import { MilanoLocals } from "@/components/milano/locals";
import { readProfile } from "@/lib/db";

export default function Milano() {
  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <SavedMilano />
    </Suspense>
  );
}

async function SavedMilano() {
  await io();
  const local = readProfile()?.answers?.role === "live";
  return <MilanoLocals title={local ? "Chi racconta Milano con te" : "Ecco i locals di Milano"} />;
}
