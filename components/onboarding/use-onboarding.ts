"use client";

import { useEffect, useRef, useState } from "react";
import { saveLocal } from "@/lib/leads";
import {
  type Answers,
  type Issue,
  type SavedProfile,
  type StepId,
  buildSteps,
  initialAnswers,
  skippable,
  validate,
} from "./copy";
import { resetProfile, saveProfile } from "./saved";

/** Profiles saved before the destination step assumed Milano, the only open city. */
function resume(saved: SavedProfile | null): { answers: Answers; index: number } {
  if (!saved) return { answers: initialAnswers, index: 0 };
  if (saved.answers.city || saved.index === 0) {
    return { answers: saved.answers, index: saved.index };
  }
  return { answers: { ...saved.answers, city: "milano" }, index: saved.index + 1 };
}

export function useOnboarding(saved: SavedProfile | null) {
  const resumed = resume(saved);
  const [answers, setAnswers] = useState<Answers>(resumed.answers);
  const [rawIndex, setRawIndex] = useState(resumed.index);
  const [issue, setIssue] = useState<Issue | null>(null);
  const [live, setLive] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [saving, setSaving] = useState(false);
  const snapshot = useRef(JSON.stringify({ answers: resumed.answers, index: resumed.index }));

  useEffect(() => {
    const next = JSON.stringify({ answers, index: rawIndex });
    if (next === snapshot.current) return;
    const handle = window.setTimeout(() => {
      snapshot.current = next;
      saveProfile({ answers, index: rawIndex });
    }, 250);
    return () => window.clearTimeout(handle);
  }, [answers, rawIndex]);

  const steps = buildSteps(answers);
  const index = Math.min(rawIndex, steps.length - 1);
  const step: StepId = steps[index] ?? "city";

  function fail(next: Issue) {
    setIssue(next);
    setLive(true);
    requestAnimationFrame(() => {
      const root = document.getElementById(`field-${next.field}`);
      if (!root) return;
      const target = root.matches("input, textarea, select, button")
        ? (root as HTMLElement)
        : root.querySelector<HTMLElement>("input, textarea, select, button");
      target?.focus();
    });
  }

  function update(partial: Partial<Answers>, advance = false) {
    setAnswers((prev) => ({ ...prev, ...partial }));
    setIssue(null);
    setLive(false);
    if (advance) setRawIndex((current) => current + 1);
  }

  function bumpGroup(delta: number) {
    setAnswers((prev) => {
      if (prev.group !== "friends" && prev.group !== "family") return prev;
      const max = prev.group === "family" ? 8 : 12;
      const groupSize = Math.min(max, Math.max(2, prev.groupSize + delta));
      return { ...prev, groupSize };
    });
  }

  function onEdit(partial: Partial<Answers>) {
    const next = { ...answers, ...partial };
    setAnswers(next);
    if (!live) return;
    setIssue(validate(step, next));
  }

  async function submit() {
    if (saving) return false;
    const next = validate(step, answers);
    if (next) {
      fail(next);
      return false;
    }
    if (step === "contact") {
      setSaving(true);
      const result = await saveLocal({
        name: answers.name,
        channel: answers.channel,
        contact: answers.contact,
        answers,
      }).catch(() => ({ ok: false as const }));
      setSaving(false);
      if (!result.ok) {
        fail({ field: "contact", message: "Non siamo riusciti a salvare il contatto. Riprova." });
        return false;
      }
    }
    setIssue(null);
    setLive(false);
    if (index < steps.length - 1) setRawIndex((current) => current + 1);
    return true;
  }

  function skip() {
    if (!skippable(step, answers)) return;
    setIssue(null);
    setLive(false);
    setRawIndex((current) => current + 1);
  }

  function back() {
    setIssue(null);
    setLive(false);
    setRawIndex((current) => Math.max(0, Math.min(current, steps.length - 1) - 1));
  }

  function reset() {
    snapshot.current = JSON.stringify({ answers: initialAnswers, index: 0 });
    setAnswers(initialAnswers);
    setRawIndex(0);
    setIssue(null);
    setLive(false);
    setEpoch((current) => current + 1);
    resetProfile();
  }

  return {
    answers,
    steps,
    index,
    step,
    issue,
    epoch,
    saving,
    optional: skippable(step, answers),
    update,
    onEdit,
    bumpGroup,
    submit,
    skip,
    back,
    reset,
    fail,
  };
}

export type Onboarding = ReturnType<typeof useOnboarding>;
