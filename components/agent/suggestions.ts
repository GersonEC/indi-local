/**
 * The quick suggestions above the chat composer. Each one sends its `prompt`
 * to the agent as if the visitor had typed it, so the agent answers with the
 * same tools (guides, places, itinerary) as for any question.
 *
 * The list is static for now. To make it dynamic, change `suggestionsFor`:
 * it already receives the context a smarter list would need, and nothing
 * else in the chat depends on where the suggestions come from.
 */

/**
 * Asks for an itinerary from what the visitor saved in onboarding. It says not
 * to ask questions first, because the client fills in their saved interests.
 */
export const ITINERARY_PROMPT =
  "Create an itinerary for me from my saved interests. Don't ask me anything first, just build it.";

export type Suggestion = {
  id: string;
  /** The badge text. Keep it to a few words. */
  label: string;
  /** What is sent to the agent. */
  prompt: string;
};

export type SuggestionContext = {
  /** The visitor saved interests in onboarding, so an itinerary can use them. */
  hasSavedInterests: boolean;
};

/** The ten starting points, in the order they are shown. Each one is answered from the map's data. */
const TOP_SUGGESTIONS: Suggestion[] = [
  { id: "itinerary", label: "Create an itinerary", prompt: "Create an itinerary for me." },
  { id: "guides", label: "Best guides here", prompt: "Show me the best guides in Milano." },
  { id: "eat", label: "Best place to eat", prompt: "Where is the best place to eat?" },
  { id: "coffee", label: "Coffee & breakfast", prompt: "Where can I get a good coffee or breakfast?" },
  { id: "rooftop", label: "Rooftop drinks", prompt: "Show me a rooftop for drinks." },
  { id: "work", label: "Places to work", prompt: "Where can I work from a cafe?" },
  { id: "people", label: "Meet new people", prompt: "Where can I meet new people?" },
  { id: "night", label: "A night out", prompt: "Where should I go for a night out?" },
  { id: "outdoors", label: "Relax outdoors", prompt: "Where can I relax outdoors?" },
  { id: "culture", label: "Books & art", prompt: "Show me places for books and art." },
];

export function suggestionsFor(context: SuggestionContext): Suggestion[] {
  return TOP_SUGGESTIONS.map((suggestion) =>
    suggestion.id === "itinerary" && context.hasSavedInterests
      ? { ...suggestion, label: "Itinerary for me", prompt: ITINERARY_PROMPT }
      : suggestion,
  );
}
