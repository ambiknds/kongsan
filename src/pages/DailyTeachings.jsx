import { ArrowLeft, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DailyTeachingCard from '../components/home/DailyTeachingCard';
import {
  DATA_STATUS,
  ERROR_CODES,
  fetchPublishedDailyTeachings,
} from '../lib/sanity';
import {
  applyPageSeo,
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  resetPageSeo,
} from '../lib/seo';

const PAGE_SIZE = 9;
const ARCHIVE_IMAGE_SIZES =
  '(max-width: 768px) calc(100vw - 2rem), (max-width: 1024px) 50vw, 33vw';

function appendUniqueDailyTeachings(existing, incoming) {
  const seen = new Set(existing.map((item) => item?._id).filter(Boolean));
  const merged = [...existing];
  for (const item of incoming) {
    if (!item?._id || seen.has(item._id)) continue;
    seen.add(item._id);
    merged.push(item);
  }
  return merged;
}

export default function DailyTeachings() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [status, setStatus] = useState(DATA_STATUS.LOADING);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    applyPageSeo({
      title: 'Daily Short Teachings',
      description: 'Browse published daily short Bible teachings and devotionals from Kongsan.',
      canonicalUrl: buildCanonicalUrl('/daily-teachings'),
      ogType: 'website',
      jsonLd: buildBreadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Daily Short Teachings', path: '/daily-teachings' },
      ]),
    });

    return () => {
      resetPageSeo();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setStatus(DATA_STATUS.LOADING);
    setErrorMessage('');
    setLoadMoreError('');

    fetchPublishedDailyTeachings({
      page: 1,
      pageSize: PAGE_SIZE,
      signal: controller.signal,
    }).then((result) => {
      if (controller.signal.aborted || result.error?.code === ERROR_CODES.ABORTED) {
        return;
      }

      if (result.status === DATA_STATUS.ERROR) {
        setItems([]);
        setPagination(null);
        setErrorMessage(
          result.error?.message ||
            'Unable to load daily short teachings right now. Please try again.'
        );
        setStatus(DATA_STATUS.ERROR);
        return;
      }

      if (result.status === DATA_STATUS.EMPTY) {
        setItems([]);
        setPagination(result.data.pagination);
        setStatus(DATA_STATUS.EMPTY);
        return;
      }

      setItems(result.data.items);
      setPagination(result.data.pagination);
      setStatus(DATA_STATUS.SUCCESS);
    });

    return () => {
      controller.abort();
    };
  }, [reloadNonce]);

  const handleLoadMore = async () => {
    if (!pagination?.hasNextPage || loadingMore) return;

    const nextPage = pagination.page + 1;
    setLoadingMore(true);
    setLoadMoreError('');

    const result = await fetchPublishedDailyTeachings({
      page: nextPage,
      pageSize: PAGE_SIZE,
    });

    setLoadingMore(false);

    if (result.status === DATA_STATUS.ERROR) {
      setLoadMoreError(
        result.error?.message ||
          'Unable to load more daily short teachings right now. Please try again.'
      );
      return;
    }

    setItems((prev) => appendUniqueDailyTeachings(prev, result.data.items));
    setPagination(result.data.pagination);
  };

  const totalCount = pagination?.total ?? items.length;
  const remainingCount = Math.max(0, totalCount - items.length);

  return (
    <div className="min-h-screen overflow-x-clip bg-gradient-to-b from-slate-50 via-white to-white pb-16 pt-10 sm:pt-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center rounded-md px-1 text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Back to Home
          </Link>
        </div>

        <div className="mx-auto mb-10 max-w-2xl text-center">
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50">
            <Sun className="h-7 w-7 text-indigo-600" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Daily Short Teachings
          </h1>
          <p className="mt-3 text-base leading-relaxed text-gray-600 sm:text-lg">
            Short daily Bible teachings and devotionals, ordered newest first.
          </p>
        </div>

        {status === DATA_STATUS.LOADING && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-gray-200 bg-slate-50 px-6 py-14 text-center text-gray-600"
          >
            Loading daily short teachings...
          </div>
        )}

        {status === DATA_STATUS.ERROR && (
          <div
            role="alert"
            className="mx-auto max-w-xl rounded-xl border border-red-200 bg-white px-6 py-10 text-center shadow-sm"
          >
            <h2 className="text-lg font-semibold text-gray-900">
              Unable to load daily short teachings
            </h2>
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

        {status === DATA_STATUS.EMPTY && (
          <div className="mx-auto max-w-xl rounded-xl border border-gray-200 bg-white px-6 py-14 text-center shadow-sm">
            <Sun className="mx-auto mb-4 h-12 w-12 text-gray-300" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-gray-900">
              No daily short teachings available yet
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Published daily short teachings will appear here soon. Please check back later.
            </p>
            <Link
              to="/teachings"
              className="mt-5 inline-flex min-h-[44px] items-center rounded-md bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Browse full teachings
            </Link>
          </div>
        )}

        {status === DATA_STATUS.SUCCESS && items.length > 0 && (
          <>
            <p className="mb-5 text-sm text-gray-600" aria-live="polite">
              Showing {items.length} of {totalCount}{' '}
              {totalCount === 1 ? 'daily short teaching' : 'daily short teachings'}
            </p>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {items.map((teaching) => (
                <DailyTeachingCard
                  key={teaching._id}
                  teaching={teaching}
                  headingLevel="h2"
                  sizes={ARCHIVE_IMAGE_SIZES}
                  showDate={true}
                />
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
                    ? 'Loading more daily teachings...'
                    : `Load more daily teachings (${remainingCount} remaining)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
