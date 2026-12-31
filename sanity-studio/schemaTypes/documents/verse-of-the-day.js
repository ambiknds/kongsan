import {defineField, defineType} from 'sanity'
import {BookIcon} from '@sanity/icons/Book'
import {BIBLE_BOOK_OPTIONS, formatBibleReference} from '../shared/bible-books.js'
import {validateVerseRange} from '../shared/validation.js'

const STATUS_LABELS = {
  active: 'Active',
  scheduled: 'Scheduled / Standby',
  archived: 'Archived',
}

export const verseOfTheDay = defineType({
  name: 'verseOfTheDay',
  title: 'Verse of the Day',
  type: 'document',
  icon: BookIcon,
  groups: [
    {name: 'verse', title: 'Verse', default: true},
    {name: 'scheduling', title: 'Display & Status'},
  ],
  fields: [
    defineField({
      name: 'book',
      title: 'Bible Book',
      type: 'string',
      group: 'verse',
      options: {
        list: BIBLE_BOOK_OPTIONS,
      },
      validation: (rule) => rule.required().error('Select a Bible book.'),
    }),
    defineField({
      name: 'chapter',
      type: 'number',
      group: 'verse',
      description: 'Positive chapter number (e.g., 3).',
      validation: (rule) => rule.required().integer().positive().error('Enter a positive chapter number.'),
    }),
    defineField({
      name: 'verses',
      title: 'Verse Number or Range',
      type: 'string',
      group: 'verse',
      description: 'Single verse (e.g., 16) or inclusive range (e.g., 16-18).',
      validation: (rule) => rule.required().custom(validateVerseRange),
    }),
    defineField({
      name: 'text',
      title: 'Verse Text',
      type: 'text',
      rows: 4,
      group: 'verse',
      description:
        'Exact verse text from an owner-approved, licensed Bible translation. Do not invent verses or scrape copyrighted translations.',
      validation: (rule) => rule.required().min(5).error('Enter the verse text.'),
    }),
    defineField({
      name: 'translation',
      title: 'Bible Translation Identifier',
      type: 'string',
      group: 'verse',
      description:
        'Explicit translation identifier (for example, the code/name of the approved translation). Translation and licensing decision is currently pending owner confirmation — do not mix translations.',
      validation: (rule) => rule.required().min(2).max(40).error('Specify the Bible translation identifier.'),
    }),
    defineField({
      name: 'displayDate',
      title: 'Display Date',
      type: 'date',
      group: 'scheduling',
      description:
        'Optional date for date-specific entries (YYYY-MM-DD). Note: the publishing timezone must be confirmed by the owner before enabling automated daily rotation.',
      options: {
        dateFormat: 'YYYY-MM-DD',
      },
    }),
    defineField({
      name: 'status',
      title: 'Active Status',
      type: 'string',
      group: 'scheduling',
      description:
        'Used alongside Sanity’s Draft/Published workflow so previously featured verses can stay published as Archived while only the chosen verse is marked Active.',
      options: {
        list: [
          {title: 'Active', value: 'active'},
          {title: 'Scheduled / Standby', value: 'scheduled'},
          {title: 'Archived', value: 'archived'},
        ],
        layout: 'radio',
      },
      initialValue: 'active',
      validation: (rule) => rule.required().error('Choose an active status.'),
    }),
  ],
  orderings: [
    {
      title: 'Display Date, Newest',
      name: 'displayDateDesc',
      by: [{field: 'displayDate', direction: 'desc'}],
    },
    {
      title: 'Status',
      name: 'statusAsc',
      by: [{field: 'status', direction: 'asc'}],
    },
    {
      title: 'Book, A–Z',
      name: 'bookAsc',
      by: [{field: 'book', direction: 'asc'}, {field: 'chapter', direction: 'asc'}],
    },
  ],
  preview: {
    select: {
      book: 'book',
      chapter: 'chapter',
      verses: 'verses',
      translation: 'translation',
      displayDate: 'displayDate',
      status: 'status',
    },
    prepare({book, chapter, verses, translation, displayDate, status}) {
      const refLabel = formatBibleReference({book, chapter, verses})
      const statusLabel = STATUS_LABELS[status] || status || 'No status'
      const subtitleParts = [translation || null, statusLabel, displayDate || null].filter(Boolean)
      return {
        title: refLabel,
        subtitle: subtitleParts.join(' • '),
        media: BookIcon,
      }
    },
  },
})
