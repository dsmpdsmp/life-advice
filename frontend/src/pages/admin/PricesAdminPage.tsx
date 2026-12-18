import { useState } from "react";
import type { FormEvent } from "react";
import { ApiError, send } from "../../api";
import { useLoad } from "../../hooks";
import { useI18n } from "../../i18n";
import { usePricesT } from "../../i18n-prices";
import { MATERIALS, useMaterials } from "../../materials";
import {
  CURRENCY,
  PRICE_ITEMS,
  REGIONS,
  formatMonth,
  formatRange,
  priceFor,
  useRegion,
  type PriceData,
  type PriceItem,
  type PriceRow,
  type Region,
} from "../../prices";
import { Button, FormError, Notice, TextButton } from "../../components/form";
import { ErrorNote, SkeletonRows } from "../../components/ui";

const prices = {
  list: () => send<PriceData>("GET", "/admin/prices"),
  save: (key: string, region: Region, body: { min: string; max: string; source: string }) =>
    send<PriceRow>("PUT", `/admin/prices/${key}/${region}`, body),
  clear: (key: string, region: Region) => send("DELETE", `/admin/prices/${key}/${region}`),
  rate: (code: Region, perUsd: string) => send("PUT", `/admin/price-regions/${code}`, { perUsd }),
};

const input =
  "h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm tabular-nums placeholder:text-muted focus:border-fg focus:outline-none";

/** Admin: material prices by region, and the exchange rates used to convert missing ones. */
export function PricesAdminPage() {
  const p = usePricesT();
  const texts = useMaterials();
  const [region, setRegion] = useState<Region>(useRegion());
  const [reload, setReload] = useState(0);
  const data = useLoad(() => prices.list(), [reload]);
  const refresh = () => setReload((n) => n + 1);

  if (data.error) return <ErrorNote />;
  if (!data.data || !texts) return <SkeletonRows />;

  return (
    <div className="max-w-3xl">
      <p className="text-sm leading-relaxed text-muted">{p.adminIntro}</p>

      <Rates data={data.data} onSaved={refresh} />

      <div role="tablist" className="mt-10 flex flex-wrap gap-1 rounded-full bg-subtle p-1 text-sm sm:inline-flex">
        {REGIONS.map((r) => (
          <button
            key={r}
            type="button"
            role="tab"
            aria-selected={r === region}
            onClick={() => setRegion(r)}
            className={`rounded-full px-3 py-1 ${r === region ? "bg-bg text-fg shadow-sm" : "text-muted hover:text-fg"}`}
          >
            {p.regions[r]} {CURRENCY[r].sign}
          </button>
        ))}
      </div>

      {MATERIALS.map(({ slug }) => {
        const items = PRICE_ITEMS.filter((i) => i.material === slug);
        if (!items.length) return null;
        return (
          <section key={slug} className="mt-8">
            <h2 className="mb-1 font-medium">{texts[slug].title}</h2>
            <ul className="border-t border-line">
              {items.map((item) => (
                <PriceRowForm
                  key={`${item.key}:${region}:${data.data!.items.find((i) => i.key === item.key && i.region === region)?.checkedAt ?? ""}`}
                  item={item}
                  name={texts[slug].kinds[item.kind]?.name ?? item.key}
                  region={region}
                  data={data.data!}
                  onSaved={refresh}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function errorFor(err: unknown, p: ReturnType<typeof usePricesT>) {
  if (err instanceof ApiError) {
    if (err.key === "invalid_rate") return p.errors.rate;
    if (err.key === "invalid_price" && (err.field === "min" || err.field === "max" || err.field === "source")) {
      return p.errors[err.field];
    }
  }
  return p.errors.other;
}

function Rates({ data, onSaved }: { data: PriceData; onSaved: () => void }) {
  const p = usePricesT();
  const [values, setValues] = useState<Record<Region, string>>(
    () =>
      Object.fromEntries(
        REGIONS.map((r) => [r, String(data.regions.find((x) => x.code === r)?.perUsd ?? "")]),
      ) as Record<Region, string>,
  );
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setDone(false);
    try {
      for (const r of REGIONS) await prices.rate(r, values[r]);
      setDone(true);
      onSaved();
    } catch (err) {
      setError(errorFor(err, p));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mt-6 rounded-2xl border border-line p-4">
      <h2 className="text-sm text-muted">{p.rates}</h2>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {REGIONS.map((r) => (
          <label key={r} className="min-w-0 text-xs text-muted">
            <span className="mb-1 block">
              {CURRENCY[r].code} {p.perUsd}
            </span>
            <input
              className={input}
              value={values[r]}
              inputMode="decimal"
              onChange={(e) => setValues({ ...values, [r]: e.target.value.replace(/[^\d.,]/g, "").slice(0, 12) })}
              required
            />
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <Button busy={busy} variant="quiet">
          {p.save}
        </Button>
        <FormError>{error}</FormError>
        <Notice>{done ? p.saved : ""}</Notice>
      </div>
    </form>
  );
}

function PriceRowForm({
  item,
  name,
  region,
  data,
  onSaved,
}: {
  item: PriceItem;
  name: string;
  region: Region;
  data: PriceData;
  onSaved: () => void;
}) {
  const { lang } = useI18n();
  const p = usePricesT();
  const own = data.items.find((i) => i.key === item.key && i.region === region);
  const shown = own ? null : priceFor(data, item.key, region);
  const [min, setMin] = useState(own ? String(own.min) : "");
  const [max, setMax] = useState(own ? String(own.max) : "");
  const [source, setSource] = useState(own?.source ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await prices.save(item.key, region, { min, max: max || min, source });
      onSaved();
    } catch (err) {
      setError(errorFor(err, p));
    }
    setBusy(false);
  }

  async function clear() {
    if (!window.confirm(p.clearConfirm)) return;
    setError("");
    try {
      await prices.clear(item.key, region);
      onSaved();
    } catch (err) {
      setError(errorFor(err, p));
    }
  }

  const number = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) =>
    set(e.target.value.replace(/[^\d.,]/g, "").slice(0, 12));

  return (
    <li className="border-b border-line py-4">
      <form onSubmit={submit}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <p className="text-sm">
            {name} <span className="text-muted">· {p.units[item.unit]}</span>
          </p>
          <p className="text-xs text-muted">
            {own
              ? p.checked(formatMonth(own.checkedAt, lang))
              : `${p.noOwnPrice}${shown ? `: ≈ ${formatRange(shown.min, shown.max, region, lang)}` : ""}`}
          </p>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-[6rem_6rem_1fr_auto]">
          <input
            className={input}
            aria-label={`${p.min}, ${CURRENCY[region].sign}`}
            placeholder={p.min}
            value={min}
            inputMode="decimal"
            onChange={number(setMin)}
            required
          />
          <input
            className={input}
            aria-label={`${p.max}, ${CURRENCY[region].sign}`}
            placeholder={p.max}
            value={max}
            inputMode="decimal"
            onChange={number(setMax)}
          />
          <input
            className={`${input} col-span-2 sm:col-span-1`}
            aria-label={p.source}
            placeholder={p.source}
            value={source}
            maxLength={100}
            onChange={(e) => setSource(e.target.value)}
            required
          />
          <div className="col-span-2 flex items-center gap-4 sm:col-span-1">
            <Button busy={busy} variant="quiet" className="h-10">
              {p.save}
            </Button>
            {own && (
              <TextButton onClick={clear} className="text-muted">
                {p.clear}
              </TextButton>
            )}
          </div>
        </div>
        <div className="mt-2">
          <FormError>{error}</FormError>
        </div>
      </form>
    </li>
  );
}
