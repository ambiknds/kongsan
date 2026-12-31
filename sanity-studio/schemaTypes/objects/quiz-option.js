import {defineField, defineType} from 'sanity'
import {CircleIcon} from '@sanity/icons/Circle'
import {validateStableId} from '../shared/validation.js'

export const quizOption = defineType({
  name: 'quizOption',
  title: 'Answer Option',
  type: 'object',
  icon: CircleIcon,
  fields: [
    defineField({
      name: 'optionId',
      title: 'Option ID',
      type: 'string',
      description:
        'Stable unique identifier within this question (e.g., a, b, c, d). Avoid renaming after publishing so grading references stay consistent.',
      validation: (rule) => rule.required().custom((value) => validateStableId(value, 'Option ID', 32)),
    }),
    defineField({
      name: 'text',
      title: 'Option Text',
      type: 'string',
      description: 'Answer choice displayed to visitors.',
      validation: (rule) => rule.required().min(1).max(300).error('Enter option text (1–300 characters).'),
    }),
  ],
  preview: {
    select: {
      optionId: 'optionId',
      text: 'text',
    },
    prepare({optionId, text}) {
      return {
        title: text || 'Untitled option',
        subtitle: optionId ? `Option ID: ${optionId}` : 'Missing Option ID',
        media: CircleIcon,
      }
    },
  },
})
