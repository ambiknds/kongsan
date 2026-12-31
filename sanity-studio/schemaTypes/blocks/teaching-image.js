import {defineField, defineType} from 'sanity'
import {ImageIcon} from '@sanity/icons/Image'

export const teachingImage = defineType({
  name: 'teachingImage',
  title: 'Inline Image',
  type: 'object',
  icon: ImageIcon,
  fields: [
    defineField({
      name: 'image',
      type: 'image',
      options: {
        hotspot: true,
      },
      validation: (rule) => rule.required().error('Upload an image.'),
    }),
    defineField({
      name: 'alt',
      title: 'Alternative Text',
      type: 'string',
      description: 'Concise description of the image for screen readers and SEO.',
      validation: (rule) => rule.required().error('Alternative text is required for inline images.'),
    }),
    defineField({
      name: 'caption',
      type: 'string',
      description: 'Optional visible caption displayed beneath the image.',
    }),
    defineField({
      name: 'credit',
      title: 'Image Credit',
      type: 'string',
      description: 'Optional photographer or source attribution.',
    }),
  ],
  preview: {
    select: {
      caption: 'caption',
      alt: 'alt',
      media: 'image',
    },
    prepare({caption, alt, media}) {
      return {
        title: caption || alt || 'Inline image',
        subtitle: caption && alt ? alt : 'Inline teaching image',
        media: media || ImageIcon,
      }
    },
  },
})
