import { Link } from "react-router";
import { Empty } from "../components/ui";

export function NotFoundPage() {
  return (
    <Empty title="Такой страницы нет">
      Возможно, ссылка устарела.{" "}
      <Link to="/" className="text-fg underline underline-offset-4">
        На главную
      </Link>
    </Empty>
  );
}
