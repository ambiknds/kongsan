// Documents
import {teaching} from './documents/teaching.js'
import {dailyTeaching} from './documents/daily-teaching.js'
import {verseOfTheDay} from './documents/verse-of-the-day.js'
import {quiz} from './documents/quiz.js'

// Reusable objects
import {bibleReference} from './objects/bible-reference.js'
import {seo} from './objects/seo.js'
import {quizOption} from './objects/quiz-option.js'
import {quizQuestion} from './objects/quiz-question.js'

// Portable Text custom blocks
import {teachingImage} from './blocks/teaching-image.js'
import {scriptureQuote} from './blocks/scripture-quote.js'

/**
 * Active Kongsan schema types.
 *
 * NOTE: `bibleVerse` is intentionally NOT registered yet. Per project rules,
 * add it only after the owner confirms storing a properly licensed Bible
 * verse dataset in Sanity (translation and licensing decision pending).
 * See `sanity-studio/README.md` and `prompts/02-sanity-studio-and-schemas.md`.
 */
export const schemaTypes = [
  // Documents
  teaching,
  dailyTeaching,
  verseOfTheDay,
  quiz,
  // Objects
  bibleReference,
  seo,
  quizOption,
  quizQuestion,
  // Portable Text blocks
  teachingImage,
  scriptureQuote,
]
