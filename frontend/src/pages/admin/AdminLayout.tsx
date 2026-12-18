import { Navigate, NavLink, Outlet, useLocation } from "react-router";
import { useAuth } from "../../auth";
import { useAdminT } from "../../i18n-admin";
import { usePricesT } from "../../i18n-prices";
import { NotFoundPage } from "../NotFoundPage";

const tab = ({ isActive }: { isActive: boolean }) =>
  `-mb-px border-b-2 pb-3 text-sm whitespace-nowrap transition-colors ${
    isActive ? "border-fg text-fg" : "border-transparent text-muted hover:text-fg"
  }`;

/** Admin pages: signed-out visitors go to the login form; non-admins see "not found". */
export function AdminLayout() {
  const { user } = useAuth();
  const { d } = useAdminT();
  const p = usePricesT();
  const { pathname } = useLocation();

  if (user === undefined) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />;
  // The API refuses anyway; this only keeps the panel's existence out of sight
  if (user.role !== "admin") return <NotFoundPage />;

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">{d.title}</h1>
      <nav className="mt-6 flex gap-6 overflow-x-auto overflow-y-hidden border-b border-line">
        <NavLink to="/admin" end className={tab}>
          {d.tabStats}
        </NavLink>
        <NavLink to="/admin/guides" className={tab}>
          {d.tabGuides}
        </NavLink>
        <NavLink to="/admin/categories" className={tab}>
          {d.tabCategories}
        </NavLink>
        <NavLink to="/admin/users" className={tab}>
          {d.tabUsers}
        </NavLink>
        <NavLink to="/admin/prices" className={tab}>
          {p.tab}
        </NavLink>
      </nav>
      <div className="mt-8">
        <Outlet />
      </div>
    </div>
  );
}
