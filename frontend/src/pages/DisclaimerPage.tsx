import { useEffect } from "react";
import { useDisclaimer } from "../i18n-disclaimer";
import { useI18n } from "../i18n";

export function DisclaimerPage() {
  const { t } = useI18n();
  const dc = useDisclaimer();

  useEffect(() => {
    document.title = `${dc.title} — life advice`;
    return () => {
      document.title = t.metaTitle;
    };
  }, [dc.title, t.metaTitle]);

  return (
    <article className="max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight">{dc.title}</h1>
      <p className="mt-2 text-muted">{dc.intro}</p>
      <div className="mt-10 space-y-8">
        {dc.sections.map((s) => (
          <section key={s.title}>
            <h2 className="font-semibold">{s.title}</h2>
            <p className="mt-2 leading-relaxed text-muted">{s.text}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
