# INDI

A local prototype of INDI. Travelers and people who live in a city answer the same questions, then meet on a map of Milano. The interface is in Italian.

## Run it

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

This repo uses pnpm (`packageManager` in `package.json`). Next.js wants Node.js 20.9 or newer.

`pnpm build` then `pnpm start` runs the production server. `pnpm lint` runs ESLint.

## The screens

`/` is the landing page: a Firenze hero, the three problems INDI solves, how it works in four steps, the city tickets, one panel for travelers and one for locals. Every "start" button goes to `/onboarding`. It is in `components/landing/` and has no site header; every other page sits in the `app/(app)` route group, whose layout adds it.

`/onboarding` is the onboarding, for travelers only for now: everyone starts with `role: "trip"` (`initialAnswers` in `components/onboarding/copy.ts`). The local and "both" steps are still in the code but nothing reaches them, since the question that picked the role is gone. A card fills in as you go. The last step has one button, **Vedi il tuo itinerario per …**, which opens the map of the city picked with `?assistant=itinerary` (`tripItineraryHref` in `components/onboarding/copy.ts`): the map opens with the itinerary proposed from the answers already on it. On Milano the assistant plans it; on the other destinations it is planned from their own points (`planTrip` in `components/destinations/plan.ts`), numbered on the map day by day, with the days in the side panel and **Giorno per giorno** leading to the full itinerary page.

`/cities` lists Italian cities as tickets. Only Milano is open; the others say "In arrivo" and don't link anywhere. The list, colors, and photos are in `components/cities/cities.ts`. A city with `photo: null` shows its initial instead.

`/cities/milano` is a map with five locals: Iris, Fabiana, Sabrina, Christian, and Erica. With nobody picked, the side panel shows everyone's videos. Once there is an itinerary (the assistant's proposal, or the visitor's own), it is listed on the left of the map, day by day when the assistant planned it, and the videos panel steps aside; **Video** in the locals bar opens or closes it, and picking a local opens it. Pick one and the panel and pins narrow to their places. A pin or a video adds that place to a giro. The giro lives in component state and is gone after a refresh. Each person has a page at `/cities/milano/[id]`: portrait, three self-guided routes (Tranquillo, Curioso, Selvaggio), reviews, and a booking column. Any other city slug is a 404.

The old `/milano` and `/milano/[id]` URLs redirect to the new ones (`redirects` in `next.config.ts`).

### The assistant on `/cities/milano`

A chat bubble is docked in the bottom right corner of the map, next to the itinerary bar, and on the profile and itinerary pages under `/cities/milano`. It is mounted once in `app/(app)/cities/layout.tsx`, so the conversation survives moving between them. It opens an ElevenLabs voice and text agent over the side panel. The agent answers from the same static data as the map. It calls three client tools (`components/agent/agent-chat.tsx`): `search_places` finds places, `search_guides` finds the five locals (both in `components/milano/search.ts`), and `create_itinerary` builds a day-by-day plan from the places (`components/milano/plan.ts`). Matches show up as place cards, guide cards and an itinerary card. **View on map** on a card minimizes the chat and highlights that place on the map. It does not touch the selected local or the giro; the place is added to the pins already shown, and a click on the empty map clears the highlight.

**Filters.** A row of chips under the guides at the top of the map filters the places by theme: the onboarding interests (food, nightlife, art, nature, lake, villages, crafts, photo) plus coffee and work (`components/milano/filters.ts`). The places carry no category of their own, so a place belongs to a theme when its name or description uses that theme's words, the same ones the assistant searches with. Several chips show the places in any of them, each chip counts what it would show in the guide being looked at, and the map reframes to what is left. Places already in the visitor's itinerary stay on the map.

**Itineraries.** An empty chat offers to create an itinerary from the interests saved in onboarding (interests, days and pace; `components/milano/preferences.ts`). They are read from the browser's saved profile (`components/onboarding/saved.ts`) and never sent to ElevenLabs: the agent calls `create_itinerary` with only what the visitor said, and the client fills in the rest from the saved answers. The itinerary goes straight to the map: the chat closes (unless it is pinned) and leaves a one-line note, the side panel lists the stops by day, and the bottom bar holds the actions. An itinerary asked for from onboarding (**Vedi il tuo itinerario per Milano**, which opens `/cities/milano?assistant=itinerary`) is the visitor's own decision, so it is saved straight away as their itinerary (the old one stays as the previous one) and the bar shows **Vedi itinerario**. Any other itinerary is a proposal: nothing is saved until the visitor presses **Approva itinerario** (when nothing is saved yet) or **Aggiungi**, which puts the plan's places after the ones already saved (`useGiro().addMany`), or **Sostituisci**, which replaces them (`useGiro().replaceAll`), in the map's bottom bar. Until then the visitor's own places step back. When the visitor already has places saved, a dropdown in the bottom bar offers **Il mio / Proposta dell’AI / Entrambi** to look at either itinerary or both on the map (their own dotted and white, the assistant's solid and dark, numbered as one itinerary), and the map reframes for each. Replacing never loses the old itinerary: it is kept as the previous one in the browser (`useGiro().previous`), though the bar no longer offers a button to swap it back.

It needs `ELEVENLABS_API_KEY` in `.env`. The agent, its prompt and its tools live on ElevenLabs. `agents.json`, `agent_configs/` and `tool_configs/` are the CLI's local copies. The tools in `tool_configs/` (`search-places.json`, `search-guides.json`, `create-itinerary.json`) are created on the agent, and its prompt names them. Change one of these and push it with the ElevenLabs CLI, or the agent will not know.

## Configuration and deploying

The only secret is `ELEVENLABS_API_KEY`. It powers the assistant and is read on the server only: `lib/elevenlabs-server.ts` and `app/api/elevenlabs/session/route.ts` use it to mint a short-lived token (voice) or signed URL (text), and the browser connects with that. The key never reaches the browser.

**Locally.** Copy `.env.example` to `.env` and set the key. `.env*` is gitignored. Restart `pnpm dev` after changing it.

**When you launch.**

1. Set `ELEVENLABS_API_KEY` as an environment variable in your host's settings (on Vercel: Project Settings, Environment Variables). Do not commit `.env`.
2. Never give it a `NEXT_PUBLIC_` prefix. Those variables are shipped to the browser.
3. Redeploy, so the new value is picked up.

**Before you go live.**

- Anyone who opens the site can start a conversation, and ElevenLabs bills per conversation. Rate-limit the session route, or require a login, before sharing the link widely.
- Restrict the key's scope in the ElevenLabs dashboard, and rotate it if it leaks.
- Saved answers are a sqlite file (`data/indi.sqlite`, see below). That works on a server or VPS, but not on serverless hosts such as Vercel, where the filesystem does not persist. Use a hosted database there.
- The agent, its prompt and its tools live on ElevenLabs, not in the deploy. Changing `agent_configs/` or `tool_configs/` here changes nothing live until you push it to ElevenLabs.

## Saved answers

Answers and the current step live in the browser's `localStorage`, under `indi:onboarding`. Each browser has its own draft, nothing is sent to the server, and it doesn't follow a person to another device. **Reset**, at the bottom of onboarding, deletes it.

The server never sees the draft, so anything that depends on it renders on the client with `useSavedProfile()` from `components/onboarding/saved.ts`. It returns `undefined` until the browser has been read, then the profile or `null`.

The locals, places, videos, and profile copy are static, in `components/milano/milano.ts` and `components/milano/profiles.ts`.

## Where to look

- `components/onboarding/copy.ts` is the questions, the step order, and validation.
- `components/onboarding/use-onboarding.ts` holds the draft and writes it after a short pause.
- `components/onboarding/saved.ts` reads and writes the draft in `localStorage`.
- `docs/decisions/local-profile.md` records why the profile page leads with the person. Two other layouts, Proof and Dial, were tried and dropped.
- `docs/decisions/landing.md` records why the landing leads with a place and a feeling. A route builder (Biglietto) and an editorial page about the locals (Persone) were tried and dropped.
- `docs/decisions/city-picker.md` records why the first onboarding step is a single search field for any city. A Milano-first card (Milano prima) and a full-screen search sheet (Pagina intera) were tried and dropped.
