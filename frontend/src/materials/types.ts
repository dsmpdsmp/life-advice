/** One kind of a material: what it's for and what to keep in mind. */
export type MaterialKind = { name: string; use: string; note?: string };

/** A material's advice in one language. */
export type MaterialText = {
  /** "Краска для стен и потолка" */
  title: string;
  /** One line for the list: the question the page answers */
  question: string;
  intro: string;
  kinds: MaterialKind[];
  /** How to choose: what to look at on the label and in the shop */
  tips: string[];
  /** Extra words people search with, space-separated */
  keywords: string;
};

export type MaterialSlug =
  | "paint"
  | "primer"
  | "plaster"
  | "putty"
  | "wallpaper"
  | "drywall"
  | "screed"
  | "flooring"
  | "tile"
  | "tile-adhesive"
  | "grout"
  | "waterproofing"
  | "sealant"
  | "cable"
  | "fasteners";

export type MaterialTexts = Record<MaterialSlug, MaterialText>;
