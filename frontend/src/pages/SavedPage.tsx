import { Link } from "react-router";
import { useSaved } from "../saved";
import { AdviceList } from "../components/AdviceList";
import { Empty } from "../components/ui";

export function SavedPage() {
  const { saved } = useSaved();

  return (
    <div>
      <h1 className="text-3xl font-semibold">Сохранённые</h1>
      <p className="mt-2 text-sage-400">Хранятся в этом браузере, вход не нужен.</p>
      <div className="mt-8">
        {saved.length === 0 ? (
          <Empty
            title="Соберите свою подборку"
            text="Нажмите «Сохранить» у совета, который хочется перечитать, и он появится здесь."
            action={
              <Link to="/" className="rounded-xl bg-mint-400 px-5 py-2.5 font-semibold text-mint-950 hover:bg-mint-300">
                К совету дня
              </Link>
            }
          />
        ) : (
          <AdviceList items={saved} />
        )}
      </div>
    </div>
  );
}
