import { useEffect, useId, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { INTL_LOCALES, useI18n } from "../i18n";
import { useFeaturesT } from "../i18n-features";
import { useRenovationT } from "../i18n-renovation";
import { useShopping } from "../shopping";
import { useMaterialsT } from "../i18n-materials";
import type { MaterialSlug } from "../materials";
import { CheckIcon } from "../components/icons";
import { RegionSwitcher } from "../components/Prices";
import { usePricesT } from "../i18n-prices";
import { formatRange, priceFor, usePrices, useRegion, type PriceData, type Region } from "../prices";

/*
 * Materials for one room, from its size. Openings are taken as standard (door 0.9 × 2 m,
 * window 1.4 × 1.5 m); typical rates are editable on each card. Inputs are kept in the browser.
 */

const DOOR = { w: 0.9, h: 2 };
const WINDOW = { w: 1.4, h: 1.5 };

const DEFAULTS = {
  length: "4",
  width: "3",
  height: "2.7",
  doors: "1",
  windows: "1",
  paintCoverage: "10",
  paintCoats: "2",
  primerCoverage: "7",
  rollWidth: "0.53",
  rollLength: "10.05",
  plasterMm: "10",
  puttyLayers: "2",
  screedCm: "5",
  tileArea: "",
  tileReserve: "10",
  packArea: "2",
  laminateReserve: "7",
  plank: "2.5",
};
type Inputs = typeof DEFAULTS;
const KEY = "life-advice:calculator";

/** Cards counted in the estimate; wallpaper and tile are left out at first as alternatives to paint and laminate. */
type CardId =
  | "paintWalls"
  | "paintCeiling"
  | "primer"
  | "wallpaper"
  | "plaster"
  | "putty"
  | "screed"
  | "tile"
  | "laminate"
  | "skirting";
const ESTIMATE_KEY = "life-advice:estimate";
const ESTIMATE_DEFAULT: CardId[] = ["paintWalls", "paintCeiling", "primer", "plaster", "putty", "screed", "laminate", "skirting"];

function readEstimate(): CardId[] {
  try {
    const saved = JSON.parse(localStorage.getItem(ESTIMATE_KEY) ?? "null");
    return Array.isArray(saved) ? saved.filter((x): x is CardId => typeof x === "string") : ESTIMATE_DEFAULT;
  } catch {
    return ESTIMATE_DEFAULT;
  }
}

/** What a card's materials cost: the sum of amount × price for each part; null when a price is missing. */
type Cost = { min: number; max: number; from: Region | null };
function costOf(data: PriceData | null, region: Region, parts: [key: string, amount: number][]): Cost | null {
  if (!data) return null;
  const out: Cost = { min: 0, max: 0, from: null };
  for (const [key, amount] of parts) {
    if (amount <= 0) continue;
    const p = priceFor(data, key, region);
    if (!p) return null;
    out.min += p.min * amount;
    out.max += p.max * amount;
    out.from ??= p.from;
  }
  return out;
}

function readInputs(): Inputs {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    const out = { ...DEFAULTS };
    for (const k of Object.keys(DEFAULTS) as (keyof Inputs)[]) if (typeof saved?.[k] === "string") out[k] = saved[k];
    return out;
  } catch {
    return { ...DEFAULTS };
  }
}

/** A number typed with a comma or a dot; 0 when empty or not a number. */
const num = (s: string) => {
  const n = Number(s.replace(",", ".").trim());
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function CalculatorPage() {
  const { lang } = useI18n();
  const f = useFeaturesT();
  const c = f.calc;
  const r = useRenovationT();
  const [v, setV] = useState<Inputs>(readInputs);
  const pt = usePricesT();
  const prices = usePrices();
  const region = useRegion();
  const [chosen, setChosen] = useState<CardId[]>(readEstimate);

  useEffect(() => {
    try {
      localStorage.setItem(ESTIMATE_KEY, JSON.stringify(chosen));
    } catch {
      // storage blocked: the ticks stay for this visit
    }
  }, [chosen]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch {
      // storage blocked: the numbers stay for this visit
    }
  }, [v]);

  const set = (k: keyof Inputs) => (value: string) => setV((cur) => ({ ...cur, [k]: value }));
  const fmt = (n: number, digits = 1) =>
    new Intl.NumberFormat(INTL_LOCALES[lang], { maximumFractionDigits: digits }).format(n);

  const L = num(v.length);
  const W = num(v.width);
  const H = num(v.height);
  const doors = Math.floor(num(v.doors));
  const windows = Math.floor(num(v.windows));
  const floor = L * W;
  const perimeter = 2 * (L + W);
  const openings = doors * DOOR.w * DOOR.h + windows * WINDOW.w * WINDOW.h;
  const walls = Math.max(0, perimeter * H - openings);
  const ready = floor > 0 && H > 0;

  const coverage = num(v.paintCoverage);
  const coats = Math.max(1, Math.round(num(v.paintCoats)));
  const litres = (area: number) => (coverage ? Math.ceil((area * coats * 1.1) / coverage) : 0);

  const primer = num(v.primerCoverage) ? Math.ceil(((walls + floor) * 1.1) / num(v.primerCoverage)) : 0;

  // Wallpaper: whole strips, each 10 cm longer than the wall for trimming
  const perRoll = H > 0 ? Math.floor(num(v.rollLength) / (H + 0.1)) : 0;
  const coverWidth = Math.max(0, perimeter - doors * DOOR.w - windows * WINDOW.w);
  const strips = num(v.rollWidth) ? Math.ceil(coverWidth / num(v.rollWidth)) : 0;
  const rolls = perRoll ? Math.ceil(strips / perRoll) : 0;

  // About 0.9 kg of gypsum plaster per m² per mm, 1.2 kg of filler per m² per mm, 20 kg of screed mix per m² per cm
  const plasterKg = Math.ceil(walls * num(v.plasterMm) * 0.9 * 1.05);
  const puttyKg = Math.ceil(walls * num(v.puttyLayers) * 1.2 * 1.05);
  const screedKg = Math.ceil(floor * num(v.screedCm) * 20);

  const tileBase = v.tileArea.trim() ? num(v.tileArea) : floor;
  const tileM2 = Math.ceil(tileBase * (1 + num(v.tileReserve) / 100) * 10) / 10;
  const adhesiveKg = Math.ceil(tileBase * 5);

  const laminateM2 = floor * (1 + num(v.laminateReserve) / 100);
  const packs = num(v.packArea) ? Math.ceil(laminateM2 / num(v.packArea)) : 0;

  const skirtingM = Math.max(0, perimeter - doors * DOOR.w);
  const planks = num(v.plank) ? Math.ceil((skirtingM * 1.05) / num(v.plank)) : 0;

  const bags = (kg: number, size: number) => c.bags(Math.ceil(kg / size), size);
  /** Whole bags to buy, in kg */
  const bought = (kg: number, size: number) => Math.ceil(kg / size) * size;

  const costs: Record<CardId, Cost | null> = {
    paintWalls: costOf(prices, region, [["paint-acrylic", litres(walls)]]),
    paintCeiling: costOf(prices, region, [["paint-ceiling", litres(floor)]]),
    primer: costOf(prices, region, [["primer-deep", primer]]),
    wallpaper: costOf(prices, region, [["wallpaper-vinyl", rolls * num(v.rollWidth) * num(v.rollLength)]]),
    plaster: costOf(prices, region, [["plaster-gypsum", bought(plasterKg, 30)]]),
    putty: costOf(prices, region, [["putty-finish", bought(puttyKg, 20)]]),
    screed: costOf(prices, region, [["screed-cement", bought(screedKg, 40)]]),
    tile: costOf(prices, region, [
      ["tile-porcelain", tileM2],
      ["adhesive-c2", bought(adhesiveKg, 25)],
    ]),
    laminate: costOf(prices, region, [["laminate", packs * num(v.packArea)]]),
    skirting: costOf(prices, region, [["skirting", planks * num(v.plank)]]),
  };
  const titles: Record<CardId, string> = {
    paintWalls: c.paintWalls,
    paintCeiling: c.paintCeiling,
    primer: c.primer,
    wallpaper: c.wallpaper,
    plaster: c.plaster,
    putty: c.putty,
    screed: c.screed,
    tile: c.tile,
    laminate: c.laminate,
    skirting: c.skirting,
  };
  const ids = Object.keys(titles) as CardId[];
  const inEstimate = ids.filter((id) => chosen.includes(id));
  const total = inEstimate.reduce(
    (sum, id) => ({ min: sum.min + (costs[id]?.min ?? 0), max: sum.max + (costs[id]?.max ?? 0) }),
    { min: 0, max: 0 },
  );
  const money = (cost: Cost) => `≈ ${formatRange(cost.min, cost.max, region, lang)}`;
  const toggle = (id: CardId) => () =>
    setChosen((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  /** Price and the "in the estimate" tick for one card */
  const est = (id: CardId) => ({
    cost: prices ? (costs[id] ? money(costs[id]) : pt.noPrice) : undefined,
    converted: costs[id]?.from ? pt.converted(pt.regions[costs[id].from]) : undefined,
    included: chosen.includes(id),
    onToggle: toggle(id),
    toggleLabel: pt.inEstimate,
  });

  return (
    <div>
      <Link to="/topics/renovation" className="text-sm text-muted hover:text-fg">
        {r.title}
      </Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">{c.title}</h1>
      <p className="mt-3 leading-relaxed text-muted">{c.intro}</p>

      <section className="mt-10">
        <h2 className="mb-4 text-sm text-muted">{c.room}</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <NumField label={c.length} value={v.length} onChange={set("length")} />
          <NumField label={c.width} value={v.width} onChange={set("width")} />
          <NumField label={c.height} value={v.height} onChange={set("height")} />
          <NumField label={c.doors} value={v.doors} onChange={set("doors")} integer />
          <NumField label={c.windows} value={v.windows} onChange={set("windows")} integer />
        </div>
        <p className="mt-3 text-sm text-muted">{c.openingsNote}</p>

        <dl className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-subtle p-4 text-center">
          <Figure label={c.floor} value={`${fmt(floor)} ${c.m2}`} />
          <Figure label={c.walls} value={`${fmt(walls)} ${c.m2}`} />
          <Figure label={c.perimeter} value={`${fmt(perimeter)} ${c.m}`} />
        </dl>
      </section>

      {ready && (
        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          <Card material="paint" title={c.paintWalls} {...est("paintWalls")} result={`${litres(walls)} ${c.l}`}>
            <NumField small label={c.coverage} value={v.paintCoverage} onChange={set("paintCoverage")} />
            <NumField small label={c.coats} value={v.paintCoats} onChange={set("paintCoats")} integer />
          </Card>
          <Card material="paint" title={c.paintCeiling} {...est("paintCeiling")} result={`${litres(floor)} ${c.l}`}>
            <NumField small label={c.coverage} value={v.paintCoverage} onChange={set("paintCoverage")} />
            <NumField small label={c.coats} value={v.paintCoats} onChange={set("paintCoats")} integer />
          </Card>
          <Card material="primer" title={c.primer} {...est("primer")} result={`${primer} ${c.l}`}>
            <NumField small label={c.primerCoverage} value={v.primerCoverage} onChange={set("primerCoverage")} />
          </Card>
          <Card material="wallpaper" title={c.wallpaper} {...est("wallpaper")} result={c.rolls(rolls)} note={c.wallpaperNote}>
            <NumField small label={c.rollWidth} value={v.rollWidth} onChange={set("rollWidth")} />
            <NumField small label={c.rollLength} value={v.rollLength} onChange={set("rollLength")} />
          </Card>
          <Card material="plaster" title={c.plaster} {...est("plaster")} result={`${fmt(plasterKg, 0)} ${c.kg}`} sub={bags(plasterKg, 30)}>
            <NumField small label={c.layerMm} value={v.plasterMm} onChange={set("plasterMm")} />
          </Card>
          <Card material="putty" title={c.putty} {...est("putty")} result={`${fmt(puttyKg, 0)} ${c.kg}`} sub={bags(puttyKg, 20)}>
            <NumField small label={c.puttyLayers} value={v.puttyLayers} onChange={set("puttyLayers")} integer />
          </Card>
          <Card material="screed" title={c.screed} {...est("screed")} result={`${fmt(screedKg, 0)} ${c.kg}`} sub={bags(screedKg, 40)}>
            <NumField small label={c.thicknessCm} value={v.screedCm} onChange={set("screedCm")} />
          </Card>
          <Card
            material="tile"
            title={c.tile} {...est("tile")}
            result={`${fmt(tileM2)} ${c.m2}`}
            sub={c.tileAdhesive(adhesiveKg, Math.ceil(adhesiveKg / 25))}
          >
            <NumField small label={c.tileArea} value={v.tileArea} placeholder={fmt(floor)} onChange={set("tileArea")} />
            <NumField small label={c.reserve} value={v.tileReserve} onChange={set("tileReserve")} />
          </Card>
          <Card material="flooring" title={c.laminate} {...est("laminate")} result={c.packs(packs)} sub={`${fmt(laminateM2)} ${c.m2}`}>
            <NumField small label={c.packArea} value={v.packArea} onChange={set("packArea")} />
            <NumField small label={c.reserve} value={v.laminateReserve} onChange={set("laminateReserve")} />
          </Card>
          <Card material="flooring" title={c.skirting} {...est("skirting")} result={c.pcs(planks)} sub={`${fmt(skirtingM)} ${c.m}`}>
            <NumField small label={c.plankLength} value={v.plank} onChange={set("plank")} />
          </Card>
        </div>
      )}

      {ready && (
        <section className="mt-10 rounded-2xl bg-subtle p-5">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <h2 className="text-xl font-semibold tracking-tight">{pt.estimate}</h2>
            <RegionSwitcher />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted">{pt.estimateIntro}</p>
          {inEstimate.length ? (
            <ul className="mt-4 divide-y divide-line">
              {inEstimate.map((id) => (
                <li key={id} className="flex items-baseline justify-between gap-4 py-2 text-sm">
                  <span>{titles[id]}</span>
                  <span className="shrink-0 text-right tabular-nums">
                    {costs[id] ? money(costs[id]) : <span className="text-muted">{pt.noPrice}</span>}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted">{pt.nothingChosen}</p>
          )}
          {inEstimate.length > 0 && prices && (
            <p className="mt-3 flex items-baseline justify-between gap-4 border-t border-fg/20 pt-3">
              <span className="font-medium">{pt.total}</span>
              <span className="text-right text-xl font-semibold tracking-tight tabular-nums">
                {formatRange(total.min, total.max, region, lang)}
              </span>
            </p>
          )}
          <p className="mt-4 text-xs leading-relaxed text-muted">{pt.estimateNote}</p>
        </section>
      )}

      <p className="mt-8 text-sm leading-relaxed text-muted">{c.note}</p>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function NumField({
  label,
  value,
  onChange,
  integer = false,
  small = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  integer?: boolean;
  small?: boolean;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={`mb-1 block ${small ? "text-xs text-muted" : "text-sm"}`}>
        {label}
      </label>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.replace(integer ? /[^\d]/g : /[^\d.,]/g, "").slice(0, 7))}
        inputMode={integer ? "numeric" : "decimal"}
        className={`w-full rounded-lg border border-line bg-bg px-3 tabular-nums placeholder:text-muted focus:border-fg focus:outline-none ${
          small ? "h-9 text-sm" : "h-11 text-base"
        }`}
      />
    </div>
  );
}

/** One material: what to tune, the amount, and a button that puts it on the shopping list. */
function Card({
  material,
  title,
  result,
  sub,
  note,
  cost,
  converted,
  included,
  onToggle,
  toggleLabel,
  children,
}: {
  /** "≈ 1 200–3 400 ₴", or a "no price" note; nothing while prices load */
  cost?: string;
  /** Set when the price was converted from another region */
  converted?: string;
  included: boolean;
  onToggle: () => void;
  toggleLabel: string;
  /** The reference page that helps pick this material */
  material: MaterialSlug;
  title: string;
  result: string;
  sub?: string;
  note?: string;
  children: ReactNode;
}) {
  const f = useFeaturesT();
  const m = useMaterialsT();
  const { add, has } = useShopping();
  const line = `${title}: ${result}${sub ? ` (${sub})` : ""}`;
  const added = has(line, { kind: "calc" });
  return (
    <section className="flex animate-rise flex-col rounded-2xl border border-line p-4">
      <h3 className="font-medium">{title}</h3>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{result}</p>
      {sub && <p className="text-sm text-muted">{sub}</p>}
      {cost && (
        <div className="mt-2 flex items-start justify-between gap-3">
          <div className="min-w-0 text-sm">
            <p className="tabular-nums">{cost}</p>
            {converted && <p className="text-xs text-muted">{converted}</p>}
          </div>
          <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs text-muted">
            <input type="checkbox" checked={included} onChange={onToggle} className="size-4 accent-current" />
            {toggleLabel}
          </label>
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3">{children}</div>
      {note && <p className="mt-3 text-xs leading-relaxed text-muted">{note}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4">
        <button
          type="button"
          onClick={() => add([line], { kind: "calc" })}
          disabled={added}
          className="inline-flex items-center gap-1.5 text-sm underline underline-offset-4 hover:text-fg disabled:text-accent disabled:no-underline"
        >
          {added && <CheckIcon className="size-4" />}
          {added ? f.shop.addedItem : f.calc.toShop}
        </button>
        <Link to={`/materials/${material}`} className="text-sm text-muted underline-offset-4 hover:text-fg hover:underline">
          {m.whichOne}
        </Link>
      </div>
    </section>
  );
}
