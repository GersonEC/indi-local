import { Suspense } from "react";
import { io } from "next/cache";
import { Onboarding } from "@/components/onboarding/onboarding";
import { readProfile } from "@/lib/db";

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <SavedOnboarding />
    </Suspense>
  );
}

async function SavedOnboarding() {
  await io();
  return <Onboarding saved={readProfile()} />;
}
