import { getSafeYouTubeEmbedUrl } from '../../lib/sanity';

/**
 * Responsive, privacy-enhanced YouTube embed.
 *
 * Accepts only validated YouTube URL formats via `getSafeYouTubeEmbedUrl`
 * (watch, youtu.be, embed, shorts, live on approved YouTube hosts) and
 * rejects arbitrary HTML/iframe markup or unsupported domains.
 */
export default function YouTubeEmbed({
  videoUrl,
  videoTitle,
  videoDescription,
  fallbackTitle = 'Teaching video',
}) {
  const embedUrl = getSafeYouTubeEmbedUrl(videoUrl);
  if (!embedUrl) return null;

  const trimmedTitle = typeof videoTitle === 'string' ? videoTitle.trim() : '';
  const trimmedDescription =
    typeof videoDescription === 'string' ? videoDescription.trim() : '';
  const iframeTitle = trimmedTitle || fallbackTitle;

  return (
    <figure className="my-8">
      {trimmedTitle && (
        <h2 className="mb-3 text-xl font-semibold text-gray-900">
          {trimmedTitle}
        </h2>
      )}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-900 shadow-sm">
        <iframe
          src={embedUrl}
          title={iframeTitle}
          className="h-full w-full border-0"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      {trimmedDescription && (
        <figcaption className="mt-2.5 text-sm leading-relaxed text-gray-600">
          {trimmedDescription}
        </figcaption>
      )}
    </figure>
  );
}
