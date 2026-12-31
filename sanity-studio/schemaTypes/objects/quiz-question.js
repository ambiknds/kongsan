import {defineArrayMember, defineField, defineType} from 'sanity'
import {HelpCircleIcon} from '@sanity/icons/HelpCircle'
import {validateStableId} from '../shared/validation.js'

export const quizQuestion = defineType({
  name: 'quizQuestion',
  title: 'Quiz Question',
  type: 'object',
  icon: HelpCircleIcon,
  fields: [
    defineField({
      name: 'questionId',
      title: 'Question ID',
      type: 'string',
      description:
        'Stable unique identifier within this quiz (e.g., q1 or grace-ephesians-2-8). Used by server-side grading.',
      validation: (rule) => rule.required().custom((value) => validateStableId(value, 'Question ID', 64)),
    }),
    defineField({
      name: 'prompt',
      title: 'Question',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required().min(5).max(500).error('Enter a clear question (5–500 characters).'),
    }),
    defineField({
      name: 'options',
      title: 'Answer Options',
      type: 'array',
      description: 'Provide 2 to 6 choices. Each choice must have a unique Option ID.',
      of: [defineArrayMember({type: 'quizOption'})],
      validation: (rule) =>
        rule
          .required()
          .min(2)
          .max(6)
          .custom((options) => {
            if (!Array.isArray(options)) return true
            const seen = new Set()
            for (const option of options) {
              const id = option?.optionId?.trim()
              if (!id) continue
              if (seen.has(id)) {
                return `Duplicate Option ID "${id}". Each option in a question must have a unique ID.`
              }
              seen.add(id)
            }
            return true
          }),
    }),
    defineField({
      name: 'correctOptionId',
      title: 'Correct Option ID',
      type: 'string',
      description:
        'Authoritative answer key matching one Option ID above. Security note: public quiz delivery must strip this field server-side, and authoritative keys must not live in a public Sanity dataset once live grading is enabled.',
      validation: (rule) =>
        rule.required().custom((value, context) => {
          if (!value) return 'Select the correct Option ID.'
          const options = context?.parent?.options
          if (!Array.isArray(options) || options.length === 0) {
            return 'Add answer options before setting the correct Option ID.'
          }
          const validIds = options.map((opt) => opt?.optionId?.trim()).filter(Boolean)
          if (!validIds.includes(value.trim())) {
            return `Correct Option ID "${value}" must match one of the option IDs: ${validIds.join(', ')}.`
          }
          return true
        }),
    }),
    defineField({
      name: 'explanation',
      title: 'Answer Explanation',
      type: 'text',
      rows: 3,
      description:
        'Shown only after the server grades the submitted quiz. Keep it out of public pre-submission payloads (and out of public datasets before launch).',
      validation: (rule) => rule.required().min(5).max(1000).error('Provide an explanation shown after submission.'),
    }),
    defineField({
      name: 'scriptureReference',
      title: 'Related Bible Reference',
      type: 'bibleReference',
      description: 'Optional passage supporting this answer explanation.',
    }),
  ],
  preview: {
    select: {
      questionId: 'questionId',
      prompt: 'prompt',
      options: 'options',
      correctOptionId: 'correctOptionId',
    },
    prepare({questionId, prompt, options, correctOptionId}) {
      const optionCount = Array.isArray(options) ? options.length : 0
      const meta = [
        questionId ? `ID: ${questionId}` : 'Missing ID',
        `${optionCount} option${optionCount === 1 ? '' : 's'}`,
        correctOptionId ? `Answer: ${correctOptionId}` : 'No key',
      ]
      return {
        title: prompt || 'Untitled question',
        subtitle: meta.join(' • '),
        media: HelpCircleIcon,
      }
    },
  },
})
