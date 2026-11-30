import { createHash, randomBytes } from 'crypto';
import { config } from '../config';
import { withTransaction } from '../database';
import { LookupRepository } from '../repositories/lookup.repository';
import { UserRepository } from '../repositories/user.repository';
import { UploadedFile } from '../types/storage.types';
import { AccountUpsert, AuthUser, ProfileUpdate, PublicUser, UserRegistration } from '../types/user.types';
import { AppError } from '../utils/errors';
import { hashPassword, spendVerifyTime, verifyPassword } from './password.service';
import { permissionsOf } from './permissions';
import { avatarKey } from './storage/keys';
import { sniffImage } from './storage/sniff';
import { StorageService } from './storage/storage.service';
import { displayName } from './token.service';

export const USERS_PATH = '/api/v1/users';

// The version in the query string changes with every new photo, so a cached copy is never shown
// after the photo is replaced
export function avatarUrlOf(user: Pick<PublicUser, 'id' | 'avatarKey'>): string | null {
  if (!user.avatarKey) return null;
  const version = createHash('sha256').update(user.avatarKey).digest('hex').slice(0, 10);
  return `${config.publicBaseUrl}${USERS_PATH}/${user.id}/avatar?v=${version}`;
}

export const toAuthUser = (user: PublicUser): AuthUser => ({
  id: user.id,
  username: user.username,
  firstName: user.firstName,
  lastName: user.lastName,
  name: displayName(user),
  role: user.role,
  teacherId: user.teacherId,
  avatarUrl: avatarUrlOf(user),
  isDemo: config.demo.loginEnabled && user.username.toLowerCase() === config.demo.username.toLowerCase(),
  permissions: permissionsOf(user),
});

interface UserServiceDeps {
  users: UserRepository;
  lookups: LookupRepository;
  storage: StorageService;
}

export function createUserService({ users, lookups, storage }: UserServiceDeps) {
  async function requireUser(id: number): Promise<PublicUser> {
    const user = await users.show(id);
    if (!user) throw new AppError('Invalid token.', 401, 'token_invalid');
    return user;
  }

  return {
    findUser: (id: number): Promise<PublicUser | null> => users.show(id),

    findByUsername: (username: string): Promise<PublicUser | null> => users.findByUsername(username),

    requireUser,

    // The role always comes from configuration, never from the request, so self-registration can
    // never create an admin
    async register(input: UserRegistration): Promise<PublicUser> {
      if (await users.findByUsername(input.username)) {
        throw new AppError('Username already exists', 409, 'conflict');
      }
      const passwordHash = await hashPassword(input.password);
      const role = config.registerRole;

      return withTransaction(async (tx) => {
        const teacher =
          role === 'teacher'
            ? await lookups.createTeacher(
                {
                  code: `U${Date.now().toString(36)}${randomBytes(2).toString('hex')}`.toUpperCase(),
                  firstName: input.firstName,
                  lastName: input.lastName,
                },
                tx,
              )
            : null;
        return users.create(
          {
            firstName: input.firstName,
            lastName: input.lastName,
            username: input.username,
            passwordHash,
            role,
            teacherId: teacher?.id ?? null,
          },
          tx,
        );
      });
    },

    // Seeding only: creates the account, or resets its name, role, link and password when it exists
    async upsertAccount(input: AccountUpsert): Promise<PublicUser> {
      const passwordHash = await hashPassword(input.password);
      const existing = await users.findByUsername(input.username);
      if (!existing) {
        return users.create({ ...input, passwordHash });
      }
      return users.updateAccount(existing.id, { ...input, passwordHash });
    },

    async authenticate(username: string, password: string): Promise<PublicUser | null> {
      const stored = await users.findCredentials(username);
      if (!stored) {
        await spendVerifyTime();
        return null;
      }
      const matches = await verifyPassword(password, stored.passwordHash);
      if (!matches) return null;
      const { passwordHash: _hash, ...user } = stored;
      return user;
    },

    async updateProfile(user: PublicUser, changes: ProfileUpdate): Promise<PublicUser> {
      const updated = await users.updateProfile(user.id, changes);
      if (!updated) throw new AppError('Invalid token.', 401, 'token_invalid');
      return updated;
    },

    async setAvatar(user: PublicUser, file: UploadedFile): Promise<PublicUser> {
      if (file.size > config.upload.maxAvatarSizeBytes) {
        throw new AppError('The photo is too large', 413, 'payload_too_large', {
          maxBytes: config.upload.maxAvatarSizeBytes,
        });
      }
      const image = sniffImage(file.buffer);
      if (!image) throw new AppError('The photo must be a PNG, JPEG or WebP image', 415, 'unsupported_file');

      const key = avatarKey(user.id, image.extension);
      await storage.put(key, file.buffer, image.contentType);

      const saved = await users.setAvatar(user.id, key).catch((err: unknown) => {
        storage.discard([key]);
        throw err;
      });
      if (!saved) throw new AppError('Invalid token.', 401, 'token_invalid');
      storage.discard([saved.previousKey]);
      return saved.user;
    },

    async removeAvatar(user: PublicUser): Promise<PublicUser> {
      const saved = await users.setAvatar(user.id, null);
      if (!saved) throw new AppError('Invalid token.', 401, 'token_invalid');
      storage.discard([saved.previousKey]);
      return saved.user;
    },

    async avatarOf(userId: number): Promise<{ body: Buffer; contentType: string; fileName: string }> {
      const user = await users.show(userId);
      const object = user?.avatarKey ? await storage.get(user.avatarKey) : null;
      if (!user?.avatarKey || !object) throw new AppError('Photo not found', 404, 'not_found');
      return {
        body: object.body,
        contentType: object.contentType,
        fileName: user.avatarKey.slice(user.avatarKey.lastIndexOf('/') + 1),
      };
    },
  };
}

export type UserService = ReturnType<typeof createUserService>;
