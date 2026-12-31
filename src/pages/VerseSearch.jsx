import { AlertCircle, BookOpen, Info, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import VerseResultCard from '../components/bible/VerseResultCard';
import {
  BIBLE_SEARCH_DEFAULT_PAGE_SIZE,
  BIBLE_SEARCH_MAX_QUERY_LENGTH,
  BIBLE_SEARCH_STATUS,
  fetchBibleSearchStatus,
  normalizeVerseSearchInput,
  searchBibleVersesApi,
} from '../lib/bible-search-api';
import {
  applyPageSeo,
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  resetPageSeo,
} from '../lib/seo';

function appendUniqueVerses(existing, incoming) {
  const seen = new Set(existing.map((item) => item?.id).filter(Boolean));
  const merged = [...existing];
  for (const item of incoming) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    merged.push(item);
  }
  return merged;
}

export default function VerseSearch() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawUrlQuery = searchParams.get('q') || '';
  const hasUrlQueryParam = searchParams.has('q') && rawUrlQuery.trim().length > 0;

  const [inputValue, setInputValue] = useState(rawUrlQuery);
  const [validationError, setValidationError] = useState('');
  const [sourceMeta, setSourceMeta] = useState(null);
  const [statusLoading, setStatusLoading] = useState(true);

  const [searchState, setSearchState] = useState(BIBLE_SEARCH_STATUS.IDLE);
  const [activeQuery, setActiveQuery] = useState('');
  const [isExactPhrase, setIsExactPhrase] = useState(false);
  const [translation, setTranslation] = useState(null);
  const [translationLabel, setTranslationLabel] = useState(null);
  const [attribution, setAttribution] = useState(null);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [errorInfo, setErrorInfo] = useState(null);

  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  const loadMoreControllerRef = useRef(null);

  useEffect(() => {
    applyPageSeo({
      title: 'Bible Verse Finder',
      description:
        'Search Bible verses by keyword or exact phrase using Kongsan’s single configured Bible translation.',
      canonicalUrl: buildCanonicalUrl('/verse-search'),
      ogType: 'website',
      jsonLd: buildBreadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Bible Verse Finder', path: '/verse-search' },
      ]),
    });

    return () => {
      resetPageSeo();
    };
  }, []);

  useEffect(() => {
    return () => {
      loadMoreControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (sourceMeta !== null) {
      setStatusLoading(false);
      return undefined;
    }

    // Avoid a redundant ?status=1 round-trip when a valid ?q= search will immediately return meta.
    if (hasUrlQueryParam && normalizeVerseSearchInput(rawUrlQuery).ok) {
      setStatusLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setStatusLoading(true);

    fetchBibleSearchStatus({ signal: controller.signal }).then((result) => {
      if (controller.signal.aborted || result.error?.code === 'ABORTED') return;
      setStatusLoading(false);
      if (result.ok && result.data) {
        setSourceMeta(result.data);
      }
    });

    return () => {
      controller.abort();
    };
  }, [sourceMeta, hasUrlQueryParam, rawUrlQuery]);

  useEffect(() => {
    setInputValue(rawUrlQuery);
  }, [rawUrlQuery]);

  useEffect(() => {
    loadMoreControllerRef.current?.abort();
    setLoadingMore(false);
    setLoadMoreError('');

    if (!hasUrlQueryParam) {
      setSearchState(BIBLE_SEARCH_STATUS.IDLE);
      setActiveQuery('');
      setIsExactPhrase(false);
      setItems([]);
      setPagination(null);
      setErrorInfo(null);
      setValidationError('');
      return undefined;
    }

    const validated = normalizeVerseSearchInput(rawUrlQuery);
    if (!validated.ok) {
      setSearchState(BIBLE_SEARCH_STATUS.IDLE);
      setActiveQuery('');
      setIsExactPhrase(false);
      setItems([]);
      setPagination(null);
      setErrorInfo(null);
      setValidationError(validated.message);
      return undefined;
    }

    const controller = new AbortController();
    setValidationError('');
    setSearchState(BIBLE_SEARCH_STATUS.LOADING);
    setActiveQuery(validated.query);
    setIsExactPhrase(validated.isExactPhrase);
    setErrorInfo(null);

    searchBibleVersesApi({
      query: validated.query,
      page: 1,
      pageSize: BIBLE_SEARCH_DEFAULT_PAGE_SIZE,
      signal: controller.signal,
    }).then((result) => {
      if (controller.signal.aborted || result.error?.code === 'ABORTED') return;

      if (result.meta) {
        setSourceMeta(result.meta);
      }

      if (result.status === BIBLE_SEARCH_STATUS.SUCCESS) {
        setActiveQuery(result.data.query);
        setIsExactPhrase(result.data.isExactPhrase);
        setTranslation(result.data.translation);
        setTranslationLabel(result.data.translationLabel);
        setAttribution(result.data.attribution);
        setItems(result.data.items);
        setPagination(result.data.pagination);
        setSearchState(BIBLE_SEARCH_STATUS.SUCCESS);
        return;
      }

      if (result.status === BIBLE_SEARCH_STATUS.EMPTY) {
        setActiveQuery(result.data.query);
        setIsExactPhrase(result.data.isExactPhrase);
        setTranslation(result.data.translation);
        setTranslationLabel(result.data.translationLabel);
        setAttribution(result.data.attribution);
        setItems([]);
        setPagination(result.data.pagination);
        setSearchState(BIBLE_SEARCH_STATUS.EMPTY);
        return;
      }

      if (result.status === BIBLE_SEARCH_STATUS.UNCONFIGURED) {
        setItems([]);
        setPagination(null);
        setErrorInfo(result.error);
        setSearchState(BIBLE_SEARCH_STATUS.UNCONFIGURED);
        return;
      }

      if (result.status === BIBLE_SEARCH_STATUS.RATE_LIMITED) {
        setItems([]);
        setPagination(null);
        setErrorInfo(result.error);
        setSearchState(BIBLE_SEARCH_STATUS.RATE_LIMITED);
        return;
      }

      setItems([]);
      setPagination(null);
      setErrorInfo(result.error);
      setSearchState(BIBLE_SEARCH_STATUS.ERROR);
    });

    return () => {
      controller.abort();
    };
  }, [rawUrlQuery, hasUrlQueryParam, reloadNonce]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const validated = normalizeVerseSearchInput(inputValue);
    if (!validated.ok) {
      setValidationError(validated.message);
      return;
    }

    setValidationError('');
    if (validated.query === rawUrlQuery.trim() && hasUrlQueryParam) {
      setReloadNonce((n) => n + 1);
      return;
    }

    const next = new URLSearchParams();
    next.set('q', validated.query);
    setSearchParams(next, { replace: false });
  };

  const handleClear = () => {
    loadMoreControllerRef.current?.abort();
    setInputValue('');
    setValidationError('');
    setLoadMoreError('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const handleLoadMore = async () => {
    if (!pagination?.hasNextPage || loadingMore || !activeQuery) return;

    loadMoreControllerRef.current?.abort();
    const controller = new AbortController();
    loadMoreControllerRef.current = controller;

    const nextPage = pagination.page + 1;
    setLoadingMore(true);
    setLoadMoreError('');

    const result = await searchBibleVersesApi({
      query: activeQuery,
      page: nextPage,
      pageSize: pagination.pageSize || BIBLE_SEARCH_DEFAULT_PAGE_SIZE,
      signal: controller.signal,
    });

    if (controller.signal.aborted || result.error?.code === 'ABORTED') return;
    setLoadingMore(false);

    if (result.status === BIBLE_SEARCH_STATUS.SUCCESS) {
      setItems((prev) => appendUniqueVerses(prev, result.data.items));
      setPagination(result.data.pagination);
      return;
    }

    if (result.status === BIBLE_SEARCH_STATUS.EMPTY) {
      setPagination(result.data.pagination);
      return;
    }

    setLoadMoreError(
      result.error?.message || 'Unable to load more verses right now. Please try again.'
    );
  };

  const effectiveTranslationLabel =
    translationLabel ||
    translation ||
    sourceMeta?.translationLabel ||
    sourceMeta?.translation ||
    null;
  const effectiveAttribution = attribution || sourceMeta?.attribution || null;
  const isSourcePending =
    !statusLoading && sourceMeta !== null && !sourceMeta.configured;

  const totalMatches = pagination?.total ?? items.length;
  const remainingCount = Math.max(0, totalMatches - items.length);

  return (
    <div className="min-h-screen overflow-x-clip bg-gradient-to-b from-slate-50 via-white to-white pb-16 pt-10 sm:pt-14">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50">
            <Search className="h-7 w-7 text-indigo-600" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Bible Verse Finder
          </h1>
          <p className="mt-3 text-base leading-relaxed text-gray-600">
            Search for Bible verses by keyword or exact phrase.
          </p>
          {effectiveTranslationLabel && (
            <p className="mt-3">
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-medium text-indigo-800 sm:text-sm">
                Translation: {effectiveTranslationLabel}
              </span>
            </p>
          )}
        </div>

        <section
          aria-label="Search Bible verses"
          className="rounded-xl bg-gradient-to-r from-purple-50 via-pink-50 to-blue-50 p-4 shadow-md sm:p-8"
        >
          <div className="mx-auto max-w-2xl rounded-xl bg-white p-5 shadow-lg sm:p-7">
            <form onSubmit={handleSubmit} noValidate>
              <label
                htmlFor="verse-search-input"
                className="mb-2 block text-sm font-semibold text-gray-900"
              >
                Word or phrase
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <input
                    id="verse-search-input"
                    name="q"
                    type="search"
                    value={inputValue}
                    onChange={(event) => {
                      setInputValue(event.target.value);
                      if (validationError) setValidationError('');
                    }}
                    placeholder="Enter words or phrases"
                    maxLength={BIBLE_SEARCH_MAX_QUERY_LENGTH}
                    autoComplete="off"
                    aria-invalid={Boolean(validationError)}
                    aria-describedby={
                      validationError
                        ? 'verse-search-error verse-search-help'
                        : 'verse-search-help'
                    }
                    className="block min-h-[44px] w-full rounded-md border border-gray-300 bg-white py-2.5 pl-4 pr-11 text-base text-gray-900 placeholder:text-gray-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {inputValue && (
                    <button
                      type="button"
                      onClick={handleClear}
                      aria-label="Clear search query"
                      className="absolute inset-y-0 right-0 inline-flex min-w-[44px] items-center justify-center rounded-r-md text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md bg-blue-600 px-6 py-2.5 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Search
                </button>
              </div>

              {validationError && (
                <p
                  id="verse-search-error"
                  role="alert"
                  className="mt-2.5 text-sm font-medium text-red-700"
                >
                  {validationError}
                </p>
              )}

              <p id="verse-search-help" className="mt-3 text-xs leading-relaxed text-gray-600">
                Keyword matching only — not semantic or theological search. Wrap words in
                double quotes (for example, <span className="font-medium">&ldquo;exact phrase&rdquo;</span>)
                to match words in exact order. Searches a single configured translation.
              </p>
            </form>
          </div>
        </section>

        <div className="mx-auto mt-8 max-w-2xl">
          {searchState === BIBLE_SEARCH_STATUS.IDLE && isSourcePending && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-amber-200 bg-amber-50/70 p-6 text-center sm:p-7"
            >
              <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
                <Info className="h-6 w-6 text-amber-800" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">
                Bible translation &amp; source pending approval
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-700">
                Bible verse search is ready to connect once the site owner confirms an
                approved Bible translation and lawful data source. No Bible text is loaded
                or invented before that approval.
              </p>
              <Link
                to="/teachings"
                className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                Browse Teachings
              </Link>
            </div>
          )}

          {searchState === BIBLE_SEARCH_STATUS.IDLE && !isSourcePending && !statusLoading && (
            <div className="rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm sm:p-8">
              <BookOpen className="mx-auto mb-3 h-10 w-10 text-indigo-600" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-gray-900">
                Search for a word or phrase
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Enter a keyword above and click Search or press Enter to find matching
                verses{effectiveTranslationLabel ? ` in ${effectiveTranslationLabel}` : ''}.
              </p>
            </div>
          )}

          {searchState === BIBLE_SEARCH_STATUS.LOADING && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-gray-200 bg-slate-50 px-6 py-12 text-center text-gray-700"
            >
              Searching verses for{' '}
              <span className="font-semibold break-words">&ldquo;{activeQuery}&rdquo;</span>
              ...
            </div>
          )}

          {searchState === BIBLE_SEARCH_STATUS.UNCONFIGURED && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-amber-200 bg-white p-6 text-center shadow-sm sm:p-8"
            >
              <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
                <Info className="h-6 w-6 text-amber-800" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">
                Bible verse search is not configured yet
              </h2>
              {activeQuery && (
                <p className="mt-2 break-words text-sm text-gray-700">
                  Search query: <span className="font-semibold">&ldquo;{activeQuery}&rdquo;</span>
                </p>
              )}
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                {errorInfo?.message ||
                  'Bible verse search is temporarily unavailable while the owner-approved, licensed Bible translation and source are being configured.'}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/teachings"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                >
                  Browse Teachings
                </Link>
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                >
                  Clear search
                </button>
              </div>
            </div>
          )}

          {(searchState === BIBLE_SEARCH_STATUS.ERROR ||
            searchState === BIBLE_SEARCH_STATUS.RATE_LIMITED) && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm sm:p-8"
            >
              <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
                <AlertCircle className="h-6 w-6 text-red-700" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">
                {searchState === BIBLE_SEARCH_STATUS.RATE_LIMITED
                  ? 'Too many requests'
                  : 'Unable to complete verse search'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-red-800">
                {errorInfo?.message || 'Unable to search Bible verses right now. Please try again.'}
              </p>
              {searchState === BIBLE_SEARCH_STATUS.RATE_LIMITED &&
                Number.isInteger(errorInfo?.retryAfterSeconds) && (
                  <p className="mt-1 text-xs text-gray-600">
                    Please wait about {errorInfo.retryAfterSeconds} seconds before retrying.
                  </p>
                )}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Try again
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                >
                  Clear search
                </button>
              </div>
            </div>
          )}

          {searchState === BIBLE_SEARCH_STATUS.EMPTY && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm sm:p-8"
            >
              <Search className="mx-auto mb-3 h-11 w-11 text-gray-300" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-gray-900">
                No matching verses found
              </h2>
              <p className="mt-2 break-words text-sm leading-relaxed text-gray-600">
                No verses matched{' '}
                <span className="font-semibold text-gray-900">&ldquo;{activeQuery}&rdquo;</span>
                {effectiveTranslationLabel ? ` in ${effectiveTranslationLabel}` : ''}.
              </p>
              <ul className="mx-auto mt-4 max-w-md space-y-1 text-left text-xs text-gray-600 list-disc pl-5">
                <li>Check the spelling of your keyword or phrase.</li>
                <li>Try a shorter or single word instead of a long phrase.</li>
                <li>
                  {isExactPhrase
                    ? 'Remove the double quotes to match verses containing all words in any order.'
                    : 'Use double quotes only if you need the exact contiguous word order.'}
                </li>
              </ul>
              <button
                type="button"
                onClick={handleClear}
                className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                Clear search
              </button>
            </div>
          )}

          {searchState === BIBLE_SEARCH_STATUS.SUCCESS && items.length > 0 && (
            <section aria-labelledby="verse-search-results-heading">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="verse-search-results-heading"
                  className="text-sm font-medium text-gray-700"
                  aria-live="polite"
                >
                  Showing {items.length} of {totalMatches}{' '}
                  {totalMatches === 1 ? 'verse' : 'verses'} for{' '}
                  <span className="font-semibold text-gray-900 break-words">
                    &ldquo;{activeQuery}&rdquo;
                  </span>
                </h2>
                {effectiveTranslationLabel && (
                  <span className="text-xs font-medium text-indigo-800">
                    {effectiveTranslationLabel}
                  </span>
                )}
              </div>

              <div className="space-y-4">
                {items.map((verse) => (
                  <VerseResultCard
                    key={verse.id}
                    verse={verse}
                    translationLabel={effectiveTranslationLabel}
                  />
                ))}
              </div>

              {loadMoreError && (
                <div
                  role="alert"
                  className="mt-6 rounded-lg border border-red-200 bg-white p-4 text-center text-sm text-red-800"
                >
                  <p>{loadMoreError}</p>
                </div>
              )}

              {pagination?.hasNextPage && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-indigo-200 bg-white px-6 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loadingMore
                      ? 'Loading more verses...'
                      : `Load more verses (${remainingCount} remaining)`}
                  </button>
                </div>
              )}
            </section>
          )}

          {effectiveAttribution &&
            (searchState === BIBLE_SEARCH_STATUS.SUCCESS ||
              searchState === BIBLE_SEARCH_STATUS.EMPTY) && (
              <p className="mt-8 border-t border-gray-200 pt-4 text-center text-xs leading-relaxed text-gray-600">
                {effectiveAttribution}
              </p>
            )}
        </div>
      </div>
    </div>
  );
}
