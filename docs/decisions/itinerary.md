Itinerary page — decided from the in-place picker on /cities/milano/itinerary-1 (Dec 2026)

- Direction: Mappa. The route leads: where you are going and how you get from one stop to the next.
- Entry: "Vedi itinerario" in the map strip ("Il tuo itinerario", next to "Svuota"). The itinerary is saved in localStorage (`indi:milano:itinerario`), so it survives the trip to this page and a refresh.
- Layout: a map of the numbered route that stays in place on the left on desktop (from 768px), next to a 32–38rem column; on phones the map sits on top at 40% of the screen height.
- Header: "Milano · Itinerario 1", "Il tuo itinerario", then "N tappe · N locals · circa X km in tutto".
- Each stop is a card: number in the local's color, name, tagline, description, "Scelto da <local>", and that local's tip from their routes (time of day, note, "Da sapere") when one exists. Stops come off with an × or from the map pin.
- Between stops: walking time and distance (straight line × 1.3 at 4.5 km/h, rounded to 5 min). Over 2.5 km it says "meglio coi mezzi" instead of a walking time.
- Ends with "I locals dietro le tue tappe": one row per local with price, the numbers of their stops, and a link to their profile.
- Empty state: headline, one line on how to add places, "Vai alla mappa".
- Rejected: Diario (editorial chapters, no map). Read well, but gave no sense of where anything is, and it was the longest scroll.
- Rejected: Persone (one card per local). Best at getting people to book, but the order of the route dropped to a ribbon at the top.
