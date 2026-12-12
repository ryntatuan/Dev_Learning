import { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { GuestMergeConfirmModal } from './components/modals/GuestMergeConfirmModal.jsx';
import { HubHomePage } from './pages/HubHomePage.jsx';
import { CourseLearnPage } from './pages/CourseLearnPage.jsx';
import { CourseCapstonePage } from './pages/CourseCapstonePage.jsx';
import { LeaderboardPage } from './pages/LeaderboardPage.jsx';
import { MistakesPage } from './pages/MistakesPage.jsx';
import { ShopProfilePage } from './pages/ShopProfilePage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { useAuthStore } from './store/useAuthStore.js';
import { useLearningStore } from './store/useLearningStore.js';

export function App() {
  const theme = useLearningStore((s) => s.theme);
  const initAuth = useAuthStore((s) => s.initAuth);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme || 'dark');
  }, [theme]);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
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
        <GuestMergeConfirmModal />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
