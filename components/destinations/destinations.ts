// INDI MVP – nuove mete per il questionario e l'itinerario AI
// Coordinate in formato [longitudine, latitudine] (quello usato da MapLibre / Stadia Maps).
// Le coordinate sono dei punti noti di ogni luogo: verificale a colpo d'occhio sulla mappa prima del deploy.

export type Category = "cultura" | "cibo" | "natura" | "vita_notturna" | "posti_nascosti" | "fotografia";

export interface Poi {
  id: string;
  name: string;
  city: string;
  coords: [number, number]; // [lng, lat]
  categories: Category[];
  description: string;      // 1 riga, mostrata nel popup e passata all'agente AI
  visitHours: number;       // durata media della visita
  bestTime?: string;        // momento consigliato
}

export interface Transfer {
  from: string;
  to: string;
  mode: string;
  duration: string;
}

export interface Destination {
  id: string;
  name: string;
  region: "italia" | "europa" | "extra_europa";
  status: "attiva" | "esplora"; // "esplora": nessun local ancora in piattaforma, itinerario solo AI
  badge: string;                // testo mostrato sulla card della meta
  map: { center: [number, number]; zoom: number };
  cities: string[];
  pois: Poi[];
  transfers: Transfer[];
}

export const NEW_DESTINATIONS: Destination[] = [
  {
    id: "giappone",
    name: "Giappone",
    region: "extra_europa",
    status: "esplora",
    badge: "Itinerario AI · local in arrivo",
    map: { center: [137.2, 35.4], zoom: 5.6 },
    cities: ["Tokyo", "Hakone", "Kyoto", "Nara", "Osaka", "Hiroshima"],
    pois: [
      { id: "jp-shibuya", name: "Incrocio di Shibuya", city: "Tokyo", coords: [139.7005, 35.6595], categories: ["fotografia", "vita_notturna"], description: "L'incrocio più famoso del mondo, da vedere al tramonto dall'alto.", visitHours: 1, bestTime: "sera" },
      { id: "jp-sensoji", name: "Tempio Senso-ji, Asakusa", city: "Tokyo", coords: [139.7967, 35.7148], categories: ["cultura"], description: "Il tempio più antico di Tokyo con la via dei negozietti Nakamise.", visitHours: 2, bestTime: "mattina presto" },
      { id: "jp-omoide", name: "Omoide Yokocho, Shinjuku", city: "Tokyo", coords: [139.6995, 35.6930], categories: ["cibo", "vita_notturna", "posti_nascosti"], description: "Vicoli di yakitori da 6 posti, dove mangiano gli impiegati.", visitHours: 2, bestTime: "sera" },
      { id: "jp-meiji", name: "Santuario Meiji", city: "Tokyo", coords: [139.6993, 35.6764], categories: ["cultura", "natura"], description: "Santuario scintoista in mezzo a un bosco, a due passi da Harajuku.", visitHours: 1.5, bestTime: "mattina" },
      { id: "jp-tsukiji", name: "Mercato esterno di Tsukiji", city: "Tokyo", coords: [139.7707, 35.6655], categories: ["cibo"], description: "Sushi, tamagoyaki e street food di pesce a colazione.", visitHours: 2, bestTime: "mattina" },
      { id: "jp-kawaguchiko", name: "Lago Kawaguchi e Monte Fuji", city: "Hakone", coords: [138.7516, 35.5170], categories: ["natura", "fotografia"], description: "La vista classica sul Fuji riflesso nel lago.", visitHours: 4, bestTime: "mattina, giornate limpide" },
      { id: "jp-fushimi", name: "Fushimi Inari", city: "Kyoto", coords: [135.7727, 34.9671], categories: ["cultura", "fotografia"], description: "Migliaia di torii rossi sul fianco della montagna.", visitHours: 2.5, bestTime: "all'alba" },
      { id: "jp-arashiyama", name: "Bosco di bambù di Arashiyama", city: "Kyoto", coords: [135.6713, 35.0170], categories: ["natura", "fotografia"], description: "Sentiero tra i bambù, poi il ponte Togetsukyo.", visitHours: 2, bestTime: "mattina presto" },
      { id: "jp-gion", name: "Gion", city: "Kyoto", coords: [135.7788, 35.0037], categories: ["cultura", "posti_nascosti"], description: "Il quartiere delle geishe con case in legno e sale da tè.", visitHours: 2, bestTime: "sera" },
      { id: "jp-nishiki", name: "Mercato Nishiki", city: "Kyoto", coords: [135.7649, 35.0050], categories: ["cibo"], description: "La 'cucina di Kyoto': 400 metri di assaggi.", visitHours: 1.5 },
      { id: "jp-nara", name: "Parco di Nara e Todai-ji", city: "Nara", coords: [135.8398, 34.6890], categories: ["cultura", "natura"], description: "Cervi in libertà e il Grande Buddha di bronzo.", visitHours: 3 },
      { id: "jp-dotonbori", name: "Dotonbori", city: "Osaka", coords: [135.5013, 34.6687], categories: ["cibo", "vita_notturna"], description: "Takoyaki e okonomiyaki sotto le insegne al neon.", visitHours: 2, bestTime: "sera" },
      { id: "jp-hiroshima", name: "Parco della Pace", city: "Hiroshima", coords: [132.4536, 34.3955], categories: ["cultura"], description: "Memoriale e museo della pace.", visitHours: 2.5 },
      { id: "jp-miyajima", name: "Torii di Itsukushima, Miyajima", city: "Hiroshima", coords: [132.3199, 34.2959], categories: ["cultura", "fotografia"], description: "Il torii galleggiante, con l'alta marea.", visitHours: 4 },
    ],
    transfers: [
      { from: "Tokyo", to: "Hakone", mode: "Treno Odakyu Romancecar", duration: "1h 30" },
      { from: "Tokyo", to: "Kyoto", mode: "Shinkansen", duration: "2h 15" },
      { from: "Kyoto", to: "Nara", mode: "Treno JR / Kintetsu", duration: "45 min" },
      { from: "Kyoto", to: "Osaka", mode: "Treno JR", duration: "30 min" },
      { from: "Osaka", to: "Hiroshima", mode: "Shinkansen", duration: "1h 30" },
    ],
  },
  {
    id: "corea",
    name: "Corea del Sud",
    region: "extra_europa",
    status: "esplora",
    badge: "Itinerario AI · local in arrivo",
    map: { center: [127.8, 36.1], zoom: 6.3 },
    cities: ["Seoul", "Suwon", "Gyeongju", "Busan", "Jeju"],
    pois: [
      { id: "kr-gyeongbok", name: "Palazzo Gyeongbokgung", city: "Seoul", coords: [126.9770, 37.5796], categories: ["cultura", "fotografia"], description: "Il palazzo reale, con ingresso gratis se indossi l'hanbok.", visitHours: 2.5, bestTime: "mattina" },
      { id: "kr-bukchon", name: "Villaggio Bukchon Hanok", city: "Seoul", coords: [126.9831, 37.5826], categories: ["cultura", "posti_nascosti"], description: "Case tradizionali in vicoli in salita, abitate davvero.", visitHours: 1.5 },
      { id: "kr-gwangjang", name: "Mercato di Gwangjang", city: "Seoul", coords: [126.9996, 37.5701], categories: ["cibo"], description: "Bindaetteok e kimbap ai banchi del mercato storico.", visitHours: 1.5 },
      { id: "kr-myeongdong", name: "Myeongdong", city: "Seoul", coords: [126.9850, 37.5636], categories: ["cibo", "vita_notturna"], description: "Street food e skincare, da girare la sera.", visitHours: 2, bestTime: "sera" },
      { id: "kr-namsan", name: "N Seoul Tower, Namsan", city: "Seoul", coords: [126.9882, 37.5512], categories: ["fotografia", "natura"], description: "La vista su tutta Seoul, a piedi dal parco Namsan.", visitHours: 2, bestTime: "tramonto" },
      { id: "kr-hongdae", name: "Hongdae", city: "Seoul", coords: [126.9236, 37.5563], categories: ["vita_notturna", "posti_nascosti"], description: "Il quartiere universitario: busking, locali e caffè indipendenti.", visitHours: 3, bestTime: "sera" },
      { id: "kr-dmz", name: "DMZ, Imjingak", city: "Seoul", coords: [126.7404, 37.8894], categories: ["cultura"], description: "Il confine con la Corea del Nord, con visita guidata.", visitHours: 5 },
      { id: "kr-hwaseong", name: "Fortezza Hwaseong", city: "Suwon", coords: [127.0119, 37.2871], categories: ["cultura", "natura"], description: "Passeggiata sulle mura UNESCO, a un'ora da Seoul.", visitHours: 3 },
      { id: "kr-bulguksa", name: "Tempio Bulguksa", city: "Gyeongju", coords: [129.3320, 35.7900], categories: ["cultura"], description: "Il tempio buddhista più famoso della Corea, nella vecchia capitale.", visitHours: 2 },
      { id: "kr-gamcheon", name: "Villaggio culturale Gamcheon", city: "Busan", coords: [129.0106, 35.0975], categories: ["fotografia", "posti_nascosti"], description: "Case colorate a gradoni sulla collina.", visitHours: 2 },
      { id: "kr-jagalchi", name: "Mercato del pesce Jagalchi", city: "Busan", coords: [129.0306, 35.0966], categories: ["cibo"], description: "Scegli il pesce al piano terra e te lo cucinano al primo piano.", visitHours: 1.5 },
      { id: "kr-haeundae", name: "Spiaggia di Haeundae", city: "Busan", coords: [129.1604, 35.1587], categories: ["natura", "vita_notturna"], description: "La spiaggia della città, con passeggiata sul mare.", visitHours: 2 },
      { id: "kr-seongsan", name: "Seongsan Ilchulbong", city: "Jeju", coords: [126.9425, 33.4580], categories: ["natura", "fotografia"], description: "Cratere sul mare dove vedere l'alba.", visitHours: 2, bestTime: "alba" },
    ],
    transfers: [
      { from: "Seoul", to: "Suwon", mode: "Metro linea 1", duration: "1h" },
      { from: "Seoul", to: "Gyeongju", mode: "Treno KTX", duration: "2h 15" },
      { from: "Gyeongju", to: "Busan", mode: "Treno KTX / bus", duration: "40 min" },
      { from: "Busan", to: "Jeju", mode: "Volo interno", duration: "1h" },
    ],
  },
  {
    id: "vietnam",
    name: "Vietnam",
    region: "extra_europa",
    status: "esplora",
    badge: "Itinerario AI · local in arrivo",
    map: { center: [106.4, 16.2], zoom: 5.1 },
    cities: ["Hanoi", "Ha Long", "Ninh Binh", "Sapa", "Hue", "Hoi An", "Ho Chi Minh"],
    pois: [
      { id: "vn-hoankiem", name: "Lago Hoan Kiem", city: "Hanoi", coords: [105.8523, 21.0288], categories: ["cultura", "fotografia"], description: "Il cuore di Hanoi, con il tempio sul ponte rosso.", visitHours: 1, bestTime: "mattina presto" },
      { id: "vn-oldquarter", name: "Quartiere vecchio", city: "Hanoi", coords: [105.8500, 21.0340], categories: ["cibo", "vita_notturna"], description: "Pho, bun cha e birra sugli sgabelli in strada.", visitHours: 3, bestTime: "sera" },
      { id: "vn-trainstreet", name: "Train Street", city: "Hanoi", coords: [105.8442, 21.0273], categories: ["fotografia", "posti_nascosti"], description: "Il treno che passa a un metro dalle case.", visitHours: 1 },
      { id: "vn-halong", name: "Baia di Ha Long", city: "Ha Long", coords: [107.1839, 20.9101], categories: ["natura", "fotografia"], description: "Crociera tra i faraglioni calcarei, meglio con notte a bordo.", visitHours: 8 },
      { id: "vn-trangan", name: "Trang An, Ninh Binh", city: "Ninh Binh", coords: [105.8960, 20.2547], categories: ["natura", "posti_nascosti"], description: "In barca a remi tra risaie e grotte: la 'Ha Long di terra'.", visitHours: 3 },
      { id: "vn-sapa", name: "Risaie di Sapa", city: "Sapa", coords: [103.8438, 22.3364], categories: ["natura"], description: "Trekking tra le risaie a terrazza e i villaggi delle minoranze.", visitHours: 6 },
      { id: "vn-hue", name: "Cittadella imperiale", city: "Hue", coords: [107.5786, 16.4698], categories: ["cultura"], description: "La città proibita della dinastia Nguyen.", visitHours: 3 },
      { id: "vn-hoian", name: "Città antica di Hoi An", city: "Hoi An", coords: [108.3350, 15.8794], categories: ["cultura", "fotografia", "cibo"], description: "Lanterne sul fiume, sarti su misura e cao lau.", visitHours: 4, bestTime: "sera" },
      { id: "vn-dragon", name: "Ponte del Drago, Da Nang", city: "Hoi An", coords: [108.2270, 16.0612], categories: ["vita_notturna"], description: "Il ponte che sputa fuoco il sabato e la domenica sera.", visitHours: 1, bestTime: "weekend, ore 21" },
      { id: "vn-benthanh", name: "Mercato Ben Thanh", city: "Ho Chi Minh", coords: [106.6980, 10.7725], categories: ["cibo"], description: "Mercato centrale, con food court serale all'esterno.", visitHours: 1.5 },
      { id: "vn-mekong", name: "Mercato galleggiante Cai Rang", city: "Ho Chi Minh", coords: [105.7487, 10.0059], categories: ["cibo", "posti_nascosti"], description: "Il mercato sulle barche del Delta del Mekong, all'alba.", visitHours: 3, bestTime: "alba" },
    ],
    transfers: [
      { from: "Hanoi", to: "Ha Long", mode: "Bus / navetta", duration: "2h 30" },
      { from: "Hanoi", to: "Ninh Binh", mode: "Treno / bus", duration: "2h" },
      { from: "Hanoi", to: "Sapa", mode: "Bus notturno o treno", duration: "5-8h" },
      { from: "Hanoi", to: "Hue", mode: "Volo interno", duration: "1h 15" },
      { from: "Hue", to: "Hoi An", mode: "Auto sul Passo Hai Van", duration: "3h" },
      { from: "Hoi An", to: "Ho Chi Minh", mode: "Volo da Da Nang", duration: "1h 30" },
    ],
  },
  {
    id: "peru",
    name: "Perù",
    region: "extra_europa",
    status: "esplora",
    badge: "Itinerario AI · local in arrivo",
    map: { center: [-73.6, -13.3], zoom: 5.4 },
    cities: ["Lima", "Huacachina", "Cusco", "Valle Sacra", "Machu Picchu", "Arequipa", "Puno"],
    pois: [
      { id: "pe-miraflores", name: "Miraflores e Malecón", city: "Lima", coords: [-77.0297, -12.1211], categories: ["natura", "fotografia"], description: "Passeggiata sulle scogliere sull'oceano.", visitHours: 2, bestTime: "tramonto" },
      { id: "pe-barranco", name: "Barranco", city: "Lima", coords: [-77.0216, -12.1495], categories: ["vita_notturna", "posti_nascosti"], description: "Il quartiere bohémien di murales, bar e peñas.", visitHours: 3, bestTime: "sera" },
      { id: "pe-plazamayor", name: "Centro storico, Plaza Mayor", city: "Lima", coords: [-77.0300, -12.0464], categories: ["cultura"], description: "Il centro coloniale UNESCO.", visitHours: 2 },
      { id: "pe-huacachina", name: "Oasi di Huacachina", city: "Huacachina", coords: [-75.7626, -14.0875], categories: ["natura", "fotografia"], description: "Laguna tra le dune: sandboard e buggy al tramonto.", visitHours: 4, bestTime: "pomeriggio" },
      { id: "pe-cusco", name: "Plaza de Armas", city: "Cusco", coords: [-71.9787, -13.5167], categories: ["cultura"], description: "La piazza dell'antica capitale inca.", visitHours: 2 },
      { id: "pe-sanpedro", name: "Mercato di San Pedro", city: "Cusco", coords: [-71.9846, -13.5222], categories: ["cibo"], description: "Succhi, zuppe e cibo andino ai banchi del mercato.", visitHours: 1.5, bestTime: "mattina" },
      { id: "pe-pisac", name: "Pisac", city: "Valle Sacra", coords: [-71.8494, -13.4174], categories: ["cultura", "natura"], description: "Terrazze inca e mercato artigiano nella Valle Sacra.", visitHours: 3 },
      { id: "pe-ollantaytambo", name: "Ollantaytambo", city: "Valle Sacra", coords: [-72.2636, -13.2580], categories: ["cultura"], description: "Fortezza inca e villaggio da cui parte il treno per Machu Picchu.", visitHours: 2.5 },
      { id: "pe-machupicchu", name: "Machu Picchu", city: "Machu Picchu", coords: [-72.5450, -13.1631], categories: ["cultura", "natura", "fotografia"], description: "La città perduta degli inca: biglietti con orario, da prenotare.", visitHours: 5, bestTime: "mattina presto" },
      { id: "pe-vinicunca", name: "Montagna arcobaleno (Vinicunca)", city: "Cusco", coords: [-71.3031, -13.8697], categories: ["natura", "fotografia"], description: "Trekking a oltre 5.000 metri, partenza all'alba da Cusco.", visitHours: 12 },
      { id: "pe-arequipa", name: "Plaza de Armas di Arequipa", city: "Arequipa", coords: [-71.5370, -16.3989], categories: ["cultura", "cibo"], description: "La 'città bianca' ai piedi dei vulcani.", visitHours: 2 },
      { id: "pe-colca", name: "Canyon del Colca, Cruz del Cóndor", city: "Arequipa", coords: [-71.9056, -15.6111], categories: ["natura", "fotografia"], description: "Uno dei canyon più profondi al mondo, con i condor in volo.", visitHours: 10, bestTime: "mattina" },
      { id: "pe-titicaca", name: "Lago Titicaca, Puno", city: "Puno", coords: [-70.0219, -15.8402], categories: ["natura", "cultura", "posti_nascosti"], description: "Le isole galleggianti degli Uros.", visitHours: 5 },
    ],
    transfers: [
      { from: "Lima", to: "Huacachina", mode: "Bus", duration: "4h 30" },
      { from: "Lima", to: "Cusco", mode: "Volo interno", duration: "1h 20" },
      { from: "Cusco", to: "Valle Sacra", mode: "Bus / transfer", duration: "1h" },
      { from: "Valle Sacra", to: "Machu Picchu", mode: "Treno da Ollantaytambo", duration: "1h 30" },
      { from: "Cusco", to: "Puno", mode: "Bus", duration: "7h" },
      { from: "Puno", to: "Arequipa", mode: "Bus", duration: "6h" },
    ],
  },
];
