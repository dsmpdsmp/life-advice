import type { Locale, LocaleContent } from "./structure.js";
import { ru } from "./ru.js";
import { en } from "./en.js";
import { kk } from "./kk.js";
import { uk } from "./uk.js";

export * from "./structure.js";

export const content: Record<Locale, LocaleContent> = { ru, en, kk, uk };
