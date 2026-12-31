import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  HelpCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QuizResults from '../components/quiz/QuizResults';
import {
  QUIZ_DURATION_SECONDS,
  QUIZ_QUESTIONS_PER_ATTEMPT,
  QUIZ_STATUS,
  fetchQuizBySlugFromApi,
  formatAttemptCount,
  formatDurationLabel,
  formatQuizDifficulty,
  formatTimer,
  resolveQuizImageProps,
  submitQuizAnswersToApi,
} from '../lib/quiz-api';
import { buildQuizAttempt } from '../lib/quiz-shuffle';
import { applyPageSeo, buildQuizSeoData, resetPageSeo } from '../lib/seo';

const STALE_QUIZ_ERROR_CODES = new Set([
  'UNKNOWN_QUESTION_ID',
  'INVALID_OPTION_ID',
  'INVALID_ATTEMPT_SIZE',
  'QUIZ_NOT_FOUND',
  'MALFORMED_QUIZ',
]);

export default function Quiz() {
  const { slug } = useParams();

  const [loadStatus, setLoadStatus] = useState(QUIZ_STATUS.LOADING);
  const [quiz, setQuiz] = useState(null);
  const [loadErrorMessage, setLoadErrorMessage] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  // Per-attempt ephemeral state (in-memory only; never stored in browser storage)
  const [attemptQuestions, setAttemptQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersByQuestionId, setAnswersByQuestionId] = useState({});
  const [validationMissingIds, setValidationMissingIds] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(QUIZ_DURATION_SECONDS);
  const [didTimeOut, setDidTimeOut] = useState(false);
  const [lowTimeAnnouncement, setLowTimeAnnouncement] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [serverResult, setServerResult] = useState(null);

  const submitAbortRef = useRef(null);
  const questionHeadingRef = useRef(null);
  const resultsHeadingRef = useRef(null);
  const deadlineRef = useRef(null);
  const autoSubmittedRef = useRef(false);
  const announcedLowTimeRef = useRef(false);
  const seenQuestionIdsRef = useRef(new Set());
  const latestStateRef = useRef({
    quiz: null,
    attemptQuestions: [],
    answersByQuestionId: {},
  });

  latestStateRef.current = {
    quiz,
    attemptQuestions,
    answersByQuestionId,
  };

  const startFreshAttempt = useCallback((sourceQuestions, previousQuestions = null) => {
    if (!Array.isArray(sourceQuestions) || sourceQuestions.length === 0) {
      setAttemptQuestions([]);
      return;
    }

    if (seenQuestionIdsRef.current.size >= sourceQuestions.length) {
      seenQuestionIdsRef.current = new Set();
    }

    const nextAttempt = buildQuizAttempt(sourceQuestions, {
      maxQuestions: QUIZ_QUESTIONS_PER_ATTEMPT,
      previousQuestions,
      seenQuestionIds: seenQuestionIdsRef.current,
    });

    for (const q of nextAttempt) {
      seenQuestionIdsRef.current.add(q.questionId);
    }

    deadlineRef.current = Date.now() + QUIZ_DURATION_SECONDS * 1000;
    autoSubmittedRef.current = false;
    announcedLowTimeRef.current = false;

    setAttemptQuestions(nextAttempt);
    setCurrentIndex(0);
    setAnswersByQuestionId({});
    setValidationMissingIds([]);
    setSecondsLeft(QUIZ_DURATION_SECONDS);
    setDidTimeOut(false);
    setLowTimeAnnouncement('');
    setIsSubmitting(false);
    setSubmitError(null);
    setServerResult(null);
  }, []);

  const executeSubmit = useCallback(async ({ allowPartial = false, wasTimedOut = false } = {}) => {
    const {
      quiz: activeQuiz,
      attemptQuestions: activeQuestions,
      answersByQuestionId: activeAnswers,
    } = latestStateRef.current;

    if (!activeQuiz || activeQuestions.length === 0) return;

    if (!allowPartial) {
      const missingIds = activeQuestions
        .filter((question) => !activeAnswers[question.questionId])
        .map((question) => question.questionId);

      if (missingIds.length > 0) {
        setValidationMissingIds(missingIds);
        setSubmitError(null);
        return;
      }
    }

    setValidationMissingIds([]);
    setSubmitError(null);
    setIsSubmitting(true);
    if (wasTimedOut) {
      setDidTimeOut(true);
    }

    submitAbortRef.current?.abort();
    const controller = new AbortController();
    submitAbortRef.current = controller;

    const result = await submitQuizAnswersToApi({
      slug: activeQuiz.slug,
      attemptQuestionIds: activeQuestions.map((question) => question.questionId),
      answersByQuestionId: activeAnswers,
      signal: controller.signal,
    });

    if (controller.signal.aborted || result.error?.code === 'ABORTED') {
      return;
    }

    setIsSubmitting(false);

    if (!result.ok) {
      setSubmitError(result.error);
      return;
    }

    deadlineRef.current = null;
    setServerResult(result.data);
    window.requestAnimationFrame(() => {
      resultsHeadingRef.current?.focus();
      resultsHeadingRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
    });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    submitAbortRef.current?.abort();
    seenQuestionIdsRef.current = new Set();
    deadlineRef.current = null;
    autoSubmittedRef.current = false;
    announcedLowTimeRef.current = false;

    setLoadStatus(QUIZ_STATUS.LOADING);
    setQuiz(null);
    setLoadErrorMessage('');
    setAttemptQuestions([]);
    setCurrentIndex(0);
    setAnswersByQuestionId({});
    setValidationMissingIds([]);
    setSecondsLeft(QUIZ_DURATION_SECONDS);
    setDidTimeOut(false);
    setLowTimeAnnouncement('');
    setIsSubmitting(false);
    setSubmitError(null);
    setServerResult(null);

    fetchQuizBySlugFromApi(slug, { signal: controller.signal }).then((result) => {
      if (controller.signal.aborted || result.error?.code === 'ABORTED') {
        return;
      }

      if (result.status === QUIZ_STATUS.UNCONFIGURED) {
        setLoadErrorMessage(
          result.error?.message || 'Quizzes are being set up and will be available soon.'
        );
        setLoadStatus(QUIZ_STATUS.UNCONFIGURED);
        applyPageSeo({
          title: 'Bible Quiz',
          description: 'Quizzes are being set up and will be available soon.',
          noindex: true,
        });
        return;
      }

      if (result.status === QUIZ_STATUS.ERROR) {
        setLoadErrorMessage(
          result.error?.message || 'Unable to load this quiz right now. Please try again.'
        );
        setLoadStatus(QUIZ_STATUS.ERROR);
        applyPageSeo({
          title: 'Bible Quiz',
          description: 'Unable to load the requested Bible quiz.',
          noindex: true,
        });
        return;
      }

      if (result.status === QUIZ_STATUS.EMPTY || !result.data) {
        setLoadStatus(QUIZ_STATUS.EMPTY);
        applyPageSeo(buildQuizSeoData(null));
        return;
      }

      setQuiz(result.data);
      startFreshAttempt(result.data.questions, null);
      setLoadStatus(QUIZ_STATUS.SUCCESS);
      applyPageSeo(buildQuizSeoData(result.data));
    });

    return () => {
      controller.abort();
      submitAbortRef.current?.abort();
      resetPageSeo();
    };
  }, [slug, reloadNonce, startFreshAttempt]);

  // Deadline-based 2-minute countdown timer (drift-free, zero stale closure)
  useEffect(() => {
    if (
      loadStatus !== QUIZ_STATUS.SUCCESS ||
      attemptQuestions.length === 0 ||
      serverResult ||
      isSubmitting ||
      didTimeOut
    ) {
      return undefined;
    }

    if (!deadlineRef.current) {
      deadlineRef.current = Date.now() + QUIZ_DURATION_SECONDS * 1000;
    }

    const tick = () => {
      if (!deadlineRef.current || autoSubmittedRef.current) return;
      const remaining = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setSecondsLeft((prev) => (prev === remaining ? prev : remaining));

      if (remaining > 0 && remaining <= 30 && !announcedLowTimeRef.current) {
        announcedLowTimeRef.current = true;
        setLowTimeAnnouncement(`${remaining} seconds remaining.`);
      }

      if (remaining === 0) {
        autoSubmittedRef.current = true;
        window.clearInterval(intervalId);
        executeSubmit({ allowPartial: true, wasTimedOut: true });
      }
    };

    const intervalId = window.setInterval(tick, 250);
    tick();

    return () => {
      window.clearInterval(intervalId);
    };
  }, [loadStatus, attemptQuestions.length, serverResult, isSubmitting, didTimeOut, executeSubmit]);

  const jumpToQuestion = (index) => {
    if (index < 0 || index >= attemptQuestions.length) return;
    setCurrentIndex(index);
    window.requestAnimationFrame(() => {
      questionHeadingRef.current?.focus();
    });
  };

  const handleSelectOption = (questionId, optionId) => {
    if (isSubmitting || serverResult || didTimeOut) return;
    setAnswersByQuestionId((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
    setValidationMissingIds((prev) => prev.filter((id) => id !== questionId));
    setSubmitError(null);
  };

  const handleSubmitQuiz = (event) => {
    event?.preventDefault();
    if (!quiz || isSubmitting || serverResult) return;
    executeSubmit({ allowPartial: didTimeOut, wasTimedOut: didTimeOut });
  };

  const handleRetryQuiz = () => {
    if (!quiz) return;
    submitAbortRef.current?.abort();
    startFreshAttempt(quiz.questions, attemptQuestions);
    window.requestAnimationFrame(() => {
      questionHeadingRef.current?.focus();
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  };

  if (loadStatus === QUIZ_STATUS.LOADING) {
    return (
      <div className="min-h-[calc(100vh-8rem)] bg-gradient-to-b from-slate-50 via-white to-white px-4 py-12 sm:px-6 lg:px-8">
        <div
          role="status"
          aria-live="polite"
          className="mx-auto max-w-2xl rounded-xl border border-gray-200 bg-white px-6 py-14 text-center text-gray-600 shadow-sm"
        >
          Loading quiz...
        </div>
      </div>
    );
  }

  if (loadStatus === QUIZ_STATUS.UNCONFIGURED) {
    return (
      <div className="min-h-[calc(100vh-8rem)] bg-gradient-to-b from-slate-50 via-white to-white px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl rounded-xl border border-indigo-100 bg-white px-6 py-14 text-center shadow-sm">
          <HelpCircle className="mx-auto mb-4 h-12 w-12 text-indigo-300" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-gray-900">Quizzes coming soon</h1>
          <p className="mt-2 text-sm text-gray-600">{loadErrorMessage}</p>
          <Link
            to="/quizzes"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to quizzes
          </Link>
        </div>
      </div>
    );
  }

  if (loadStatus === QUIZ_STATUS.ERROR) {
    return (
      <div className="min-h-[calc(100vh-8rem)] bg-gradient-to-b from-slate-50 via-white to-white px-4 py-12 sm:px-6 lg:px-8">
        <div
          role="alert"
          className="mx-auto max-w-xl rounded-xl border border-red-200 bg-white px-6 py-10 text-center shadow-sm"
        >
          <h1 className="text-xl font-bold text-gray-900">Unable to load quiz</h1>
          <p className="mt-2 text-sm text-red-800">{loadErrorMessage}</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Try again
            </button>
            <Link
              to="/quizzes"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Back to quizzes
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loadStatus === QUIZ_STATUS.EMPTY || !quiz || attemptQuestions.length === 0) {
    return (
      <div className="min-h-[calc(100vh-8rem)] bg-gradient-to-b from-slate-50 via-white to-white px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl rounded-xl border border-gray-200 bg-white px-6 py-14 text-center shadow-sm">
          <HelpCircle className="mx-auto mb-4 h-12 w-12 text-gray-300" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-gray-900">Quiz Not Found</h1>
          <p className="mt-2 text-sm text-gray-600">
            This quiz could not be found or is not currently published.
          </p>
          <Link
            to="/quizzes"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Browse all quizzes
          </Link>
        </div>
      </div>
    );
  }

  const totalQuestions = attemptQuestions.length;
  const answeredCount = attemptQuestions.filter((q) =>
    Boolean(answersByQuestionId[q.questionId])
  ).length;
  const currentQuestion = attemptQuestions[currentIndex] || attemptQuestions[0];
  const selectedOptionForCurrent = answersByQuestionId[currentQuestion.questionId] || '';
  const progressPercent = Math.round(((currentIndex + 1) / totalQuestions) * 100);
  const timePercent = Math.round((secondsLeft / QUIZ_DURATION_SECONDS) * 100);
  const isTimeLow = secondsLeft <= 30;
  const difficultyLabel = formatQuizDifficulty(quiz.difficulty);
  const heroImageProps = resolveQuizImageProps(quiz.image, quiz.title, {
    widths: [480, 768, 1200],
    aspectRatio: 2,
    sizes: '(max-width: 768px) calc(100vw - 2rem), 768px',
    quality: 82,
    priority: true,
  });

  const missingQuestionNumbers = validationMissingIds
    .map((id) => ({
      questionId: id,
      index: attemptQuestions.findIndex((q) => q.questionId === id),
    }))
    .filter((entry) => entry.index >= 0)
    .sort((a, b) => a.index - b.index);

  const isLastQuestion = currentIndex === totalQuestions - 1;
  const canSubmitNeedsReload = Boolean(
    submitError?.code && STALE_QUIZ_ERROR_CODES.has(submitError.code)
  );

  return (
    <div className="min-h-[calc(100vh-8rem)] overflow-x-clip bg-gradient-to-b from-slate-50 via-white to-white pb-16 pt-8 sm:pt-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            to="/quizzes"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md text-sm font-medium text-indigo-700 hover:text-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All quizzes
          </Link>
        </div>

        <header className="mb-8 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          {heroImageProps && (
            <div className="aspect-[2/1] w-full bg-slate-100">
              <img
                src={heroImageProps.src}
                srcSet={heroImageProps.srcSet}
                sizes={heroImageProps.sizes}
                alt={heroImageProps.alt}
                width={heroImageProps.width}
                height={heroImageProps.height}
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          )}
          <div className="p-5 sm:p-6">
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
              <span className="text-gray-600">{formatAttemptCount(quiz.questionCount)}</span>
              <span className="inline-flex items-center gap-1 text-gray-600">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDurationLabel(QUIZ_DURATION_SECONDS)} limit
              </span>
            </div>
            <h1 className="break-words text-2xl font-bold text-gray-900 sm:text-3xl">
              {quiz.title}
            </h1>
            {quiz.description && (
              <p className="mt-2 break-words text-sm leading-relaxed text-gray-600 sm:text-base">
                {quiz.description}
              </p>
            )}
            {!serverResult && (
              <p className="mt-3 text-xs text-gray-600">
                Each attempt draws {totalQuestions}{' '}
                {totalQuestions === 1 ? 'shuffled question' : 'shuffled questions'} with a{' '}
                {formatDurationLabel(QUIZ_DURATION_SECONDS)} timer. Answers are submitted
                automatically when time expires.
              </p>
            )}
          </div>
        </header>

        {serverResult ? (
          <QuizResults
            quizTitle={quiz.title}
            attemptQuestions={attemptQuestions}
            serverResult={serverResult}
            timedOut={didTimeOut}
            onRetake={handleRetryQuiz}
            headingRef={resultsHeadingRef}
          />
        ) : (
          <form onSubmit={handleSubmitQuiz} noValidate className="space-y-6">
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-medium text-gray-900">
                    Question {currentIndex + 1} of {totalQuestions}
                  </span>
                  <span className="text-gray-600">
                    Answered {answeredCount} of {totalQuestions}
                  </span>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold tabular-nums ${isTimeLow
                    ? 'border-red-300 bg-red-50 text-red-800'
                    : 'border-indigo-200 bg-indigo-50 text-indigo-800'
                    }`}
                  aria-label={`Time remaining ${formatTimer(secondsLeft)}`}
                >
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span aria-live="off">{formatTimer(secondsLeft)}</span>
                  {isTimeLow && <span className="sr-only">Time running low</span>}
                </div>
              </div>

              {lowTimeAnnouncement && (
                <p role="status" aria-live="polite" className="sr-only">
                  {lowTimeAnnouncement}
                </p>
              )}

              <div className="space-y-2">
                <div
                  role="progressbar"
                  aria-label="Question progress"
                  aria-valuenow={currentIndex + 1}
                  aria-valuemin={1}
                  aria-valuemax={totalQuestions}
                  className="h-2 w-full overflow-hidden rounded-full bg-gray-200"
                >
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div
                  role="progressbar"
                  aria-label="Time remaining progress"
                  aria-valuenow={secondsLeft}
                  aria-valuemin={0}
                  aria-valuemax={QUIZ_DURATION_SECONDS}
                  className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100"
                >
                  <div
                    className={`h-full rounded-full ${isTimeLow ? 'bg-red-600' : 'bg-blue-500'}`}
                    style={{ width: `${timePercent}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <nav
                  aria-label="Jump to question"
                  className="flex flex-wrap gap-2"
                >
                  {attemptQuestions.map((question, idx) => {
                    const isAnswered = Boolean(answersByQuestionId[question.questionId]);
                    const isCurrent = idx === currentIndex;
                    const isMissing = validationMissingIds.includes(question.questionId);

                    let buttonClasses =
                      'border-gray-300 bg-white text-gray-700 hover:bg-gray-50';
                    if (isCurrent) {
                      buttonClasses = 'border-indigo-600 bg-indigo-600 text-white';
                    } else if (isMissing) {
                      buttonClasses =
                        'border-amber-500 bg-amber-50 text-amber-900 hover:bg-amber-100';
                    } else if (isAnswered) {
                      buttonClasses =
                        'border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100';
                    }

                    return (
                      <button
                        key={question.questionId}
                        type="button"
                        onClick={() => jumpToQuestion(idx)}
                        aria-current={isCurrent ? 'step' : undefined}
                        aria-label={`Question ${idx + 1}${isAnswered
                          ? ', answered'
                          : isMissing
                            ? ', unanswered, missing answer'
                            : ', unanswered'
                          }`}
                        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg border px-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 ${buttonClasses}`}
                      >
                        <span>{idx + 1}</span>
                        {isAnswered && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
                        {!isAnswered && isMissing && (
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </nav>

                <button
                  type="button"
                  onClick={handleRetryQuiz}
                  disabled={isSubmitting}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry Quiz
                </button>
              </div>
            </div>

            {missingQuestionNumbers.length > 0 && (
              <div
                role="alert"
                className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">
                      Please answer all questions before submitting ({missingQuestionNumbers.length}{' '}
                      remaining).
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {missingQuestionNumbers.map((entry) => (
                        <button
                          key={entry.questionId}
                          type="button"
                          onClick={() => jumpToQuestion(entry.index)}
                          className="inline-flex min-h-[34px] items-center rounded-md border border-amber-400 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-600"
                        >
                          Go to Question {entry.index + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
              >
                <p className="font-semibold">Unable to submit quiz</p>
                <p className="mt-1">{submitError.message}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {didTimeOut && !canSubmitNeedsReload && (
                    <button
                      type="button"
                      onClick={() => executeSubmit({ allowPartial: true, wasTimedOut: true })}
                      className="inline-flex min-h-[44px] items-center rounded-md bg-red-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      Try submitting again
                    </button>
                  )}
                  {canSubmitNeedsReload && (
                    <button
                      type="button"
                      onClick={() => setReloadNonce((n) => n + 1)}
                      className="inline-flex min-h-[44px] items-center rounded-md border border-red-300 bg-white px-4 py-1.5 text-xs font-semibold text-red-900 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      Reload quiz
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRetryQuiz}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-red-300 bg-white px-4 py-1.5 text-xs font-semibold text-red-900 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry Quiz
                  </button>
                </div>
              </div>
            )}

            <fieldset
              disabled={isSubmitting || didTimeOut}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7"
            >
              <legend
                ref={questionHeadingRef}
                tabIndex={-1}
                className="float-left mb-5 block w-full break-words text-lg font-semibold leading-snug text-gray-900 focus:outline-none sm:text-xl"
              >
                <span className="sr-only">Question {currentIndex + 1}: </span>
                {currentQuestion.prompt}
              </legend>

              <div className="clear-both space-y-3">
                {currentQuestion.options.map((option) => {
                  const isSelected = selectedOptionForCurrent === option.optionId;
                  const inputId = `quiz-q-${currentQuestion.questionId}-opt-${option.optionId}`;

                  return (
                    <label
                      key={option.optionId}
                      htmlFor={inputId}
                      className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-lg border-2 px-4 py-3 text-sm sm:text-base ${isSelected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                        : 'border-gray-200 bg-white text-gray-800 hover:border-indigo-300 hover:bg-slate-50'
                        } focus-within:ring-2 focus-within:ring-indigo-500 focus-within:ring-offset-1`}
                    >
                      <input
                        id={inputId}
                        type="radio"
                        name={`question-${currentQuestion.questionId}`}
                        value={option.optionId}
                        checked={isSelected}
                        onChange={() =>
                          handleSelectOption(currentQuestion.questionId, option.optionId)
                        }
                        className="h-4 w-4 shrink-0 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="flex-1 break-words">{option.text}</span>
                      {isSelected && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-700">
                          <Check className="h-4 w-4" aria-hidden="true" />
                          Selected
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => jumpToQuestion(currentIndex - 1)}
                disabled={currentIndex === 0 || isSubmitting || didTimeOut}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>

              <div className="flex flex-col gap-3 sm:flex-row">
                {!isLastQuestion && !didTimeOut && (
                  <button
                    type="button"
                    onClick={() => jumpToQuestion(currentIndex + 1)}
                    disabled={isSubmitting}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Next
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}

                {(isLastQuestion || answeredCount === totalQuestions || didTimeOut) && (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting && (
                      <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
                    )}
                    {isSubmitting ? 'Submitting answers...' : 'Submit Quiz'}
                  </button>
                )}
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
