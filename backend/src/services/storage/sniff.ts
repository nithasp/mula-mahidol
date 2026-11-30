import { SniffedFile } from '../../types/storage.types';
import { contentTypeOf, extensionOf } from './keys';

const startsWith = (buffer: Buffer, bytes: number[], offset = 0): boolean =>
  buffer.length >= offset + bytes.length && bytes.every((byte, i) => buffer[offset + i] === byte);

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff];
const RIFF = [0x52, 0x49, 0x46, 0x46];
const WEBP = [0x57, 0x45, 0x42, 0x50];
const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d];
const ZIP = [0x50, 0x4b, 0x03, 0x04];

const sniffed = (extension: string): SniffedFile => ({ extension, contentType: contentTypeOf(`x.${extension}`) });

// The type is read from the bytes, never from the name or the Content-Type the browser claims, so a
// script renamed to .png is refused before it reaches storage
export function sniffImage(buffer: Buffer): SniffedFile | null {
  if (startsWith(buffer, PNG)) return sniffed('png');
  if (startsWith(buffer, JPEG)) return sniffed('jpg');
  if (startsWith(buffer, RIFF) && startsWith(buffer, WEBP, 8)) return sniffed('webp');
  return null;
}

export function sniffDocument(buffer: Buffer, originalName: string): SniffedFile | null {
  const image = sniffImage(buffer);
  if (image) return image;
  if (startsWith(buffer, PDF)) return sniffed('pdf');

  if (startsWith(buffer, ZIP)) {
    const extension = extensionOf(originalName);
    if (extension === 'docx' && buffer.includes('word/')) return sniffed('docx');
    if (extension === 'xlsx' && buffer.includes('xl/')) return sniffed('xlsx');
  }
  return null;
}
