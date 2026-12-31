const YOUTUBE_HOSTNAMES = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
])

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/

/**
 * Extracts and validates an 11-character YouTube video ID from supported URL formats.
 * Returns null for invalid URLs, unsupported hosts, or arbitrary HTML/iframe markup.
 */
export function extractYouTubeVideoId(rawUrl) {
  if (typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null
  }

  const hostname = parsed.hostname.toLowerCase()
  if (!YOUTUBE_HOSTNAMES.has(hostname)) {
    return null
  }

  let candidate = null
  const pathSegments = parsed.pathname.split('/').filter(Boolean)

  if (hostname === 'youtu.be') {
    candidate = pathSegments[0] || null
  } else if (parsed.pathname === '/watch') {
    candidate = parsed.searchParams.get('v')
  } else if (
    pathSegments.length >= 2 &&
    ['embed', 'shorts', 'live'].includes(pathSegments[0])
  ) {
    candidate = pathSegments[1]
  }

  if (!candidate || !VIDEO_ID_PATTERN.test(candidate)) {
    return null
  }

  return candidate
}

export function validateYouTubeUrl(value) {
  if (!value) return true
  const videoId = extractYouTubeVideoId(value)
  if (!videoId) {
    return 'Enter a valid YouTube URL (watch, youtu.be, embed, shorts, or live link). Do not paste iframe HTML.'
  }
  return true
}
