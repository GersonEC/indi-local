"use server";

import type { SavedProfile } from "@/components/onboarding/copy";
import { clearProfile, writeProfile } from "@/lib/db";

export async function saveProfile(profile: SavedProfile) {
  writeProfile(profile);
}

export async function resetProfile() {
  clearProfile();
}
