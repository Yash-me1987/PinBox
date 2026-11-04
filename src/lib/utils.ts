import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Platform } from '@/types/link';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizeUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl.trim());
    // Fragments do not identify a different saved resource. Hostnames are
    // case-insensitive; paths and query values are intentionally case-preserving.
    url.hash = '';
    url.hostname = url.hostname.toLocaleLowerCase();
    if ((url.protocol === 'https:' && url.port === '443') || (url.protocol === 'http:' && url.port === '80')) url.port = '';
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '');
    const query = url.searchParams.toString();
    return `${url.hostname}${url.pathname}${query ? `?${query}` : ''}`;
  } catch {
    return rawUrl.trim();
  }
}

export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function detectPlatform(url: string): Platform {
  const lower = url.toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('instagram.com')) return 'instagram';
  if (lower.includes('tiktok.com')) return 'tiktok';
  if (lower.includes('pinterest.com')) return 'pinterest';
  if (lower.includes('reddit.com')) return 'reddit';
  if (lower.includes('x.com') || lower.includes('twitter.com')) return 'x';
  if (lower.includes('github.com')) return 'github';
  return 'website';
}

export function generateDisplayId(num: number): string {
  return String(num).padStart(3, '0');
}
