import { format } from 'date-fns';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  buildResponsiveImageProps,
  formatBibleReference,
  getImageAlt,
  normalizeSlug,
} from '../../lib/sanity';

function formatPublishedDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return format(date, 'MMM d, yyyy');
}

export default function DailyTeachingCard({
  teaching,
  headingLevel = 'h3',
  sizes = '(max-width: 767px) calc(100vw - 2rem), (max-width: 1279px) 50vw, 608px',
  showDate = true,
}) {
  const HeadingTag = headingLevel === 'h2' ? 'h2' : 'h3';
  const formattedDate = showDate ? formatPublishedDate(teaching?.publishedAt) : '';
  const bibleRef = formatBibleReference(teaching?.bibleReference);
  const bibleRefTranslation =
    bibleRef && typeof teaching?.bibleReference?.translation === 'string'
      ? teaching.bibleReference.translation.trim()
      : '';
  const relatedSlug = normalizeSlug(teaching?.relatedTeaching?.slug);
  const titleText = typeof teaching?.title === 'string' ? teaching.title.trim() : '';

  const imageProps = buildResponsiveImageProps(teaching?.image, {
    widths: [400, 640, 800],
    aspectRatio: 4 / 3,
    sizes,
    alt: getImageAlt(
      teaching?.image,
      teaching?.imageAlt || titleText || 'Daily short teaching'
    ),
    quality: 80,
  });

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border border-gray-100 bg-white shadow-md">
      {imageProps && (
        <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
          <img
            src={imageProps.src}
            srcSet={imageProps.srcSet}
            sizes={imageProps.sizes}
            alt={imageProps.alt}
            width={imageProps.width}
            height={imageProps.height}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </div>
      )}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {(formattedDate || bibleRef) && (
          <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-gray-600">
            {formattedDate && (
              <time dateTime={teaching.publishedAt}>{formattedDate}</time>
            )}
            {formattedDate && bibleRef && <span aria-hidden="true">•</span>}
            {bibleRef && (
              <span className="text-indigo-700">
                {bibleRef}
                {bibleRefTranslation && (
                  <span className="ml-1 font-normal text-gray-600">
                    ({bibleRefTranslation})
                  </span>
                )}
              </span>
            )}
          </div>
        )}

        <HeadingTag className="mb-2 break-words text-lg font-semibold text-gray-900">
          {titleText}
        </HeadingTag>

        {teaching?.summary && (
          <p className="flex-1 break-words text-sm leading-relaxed text-gray-600">
            {teaching.summary}
          </p>
        )}

        {relatedSlug && (
          <Link
            to={`/teaching/${relatedSlug}`}
            aria-label={titleText ? `Read full teaching: ${titleText}` : undefined}
            className="mt-3 inline-flex min-h-[44px] w-fit items-center rounded text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            Read full teaching
            <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  );
}
