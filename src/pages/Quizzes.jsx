import { HelpCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import QuizCard from '../components/quiz/QuizCard';
import {
  QUIZ_STATUS,
  fetchQuizzesFromApi,
  formatQuizDifficulty,
} from '../lib/quiz-api';
import {
  QUIZ_CATEGORIES,
  QUIZ_DIFFICULTIES,
  normalizeQuizCategory,
  normalizeQuizDifficulty,
} from '../lib/sanity';
import {
  applyPageSeo,
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  resetPageSeo,
} from '../lib/seo';

const PAGE_SIZE = 9;

function appendUniqueQuizzes(existing, incoming) {
  const seen = new Set(existing.map((item) => item?.slug).filter(Boolean));
  const merged = [...existing];
  for (const item of incoming) {
    if (!item?.slug || seen.has(item.slug)) continue;
    seen.add(item.slug);
    merged.push(item);
  }
  return merged;
}

export default function Quizzes() {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawCategory = searchParams.get('category') || '';
  const rawDifficulty = searchParams.get('difficulty') || '';

  const validatedCategory = normalizeQuizCategory(rawCategory);
  const activeCategory = validatedCategory === undefined ? '' : validatedCategory || '';
  const hasInvalidCategoryParam = Boolean(rawCategory) && validatedCategory === undefined;

  const validatedDifficulty = normalizeQuizDifficulty(rawDifficulty);
  const activeDifficulty = validatedDifficulty === undefined ? '' : validatedDifficulty || '';
  const hasInvalidDifficultyParam = Boolean(rawDifficulty) && validatedDifficulty === undefined;

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [status, setStatus] = useState(QUIZ_STATUS.LOADING);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  const hasActiveFilters = Boolean(rawCategory || rawDifficulty);

  useEffect(() => {
    applyPageSeo({
      title: 'Bible Quizzes',
      description: 'Test your Bible knowledge with public quizzes from Kongsan.',
      canonicalUrl: buildCanonicalUrl('/quizzes'),
      ogType: 'website',
      jsonLd: buildBreadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Quizzes', path: '/quizzes' },
      ]),
    });

    return () => {
      resetPageSeo();
    };
  }, []);

  const updateFilterParams = useCallback(
    ({ category, difficulty }) => {
      const next = new URLSearchParams(searchParams);

      if (category !== undefined) {
        if (category) next.set('category', category);
        else next.delete('category');
      }

      if (difficulty !== undefined) {
        if (difficulty) next.set('difficulty', difficulty);
        else next.delete('difficulty');
      }

      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    if (hasInvalidCategoryParam || hasInvalidDifficultyParam) {
      setItems([]);
      setPagination({
        page: 1,
        pageSize: PAGE_SIZE,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      });
      setStatus(QUIZ_STATUS.EMPTY);
      setErrorMessage('');
      setLoadMoreError('');
      return undefined;
    }

    const controller = new AbortController();
    setStatus(QUIZ_STATUS.LOADING);
    setErrorMessage('');
    setLoadMoreError('');

    fetchQuizzesFromApi({
      page: 1,
      pageSize: PAGE_SIZE,
      category: activeCategory || undefined,
      difficulty: activeDifficulty || undefined,
      signal: controller.signal,
    }).then((result) => {
      if (controller.signal.aborted || result.error?.code === 'ABORTED') {
        return;
      }

      if (result.status === QUIZ_STATUS.UNCONFIGURED) {
        setItems([]);
        setPagination(null);
        setErrorMessage(
          result.error?.message || 'Quizzes are being set up and will be available soon.'
        );
        setStatus(QUIZ_STATUS.UNCONFIGURED);
        return;
      }

      if (result.status === QUIZ_STATUS.ERROR) {
        setItems([]);
        setPagination(null);
        setErrorMessage(
          result.error?.message || 'Unable to load quizzes right now. Please try again later.'
        );
        setStatus(QUIZ_STATUS.ERROR);
        return;
      }

      if (result.status === QUIZ_STATUS.EMPTY) {
        setItems([]);
        setPagination(result.data.pagination);
        setStatus(QUIZ_STATUS.EMPTY);
        return;
      }

      setItems(result.data.items);
      setPagination(result.data.pagination);
      setStatus(QUIZ_STATUS.SUCCESS);
    });

    return () => {
      controller.abort();
    };
  }, [
    activeCategory,
    activeDifficulty,
    hasInvalidCategoryParam,
    hasInvalidDifficultyParam,
    reloadNonce,
  ]);

  const handleClearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const handleLoadMore = async () => {
    if (!pagination?.hasNextPage || loadingMore) return;

    const nextPage = pagination.page + 1;
    setLoadingMore(true);
    setLoadMoreError('');

    const result = await fetchQuizzesFromApi({
      page: nextPage,
      pageSize: PAGE_SIZE,
      category: activeCategory || undefined,
      difficulty: activeDifficulty || undefined,
    });

    setLoadingMore(false);

    if (result.status !== QUIZ_STATUS.SUCCESS && result.status !== QUIZ_STATUS.EMPTY) {
      setLoadMoreError(
        result.error?.message || 'Unable to load more quizzes right now. Please try again.'
      );
      return;
    }

    setItems((prev) => appendUniqueQuizzes(prev, result.data.items));
    setPagination(result.data.pagination);
  };

  const totalCount = pagination?.total ?? items.length;
  const remainingCount = Math.max(0, totalCount - items.length);

  return (
    <div className="min-h-screen overflow-x-clip bg-gradient-to-b from-slate-50 via-white to-white pb-16 pt-12 sm:pt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50">
            <HelpCircle className="h-7 w-7 text-indigo-600" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Bible Quizzes
          </h1>
          <p className="mt-3 text-base leading-relaxed text-gray-600 sm:text-lg">
            Challenge yourself with public Bible quizzes. No sign-in required.
          </p>
        </div>

        <section
          aria-label="Filter quizzes"
          className="mx-auto mb-10 max-w-3xl rounded-xl border border-gray-100 bg-gradient-to-r from-blue-50/70 via-indigo-50/60 to-purple-50/70 p-4 shadow-sm sm:p-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="quiz-category-select"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Category
              </label>
              <select
                id="quiz-category-select"
                value={activeCategory}
                onChange={(event) => updateFilterParams({ category: event.target.value })}
                className="block min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Categories</option>
                {QUIZ_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="quiz-difficulty-select"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Difficulty
              </label>
              <select
                id="quiz-difficulty-select"
                value={activeDifficulty}
                onChange={(event) => updateFilterParams({ difficulty: event.target.value })}
                className="block min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Difficulties</option>
                {QUIZ_DIFFICULTIES.map((difficulty) => (
                  <option key={difficulty} value={difficulty}>
                    {formatQuizDifficulty(difficulty)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="mt-3">
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex min-h-[36px] items-center rounded-md px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-white/80 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                Clear filters
              </button>
            </div>
          )}
        </section>

        {status === QUIZ_STATUS.LOADING && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-gray-200 bg-slate-50 px-6 py-14 text-center text-gray-600"
          >
            Loading quizzes...
          </div>
        )}

        {status === QUIZ_STATUS.UNCONFIGURED && (
          <div className="mx-auto max-w-xl rounded-xl border border-indigo-100 bg-white px-6 py-14 text-center shadow-sm">
            <HelpCircle className="mx-auto mb-4 h-12 w-12 text-indigo-300" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-gray-900">Quizzes coming soon</h2>
            <p className="mt-2 text-sm text-gray-600">{errorMessage}</p>
          </div>
        )}

        {status === QUIZ_STATUS.ERROR && (
          <div
            role="alert"
            className="mx-auto max-w-xl rounded-xl border border-red-200 bg-white px-6 py-10 text-center shadow-sm"
          >
            <h2 className="text-lg font-semibold text-gray-900">Unable to load quizzes</h2>
            <p className="mt-2 text-sm text-red-800">{errorMessage}</p>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="mt-5 inline-flex min-h-[44px] items-center rounded-md border border-gray-300 bg-white px-5 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        {status === QUIZ_STATUS.EMPTY && (
          <div className="mx-auto max-w-xl rounded-xl border border-gray-200 bg-white px-6 py-14 text-center shadow-sm">
            <HelpCircle className="mx-auto mb-4 h-12 w-12 text-gray-300" aria-hidden="true" />
            {hasActiveFilters ? (
              <>
                <h2 className="text-lg font-semibold text-gray-900">No quizzes found</h2>
                <p className="mt-2 text-sm text-gray-600">
                  No published quizzes match your selected filters.
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-5 inline-flex min-h-[44px] items-center rounded-md bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                >
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold text-gray-900">
                  No quizzes published yet
                </h2>
                <p className="mt-2 text-sm text-gray-600">
                  Check back soon for new Bible quizzes to test your knowledge.
                </p>
              </>
            )}
          </div>
        )}

        {status === QUIZ_STATUS.SUCCESS && items.length > 0 && (
          <>
            <p className="mb-5 text-sm text-gray-600" aria-live="polite">
              Showing {items.length} of {totalCount} {totalCount === 1 ? 'quiz' : 'quizzes'}
            </p>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {items.map((quiz) => (
                <QuizCard key={quiz.slug} quiz={quiz} headingLevel="h2" />
              ))}
            </div>

            {loadMoreError && (
              <div
                role="alert"
                className="mx-auto mt-8 max-w-lg rounded-lg border border-red-200 bg-white p-4 text-center text-sm text-red-800"
              >
                {loadMoreError}
              </div>
            )}

            {pagination?.hasNextPage && (
              <div className="mt-10 text-center">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-indigo-200 bg-white px-6 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loadingMore
                    ? 'Loading more quizzes...'
                    : `Load more quizzes (${remainingCount} remaining)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
