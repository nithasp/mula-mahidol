import { createHash } from 'crypto';
import jwt from 'jsonwebtoken';
import supertest from 'supertest';
import app from '../../app';
import { config } from '../../config';
import pool from '../../database';
import {
  API,
  api,
  cookieValue,
  demoData,
  refreshCookie,
  registerUser,
  teacherUser,
  uniqueName,
} from '../support/api';

const ME = `${API}/auth/me`;

const refreshWith = (token: string) => api.post(`${API}/auth/refresh`).set('Cookie', `refreshToken=${token}`);

async function ageRotation(token: string): Promise<void> {
  await pool.query(`UPDATE refresh_tokens SET used_at = used_at - INTERVAL '1 hour' WHERE token_hash = $1`, [
    createHash('sha256').update(token).digest('hex'),
  ]);
}

describe('Auth', () => {
  beforeAll(demoData);

  describe('POST /auth/register', () => {
    it('creates an account with the configured role and returns an access token', async () => {
      const username = uniqueName('newofficer');
      const res = await api
        .post(`${API}/auth/register`)
        .send({ username, password: 'goodpass123', firstName: 'Jane', lastName: 'Doe' })
        .expect(201);

      expect(res.body.data.user.username).toBe(username);
      expect(res.body.data.user.name).toBe('Jane Doe');
      expect(res.body.data.user.role).toBe(config.registerRole);
      expect(res.body.data.user.isDemo).toBeFalse();
      expect(typeof res.body.data.accessToken).toBe('string');
    });

    it('keeps the refresh token out of the body and in an HttpOnly cookie on the auth path', async () => {
      const res = await api
        .post(`${API}/auth/register`)
        .send({ username: uniqueName('cookie'), password: 'goodpass123' })
        .expect(201);
      expect(res.body.data.refreshToken).toBeUndefined();
      const cookie = refreshCookie(res);
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('Path=/api/v1/auth');
      expect(cookie).toContain('SameSite=Strict');
    });

    it('ignores a role sent with the registration', async () => {
      const res = await api
        .post(`${API}/auth/register`)
        .send({ username: uniqueName('sneaky'), password: 'goodpass123', role: 'admin' })
        .expect(201);
      expect(res.body.data.user.role).not.toBe('admin');
    });

    it('rejects a short password and a taken username', async () => {
      const short = await api
        .post(`${API}/auth/register`)
        .send({ username: uniqueName('short'), password: 'short' })
        .expect(400);
      expect(short.body.message).toBe('password must be at least 8 characters');

      const username = uniqueName('Taken');
      await api.post(`${API}/auth/register`).send({ username, password: 'goodpass123' }).expect(201);
      const taken = await api
        .post(`${API}/auth/register`)
        .send({ username: username.toUpperCase(), password: 'goodpass123' })
        .expect(409);
      expect(taken.body.message).toBe('Username already exists');
    });
  });

  describe('POST /auth/login', () => {
    it('signs a seeded teacher in, whatever case the username is typed in', async () => {
      const summary = await demoData();
      const password = summary.accounts.find((account) => account.username === 'teacher01')!.password;
      const res = await api.post(`${API}/auth/login`).send({ username: 'TEACHER01', password }).expect(200);
      expect(res.body.data.user.role).toBe('teacher');
      expect(res.body.data.user.permissions.manageSections).toBeFalse();
    });

    it('answers a wrong password and an unknown user the same way', async () => {
      const wrong = await api
        .post(`${API}/auth/login`)
        .send({ username: 'teacher01', password: 'not-it-123' })
        .expect(401);
      const unknown = await api
        .post(`${API}/auth/login`)
        .send({ username: uniqueName('nobody'), password: 'not-it-123' })
        .expect(401);
      expect(wrong.body).toEqual(unknown.body);
      expect(wrong.body.code).toBe('invalid_credentials');
    });
  });

  describe('POST /auth/demo', () => {
    it('signs a visitor in as the demo officer with an ordinary session', async () => {
      const res = await api.post(`${API}/auth/demo`).expect(200);
      expect(res.body.data.user.username).toBe(config.demo.username);
      expect(res.body.data.user.role).toBe('staff');
      expect(res.body.data.user.isDemo).toBeTrue();
      expect(refreshCookie(res)).toContain('HttpOnly');

      const me = await api.get(ME).set('Authorization', `Bearer ${res.body.data.accessToken}`).expect(200);
      expect(me.body.data.username).toBe(config.demo.username);
    });
  });

  describe('access token', () => {
    it('is required', async () => {
      const res = await api.get(ME).expect(401);
      expect(res.body.code).toBe('no_token');
    });

    it('is refused with token_expired once it has expired', async () => {
      const user = await registerUser('expired');
      const expired = jwt.sign({ userId: user.id, role: 'staff' }, config.tokenSecret, {
        algorithm: 'HS256',
        expiresIn: -10,
      });
      const res = await api.get(ME).set('Authorization', `Bearer ${expired}`).expect(401);
      expect(res.body.code).toBe('token_expired');
    });

    it('is refused when signed with another secret', async () => {
      const user = await registerUser('forged');
      const forged = jwt.sign({ userId: user.id, role: 'admin' }, 'x'.repeat(48), { algorithm: 'HS256' });
      const res = await api.get(ME).set('Authorization', `Bearer ${forged}`).expect(401);
      expect(res.body.code).toBe('token_invalid');
    });

    it('takes the role from the database, not from the token', async () => {
      const teacher = await teacherUser();
      const inflated = jwt.sign({ userId: teacher.id, role: 'admin' }, config.tokenSecret, {
        algorithm: 'HS256',
        expiresIn: '5m',
      });
      const res = await api.get(ME).set('Authorization', `Bearer ${inflated}`).expect(200);
      expect(res.body.data.role).toBe('teacher');
    });
  });

  describe('POST /auth/refresh', () => {
    it('rotates the cookie and returns a new access token', async () => {
      const agent = supertest.agent(app);
      const registered = await agent
        .post(`${API}/auth/register`)
        .send({ username: uniqueName('rotate'), password: 'goodpass123' })
        .expect(201);
      const first = cookieValue(refreshCookie(registered) ?? '');

      const res = await agent.post(`${API}/auth/refresh`).expect(200);
      const second = cookieValue(refreshCookie(res) ?? '');
      expect(typeof res.body.data.accessToken).toBe('string');
      expect(second).not.toBe(first);
    });

    it('renews a replay right after the rotation, as a second tab would send', async () => {
      const registered = await api
        .post(`${API}/auth/register`)
        .send({ username: uniqueName('twotabs'), password: 'goodpass123' })
        .expect(201);
      const first = cookieValue(refreshCookie(registered) ?? '');
      await refreshWith(first).expect(200);
      await refreshWith(first).expect(200);
    });

    it('revokes the whole session when a retired token comes back later', async () => {
      const registered = await api
        .post(`${API}/auth/register`)
        .send({ username: uniqueName('replay'), password: 'goodpass123' })
        .expect(201);
      const first = cookieValue(refreshCookie(registered) ?? '');
      const rotated = await refreshWith(first).expect(200);
      const second = cookieValue(refreshCookie(rotated) ?? '');
      await ageRotation(first);

      await refreshWith(first).expect(401);
      await refreshWith(second).expect(401);
    });

    it('refuses a request without a cookie', async () => {
      const res = await api.post(`${API}/auth/refresh`).expect(401);
      expect(res.body.code).toBe('token_invalid');
    });
  });

  describe('POST /auth/logout', () => {
    it('ends the session and clears the cookie', async () => {
      const user = await registerUser('logout');
      const res = await user.agent.post(`${API}/auth/logout`).expect(200);
      expect(refreshCookie(res)).toContain('refreshToken=;');
      await user.agent.post(`${API}/auth/refresh`).expect(401);
    });
  });
});
