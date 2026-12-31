import { formatSingleVerseReference } from '../../lib/sanity';

export default function VerseResultCard({ verse, translationLabel }) {
  if (!verse || typeof verse !== 'object') return null;

  const reference =
    typeof verse.reference === 'string' && verse.reference.trim()
      ? verse.reference.trim()
      : formatSingleVerseReference(verse);

  const badgeLabel =
    translationLabel || verse.translationLabel || verse.translation || '';

  const verseDisplay =
    typeof verse.verseLabel === 'string' && verse.verseLabel.trim()
      ? verse.verseLabel.trim()
      : String(verse.verse || '');
  const isRange = verseDisplay.includes('-');

  return (
    <article
      aria-label={reference ? `${reference}${badgeLabel ? ` (${badgeLabel})` : ''}` : 'Bible verse result'}
      className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <blockquote className="break-words text-base leading-relaxed text-gray-900 sm:text-lg">
        {verse.text}
      </blockquote>

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 sm:text-base">
            {reference}
          </p>
          {verse.bookName && verse.chapter && verseDisplay && (
            <p className="mt-0.5 text-xs text-gray-600">
              {verse.bookName} &middot; Chapter {verse.chapter} &middot;{' '}
              {isRange ? 'Verses' : 'Verse'} {verseDisplay}
            </p>
          )}
        </div>

        {badgeLabel && (
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-800">
            {badgeLabel}
          </span>
        )}
      </footer>
    </article>
  );
}
