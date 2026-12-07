import { Link } from "react-router";
import { Empty } from "../components/ui";

export function NotFoundPage() {
  return (
    <Empty
      title="Такой страницы нет"
      text="Возможно, ссылка устарела. Зато совет дня на месте."
      action={
        <Link to="/" className="rounded-xl bg-mint-400 px-5 py-2.5 font-semibold text-mint-950 hover:bg-mint-300">
          На главную
        </Link>
      }
    />
  );
}
