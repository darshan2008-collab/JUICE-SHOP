export type BeerIngredient = {
  kind:
    | "hop"
    | "citrus"
    | "grain"
    | "bean"
    | "nib"
    | "oat"
    | "mango"
    | "salt"
    | "berry"
    | "kokum";
  name: string;
  color?: string;
};

export type BeerMark = {
  phrase: string;
  note: string;
};

export type BeerNote = {
  title: string;
  text: string;
  color: string;
};

export type Beer = {
  id: string;
  name: string;
  style: string;
  shortWord: string;
  release: string;
  abv: number; // Caffeine mg or fizz index for display compatibility
  ibu: number; // Kcal per 100ml
  volumeMl: number;
  priceInr: number;
  servingTempC: number;
  features: [string, string, string];
  description: string;
  marks: [BeerMark, BeerMark, BeerMark];
  tastingNotes: [BeerNote, BeerNote, BeerNote];
  colors: {
    can: string;
    labelInk: string;
    accent: string;
    deep: string;
    lid: string;
    liquid: string;
    foam: string;
  };
  labelMotif: "flames" | "waves" | "stars" | "rays" | "halftone" | "rings";
  ingredients: BeerIngredient[];
};

export const BEERS: Beer[] = [
  {
    id: "coca-cola",
    name: "Coca-Cola",
    style: "Original Taste",
    shortWord: "CLASSIC",
    release: "Iconic",
    abv: 34,
    ibu: 42,
    volumeMl: 330,
    priceInr: 40,
    servingTempC: 3,
    features: ["Crisp caramel fizz", "Secret spice lift", "Ice-cold snap"],
    description:
      "The unmistakable red can. Crisp caramel fizz up front, a warm vanilla-spice lift, and a sparkling finish that hits best straight out of ice.",
    marks: [
      {
        phrase: "unmistakable red can",
        note: "Served chilled at 3°C so the carbonation stays sharp from the very first crack.",
      },
      {
        phrase: "vanilla-spice lift",
        note: "Balanced caramel sweetness with a bright citrus-spice undertone.",
      },
      {
        phrase: "straight out of ice",
        note: "High-pressure fizz engineered to hold its sparkle in the glass.",
      },
    ],
    tastingNotes: [
      {
        title: "Caramel",
        text: "Rich toasted sugar base with a smooth, classic cola body.",
        color: "#e61d2b",
      },
      {
        title: "Spice",
        text: "Subtle hints of vanilla, cinnamon, and bright citrus oil.",
        color: "#8f141c",
      },
      {
        title: "Crisp Fizz",
        text: "Sharp, lively bubbles that wake up every sip.",
        color: "#f5d7b8",
      },
    ],
    colors: {
      can: "#e61d2b",
      labelInk: "#ffffff",
      accent: "#e61d2b",
      deep: "#3b060a",
      lid: "#e0e0da",
      liquid: "#2d1209",
      foam: "#f3e2cf",
    },
    labelMotif: "waves",
    ingredients: [
      { kind: "bean", name: "Kola", color: "#5c2718" },
      { kind: "citrus", name: "Lime", color: "#9ee05a" },
      { kind: "nib", name: "Caramel", color: "#8c3d16" },
    ],
  },
  {
    id: "fanta",
    name: "Fanta",
    style: "Orange Burst",
    shortWord: "FRUITY",
    release: "Classic",
    abv: 0,
    ibu: 48,
    volumeMl: 330,
    priceInr: 40,
    servingTempC: 4,
    features: ["Bold orange pop", "Sweet citrus zest", "Playful fizz"],
    description:
      "Loud, bright, and unapologetically orange. Juicy citrus burst up front, sunny orange zest in the middle, and a bubbly finish made for hot afternoons.",
    marks: [
      {
        phrase: "unapologetically orange",
        note: "Vibrant orange flavour that pops the moment you pull the tab.",
      },
      {
        phrase: "Sunny orange zest",
        note: "Bright peel aroma keeps the sweetness lively and refreshing.",
      },
      {
        phrase: "hot afternoons",
        note: "Best poured over cracked ice for maximum citrus sparkle.",
      },
    ],
    tastingNotes: [
      {
        title: "Orange",
        text: "Sweet, juicy Valencia-style orange right at the top.",
        color: "#ff7900",
      },
      {
        title: "Zest",
        text: "A tangy citrus-peel snap that keeps it bright.",
        color: "#ffb703",
      },
      {
        title: "Sparkle",
        text: "Light, bouncy carbonation with a clean fruity finish.",
        color: "#1b5ec7",
      },
    ],
    colors: {
      can: "#ff7900",
      labelInk: "#ffffff",
      accent: "#ff7900",
      deep: "#4a1c00",
      lid: "#e0e0da",
      liquid: "#ff8000",
      foam: "#ffe5c2",
    },
    labelMotif: "halftone",
    ingredients: [
      { kind: "citrus", name: "Orange", color: "#ff8800" },
      { kind: "mango", name: "Zest", color: "#ffb703" },
      { kind: "salt", name: "Fizz", color: "#fff3e0" },
    ],
  },
  {
    id: "sprite",
    name: "Sprite",
    style: "Lemon-Lime Crisp",
    shortWord: "CLEAR",
    release: "Classic",
    abv: 0,
    ibu: 39,
    volumeMl: 330,
    priceInr: 40,
    servingTempC: 3,
    features: ["Zero caffeine", "Sharp lemon-lime", "Crystal clear"],
    description:
      "Crystal-clear refreshment with zero distractions. Sharp lemon-lime cut up front, icy carbonation, and a bone-clean finish that resets your palate.",
    marks: [
      {
        phrase: "zero distractions",
        note: "Caffeine-free, clear, and built purely for instant thirst relief.",
      },
      {
        phrase: "Sharp lemon-lime",
        note: "Zesty lime and bright lemon oils balanced with crisp fizz.",
      },
      {
        phrase: "resets your palate",
        note: "Clean, dry citrus snap without any heavy aftertaste.",
      },
    ],
    tastingNotes: [
      {
        title: "Lemon",
        text: "Bright, tart lemon juice splash on the first sip.",
        color: "#ffd60a",
      },
      {
        title: "Lime",
        text: "Crisp green lime zest for that signature Sprite bite.",
        color: "#008b47",
      },
      {
        title: "Ice Snap",
        text: "High-fizz clarity that feels freezing cold.",
        color: "#b7f0c8",
      },
    ],
    colors: {
      can: "#008b47",
      labelInk: "#ffffff",
      accent: "#008b47",
      deep: "#032916",
      lid: "#e0e0da",
      liquid: "#daf5bf",
      foam: "#f7fff0",
    },
    labelMotif: "rays",
    ingredients: [
      { kind: "citrus", name: "Lime", color: "#52b788" },
      { kind: "hop", name: "Lemon", color: "#ffe14d" },
      { kind: "salt", name: "Sparkle", color: "#e8fff0" },
    ],
  },
  {
    id: "campa",
    name: "Campa",
    style: "Heritage Cola",
    shortWord: "RETRO",
    release: "Heritage",
    abv: 32,
    ibu: 44,
    volumeMl: 330,
    priceInr: 30,
    servingTempC: 3,
    features: ["Classic Indian cola", "Bold berry-caramel", "High fizz"],
    description:
      "The Great Indian Taste, back in a bold purple can. Deep kola caramel up front, a nostalgic spice-berry twist, and punchy fizz that lingers.",
    marks: [
      {
        phrase: "Great Indian Taste",
        note: "An iconic heritage cola recipe, chilled and canned for a new generation.",
      },
      {
        phrase: "spice-berry twist",
        note: "A slightly richer, rounder kola note that sets Campa apart.",
      },
      {
        phrase: "punchy fizz",
        note: "Strong carbonation built to stay lively even over plenty of ice.",
      },
    ],
    tastingNotes: [
      {
        title: "Kola",
        text: "Deep, nostalgic cola richness with a smooth caramel core.",
        color: "#6a1b9a",
      },
      {
        title: "Berry",
        text: "A subtle dark-fruit lift that rounds out the spice.",
        color: "#9c27b0",
      },
      {
        title: "Gold Fizz",
        text: "Crisp, energetic bubbles with a clean cola finish.",
        color: "#ffd54f",
      },
    ],
    colors: {
      can: "#6a1b9a",
      labelInk: "#fff6e5",
      accent: "#7b1fa2",
      deep: "#210633",
      lid: "#e0e0da",
      liquid: "#2b1018",
      foam: "#f2dfea",
    },
    labelMotif: "rings",
    ingredients: [
      { kind: "kokum", name: "Cola", color: "#7b1fa2" },
      { kind: "berry", name: "Berry", color: "#ba68c8" },
      { kind: "bean", name: "Spice", color: "#5d2e1e" },
    ],
  },
  {
    id: "mirinda",
    name: "Mirinda",
    style: "Tangy Orange",
    shortWord: "TANGY",
    release: "Classic",
    abv: 0,
    ibu: 46,
    volumeMl: 330,
    priceInr: 40,
    servingTempC: 4,
    features: ["Tangy tangerine", "Bold citrus punch", "Juicy finish"],
    description:
      "Pure tangy energy in a vibrant orange can. Sweet tangerine up front, a cheeky sour-orange zing, and fizzy bubbles that keep things fun.",
    marks: [
      {
        phrase: "vibrant orange can",
        note: "Brighter, tangier, and packed with punchy orange character.",
      },
      {
        phrase: "sour-orange zing",
        note: "That signature Mirinda tang gives it extra zip over regular orange sodas.",
      },
      {
        phrase: "keep things fun",
        note: "Serve ice-cold straight from the can or over crushed ice.",
      },
    ],
    tastingNotes: [
      {
        title: "Tangerine",
        text: "Sweet, punchy tangerine juice burst on the first taste.",
        color: "#ff5500",
      },
      {
        title: "Tang",
        text: "A lively citrus-acid zing that makes your mouth water.",
        color: "#ffb700",
      },
      {
        title: "Leaf Fresh",
        text: "Bright green-citrus lift with a clean, bubbly finish.",
        color: "#43a047",
      },
    ],
    colors: {
      can: "#ff5500",
      labelInk: "#ffffff",
      accent: "#ff5500",
      deep: "#421400",
      lid: "#e0e0da",
      liquid: "#ff6600",
      foam: "#ffe8d1",
    },
    labelMotif: "flames",
    ingredients: [
      { kind: "mango", name: "Tangerine", color: "#ff6d00" },
      { kind: "citrus", name: "Citrus", color: "#ffca28" },
      { kind: "hop", name: "Tang", color: "#66bb6a" },
    ],
  },
  {
    id: "red-bull",
    name: "Red Bull",
    style: "Energy Drink",
    shortWord: "WINGS",
    release: "Original",
    abv: 80,
    ibu: 45,
    volumeMl: 250,
    priceInr: 125,
    servingTempC: 4,
    features: ["80mg caffeine", "Taurine & B-vitamins", "Alpine water"],
    description:
      "Vitalizes body and mind. Crisp, lightly carbonated energy formula with caffeine, taurine, and B-group vitamins in the iconic blue-and-silver can.",
    marks: [
      {
        phrase: "Vitalizes body and mind",
        note: "Formulated for focus, late nights, and high-output days.",
      },
      {
        phrase: "caffeine, taurine",
        note: "80 mg of caffeine per 250 ml can, balanced with essential B-vitamins.",
      },
      {
        phrase: "blue-and-silver can",
        note: "Always best served chilled at 4°C for that sharp, clean snap.",
      },
    ],
    tastingNotes: [
      {
        title: "Crisp Tart",
        text: "Clean, tangy-sweet energy signature with zero heaviness.",
        color: "#1b3b8c",
      },
      {
        title: "Amber Gold",
        text: "Bright golden pour with fine, brisk carbonation.",
        color: "#f5b800",
      },
      {
        title: "Bull Kick",
        text: "Sharp, refreshing finish that wakes up the senses.",
        color: "#d61f3c",
      },
    ],
    colors: {
      can: "#1b3b8c",
      labelInk: "#ffffff",
      accent: "#d61f3c",
      deep: "#0b1738",
      lid: "#d4dae6",
      liquid: "#e5b537",
      foam: "#fff7dc",
    },
    labelMotif: "stars",
    ingredients: [
      { kind: "berry", name: "Energy", color: "#d61f3c" },
      { kind: "grain", name: "Taurine", color: "#f5b800" },
      { kind: "salt", name: "Spark", color: "#dce4f5" },
    ],
  },
];

export const BEER_BY_ID = Object.fromEntries(BEERS.map((b) => [b.id, b])) as Record<
  string,
  Beer
>;
