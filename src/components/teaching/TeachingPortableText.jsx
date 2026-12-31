import { PortableText } from '@portabletext/react';
import { isValidElement } from 'react';
import { Link } from 'react-router-dom';
import {
  buildResponsiveImageProps,
  formatBibleReference,
  getImageAlt,
  getSafeHref,
} from '../../lib/sanity';

function extractText(node) {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join('');
  }
  if (isValidElement(node)) {
    return extractText(node.props?.children);
  }
  return '';
}

function TeachingImageBlock({ value }) {
  const alt =
    typeof value?.alt === 'string' && value.alt.trim()
      ? value.alt.trim()
      : getImageAlt(value?.image, '');

  const imageProps = buildResponsiveImageProps(value?.image, {
    widths: [480, 768, 1200],
    fit: 'max',
    sizes: '(max-width: 768px) calc(100vw - 2rem), 720px',
    alt,
    quality: 82,
  });

  if (!imageProps) return null;

  const caption = typeof value?.caption === 'string' ? value.caption.trim() : '';
  const credit = typeof value?.credit === 'string' ? value.credit.trim() : '';

  return (
    <figure className="my-8">
      <div className="overflow-hidden rounded-xl bg-slate-100 shadow-sm">
        <img
          src={imageProps.src}
          srcSet={imageProps.srcSet}
          sizes={imageProps.sizes}
          alt={imageProps.alt}
          width={imageProps.width}
          height={imageProps.height}
          loading="lazy"
          decoding="async"
          className="h-auto w-full object-cover"
        />
      </div>
      {(caption || credit) && (
        <figcaption className="mt-2.5 text-center text-sm leading-relaxed text-gray-600">
          {caption}
          {caption && credit && <span aria-hidden="true"> • </span>}
          {credit && <span className="text-gray-600">{credit}</span>}
        </figcaption>
      )}
    </figure>
  );
}

function ScriptureQuoteBlock({ value }) {
  const text = typeof value?.text === 'string' ? value.text.trim() : '';
  if (!text) return null;

  const refLabel = formatBibleReference(value?.reference);
  const translation =
    typeof value?.reference?.translation === 'string'
      ? value.reference.translation.trim()
      : '';
  const note =
    typeof value?.reference?.note === 'string'
      ? value.reference.note.trim()
      : '';

  return (
    <figure className="my-8 rounded-r-xl border-l-4 border-indigo-500 bg-gradient-to-r from-indigo-50 via-slate-50 to-white px-5 py-4 shadow-sm sm:px-6 sm:py-5">
      <blockquote className="whitespace-pre-line break-words text-[1.0625rem] italic leading-[1.75] text-gray-800">
        {text}
      </blockquote>
      {(refLabel || translation || note) && (
        <figcaption className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-indigo-800">
          {refLabel && <span className="font-semibold">{refLabel}</span>}
          {translation && (
            <span className="rounded bg-indigo-100/80 px-1.5 py-0.5 text-xs font-medium text-indigo-800">
              {translation}
            </span>
          )}
          {note && <span className="text-gray-600">{note}</span>}
        </figcaption>
      )}
    </figure>
  );
}

function LinkAnnotation({ children, value }) {
  const safeHref = getSafeHref(value?.href);
  if (!safeHref) {
    return <span>{children}</span>;
  }

  const linkClassName =
    'break-words font-medium text-indigo-700 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 rounded-sm';

  if (safeHref.startsWith('/')) {
    return (
      <Link to={safeHref} className={linkClassName}>
        {children}
      </Link>
    );
  }

  const isWebUrl = safeHref.startsWith('http://') || safeHref.startsWith('https://');
  const openInNewTab = Boolean(value?.openInNewTab) && isWebUrl;

  return (
    <a
      href={safeHref}
      className={linkClassName}
      target={openInNewTab ? '_blank' : undefined}
      rel={openInNewTab ? 'noopener noreferrer' : isWebUrl ? 'noopener noreferrer' : undefined}
    >
      {children}
    </a>
  );
}

function BibleReferenceInlineAnnotation({ children, value }) {
  const refLabel = formatBibleReference(value?.reference);
  const translation =
    typeof value?.reference?.translation === 'string'
      ? value.reference.translation.trim()
      : '';
  const note =
    typeof value?.reference?.note === 'string'
      ? value.reference.note.trim()
      : '';

  if (!refLabel) {
    return <span className="font-medium text-indigo-900">{children}</span>;
  }

  const renderedText = extractText(children).replace(/\s+/g, ' ').trim().toLowerCase();
  const normalizedRef = refLabel.toLowerCase();
  const alreadyContainsRef = renderedText.includes(normalizedRef);

  const badgeParts = [
    alreadyContainsRef ? null : refLabel,
    translation || null,
  ].filter(Boolean);
  const badgeText = badgeParts.join(' · ');

  return (
    <span
      className="font-medium text-indigo-900 underline decoration-indigo-200 decoration-dotted underline-offset-4"
      title={note || (translation ? `${refLabel} (${translation})` : refLabel)}
    >
      {children}
      {badgeText && (
        <span className="ml-1 inline-block rounded bg-indigo-50 px-1.5 py-0.5 align-baseline text-xs font-medium text-indigo-700">
          {badgeText}
        </span>
      )}
    </span>
  );
}

/**
 * Stable module-scope Portable Text component mapping (avoids re-creating
 * renderers on every React render).
 */
const portableTextComponents = {
  block: {
    normal: ({ children }) => (
      <p className="mb-5 break-words text-[1.0625rem] leading-[1.75] text-gray-800">
        {children}
      </p>
    ),
    h1: ({ children }) => (
      <h2 className="mb-4 mt-10 break-words text-2xl font-bold leading-snug text-gray-900 sm:text-[1.75rem]">
        {children}
      </h2>
    ),
    h2: ({ children }) => (
      <h2 className="mb-4 mt-10 break-words text-2xl font-bold leading-snug text-gray-900 sm:text-[1.75rem]">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="mb-3 mt-8 break-words text-xl font-semibold leading-snug text-gray-900 sm:text-2xl">
        {children}
      </h3>
    ),
    h4: ({ children }) => (
      <h4 className="mb-3 mt-6 break-words text-lg font-semibold leading-snug text-gray-900">
        {children}
      </h4>
    ),
    blockquote: ({ children }) => (
      <blockquote className="my-6 break-words rounded-r-lg border-l-4 border-indigo-400 bg-slate-50 px-5 py-4 text-[1.0625rem] italic leading-[1.75] text-gray-700">
        {children}
      </blockquote>
    ),
  },
  list: {
    bullet: ({ children }) => (
      <ul className="mb-5 ml-6 list-disc space-y-2 text-[1.0625rem] leading-[1.75] text-gray-800">
        {children}
      </ul>
    ),
    number: ({ children }) => (
      <ol className="mb-5 ml-6 list-decimal space-y-2 text-[1.0625rem] leading-[1.75] text-gray-800">
        {children}
      </ol>
    ),
  },
  listItem: {
    bullet: ({ children }) => <li className="break-words pl-1">{children}</li>,
    number: ({ children }) => <li className="break-words pl-1">{children}</li>,
  },
  marks: {
    strong: ({ children }) => (
      <strong className="font-semibold text-gray-900">{children}</strong>
    ),
    em: ({ children }) => <em className="italic">{children}</em>,
    underline: ({ children }) => (
      <span className="underline decoration-indigo-300 underline-offset-2">
        {children}
      </span>
    ),
    code: ({ children }) => (
      <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.92em] text-gray-900">
        {children}
      </code>
    ),
    link: LinkAnnotation,
    bibleReferenceInline: BibleReferenceInlineAnnotation,
  },
  types: {
    teachingImage: TeachingImageBlock,
    scriptureQuote: ScriptureQuoteBlock,
  },
  hardBreak: () => <br />,
};

export default function TeachingPortableText({ value }) {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  return (
    <PortableText
      value={value}
      components={portableTextComponents}
      onMissingComponent={false}
    />
  );
}
