// INDI MVP – local per le 4 nuove mete (stessa struttura dei profili di Milano)
// poiIds rimandano ai punti di destinations.ts.
// POI_VIDEOS: il video Pexels scelto per ogni punto.

export type LocalType = "guida_certificata" | "guida_esperta" | "agenzia" | "local";

export interface LocalProfile {
  id: string;
  destinationId: "giappone" | "corea" | "vietnam" | "peru";
  name: string;
  city: string;
  type: LocalType;
  languages: string[];
  interests: string[];
  bio: string;
  meetPrice: { amount: number; currency: "EUR"; unit: "persona" | "gruppo" };
  meetDuration: string;
  avatar: string;           // file in avatars/<id>.png
  poiIds: string[];
}

export const LOCALS: LocalProfile[] = [
  // ---------- GIAPPONE ----------
  { id: "jp-yuki", destinationId: "giappone", name: "Yuki", city: "Tokyo", type: "local", avatar: "avatars/jp-yuki.png",
    languages: ["Giapponese", "Inglese", "Italiano base"], interests: ["cibo", "vita_notturna"],
    bio: "Nata a Shinjuku, ti porto nei vicoli dove mangiano gli impiegati dopo il lavoro.",
    meetPrice: { amount: 35, currency: "EUR", unit: "persona" }, meetDuration: "3 ore",
    poiIds: ["jp-omoide", "jp-shibuya", "jp-tsukiji"] },
  { id: "jp-kenji", destinationId: "giappone", name: "Kenji", city: "Kyoto", type: "guida_certificata", avatar: "avatars/jp-kenji.png",
    languages: ["Giapponese", "Inglese"], interests: ["cultura", "fotografia"],
    bio: "Guida abilitata, conosco gli orari in cui i templi di Kyoto sono ancora vuoti.",
    meetPrice: { amount: 60, currency: "EUR", unit: "persona" }, meetDuration: "4 ore",
    poiIds: ["jp-fushimi", "jp-arashiyama", "jp-gion", "jp-nishiki"] },
  { id: "jp-aoi", destinationId: "giappone", name: "Aoi", city: "Osaka", type: "guida_esperta", avatar: "avatars/jp-aoi.png",
    languages: ["Giapponese", "Inglese"], interests: ["cibo", "cultura"],
    bio: "Food lover di Osaka: takoyaki, okonomiyaki e una gita a Nara tra i cervi.",
    meetPrice: { amount: 45, currency: "EUR", unit: "persona" }, meetDuration: "4 ore",
    poiIds: ["jp-dotonbori", "jp-nara"] },

  // ---------- COREA ----------
  { id: "kr-minji", destinationId: "corea", name: "Min-ji", city: "Seoul", type: "local", avatar: "avatars/kr-minji.png",
    languages: ["Coreano", "Inglese"], interests: ["vita_notturna", "posti_nascosti"],
    bio: "Studentessa a Hongdae: ti mostro la Seoul che non trovi nei K-drama.",
    meetPrice: { amount: 30, currency: "EUR", unit: "persona" }, meetDuration: "3 ore",
    poiIds: ["kr-hongdae", "kr-myeongdong", "kr-namsan"] },
  { id: "kr-junho", destinationId: "corea", name: "Jun-ho", city: "Seoul", type: "guida_certificata", avatar: "avatars/kr-junho.png",
    languages: ["Coreano", "Inglese", "Spagnolo"], interests: ["cultura", "cibo"],
    bio: "Guida abilitata: palazzi reali, hanok e pranzo al mercato di Gwangjang.",
    meetPrice: { amount: 55, currency: "EUR", unit: "persona" }, meetDuration: "4 ore",
    poiIds: ["kr-gyeongbok", "kr-bukchon", "kr-gwangjang"] },
  { id: "kr-seoyeon", destinationId: "corea", name: "Seo-yeon", city: "Busan", type: "local", avatar: "avatars/kr-seoyeon.png",
    languages: ["Coreano", "Inglese"], interests: ["natura", "fotografia", "cibo"],
    bio: "Fotografa di Busan: i colori di Gamcheon e il pesce più fresco della città.",
    meetPrice: { amount: 35, currency: "EUR", unit: "persona" }, meetDuration: "3 ore",
    poiIds: ["kr-gamcheon", "kr-jagalchi", "kr-haeundae"] },

  // ---------- VIETNAM ----------
  { id: "vn-linh", destinationId: "vietnam", name: "Linh", city: "Hanoi", type: "local", avatar: "avatars/vn-linh.png",
    languages: ["Vietnamita", "Inglese"], interests: ["cibo", "vita_notturna"],
    bio: "Street food tour in motorino nel Quartiere vecchio, dal pho al caffè all'uovo.",
    meetPrice: { amount: 25, currency: "EUR", unit: "persona" }, meetDuration: "3 ore",
    poiIds: ["vn-oldquarter", "vn-hoankiem", "vn-trainstreet"] },
  { id: "vn-minh", destinationId: "vietnam", name: "Minh", city: "Ninh Binh", type: "agenzia", avatar: "avatars/vn-minh.png",
    languages: ["Vietnamita", "Inglese", "Francese"], interests: ["natura"],
    bio: "Piccola agenzia di famiglia: barca a Trang An e crociera nella Baia di Ha Long.",
    meetPrice: { amount: 120, currency: "EUR", unit: "gruppo" }, meetDuration: "1 giorno",
    poiIds: ["vn-trangan", "vn-halong"] },
  { id: "vn-thao", destinationId: "vietnam", name: "Thao", city: "Hoi An", type: "guida_esperta", avatar: "avatars/vn-thao.png",
    languages: ["Vietnamita", "Inglese"], interests: ["cultura", "fotografia"],
    bio: "Cresciuta tra le lanterne di Hoi An, ti porto dai sarti e nei villaggi vicini.",
    meetPrice: { amount: 30, currency: "EUR", unit: "persona" }, meetDuration: "4 ore",
    poiIds: ["vn-hoian", "vn-dragon", "vn-hue"] },

  // ---------- PERÙ ----------
  { id: "pe-lucia", destinationId: "peru", name: "Lucía", city: "Lima", type: "local", avatar: "avatars/pe-lucia.png",
    languages: ["Spagnolo", "Inglese", "Italiano"], interests: ["cibo", "vita_notturna"],
    bio: "Limeña di Barranco: ceviche, pisco e la Lima dei murales.",
    meetPrice: { amount: 30, currency: "EUR", unit: "persona" }, meetDuration: "3 ore",
    poiIds: ["pe-barranco", "pe-miraflores", "pe-plazamayor"] },
  { id: "pe-mateo", destinationId: "peru", name: "Mateo", city: "Cusco", type: "guida_certificata", avatar: "avatars/pe-mateo.png",
    languages: ["Spagnolo", "Quechua", "Inglese"], interests: ["cultura", "natura"],
    bio: "Guida ufficiale di Machu Picchu, nato nella Valle Sacra.",
    meetPrice: { amount: 70, currency: "EUR", unit: "persona" }, meetDuration: "1 giorno",
    poiIds: ["pe-machupicchu", "pe-ollantaytambo", "pe-pisac", "pe-cusco"] },
  { id: "pe-rosa", destinationId: "peru", name: "Rosa", city: "Arequipa", type: "guida_esperta", avatar: "avatars/pe-rosa.png",
    languages: ["Spagnolo", "Inglese"], interests: ["natura", "fotografia"],
    bio: "Trekking nel Canyon del Colca all'alba, quando volano i condor.",
    meetPrice: { amount: 50, currency: "EUR", unit: "persona" }, meetDuration: "1 giorno",
    poiIds: ["pe-colca", "pe-arequipa"] },
];

// Video scelti su Pexels (gratuiti, uso commerciale consentito) per ogni punto.
// pexelsId: per scaricare il file via API Pexels (GET https://api.pexels.com/videos/videos/{id}) o dalla pagina "page".
// approx: true = video generico della zona, non del luogo esatto.
export const POI_VIDEOS: Record<string, { pexelsId: number; page: string; approx: boolean }> = {
  "jp-shibuya": { pexelsId: 18624151, page: "https://www.pexels.com/video/walking-across-shibuya-crossing-18624151/", approx: false },
  "jp-sensoji": { pexelsId: 34183479, page: "https://www.pexels.com/video/busy-nakamise-shopping-street-at-senso-ji-temple-34183479/", approx: false },
  "jp-omoide": { pexelsId: 34608546, page: "https://www.pexels.com/video/charming-traditional-lantern-lit-japanese-restaurant-entrance-34608546/", approx: false },
  "jp-meiji": { pexelsId: 36365140, page: "https://www.pexels.com/video/serene-snowy-meiji-shrine-in-winter-36365140/", approx: false },
  "jp-tsukiji": { pexelsId: 30683352, page: "https://www.pexels.com/video/slicing-fresh-bluefin-tuna-at-market-30683352/", approx: false },
  "jp-kawaguchiko": { pexelsId: 6602526, page: "https://www.pexels.com/video/a-drone-footage-of-mount-fuji-6602526/", approx: false },
  "jp-fushimi": { pexelsId: 20666883, page: "https://www.pexels.com/video/people-walking-through-an-orange-tori-gate-20666883/", approx: false },
  "jp-arashiyama": { pexelsId: 35669448, page: "https://www.pexels.com/video/serene-walk-in-a-bamboo-forest-pathway-35669448/", approx: false },
  "jp-gion": { pexelsId: 31385031, page: "https://www.pexels.com/video/traditional-scene-in-historic-kyoto-japan-31385031/", approx: false },
  "jp-nishiki": { pexelsId: 28995349, page: "https://www.pexels.com/video/authentic-japanese-street-food-experience-28995349/", approx: false },
  "jp-nara": { pexelsId: 31387236, page: "https://www.pexels.com/video/serene-encounter-with-nara-park-deer-in-spring-31387236/", approx: false },
  "jp-dotonbori": { pexelsId: 38495787, page: "https://www.pexels.com/video/vibrant-nightlife-scene-in-dotonbori-osaka-38495787/", approx: false },
  "jp-hiroshima": { pexelsId: 41129480, page: "https://www.pexels.com/video/hiroshima-peace-memorial-park-cityscape-41129480/", approx: false },
  "jp-miyajima": { pexelsId: 41130963, page: "https://www.pexels.com/video/stunning-view-of-itsukushima-floating-torii-41130963/", approx: false },
  "kr-gyeongbok": { pexelsId: 11825002, page: "https://www.pexels.com/video/people-visiting-gyeongbok-palace-in-seoul-11825002/", approx: false },
  "kr-bukchon": { pexelsId: 30120707, page: "https://www.pexels.com/video/exploring-traditional-korean-village-streets-30120707/", approx: false },
  "kr-gwangjang": { pexelsId: 40352939, page: "https://www.pexels.com/video/exploring-korean-street-food-delights-40352939/", approx: false },
  "kr-myeongdong": { pexelsId: 37362904, page: "https://www.pexels.com/video/vibrant-seoul-street-market-in-myeongdong-37362904/", approx: false },
  "kr-namsan": { pexelsId: 36949144, page: "https://www.pexels.com/video/namsan-tower-with-cherry-blossoms-in-spring-36949144/", approx: false },
  "kr-hongdae": { pexelsId: 8275531, page: "https://www.pexels.com/video/people-walking-in-a-busy-street-at-hongdae-8275531/", approx: false },
  "kr-dmz": { pexelsId: 10714335, page: "https://www.pexels.com/video/flag-of-south-korea-on-windy-day-10714335/", approx: true },
  "kr-hwaseong": { pexelsId: 37515906, page: "https://www.pexels.com/video/explore-suwon-hwaseong-fortress-in-south-korea-37515906/", approx: false },
  "kr-bulguksa": { pexelsId: 34753866, page: "https://www.pexels.com/video/traditional-korean-stone-pagoda-at-sunset-34753866/", approx: true },
  "kr-gamcheon": { pexelsId: 31801700, page: "https://www.pexels.com/video/vibrant-cityscape-overlooking-coastal-area-31801700/", approx: false },
  "kr-jagalchi": { pexelsId: 31801701, page: "https://www.pexels.com/video/traditional-fish-market-vendor-at-work-31801701/", approx: false },
  "kr-haeundae": { pexelsId: 31422854, page: "https://www.pexels.com/video/aerial-night-view-of-illuminated-city-beach-31422854/", approx: false },
  "kr-seongsan": { pexelsId: 37986107, page: "https://www.pexels.com/video/scenic-coastal-rocks-in-jeju-island-37986107/", approx: false },
  "vn-hoankiem": { pexelsId: 32142934, page: "https://www.pexels.com/video/turtle-tower-on-hoan-ki-m-lake-hanoi-32142934/", approx: false },
  "vn-oldquarter": { pexelsId: 32228864, page: "https://www.pexels.com/video/authentic-hanoi-street-food-cooking-in-action-32228864/", approx: false },
  "vn-trainstreet": { pexelsId: 20458617, page: "https://www.pexels.com/video/train-street-in-hanoi-vietnam-20458617/", approx: false },
  "vn-halong": { pexelsId: 26742615, page: "https://www.pexels.com/video/ha-long-bay-vietnam-26742615/", approx: false },
  "vn-trangan": { pexelsId: 29684375, page: "https://www.pexels.com/video/scenic-boat-ride-through-ninh-binh-waterways-29684375/", approx: false },
  "vn-sapa": { pexelsId: 37323097, page: "https://www.pexels.com/video/aerial-view-of-vibrant-sapa-rice-terraces-37323097/", approx: false },
  "vn-hue": { pexelsId: 19441726, page: "https://www.pexels.com/video/hu-vi-t-nam-19441726/", approx: false },
  "vn-hoian": { pexelsId: 15843973, page: "https://www.pexels.com/video/a-group-of-paper-lanterns-floating-in-the-water-15843973/", approx: false },
  "vn-dragon": { pexelsId: 31122602, page: "https://www.pexels.com/video/aerial-view-of-dragon-bridge-in-da-nang-vietnam-31122602/", approx: false },
  "vn-benthanh": { pexelsId: 37886980, page: "https://www.pexels.com/video/bustling-ben-thanh-market-in-ho-chi-minh-city-37886980/", approx: false },
  "vn-mekong": { pexelsId: 15773410, page: "https://www.pexels.com/video/drone-video-of-a-flower-floating-market-in-vietnam-15773410/", approx: false },
  "pe-miraflores": { pexelsId: 19909712, page: "https://www.pexels.com/video/lima-aerial-19909712/", approx: false },
  "pe-barranco": { pexelsId: 19909700, page: "https://www.pexels.com/video/lima-aerial-19909700/", approx: true },
  "pe-plazamayor": { pexelsId: 19909706, page: "https://www.pexels.com/video/lima-aerial-19909706/", approx: true },
  "pe-huacachina": { pexelsId: 33170755, page: "https://www.pexels.com/video/aerial-view-of-huacachina-desert-oasis-peru-33170755/", approx: false },
  "pe-cusco": { pexelsId: 20771551, page: "https://www.pexels.com/video/main-plaza-of-cusco-20771551/", approx: false },
  "pe-sanpedro": { pexelsId: 33325188, page: "https://www.pexels.com/video/local-market-potato-harvest-in-peru-33325188/", approx: false },
  "pe-pisac": { pexelsId: 29887135, page: "https://www.pexels.com/video/scenic-terraces-in-sacred-valley-peru-29887135/", approx: false },
  "pe-ollantaytambo": { pexelsId: 29248195, page: "https://www.pexels.com/video/charming-peruvian-village-with-traditional-church-29248195/", approx: true },
  "pe-machupicchu": { pexelsId: 34533157, page: "https://www.pexels.com/video/machu-picchu-ancient-inca-ruins-in-clouds-34533157/", approx: false },
  "pe-vinicunca": { pexelsId: 30624696, page: "https://www.pexels.com/video/aerial-view-of-rainbow-mountain-in-peru-30624696/", approx: false },
  "pe-arequipa": { pexelsId: 27807195, page: "https://www.pexels.com/video/plaza-de-armas-de-arequipa-27807195/", approx: false },
  "pe-colca": { pexelsId: 26077943, page: "https://www.pexels.com/video/landscape-desert-animal-eagle-26077943/", approx: true },
  "pe-titicaca": { pexelsId: 34644249, page: "https://www.pexels.com/video/aerial-view-of-traditional-boats-on-lake-titicaca-34644249/", approx: false },
};
