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

`/onboarding` is the onboarding, for travelers only for now: everyone starts with `role: "trip"` (`initialAnswers` in `components/onboarding/copy.ts`). The local and "both" steps are still in the code but nothing reaches them, since the question that picked the role is gone. A card fills in as you go. The last step links to `/cities`.

`/cities` lists Italian cities as tickets. Only Milano is open; the others say "In arrivo" and don't link anywhere. The list, colors, and photos are in `components/cities/cities.ts`. A city with `photo: null` shows its initial instead.

`/cities/milano` is a map with five locals: Iris, Fabiana, Sabrina, Christian, and Erica. With nobody picked, the side panel shows everyone's videos. Pick one and the panel and pins narrow to their places. A pin or a video adds that place to a giro. The giro lives in component state and is gone after a refresh. Each person has a page at `/cities/milano/[id]`: portrait, three self-guided routes (Tranquillo, Curioso, Selvaggio), reviews, and a booking column. Any other city slug is a 404.

The old `/milano` and `/milano/[id]` URLs redirect to the new ones (`redirects` in `next.config.ts`).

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
