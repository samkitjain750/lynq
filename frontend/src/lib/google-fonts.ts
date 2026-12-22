/** 200 popular Google Fonts sorted by usage. */
export const GOOGLE_FONTS = [
  "Inter",
  "Roboto",
  "Open Sans",
  "Lato",
  "Montserrat",
  "Poppins",
  "Oswald",
  "Raleway",
  "Nunito",
  "Merriweather",
  "Ubuntu",
  "Playfair Display",
  "Rubik",
  "Work Sans",
  "Fira Sans",
  "Quicksand",
  "Mulish",
  "Barlow",
  "Karla",
  "Libre Franklin",
  "DM Sans",
  "Manrope",
  "Space Grotesk",
  "Outfit",
  "Sora",
  "Plus Jakarta Sans",
  "Figtree",
  "Source Sans 3",
  "PT Sans",
  "Noto Sans",
  "Roboto Condensed",
  "Roboto Slab",
  "Mukta",
  "Hind",
  "Titillium Web",
  "Cabin",
  "Arimo",
  "Dosis",
  "Josefin Sans",
  "Abel",
  "Anton",
  "Bebas Neue",
  "Bitter",
  "Crimson Text",
  "Domine",
  "EB Garamond",
  "Exo 2",
  "Fjalla One",
  "Heebo",
  "IBM Plex Sans",
  "Inconsolata",
  "Jost",
  "Kanit",
  "Lora",
  "Maven Pro",
  "Nanum Gothic",
  "Noto Serif",
  "Oxygen",
  "Pacifico",
  "Permanent Marker",
  "PT Serif",
  "Questrial",
  "Rajdhani",
  "Righteous",
  "Roboto Mono",
  "Shadows Into Light",
  "Signika",
  "Slabo 27px",
  "Teko",
  "Varela Round",
  "Yanone Kaffeesatz",
  "Zilla Slab",
  "Archivo",
  "Archivo Narrow",
  "Asap",
  "Assistant",
  "Barlow Condensed",
  "Cairo",
  "Catamaran",
  "Chakra Petch",
  "Comfortaa",
  "Commissioner",
  "Cormorant",
  "Cormorant Garamond",
  "Courgette",
  "Crete Round",
  "Cuprum",
  "Dancing Script",
  "Didact Gothic",
  "DM Serif Display",
  "Encode Sans",
  "Epilogue",
  "Exo",
  "Familjen Grotesk",
  "Faustina",
  "Fraunces",
  "Gelasio",
  "Gothic A1",
  "Gruppo",
  "Hanken Grotesk",
  "IBM Plex Serif",
  "Inria Sans",
  "Inter Tight",
  "Josefin Slab",
  "Jura",
  "Kalam",
  "Khand",
  "Lexend",
  "Lexend Deca",
  "Libre Baskerville",
  "Libre Caslon Text",
  "Literata",
  "Lobster",
  "Lobster Two",
  "M PLUS 1p",
  "M PLUS Rounded 1c",
  "Martel",
  "Merriweather Sans",
  "Metropolis",
  "Mitr",
  "Montserrat Alternates",
  "Montserrat Subrayada",
  "Nanum Myeongjo",
  "Neuton",
  "Newsreader",
  "Noticia Text",
  "Noto Sans JP",
  "Noto Sans KR",
  "Noto Sans TC",
  "Noto Serif JP",
  "Nunito Sans",
  "Old Standard TT",
  "Oleo Script",
  "Overpass",
  "Oxygen Mono",
  "Palanquin",
  "Pathway Gothic One",
  "Patua One",
  "Philosopher",
  "Piazzolla",
  "Pinyon Script",
  "Platypi",
  "Poiret One",
  "Pontano Sans",
  "Prata",
  "Press Start 2P",
  "Prompt",
  "Proza Libre",
  "Public Sans",
  "Quattrocento",
  "Quattrocento Sans",
  "Raleway Dots",
  "Ramabhadra",
  "Rambla",
  "Rasa",
  "Red Hat Display",
  "Red Hat Text",
  "Red Rose",
  "Reem Kufi",
  "Roboto Flex",
  "Roboto Serif",
  "Rokkitt",
  "Rowdies",
  "Rufina",
  "Russo One",
  "Sacramento",
  "Saira",
  "Saira Condensed",
  "Sanchez",
  "Sarabun",
  "Satisfy",
  "Schibsted Grotesk",
  "Secular One",
  "Sen",
  "Shantell Sans",
  "Shippori Mincho",
  "Signika Negative",
  "Silkscreen",
  "Six Caps",
  "Skranji",
  "Smooch Sans",
  "Sofia Sans",
  "Sofia Sans Condensed",
  "Solway",
  "Sometype Mono",
  "Source Code Pro",
  "Source Serif 4",
  "Space Mono",
  "Spectral",
  "Spicy Rice",
  "Spline Sans",
  "Squada One",
  "Staatliches",
  "Stick No Bills",
  "Suez One",
  "Syne",
  "Tajawal",
  "Tangerine",
  "Taviraj",
  "Tenor Sans",
] as const;

export type GoogleFontFamily = (typeof GOOGLE_FONTS)[number];

export const GOOGLE_FONT_SET = new Set<string>(GOOGLE_FONTS);

const loaded = new Set<string>();
const loading = new Set<string>();

export function fontToGoogleParam(family: string) {
  return encodeURIComponent(family).replace(/%20/g, "+");
}

export function loadGoogleFont(family: string) {
  if (!family || loaded.has(family) || loading.has(family)) return;
  loading.add(family);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${fontToGoogleParam(family)}:wght@400;500;600;700&display=swap`;
  link.onload = () => {
    loaded.add(family);
    loading.delete(family);
  };
  link.onerror = () => loading.delete(family);
  document.head.appendChild(link);
}

/** Load many fonts in one Google Fonts request (chunks of 20). */
export function loadGoogleFontsBatch(families: string[]) {
  const pending = families.filter((f) => f && !loaded.has(f) && !loading.has(f));
  if (!pending.length) return;

  const CHUNK = 20;
  const chunk = pending.slice(0, CHUNK);
  const batchKey = chunk.join("|");
  if (loading.has(batchKey)) return;
  loading.add(batchKey);

  const params = chunk.map((f) => `family=${fontToGoogleParam(f)}:wght@400`).join("&");
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${params}&display=swap`;
  link.onload = () => {
    chunk.forEach((f) => loaded.add(f));
    loading.delete(batchKey);
    if (pending.length > CHUNK) {
      loadGoogleFontsBatch(pending.slice(CHUNK));
    }
  };
  link.onerror = () => {
    loading.delete(batchKey);
    chunk.forEach((f) => loadGoogleFont(f));
  };
  document.head.appendChild(link);
}

export function fontCssFamily(family: string) {
  if (GOOGLE_FONT_SET.has(family)) return `"${family}", system-ui, sans-serif`;
  return `"${family}", system-ui, sans-serif`;
}
