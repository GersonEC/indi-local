# INDI

A local prototype of INDI. Travelers and people who live in a city answer the same questions, then meet on a map of Milano. The interface is in Italian.

## Run it

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

This repo uses pnpm (`packageManager` in `package.json`). Next.js wants Node.js 20.9 or newer. Saving answers uses `node:sqlite`, which you can import without a flag from Node.js 22.13 on.

`pnpm build` then `pnpm start` runs the production server. `pnpm lint` runs ESLint.

## The screens

`/` is the landing page: a Firenze hero, the three problems INDI solves, how it works in four steps, the city tickets, one panel for travelers and one for locals. Every "start" button goes to `/onboarding`. It is in `components/landing/` and has no site header; every other page sits in the `app/(app)` route group, whose layout adds it.

`/onboarding` is the onboarding. The first question is whether you are planning a trip, you live in a city and want to show it, or both. Later steps follow that answer. A card fills in as you go. The last step links to `/cities`.

`/cities` lists Italian cities as tickets. Only Milano is open; the others say "In arrivo" and don't link anywhere. The list, colors, and photos are in `components/cities/cities.ts`. A city with `photo: null` shows its initial instead.

`/cities/milano` is a map with five locals: Iris, Fabiana, Sabrina, Christian, and Erica. With nobody picked, the side panel shows everyone's videos. Pick one and the panel and pins narrow to their places. A pin or a video adds that place to a giro. The giro lives in component state and is gone after a refresh. Each person has a page at `/cities/milano/[id]`: portrait, three self-guided routes (Tranquillo, Curioso, Selvaggio), reviews, and a booking column. Any other city slug is a 404.

The old `/milano` and `/milano/[id]` URLs redirect to the new ones (`redirects` in `next.config.ts`).

### The assistant on `/cities/milano`

A chat bubble is docked in the bottom right corner of the map, next to the itinerary bar, and on the profile and itinerary pages under `/cities/milano`. It is mounted once in `app/(app)/cities/layout.tsx`, so the conversation survives moving between them. It opens an ElevenLabs voice and text agent over the side panel. The agent answers from the same static data as the map. It calls three client tools (`components/agent/agent-chat.tsx`): `search_places` finds places, `search_guides` finds the five locals (both in `components/milano/search.ts`), and `create_itinerary` builds a day-by-day plan from the places (`components/milano/plan.ts`). Matches show up as place cards, guide cards and an itinerary card. **View on map** on a card minimizes the chat and highlights that place on the map. It does not touch the selected local or the giro; the place is added to the pins already shown, and a click on the empty map clears the highlight.

**Itineraries.** An empty chat offers to create an itinerary from the interests saved in onboarding (interests, days and pace; `components/milano/preferences.ts`). They are read by the `loadTripPreferences` server action and used in the browser, never sent to ElevenLabs: the agent calls `create_itinerary` with only what the visitor said, and the client fills in the rest from the saved answers. The card lists the stops by day. An itinerary asked for from onboarding (**Create your itinerary with AI**, which opens `/cities/milano?assistant=itinerary`) is the visitor's own decision, so it is saved straight away as their itinerary (the old one stays as the previous one) and the bar shows **Vedi itinerario**. Any other itinerary is a proposal: nothing is saved until the visitor presses **Add to my itinerary**, which puts the plan's places after the ones already saved (`useGiro().addMany`), or **Replace my itinerary**, which replaces them (`useGiro().replaceAll`). Until then the map and its bottom bar show the plan as a proposal (**Approva itinerario** when nothing is saved yet, **Aggiungi** and **Sostituisci** otherwise), and the visitor's own places step back. When the visitor already has places saved, a dropdown in the bottom bar offers **Il mio / Proposta dell’AI / Entrambi** to look at either itinerary or both on the map (their own dotted and white, the assistant's solid and dark, numbered as one itinerary), and the map reframes for each. Replacing never loses the old itinerary: it is kept as the previous one, and **Precedente** in the bar swaps the two back.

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

Answers and the current step are one row in `data/indi.sqlite`. The file appears on the first save. `data/` is gitignored. **Azzera i dati**, at the bottom of onboarding, deletes the row.

The locals, places, videos, and profile copy do not come from that database. They are static, in `components/milano/milano.ts` and `components/milano/profiles.ts`.

Cache Components are on (`cacheComponents` in `next.config.ts`). A page that reads sqlite calls `await io()` from `next/cache`, inside `Suspense`, so the saved row stays out of the prerendered shell. `app/(app)/onboarding/page.tsx` and `app/(app)/cities/[city]/page.tsx` already do this. A new page that calls `readProfile()` needs the same pair.

## Where to look

- `components/onboarding/copy.ts` is the questions, the step order, and validation.
- `components/onboarding/use-onboarding.ts` holds the draft and writes it after a short pause.
- `lib/db.ts` reads and writes sqlite. `lib/profile.ts` is the server actions the client calls.
- `docs/decisions/local-profile.md` records why the profile page leads with the person. Two other layouts, Proof and Dial, were tried and dropped.
- `docs/decisions/landing.md` records why the landing leads with a place and a feeling. A route builder (Biglietto) and an editorial page about the locals (Persone) were tried and dropped.
