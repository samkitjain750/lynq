export type QrContentType = "url" | "vcard" | "phone" | "email" | "whatsapp";

export type DotStyleId =
  | "square"
  | "rounded"
  | "extra-rounded"
  | "dots"
  | "classy"
  | "classy-rounded"
  | "diamond"
  | "leaf";

export type EyeFrameStyleId =
  | "square"
  | "rounded"
  | "soft"
  | "circle"
  | "diamond"
  | "leaf"
  | "modern"
  | "classy";

export type EyeBallStyleId =
  | "square"
  | "dot"
  | "rounded"
  | "soft"
  | "diamond"
  | "leaf"
  | "classy";

export type LogoShape = "none" | "circle" | "square" | "rounded" | "hexagon";

export type ColorMode = "solid" | "linear";
export type ErrorLevel = "L" | "M" | "Q" | "H";
export type ExportFormat = "png" | "svg" | "pdf";
export type Resolution = 800 | 1500 | 3000;

export type PresetId =
  | "minimal"
  | "modern"
  | "luxury"
  | "corporate"
  | "restaurant"
  | "retail"
  | "house-of-print";

export type StyleComboId = "minimal" | "luxury" | "corporate" | "restaurant" | "modern" | "bold";

export type QrContentFields = {
  url: string;
  phone: string;
  email: string;
  emailSubject: string;
  emailBody: string;
  whatsappPhone: string;
  whatsappMessage: string;
  vcardFirst: string;
  vcardLast: string;
  vcardOrg: string;
  vcardTitle: string;
  vcardPhone: string;
  vcardEmail: string;
  vcardUrl: string;
};

export type QrStudioState = {
  contentType: QrContentType;
  isDynamic: boolean;
  fields: QrContentFields;
  fgMode: ColorMode;
  fgColor: string;
  fgColor2: string;
  bgColor: string;
  bgTransparent: boolean;
  bodyStyle: DotStyleId;
  eyeFrame: EyeFrameStyleId;
  eyeBall: EyeBallStyleId;
  logoDataUrl: string | null;
  logoSize: number;
  logoMargin: number;
  logoShape: LogoShape;
  logoHideBackgroundDots: boolean;
  errorCorrection: ErrorLevel;
  margin: number;
  resolution: Resolution;
  preset: PresetId | null;
  styleCombo: StyleComboId | null;
};

export const DEFAULT_FIELDS: QrContentFields = {
  url: "https://ly-nq.it",
  phone: "",
  email: "",
  emailSubject: "",
  emailBody: "",
  whatsappPhone: "",
  whatsappMessage: "",
  vcardFirst: "",
  vcardLast: "",
  vcardOrg: "",
  vcardTitle: "",
  vcardPhone: "",
  vcardEmail: "",
  vcardUrl: "",
};

export const DEFAULT_QR_STATE: QrStudioState = {
  contentType: "url",
  isDynamic: true,
  fields: { ...DEFAULT_FIELDS },
  fgMode: "solid",
  // Richer navy reads more premium than flat #083060 on dense modules
  fgColor: "#173E78",
  fgColor2: "#DEBB00",
  bgColor: "#FFFFFF",
  bgTransparent: false,
  bodyStyle: "extra-rounded",
  eyeFrame: "soft",
  eyeBall: "dot",
  logoDataUrl: null,
  logoSize: 0.22,
  logoMargin: 8,
  logoShape: "circle",
  logoHideBackgroundDots: true,
  errorCorrection: "H",
  /** Quiet zone in modules — 4 matches the QR spec; keeps the code filling most of the canvas */
  margin: 4,
  resolution: 1500,
  preset: "house-of-print",
  styleCombo: null,
};

export const RESOLUTION_OPTIONS: { value: Resolution; label: string; hint: string }[] = [
  { value: 800, label: "Web", hint: "800 px" },
  { value: 1500, label: "HD", hint: "1500 px" },
  { value: 3000, label: "Print", hint: "3000 px" },
];
