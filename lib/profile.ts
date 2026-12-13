"use server";

import type { SavedProfile } from "@/components/onboarding/copy";
import { tripPreferences, type TripPreferences } from "@/components/milano/preferences";
import { clearProfile, readProfile, writeProfile } from "@/lib/db";

export async function saveProfile(profile: SavedProfile) {
  writeProfile(profile);
}

export async function resetProfile() {
  clearProfile();
}

/**
 * The planning details in the visitor's saved onboarding answers (interests,
 * days, pace), or null. Nothing else in the profile leaves the server here.
 */
export async function loadTripPreferences(): Promise<TripPreferences | null> {
  try {
    return tripPreferences(readProfile()?.answers);
  } catch {
    return null;
  }
}
