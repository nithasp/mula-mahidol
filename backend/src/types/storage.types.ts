export interface StoredObject {
  body: Buffer;
  contentType: string;
  size: number;
}

export interface StorageDriver {
  readonly name: string;
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<StoredObject | null>;
  delete(key: string): Promise<void>;
  deletePrefix(prefix: string): Promise<void>;
}

export interface R2Options {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  endpoint?: string | undefined;
}

export interface UploadedFile {
  originalName: string;
  buffer: Buffer;
  size: number;
}

export interface SniffedFile {
  extension: string;
  contentType: string;
}
