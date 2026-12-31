const VERSE_RANGE_PATTERN = /^[1-9]\d*(?:-[1-9]\d*)?$/
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const STABLE_ID_PATTERN = /^[A-Za-z0-9_-]+$/

export function validateVerseRange(value) {
  if (!value) return 'Verse number or range is required.'
  const trimmed = value.trim()
  if (!VERSE_RANGE_PATTERN.test(trimmed)) {
    return 'Use a positive verse number (e.g., 16) or range (e.g., 16-18).'
  }
  const parts = trimmed.split('-')
  if (parts.length === 2) {
    const start = Number(parts[0])
    const end = Number(parts[1])
    if (end < start) {
      return 'The ending verse must be greater than or equal to the starting verse.'
    }
  }
  return true
}

export function validateSlugFormat(slug) {
  const current = slug?.current
  if (!current) return 'Slug is required.'
  if (!SLUG_PATTERN.test(current)) {
    return 'Slug must use lowercase letters, numbers, and single hyphens only.'
  }
  return true
}

export function createUniqueSlugValidator(documentType) {
  return async (slug, context) => {
    const formatResult = validateSlugFormat(slug)
    if (formatResult !== true) return formatResult

    const getClient = context?.getClient
    const rawId = context?.document?._id
    if (!getClient || !rawId) return true

    const publishedId = rawId.replace(/^drafts\./, '')
    const draftId = `drafts.${publishedId}`
    const client = getClient({apiVersion: '2026-02-01'})

    const existingCount = await client.fetch(
      'count(*[_type == $type && slug.current == $slug && !(_id in [$publishedId, $draftId])])',
      {
        type: documentType,
        slug: slug.current,
        publishedId,
        draftId,
      },
    )

    return existingCount === 0 || 'This slug is already used by another document of this type.'
  }
}

export function validateStableId(value, label, maxLength = 64) {
  if (!value) return `${label} is required.`
  if (value.length > maxLength) {
    return `${label} must be ${maxLength} characters or fewer.`
  }
  if (!STABLE_ID_PATTERN.test(value)) {
    return `${label} may only contain letters, numbers, hyphens, and underscores.`
  }
  return true
}

export function validateSafeHref(value) {
  if (!value) return 'Link URL is required.'
  const trimmed = value.trim()
  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//')
      ? 'Protocol-relative URLs (//...) are not allowed.'
      : true
  }

  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    return 'Enter a valid URL starting with https://, http://, mailto:, tel:, or /.'
  }

  if (!['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
    return 'Only https://, http://, mailto:, tel:, and relative (/) links are allowed.'
  }

  return true
}
