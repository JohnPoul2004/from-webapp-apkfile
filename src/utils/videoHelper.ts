/**
 * Helper utility for extracting video IDs, embed URLs, thumbnails,
 * and direct stream detection for YouTube, Vimeo, Dailymotion, and HTML5 videos.
 */

export function extractYouTubeId(url?: string): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/
  );
  return match ? match[1] : null;
}

export function extractVimeoId(url?: string): string | null {
  if (!url) return null;
  const match = url.match(
    /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/[^\/]*\/videos\/|album\/(?:\d+\/)?video\/|video\/|)(\d+)/
  );
  return match ? match[1] : null;
}

export function extractDailymotionId(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:dailymotion\.com\/(?:video|hub)\/|dai\.ly\/)([a-zA-Z0-9]+)/);
  return match ? match[1] : null;
}

export function isDirectVideoUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim().toLowerCase();
  return (
    trimmed.startsWith('data:video/') ||
    trimmed.startsWith('blob:') ||
    /\.(mp4|webm|ogg|ogv|mov|m4v)(\?.*|#.*)?$/i.test(trimmed)
  );
}

export function getVideoThumbnail(videoUrl?: string, coverPhoto?: string): string | null {
  if (coverPhoto && typeof coverPhoto === 'string' && coverPhoto.trim().length > 0) {
    return coverPhoto.trim();
  }

  if (!videoUrl || typeof videoUrl !== 'string') return null;

  const trimmed = videoUrl.trim();

  // If the videoUrl itself is an image URL
  if (/\.(jpg|jpeg|png|webp|gif|svg)(\?.*)?$/i.test(trimmed) || trimmed.startsWith('data:image/')) {
    return trimmed;
  }

  const ytId = extractYouTubeId(trimmed);
  if (ytId) {
    return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
  }

  const vimeoId = extractVimeoId(trimmed);
  if (vimeoId) {
    return `https://vumbnail.com/${vimeoId}.jpg`;
  }

  const dmId = extractDailymotionId(trimmed);
  if (dmId) {
    return `https://www.dailymotion.com/thumbnail/video/${dmId}`;
  }

  return null;
}

export function getEmbedUrl(url?: string): string | null {
  if (!url) return null;

  const ytId = extractYouTubeId(url);
  if (ytId) {
    const params = new URLSearchParams({
      rel: '0',
      playsinline: '1',
      autoplay: '0'
    });
    if (
      typeof window !== 'undefined' &&
      window.location?.origin &&
      window.location.origin.startsWith('http')
    ) {
      params.set('origin', window.location.origin);
    }
    return `https://www.youtube.com/embed/${ytId}?${params.toString()}`;
  }

  const vimeoId = extractVimeoId(url);
  if (vimeoId) {
    return `https://player.vimeo.com/video/${vimeoId}?autoplay=0`;
  }

  const dmId = extractDailymotionId(url);
  if (dmId) {
    return `https://www.dailymotion.com/embed/video/${dmId}?autoplay=0`;
  }

  return null;
}

export function getVideoDomain(url?: string): string {
  if (!url) return 'Video';
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return host;
  } catch {
    return 'Video Link';
  }
}
