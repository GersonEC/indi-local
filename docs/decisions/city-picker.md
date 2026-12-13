Onboarding city step — decided from /proto/city-picker (Dec 2026)

- Direction: Tendina. One search field labelled "Città" with a dropdown underneath. Any city in the world can be typed.
- Empty field, on focus: the dropdown lists INDI's own cities in two groups, "Aperta ora" (Milano) and "In arrivo" (the rest). Typing two letters or more searches the world through the Open-Meteo geocoding API (free, no key, Italian names). INDI's cities that match the typed start come first, then world results by population.
- Results show name, region and country, so the eleven San José are told apart. Only populated places are kept; countries and regions are dropped. Empty, loading and error states are written out, with "Riprova" on error.
- Keyboard: arrows move, Enter picks, Escape closes. The field stays focused while the list is open. 16px text, 48px rows.
- City not open yet (an INDI "In arrivo" city or any other place): Continua is disabled and a dialog opens. It thanks the traveler, says INDI isn't there yet, and asks for an email to write when it opens. The email and the city are saved to the `city_waitlist` table. Only an open city moves the traveler on, so the end of onboarding always lands on a real map.
- Rejected: Milano prima (a big Milano card, then a search for elsewhere). The fastest path for Milano travelers, but two inputs on one step, and a picked world city read as a button.
- Rejected: Pagina intera (a field that opens a full-screen search sheet). The most room on a phone, but one more tap before typing, and a modal to manage on desktop.
- Rejected: keeping today's Milano-only step. It didn't let anyone say where else they were going.
