import {defineArrayMember, defineField, defineType} from 'sanity'
import {BookIcon} from '@sanity/icons/Book'
import {DocumentTextIcon} from '@sanity/icons/DocumentText'
import {LinkIcon} from '@sanity/icons/Link'
import {
  createUniqueSlugValidator,
  validateSafeHref,
} from '../shared/validation.js'
import {validateYouTubeUrl} from '../shared/youtube.js'

const TEACHING_CATEGORIES = [
  {title: 'Grace', value: 'Grace'},
  {title: 'Faith', value: 'Faith'},
  {title: 'Prayer', value: 'Prayer'},
  {title: 'Worship', value: 'Worship'},
  {title: 'Purpose', value: 'Purpose'},
  {title: 'Spiritual Growth', value: 'Spiritual Growth'},
]

export const teaching = defineType({
  name: 'teaching',
  title: 'Teaching Post',
  type: 'document',
  icon: DocumentTextIcon,
  groups: [
    {name: 'content', title: 'Content', default: true},
    {name: 'media', title: 'Media'},
    {name: 'references', title: 'Scripture & Topics'},
    {name: 'publishing', title: 'Publishing'},
    {name: 'seo', title: 'SEO'},
  ],
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      group: 'content',
      description: 'Main headline for the teaching post.',
      validation: (rule) => [
        rule.required().min(3).error('Enter a teaching title (at least 3 characters).'),
        rule.max(120).warning('Keep titles concise (under 120 characters) for cards and SEO.'),
      ],
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      group: 'content',
      description: 'URL-friendly identifier generated from the title. Avoid changing after publishing.',
      options: {
        source: 'title',
        maxLength: 96,
      },
      validation: (rule) => rule.required().custom(createUniqueSlugValidator('teaching')),
    }),
    defineField({
      name: 'description',
      title: 'Excerpt / Description',
      type: 'text',
      rows: 3,
      group: 'content',
      description: 'Short summary shown on teaching cards, listing pages, and as the fallback SEO description.',
      validation: (rule) => [
        rule.required().min(10).error('Add a short excerpt or description (at least 10 characters).'),
        rule.max(260).warning('Keep excerpts concise (under 260 characters).'),
      ],
    }),
    defineField({
      name: 'body',
      title: 'Teaching Body',
      type: 'array',
      group: 'content',
      description:
        'Full teaching written in rich text (Portable Text). Supports headings, paragraphs, bold/italic/underline, bullet and numbered lists, quotations, safe links, inline images, and Bible references.',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [
            {title: 'Paragraph', value: 'normal'},
            {title: 'Heading 2', value: 'h2'},
            {title: 'Heading 3', value: 'h3'},
            {title: 'Heading 4', value: 'h4'},
            {title: 'Quote', value: 'blockquote'},
          ],
          lists: [
            {title: 'Bullet list', value: 'bullet'},
            {title: 'Numbered list', value: 'number'},
          ],
          marks: {
            decorators: [
              {title: 'Bold', value: 'strong'},
              {title: 'Italic', value: 'em'},
              {title: 'Underline', value: 'underline'},
            ],
            annotations: [
              defineArrayMember({
                name: 'link',
                title: 'Link',
                type: 'object',
                icon: LinkIcon,
                fields: [
                  defineField({
                    name: 'href',
                    title: 'URL',
                    type: 'string',
                    description: 'Allowed formats: https://, http://, mailto:, tel:, or a relative path (/).',
                    validation: (rule) => rule.required().custom(validateSafeHref),
                  }),
                  defineField({
                    name: 'openInNewTab',
                    title: 'Open in new tab',
                    type: 'boolean',
                    initialValue: false,
                  }),
                ],
              }),
              defineArrayMember({
                name: 'bibleReferenceInline',
                title: 'Bible Reference',
                type: 'object',
                icon: BookIcon,
                fields: [
                  defineField({
                    name: 'reference',
                    type: 'bibleReference',
                    validation: (rule) => rule.required().error('Specify the Bible verse reference.'),
                  }),
                ],
              }),
            ],
          },
        }),
        defineArrayMember({type: 'teachingImage'}),
        defineArrayMember({type: 'scriptureQuote'}),
      ],
      validation: (rule) =>
        rule.custom((value, context) => {
          const hasBody = Array.isArray(value) && value.length > 0
          const hasLegacyContent =
            typeof context?.document?.content === 'string' &&
            context.document.content.trim().length > 0
          if (!hasBody && !hasLegacyContent) {
            return 'Write the teaching body in Portable Text.'
          }
          return true
        }),
    }),
    defineField({
      name: 'content',
      title: 'Legacy Plain-Text Body (Deprecated)',
      type: 'text',
      rows: 10,
      group: 'content',
      description:
        'Preserved read-only for existing published teachings migrated from the earlier Studio. Copy into Teaching Body (Portable Text) before removing in a future migration.',
      deprecated: {
        reason: 'Use the "Teaching Body" Portable Text field instead. Kept read-only to avoid data loss on existing documents.',
      },
      readOnly: true,
      hidden: ({value}) => value === undefined,
      initialValue: undefined,
    }),
    defineField({
      name: 'imageUrl',
      title: 'Featured Image',
      type: 'image',
      group: 'media',
      description:
        'Primary image shown on cards and at the top of the teaching page. Field name "imageUrl" is preserved for compatibility with existing live documents.',
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative Text',
          type: 'string',
          description: 'Concise description of the image for screen readers and SEO.',
          validation: (rule) => rule.required().error('Alternative text is required for the featured image.'),
        }),
      ],
      validation: (rule) => rule.required().error('Upload a featured image.'),
    }),
    defineField({
      name: 'videoUrl',
      title: 'YouTube Video URL',
      type: 'url',
      group: 'media',
      description:
        'Optional YouTube link (watch, youtu.be, embed, shorts, or live URL). Never paste raw iframe HTML. Teaching remains fully readable without a video.',
      validation: (rule) => rule.custom(validateYouTubeUrl),
    }),
    defineField({
      name: 'videoTitle',
      title: 'Video Title',
      type: 'string',
      group: 'media',
      description: 'Optional accessible title for the embedded YouTube video.',
      hidden: ({parent}) => !parent?.videoUrl,
      validation: (rule) => rule.max(120).warning('Keep video titles under 120 characters.'),
    }),
    defineField({
      name: 'videoDescription',
      title: 'Video Short Description',
      type: 'text',
      rows: 2,
      group: 'media',
      description: 'Optional short caption introducing the video.',
      hidden: ({parent}) => !parent?.videoUrl,
      validation: (rule) => rule.max(240).warning('Keep video descriptions under 240 characters.'),
    }),
    defineField({
      name: 'category',
      type: 'string',
      group: 'references',
      description: 'Optional primary topic category (existing values preserved for live teaching documents).',
      options: {
        list: TEACHING_CATEGORIES,
      },
    }),
    defineField({
      name: 'tags',
      type: 'array',
      group: 'references',
      description: 'Optional keywords or themes for grouping and filtering teachings.',
      of: [defineArrayMember({type: 'string'})],
      options: {
        layout: 'tags',
      },
      validation: (rule) => rule.unique().max(10).warning('Use 10 tags or fewer per teaching.'),
    }),
    defineField({
      name: 'relatedVerses',
      title: 'Related Bible Verse References',
      type: 'array',
      group: 'references',
      description: 'Optional Scripture passages connected to this teaching.',
      of: [defineArrayMember({type: 'bibleReference'})],
    }),
    defineField({
      name: 'relatedTeachings',
      title: 'Related Teachings',
      type: 'array',
      group: 'references',
      description: 'Optional references to other published teaching posts.',
      of: [defineArrayMember({type: 'reference', to: [{type: 'teaching'}]})],
      validation: (rule) =>
        rule
          .unique()
          .max(6)
          .custom((items, context) => {
            if (!Array.isArray(items)) return true
            const selfId = context?.document?._id?.replace(/^drafts\./, '')
            if (selfId && items.some((ref) => ref?._ref === selfId)) {
              return 'A teaching post cannot reference itself as a related teaching.'
            }
            return true
          }),
    }),
    defineField({
      name: 'author',
      title: 'Author Display Name',
      type: 'string',
      group: 'publishing',
      description: 'Optional public display name shown on the teaching post. Leave blank if no author attribution is desired.',
      validation: (rule) => rule.max(100),
    }),
    defineField({
      name: 'publishedAt',
      title: 'Publication Date',
      type: 'datetime',
      group: 'publishing',
      description:
        'Date shown to visitors and used to sort listings. Draft/Published visibility is controlled by Sanity’s built-in Publish button.',
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required().error('Set a publication date.'),
    }),
    defineField({
      name: 'featured',
      title: 'Featured Teaching',
      type: 'boolean',
      group: 'publishing',
      description: 'Optional flag allowing the frontend to highlight this teaching.',
      initialValue: false,
    }),
    defineField({
      name: 'seo',
      title: 'SEO Metadata',
      type: 'seo',
      group: 'seo',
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
      author: 'author',
      category: 'category',
      publishedAt: 'publishedAt',
      hasBody: 'body',
      hasLegacyContent: 'content',
      media: 'imageUrl',
    },
    prepare({title, author, category, publishedAt, hasBody, hasLegacyContent, media}) {
      const dateText = publishedAt
        ? new Date(publishedAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })
        : 'No date'
      const needsMigration = !Array.isArray(hasBody) && typeof hasLegacyContent === 'string'
      const subtitleParts = [
        author ? `By ${author}` : null,
        category || null,
        dateText,
        needsMigration ? 'Legacy text' : null,
      ].filter(Boolean)

      return {
        title: title || 'Untitled teaching',
        subtitle: subtitleParts.join(' • '),
        media: media || DocumentTextIcon,
      }
    },
  },
})
