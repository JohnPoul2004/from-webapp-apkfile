import { Capacitor } from '@capacitor/core';

const DEFAULT_ANDROID_API_BASE =
  'https://ais-pre-jcpqoozqfchhxon5n3piv3-321499024467.asia-southeast1.run.app';

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
    const base = (
      (import.meta as any).env?.VITE_API_BASE_URL ||
      DEFAULT_ANDROID_API_BASE
    ).replace(/\/+$/, '');
    return `${base}${cleanPath}`;
  }
  return cleanPath;
}
