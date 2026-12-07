import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api, type Advice } from "../api";
import { useLoad } from "../hooks";
import { AdviceCard } from "../components/AdviceCard";
import { AdviceList } from "../components/AdviceList";
import { ArrowIcon } from "../components/icons";
import { Chip, ErrorNote, SectionTitle, Skeleton } from "../components/ui";

const today = new Date().toLocaleDateString("ru-RU", { day: "numeric", month: "long" });

export function HomePage() {
  const daily = useLoad(api.today, []);
  const categories = useLoad(api.categories, []);
  const latest = useLoad(() => api.list({ limit: 6 }), []);

  const [current, setCurrent] = useState<Advice | null>(null);
  const [isRandom, setIsRandom] = useState(false);
  const [loadingNext, setLoadingNext] = useState(false);
  const [nextError, setNextError] = useState(false);

  useEffect(() => {
    if (daily.data) setCurrent(daily.data);
  }, [daily.data]);

  async function next() {
    setLoadingNext(true);
    setNextError(false);
    try {
      setCurrent(await api.random({ exclude: current?.id }));
      setIsRandom(true);
    } catch {
      setNextError(true);
    } finally {
      setLoadingNext(false);
    }
  }

  return (
    <div className="space-y-14">
      <section>
        {daily.error ? (
          <ErrorNote />
        ) : !current ? (
          <Skeleton className="h-80 rounded-3xl" />
        ) : (
          <AdviceCard
            advice={current}
            label={isRandom ? "Случайный совет" : `Совет дня · ${today}`}
            onNext={next}
            loadingNext={loadingNext}
          />
        )}
        {nextError && <p className="mt-3 text-sm text-sage-400">Не получилось загрузить другой совет. Попробуйте ещё раз.</p>}
        {isRandom && daily.data && (
          <button
            type="button"
            onClick={() => {
              setCurrent(daily.data);
              setIsRandom(false);
            }}
            className="mt-3 text-sm text-sage-400 hover:text-sage-50"
          >
            Вернуться к совету дня
          </button>
        )}
      </section>

      <section>
        <SectionTitle>Рубрики</SectionTitle>
        {categories.error ? (
          <ErrorNote />
        ) : !categories.data ? (
          <Skeleton className="h-9 w-2/3" />
        ) : (
          <div className="flex flex-wrap gap-2">
            {categories.data.map((c) => (
              <Chip key={c.slug} to={`/topics/${c.slug}`}>
                {c.name}
                <span className="text-sage-400">{c.count}</span>
              </Chip>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionTitle
          action={
            <Link to="/topics" className="inline-flex items-center gap-1 text-sm text-mint-400 hover:text-mint-300">
              Все советы <ArrowIcon className="size-4" />
            </Link>
          }
        >
          Свежие советы
        </SectionTitle>
        {latest.error ? (
          <ErrorNote />
        ) : !latest.data ? (
          <Skeleton className="h-72 rounded-2xl" />
        ) : (
          <AdviceList items={latest.data.items} />
        )}
      </section>
    </div>
  );
}
