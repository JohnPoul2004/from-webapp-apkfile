import { readFileAsOptimizedDataUrl } from './imageHelper';

export interface UploadMediaOptions {
  file: File;
  userId: string;
  folder?: string;
  maxWidth?: number;
  maxHeight?: number;
  onProgress?: (percent: number) => void;
}

export interface UploadMediaResult {
  url: string;
  storagePath?: string;
  usedFallback: boolean;
}

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

/**
 * Processes an image client-side into an optimized Data URL without using Firebase Storage.
 */
export async function uploadMediaFileToStorage({
  file,
  maxWidth = 1280,
  maxHeight = 1280,
  onProgress
}: UploadMediaOptions): Promise<UploadMediaResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP, or GIF).');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('Image file is larger than 15 MB. Please pick a smaller file.');
  }

  onProgress?.(25);
  const dataUrl = await readFileAsOptimizedDataUrl(file, maxWidth, maxHeight, 0.78);
  onProgress?.(100);

  return {
    url: dataUrl,
    usedFallback: true
  };
}

/**
 * Legacy helper retained as a safe no-op since Firebase Storage is disabled.
 */
export async function deleteStorageFile(_storagePath: string): Promise<boolean> {
  return true;
}
