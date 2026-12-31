import { BookOpen, Home as HomeIcon, HelpCircle, Search, Sun } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { applyPageSeo, resetPageSeo } from '../lib/seo';

const quickLinks = [
  { name: 'Teachings', href: '/teachings', icon: BookOpen },
  { name: 'Daily Teachings', href: '/daily-teachings', icon: Sun },
  { name: 'Quizzes', href: '/quizzes', icon: HelpCircle },
  { name: 'Bible Verse Search', href: '/verse-search', icon: Search },
];

export default function NotFound() {
  useEffect(() => {
    applyPageSeo({
      title: 'Page Not Found',
      description: 'The page you requested could not be found on Kongsan.',
      noindex: true,
    });

    return () => {
      resetPageSeo();
    };
  }, []);

  return (
    <section
      aria-labelledby="not-found-heading"
      className="flex min-h-[calc(100vh-12rem)] items-center justify-center overflow-x-clip bg-gradient-to-b from-slate-50 via-white to-white px-4 py-16 sm:px-6 lg:px-8"
    >
      <div className="mx-auto w-full max-w-xl rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
          404
        </p>
        <h1
          id="not-found-heading"
          className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl"
        >
          Page Not Found
        </h1>
        <p className="mt-3 text-base leading-relaxed text-gray-600">
          Sorry, we could not find the page you were looking for. It may have been moved,
          removed, or the link might be incorrect.
        </p>

        <div className="mt-8">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <HomeIcon className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Link>
        </div>

        <nav aria-label="Helpful pages" className="mt-8 border-t border-gray-100 pt-6">
          <p className="mb-3 text-sm font-medium text-gray-700">
            Explore Kongsan
          </p>
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-gray-200 bg-slate-50 px-4 py-2 text-sm font-medium text-gray-800 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                    <span>{item.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </section>
  );
}
