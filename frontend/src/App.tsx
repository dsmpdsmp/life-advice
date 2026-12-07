import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router";
import { Layout } from "./components/Layout";
import { I18nProvider } from "./i18n";
import { SavedProvider } from "./saved";
import { HomePage } from "./pages/HomePage";
import { TopicsPage } from "./pages/TopicsPage";
import { TopicPage } from "./pages/TopicPage";
import { GuidePage } from "./pages/GuidePage";
import { SearchPage } from "./pages/SearchPage";
import { SavedPage } from "./pages/SavedPage";
import { NotFoundPage } from "./pages/NotFoundPage";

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
      <SavedProvider>
        <ScrollToTop />
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="topics" element={<TopicsPage />} />
            <Route path="topics/:slug" element={<TopicPage />} />
            <Route path="guides/:id" element={<GuidePage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="saved" element={<SavedPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </SavedProvider>
    </I18nProvider>
  );
}
