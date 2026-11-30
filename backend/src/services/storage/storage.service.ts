import { config } from '../../config';
import { logger } from '../../logger';
import { StorageDriver, StoredObject } from '../../types/storage.types';
import { AppError } from '../../utils/errors';
import { contentTypeOf, isSafeKey } from './keys';
import { LocalStorageDriver } from './local.driver';
import { R2StorageDriver } from './r2.driver';

export function createStorageDriver(): StorageDriver {
  if (config.storage.driver === 'r2') {
    const { accountId, accessKeyId, secretAccessKey, bucket, endpoint } = config.storage.r2;
    if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
      throw new Error('[storage] the R2 credentials are incomplete');
    }
    return new R2StorageDriver({ accountId, accessKeyId, secretAccessKey, bucket, endpoint });
  }
  return new LocalStorageDriver(config.storage.localDir);
}

function assertSafe(key: string): void {
  if (!isSafeKey(key)) throw new AppError('Invalid file path', 400, 'invalid_request');
}

export function createStorageService(driver: StorageDriver) {
  return {
    driverName: driver.name,

    async put(key: string, body: Buffer, contentType: string = contentTypeOf(key)): Promise<void> {
      assertSafe(key);
      await driver.put(key, body, contentType);
    },

    async get(key: string): Promise<StoredObject | null> {
      assertSafe(key);
      return driver.get(key);
    },

    async delete(key: string): Promise<void> {
      assertSafe(key);
      await driver.delete(key);
    },

    async deletePrefix(prefix: string): Promise<void> {
      assertSafe(prefix);
      await driver.deletePrefix(prefix);
    },

    // Cleanup after a row is already gone: a file left behind is only wasted space, so a storage
    // hiccup is logged instead of failing a request that has already succeeded
    discard(keys: Array<string | null | undefined>): void {
      for (const key of keys) {
        if (!key) continue;
        this.delete(key).catch((err: unknown) => logger.warn({ err, key }, 'could not delete stored file'));
      }
    },
  };
}

export type StorageService = ReturnType<typeof createStorageService>;
