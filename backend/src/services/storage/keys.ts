import { randomUUID } from 'crypto';

const CONTENT_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv; charset=utf-8',
  json: 'application/json',
};

export const extensionOf = (name: string): string => {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : '';
};

export const contentTypeOf = (name: string): string =>
  CONTENT_TYPES[extensionOf(name)] ?? 'application/octet-stream';

const MAX_FILENAME_LENGTH = 120;

// An uploaded file name becomes part of an object key and of a Content-Disposition header, so it
// keeps letters (any script), digits and a few separators and nothing that could steer a path
export function safeFileName(name: string, fallback = 'file'): string {
  const base = name.replace(/\\/g, '/').split('/').pop() ?? '';
  const cleaned = base
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N}._ ()-]+/gu, '_')
    .replace(/\.{2,}/g, '.')
    .replace(/^[.\s]+/, '')
    .trim();
  if (!cleaned) return fallback;
  if (cleaned.length <= MAX_FILENAME_LENGTH) return cleaned;

  const extension = extensionOf(cleaned);
  const stem = cleaned.slice(0, MAX_FILENAME_LENGTH - extension.length - 1);
  return extension ? `${stem}.${extension}` : stem;
}

const SAFE_SEGMENT = /^[\p{L}\p{M}\p{N}._ ()-]+$/u;

// Keys are built by the server; only plain segments are accepted, so "..", empty segments and
// backslashes never reach a driver
export function isSafeKey(key: string): boolean {
  if (!key || key.length > 600 || key.startsWith('/') || key.endsWith('/')) return false;
  return key.split('/').every((segment) => segment !== '.' && segment !== '..' && SAFE_SEGMENT.test(segment));
}

export const avatarKey = (userId: number, extension: string): string =>
  `avatars/${userId}/${randomUUID()}.${extension}`;

export const attachmentKey = (evaluationId: number, fileName: string): string =>
  `evaluations/${evaluationId}/${randomUUID()}/${safeFileName(fileName)}`;

export const evaluationPrefix = (evaluationId: number): string => `evaluations/${evaluationId}`;
