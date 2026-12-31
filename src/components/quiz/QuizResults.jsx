import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatBibleReference } from '../../lib/sanity';

export default function QuizResults({
  quizTitle,
  attemptQuestions = [],
  serverResult,
  timedOut = false,
  onRetake,
  headingRef,
}) {
  if (!serverResult) return null;

  const resultItems = Array.isArray(serverResult.results) ? serverResult.results : [];
  const resultByQuestionId = new Map();
  for (const item of resultItems) {
    if (item?.questionId) {
      resultByQuestionId.set(item.questionId, item);
    }
  }

  const score = Number.isInteger(serverResult.score) ? serverResult.score : 0;
  const totalQuestions = Number.isInteger(serverResult.totalQuestions)
    ? serverResult.totalQuestions
    : attemptQuestions.length;
  const percentage =
    Number.isInteger(serverResult.percentage) && serverResult.percentage >= 0
      ? serverResult.percentage
      : totalQuestions > 0
        ? Math.round((score / totalQuestions) * 100)
        : 0;

  return (
    <section aria-labelledby="quiz-results-heading" className="space-y-6">
      <div className="rounded-xl bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 p-6 text-center shadow-sm sm:p-8">
        <h2
          id="quiz-results-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold text-gray-900 focus:outline-none sm:text-3xl"
        >
          Quiz Results
        </h2>
        {quizTitle && <p className="mt-1 text-sm text-gray-600">{quizTitle}</p>}

        {timedOut && (
          <div
            role="status"
            className="mx-auto mt-4 flex max-w-md items-center justify-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-950"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>Time&apos;s up! Your answers were submitted automatically.</span>
          </div>
        )}

        <div className="mx-auto mt-5 max-w-sm rounded-lg border border-indigo-100 bg-white px-6 py-5 shadow-sm">
          <p className="text-sm font-medium uppercase tracking-wide text-gray-600">
            Your Score
          </p>
          <p className="mt-1 text-4xl font-bold text-indigo-700">
            {score} <span className="text-2xl font-semibold text-gray-500">/ {totalQuestions}</span>
          </p>
          <p className="mt-1 text-sm font-medium text-gray-700">{percentage}% correct</p>
        </div>

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry Quiz
          </button>
          <Link
            to="/quizzes"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-gray-300 bg-white px-6 py-2.5 text-sm font-semibold text-gray-800 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            Browse all quizzes
          </Link>
        </div>
      </div>

      <div className="space-y-5">
        <h3 className="text-lg font-semibold text-gray-900">Answer Review</h3>

        {attemptQuestions.map((question, index) => {
          const item = resultByQuestionId.get(question.questionId);
          const isCorrect = Boolean(item?.isCorrect);
          const selectedOptionId = item?.selectedOptionId ?? null;
          const correctOptionId = item?.correctOptionId ?? null;
          const isUnanswered = selectedOptionId === null;

          const optionTextById = new Map();
          for (const option of question.options || []) {
            optionTextById.set(option.optionId, option.text);
          }

          const selectedText = selectedOptionId
            ? optionTextById.get(selectedOptionId) || item?.selectedOptionText || selectedOptionId
            : '';
          const correctText = correctOptionId
            ? optionTextById.get(correctOptionId) || item?.correctOptionText || correctOptionId
            : '';

          const formattedReference = item?.scriptureReference
            ? formatBibleReference(item.scriptureReference)
            : '';
          const referenceTranslation = item?.scriptureReference?.translation?.trim() || '';

          return (
            <article
              key={question.questionId}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-gray-600">
                  Question {index + 1} of {attemptQuestions.length}
                </span>

                {isCorrect ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Correct
                  </span>
                ) : isUnanswered ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Unanswered
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-800">
                    <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Incorrect
                  </span>
                )}
              </div>

              <h4 className="mb-4 break-words text-base font-semibold leading-snug text-gray-900 sm:text-lg">
                {question.prompt}
              </h4>

              <ul className="space-y-2.5" aria-label={`Options for question ${index + 1}`}>
                {question.options.map((option) => {
                  const isThisCorrect = option.optionId === correctOptionId;
                  const isThisSelected = option.optionId === selectedOptionId;

                  let rowStyle = 'border-gray-200 bg-gray-50 text-gray-800';
                  let IconComponent = null;
                  let iconClass = '';
                  let tagText = '';

                  if (isThisCorrect && isThisSelected) {
                    rowStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                    IconComponent = CheckCircle2;
                    iconClass = 'text-emerald-700';
                    tagText = 'Your answer • Correct answer';
                  } else if (isThisCorrect) {
                    rowStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                    IconComponent = CheckCircle2;
                    iconClass = 'text-emerald-700';
                    tagText = 'Correct answer';
                  } else if (isThisSelected) {
                    rowStyle = 'border-red-500 bg-red-50 text-red-950';
                    IconComponent = XCircle;
                    iconClass = 'text-red-700';
                    tagText = 'Your answer';
                  }

                  return (
                    <li
                      key={option.optionId}
                      className={`flex flex-col gap-1.5 rounded-lg border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between ${rowStyle}`}
                    >
                      <div className="flex items-start gap-2.5">
                        {IconComponent ? (
                          <IconComponent
                            className={`mt-0.5 h-4 w-4 shrink-0 ${iconClass}`}
                            aria-hidden="true"
                          />
                        ) : (
                          <span
                            className="mt-0.5 inline-block h-4 w-4 shrink-0 rounded-full border border-gray-300 bg-white"
                            aria-hidden="true"
                          />
                        )}
                        <span className="break-words">{option.text}</span>
                      </div>
                      {tagText && (
                        <span className="shrink-0 pl-6 text-xs font-semibold sm:pl-2">
                          {tagText}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>

              <dl className="mt-4 grid grid-cols-1 gap-2 rounded-lg border border-gray-100 bg-slate-50 p-3.5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-medium text-gray-600">Your answer</dt>
                  <dd className="mt-0.5 break-words font-medium text-gray-900">
                    {isUnanswered ? 'No answer selected' : selectedText}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-gray-600">Correct answer</dt>
                  <dd className="mt-0.5 break-words font-medium text-emerald-900">
                    {correctText}
                  </dd>
                </div>
              </dl>

              {(item?.explanation || formattedReference) && (
                <div className="mt-4 rounded-lg border border-indigo-100 bg-indigo-50/60 p-4 text-sm leading-relaxed text-gray-800">
                  {item?.explanation && (
                    <>
                      <p className="font-semibold text-indigo-900">Explanation</p>
                      <p className="mt-1 break-words">{item.explanation}</p>
                    </>
                  )}
                  {formattedReference && (
                    <p
                      className={`${item?.explanation ? 'mt-2 ' : ''}inline-flex items-center gap-1.5 text-xs font-medium text-indigo-800`}
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Related scripture: {formattedReference}
                        {referenceTranslation ? ` (${referenceTranslation})` : ''}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
        <button
          type="button"
          onClick={onRetake}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Retry Quiz
        </button>
        <Link
          to="/quizzes"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-gray-300 bg-white px-6 py-2.5 text-sm font-semibold text-gray-800 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          Browse all quizzes
        </Link>
      </div>
    </section>
  );
}
