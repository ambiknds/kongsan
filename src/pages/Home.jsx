import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DailyTeachingCard from '../components/home/DailyTeachingCard';
import FeaturedQuiz from '../components/home/FeaturedQuiz';
import FeaturedSection from '../components/home/FeaturedSection';
import TeachingCard from '../components/home/TeachingCard';
import VerseFinderSection from '../components/home/VerseFinderSection';
import RandomVerse from '../components/home/RandomVerse';
import {
  DATA_STATUS,
  DEFAULT_QUERY_LIMITS,
  ERROR_CODES,
  createAsyncState,
  createInitialAsyncState,
  fetchPublishedDailyTeachings,
  fetchPublishedTeachings,
} from '../lib/sanity';
import { QUIZ_STATUS, fetchFeaturedQuizFromApi } from '../lib/quiz-api';
import {
  applyPageSeo,
  buildCanonicalUrl,
  buildWebSiteJsonLd,
  resetPageSeo,
} from '../lib/seo';

function toSectionState(result, fallbackData) {
  if (result.status === DATA_STATUS.ERROR) {
    return createAsyncState(DATA_STATUS.ERROR, fallbackData, result.error);
  }
  if (result.status === DATA_STATUS.EMPTY) {
    return createAsyncState(DATA_STATUS.EMPTY, fallbackData, null);
  }
  return createAsyncState(DATA_STATUS.SUCCESS, result.data, null);
}

export default function Home() {
  const [quizState, setQuizState] = useState(() => createInitialAsyncState(null));
  const [dailyState, setDailyState] = useState(() => createInitialAsyncState([]));
  const [teachingsState, setTeachingsState] = useState(() => createInitialAsyncState([]));

  const loadQuiz = useCallback(async (signal) => {
    setQuizState(createAsyncState(DATA_STATUS.LOADING, null, null));
    const result = await fetchFeaturedQuizFromApi({ signal });
    if (signal?.aborted || result.error?.code === ERROR_CODES.ABORTED) return;
    if (result.status === QUIZ_STATUS.UNCONFIGURED) {
      setQuizState(createAsyncState(QUIZ_STATUS.UNCONFIGURED, null, result.error));
      return;
    }
    setQuizState(toSectionState(result, null));
  }, []);

  const loadDailyTeachings = useCallback(async (signal) => {
    setDailyState(createAsyncState(DATA_STATUS.LOADING, [], null));
    const result = await fetchPublishedDailyTeachings({
      page: 1,
      pageSize: DEFAULT_QUERY_LIMITS.dailyTeachings.homepage,
      signal,
    });
    if (signal?.aborted || result.error?.code === ERROR_CODES.ABORTED) return;
    if (result.status === DATA_STATUS.SUCCESS) {
      setDailyState(createAsyncState(DATA_STATUS.SUCCESS, result.data.items, null));
    } else {
      setDailyState(toSectionState(result, []));
    }
  }, []);

  const loadLatestTeachings = useCallback(async (signal) => {
    setTeachingsState(createAsyncState(DATA_STATUS.LOADING, [], null));
    const result = await fetchPublishedTeachings({
      page: 1,
      pageSize: 2,
      signal,
    });
    if (signal?.aborted || result.error?.code === ERROR_CODES.ABORTED) return;
    if (result.status === DATA_STATUS.SUCCESS) {
      setTeachingsState(createAsyncState(DATA_STATUS.SUCCESS, result.data.items, null));
    } else {
      setTeachingsState(toSectionState(result, []));
    }
  }, []);

  useEffect(() => {
    const description =
      'Read Bible teachings and daily short devotionals, test your knowledge with public Bible quizzes, and search Bible verses on Kongsan.';
    applyPageSeo({
      title: 'Kongsan — Bible Teachings, Quizzes & Verse Search',
      description,
      canonicalUrl: buildCanonicalUrl('/'),
      ogType: 'website',
      jsonLd: buildWebSiteJsonLd({ description }),
    });

    return () => {
      resetPageSeo();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      loadQuiz(controller.signal),
      loadDailyTeachings(controller.signal),
      loadLatestTeachings(controller.signal),
    ]);

    return () => {
      controller.abort();
    };
  }, [loadQuiz, loadDailyTeachings, loadLatestTeachings]);

  return (
    <div className="mx-auto max-w-7xl overflow-x-clip px-4 pb-12 pt-10 sm:px-6 sm:pt-16 lg:px-8 lg:pt-24">
      <RandomVerse />

      <section
        aria-labelledby="test-your-knowledge-heading"
        className="my-8 rounded-xl bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 p-6 shadow-md sm:p-8"
      >
        <div className="mb-6 text-center">
          <h2
            id="test-your-knowledge-heading"
            className="text-3xl font-bold text-gray-900"
          >
            Test Your Knowledge
          </h2>
          <p className="mt-2 text-gray-600">Challenge yourself with our Bible quiz</p>
        </div>
        <div className="mx-auto max-w-2xl">
          <FeaturedQuiz
            status={quizState.status}
            quiz={quizState.data}
            errorMessage={quizState.error?.message}
            onRetry={() => loadQuiz()}
          />
          <div className="mt-4 text-center">
            <Link
              to="/quizzes"
              className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-indigo-700 hover:text-indigo-800 hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Browse all quizzes
            </Link>
          </div>
        </div>
      </section>

      <VerseFinderSection />

      <FeaturedSection
        title="Daily Short Teachings"
        linkTo="/daily-teachings"
        headingId="daily-short-teachings-heading"
      >
        {dailyState.isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-gray-200 bg-slate-50 p-6 text-center text-gray-600"
          >
            Loading daily short teachings...
          </div>
        )}

        {dailyState.isError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-white p-6 text-center"
          >
            <p className="text-red-800">
              {dailyState.error?.message ||
                'Unable to load daily short teachings right now. Please try again later.'}
            </p>
            <button
              type="button"
              onClick={() => loadDailyTeachings()}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-md border border-gray-300 bg-white px-5 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        {!dailyState.isLoading && !dailyState.isError && dailyState.data.length === 0 && (
          <div className="rounded-lg border border-gray-200 bg-slate-50 p-6 text-center text-gray-600">
            No daily short teachings have been published yet. Please check back soon.
          </div>
        )}

        {!dailyState.isLoading && !dailyState.isError && dailyState.data.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {dailyState.data.map((teaching) => (
              <DailyTeachingCard key={teaching._id} teaching={teaching} />
            ))}
          </div>
        )}
      </FeaturedSection>

      <FeaturedSection
        title="Latest Teachings"
        linkTo="/teachings"
        headingId="latest-teachings-heading"
      >
        {teachingsState.isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-gray-200 bg-slate-50 p-6 text-center text-gray-600"
          >
            Loading latest teachings...
          </div>
        )}

        {teachingsState.isError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-white p-6 text-center"
          >
            <p className="text-red-800">
              {teachingsState.error?.message ||
                'Unable to load latest teachings right now. Please try again later.'}
            </p>
            <button
              type="button"
              onClick={() => loadLatestTeachings()}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-md border border-gray-300 bg-white px-5 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        {!teachingsState.isLoading &&
          !teachingsState.isError &&
          teachingsState.data.length === 0 && (
            <div className="rounded-lg border border-gray-200 bg-slate-50 p-6 text-center text-gray-600">
              No teachings have been published yet. Please check back soon.
            </div>
          )}

        {!teachingsState.isLoading &&
          !teachingsState.isError &&
          teachingsState.data.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {teachingsState.data.map((teaching) => (
                <TeachingCard key={teaching._id} teaching={teaching} />
              ))}
            </div>
          )}
      </FeaturedSection>
    </div>
  );
}
