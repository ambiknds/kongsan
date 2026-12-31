import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

const navigation = [
  { name: 'Home', href: '/' },
  { name: 'Teachings', href: '/teachings' },
  { name: 'Quizzes', href: '/quizzes' },
  { name: 'Search Verse', href: '/verse-search' },
];

function isNavItemActive(pathname, href) {
  if (href === '/') return pathname === '/';
  if (href === '/teachings') {
    return (
      pathname === '/teachings' ||
      pathname.startsWith('/teaching/') ||
      pathname === '/daily-teachings'
    );
  }
  if (href === '/quizzes') {
    return pathname === '/quizzes' || pathname === '/quiz' || pathname.startsWith('/quiz/');
  }
  return pathname === href;
}

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const drawerRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    const handleBreakpointChange = (event) => {
      if (event.matches) {
        setMobileMenuOpen(false);
      }
    };

    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', handleBreakpointChange);
      return () => desktopQuery.removeEventListener('change', handleBreakpointChange);
    }

    desktopQuery.addListener(handleBreakpointChange);
    return () => desktopQuery.removeListener(handleBreakpointChange);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      wasOpenRef.current = true;
      closeButtonRef.current?.focus();

      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const handleKeyDown = (event) => {
        if (event.key === 'Escape') {
          setMobileMenuOpen(false);
          return;
        }

        if (event.key === 'Tab' && drawerRef.current) {
          const focusable = drawerRef.current.querySelectorAll(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          );
          if (focusable.length === 0) return;
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          const active = document.activeElement;

          if (event.shiftKey) {
            if (active === first || !drawerRef.current.contains(active)) {
              event.preventDefault();
              last.focus();
            }
          } else if (active === last || !drawerRef.current.contains(active)) {
            event.preventDefault();
            first.focus();
          }
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = previousOverflow;
        document.removeEventListener('keydown', handleKeyDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const isDesktop =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(min-width: 1024px)').matches;
      if (!isDesktop) {
        menuButtonRef.current?.focus();
      }
    }
    return undefined;
  }, [mobileMenuOpen]);

  return (
    <header className="bg-white shadow-sm w-full">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:py-4 lg:px-8"
      >
        <div className="flex lg:flex-1">
          <Link
            to="/"
            className="-m-1.5 rounded p-1.5 text-2xl font-bold text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            Kongsan
          </Link>
        </div>

        <div className="flex lg:hidden">
          <button
            ref={menuButtonRef}
            type="button"
            className="-m-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md p-2 text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
          >
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        <div className="hidden lg:flex lg:items-center lg:gap-x-10">
          {navigation.map((item) => {
            const active = isNavItemActive(location.pathname, item.href);
            return (
              <Link
                key={item.name}
                to={item.href}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap rounded text-sm font-semibold leading-6 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
                  active
                    ? 'text-indigo-600'
                    : 'text-gray-900 hover:text-indigo-600'
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="lg:hidden">
          <div className="fixed inset-0 z-50">
            <div
              className="fixed inset-0 bg-gray-900/30"
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div
              ref={drawerRef}
              id="mobile-navigation-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              className="fixed inset-y-0 right-0 z-50 w-full overflow-y-auto bg-white px-6 py-5 sm:max-w-sm sm:ring-1 sm:ring-gray-900/10"
            >
              <div className="flex items-center justify-between">
                <Link
                  to="/"
                  className="-m-1.5 rounded p-1.5 text-2xl font-bold text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Kongsan
                </Link>
                <button
                  ref={closeButtonRef}
                  type="button"
                  className="-m-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md p-2 text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                >
                  <X className="h-6 w-6" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-6 flow-root">
                <div className="-my-6 divide-y divide-gray-500/10">
                  <div className="space-y-1 py-6">
                    {navigation.map((item) => {
                      const active = isNavItemActive(location.pathname, item.href);
                      return (
                        <Link
                          key={item.name}
                          to={item.href}
                          aria-current={active ? 'page' : undefined}
                          className={`-mx-3 flex min-h-[44px] items-center rounded-lg px-3 py-2 text-base font-semibold leading-7 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-inset ${
                            active
                              ? 'bg-indigo-50 text-indigo-600'
                              : 'text-gray-900 hover:bg-gray-50'
                          }`}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          {item.name}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
