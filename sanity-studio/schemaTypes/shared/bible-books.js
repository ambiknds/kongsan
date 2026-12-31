/**
 * Canonical English book list (66 books) for consistent Bible references.
 * Values are stable kebab-case identifiers; titles are editor-friendly display names.
 */
export const BIBLE_BOOKS = [
  {order: 1, value: 'genesis', title: 'Genesis'},
  {order: 2, value: 'exodus', title: 'Exodus'},
  {order: 3, value: 'leviticus', title: 'Leviticus'},
  {order: 4, value: 'numbers', title: 'Numbers'},
  {order: 5, value: 'deuteronomy', title: 'Deuteronomy'},
  {order: 6, value: 'joshua', title: 'Joshua'},
  {order: 7, value: 'judges', title: 'Judges'},
  {order: 8, value: 'ruth', title: 'Ruth'},
  {order: 9, value: '1-samuel', title: '1 Samuel'},
  {order: 10, value: '2-samuel', title: '2 Samuel'},
  {order: 11, value: '1-kings', title: '1 Kings'},
  {order: 12, value: '2-kings', title: '2 Kings'},
  {order: 13, value: '1-chronicles', title: '1 Chronicles'},
  {order: 14, value: '2-chronicles', title: '2 Chronicles'},
  {order: 15, value: 'ezra', title: 'Ezra'},
  {order: 16, value: 'nehemiah', title: 'Nehemiah'},
  {order: 17, value: 'esther', title: 'Esther'},
  {order: 18, value: 'job', title: 'Job'},
  {order: 19, value: 'psalms', title: 'Psalms'},
  {order: 20, value: 'proverbs', title: 'Proverbs'},
  {order: 21, value: 'ecclesiastes', title: 'Ecclesiastes'},
  {order: 22, value: 'song-of-solomon', title: 'Song of Solomon'},
  {order: 23, value: 'isaiah', title: 'Isaiah'},
  {order: 24, value: 'jeremiah', title: 'Jeremiah'},
  {order: 25, value: 'lamentations', title: 'Lamentations'},
  {order: 26, value: 'ezekiel', title: 'Ezekiel'},
  {order: 27, value: 'daniel', title: 'Daniel'},
  {order: 28, value: 'hosea', title: 'Hosea'},
  {order: 29, value: 'joel', title: 'Joel'},
  {order: 30, value: 'amos', title: 'Amos'},
  {order: 31, value: 'obadiah', title: 'Obadiah'},
  {order: 32, value: 'jonah', title: 'Jonah'},
  {order: 33, value: 'micah', title: 'Micah'},
  {order: 34, value: 'nahum', title: 'Nahum'},
  {order: 35, value: 'habakkuk', title: 'Habakkuk'},
  {order: 36, value: 'zephaniah', title: 'Zephaniah'},
  {order: 37, value: 'haggai', title: 'Haggai'},
  {order: 38, value: 'zechariah', title: 'Zechariah'},
  {order: 39, value: 'malachi', title: 'Malachi'},
  {order: 40, value: 'matthew', title: 'Matthew'},
  {order: 41, value: 'mark', title: 'Mark'},
  {order: 42, value: 'luke', title: 'Luke'},
  {order: 43, value: 'john', title: 'John'},
  {order: 44, value: 'acts', title: 'Acts'},
  {order: 45, value: 'romans', title: 'Romans'},
  {order: 46, value: '1-corinthians', title: '1 Corinthians'},
  {order: 47, value: '2-corinthians', title: '2 Corinthians'},
  {order: 48, value: 'galatians', title: 'Galatians'},
  {order: 49, value: 'ephesians', title: 'Ephesians'},
  {order: 50, value: 'philippians', title: 'Philippians'},
  {order: 51, value: 'colossians', title: 'Colossians'},
  {order: 52, value: '1-thessalonians', title: '1 Thessalonians'},
  {order: 53, value: '2-thessalonians', title: '2 Thessalonians'},
  {order: 54, value: '1-timothy', title: '1 Timothy'},
  {order: 55, value: '2-timothy', title: '2 Timothy'},
  {order: 56, value: 'titus', title: 'Titus'},
  {order: 57, value: 'philemon', title: 'Philemon'},
  {order: 58, value: 'hebrews', title: 'Hebrews'},
  {order: 59, value: 'james', title: 'James'},
  {order: 60, value: '1-peter', title: '1 Peter'},
  {order: 61, value: '2-peter', title: '2 Peter'},
  {order: 62, value: '1-john', title: '1 John'},
  {order: 63, value: '2-john', title: '2 John'},
  {order: 64, value: '3-john', title: '3 John'},
  {order: 65, value: 'jude', title: 'Jude'},
  {order: 66, value: 'revelation', title: 'Revelation'},
]

export const BIBLE_BOOK_OPTIONS = BIBLE_BOOKS.map(({title, value}) => ({title, value}))

const BOOK_TITLE_BY_VALUE = new Map(BIBLE_BOOKS.map(({value, title}) => [value, title]))

export function getBibleBookTitle(value) {
  if (!value) return 'Unknown book'
  return BOOK_TITLE_BY_VALUE.get(value) || value
}

export function formatBibleReference({book, chapter, verses}) {
  if (!book && !chapter && !verses) return 'Incomplete Bible reference'
  const bookTitle = getBibleBookTitle(book)
  if (!chapter) return bookTitle
  if (!verses) return `${bookTitle} ${chapter}`
  return `${bookTitle} ${chapter}:${verses}`
}
