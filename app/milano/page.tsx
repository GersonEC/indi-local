import { Suspense } from "react";
import { io } from "next/cache";
import { answerLabel, type Answers } from "@/components/onboarding/copy";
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
  const answers = readProfile()?.answers;
  const local = answers?.role === "live";
  return (
    <MilanoLocals
      title={local ? "Chi racconta Milano con te" : "Con chi vuoi girare Milano?"}
      facts={answers ? factsFor(answers) : null}
    />
  );
}

function factsFor(answers: Answers) {
  const steps = answers.role === "live" ? (["place"] as const) : (["who", "when", "pace", "budget"] as const);
  const parts = steps.map((step) => answerLabel(step, answers)).filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}
