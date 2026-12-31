import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';

const RANDOM_VERSE_API_URL = 'https://bible-api.com/?random=verse';

function parseRandomVerseResponse(data) {
  if (!data || typeof data !== 'object') return null;

  const text =
    typeof data.text === 'string' ? data.text.replace(/\s+/g, ' ').trim() : '';
  if (!text) return null;

  const reference =
    typeof data.reference === 'string' ? data.reference.replace(/\s+/g, ' ').trim() : '';

  const translationName =
    typeof data.translation_name === 'string' ? data.translation_name.trim() : '';
  const translationId =
    typeof data.translation_id === 'string' ? data.translation_id.trim().toUpperCase() : '';
  const translation = translationName || translationId;

  return { text, reference, translation };
}

export default function RandomVerse() {
  const [verse, setVerse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  const fetchRandomVerse = useCallback(async (externalSignal) => {
    let controller = null;
    let signal = externalSignal;
    if (!signal) {
      abortRef.current?.abort();
      controller = new AbortController();
      abortRef.current = controller;
      signal = controller.signal;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.get(RANDOM_VERSE_API_URL, {
        signal,
        timeout: 10000,
      });

      if (signal.aborted) return;

      const parsed = parseRandomVerseResponse(response?.data);
      if (!parsed) {
        setVerse(null);
        setError('Failed to fetch the verse. Please try again later.');
        return;
      }

      setVerse(parsed);
    } catch (err) {
      if (signal.aborted || axios.isCancel(err) || err?.code === 'ERR_CANCELED') {
        return;
      }
      setVerse(null);
      setError('Failed to fetch the verse. Please try again later.');
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchRandomVerse(controller.signal);

    return () => {
      controller.abort();
      abortRef.current?.abort();
    };
  }, [fetchRandomVerse]);

  return (
    <section
      aria-labelledby="verse-of-the-day-heading"
      className="mb-8 rounded-lg bg-gradient-to-r from-indigo-200 via-purple-300 to-pink-500 p-4 shadow-lg sm:p-6"
    >
      <h1
        id="verse-of-the-day-heading"
        className="mb-4 text-center text-2xl font-bold text-gray-900"
      >
        Bible Verse for You
      </h1>

      <div className="mx-auto max-w-2xl rounded-lg border bg-slate-200 p-6 text-base text-gray-900 shadow-xl sm:p-8 sm:text-lg">
        {loading && (
          <p role="status" aria-live="polite" className="text-center text-gray-700">
            Loading Bible verse...
          </p>
        )}

        {!loading && error && (
          <div role="alert" className="text-center">
            <p className="text-red-800">{error}</p>
            <button
              type="button"
              onClick={() => fetchRandomVerse()}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-md border border-gray-400 bg-white px-5 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && verse && (
          <blockquote className="m-0">
            <p className="break-words italic leading-relaxed text-gray-900">
              &ldquo;{verse.text}&rdquo;
            </p>
            {(verse.reference || verse.translation) && (
              <footer className="mt-3 text-right font-semibold text-indigo-700">
                {verse.reference && <span>&ndash; {verse.reference}</span>}
                {verse.translation && (
                  <span className="ml-1.5 text-sm font-normal text-gray-700">
                    ({verse.translation})
                  </span>
                )}
              </footer>
            )}
          </blockquote>
        )}
      </div>
    </section>
  );
}
