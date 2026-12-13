import { TYPE_LABEL, destinations, localsOf, priceLabel } from "@/components/destinations/catalog";
import { cityData } from "./city-data";
import { creators, type Place, type Video } from "./milano";

export type LevelId = "tranquillo" | "curioso" | "selvaggio";

export const LEVELS: { id: LevelId; label: string; dots: number }[] = [
  { id: "tranquillo", label: "Tranquillo", dots: 1 },
  { id: "curioso", label: "Curioso", dots: 2 },
  { id: "selvaggio", label: "Selvaggio", dots: 3 },
];

export type Stop = {
  id: string;
  name: string;
  tagline: string | null;
  lat: number;
  lng: number;
  when: string;
  note: string;
  heads?: string;
};

export type Level = { line: string; length: string; done: number; stops: Stop[] };

export type Review = {
  id: string;
  author: string;
  from: string;
  rating: 1 | 2 | 3 | 4 | 5;
  month: string;
  what: string;
  text: string;
  reply?: string;
  featured?: boolean;
};

export type Experience = {
  id: string;
  title: string;
  host: string;
  hostRole: string;
  relation: string;
  where: string;
  length: string;
  group: string;
  price: number | null;
  text: string;
  poster: string;
};

export type Profile = {
  id: string;
  /** The slug of the city or destination the local belongs to. */
  city: string;
  name: string;
  g: "f" | "m";
  hue: number;
  theme: string;
  area: string;
  years: number | null;
  /** What kind of guide they are, when it is more than a local: "Guida certificata". */
  role?: string;
  languages: string[];
  bio: string;
  secret: string | null;
  verified: boolean;
  metInPerson: boolean;
  meetings: number;
  responds: string | null;
  counts: Record<1 | 2 | 3 | 4 | 5, number>;
  reviews: Review[];
  levels: Record<LevelId, Level | null>;
  experiences: Experience[];
  hourly: number | null;
  day: number | null;
  /** A meeting at a set length and price, for locals who are not booked by the hour or the day. */
  meet?: { title: string; price: string; hint: string };
  availability: string;
  photo: string | null;
  videos: Video[];
};

function placesOf(id: string) {
  const creator = creators.find((item) => item.id === id);
  if (!creator) throw new Error(`Unknown local ${id}`);
  return creator;
}

function stop(localId: string, placeId: string, when: string, note: string, heads?: string): Stop {
  const place = placesOf(localId).places.find((item: Place) => item.id === placeId);
  if (!place) throw new Error(`Unknown place ${placeId}`);
  return { id: place.id, name: place.name, tagline: place.tagline, lat: place.lat, lng: place.lng, when, note, heads };
}

export const MIN_REVIEWS_FOR_SCORE = 3;

export function reviewCount(p: Profile) {
  return Object.values(p.counts).reduce((sum, n) => sum + n, 0);
}

export function average(p: Profile) {
  const total = reviewCount(p);
  if (!total) return 0;
  const sum = (Object.entries(p.counts) as [string, number][]).reduce((acc, [star, n]) => acc + Number(star) * n, 0);
  return Math.round((sum / total) * 10) / 10;
}

export function hasScore(p: Profile) {
  return reviewCount(p) >= MIN_REVIEWS_FOR_SCORE;
}

export function g(p: Profile, f: string, m: string) {
  return p.g === "f" ? f : m;
}

export function decimal(value: number) {
  return value.toFixed(1).replace(".", ",");
}

export function euro(value: number) {
  return `${value}\u00a0€`;
}

export function languageList(list: string[]) {
  const names: Record<string, string> = {
    Italiano: "italiano",
    English: "inglese",
    Français: "francese",
    Deutsch: "tedesco",
    Español: "spagnolo",
    Português: "portoghese",
  };
  const words = list.map((item) => names[item] ?? item.toLowerCase());
  if (words.length < 2) return words.join("");
  return `${words.slice(0, -1).join(", ")} e ${words[words.length - 1]}`;
}

export type TimeOption = { id: string; title: string; price: string; hint: string };

export function timeOptions(p: Profile): TimeOption[] {
  const options: TimeOption[] = [];
  if (p.meet) options.push({ id: "meet", ...p.meet });
  if (p.hourly) options.push({ id: "hours", title: "Qualche ora insieme", price: `${euro(p.hourly)} all’ora`, hint: "Minimo due ore" });
  if (p.day) options.push({ id: "day", title: "Una giornata intera", price: euro(p.day), hint: "Dalle 10 a dopo cena" });
  for (const exp of p.experiences) {
    options.push({
      id: exp.id,
      title: exp.title,
      price: exp.price === null ? "Gratis" : `${euro(exp.price)} a persona`,
      hint: `Con ${exp.host}`,
    });
  }
  return options;
}

export function fromPrice(p: Profile) {
  if (p.meet) return p.meet.price;
  if (p.hourly) return `Da ${euro(p.hourly)} all’ora`;
  if (p.day) return `${euro(p.day)} la giornata`;
  return "Prezzo da concordare";
}

const erica: Profile = {
  id: "erica",
  city: "milano",
  name: "Erica",
  g: "f",
  hue: 340,
  theme: "Meet new people",
  area: "Isola",
  years: 9,
  languages: ["Italiano", "English", "Español"],
  bio: "Sono arrivata a Milano per l’università e non me ne sono più andata. Il sabato lavoro in una libreria in Isola, il resto del tempo lo passo a far conoscere persone tra loro: è la cosa che mi riesce meglio. Se arrivi da sola, con me non lo resti a lungo.",
  secret: "Il martedì sera da Lato D c’è un gruppo di lettura in inglese. Nessuno ti chiede niente: ti siedi e ascolti.",
  verified: true,
  metInPerson: true,
  meetings: 141,
  responds: "entro 3 ore",
  counts: { 5: 108, 4: 14, 3: 3, 2: 1, 1: 1 },
  reviews: [
    {
      id: "e1",
      author: "Lucía",
      from: "Madrid",
      rating: 5,
      month: "novembre 2026",
      what: "Una giornata intera",
      text: "Llegué sola y sin conocer a nadie. A las ocho de la tarde estaba cenando con seis personas que Erica me había presentado durante el día. No es una guía: es una amiga que te presta su ciudad.",
      featured: true,
    },
    {
      id: "e2",
      author: "Tom",
      from: "Manchester",
      rating: 5,
      month: "ottobre 2026",
      what: "Qualche ora insieme",
      text: "Erica asked what I actually like before suggesting anything. Ended up in a tiny bookshop and on a rooftop I would never have found. Relaxed, honest, zero tourist traps.",
    },
    {
      id: "e3",
      author: "Giulia",
      from: "Bari",
      rating: 5,
      month: "ottobre 2026",
      what: "Cena a casa di Otta & Alem",
      text: "La cena da Otta e Alem è stata la serata più bella del viaggio. Erica è rimasta con noi fino alla fine, anche se non doveva.",
    },
    {
      id: "e4",
      author: "Marco",
      from: "Torino",
      rating: 3,
      month: "settembre 2026",
      what: "Qualche ora insieme",
      text: "Persona simpaticissima, ma il giro è stato troppo di corsa: tre posti in due ore. Mi sarebbe piaciuto fermarmi di più da oTTo.",
      reply: "Hai ragione Marco, avevo stretto troppo i tempi. Adesso chiedo sempre prima che ritmo si vuole tenere. Torna, e da oTTo ci restiamo quanto vuoi.",
    },
    {
      id: "e5",
      author: "Anaïs",
      from: "Lione",
      rating: 5,
      month: "agosto 2026",
      what: "Una giornata intera",
      text: "Magnolia d’estate con il suo gruppo di amici: mi sono sentita a casa dopo dieci minuti. Perfetta per chi viaggia da sola.",
    },
    {
      id: "e6",
      author: "Kenji",
      from: "Osaka",
      rating: 4,
      month: "luglio 2026",
      what: "Qualche ora insieme",
      text: "Very kind and patient with my English. The café full of plants was perfect for working. I only wished we had more time.",
    },
    {
      id: "e7",
      author: "Sara",
      from: "Bologna",
      rating: 1,
      month: "giugno 2026",
      what: "Qualche ora insieme",
      text: "Ci eravamo date appuntamento alle 15 ed Erica è arrivata con quaranta minuti di ritardo, senza avvisare. Ho perso metà pomeriggio ad aspettare.",
      reply: "Sara, mi dispiace davvero. Quel giorno la metro era ferma e avevo il telefono scarico, ma avrei dovuto trovare il modo di avvisarti. Ti ho rimborsata e da allora mando sempre un messaggio il giorno prima.",
    },
  ],
  levels: {
    tranquillo: {
      line: "Caffè, libri e un tramonto. Tutto di giorno, tutto a piedi o in metro.",
      length: "Mezza giornata",
      done: 342,
      stops: [
        stop("erica", "flora-et-labora", "Mattina", "Prendi il tavolo vicino alla finestra: il wifi funziona e nessuno ti mette fretta."),
        stop("erica", "lato-d-libreria-del-desiderio", "Pomeriggio", "Chiedi a Chiara un libro a caso. Non sbaglia mai."),
        stop("erica", "i-mirador", "Tramonto", "Arriva mezz’ora prima del tramonto se vuoi un posto sul bordo."),
      ],
    },
    curioso: {
      line: "Posti dove la gente si parla. Entri da sola, esci con un nome in rubrica.",
      length: "Una giornata",
      done: 188,
      stops: [
        stop("erica", "flora-et-labora", "Mattina", "Il tavolo lungo è condiviso: siediti lì, non al tavolino."),
        stop("erica", "otto", "Pomeriggio", "Al bancone la conversazione parte da sola. Ordina quello che prende chi hai accanto."),
        stop(
          "erica",
          "le-presine-volanti",
          "Cena",
          "Di’ che ti mando io: Alem ti farà assaggiare qualcosa fuori menù.",
          "Pochi tavoli: prenota almeno un giorno prima.",
        ),
      ],
    },
    selvaggio: {
      line: "Fuori dal centro e fino a tardi. Da fare in compagnia, o con la voglia di trovarla lì.",
      length: "Dal pomeriggio a notte fonda",
      done: 61,
      stops: [
        stop(
          "erica",
          "lato-d-libreria-del-desiderio",
          "Martedì, 19:00",
          "Il gruppo di lettura in inglese: il modo più facile per conoscere gente in questa città.",
          "Solo il martedì. Gli altri giorni chiude alle 19:30.",
        ),
        stop("erica", "le-presine-volanti", "Cena", "Mangia qui prima di andare: dopo non trovi niente di buono."),
        stop(
          "erica",
          "circolo-magnolia",
          "Notte",
          "Le serate anni ’90 sono le più facili per attaccare bottone.",
          "È all’Idroscalo, lontano dal centro: controlla come torni prima di partire.",
        ),
      ],
    },
  },
  experiences: [
    {
      id: "presine",
      title: "Cena a casa di Otta & Alem",
      host: "Otta & Alem",
      hostRole: "proprietari di Le Presine Volanti",
      relation: "Erica li conosce da sei anni ed era alla loro inaugurazione.",
      where: "Le Presine Volanti, Porta Romana",
      length: "3 ore",
      group: "Fino a 6 persone",
      price: 45,
      text: "Una cena a tavola lunga, prima che apra il ristorante. Otta ti mostra come si fa l’injera, Alem racconta come sono arrivati a Milano.",
      poster: "/milano/posters/le-presine-volanti.jpg",
    },
    {
      id: "latod",
      title: "Martedì sera a Lato D",
      host: "Chiara",
      hostRole: "libraia di Lato D",
      relation: "Erica lavora con lei in libreria il sabato.",
      where: "Lato D, Isola",
      length: "2 ore",
      group: "Fino a 12 persone",
      price: null,
      text: "Un gruppo di lettura in inglese, aperto a chi passa. Chiara sceglie il testo, si legge ad alta voce e poi si va a bere qualcosa.",
      poster: "/milano/posters/lato-d-libreria-del-desiderio.jpg",
    },
  ],
  hourly: 25,
  day: 110,
  availability: "Weekend e sere",
  photo: placesOf("erica").photo,
  videos: placesOf("erica").videos,
};

const sabrina: Profile = {
  id: "sabrina",
  city: "milano",
  name: "Sabrina",
  g: "f",
  hue: 75,
  theme: "Get cozy",
  area: "Città Studi",
  years: 4,
  languages: ["Italiano", "English", "Português"],
  bio: "Sono brasiliana, a Milano da quattro anni. Ho imparato la città un mercato alla volta, quindi i miei giri sono fatti di cibo, case e persone che ti fanno sentire a casa anche se sei appena arrivata.",
  secret: "Al mercato di Cascina Cuccagna c’è un banco di formaggi di Lodi. Chiedi la raspadura e guarda come la tagliano.",
  verified: true,
  metInPerson: false,
  meetings: 26,
  responds: "entro un giorno",
  counts: { 5: 14, 4: 5, 3: 2, 2: 2, 1: 0 },
  reviews: [
    {
      id: "s1",
      author: "Hannah",
      from: "Berlino",
      rating: 5,
      month: "novembre 2026",
      what: "Una mattina in caseificio a Lodi",
      text: "The cheese morning in Lodi was the highlight of our trip. Marta doesn’t speak English, but Sabrina translated everything, including the jokes.",
      featured: true,
    },
    {
      id: "s2",
      author: "Elena",
      from: "Roma",
      rating: 2,
      month: "ottobre 2026",
      what: "Qualche ora insieme",
      text: "Il posto del brunch era chiuso e abbiamo girato a vuoto per quasi un’ora. Sabrina gentilissima, ma serviva un piano B.",
      reply: "Elena, hai ragione: non avevo controllato l’orario di quel lunedì. Adesso ogni giro ha un’alternativa pronta. Mi dispiace per la mattina persa.",
    },
    {
      id: "s3",
      author: "Pedro",
      from: "Lisbona",
      rating: 5,
      month: "ottobre 2026",
      what: "Una giornata intera",
      text: "Falar português em Milão com alguém que conhece cada mercado da cidade. A Sabrina é incrível, voltamos com a mala cheia de queijo.",
    },
    {
      id: "s4",
      author: "Chloé",
      from: "Parigi",
      rating: 4,
      month: "settembre 2026",
      what: "Qualche ora insieme",
      text: "Très douce, de très bons conseils. La Casa Boschi Di Stefano, quelle découverte ! Un peu en retard au rendez-vous, mais rien de grave.",
    },
    {
      id: "s5",
      author: "Luca",
      from: "Verona",
      rating: 5,
      month: "agosto 2026",
      what: "Una giornata intera",
      text: "Ritmo lento, come promesso. Ho visto meno cose del solito e me le ricordo tutte.",
    },
  ],
  levels: {
    tranquillo: {
      line: "Brunch, una casa piena di quadri e un tè tra i libri. Niente fretta.",
      length: "Mezza giornata",
      done: 97,
      stops: [
        stop("sabrina", "fuorimano-otbp", "Mattina", "Il brunch della domenica finisce presto: arriva entro le 11."),
        stop("sabrina", "casa-museo-boschi-di-stefano", "Pomeriggio", "Prenota la visita guidata: le stanze si capiscono meglio con qualcuno che le racconta."),
        stop("sabrina", "colibri", "Sera", "Prendi un libro dallo scaffale e un tè. Nessuno ti guarda."),
      ],
    },
    curioso: {
      line: "Mercati, tavoli condivisi e gente che lavora con le mani.",
      length: "Una giornata",
      done: 54,
      stops: [
        stop("sabrina", "cascina-cuccagna", "Mattina", "Chiedi del mercato contadino: gli orari cambiano con la stagione."),
        stop("sabrina", "combo-milano", "Pomeriggio", "Siediti al tavolo grande. È lì che si conosce gente."),
        stop("sabrina", "colibri", "Sera", "Il giovedì c’è musica dal vivo, si sta stretti ma bene."),
      ],
    },
    selvaggio: {
      line: "Fuori Milano, in un caseificio vero, e ritorno per l’aperitivo.",
      length: "Una giornata, fuori città",
      done: 12,
      stops: [
        {
          id: "lodi",
          name: "Lodi, il centro storico",
          tagline: "A 30 MINUTI DI TRENO",
          lat: 45.3142,
          lng: 9.5036,
          when: "Mattina",
          note: "Passeggia in piazza della Vittoria e cerca i banchi di raspadura al mercato.",
          heads: "Treno da Milano Centrale o Rogoredo. Controlla l’ultimo rientro della sera.",
        },
        stop("sabrina", "cascina-cuccagna", "Pomeriggio", "Torna in tempo per il mercato: porta a casa quello che hai assaggiato."),
        stop("sabrina", "combo-milano", "Sera", "La terrazza d’estate si riempie di nomadi digitali: perfetta per raccontare la giornata."),
      ],
    },
  },
  experiences: [
    {
      id: "lodi",
      title: "Una mattina in caseificio a Lodi",
      host: "Marta",
      hostRole: "casara a Lodi",
      relation: "Sabrina compra i suoi formaggi al mercato di Cascina Cuccagna da tre anni.",
      where: "Lodi, 30 minuti di treno da Milano",
      length: "Dalle 9 alle 13",
      group: "Fino a 4 persone",
      price: 60,
      text: "Marta ti fa entrare in laboratorio mentre lavora la raspadura, il formaggio di Lodi che si serve a riccioli sottilissimi. Si finisce assaggiando al tavolo di casa sua.",
      poster: "/milano/posters/cascina-cuccagna.jpg",
    },
  ],
  hourly: 20,
  day: 95,
  availability: "Weekend e giorni feriali",
  photo: placesOf("sabrina").photo,
  videos: placesOf("sabrina").videos,
};

const christian: Profile = {
  id: "christian",
  city: "milano",
  name: "Christian",
  g: "m",
  hue: 250,
  theme: "Work, eat, repeat",
  area: "Porta Nuova",
  years: 6,
  languages: ["Italiano", "English"],
  bio: "Faccio il consulente e lavoro da remoto tre giorni a settimana. Conosco i posti dove si lavora bene, si mangia meglio e si chiude la giornata con una bella vista. Se sei a Milano per lavoro, ti risparmio parecchie cene sbagliate.",
  secret: "Il cornetto ischitano di Aroma Napoletano finisce prima delle dieci. Dopo, solo rimpianti.",
  verified: true,
  metInPerson: false,
  meetings: 2,
  responds: "entro qualche ora",
  counts: { 5: 1, 4: 1, 3: 0, 2: 0, 1: 0 },
  reviews: [
    {
      id: "c1",
      author: "Priya",
      from: "Londra",
      rating: 5,
      month: "novembre 2026",
      what: "Qualche ora insieme",
      text: "Booked Christian for half a day between meetings. Coworking pass sorted, lunch at the Salsamenteria, and a dinner tip that impressed my client.",
      featured: true,
    },
    {
      id: "c2",
      author: "Andrea",
      from: "Napoli",
      rating: 4,
      month: "ottobre 2026",
      what: "Qualche ora insieme",
      text: "Da napoletano diffidavo del cornetto ischitano a Milano. Aveva ragione lui. Giro breve ma utile.",
    },
  ],
  levels: {
    tranquillo: {
      line: "Colazione, una scrivania e un pranzo che vale la pausa.",
      length: "Una giornata di lavoro",
      done: 9,
      stops: [
        stop("christian", "aroma-napoletano", "Colazione", "Prendi il cornetto ischitano. Fidati."),
        stop("christian", "copernico-milan-isola-copernico", "Mattina", "Il day pass si compra alla reception, non serve prenotare."),
        stop("christian", "salsamenteria-di-parma", "Pranzo", "Il tagliere per uno basta per due."),
      ],
    },
    curioso: {
      line: "Le cene giuste per un cliente, o per festeggiare un contratto.",
      length: "Una serata",
      done: 3,
      stops: [
        stop("christian", "gloria-osteria-milano", "Cena", "Chiedi un tavolo nella sala interna, è più tranquilla.", "Prenota con qualche giorno di anticipo."),
        stop("christian", "alto-ristorante", "Dopocena", "Sali per un drink anche se hai già cenato: la vista sul Duomo vale da sola."),
      ],
    },
    selvaggio: null,
  },
  experiences: [],
  hourly: 30,
  day: null,
  availability: "Giorni feriali, dopo le 18",
  photo: placesOf("christian").photo,
  videos: placesOf("christian").videos,
};

const fabiana: Profile = {
  id: "fabiana",
  city: "milano",
  name: "Fabiana",
  g: "f",
  hue: 150,
  theme: "Creative writing",
  area: "Navigli",
  years: 12,
  languages: ["Italiano", "English", "Français"],
  bio: "Scrivo racconti e tengo laboratori di scrittura nelle scuole. Cerco i posti dove la città si sente meno, quelli dove viene voglia di prendere appunti. Porta un quaderno.",
  secret: "Dalla Terrazza Belvedere, nelle giornate limpide, si vedono le Alpi dietro i grattacieli. Nessuno ci crede finché non sale.",
  verified: true,
  metInPerson: true,
  meetings: 0,
  responds: null,
  counts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  reviews: [],
  levels: {
    tranquillo: {
      line: "Una libreria, una terrazza sopra la città e un parco sull’acqua.",
      length: "Mezza giornata",
      done: 0,
      stops: [
        stop("fabiana", "gogol-company", "Mattina", "Siediti al bancone e scrivi qualcosa: qui è normale."),
        stop(
          "fabiana",
          "terrazza-belvedere-di-palazzo-regione-lombardia",
          "Pomeriggio",
          "Guarda verso nord: con il cielo pulito ci sono le montagne.",
          "Ingresso gratuito ma con giorni e orari ridotti: controlla prima di salire.",
        ),
        stop("fabiana", "rainbow-park", "Sera", "Segui il canale fino alla fine del parco."),
      ],
    },
    curioso: {
      line: "Acqua, verde e posti dove la gente fa cose: corre, suona, legge.",
      length: "Una giornata",
      done: 0,
      stops: [
        stop("fabiana", "parco-idroscalo-milano", "Mattina", "Gira il lago in senso antiorario, la luce è migliore."),
        stop("fabiana", "rainbow-park", "Pomeriggio", "Nel weekend c’è spesso musica sul prato."),
        stop("fabiana", "gogol-company", "Sera", "Controlla il calendario delle letture: sono aperte a tutti."),
      ],
    },
    selvaggio: {
      line: "Fuori città, in un bosco dove si lavora il legno. Torni con le mani sporche.",
      length: "Una giornata, fuori città",
      done: 0,
      stops: [
        stop(
          "fabiana",
          "bosco-delle-querce",
          "Mattina",
          "Cerca i laboratori vicino all’ingresso: gli artigiani lasciano guardare.",
          "È a Seveso, fuori Milano: treno da Cadorna, poi un tratto a piedi.",
        ),
        stop(
          "fabiana",
          "parco-idroscalo-milano",
          "Tramonto",
          "Al rientro, fermati qui a scrivere cosa hai visto.",
          "Poco illuminato la sera: vai via prima che faccia buio.",
        ),
      ],
    },
  },
  experiences: [
    {
      id: "querce",
      title: "Mezza giornata con Piero, intagliatore",
      host: "Piero",
      hostRole: "artigiano del legno",
      relation: "Fabiana porta lì i suoi laboratori di scrittura da cinque anni.",
      where: "Bosco delle Querce, Seveso, 40 minuti di treno",
      length: "Mezza giornata",
      group: "Fino a 8 persone",
      price: 35,
      text: "Piero lavora il legno delle querce cadute nel parco. Lui ti mette in mano uno scalpello, Fabiana ti dà un quaderno: si esce con un oggetto e una pagina scritta.",
      poster: "/milano/posters/bosco-delle-querce.jpg",
    },
  ],
  hourly: 20,
  day: 90,
  availability: "Weekend",
  photo: placesOf("fabiana").photo,
  videos: placesOf("fabiana").videos,
};

const iris: Profile = {
  id: "iris",
  city: "milano",
  name: "Iris",
  g: "f",
  hue: 30,
  theme: "Milano Soundscape",
  area: "Porta Venezia",
  years: 7,
  languages: ["Italiano", "English", "Deutsch"],
  bio: "Faccio la sound designer e passo le serate a cercare posti dove la musica è scelta con cura. A Milano si mangia bene ovunque: io ti porto dove si mangia bene e si ascolta meglio.",
  secret: "Da MOGO, dopo le dieci, il selezionatore accetta richieste. Chiedi qualcosa di strano: di solito lo ha.",
  verified: true,
  metInPerson: true,
  meetings: 14,
  responds: "entro qualche ora",
  counts: { 5: 8, 4: 2, 3: 1, 2: 0, 1: 0 },
  reviews: [
    {
      id: "i1",
      author: "Jonas",
      from: "Amburgo",
      rating: 5,
      month: "novembre 2026",
      what: "Una sera da MOGO con Davide",
      text: "Iris knows every listening bar in the city and every person behind the decks. The vinyl night at MOGO felt like being let in on a secret.",
      featured: true,
    },
    {
      id: "i2",
      author: "Marta",
      from: "Valencia",
      rating: 4,
      month: "ottobre 2026",
      what: "Qualche ora insieme",
      text: "Muy buena música y mejores tapas en Ultramarino. Un poco ruidoso para hablar, pero Iris lo avisó antes.",
    },
    {
      id: "i3",
      author: "Paolo",
      from: "Firenze",
      rating: 3,
      month: "settembre 2026",
      what: "Qualche ora insieme",
      text: "Posti bellissimi ma tutti piuttosto cari, e non me l’aspettavo. Sarebbe stato utile saperlo prima.",
      reply: "Hai ragione Paolo, avrei dovuto dirti subito la fascia di prezzo. Adesso la scrivo accanto a ogni posto quando preparo il giro.",
    },
  ],
  levels: {
    tranquillo: {
      line: "Pranzo leggero, un bicchiere di vino e due chiacchiere al bancone.",
      length: "Mezza giornata",
      done: 58,
      stops: [
        stop("iris", "gesto", "Pranzo", "Ordina tre piatti piccoli da dividere, è fatto per quello."),
        stop("iris", "arca-milano", "Pomeriggio", "Il cortile interno è il posto più tranquillo."),
        stop("iris", "bicchierino-bar", "Aperitivo", "Fatti consigliare il vino: cambiano bottiglia ogni settimana."),
      ],
    },
    curioso: {
      line: "Dove la musica è scelta da qualcuno, non da una playlist.",
      length: "Una serata",
      done: 31,
      stops: [
        stop("iris", "ultramarino", "Aperitivo", "Siediti al bancone, è lì che si parla con chi lavora."),
        stop("iris", "mogo", "Cena", "Prenota il tavolo vicino all’impianto, non quello in vetrina."),
      ],
    },
    selvaggio: {
      line: "Fino a tardi, tra listening bar e salotti dove si fa notte.",
      length: "Dalla cena a notte fonda",
      done: 9,
      stops: [
        stop("iris", "mogo", "Cena", "Resta dopo le dieci, quando il selezionatore accetta richieste."),
        stop(
          "iris",
          "lubna-milano",
          "Notte",
          "Chiedi un cocktail fuori carta: lo inventano sul momento.",
          "Zona Corvetto, la sera il ritorno in metro è lungo: tieni conto di un taxi.",
        ),
      ],
    },
  },
  experiences: [
    {
      id: "mogo",
      title: "Una sera da MOGO con Davide",
      host: "Davide",
      hostRole: "selezionatore di MOGO",
      relation: "Iris ha registrato con lui due serate in vinile.",
      where: "MOGO, Isola",
      length: "3 ore",
      group: "Fino a 4 persone",
      price: 40,
      text: "Cena al bancone vicino all’impianto, poi Davide ti fa scegliere i dischi della serata e racconta perché li ha comprati.",
      poster: "/milano/posters/mogo.jpg",
    },
  ],
  hourly: 25,
  day: null,
  availability: "Sere e weekend",
  photo: placesOf("iris").photo,
  videos: placesOf("iris").videos,
};

/** The guides the Milano assistant knows. */
export const profiles: Profile[] = [iris, fabiana, sabrina, christian, erica];

/** Not in the destination data, which the copy needs for "Nuova su INDI" or "Nuovo su INDI". */
const GENDER: Record<string, Profile["g"]> = {
  "jp-kenji": "m",
  "kr-junho": "m",
  "vn-minh": "m",
  "pe-mateo": "m",
};

/** The destination locals, on the same profile page as Milano's: what their data says, and no more. */
const destinationProfiles: Profile[] = destinations.flatMap((destination) => {
  const city = cityData(destination.id);
  return localsOf(destination.id).flatMap((local): Profile[] => {
    const creator = city?.creators.find((item) => item.id === local.id);
    if (!creator) return [];
    return [
      {
        id: local.id,
        city: destination.id,
        name: local.name,
        g: GENDER[local.id] ?? "f",
        hue: creator.hue,
        theme: creator.theme,
        area: local.city,
        years: null,
        role: local.type === "local" ? undefined : TYPE_LABEL[local.type],
        languages: local.languages,
        bio: local.bio,
        secret: null,
        verified: false,
        metInPerson: false,
        meetings: 0,
        responds: null,
        counts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        reviews: [],
        levels: { tranquillo: null, curioso: null, selvaggio: null },
        experiences: [],
        hourly: null,
        day: null,
        meet: { title: `Un incontro di ${local.meetDuration}`, price: priceLabel(local), hint: `A ${local.city}` },
        availability: `Incontri di ${local.meetDuration}`,
        photo: creator.photo,
        videos: creator.videos,
      },
    ];
  });
});

export function profileById(id: string) {
  return profiles.find((profile) => profile.id === id) ?? destinationProfiles.find((profile) => profile.id === id);
}

/** Every local with a profile page, on every map. */
export const allProfiles: Profile[] = [...profiles, ...destinationProfiles];
