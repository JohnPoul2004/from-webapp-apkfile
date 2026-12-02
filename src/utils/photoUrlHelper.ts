import { parseDate } from './dateHelper';

export interface AlbumPhotoRecord {
  id: string;
  docId: string;
  url: string;
  title: string;
  caption?: string;
  description?: string;
  albumTitle: string;
  publishedDateText?: string;
  createdAtMs: number;
}

export interface FirestoreAlbumRecord {
  id: string;
  title: string;
  description?: string;
  section?: string;
  coverUrl?: string;
  publishedDateText?: string;
  createdAtMs: number;
  photos: AlbumPhotoRecord[];
}

function formatPublicationDate(rawDate: any): string {
  const parsed = parseDate(rawDate);
  if (!parsed) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(parsed);
  } catch {
    return '';
  }
}

/**
 * Validates that an image reference from Firestore is a safe, renderable URL
 * and strictly excludes any Firebase Storage references or download URLs.
 */
export function isValidFirestorePhotoUrl(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length < 10) return false;

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('gs://') ||
    lower.includes('firebasestorage.googleapis.com') ||
    lower.includes('firebasestorage.app') ||
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:')
  ) {
    return false;
  }

  if (lower.startsWith('data:image/')) {
    return /^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Extracts validated, deduplicated photos from a Firestore album document
 * while preserving original field and array ordering.
 * Excludes soft-deleted and unpublished Draft documents.
 */
export function extractAlbumRecordFromDoc(
  docId: string,
  data: any,
  globalSeenUrls?: Set<string>
): FirestoreAlbumRecord | null {
  if (!data || data?.isDeleted === true) return null;
  if (typeof data?.publicationStatus === 'string' && data.publicationStatus.toLowerCase() === 'draft') {
    return null;
  }

  const albumTitle =
    typeof data?.title === 'string' && data.title.trim()
      ? data.title.trim()
      : 'Untitled Album';

  const albumDescription =
    typeof data?.description === 'string' && data.description.trim()
      ? data.description.trim()
      : typeof data?.document === 'string' && data.document.trim()
      ? data.document.trim()
      : undefined;

  const albumCaption =
    typeof data?.caption === 'string' && data.caption.trim()
      ? data.caption.trim()
      : undefined;

  const rawDate = data?.publishedAt || data?.publishDate || data?.createdAt;
  const parsedCreated = parseDate(rawDate);
  const createdAtMs = parsedCreated ? parsedCreated.getTime() : 0;
  const albumPublishedDateText = formatPublicationDate(rawDate) || undefined;

  // Collect raw candidates in original Firestore document order:
  // If coverPhoto/photo exists and is NOT already in array sources, place it first;
  // otherwise keep array items in their exact stored index order so item titles/descriptions match.
  const arrayEntries: Array<{
    url: string;
    entryId: string;
    title?: string;
    caption?: string;
    description?: string;
    publishedDateText?: string;
  }> = [];

  const arrayUrlsSet = new Set<string>();
  const arraySources = [data?.otherPhoto, data?.otherPhotos, data?.photos];

  arraySources.forEach((arr) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((entry: any, idx: number) => {
      const isObj = typeof entry === 'object' && entry !== null;
      const rawUrl = isObj
        ? entry.photo || entry.url || entry.imageUrl || entry.src
        : entry;
      if (!isValidFirestorePhotoUrl(rawUrl)) return;
      const cleanUrl = rawUrl.trim();
      arrayUrlsSet.add(cleanUrl);

      const entryId = isObj && entry.id ? String(entry.id) : `idx-${idx}`;
      const entryDateText = isObj
        ? formatPublicationDate(entry.publishedAt || entry.createdAt || entry.date) || albumPublishedDateText
        : albumPublishedDateText;

      arrayEntries.push({
        url: cleanUrl,
        entryId,
        title: isObj && typeof entry.title === 'string' ? entry.title.trim() : undefined,
        caption: isObj && typeof entry.caption === 'string' ? entry.caption.trim() : albumCaption,
        description:
          isObj && typeof entry.description === 'string'
            ? entry.description.trim()
            : undefined,
        publishedDateText: entryDateText
      });
    });
  });

  // Use strictly Additional Photos Field arrays in their exact stored order;
  // never include Primary/Cover photo fields in slideshow photos.
  const orderedEntries = arrayEntries;

  const albumPhotos: AlbumPhotoRecord[] = [];
  const localSeenUrls = new Set<string>();
  const localSeenIds = new Set<string>();

  orderedEntries.forEach((item) => {
    if (localSeenUrls.has(item.url)) return;
    if (globalSeenUrls && globalSeenUrls.has(item.url)) return;

    const compositeId = `${docId}::${item.entryId}`;
    if (localSeenIds.has(compositeId)) return;

    localSeenUrls.add(item.url);
    if (globalSeenUrls) globalSeenUrls.add(item.url);
    localSeenIds.add(compositeId);

    const resolvedTitle =
      item.title ||
      `${albumTitle}${albumPhotos.length > 0 ? ` (${albumPhotos.length + 1})` : ''}`;

    albumPhotos.push({
      id: compositeId,
      docId,
      url: item.url,
      title: resolvedTitle,
      caption: item.caption || undefined,
      description: item.description || undefined,
      albumTitle,
      publishedDateText: item.publishedDateText,
      createdAtMs
    });
  });

  let resolvedCoverUrl: string | undefined;
  const coverCandidates = [data?.coverPhoto, data?.photo, data?.photoUrl, data?.imageUrl];
  for (const cand of coverCandidates) {
    if (isValidFirestorePhotoUrl(cand)) {
      resolvedCoverUrl = cand.trim();
      break;
    }
  }
  if (!resolvedCoverUrl && albumPhotos.length > 0) {
    resolvedCoverUrl = albumPhotos[0].url;
  }

  return {
    id: docId,
    title: albumTitle,
    description: albumDescription,
    section: typeof data?.section === 'string' ? data.section : undefined,
    coverUrl: resolvedCoverUrl,
    publishedDateText: albumPublishedDateText,
    createdAtMs,
    photos: albumPhotos
  };
}
