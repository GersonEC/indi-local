import type { Answers } from "@/components/onboarding/copy";

/**
 * What a visitor told us in onboarding that helps plan a trip: nothing else
 * from their saved answers (name, contact, links) is read for this.
 */
export type TripPreferences = {
  interests: string[];
  /** 1 to 4, where 4 means "4 or more". */
  days: number | null;
  pace: "relaxed" | "balanced" | "intense" | null;
};

type InterestInfo = { label: string; keywords: string };

/**
 * The onboarding interests, in English, with the words that find matching
 * places on the map. The places are described in English, so the keywords are
 * too.
 */
export const INTEREST_INFO: Record<string, InterestInfo> = {
  food: { label: "Food & wine", keywords: "food restaurant dining lunch dinner brunch wine tapas osteria breakfast" },
  nature: { label: "Nature & hiking", keywords: "park green nature outdoors woods picnic runs" },
  lake: { label: "Lake & boats", keywords: "lake water boat" },
  art: { label: "Art & history", keywords: "art museum gallery design creative books bookstore history" },
  villages: { label: "Hidden villages", keywords: "woods village escape quiet hidden" },
  crafts: { label: "Crafts", keywords: "workshops artisans craft design" },
  nightlife: { label: "Nightlife", keywords: "nightlife bar cocktails drinks dance music listening rooftop" },
  photo: { label: "Photo spots", keywords: "view panoramic rooftop sunset terrace colorful" },
};

/** The planning details in a saved profile, or null if it holds no interests. */
export function tripPreferences(answers: Answers | null | undefined): TripPreferences | null {
  const interests = (answers?.interests ?? []).filter((value) => value in INTEREST_INFO);
  if (interests.length === 0) return null;
  return {
    interests,
    days: typeof answers?.days === "number" ? answers.days : null,
    pace: answers?.pace ?? null,
  };
}

/** "Food & wine and Nightlife", for sentences and cards. */
export function interestLabels(interests: string[]): string[] {
  return interests.flatMap((value) => (INTEREST_INFO[value] ? [INTEREST_INFO[value].label] : []));
}

/** The keywords that find places for these interests. */
export function interestKeywords(interests: string[]): string {
  return interests.map((value) => INTEREST_INFO[value]?.keywords ?? "").join(" ");
}

export function joinList(items: string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
