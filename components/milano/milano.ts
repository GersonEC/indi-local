export const TOTAL_PLACES = 86;

export type Place = {
  id: string;
  name: string;
  tagline: string | null;
  body: string;
  lat: number;
  lng: number;
  /** The best time to go, when the place's data says. */
  when?: string | null;
  /** The destination categories the place is tagged with; Milano places have none and are matched by their words. */
  kinds?: string[];
};

export type Local = { id: string; name: string; theme: string; places: Place[] };

export const locals: Local[] = [
  {
    "id": "iris",
    "name": "Iris",
    "theme": "Milano Soundscape",
    "places": [
      {
        "id": "mogo",
        "name": "MOGO",
        "tagline": "HI-FI FLAVORS WITH A MILANESE TWIST",
        "body": "Bold, colorful, and full of energy. The kind of spot where you go for a quick bite, stay for the listening bar, and end up ordering everything twice.",
        "lat": 45.4938161,
        "lng": 9.1803073
      },
      {
        "id": "gesto",
        "name": "Gesto",
        "tagline": "SUSTAINABLE BITES, EASY SHARING",
        "body": "Minimal, playful, and planet-friendly. A place where food becomes a conversation in a light, fun, and effortless vibe.",
        "lat": 45.473264,
        "lng": 9.2079162
      },
      {
        "id": "lubna-milano",
        "name": "Lubna Milano",
        "tagline": "AN INTIMATE LIVING ROOM FOR DRINKS",
        "body": "Soft lights, eclectic touches, and cocktails that taste like new stories. It’s cozy, creative, and quietly one of the best spots in town.",
        "lat": 45.4412285,
        "lng": 9.2051969
      },
      {
        "id": "arca-milano",
        "name": "Arca Milano",
        "tagline": "URBAN DINING WITH A CREATIVE SOUL",
        "body": "A vibrant space where food, design and people come together naturally. Easy vibes, good energy, and the kind of place that works any time of day.",
        "lat": 45.4412889,
        "lng": 9.1689602
      },
      {
        "id": "bicchierino-bar",
        "name": "Bicchierino bar",
        "tagline": "FINE GLASSES, BIG LAUGHS",
        "body": "A tiny bar with a huge heart. Perfect for a quick drink before dinner or a long one after — always relaxed, always welcoming.",
        "lat": 45.4506351,
        "lng": 9.1490303
      },
      {
        "id": "ultramarino",
        "name": "Ultramarino",
        "tagline": "ULTRA MILANESE",
        "body": "Tapas, wine, and that warm Mediterranean buzz. Come with friends or meet some there — it works both ways.",
        "lat": 45.4742297,
        "lng": 9.2092283
      }
    ]
  },
  {
    "id": "fabiana",
    "name": "Fabiana",
    "theme": "Creative writing",
    "places": [
      {
        "id": "parco-idroscalo-milano",
        "name": "Parco Idroscalo Milano",
        "tagline": "MILAN’S OUTDOOR PLAYGROUND",
        "body": "Water, green spaces, and endless ways to reset your mind. From morning runs to lazy picnics, it’s also a great spot to find inspiration.",
        "lat": 45.46293,
        "lng": 9.2920447
      },
      {
        "id": "terrazza-belvedere-di-palazzo-regione-lombardia",
        "name": "Terrazza Belvedere di Palazzo Regione Lombardia",
        "tagline": "THE CITY UNDER YOUR FEET",
        "body": "A quiet panoramic spot perfect for reflection. People say you can see patterns of Milan from up there, like no where else.",
        "lat": 45.4871471,
        "lng": 9.195449
      },
      {
        "id": "gogol-company",
        "name": "Gogol & Company",
        "tagline": "WHERE IT ALL BEGINS",
        "body": "A cozy indie bookstore-café where strangers become familiar faces. Come for a reading, or maybe two.",
        "lat": 45.449734,
        "lng": 9.1505716
      },
      {
        "id": "rainbow-park",
        "name": "Rainbow Park",
        "tagline": "FOLLOW THE WATER FLOW",
        "body": "A calm escape full of positive energy. Families, friends, music — the kind of place that brings out your lighter side.",
        "lat": 45.4596074,
        "lng": 9.2904985
      },
      {
        "id": "bosco-delle-querce",
        "name": "Bosco delle Querce",
        "tagline": "ART IN THE LOCAL WOODS",
        "body": "A peaceful reset only a short distance from the city. Here you can find workshops, old artisans working the wood, schools playing and learning.",
        "lat": 45.6452644,
        "lng": 9.153133
      }
    ]
  },
  {
    "id": "sabrina",
    "name": "Sabrina",
    "theme": "Get cozy",
    "places": [
      {
        "id": "combo-milano",
        "name": "Combo, Milano",
        "tagline": "CONNECT WITH DIGITAL NOMADS",
        "body": "Part hostel, part creative hub. Combo is where travelers, freelancers, and locals mix naturally — no effort needed.",
        "lat": 45.4497584,
        "lng": 9.1668972
      },
      {
        "id": "casa-museo-boschi-di-stefano",
        "name": "Casa Museo Boschi Di Stefano",
        "tagline": "MODERN ART INSIDE A REAL HOME",
        "body": "An intimate collection that feels personal at every turn. It’s like visiting Milan’s artistic past through someone’s living room.",
        "lat": 45.4789013,
        "lng": 9.2114638
      },
      {
        "id": "colibri",
        "name": "Colibrì",
        "tagline": "BOOKS, DRINKS & A LITTLE MAGIC",
        "body": "A literary bar where the vibe is soft and welcoming. Nearby the University of Milan, if you want the full student vibe!",
        "lat": 45.461544,
        "lng": 9.1958624
      },
      {
        "id": "cascina-cuccagna",
        "name": "Cascina Cuccagna",
        "tagline": "URBAN GREEN & COMMUNITY FEELING",
        "body": "A restored farmhouse in the city, full of gardens, workshops, and good food. Don't miss the local market during the week! So Milanese.",
        "lat": 45.4510554,
        "lng": 9.211527
      },
      {
        "id": "fuorimano-otbp",
        "name": "Fuorimano OTBP",
        "tagline": "COZY CORNERS & EASY BRUNCH VIBES",
        "body": "Colorful, eclectic, and surprisingly relaxing. Come for brunch or for a drink: the more the merrier!",
        "lat": 45.508381,
        "lng": 9.207595
      }
    ]
  },
  {
    "id": "christian",
    "name": "Christian",
    "theme": "Work, eat, repeat",
    "places": [
      {
        "id": "copernico-milan-isola-copernico",
        "name": "Copernico - Milan - Isola Copernico",
        "tagline": "GET-IT-DONE",
        "body": "Bright spaces, focused energy, and people building things. A coworking spot that actually helps you get stuff done.",
        "lat": 45.4876169,
        "lng": 9.1939861
      },
      {
        "id": "alto-ristorante",
        "name": "Alto Ristorante",
        "tagline": "DINING WITH A DUOMO VIEW",
        "body": "Hidden in an office building, revealed at the top. Elegant, intimate, and unforgettable. The kind of place that you can't ignore.",
        "lat": 45.4631712,
        "lng": 9.1967838
      },
      {
        "id": "salsamenteria-di-parma",
        "name": "Salsamenteria di Parma",
        "tagline": "COMFORT FOOD, THE EMILIAN WAY",
        "body": "Prosciutto, parmigiano, and dishes that taste like home. Simple, hearty, and truly unbeatable for a satisfying lunch.",
        "lat": 45.4664893,
        "lng": 9.1953118
      },
      {
        "id": "aroma-napoletano",
        "name": "Aroma Napoletano",
        "tagline": "THE KIND OF BREAKFAST THAT FIXES YOUR DAY",
        "body": "Cappuccino done right and the legendary Ischitan cornetto. Warm, rich, and absolutely worth the pilgrimage.",
        "lat": 45.4898638,
        "lng": 9.1898888
      },
      {
        "id": "gloria-osteria-milano",
        "name": "Gloria Osteria Milano",
        "tagline": "THE NEW CLASSIC OF BRERA",
        "body": "Stylish, vibrant, and instantly iconic. A beautiful space with top-quality dishes — the kind of dinner spot that always impresses.",
        "lat": 45.471816,
        "lng": 9.1834434
      }
    ]
  },
  {
    "id": "erica",
    "name": "Erica",
    "theme": "Meet new people",
    "places": [
      {
        "id": "circolo-magnolia",
        "name": "Circolo Magnolia",
        "tagline": "MUSIC MEETS PURE FREEDOM",
        "body": "Out in the green, Magnolia is where you go to dance, laugh, and forget the concept of time. Try it in the summer or one of the Teenage Dream/90s themed nights.",
        "lat": 45.463623,
        "lng": 9.286067
      },
      {
        "id": "otto",
        "name": "oTTo",
        "tagline": "SLOW VIBES IN A FAST CITY",
        "body": "A calm corner where you can pause and let conversations unfold. That rare feeling of being exactly where you should be, you know?",
        "lat": 45.481881,
        "lng": 9.1798634
      },
      {
        "id": "i-mirador",
        "name": "I Mirador",
        "tagline": "SUNSETS, CITY VIEWS, AND EASY VIBES",
        "body": "A rooftop where Milan feels lighter. Perfect for golden-hour chats, slow drinks, and that moment when the city finally exhales.",
        "lat": 45.4510317,
        "lng": 9.1780994
      },
      {
        "id": "le-presine-volanti",
        "name": "Le Presine Volanti",
        "tagline": "THE COZIEST CORNER WITH NORTH-AFRICA FOOD",
        "body": "Warm, intimate, and full of character — the kind of place that makes you feel instantly safe. Come for a meal and fall in love with the owners, Otta & Alem.",
        "lat": 45.4610813,
        "lng": 9.2097363
      },
      {
        "id": "flora-et-labora",
        "name": "Flora et Labora",
        "tagline": "COFFEE AND EASY CONVERSATIONS",
        "body": "A cozy spot wrapped in plants and the smell of good coffee. Work flows naturally, and the chats with the friendly locals flow even better. Come for the vibe, stay for the people.",
        "lat": 45.4494774,
        "lng": 9.1771425
      },
      {
        "id": "lato-d-libreria-del-desiderio",
        "name": "Lato D | Libreria del Desiderio",
        "tagline": "FEMINISM, READING AND GOOD HUMANS",
        "body": "A tiny literary sanctuary where 4 incredible women will make you feel at home. Let new ideas and authors come to you, from children books to deep-insightful essays.",
        "lat": 45.4813942,
        "lng": 9.1736902
      }
    ]
  }
];

export type Video = {
  id: string;
  src: string;
  poster: string;
  place: Place;
  /** The clip shows the area around the place, not the place itself. */
  approx?: boolean;
};

export type Creator = Local & {
  /** The slug of the city or destination whose map shows these places. */
  city: string;
  /** INDI's own picks on a map, not a local: no sticker, no profile. */
  curated?: boolean;
  photo: string | null;
  hue: number;
  tint: string;
  ink: string;
  videos: Video[];
};

type Look = { photo: string | null; hue: number; tint: string; ink: string; uploads: string[] };

const PROFILES: Record<string, Look> = {
  iris: {
    photo: "/Iris.avif",
    hue: 30,
    tint: "oklch(0.74 0.15 38)",
    ink: "oklch(0.27 0.07 38)",
    uploads: ["mogo", "gesto", "lubna-milano", "bicchierino-bar", "ultramarino"],
  },
  fabiana: {
    photo: "/fabiana.avif",
    hue: 150,
    tint: "oklch(0.87 0.15 122)",
    ink: "oklch(0.3 0.07 125)",
    uploads: [
      "parco-idroscalo-milano",
      "terrazza-belvedere-di-palazzo-regione-lombardia",
      "gogol-company",
      "rainbow-park",
      "bosco-delle-querce",
    ],
  },
  sabrina: {
    photo: "/sabrina.jpg",
    hue: 75,
    tint: "oklch(0.85 0.14 85)",
    ink: "oklch(0.3 0.06 70)",
    uploads: ["combo-milano", "casa-museo-boschi-di-stefano", "colibri", "cascina-cuccagna", "fuorimano-otbp"],
  },
  christian: {
    photo: "/christian.jpg",
    hue: 250,
    tint: "oklch(0.74 0.1 200)",
    ink: "oklch(0.26 0.05 205)",
    uploads: [],
  },
  erica: {
    photo: "/Erica.avif",
    hue: 340,
    tint: "oklch(0.84 0.09 352)",
    ink: "oklch(0.33 0.11 355)",
    uploads: [
      "circolo-magnolia",
      "otto",
      "i-mirador",
      "le-presine-volanti",
      "flora-et-labora",
      "lato-d-libreria-del-desiderio",
    ],
  },
};

export const creators: Creator[] = locals.map((local) => {
  const profile: Look = PROFILES[local.id] ?? {
    photo: null,
    hue: 60,
    tint: "oklch(0.86 0.03 77)",
    ink: "oklch(0.3 0.03 77)",
    uploads: [],
  };
  return {
    ...local,
    city: "milano",
    photo: profile.photo,
    hue: profile.hue,
    tint: profile.tint,
    ink: profile.ink,
    videos: local.places
      .filter((place) => profile.uploads.includes(place.id))
      .map((place) => ({
        id: place.id,
        src: `/milano/videos/${place.id}.mp4`,
        poster: `/milano/posters/${place.id}.jpg`,
        place,
      })),
  };
});
