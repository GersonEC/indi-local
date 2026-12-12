"use client";

import { useEffect, useRef, useState } from "react";
import { saveProfile, resetProfile } from "@/lib/profile";
import {
  type Answers,
  type Issue,
  type SavedProfile,
  type StepId,
  buildSteps,
  emailError,
  initialAnswers,
  skippable,
  validate,
} from "./copy";

export function useOnboarding(saved: SavedProfile | null) {
  const [answers, setAnswers] = useState<Answers>(saved?.answers ?? initialAnswers);
  const [rawIndex, setRawIndex] = useState(saved?.index ?? 0);
  const [issue, setIssue] = useState<Issue | null>(null);
  const [live, setLive] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const snapshot = useRef(JSON.stringify({ answers: saved?.answers ?? initialAnswers, index: saved?.index ?? 0 }));

  useEffect(() => {
    const next = JSON.stringify({ answers, index: rawIndex });
    if (next === snapshot.current) return;
    const handle = window.setTimeout(() => {
      snapshot.current = next;
      void saveProfile({ answers, index: rawIndex });
    }, 250);
    return () => window.clearTimeout(handle);
  }, [answers, rawIndex]);

  const steps = buildSteps(answers);
  const index = Math.min(rawIndex, steps.length - 1);
  const step: StepId = steps[index] ?? "role";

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
    if (issue?.field === "email") {
      setIssue(emailError(next.email));
      return;
    }
    setIssue(validate(step, next));
  }

  function submit() {
    const next = validate(step, answers);
    if (next) {
      fail(next);
      return false;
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
    void resetProfile();
  }

  return {
    answers,
    steps,
    index,
    step,
    issue,
    epoch,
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
