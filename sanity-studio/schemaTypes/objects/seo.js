import {defineField, defineType} from 'sanity'
import {SearchIcon} from '@sanity/icons/Search'

export const seo = defineType({
  name: 'seo',
  title: 'SEO Metadata',
  type: 'object',
  icon: SearchIcon,
  fields: [
    defineField({
      name: 'title',
      title: 'SEO Title',
      type: 'string',
      description: 'Optional custom page title for search engines and social shares. Falls back to the post title.',
      validation: (rule) => rule.max(60).warning('Titles longer than 60 characters may be truncated in search results.'),
    }),
    defineField({
      name: 'description',
      title: 'SEO Description',
      type: 'text',
      rows: 3,
      description: 'Optional meta description. Falls back to the teaching excerpt/description.',
      validation: (rule) => rule.max(160).warning('Descriptions longer than 160 characters may be truncated in search results.'),
    }),
  ],
})
