import { BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  QUIZ_DURATION_SECONDS,
  formatAttemptCount,
  formatDurationLabel,
  resolveQuizImageProps,
} from '../../lib/quiz-api';

export default function FeaturedQuiz({
  status = 'empty',
  quiz = null,
  errorMessage = '',
  onRetry,
}) {
  if (status === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-lg border border-indigo-100 bg-white/90 p-8 text-center text-gray-600 shadow-sm sm:p-10"
      >
        Loading featured quiz...
      </div>
    );
  }

  if (status === 'unconfigured') {
    return (
      <div className="rounded-lg border border-indigo-100 bg-white p-8 text-center shadow-sm sm:p-10">
        <p className="text-base font-medium text-gray-800">Quizzes coming soon.</p>
        <p className="mt-1 text-sm text-gray-600">
          {errorMessage || 'Quizzes are being set up and will be available soon.'}
        </p>
        <Link
          to="/quizzes"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-md bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          Go to Quizzes
        </Link>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        className="rounded-lg border border-red-200 bg-white p-8 text-center shadow-sm sm:p-10"
      >
        <p className="text-red-800">
          {errorMessage || 'Unable to load the featured quiz right now. Please try again later.'}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[44px] items-center rounded-md border border-gray-300 bg-white px-5 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Try again
            </button>
          )}
          <Link
            to="/quizzes"
            className="inline-flex min-h-[44px] items-center rounded-md bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            Go to Quizzes
          </Link>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="rounded-lg border border-indigo-100 bg-white p-8 text-center shadow-sm sm:p-10">
        <p className="text-base font-medium text-gray-800">No quiz is published yet.</p>
        <p className="mt-1 text-sm text-gray-600">
          Check back soon for new Bible quizzes to test your knowledge.
        </p>
        <Link
          to="/quizzes"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-md bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          Go to Quizzes
        </Link>
      </div>
    );
  }

  const imageProps = resolveQuizImageProps(quiz.image, quiz.title, {
    widths: [480, 640, 960, 1200],
    aspectRatio: 1.5,
    sizes: '(max-width: 768px) calc(100vw - 4rem), 672px',
    quality: 80,
  });

  const questionLabel = formatAttemptCount(quiz.questionCount);
  const durationLabel = formatDurationLabel(QUIZ_DURATION_SECONDS);
  const quizHref = quiz.slug ? `/quiz/${quiz.slug}` : '/quizzes';

  return (
    <Link
      to={quizHref}
      className="block overflow-hidden rounded-lg bg-slate-900 shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
    >
      <div className="relative aspect-[4/3] w-full sm:aspect-[3/2]">
        {imageProps ? (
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
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-900 via-slate-800 to-purple-900"
          >
            <BookOpen className="h-24 w-24 text-white/20 sm:h-28 sm:w-28" />
          </div>
        )}
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/35 to-transparent p-5 sm:p-6">
          <h3 className="mb-2 break-words text-xl font-semibold text-white">
            {quiz.title}
          </h3>
          {quiz.description && (
            <p className="mb-2 line-clamp-2 break-words text-sm text-gray-200">
              {quiz.description}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-200">
            <span>{questionLabel}</span>
            <span aria-hidden="true">•</span>
            <span>{durationLabel}</span>
            <span aria-hidden="true">•</span>
            <span className="font-medium text-blue-300 underline-offset-2 hover:underline">
              Take Quiz
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
