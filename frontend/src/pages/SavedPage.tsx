import { Link } from "react-router";
import { useSaved } from "../saved";
import { GuideList } from "../components/GuideList";
import { Empty } from "../components/ui";

export function SavedPage() {
  const { saved } = useSaved();

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Сохранённые</h1>
      <p className="mt-2 text-muted">Хранятся в этом браузере.</p>
      <div className="mt-10">
        {saved.length === 0 ? (
          <Empty title="Пока пусто">
            Нажмите «Сохранить» на странице инструкции, чтобы она появилась здесь.{" "}
            <Link to="/" className="text-fg underline underline-offset-4">
              На главную
            </Link>
          </Empty>
        ) : (
          <GuideList items={saved} />
        )}
      </div>
    </div>
  );
}
