import { formatBibleReference } from '../../lib/sanity';

export default function VerseOfTheDay({
  status = 'empty',
  verse = null,
  errorMessage = '',
  onRetry,
}) {
  const verseText = typeof verse?.text === 'string' ? verse.text.trim() : '';
  const hasVerse = Boolean(verse && verseText);
  const reference = hasVerse ? formatBibleReference(verse) : '';
  const translation =
    hasVerse && typeof verse?.translation === 'string' ? verse.translation.trim() : '';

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
        {status === 'loading' && (
          <p role="status" aria-live="polite" className="text-center text-gray-700">
            Loading Verse of the Day...
          </p>
        )}

        {status === 'error' && (
          <div role="alert" className="text-center">
            <p className="text-red-800">
              {errorMessage || 'Unable to load the Verse of the Day right now. Please try again later.'}
            </p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-md border border-gray-400 bg-white px-5 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                Try again
              </button>
            )}
          </div>
        )}

        {status !== 'loading' && status !== 'error' && !hasVerse && (
          <p className="text-center text-gray-700">
            No Verse of the Day has been published yet. Please check back soon.
          </p>
        )}

        {status !== 'loading' && status !== 'error' && hasVerse && (
          <blockquote className="m-0">
            <p className="break-words italic leading-relaxed text-gray-900">
              &ldquo;{verseText}&rdquo;
            </p>
            {(reference || translation) && (
              <footer className="mt-3 text-right font-semibold text-indigo-700">
                {reference && <span>&ndash; {reference}</span>}
                {translation && (
                  <span className="ml-1.5 text-sm font-normal text-gray-700">
                    ({translation})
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
