import { useI18n } from "../i18n";
import { usePricesT } from "../i18n-prices";
import { CURRENCY, REGIONS, formatMonth, formatRange, setRegion, useRegion, type Price, type Unit } from "../prices";

/** "Prices for: Ukraine ₴ · Kazakhstan ₸ · Russia ₽" — the reader's region, shared by every page. */
export function RegionSwitcher({ className = "" }: { className?: string }) {
  const p = usePricesT();
  const region = useRegion();
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 text-sm ${className}`}>
      <span className="text-muted">{p.region}</span>
      <div role="radiogroup" aria-label={p.region} className="flex flex-wrap gap-1 rounded-full bg-subtle p-1">
        {REGIONS.map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={r === region}
            onClick={() => setRegion(r)}
            className={`rounded-full px-3 py-1 whitespace-nowrap transition-colors duration-300 ${
              r === region ? "bg-bg text-fg shadow-sm" : "text-muted hover:text-fg"
            }`}
          >
            {p.regions[r]} {CURRENCY[r].sign}
          </button>
        ))}
      </div>
    </div>
  );
}

/** "≈ 89–249 ₴ per l" with where the price is from and when it was checked. */
export function PriceLine({ price, unit }: { price: Price; unit: Unit }) {
  const { lang } = useI18n();
  const p = usePricesT();
  const region = useRegion();
  return (
    <div className="mt-3 border-t border-line pt-3 text-sm">
      <p>
        <span className="font-medium tabular-nums">≈ {formatRange(price.min, price.max, region, lang)}</span>{" "}
        <span className="text-muted">{p.units[unit]}</span>
      </p>
      <p className="mt-0.5 text-xs text-muted">
        {price.from ? p.converted(p.regions[price.from]) : `${price.source} · ${formatMonth(price.checkedAt, lang)}`}
      </p>
    </div>
  );
}
