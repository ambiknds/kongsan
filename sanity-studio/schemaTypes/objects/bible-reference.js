import {defineField, defineType} from 'sanity'
import {BookIcon} from '@sanity/icons/Book'
import {BIBLE_BOOK_OPTIONS, formatBibleReference} from '../shared/bible-books.js'
import {validateVerseRange} from '../shared/validation.js'

export const bibleReference = defineType({
  name: 'bibleReference',
  title: 'Bible Reference',
  type: 'object',
  icon: BookIcon,
  fields: [
    defineField({
      name: 'book',
      title: 'Bible Book',
      type: 'string',
      options: {
        list: BIBLE_BOOK_OPTIONS,
      },
      validation: (rule) => rule.required().error('Select a Bible book.'),
    }),
    defineField({
      name: 'chapter',
      type: 'number',
      description: 'Positive chapter number (e.g., 3).',
      validation: (rule) => rule.required().integer().positive().error('Enter a positive chapter number.'),
    }),
    defineField({
      name: 'verses',
      title: 'Verse Number or Range',
      type: 'string',
      description: 'Single verse (e.g., 16) or inclusive range (e.g., 16-18).',
      validation: (rule) => rule.required().custom(validateVerseRange),
    }),
    defineField({
      name: 'translation',
      title: 'Translation Identifier',
      type: 'string',
      description:
        'Optional explicit translation code matching the project-approved Bible translation. Translation and licensing decision is currently pending owner confirmation.',
    }),
    defineField({
      name: 'note',
      type: 'string',
      description: 'Optional short context note (e.g., "Primary passage" or "Cross-reference").',
      validation: (rule) => rule.max(160).warning('Keep notes concise (160 characters or fewer).'),
    }),
  ],
  preview: {
    select: {
      book: 'book',
      chapter: 'chapter',
      verses: 'verses',
      translation: 'translation',
      note: 'note',
    },
    prepare({book, chapter, verses, translation, note}) {
      const subtitleParts = [translation, note].filter(Boolean)
      return {
        title: formatBibleReference({book, chapter, verses}),
        subtitle: subtitleParts.join(' • ') || 'Bible reference',
        media: BookIcon,
      }
    },
  },
})
