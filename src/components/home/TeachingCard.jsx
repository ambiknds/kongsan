import { format } from 'date-fns';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buildResponsiveImageProps, getImageAlt } from '../../lib/sanity';

function resolveTeachingSlug(teaching) {
  if (typeof teaching?.slug === 'string' && teaching.slug.trim()) {
    return teaching.slug.trim();
  }
  if (typeof teaching?.slug?.current === 'string' && teaching.slug.current.trim()) {
    return teaching.slug.current.trim();
  }
  return '';
}

function formatPublishedDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return format(date, 'MMM d, yyyy');
}

function normalizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of tags) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

export default function TeachingCard({
  teaching,
  variant = 'overlay',
  headingLevel = 'h3',
}) {
  const slug = resolveTeachingSlug(teaching);
  const formattedDate = formatPublishedDate(teaching?.publishedAt);
  const HeadingTag = headingLevel === 'h2' ? 'h2' : 'h3';
  const tags = variant === 'listing' ? normalizeTags(teaching?.tags) : [];
  const visibleTags = tags.slice(0, 3);
  const extraTagCount = tags.length - visibleTags.length;

  const imageProps = buildResponsiveImageProps(teaching?.imageUrl, {
    widths: [400, 640, 960],
    aspectRatio: variant === 'listing' ? 2 : 16 / 9,
    sizes:
      variant === 'listing'
        ? '(max-width: 767px) calc(100vw - 2rem), (max-width: 1023px) calc(50vw - 2.5rem), 33vw'
        : '(max-width: 767px) calc(100vw - 2rem), (max-width: 1279px) 50vw, 608px',
    alt: getImageAlt(teaching?.imageUrl, teaching?.title || 'Teaching post'),
    quality: 80,
  });

  if (variant === 'listing') {
    const listingContent = (
      <div className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {imageProps && (
          <div className="aspect-[2/1] w-full overflow-hidden bg-slate-100">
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

        <div className="flex flex-1 flex-col p-5">
          {(teaching?.category || formattedDate) && (
            <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs font-medium text-gray-500">
              {teaching?.category && (
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                  {teaching.category}
                </span>
              )}
              {formattedDate && (
                <time dateTime={teaching.publishedAt}>{formattedDate}</time>
              )}
            </div>
          )}

          <HeadingTag className="mb-2 line-clamp-2 break-words text-lg font-semibold leading-snug text-gray-900">
            {teaching?.title}
          </HeadingTag>

          {teaching?.description && (
            <p className="mb-4 line-clamp-3 break-words text-sm leading-relaxed text-gray-600">
              {teaching.description}
            </p>
          )}

          {visibleTags.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {visibleTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs text-gray-700"
                >
                  #{tag}
                </span>
              ))}
              {extraTagCount > 0 && (
                <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                  +{extraTagCount}
                </span>
              )}
            </div>
          )}

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-100 pt-3 text-xs sm:text-sm">
            {teaching?.author ? (
              <span className="truncate font-medium text-gray-600">
                By {teaching.author}
              </span>
            ) : (
              <span />
            )}
            {slug && (
              <span className="inline-flex shrink-0 items-center font-medium text-indigo-600">
                Read teaching
                <ChevronRight className="ml-0.5 h-4 w-4" aria-hidden="true" />
              </span>
            )}
          </div>
        </div>
      </div>
    );

    if (!slug) {
      return <article className="block h-full">{listingContent}</article>;
    }

    return (
      <Link
        to={`/teaching/${slug}`}
        className="block h-full rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
      >
        {listingContent}
      </Link>
    );
  }

  const cardContent = (
    <div className="relative h-48 w-full overflow-hidden rounded-lg bg-slate-800 shadow-lg">
      {imageProps && (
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
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/60 to-black/20" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        {(teaching?.category || formattedDate) && (
          <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-gray-200 sm:text-sm">
            {teaching?.category && <span>{teaching.category}</span>}
            {teaching?.category && formattedDate && <span aria-hidden="true">•</span>}
            {formattedDate && (
              <time dateTime={teaching.publishedAt}>{formattedDate}</time>
            )}
          </div>
        )}
        <HeadingTag className="mb-1 line-clamp-1 break-words text-base font-semibold text-white sm:text-lg">
          {teaching?.title}
        </HeadingTag>
        {teaching?.description && (
          <p className="line-clamp-2 break-words text-sm text-gray-200">
            {teaching.description}
          </p>
        )}
        {teaching?.author && (
          <p className="mt-2 truncate text-xs font-medium text-gray-300 sm:text-sm">
            By {teaching.author}
          </p>
        )}
      </div>
    </div>
  );

  if (!slug) {
    return <article className="block">{cardContent}</article>;
  }

  return (
    <Link
      to={`/teaching/${slug}`}
      className="block rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
    >
      {cardContent}
    </Link>
  );
}
