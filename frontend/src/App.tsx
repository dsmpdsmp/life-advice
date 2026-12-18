import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router";
import { Layout } from "./components/Layout";
import { I18nProvider } from "./i18n";
import { SavedProvider } from "./saved";
import { AuthProvider } from "./auth";
import { HomePage } from "./pages/HomePage";
import { TopicsPage } from "./pages/TopicsPage";
import { TopicPage } from "./pages/TopicPage";
import { RenovationPage } from "./pages/RenovationPage";
import { GuidePage } from "./pages/GuidePage";
import { SearchPage } from "./pages/SearchPage";
import { SavedPage } from "./pages/SavedPage";
import { ShoppingPage } from "./pages/ShoppingPage";
import { CalculatorPage } from "./pages/CalculatorPage";
import { MaterialsPage } from "./pages/MaterialsPage";
import { MaterialPage } from "./pages/MaterialPage";
import { PlannerPage } from "./pages/PlannerPage";
import { DisclaimerPage } from "./pages/DisclaimerPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";
import { VerifyPage } from "./pages/auth/VerifyPage";
import { ForgotPage } from "./pages/auth/ForgotPage";
import { AccountPage } from "./pages/auth/AccountPage";
import { AdminLayout } from "./pages/admin/AdminLayout";
import { StatsPage } from "./pages/admin/StatsPage";
import { GuidesAdminPage } from "./pages/admin/GuidesAdminPage";
import { GuideEditPage } from "./pages/admin/GuideEditPage";
import { CategoriesAdminPage } from "./pages/admin/CategoriesAdminPage";
import { UsersAdminPage } from "./pages/admin/UsersAdminPage";
import { PricesAdminPage } from "./pages/admin/PricesAdminPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
      <SavedProvider>
        <ScrollToTop />
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="topics" element={<TopicsPage />} />
            {/* The renovation section has its own page with a planner */}
            <Route path="topics/renovation" element={<RenovationPage />} />
            <Route path="topics/:slug" element={<TopicPage />} />
            <Route path="guides/:id" element={<GuidePage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="saved" element={<SavedPage />} />
            <Route path="shopping" element={<ShoppingPage />} />
            <Route path="calculator" element={<CalculatorPage />} />
            <Route path="materials" element={<MaterialsPage />} />
            <Route path="materials/:slug" element={<MaterialPage />} />
            <Route path="planner" element={<PlannerPage />} />
            <Route path="disclaimer" element={<DisclaimerPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="verify" element={<VerifyPage />} />
            <Route path="forgot" element={<ForgotPage />} />
            <Route path="account" element={<AccountPage />} />
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<StatsPage />} />
              <Route path="guides" element={<GuidesAdminPage />} />
              <Route path="guides/:id" element={<GuideEditPage />} />
              <Route path="categories" element={<CategoriesAdminPage />} />
              <Route path="users" element={<UsersAdminPage />} />
              <Route path="prices" element={<PricesAdminPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </SavedProvider>
      </AuthProvider>
    </I18nProvider>
  );
}
