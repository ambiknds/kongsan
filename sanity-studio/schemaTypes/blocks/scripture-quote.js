import {defineField, defineType} from 'sanity'
import {BlockquoteIcon} from '@sanity/icons/Blockquote'
import {formatBibleReference} from '../shared/bible-books.js'

export const scriptureQuote = defineType({
  name: 'scriptureQuote',
  title: 'Scripture Quote',
  type: 'object',
  icon: BlockquoteIcon,
  fields: [
    defineField({
      name: 'reference',
      type: 'bibleReference',
      description: 'Structured Bible reference (including translation identifier when confirmed).',
      validation: (rule) => rule.required().error('Specify the Bible verse reference.'),
    }),
    defineField({
      name: 'text',
      title: 'Verse Text',
      type: 'text',
      rows: 4,
      description:
        'Quote only from an owner-approved, licensed Bible translation. Do not scrape or copy unlicensed translations.',
      validation: (rule) => rule.required().error('Enter the quoted verse text.'),
    }),
  ],
  preview: {
    select: {
      book: 'reference.book',
      chapter: 'reference.chapter',
      verses: 'reference.verses',
      translation: 'reference.translation',
      text: 'text',
    },
    prepare({book, chapter, verses, translation, text}) {
      const refLabel = formatBibleReference({book, chapter, verses})
      const heading = translation ? `${refLabel} (${translation})` : refLabel
      const snippet = text ? `${text.slice(0, 90)}${text.length > 90 ? '…' : ''}` : 'Empty scripture quote'
      return {
        title: heading,
        subtitle: snippet,
        media: BlockquoteIcon,
      }
    },
  },
})
