import { Response } from 'express';
import { ErrorCode, ErrorDetails } from '../types/error.types';

export function sendSuccess<T>(res: Response, data: T, message: string, statusCode = 200): void {
  res.status(statusCode).json({ status: statusCode, message, data });
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  code: ErrorCode,
  details?: ErrorDetails,
): void {
  res
    .status(statusCode)
    .json({ status: statusCode, message, data: null, code, ...(details ? { details } : {}) });
}

// A file name can hold Thai text; the plain name keeps old clients working and filename* carries
// the exact one
export function contentDisposition(
  fileName: string,
  disposition: 'attachment' | 'inline' = 'attachment',
): string {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `${disposition}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

export function sendFile(
  res: Response,
  file: { body: Buffer; contentType: string; fileName: string },
  disposition: 'attachment' | 'inline' = 'attachment',
): void {
  res.setHeader('Content-Type', file.contentType);
  res.setHeader('Content-Length', String(file.body.length));
  res.setHeader('Content-Disposition', contentDisposition(file.fileName, disposition));
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(file.body);
}
