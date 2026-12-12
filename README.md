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

## The two screens

`/` is the onboarding. The first question is whether you are planning a trip, you live in a city and want to show it, or both. Later steps follow that answer. A card fills in as you go. The last step links to Milano.

`/milano` is a map with five locals: Iris, Fabiana, Sabrina, Christian, and Erica. Pick one and their places land as pins. A pin or a video adds that place to a giro. The giro lives in component state and is gone after a refresh. Each person has a page at `/milano/[id]`: portrait, three self-guided routes (Tranquillo, Curioso, Selvaggio), reviews, and a booking column.

If you finished onboarding, a line under the Milano title repeats what you said. Dates and pace for a traveler, the neighborhood for a local.

### The assistant on `/milano`

A chat bubble is docked in the bottom right corner of the map, next to the giro bar. It opens an ElevenLabs voice and text agent over the side panel. The agent answers from the same static data as the map. It calls two client tools (`components/agent/agent-chat.tsx`): `search_places` finds places and `search_guides` finds the five locals, using `components/milano/search.ts`. Matches show up as place cards and guide cards. **View on map** on a card minimizes the chat and highlights that place on the map. It does not touch the selected local or the giro; the place is added to the pins already shown, and a click on the empty map clears the highlight.

It needs `ELEVENLABS_API_KEY` in `.env`. The agent, its prompt and its tools live on ElevenLabs. `agents.json`, `agent_configs/` and `tool_configs/` are the CLI's local copies. The tools in `tool_configs/` (`search-places.json`, `search-guides.json`) are created on the agent, and its prompt names them. Change one of these and push it with the ElevenLabs CLI, or the agent will not know.

## Saved answers

Answers and the current step are one row in `data/indi.sqlite`. The file appears on the first save. `data/` is gitignored. **Azzera i dati**, at the bottom of onboarding, deletes the row.

The locals, places, videos, and profile copy do not come from that database. They are static, in `components/milano/milano.ts` and `components/milano/profiles.ts`.

Cache Components are on (`cacheComponents` in `next.config.ts`). A page that reads sqlite calls `await io()` from `next/cache`, inside `Suspense`, so the saved row stays out of the prerendered shell. `app/page.tsx` and `app/milano/page.tsx` already do this. A new page that calls `readProfile()` needs the same pair.

## Where to look

- `components/onboarding/copy.ts` is the questions, the step order, and validation.
- `components/onboarding/use-onboarding.ts` holds the draft and writes it after a short pause.
- `lib/db.ts` reads and writes sqlite. `lib/profile.ts` is the server actions the client calls.
- `docs/decisions/local-profile.md` records why the profile page leads with the person. Two other layouts, Proof and Dial, were tried and dropped.
