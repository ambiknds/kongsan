import { format } from 'date-fns';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import TeachingCard from '../components/home/TeachingCard';
import TeachingPortableText from '../components/teaching/TeachingPortableText';
import YouTubeEmbed from '../components/teaching/YouTubeEmbed';
import {
  DATA_STATUS,
  ERROR_CODES,
  buildResponsiveImageProps,
  extractYouTubeVideoId,
  fetchTeachingBySlug,
  formatBibleReference,
  getImageAlt,
} from '../lib/sanity';
import {
  applyPageSeo,
  buildTeachingSeoData,
  resetPageSeo,
} from '../lib/seo';

function formatPublishedDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return format(date, 'MMMM d, yyyy');
}

function splitLegacyParagraphs(content) {
  if (typeof content !== 'string') return [];
  return content
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function normalizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  const list = [];
  for (const raw of tags) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(trimmed);
  }
  return list;
}

export default function TeachingDetail() {
  const { slug } = useParams();
  const [state, setState] = useState({
    status: DATA_STATUS.LOADING,
    teaching: null,
    errorMessage: '',
  });
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0 });
    }

    const controller = new AbortController();
    setState({ status: DATA_STATUS.LOADING, teaching: null, errorMessage: '' });

    fetchTeachingBySlug(slug, { signal: controller.signal }).then((result) => {
      if (controller.signal.aborted || result.error?.code === ERROR_CODES.ABORTED) {
        return;
      }

      if (result.status === DATA_STATUS.ERROR) {
        if (result.error?.code === ERROR_CODES.INVALID_INPUT) {
          setState({ status: 'not_found', teaching: null, errorMessage: '' });
          return;
        }
        setState({
          status: DATA_STATUS.ERROR,
          teaching: null,
          errorMessage:
            result.error?.message || 'Unable to load this teaching right now. Please try again.',
        });
        return;
      }

      if (result.status === DATA_STATUS.EMPTY || !result.data) {
        setState({ status: 'not_found', teaching: null, errorMessage: '' });
        return;
      }

      setState({ status: DATA_STATUS.SUCCESS, teaching: result.data, errorMessage: '' });
    });

    return () => {
      controller.abort();
    };
  }, [slug, reloadNonce]);

  useEffect(() => {
    if (state.status === DATA_STATUS.SUCCESS && state.teaching) {
      applyPageSeo(buildTeachingSeoData(state.teaching));
    } else if (state.status === 'not_found') {
      applyPageSeo(buildTeachingSeoData(null));
    } else if (state.status === DATA_STATUS.ERROR) {
      applyPageSeo({
        title: 'Unable to Load Teaching',
        description: 'The requested teaching could not be loaded right now.',
        noindex: true,
      });
    }

    return () => {
      resetPageSeo();
    };
  }, [state.status, state.teaching]);

  const teaching = state.teaching;
  const formattedDate = useMemo(
    () => formatPublishedDate(teaching?.publishedAt),
    [teaching?.publishedAt]
  );
  const tags = useMemo(() => normalizeTags(teaching?.tags), [teaching?.tags]);
  const hasPortableTextBody =
    Array.isArray(teaching?.body) && teaching.body.length > 0;
  const legacyParagraphs = useMemo(
    () => (hasPortableTextBody ? [] : splitLegacyParagraphs(teaching?.content)),
    [hasPortableTextBody, teaching?.content]
  );
  const hasValidVideo = Boolean(extractYouTubeVideoId(teaching?.videoUrl));

  const relatedVerses = useMemo(() => {
    if (!Array.isArray(teaching?.relatedVerses)) return [];
    return teaching.relatedVerses
      .map((verse, index) => ({
        key: `${formatBibleReference(verse)}-${verse?.translation || ''}-${index}`,
        label: formatBibleReference(verse),
        translation:
          typeof verse?.translation === 'string' ? verse.translation.trim() : '',
        note: typeof verse?.note === 'string' ? verse.note.trim() : '',
      }))
      .filter((item) => Boolean(item.label));
  }, [teaching?.relatedVerses]);

  const relatedTeachings = useMemo(() => {
    if (!Array.isArray(teaching?.relatedTeachings)) return [];
    return teaching.relatedTeachings.filter((item) => Boolean(item?._id && item?.slug));
  }, [teaching?.relatedTeachings]);

  const heroImageProps = useMemo(() => {
    if (!teaching?.imageUrl) return null;
    return buildResponsiveImageProps(teaching.imageUrl, {
      widths: [480, 768, 1200],
      fit: 'max',
      sizes: '(max-width: 896px) calc(100vw - 2rem), 896px',
      alt: getImageAlt(teaching.imageUrl, teaching.title || 'Teaching post'),
      quality: 85,
      priority: true,
    });
  }, [teaching?.imageUrl, teaching?.title]);

  if (state.status === DATA_STATUS.LOADING) {
    return (
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8">
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-gray-200 bg-slate-50 px-6 py-16 text-center text-gray-600"
        >
          Loading teaching...
        </div>
      </div>
    );
  }

  if (state.status === DATA_STATUS.ERROR) {
    return (
      <div className="mx-auto max-w-2xl px-4 pb-16 pt-16 sm:px-6 lg:px-8">
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-white px-6 py-12 text-center shadow-sm"
        >
          <h1 className="text-2xl font-bold text-gray-900">Unable to load teaching</h1>
          <p className="mt-3 text-sm text-red-800">{state.errorMessage}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="inline-flex min-h-[44px] items-center rounded-md border border-gray-300 bg-white px-5 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Try again
            </button>
            <Link
              to="/teachings"
              className="inline-flex min-h-[44px] items-center rounded-md bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              All Teachings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (state.status === 'not_found' || !teaching) {
    return (
      <div className="mx-auto max-w-2xl px-4 pb-16 pt-16 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-gray-200 bg-white px-6 py-14 text-center shadow-sm">
          <BookOpen className="mx-auto mb-4 h-12 w-12 text-gray-300" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            Teaching Not Found
          </h1>
          <p className="mt-3 text-base text-gray-600">
            This teaching may have been moved, removed, or is not currently published.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/teachings"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to all teachings
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center rounded-md border border-gray-300 bg-white px-5 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Go home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const authorName = typeof teaching.author === 'string' ? teaching.author.trim() : '';
  const excerpt = typeof teaching.description === 'string' ? teaching.description.trim() : '';

  return (
    <article className="mx-auto max-w-4xl overflow-x-clip px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <div className="mb-6">
        <Link
          to="/teachings"
          className="inline-flex min-h-[44px] items-center gap-2 rounded text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to all teachings
        </Link>
      </div>

      <header className="mb-8">
        {teaching.category && (
          <div className="mb-3">
            <Link
              to={`/teachings?category=${encodeURIComponent(teaching.category)}`}
              className="inline-flex min-h-[32px] items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              {teaching.category}
            </Link>
          </div>
        )}

        <h1 className="break-words text-3xl font-bold leading-tight tracking-tight text-gray-900 sm:text-4xl">
          {teaching.title}
        </h1>

        {excerpt && (
          <p className="mt-4 max-w-[68ch] break-words text-lg leading-relaxed text-gray-600">
            {excerpt}
          </p>
        )}

        {(formattedDate || authorName) && (
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-600">
            {formattedDate && (
              <time dateTime={teaching.publishedAt}>{formattedDate}</time>
            )}
            {formattedDate && authorName && <span aria-hidden="true">•</span>}
            {authorName && <span>By {authorName}</span>}
          </div>
        )}

        {tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Link
                key={tag}
                to={`/teachings?tag=${encodeURIComponent(tag)}`}
                className="inline-flex min-h-[32px] items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}
      </header>

      {heroImageProps && (
        <figure className="mb-10">
          <div className="overflow-hidden rounded-xl bg-slate-100 shadow-sm">
            <img
              src={heroImageProps.src}
              srcSet={heroImageProps.srcSet}
              sizes={heroImageProps.sizes}
              alt={heroImageProps.alt}
              width={heroImageProps.width}
              height={heroImageProps.height}
              loading="eager"
              decoding="async"
              className="h-auto w-full object-cover"
            />
          </div>
        </figure>
      )}

      <div className="mx-auto max-w-[68ch]">
        {hasValidVideo && (
          <YouTubeEmbed
            videoUrl={teaching.videoUrl}
            videoTitle={teaching.videoTitle}
            videoDescription={teaching.videoDescription}
            fallbackTitle={teaching.title}
          />
        )}

        <div className="mt-8">
          {hasPortableTextBody ? (
            <TeachingPortableText value={teaching.body} />
          ) : legacyParagraphs.length > 0 ? (
            <div>
              {legacyParagraphs.map((paragraph, index) => (
                <p
                  key={index}
                  className="mb-5 whitespace-pre-line break-words text-[1.0625rem] leading-[1.75] text-gray-800"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          ) : !hasValidVideo ? (
            <p className="rounded-lg border border-gray-200 bg-slate-50 px-5 py-6 text-center text-sm text-gray-600">
              Written content for this teaching has not been published yet.
            </p>
          ) : null}
        </div>

        {relatedVerses.length > 0 && (
          <section
            aria-labelledby="related-verses-heading"
            className="mt-12 rounded-xl border border-indigo-100 bg-gradient-to-r from-blue-50/70 via-indigo-50/60 to-purple-50/60 p-5 sm:p-6"
          >
            <h2
              id="related-verses-heading"
              className="flex items-center gap-2 text-lg font-semibold text-gray-900"
            >
              <BookOpen className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              Related Bible Verses
            </h2>
            <ul className="mt-4 space-y-3">
              {relatedVerses.map((verse) => (
                <li
                  key={verse.key}
                  className="rounded-lg bg-white/90 px-4 py-3 shadow-sm"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold text-gray-900">{verse.label}</span>
                    {verse.translation && (
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                        {verse.translation}
                      </span>
                    )}
                  </div>
                  {verse.note && (
                    <p className="mt-1 text-sm leading-relaxed text-gray-600">
                      {verse.note}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {relatedTeachings.length > 0 && (
        <section
          aria-labelledby="related-teachings-heading"
          className="mt-14 border-t border-gray-200 pt-10"
        >
          <h2
            id="related-teachings-heading"
            className="mb-6 text-2xl font-bold text-gray-900"
          >
            Related Teachings
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {relatedTeachings.map((related) => (
              <TeachingCard
                key={related._id}
                teaching={related}
                variant="listing"
                headingLevel="h3"
              />
            ))}
          </div>
        </section>
      )}

      <div className="mt-12 border-t border-gray-200 pt-8">
        <Link
          to="/teachings"
          className="inline-flex min-h-[44px] items-center gap-2 rounded text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to all teachings
        </Link>
      </div>
    </article>
  );
}
