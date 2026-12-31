import { ArrowRight, Clock, HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  QUIZ_DURATION_SECONDS,
  formatAttemptCount,
  formatDurationLabel,
  formatQuizDifficulty,
  resolveQuizImageProps,
} from '../../lib/quiz-api';

export default function QuizCard({ quiz, headingLevel = 'h2' }) {
  if (!quiz || !quiz.slug) return null;

  const HeadingTag = headingLevel === 'h3' ? 'h3' : 'h2';
  const imageProps = resolveQuizImageProps(quiz.image, quiz.title, {
    widths: [400, 640, 960],
    aspectRatio: 1.5,
    sizes: '(max-width: 768px) calc(100vw - 2rem), (max-width: 1024px) 50vw, 400px',
    quality: 80,
  });

  const difficultyLabel = formatQuizDifficulty(quiz.difficulty);
  const attemptLabel = formatAttemptCount(quiz.questionCount);
  const durationLabel = formatDurationLabel(QUIZ_DURATION_SECONDS);

  return (
    <Link
      to={`/quiz/${quiz.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm hover:border-indigo-200 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
    >
      <div className="relative aspect-[3/2] w-full overflow-hidden bg-slate-100">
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
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 text-indigo-400">
            <HelpCircle className="h-12 w-12" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        {(quiz.category || difficultyLabel) && (
          <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs font-medium">
            {quiz.category && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-indigo-700">
                {quiz.category}
              </span>
            )}
            {difficultyLabel && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">
                {difficultyLabel}
              </span>
            )}
          </div>
        )}

        <HeadingTag className="break-words text-lg font-semibold leading-snug text-gray-900 group-hover:text-indigo-700">
          {quiz.title}
        </HeadingTag>

        {quiz.description && (
          <p className="mt-2 line-clamp-3 break-words text-sm leading-relaxed text-gray-600">
            {quiz.description}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-100 pt-4 text-sm">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-gray-700">
            <span>{attemptLabel}</span>
            <span aria-hidden="true" className="text-gray-400">
              •
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-gray-500" aria-hidden="true" />
              {durationLabel}
            </span>
          </div>
          <span className="inline-flex min-h-[32px] shrink-0 items-center gap-1 font-semibold text-indigo-600 group-hover:text-indigo-700">
            Take Quiz
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
