import { Request } from 'express';
import multer from 'multer';
import { config } from '../config';
import { UploadedFile } from '../types/storage.types';
import { AppError } from '../utils/errors';

// Kept in memory: the bytes are sniffed for their real type before anything is written to storage,
// and the size cap stops a large upload before it is buffered
export const singleFile = (maxBytes: number) =>
  multer({ storage: multer.memoryStorage(), limits: { fileSize: maxBytes, files: 1, fields: 5 } }).single(
    'file',
  );

export const avatarUpload = singleFile(config.upload.maxAvatarSizeBytes);

export const attachmentUpload = singleFile(config.upload.maxFileSizeBytes);

export function uploadedFile(req: Request): UploadedFile {
  if (!req.file) throw new AppError('Send the file in the "file" field', 400, 'invalid_request');
  // Browsers send multipart file names as Latin-1; Thai names need re-reading as UTF-8
  const originalName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
  return { originalName, buffer: req.file.buffer, size: req.file.size };
}
