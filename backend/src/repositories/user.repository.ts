import pool from '../database';
import { Queryable } from '../types/database.types';
import { NewUserRow, ProfileUpdate, PublicUser, StoredUser, UserRole } from '../types/user.types';
import { requireRow } from '../utils/rows';

const SAFE_FIELDS = 'id, first_name, last_name, username, role, teacher_id, avatar_key';

export class UserRepository {
  async show(id: number, db: Queryable = pool): Promise<PublicUser | null> {
    const { rows } = await db.query(`SELECT ${SAFE_FIELDS} FROM users WHERE id = $1`, [id]);
    return rows[0] ? toPublicUser(rows[0]) : null;
  }

  async findByUsername(username: string, db: Queryable = pool): Promise<PublicUser | null> {
    const { rows } = await db.query(`SELECT ${SAFE_FIELDS} FROM users WHERE LOWER(username) = LOWER($1)`, [
      username,
    ]);
    return rows[0] ? toPublicUser(rows[0]) : null;
  }

  async findCredentials(username: string, db: Queryable = pool): Promise<StoredUser | null> {
    const { rows } = await db.query(
      `SELECT ${SAFE_FIELDS}, password FROM users WHERE LOWER(username) = LOWER($1)`,
      [username],
    );
    if (!rows[0]) return null;
    return { ...toPublicUser(rows[0]), passwordHash: rows[0].password as string };
  }

  async create(user: NewUserRow, db: Queryable = pool): Promise<PublicUser> {
    const { rows } = await db.query(
      `INSERT INTO users (first_name, last_name, username, password, role, teacher_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${SAFE_FIELDS}`,
      [user.firstName, user.lastName, user.username, user.passwordHash, user.role, user.teacherId],
    );
    return toPublicUser(requireRow(rows, 'INSERT INTO users'));
  }

  async updateProfile(id: number, changes: ProfileUpdate, db: Queryable = pool): Promise<PublicUser | null> {
    const { rows } = await db.query(
      `UPDATE users SET first_name = $1, last_name = $2, updated_at = NOW() WHERE id = $3 RETURNING ${SAFE_FIELDS}`,
      [changes.firstName, changes.lastName, id],
    );
    return rows[0] ? toPublicUser(rows[0]) : null;
  }

  async updateAccount(
    id: number,
    changes: {
      firstName: string;
      lastName: string;
      role: UserRole;
      teacherId: number | null;
      passwordHash: string;
    },
    db: Queryable = pool,
  ): Promise<PublicUser> {
    const { rows } = await db.query(
      `UPDATE users SET first_name = $1, last_name = $2, role = $3, teacher_id = $4, password = $5, updated_at = NOW()
       WHERE id = $6 RETURNING ${SAFE_FIELDS}`,
      [changes.firstName, changes.lastName, changes.role, changes.teacherId, changes.passwordHash, id],
    );
    return toPublicUser(requireRow(rows, 'UPDATE users'));
  }

  // Returns the key the account held before, so the caller can remove the replaced file
  async setAvatar(
    id: number,
    avatarKey: string | null,
    db: Queryable = pool,
  ): Promise<{ user: PublicUser; previousKey: string | null } | null> {
    const { rows } = await db.query(
      `WITH previous AS (SELECT avatar_key FROM users WHERE id = $2 FOR UPDATE)
       UPDATE users SET avatar_key = $1, updated_at = NOW() WHERE id = $2
       RETURNING ${SAFE_FIELDS}, (SELECT avatar_key FROM previous) AS previous_key`,
      [avatarKey, id],
    );
    if (!rows[0]) return null;
    return { user: toPublicUser(rows[0]), previousKey: (rows[0].previous_key as string | null) ?? null };
  }
}

function toPublicUser(row: Record<string, unknown>): PublicUser {
  return {
    id: row.id as number,
    firstName: row.first_name as string,
    lastName: row.last_name as string,
    username: row.username as string,
    role: row.role as UserRole,
    teacherId: (row.teacher_id as number | null) ?? null,
    avatarKey: (row.avatar_key as string | null) ?? null,
  };
}
