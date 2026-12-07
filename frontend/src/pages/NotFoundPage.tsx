import { Link } from "react-router";
import { useI18n } from "../i18n";
import { Empty } from "../components/ui";

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <Empty title={t.notFoundTitle}>
      {t.notFoundText}{" "}
      <Link to="/" className="text-fg underline underline-offset-4">
        {t.toHome}
      </Link>
    </Empty>
  );
}
