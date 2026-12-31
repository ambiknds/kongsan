import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Footer from './components/layout/Footer';
import Header from './components/layout/Header';
import Home from './pages/Home';

const Teachings = lazy(() => import('./pages/Teachings'));
const TeachingDetail = lazy(() => import('./pages/TeachingDetail'));
const DailyTeachings = lazy(() => import('./pages/DailyTeachings'));
const Quizzes = lazy(() => import('./pages/Quizzes'));
const Quiz = lazy(() => import('./pages/Quiz'));
const VerseSearch = lazy(() => import('./pages/VerseSearch'));
const NotFound = lazy(() => import('./pages/NotFound'));

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-gray-600 sm:px-6 lg:px-8"
    >
      Loading page...
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-indigo-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          Skip to main content
        </a>
        <Header />
        <main id="main-content" tabIndex={-1} className="flex-grow focus:outline-none">
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/teachings" element={<Teachings />} />
              <Route path="/teaching/:slug" element={<TeachingDetail />} />
              <Route path="/daily-teachings" element={<DailyTeachings />} />
              <Route path="/quizzes" element={<Quizzes />} />
              <Route path="/quiz/:slug" element={<Quiz />} />
              <Route path="/quiz" element={<Navigate to="/quizzes" replace />} />
              <Route path="/verse-search" element={<VerseSearch />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
