export const INTERESTS = [
  { value: "food", label: "Cibo e vino" },
  { value: "nature", label: "Natura e trekking" },
  { value: "lake", label: "Lago e barca" },
  { value: "art", label: "Arte e storia" },
  { value: "villages", label: "Borghi nascosti" },
  { value: "crafts", label: "Artigianato" },
  { value: "nightlife", label: "Vita notturna" },
  { value: "photo", label: "Posti da fotografare" },
] as const;

export const ROLES = [
  {
    value: "trip",
    label: "Sto organizzando un viaggio",
    hint: "Date, ritmo, e se vuoi qualcuno del posto.",
  },
  {
    value: "live",
    label: "Vivo in una città e voglio farla scoprire",
    hint: "Consigli, qualche ora, o un’esperienza.",
  },
  {
    value: "both",
    label: "Entrambe le cose",
    hint: "Un local può anche essere in viaggio.",
  },
] as const;

export const CITIES = ["Napoli", "Bologna", "Palermo"] as const;

export const DAYS = [
  { value: 1, label: "1 giorno" },
  { value: 2, label: "2 giorni" },
  { value: 3, label: "3 giorni" },
  { value: 4, label: "4 o più" },
] as const;

export const GROUPS = [
  { value: "solo", label: "Da solo" },
  { value: "couple", label: "In coppia" },
  { value: "friends", label: "Con amici" },
  { value: "family", label: "In famiglia" },
] as const;

export const PACES = [
  { value: "relaxed", label: "Rilassato", hint: "Poche tappe, pranzi lunghi." },
  { value: "balanced", label: "Bilanciato", hint: "Una cosa bella, e tempo per perdersi." },
  { value: "intense", label: "Intenso", hint: "Giornate piene, si parte presto." },
] as const;

export const BUDGETS = [
  { value: "low", label: "Meno di 30\u00a0€" },
  { value: "mid", label: "30–80\u00a0€" },
  { value: "high", label: "Più di 80\u00a0€" },
] as const;

export const MEETS = [
  {
    value: "tips",
    label: "Solo i suoi consigli",
    hint: "Messaggi e posti. Nessun appuntamento.",
  },
  {
    value: "one_experience",
    label: "Un’esperienza insieme",
    hint: "Una cosa sola, fatta in due.",
  },
  {
    value: "whole_trip",
    label: "Un local che mi accompagna per tutto il viaggio",
    hint: "Qualcuno che resta, dal primo giorno.",
  },
] as const;

export const TRANSPORTS = [
  { value: "car", label: "In auto" },
  { value: "public", label: "Con i mezzi" },
  { value: "walk_bike", label: "A piedi o in bici" },
] as const;

export const LOCAL_TYPES = [
  {
    value: "local",
    label: "Conosco la mia città, ma non uso molto i social",
    hint: "Il video lo facciamo insieme. Tu parli, noi teniamo il filo.",
  },
  {
    value: "creator",
    label: "Creo contenuti di viaggio e ho un pubblico",
    hint: "Porti un pezzo che hai già pubblicato.",
  },
  {
    value: "both",
    label: "Entrambe le cose",
    hint: "Il link, e se vuoi anche un video nuovo.",
  },
] as const;

export const OFFERS = [
  { value: "tips", label: "I miei consigli, o un percorso" },
  { value: "hours", label: "Accompagnare qualcuno per qualche ora" },
  { value: "experience", label: "Un’esperienza precisa: una cena, un’uscita in barca, un laboratorio" },
  { value: "full_day", label: "Una giornata intera" },
] as const;

export const LANGUAGES = ["Italiano", "English", "Français", "Deutsch", "Español", "Português"] as const;

export const AVAILABILITY = [
  { value: "weekend", label: "Weekend" },
  { value: "weekdays", label: "Giorni feriali" },
  { value: "evenings", label: "Sere" },
] as const;

export const PRICE_MODES = [
  { value: "experience", label: "A esperienza" },
  { value: "hour", label: "All’ora" },
  { value: "negotiable", label: "Decidiamolo insieme" },
] as const;

export const PLATFORMS = [
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "youtube", label: "YouTube" },
] as const;

export const FOLLOWERS = [
  { value: "under_1k", label: "Meno di 1.000" },
  { value: "1k_10k", label: "1.000–10.000" },
  { value: "10k_50k", label: "10.000–50.000" },
  { value: "50k_plus", label: "Più di 50.000" },
] as const;

export const PROMPTS = [
  { value: "place", label: "Mostraci il tuo posto preferito e dicci perché" },
  { value: "detail", label: "Porta la camera su un dettaglio che una guida non vede" },
  { value: "together", label: "Racconta chi viene con te, e cosa fate insieme" },
] as const;

export const SECRET_EXAMPLE =
  "Il molo dietro Villa Olmo, dove i pescatori tirano le reti alle sei e i tavolini del lungolago non arrivano. Se piove, la scala che scende sotto il portico di San Fedele: lì il caffè costa ancora un euro e venti.";

export type Interest = (typeof INTERESTS)[number]["value"];
export type Role = (typeof ROLES)[number]["value"];
export type Days = (typeof DAYS)[number]["value"];
export type Group = (typeof GROUPS)[number]["value"];
export type Pace = (typeof PACES)[number]["value"];
export type Budget = (typeof BUDGETS)[number]["value"];
export type Meet = (typeof MEETS)[number]["value"];
export type Transport = (typeof TRANSPORTS)[number]["value"];
export type LocalType = (typeof LOCAL_TYPES)[number]["value"];
export type Offer = (typeof OFFERS)[number]["value"];
export type Availability = (typeof AVAILABILITY)[number]["value"];
export type PriceMode = (typeof PRICE_MODES)[number]["value"];
export type Platform = (typeof PLATFORMS)[number]["value"];
export type Followers = (typeof FOLLOWERS)[number]["value"];

export type StepId =
  | "role"
  | "city"
  | "when"
  | "who"
  | "interests"
  | "pace"
  | "budget"
  | "meet"
  | "transport"
  | "unlock"
  | "bridge"
  | "whoLocal"
  | "place"
  | "loves"
  | "offers"
  | "secret"
  | "langs"
  | "price"
  | "proof"
  | "contact"
  | "ready"
  | "bye";

export type Answers = {
  role?: Role;
  cities: string[];
  cityOther: string;
  city: string;
  undecided: boolean;
  from: string;
  to: string;
  days?: Days;
  group?: Group;
  groupSize: number;
  interests: Interest[];
  pace?: Pace;
  budget?: Budget;
  meet?: Meet;
  transport?: Transport;
  email: string;
  emailSent: boolean;
  continueLocal?: boolean;
  localType?: LocalType;
  area: string;
  years?: number;
  offers: Offer[];
  secret: string;
  languages: string[];
  availability: Availability[];
  priceMode?: PriceMode;
  priceAmount?: number;
  platform?: Platform;
  socialUrl: string;
  followers?: Followers;
  prompt?: string;
  videoName: string;
  name: string;
  channel: "email" | "whatsapp";
  contact: string;
  consent: boolean;
};

export type SavedProfile = {
  answers: Answers;
  index: number;
};

export const initialAnswers: Answers = {
  cities: [],
  cityOther: "",
  city: "",
  undecided: false,
  from: "",
  to: "",
  groupSize: 2,
  interests: [],
  email: "",
  emailSent: false,
  area: "",
  offers: [],
  secret: "",
  languages: ["Italiano"],
  availability: [],
  socialUrl: "",
  videoName: "",
  name: "",
  channel: "email",
  contact: "",
  consent: false,
};

export type Issue = { field: string; message: string };

const LOCAL_STEPS: StepId[] = [
  "whoLocal",
  "place",
  "loves",
  "offers",
  "secret",
  "langs",
  "price",
  "proof",
  "contact",
  "ready",
];

const TRAVEL_STEPS: StepId[] = [
  "city",
  "when",
  "who",
  "interests",
  "pace",
  "budget",
  "meet",
  "transport",
  "unlock",
];

export function buildSteps(answers: Answers): StepId[] {
  const steps: StepId[] = ["role"];
  if (answers.role === "trip" || answers.role === "both") steps.push(...TRAVEL_STEPS);
  if (answers.role === "both") {
    steps.push("bridge");
    if (answers.continueLocal === true) steps.push(...LOCAL_STEPS);
    if (answers.continueLocal === false) steps.push("bye");
  }
  if (answers.role === "live") steps.push(...LOCAL_STEPS);
  return steps;
}

export function skippable(step: StepId, answers: Answers) {
  if (step === "transport") return true;
  if (step === "proof" && answers.localType !== "creator") return true;
  return false;
}

export function progressFor(step: StepId) {
  if (step === "role") return { label: "Inizio", current: 0, total: 1 };
  if (step === "bridge") return { label: "Poi", current: 1, total: 1 };
  if (step === "bye" || step === "ready") return { label: "Fatto", current: 1, total: 1 };
  const travel = TRAVEL_STEPS.indexOf(step as (typeof TRAVEL_STEPS)[number]);
  if (travel >= 0) return { label: "Viaggio", current: travel + 1, total: TRAVEL_STEPS.length };
  const local = LOCAL_STEPS.indexOf(step as (typeof LOCAL_STEPS)[number]);
  if (local >= 0) {
    return { label: "Local", current: local + 1, total: LOCAL_STEPS.length - 1 };
  }
  return { label: "Indi", current: 1, total: 1 };
}

export function stepMeta(step: StepId, answers: Answers) {
  switch (step) {
    case "role":
      return {
        title: "Come vuoi usare INDI?",
        lede: "Le stesse curiosità, da una parte e dall’altra. L’abbinamento viene da lì.",
      };
    case "city":
      return {
        title: "Dove vuoi andare?",
        lede: "Puoi segnarne più di una. Se manca, scrivila.",
      };
    case "when":
      return {
        title: "Quando, e per quanti giorni?",
        lede: "Le date possono aspettare. I giorni no: servono a tenere il ritmo.",
      };
    case "who":
      return {
        title: "Con chi viaggi?",
        lede: "Cambia tutto se siete in due o in dodici. Il dodici è il caso che rompe il percorso.",
      };
    case "interests":
      return {
        title: "Cosa ti fa venire voglia di partire?",
        lede: "Tutte quelle che vuoi. Sono le stesse che chiediamo a chi vive lì.",
      };
    case "pace":
      return {
        title: "Che ritmo preferisci?",
        lede: "Niente di giusto. Solo come vuoi sentirti a fine giornata.",
      };
    case "budget":
      return {
        title: "Quanto vuoi spendere in esperienze, al giorno?",
        lede: "Solo le esperienze. La camera non entra in questo conto.",
      };
    case "meet":
      return {
        title: "Ti piacerebbe conoscere un local?",
        lede: "Nessun impegno. Ci dice se resti sul percorso o vuoi una persona.",
      };
    case "transport":
      return {
        title: "Come ti sposti?",
        lede: "Se non lo sai ancora, salta. Si sistema dopo.",
      };
    case "unlock":
      return {
        title: "Il primo tratto è questo.",
        lede: "Il resto parte solo se lo chiedi. L’email serve a mandartelo, non a farti entrare.",
      };
    case "bridge":
      return {
        title: "Vuoi far scoprire la tua città?",
        lede: "Puoi farlo adesso, in pochi passi. Oppure ti fermi al viaggio.",
      };
    case "whoLocal":
      return {
        title: "Chi sei, su INDI?",
        lede: "Due modi diversi di stare qui. Il seguito cambia in base a questa risposta.",
      };
    case "place":
      return {
        title: "Quale città, e quale zona conosci meglio?",
        lede: "Quella che sapresti spiegare a occhi chiusi. Non tutta la cartina.",
      };
    case "loves":
      return {
        title: "Cosa ami far scoprire?",
        lede: "Le stesse etichette di chi sta per arrivare. Così vi trovate.",
      };
    case "offers":
      return {
        title: "Cosa puoi offrire?",
        lede: "Più di una, se è vero. Meglio una sola, se è quella giusta.",
      };
    case "secret":
      return {
        title: "Qual è il posto che nessuna guida racconta?",
        lede: "Una o due frasi. Diventa il testo del profilo: è il cuore di INDI.",
      };
    case "langs":
      return {
        title: "Che lingue parli, e quando ci sei?",
        lede: "Italiano è già segnato. Aggiungi solo quelle in cui staresti davvero con qualcuno.",
      };
    case "price":
      return {
        title: "Un prezzo indicativo?",
        lede: "Per esperienza o all’ora. Oppure lo decidete quando vi conoscete.",
      };
    case "proof":
      if (answers.localType === "creator") {
        return {
          title: "Dove ti seguono, e un video già online.",
          lede: "Il link del profilo, una fascia, e un pezzo che hai già pubblicato.",
        };
      }
      if (answers.localType === "both") {
        return {
          title: "Il link, oppure un video nuovo.",
          lede: "Se hai un profilo, partiamo da lì. Se preferisci, ti diamo noi la frase.",
        };
      }
      return {
        title: "Trenta secondi col telefono.",
        lede: "Scegli uno spunto. Il video lo registri adesso, o insieme nel weekend.",
      };
    case "contact":
      return {
        title: "Come ti raggiungiamo nel weekend?",
        lede: "Nome, e un’email o WhatsApp. Qui il contatto serve, perché il profilo lo costruiamo insieme.",
      };
    case "ready":
      return {
        title: "Ci sentiamo nel weekend.",
        lede: "Abbiamo il posto, l’offerta e un modo per scriverti. Basta per iniziare.",
      };
    case "bye":
      return {
        title: "Per ora il viaggio.",
        lede: "Il primo tratto resta qui. La tua città può aspettare un altro momento.",
      };
  }
}

export const ROW_LABEL: Record<StepId, string> = {
  role: "Uso",
  city: "Città",
  when: "Quando",
  who: "Con chi",
  interests: "Voglia",
  pace: "Ritmo",
  budget: "Budget",
  meet: "Local",
  transport: "Spostamenti",
  unlock: "Percorso",
  bridge: "Dopo",
  whoLocal: "Chi sei",
  place: "Zona",
  loves: "Ami",
  offers: "Offri",
  secret: "Il posto",
  langs: "Lingue",
  price: "Prezzo",
  proof: "Prova",
  contact: "Contatto",
  ready: "Stato",
  bye: "Stato",
};

export function toggleItem<T extends string>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function sizeFor(group: Group, current: number) {
  if (group === "solo") return 1;
  if (group === "couple") return 2;
  const max = group === "family" ? 8 : 12;
  const base = current >= 3 ? current : 4;
  return Math.min(max, base);
}

export function groupMax(group: Group) {
  if (group === "family") return 8;
  if (group === "friends") return 12;
  return group === "couple" ? 2 : 1;
}

function labelOf<T extends string | number>(
  options: readonly { value: T; label: string }[],
  value?: T,
) {
  return options.find((option) => option.value === value)?.label;
}

function parseISODate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

function formatRange(from: string, to: string) {
  const start = parseISODate(from);
  const end = parseISODate(to);
  const full = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short" });
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    const day = new Intl.DateTimeFormat("it-IT", { day: "numeric" });
    return `${day.format(start)}–${full.format(end)}`;
  }
  return `${full.format(start)}–${full.format(end)}`;
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function emailError(email?: string): Issue | null {
  const value = email?.trim() ?? "";
  if (!value) return { field: "email", message: "Ci serve un’email a cui mandare il percorso." };
  if (!isEmail(value)) return { field: "email", message: "Questa email non torna." };
  return null;
}

function phoneOk(value: string) {
  return value.replace(/\D/g, "").length >= 8;
}

export function answerLabel(step: StepId, answers: Answers): string | null {
  switch (step) {
    case "role":
      return labelOf(ROLES, answers.role) ?? null;
    case "city":
      return tripCityLabel(answers);
    case "when": {
      const parts: string[] = [];
      if (answers.undecided) parts.push("Date da decidere");
      else if (answers.from && answers.to) parts.push(formatRange(answers.from, answers.to));
      if (answers.days) parts.push(labelOf(DAYS, answers.days) ?? "");
      return parts.filter(Boolean).join(", ") || null;
    }
    case "who": {
      if (!answers.group) return null;
      const group = labelOf(GROUPS, answers.group);
      if (answers.group === "friends" || answers.group === "family") {
        return `${group}, in ${answers.groupSize}`;
      }
      return group ?? null;
    }
    case "interests":
    case "loves": {
      const picked = INTERESTS.filter((item) => answers.interests.includes(item.value));
      return picked.length ? picked.map((item) => item.label).join(", ") : null;
    }
    case "pace":
      return labelOf(PACES, answers.pace) ?? null;
    case "budget":
      return labelOf(BUDGETS, answers.budget) ?? null;
    case "meet":
      return labelOf(MEETS, answers.meet) ?? null;
    case "transport":
      return labelOf(TRANSPORTS, answers.transport) ?? null;
    case "unlock":
      if (answers.emailSent && answers.email.trim()) return `Percorso a ${answers.email.trim()}`;
      return "Primo tratto visibile";
    case "bridge":
      if (answers.continueLocal === true) return "Anche la mia città";
      if (answers.continueLocal === false) return "Per ora il viaggio";
      return null;
    case "whoLocal":
      return labelOf(LOCAL_TYPES, answers.localType) ?? null;
    case "place": {
      if (!answers.area.trim()) return null;
      const years =
        answers.years && answers.years > 0
          ? `, da ${answers.years} ${answers.years === 1 ? "anno" : "anni"}`
          : "";
      return `${answers.city}, ${answers.area.trim()}${years}`;
    }
    case "offers": {
      const picked = OFFERS.filter((item) => answers.offers.includes(item.value));
      return picked.length ? picked.map((item) => item.label).join(", ") : null;
    }
    case "secret":
      return answers.secret.trim() || null;
    case "langs": {
      const languages = answers.languages.join(", ");
      const when = AVAILABILITY.filter((item) => answers.availability.includes(item.value))
        .map((item) => item.label)
        .join(", ");
      if (languages && when) return `${languages} · ${when}`;
      return languages || when || null;
    }
    case "price":
      if (answers.priceMode === "negotiable") return "Decidiamolo insieme";
      if (answers.priceMode === "experience" && answers.priceAmount) {
        return `${answers.priceAmount}\u00a0€ a esperienza`;
      }
      if (answers.priceMode === "hour" && answers.priceAmount) {
        return `${answers.priceAmount}\u00a0€ all’ora`;
      }
      return labelOf(PRICE_MODES, answers.priceMode) ?? null;
    case "proof": {
      const bits: string[] = [];
      if (answers.platform) bits.push(labelOf(PLATFORMS, answers.platform) ?? "");
      if (answers.followers) bits.push(labelOf(FOLLOWERS, answers.followers) ?? "");
      if (answers.socialUrl.trim()) bits.push(answers.socialUrl.trim());
      if (answers.prompt) bits.push(labelOf(PROMPTS, answers.prompt as (typeof PROMPTS)[number]["value"]) ?? "");
      if (answers.videoName) bits.push(answers.videoName);
      const text = bits.filter(Boolean).join(" · ");
      return text || null;
    }
    case "contact": {
      const bits = [answers.name.trim(), answers.contact.trim()].filter(Boolean);
      return bits.length ? bits.join(" · ") : null;
    }
    case "ready":
      return answers.contact.trim() ? `Ci sentiamo su ${answers.contact.trim()}` : "Pronto";
    case "bye":
      return "Viaggio tenuto, città in pausa";
  }
}

export function history(steps: StepId[], index: number, answers: Answers) {
  const items: { from: "indi" | "you"; text: string }[] = [];
  for (const step of steps.slice(0, index)) {
    const meta = stepMeta(step, answers);
    items.push({ from: "indi", text: meta.title });
    const answer = answerLabel(step, answers);
    if (answer) items.push({ from: "you", text: answer });
    else if (skippable(step, answers)) items.push({ from: "you", text: "Saltata" });
  }
  return items;
}

const STOPS: Record<Interest, (city: string) => { title: string; detail: string }> = {
  food: (city) => ({
    title: `A tavola, fuori dalle guide di ${city}`,
    detail: "Due piatti, il vino della casa, e un posto dove il menu non è fotografato da dieci angolazioni.",
  }),
  nature: (city) => ({
    title: `Fuori da ${city}, a piedi`,
    detail: "Un sentiero che si chiude a pranzo, non a un belvedere col parcheggio pieno.",
  }),
  lake: (city) => ({
    title: `L’acqua, di lato a ${city}`,
    detail: "Una barca piccola o un molo dove non si scende dal pullman. Si parte quando il lago è ancora fermo.",
  }),
  art: (city) => ({
    title: `Una stanza, non il museo intero di ${city}`,
    detail: "Un’opera, una chiesa, un cortile. Poi si esce, prima che diventi una lista.",
  }),
  villages: (city) => ({
    title: `Un borgo che ${city} non mette in copertina`,
    detail: "Mezz’ora di strada, una piazza, e qualcuno che sa come si chiama il bar.",
  }),
  crafts: (city) => ({
    title: `Mani al lavoro, a ${city}`,
    detail: "Un laboratorio ancora aperto, dove si può stare a guardare senza comprare per forza.",
  }),
  nightlife: (city) => ({
    title: `Dopo cena, lontano dal corso di ${city}`,
    detail: "Un posto solo. Si arriva tardi e non si fa il giro dei locali.",
  }),
  photo: (city) => ({
    title: `La luce giusta, a ${city}`,
    detail: "Un’ora precisa, un angolo, e niente fila. La foto viene dopo, non prima.",
  }),
};

export function tripCities(answers: Answers): string[] {
  const selected = CITIES.filter((city) => answers.cities.includes(city));
  const other = answers.cityOther.trim().replace(/\s+/g, " ");
  if (!other) return [...selected];
  const known = CITIES.find((city) => city.toLocaleLowerCase("it") === other.toLocaleLowerCase("it"));
  if (!known) return [...selected, other];
  if (selected.includes(known)) return [...selected];
  return [...selected, known];
}

export function tripCityLabel(answers: Answers): string | null {
  const cities = tripCities(answers);
  if (cities.length === 0) return null;
  if (cities.length === 1) return cities[0];
  if (cities.length === 2) return `${cities[0]} e ${cities[1]}`;
  return `${cities.slice(0, -1).join(", ")} e ${cities[cities.length - 1]}`;
}

export function tripStops(answers: Answers) {
  const city = tripCityLabel(answers) ?? "Napoli";
  const first = INTERESTS.find((item) => answers.interests.includes(item.value));
  const open = first
    ? STOPS[first.value](city)
    : {
        title: `Una mattina a ${city}`,
        detail: "Senza lista. Il primo posto lo sceglie chi ci vive.",
      };
  return [
    { ...open, locked: false },
    { title: "Il giorno lento", detail: "Si sblocca con l’email.", locked: true },
    { title: "Quando il centro si svuota", detail: "Si sblocca con l’email.", locked: true },
  ];
}

export function validate(step: StepId, answers: Answers): Issue | null {
  switch (step) {
    case "role":
      return answers.role ? null : { field: "role", message: "Scegli da che parte iniziare." };
    case "city":
      return tripCities(answers).length
        ? null
        : { field: "city", message: "Scegli almeno una città, o scrivine una." };
    case "when":
      if (!answers.undecided && (!answers.from || !answers.to)) {
        return { field: "dates", message: "Aggiungi le date, oppure segna che non le hai ancora." };
      }
      if (!answers.undecided && answers.from && answers.to && answers.to < answers.from) {
        return { field: "dates", message: "La fine è prima dell’inizio." };
      }
      if (!answers.days) return { field: "days", message: "Quanti giorni, anche solo «4 o più»." };
      return null;
    case "who":
      return answers.group ? null : { field: "who", message: "Dicci con chi parti." };
    case "interests":
    case "loves":
      return answers.interests.length
        ? null
        : { field: step, message: "Scegline almeno una. Puoi tenerle tutte." };
    case "pace":
      return answers.pace ? null : { field: "pace", message: "Scegli un ritmo." };
    case "budget":
      return answers.budget ? null : { field: "budget", message: "Scegli una fascia." };
    case "meet":
      return answers.meet ? null : { field: "meet", message: "Scegli quanto vuoi avvicinarti a un local." };
    case "transport":
      return null;
    case "whoLocal":
      return answers.localType ? null : { field: "whoLocal", message: "Scegli come vuoi starti su INDI." };
    case "place":
      if (!answers.city) return { field: "city", message: "Scegli la città." };
      if (answers.area.trim().length < 2) {
        return { field: "area", message: "La zona, anche solo un quartiere." };
      }
      if (answers.years != null && (answers.years < 0 || answers.years > 90)) {
        return { field: "years", message: "Un numero di anni credibile, oppure lascialo vuoto." };
      }
      return null;
    case "offers":
      return answers.offers.length
        ? null
        : { field: "offers", message: "Scegli almeno un modo in cui puoi esserci." };
    case "secret":
      if (answers.secret.trim().length < 24) {
        return { field: "secret", message: "Una o due frasi. Il nome del posto, da solo, non basta." };
      }
      return null;
    case "langs":
      if (!answers.languages.length) return { field: "langs", message: "Almeno una lingua." };
      if (!answers.availability.length) {
        return { field: "availability", message: "Dicci quando ci sei: weekend, feriali o sere." };
      }
      return null;
    case "price":
      if (!answers.priceMode) return { field: "price", message: "Scegli come indicarlo." };
      if (answers.priceMode === "negotiable") return null;
      if (!answers.priceAmount || answers.priceAmount <= 0) {
        return { field: "amount", message: "Metti un numero, anche approssimativo." };
      }
      return null;
    case "proof":
      return validateProof(answers);
    case "contact":
      if (answers.name.trim().length < 2) {
        return { field: "name", message: "Il nome, anche quello lungo." };
      }
      if (answers.channel === "email" && !isEmail(answers.contact)) {
        return { field: "contact", message: "Questa email non torna." };
      }
      if (answers.channel === "whatsapp" && !phoneOk(answers.contact)) {
        return { field: "contact", message: "Il numero, con il prefisso." };
      }
      if (!answers.consent) {
        return { field: "consent", message: "Senza il consenso non possiamo scriverti." };
      }
      return null;
    default:
      return null;
  }
}

function validateProof(answers: Answers): Issue | null {
  const hasPrompt = Boolean(answers.prompt);
  const hasSocial = Boolean(answers.platform && answers.socialUrl.trim() && answers.followers);
  if (answers.localType === "creator") {
    if (!answers.platform) return { field: "platform", message: "Dove ti seguono." };
    if (!answers.socialUrl.trim() || !answers.socialUrl.includes(".")) {
      return { field: "url", message: "Il link al profilo, anche senza https." };
    }
    if (!answers.followers) return { field: "followers", message: "Una fascia basta. Non il numero esatto." };
    return null;
  }
  if (answers.localType === "both") {
    if (hasSocial || hasPrompt || answers.videoName) return null;
    if (answers.socialUrl.trim() && !answers.followers) {
      return { field: "followers", message: "Manca la fascia, oppure scegli uno spunto per il video." };
    }
    return {
      field: "prompt",
      message: "Il link del profilo, oppure uno spunto. Puoi anche saltare e farlo nel weekend.",
    };
  }
  if (!hasPrompt && !answers.videoName) {
    return {
      field: "prompt",
      message: "Scegli uno spunto, oppure salta e lo registrate nel weekend.",
    };
  }
  return null;
}
