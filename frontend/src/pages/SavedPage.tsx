import { Link } from "react-router";
import { api } from "../api";
import { useLoad } from "../hooks";
import { useI18n } from "../i18n";
import { useSaved } from "../saved";
import { useAccountT } from "../i18n-account";
import { GuideList } from "../components/GuideList";
import { Empty, ErrorNote, SkeletonRows } from "../components/ui";
import { SavedTabs } from "../components/SavedTabs";
import { useFeaturesT } from "../i18n-features";

export function SavedPage() {
  const { lang, t } = useI18n();
  const { ids, synced } = useSaved();
  const { a } = useAccountT();
  const f = useFeaturesT();
  // Texts come from the server in the current language; ids keep the saved order
  const key = ids.join(",");
  const list = useLoad(() => api.guidesByIds(lang, ids), [key, lang]);
  const items = list.data
    ? ids.flatMap((id) => list.data!.items.filter((g) => g.id === id))
    : [];

  return (
    <div>
      <SavedTabs />
      <h1 className="text-3xl font-semibold tracking-tight">{t.savedTitle}</h1>
      <p className="mt-2 text-muted">
        {synced ? (
          a.savedSynced
        ) : (
          <>
            {t.savedNote}{" "}
            <Link to="/login" state={{ from: "/saved" }} className="text-fg underline underline-offset-4">
              {a.savedSignIn}
            </Link>
          </>
        )}
      </p>
      <div className="mt-10">
        {ids.length === 0 ? (
          <Empty title={t.savedEmptyTitle}>
            {t.savedEmptyText}{" "}
            <Link to="/" className="text-fg underline underline-offset-4">
              {t.toHome}
            </Link>
          </Empty>
        ) : list.error ? (
          <ErrorNote />
        ) : !list.data ? (
          <SkeletonRows rows={Math.min(ids.length, 4)} />
        ) : (
          <>
            <GuideList items={items} />
            <p className="mt-4 text-sm text-muted">{f.offline.savedNote}</p>
          </>
        )}
      </div>
    </div>
  );
}
