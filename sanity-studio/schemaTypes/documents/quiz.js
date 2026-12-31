import {defineArrayMember, defineField, defineType} from 'sanity'
import {CheckmarkCircleIcon} from '@sanity/icons/CheckmarkCircle'
import {createUniqueSlugValidator} from '../shared/validation.js'

const QUIZ_CATEGORIES = [
  {title: 'Bible Overview', value: 'Bible Overview'},
  {title: 'Old Testament', value: 'Old Testament'},
  {title: 'New Testament', value: 'New Testament'},
  {title: 'Gospels', value: 'Gospels'},
  {title: 'Psalms & Wisdom', value: 'Psalms & Wisdom'},
  {title: 'Grace', value: 'Grace'},
  {title: 'Faith', value: 'Faith'},
  {title: 'Prayer', value: 'Prayer'},
  {title: 'Worship', value: 'Worship'},
  {title: 'Purpose', value: 'Purpose'},
  {title: 'Spiritual Growth', value: 'Spiritual Growth'},
]

export const quiz = defineType({
  name: 'quiz',
  title: 'Quiz',
  type: 'document',
  icon: CheckmarkCircleIcon,
  groups: [
    {name: 'details', title: 'Details', default: true},
    {name: 'questions', title: 'Questions & Answer Keys'},
    {name: 'publishing', title: 'Publishing'},
  ],
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      group: 'details',
      validation: (rule) => [
        rule.required().min(3).error('Enter a quiz title (at least 3 characters).'),
        rule.max(120).warning('Keep quiz titles concise (under 120 characters).'),
      ],
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      group: 'details',
      description: 'URL-friendly identifier generated from the title.',
      options: {
        source: 'title',
        maxLength: 96,
      },
      validation: (rule) => rule.required().custom(createUniqueSlugValidator('quiz')),
    }),
    defineField({
      name: 'description',
      type: 'text',
      rows: 3,
      group: 'details',
      description: 'Short overview shown on the homepage quiz card and quiz introduction.',
      validation: (rule) => [
        rule.required().min(10).error('Enter a short quiz description (at least 10 characters).'),
        rule.max(300).warning('Keep descriptions concise (under 300 characters).'),
      ],
    }),
    defineField({
      name: 'image',
      title: 'Featured Image',
      type: 'image',
      group: 'details',
      description: 'Card and header image for this quiz.',
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative Text',
          type: 'string',
          description: 'Concise description of the image for screen readers and SEO.',
          validation: (rule) => rule.required().error('Alternative text is required for the quiz featured image.'),
        }),
      ],
      validation: (rule) => rule.required().error('Upload a featured image for the quiz.'),
    }),
    defineField({
      name: 'category',
      type: 'string',
      group: 'details',
      description: 'Optional quiz topic category.',
      options: {
        list: QUIZ_CATEGORIES,
      },
    }),
    defineField({
      name: 'difficulty',
      type: 'string',
      group: 'details',
      description: 'Optional difficulty level.',
      options: {
        list: [
          {title: 'Beginner', value: 'beginner'},
          {title: 'Intermediate', value: 'intermediate'},
          {title: 'Advanced', value: 'advanced'},
        ],
        layout: 'radio',
      },
    }),
    defineField({
      name: 'questions',
      title: 'Questions',
      type: 'array',
      group: 'questions',
      description:
        'Each question needs a unique Question ID, unique Option IDs, a matching Correct Option ID, and an explanation. IMPORTANT SECURITY NOTE: The current "production" dataset is public — anyone can query published documents anonymously via Sanity’s API. Do not publish authoritative answer keys to a public dataset when live server-side grading launches; move quiz answer keys to a private dataset (read only by a Netlify Function) or confirm a private-dataset architecture first.',
      of: [defineArrayMember({type: 'quizQuestion'})],
      validation: (rule) =>
        rule
          .required()
          .min(1)
          .error('Add at least one quiz question.')
          .custom((questions) => {
            if (!Array.isArray(questions)) return true
            const seen = new Set()
            for (const q of questions) {
              const id = q?.questionId?.trim()
              if (!id) continue
              if (seen.has(id)) {
                return `Duplicate Question ID "${id}". Each question in a quiz must have a unique ID.`
              }
              seen.add(id)
            }
            return true
          }),
    }),
    defineField({
      name: 'publishedAt',
      title: 'Publication Date',
      type: 'datetime',
      group: 'publishing',
      description:
        'Date used for display and ordering. Draft/Published visibility is controlled by Sanity’s built-in Publish button.',
      initialValue: () => new Date().toISOString(),
    }),
    defineField({
      name: 'featured',
      title: 'Featured on Homepage',
      type: 'boolean',
      group: 'publishing',
      description: 'Highlight this quiz in the homepage Test Your Knowledge section.',
      initialValue: false,
    }),
  ],
  orderings: [
    {
      title: 'Publication Date, Newest',
      name: 'publishedAtDesc',
      by: [{field: 'publishedAt', direction: 'desc'}],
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
      questions: 'questions',
      category: 'category',
      difficulty: 'difficulty',
      media: 'image',
    },
    prepare({title, questions, category, difficulty, media}) {
      const count = Array.isArray(questions) ? questions.length : 0
      const subtitleParts = [
        `${count} question${count === 1 ? '' : 's'}`,
        category || null,
        difficulty ? difficulty.charAt(0).toUpperCase() + difficulty.slice(1) : null,
      ].filter(Boolean)

      return {
        title: title || 'Untitled quiz',
        subtitle: subtitleParts.join(' • '),
        media: media || CheckmarkCircleIcon,
      }
    },
  },
})
