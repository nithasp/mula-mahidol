import supertest from 'supertest';
import app from '../../app';
import { SeedSummary, seedDemoData } from '../../scripts/seed/workspace';
import { Lookups } from '../../types/lookup.types';
import { TestUser } from '../../types/test.types';

jasmine.DEFAULT_TIMEOUT_INTERVAL = 30_000;

export const API = '/api/v1';
export const GRAPHQL = `${API}/graphql`;

export const api = supertest(app);

export const uniqueName = (prefix: string): string =>
  `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;

let seeded: Promise<SeedSummary> | undefined;

export const demoData = (): Promise<SeedSummary> => (seeded ??= seedDemoData({ quiet: true }));

function userOf(
  id: number,
  username: string,
  token: string,
  agent: ReturnType<typeof supertest.agent>,
): TestUser {
  const auth = (test: supertest.Test) => test.set('Authorization', `Bearer ${token}`);
  return {
    id,
    username,
    token,
    agent,
    get: (url) => auth(agent.get(`${API}${url}`)),
    post: (url, body) => auth(agent.post(`${API}${url}`)).send(body ?? {}),
    put: (url, body) => auth(agent.put(`${API}${url}`)).send(body ?? {}),
    patch: (url, body) => auth(agent.patch(`${API}${url}`)).send(body ?? {}),
    del: (url) => auth(agent.delete(`${API}${url}`)),
    upload: (url, file, method = 'post') =>
      auth(method === 'put' ? agent.put(`${API}${url}`) : agent.post(`${API}${url}`)).attach(
        'file',
        file.content,
        {
          filename: file.name,
          contentType: file.type,
        },
      ),
    gql: (query, variables) => auth(agent.post(GRAPHQL)).send({ query, variables }),
  };
}

async function signIn(url: string, body?: Record<string, string>): Promise<TestUser> {
  await demoData();
  const agent = supertest.agent(app);
  const res = await agent
    .post(`${API}${url}`)
    .send(body ?? {})
    .expect((r) => expect(r.status).toBeLessThan(300));
  return userOf(res.body.data.user.id, res.body.data.user.username, res.body.data.accessToken, agent);
}

export const demoUser = (): Promise<TestUser> => signIn('/auth/demo');

export async function teacherUser(username = 'teacher01'): Promise<TestUser> {
  const summary = await demoData();
  const password = summary.accounts.find((account) => account.username === username)!.password;
  return signIn('/auth/login', { username, password });
}

export async function registerUser(prefix = 'officer'): Promise<TestUser> {
  return signIn('/auth/register', {
    username: uniqueName(prefix),
    password: 'good-password-1',
    firstName: 'Test',
    lastName: 'Officer',
  });
}

let lookupCache: Promise<Lookups> | undefined;

export function lookups(): Promise<Lookups> {
  lookupCache ??= demoUser().then(
    async (user) => (await user.get('/lookups').expect(200)).body.data as Lookups,
  );
  return lookupCache;
}

export async function planningTermId(): Promise<number> {
  const data = await lookups();
  return data.terms.find((term) => term.academicYear === 2569 && term.semester === 2)!.id;
}

export async function teacherId(code: string): Promise<number> {
  return (await lookups()).teachers.find((teacher) => teacher.code === code)!.id;
}

export async function classroomId(code: string): Promise<number> {
  return (await lookups()).classrooms.find((room) => room.code === code)!.id;
}

export async function subjectId(codeEn: string): Promise<number> {
  return (await lookups()).subjects.find((subject) => subject.codeEn === codeEn)!.id;
}

// A new section in the planning term, which the seed leaves off the timetable, so a test owns its slots
export async function freshSection(
  user: TestUser,
  options: { teacher?: string; room?: string; subject?: string; seats?: number; gradeLevels?: number[] } = {},
) {
  const res = await user
    .post('/sections', {
      termId: await planningTermId(),
      subjectId: await subjectId(options.subject ?? 'LAEN106'),
      autoClassGroup: true,
      gradeLevels: options.gradeLevels ?? [1, 2],
      studentsCount: options.seats ?? 20,
      classroomId: await classroomId(options.room ?? 'LA-101'),
      teacherId: await teacherId(options.teacher ?? 'T005'),
      weeklyHours: 3,
      note: 'created by a test',
    })
    .expect(201);
  return res.body.data as { id: number; evaluationId: number; classGroup: number; enrolledCount: number };
}

export const PNG_PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

export const PDF_FILE = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n',
);

// superagent only buffers types it knows; a PDF download is collected by hand
export function binary(res: supertest.Response, callback: (err: Error | null, body: unknown) => void): void {
  const stream = res as unknown as NodeJS.ReadableStream;
  const chunks: Buffer[] = [];
  stream.on('data', (chunk: Buffer) => chunks.push(chunk));
  stream.on('end', () => callback(null, Buffer.concat(chunks)));
}

export function refreshCookie(res: supertest.Response): string | undefined {
  const header = res.headers['set-cookie'];
  const cookies = Array.isArray(header) ? header : header ? [String(header)] : [];
  return cookies.find((cookie) => cookie.startsWith('refreshToken='));
}

export const cookieValue = (cookie: string): string => cookie.split(';')[0]?.split('=')[1] ?? '';
