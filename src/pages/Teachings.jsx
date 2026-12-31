import { BookOpen, Search, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import TeachingCard from '../components/home/TeachingCard';
import {
  DATA_STATUS,
  ERROR_CODES,
  TEACHING_CATEGORIES,
  fetchPublishedTeachings,
  normalizeTag,
  normalizeTeachingCategory,
} from '../lib/sanity';
import {
  applyPageSeo,
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  resetPageSeo,
} from '../lib/seo';

const PAGE_SIZE = 9;

function appendUniqueTeachings(existing, incoming) {
  const seen = new Set(existing.map((item) => item?._id).filter(Boolean));
  const merged = [...existing];
  for (const item of incoming) {
    if (!item?._id || seen.has(item._id)) continue;
    seen.add(item._id);
    merged.push(item);
  }
  return merged;
}

export default function Teachings() {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawCategory = searchParams.get('category') || '';
  const rawTag = searchParams.get('tag') || '';
  const activeQuery = (searchParams.get('q') || '').trim();

  const validatedCategory = normalizeTeachingCategory(rawCategory);
  const activeCategory = validatedCategory === undefined ? '' : validatedCategory || '';
  const hasInvalidCategoryParam = Boolean(rawCategory) && validatedCategory === undefined;

  const validatedTag = normalizeTag(rawTag);
  const activeTag = validatedTag === undefined ? '' : validatedTag || '';
  const hasInvalidTagParam = Boolean(rawTag) && validatedTag === undefined;

  const [searchInput, setSearchInput] = useState(activeQuery);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [status, setStatus] = useState(DATA_STATUS.LOADING);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  const hasActiveFilters = Boolean(activeQuery || rawCategory || rawTag);
  const trimmedSearchInput = searchInput.trim();
  const isSearchTooShort = trimmedSearchInput.length === 1;

  useEffect(() => {
    applyPageSeo({
      title: 'Bible Teachings',
      description: 'Browse published Bible teachings and study guides from Kongsan.',
      canonicalUrl: buildCanonicalUrl('/teachings'),
      ogType: 'website',
      jsonLd: buildBreadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Teachings', path: '/teachings' },
      ]),
    });

    return () => {
      resetPageSeo();
    };
  }, []);

  useEffect(() => {
    setSearchInput(activeQuery);
  }, [activeQuery]);

  const updateFilterParams = useCallback(
    ({ q, category, tag }) => {
      const next = new URLSearchParams(searchParams);

      if (q !== undefined) {
        const trimmed = q.trim();
        if (trimmed.length >= 2) {
          next.set('q', trimmed);
        } else {
          next.delete('q');
        }
      }

      if (category !== undefined) {
        if (category) {
          next.set('category', category);
        } else {
          next.delete('category');
        }
      }

      if (tag !== undefined) {
        if (tag) {
          next.set('tag', tag);
        } else {
          next.delete('tag');
        }
      }

      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    const normalizedInput = searchInput.trim();
    if (normalizedInput.length === 1) {
      return undefined;
    }
    if (normalizedInput === activeQuery) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      updateFilterParams({ q: normalizedInput });
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput, activeQuery, updateFilterParams]);

  useEffect(() => {
    if (hasInvalidCategoryParam || hasInvalidTagParam) {
      setItems([]);
      setPagination({ page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false });
      setStatus(DATA_STATUS.EMPTY);
      setErrorMessage('');
      setLoadMoreError('');
      return undefined;
    }

    const controller = new AbortController();
    setStatus(DATA_STATUS.LOADING);
    setErrorMessage('');
    setLoadMoreError('');

    fetchPublishedTeachings({
      page: 1,
      pageSize: PAGE_SIZE,
      category: activeCategory || undefined,
      tag: activeTag || undefined,
      search: activeQuery.length >= 2 ? activeQuery : undefined,
      signal: controller.signal,
    }).then((result) => {
      if (controller.signal.aborted || result.error?.code === ERROR_CODES.ABORTED) {
        return;
      }

      if (result.status === DATA_STATUS.ERROR) {
        setItems([]);
        setPagination(null);
        setErrorMessage(
          result.error?.message || 'Unable to load teachings right now. Please try again.'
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
  }, [
    activeCategory,
    activeTag,
    activeQuery,
    hasInvalidCategoryParam,
    hasInvalidTagParam,
    reloadNonce,
  ]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (trimmedSearchInput.length === 1) return;
    updateFilterParams({ q: trimmedSearchInput });
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const handleLoadMore = async () => {
    if (!pagination?.hasNextPage || loadingMore) return;

    const nextPage = pagination.page + 1;
    setLoadingMore(true);
    setLoadMoreError('');

    const result = await fetchPublishedTeachings({
      page: nextPage,
      pageSize: PAGE_SIZE,
      category: activeCategory || undefined,
      tag: activeTag || undefined,
      search: activeQuery.length >= 2 ? activeQuery : undefined,
    });

    setLoadingMore(false);

    if (result.status === DATA_STATUS.ERROR) {
      setLoadMoreError(
        result.error?.message || 'Unable to load more teachings right now. Please try again.'
      );
      return;
    }

    setItems((prev) => appendUniqueTeachings(prev, result.data.items));
    setPagination(result.data.pagination);
  };

  const totalCount = pagination?.total ?? items.length;
  const remainingCount = Math.max(0, totalCount - items.length);

  return (
    <div className="min-h-screen overflow-x-clip bg-gradient-to-b from-slate-50 via-white to-white pb-16 pt-12 sm:pt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50">
            <BookOpen className="h-7 w-7 text-indigo-600" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Teachings
          </h1>
          <p className="mt-3 text-base leading-relaxed text-gray-600 sm:text-lg">
            Browse published Bible teachings and study resources.
          </p>
        </div>

        <section
          aria-label="Filter teachings"
          className="mx-auto mb-10 max-w-4xl rounded-xl border border-gray-100 bg-gradient-to-r from-blue-50/70 via-indigo-50/60 to-purple-50/70 p-4 shadow-sm sm:p-5"
        >
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col gap-4 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label
                htmlFor="teaching-search-input"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Search teachings
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                  <Search className="h-4 w-4 text-gray-400" aria-hidden="true" />
                </div>
                <input
                  id="teaching-search-input"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Title, excerpt, or author"
                  className="block min-h-[44px] w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-10 pr-10 text-sm text-gray-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      updateFilterParams({ q: '' });
                    }}
                    aria-label="Clear search text"
                    className="absolute inset-y-0 right-0 inline-flex min-w-[44px] items-center justify-center rounded-r-lg text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div className="sm:w-56">
              <label
                htmlFor="teaching-category-select"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Category
              </label>
              <select
                id="teaching-category-select"
                value={activeCategory}
                onChange={(event) => updateFilterParams({ category: event.target.value })}
                className="block min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Categories</option>
                {TEACHING_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </form>

          {isSearchTooShort && (
            <p className="mt-2 text-xs text-gray-600" role="status" aria-live="polite">
              Enter at least 2 characters to search.
            </p>
          )}

          {(activeTag || hasActiveFilters) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {activeTag && (
                <button
                  type="button"
                  onClick={() => updateFilterParams({ tag: '' })}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-medium text-indigo-800 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
                  aria-label={`Remove tag filter ${activeTag}`}
                >
                  <span>Tag: #{activeTag}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex min-h-[36px] items-center rounded-md px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-white/80 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </section>

        {status === DATA_STATUS.LOADING && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-gray-200 bg-slate-50 px-6 py-14 text-center text-gray-600"
          >
            Loading teachings...
          </div>
        )}

        {status === DATA_STATUS.ERROR && (
          <div
            role="alert"
            className="mx-auto max-w-xl rounded-xl border border-red-200 bg-white px-6 py-10 text-center shadow-sm"
          >
            <h2 className="text-lg font-semibold text-gray-900">
              Unable to load teachings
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
            {hasActiveFilters ? (
              <>
                <Search className="mx-auto mb-4 h-12 w-12 text-gray-300" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-gray-900">No teachings found</h2>
                <p className="mt-2 text-sm text-gray-600">
                  No published teachings match your current search or filter.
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
                <BookOpen className="mx-auto mb-4 h-12 w-12 text-gray-300" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-gray-900">
                  No teachings available yet
                </h2>
                <p className="mt-2 text-sm text-gray-600">
                  Published teachings will appear here soon. Please check back later.
                </p>
              </>
            )}
          </div>
        )}

        {status === DATA_STATUS.SUCCESS && items.length > 0 && (
          <>
            <p className="mb-5 text-sm text-gray-600" aria-live="polite">
              Showing {items.length} of {totalCount}{' '}
              {totalCount === 1 ? 'teaching' : 'teachings'}
            </p>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {items.map((teaching) => (
                <TeachingCard
                  key={teaching._id}
                  teaching={teaching}
                  variant="listing"
                  headingLevel="h2"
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
                    ? 'Loading more teachings...'
                    : `Load more teachings (${remainingCount} remaining)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
