import { useFeaturesT } from "../i18n-features";
import { useOffline } from "../offline";

/** A thin note under the header while the site is working from saved copies. */
export function OfflineBanner() {
  const f = useFeaturesT();
  const offline = useOffline();
  if (!offline) return null;
  return (
    <div role="status" className="animate-page border-b border-line bg-subtle px-5 py-2 text-center text-sm text-muted">
      {f.offline.banner}
    </div>
  );
}
