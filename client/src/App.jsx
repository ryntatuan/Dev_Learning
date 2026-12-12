import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { GuestMergeConfirmModal } from './components/modals/GuestMergeConfirmModal.jsx';
import { HubHomePage } from './pages/HubHomePage.jsx';
import { CourseLearnPage } from './pages/CourseLearnPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { useAuthStore } from './store/useAuthStore.js';
import { useLearningStore } from './store/useLearningStore.js';
import { useT } from './config/i18n.js';

const CourseCapstonePage = lazy(() =>
  import('./pages/CourseCapstonePage.jsx').then((m) => ({ default: m.CourseCapstonePage }))
);
const LeaderboardPage = lazy(() =>
  import('./pages/LeaderboardPage.jsx').then((m) => ({ default: m.LeaderboardPage }))
);
const MistakesPage = lazy(() =>
  import('./pages/MistakesPage.jsx').then((m) => ({ default: m.MistakesPage }))
);
const ShopProfilePage = lazy(() =>
  import('./pages/ShopProfilePage.jsx').then((m) => ({ default: m.ShopProfilePage }))
);

function RoutedContent() {
  const location = useLocation();
  const { t } = useT();
  return (
    <ErrorBoundary resetKey={location.key}>
      <Suspense
        fallback={
          <div className="empty-state-card" style={{ margin: '48px auto', maxWidth: 420 }}>
            {t('loadingLabel')}
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<HubHomePage />} />
          <Route path="/courses/:courseId" element={<CourseLearnPage />} />
          <Route path="/courses/:courseId/lessons/:lessonId" element={<CourseLearnPage />} />
          <Route path="/courses/:courseId/capstone" element={<CourseCapstonePage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/review" element={<MistakesPage />} />
          <Route path="/profile" element={<ShopProfilePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

export function App() {
  const theme = useLearningStore((s) => s.theme);
  const initAuth = useAuthStore((s) => s.initAuth);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme || 'dark');
  }, [theme]);

  useEffect(() => {
    let cleanup = () => {};
    initAuth()
      .then((fn) => {
        if (typeof fn === 'function') cleanup = fn;
      })
      .catch((err) => {
        useAuthStore.setState({ loading: false, authError: err?.message || 'Auth initialization failed.' });
      });
    return () => cleanup();
  }, [initAuth]);

  return (
    <BrowserRouter>
      <RoutedContent />
      <GuestMergeConfirmModal />
    </BrowserRouter>
  );
}
