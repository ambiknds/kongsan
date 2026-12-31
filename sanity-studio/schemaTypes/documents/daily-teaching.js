import {defineField, defineType} from 'sanity'
import {SunIcon} from '@sanity/icons/Sun'
import {formatBibleReference} from '../shared/bible-books.js'
import {createUniqueSlugValidator} from '../shared/validation.js'

export const dailyTeaching = defineType({
  name: 'dailyTeaching',
  title: 'Daily Short Teaching',
  type: 'document',
  icon: SunIcon,
  groups: [
    {name: 'content', title: 'Content', default: true},
    {name: 'media', title: 'Media'},
    {name: 'references', title: 'References'},
    {name: 'publishing', title: 'Publishing'},
  ],
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      group: 'content',
      description: 'Short, readable title shown with the devotional card.',
      validation: (rule) => [
        rule.required().min(3).error('Enter a title (at least 3 characters).'),
        rule.max(120).warning('Keep daily teaching titles short (under 80–120 characters).'),
      ],
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      group: 'content',
      description: 'URL-friendly identifier generated from the title.',
      options: {
        source: 'title',
        maxLength: 96,
      },
      validation: (rule) => rule.required().custom(createUniqueSlugValidator('dailyTeaching')),
    }),
    defineField({
      name: 'summary',
      title: 'Short Teaching Text',
      type: 'text',
      rows: 4,
      group: 'content',
      description: 'Concise devotional or teaching message displayed on the card.',
      validation: (rule) => [
        rule.required().min(10).error('Add the short teaching text (at least 10 characters).'),
        rule.max(600).warning('Keep daily teachings concise (under 320 characters works best on cards).'),
      ],
    }),
    defineField({
      name: 'image',
      title: 'Card Image',
      type: 'image',
      group: 'media',
      description:
        'Primary visual element displayed on homepage daily short teaching cards. Upload directly to Sanity; do not hardcode images in the frontend.',
      options: {
        hotspot: true,
      },
      validation: (rule) => rule.required().error('Upload an image for this daily short teaching.'),
    }),
    defineField({
      name: 'imageAlt',
      title: 'Image Alternative Text',
      type: 'string',
      group: 'media',
      description: 'Concise description of the uploaded image for screen readers and SEO.',
      validation: (rule) => rule.required().error('Provide alternative text for the card image.'),
    }),
    defineField({
      name: 'bibleReference',
      title: 'Bible Verse Reference',
      type: 'bibleReference',
      group: 'references',
      description: 'Optional Scripture reference accompanying this daily short teaching.',
    }),
    defineField({
      name: 'relatedTeaching',
      title: 'Related Full Teaching Post',
      type: 'reference',
      group: 'references',
      description: 'Optional link to a published full-length teaching post.',
      to: [{type: 'teaching'}],
    }),
    defineField({
      name: 'publishedAt',
      title: 'Publication Date',
      type: 'datetime',
      group: 'publishing',
      description:
        'Date used for display and chronological ordering. Draft/Published visibility is controlled by Sanity’s built-in Publish button.',
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required().error('Set a publication date.'),
    }),
  ],
  orderings: [
    {
      title: 'Publication Date, Newest',
      name: 'publishedAtDesc',
      by: [{field: 'publishedAt', direction: 'desc'}],
    },
    {
      title: 'Publication Date, Oldest',
      name: 'publishedAtAsc',
      by: [{field: 'publishedAt', direction: 'asc'}],
    },
    {
      title: 'Title, A–Z',
      name: 'titleAsc',
      by: [{field: 'title', direction: 'asc'}],
    },
  ],
  preview: {
    select: {
      title: 'title',
      publishedAt: 'publishedAt',
      book: 'bibleReference.book',
      chapter: 'bibleReference.chapter',
      verses: 'bibleReference.verses',
      media: 'image',
    },
    prepare({title, publishedAt, book, chapter, verses, media}) {
      const dateText = publishedAt
        ? new Date(publishedAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })
        : 'No date'
      const refText = book ? formatBibleReference({book, chapter, verses}) : null
      return {
        title: title || 'Untitled daily teaching',
        subtitle: [dateText, refText].filter(Boolean).join(' • '),
        media: media || SunIcon,
      }
    },
  },
})
