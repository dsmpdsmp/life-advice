import { useEffect, useState } from "react";
import { formatPhone, useAuth } from "../../auth";
import { useI18n } from "../../i18n";
import { useAdminT } from "../../i18n-admin";
import { FormError, TextButton } from "../../components/form";
import { ErrorNote, SkeletonRows } from "../../components/ui";
import { admin, type AdminUser } from "./data";

const who = (u: AdminUser) => u.email ?? (u.phone ? formatPhone(u.phone) : `#${u.id}`);

export function UsersAdminPage() {
  const { lang } = useI18n();
  const { d, errorText } = useAdminT();
  const { user: me } = useAuth();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<AdminUser[] | null>(null);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");

  // Search as you type, a moment after the last key
  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      admin
        .users(q, 0)
        .then((r) => {
          if (!active) return;
          setItems(r.items);
          setTotal(r.total);
        })
        .catch(() => active && setFailed(true));
    }, 250);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [q]);

  async function more() {
    const r = await admin.users(q, items?.length ?? 0);
    setItems((prev) => [...(prev ?? []), ...r.items]);
  }

  async function change(u: AdminUser, data: { role?: "admin" | "user"; blocked?: boolean }) {
    if (data.blocked && !window.confirm(d.confirmBlock(who(u)))) return;
    setError("");
    try {
      const r = await admin.updateUser(u.id, data);
      setItems((list) => list?.map((x) => (x.id === u.id ? { ...x, ...r.user } : x)) ?? null);
    } catch (err) {
      setError(errorText(err, String(err)));
    }
  }

  async function remove(u: AdminUser) {
    if (!window.confirm(d.confirmDeleteUser(who(u)))) return;
    setError("");
    try {
      await admin.deleteUser(u.id);
      setItems((list) => list?.filter((x) => x.id !== u.id) ?? null);
      setTotal((n) => n - 1);
    } catch (err) {
      setError(errorText(err, String(err)));
    }
  }

  if (failed) return <ErrorNote />;
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString(lang === "kk" ? "kk-KZ" : lang === "en" ? "en-GB" : "ru-RU", { dateStyle: "medium" });

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={d.searchUsers}
          aria-label={d.searchUsers}
          className="h-10 min-w-0 flex-1 basis-60 rounded-lg border border-line bg-bg px-3 text-sm focus:border-fg focus:outline-none"
        />
        <span className="text-sm text-muted tabular-nums">{d.totalUsers(total)}</span>
      </div>
      <div className="mt-4">
        <FormError>{error}</FormError>
      </div>

      {!items ? (
        <div className="mt-6">
          <SkeletonRows />
        </div>
      ) : (
        <ul className="mt-4 border-t border-line">
          {items.map((u) => {
            const self = u.id === me?.id;
            return (
              <li key={u.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-line py-4">
                <div className="min-w-0">
                  <p className="break-all">
                    {u.name && <span>{u.name} · </span>}
                    {[u.email, u.phone && formatPhone(u.phone)].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-0.5 text-sm text-muted">
                    #{u.id} · {d.colJoined.toLowerCase()} {date(u.createdAt)} · {d.activity(u.saved, u.inProgress)}
                    {u.role === "admin" && <span className="text-accent"> · {d.admin}</span>}
                    {u.blocked && <span className="text-warn"> · {d.blocked}</span>}
                    {self && <span> · {d.you}</span>}
                  </p>
                </div>
                {!self && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
                    <TextButton onClick={() => change(u, { role: u.role === "admin" ? "user" : "admin" })}>
                      {u.role === "admin" ? d.removeAdmin : d.makeAdmin}
                    </TextButton>
                    <TextButton onClick={() => change(u, { blocked: !u.blocked })}>
                      {u.blocked ? d.unblock : d.block}
                    </TextButton>
                    <TextButton onClick={() => remove(u)}>{d.delete}</TextButton>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {items && items.length < total && (
        <div className="mt-6">
          <TextButton onClick={more}>{d.more}</TextButton>
        </div>
      )}
    </div>
  );
}
