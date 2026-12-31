import { Link } from 'react-router-dom';

const footerLinks = [
  { name: 'Home', href: '/' },
  { name: 'Teachings', href: '/teachings' },
  { name: 'Daily Teachings', href: '/daily-teachings' },
  { name: 'Quizzes', href: '/quizzes' },
  { name: 'Bible Verse Search', href: '/verse-search' },
];

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-slate-200 bg-slate-100">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 sm:flex-row sm:px-6 lg:px-8">
        <p className="text-sm font-medium text-gray-700">
          &copy; {currentYear} Kongsan
        </p>

        <nav aria-label="Footer navigation">
          <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            {footerLinks.map((item) => (
              <li key={item.href}>
                <Link
                  to={item.href}
                  className="inline-flex min-h-[44px] items-center rounded px-1 text-sm text-gray-600 hover:text-indigo-700 hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:min-h-[32px]"
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
