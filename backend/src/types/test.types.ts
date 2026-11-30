import supertest from 'supertest';

export interface UploadFile {
  name: string;
  type: string;
  content: Buffer;
}

export interface TestUser {
  id: number;
  username: string;
  token: string;
  agent: ReturnType<typeof supertest.agent>;
  get(url: string): supertest.Test;
  post(url: string, body?: unknown): supertest.Test;
  put(url: string, body?: unknown): supertest.Test;
  patch(url: string, body?: unknown): supertest.Test;
  del(url: string): supertest.Test;
  upload(url: string, file: UploadFile, method?: 'post' | 'put'): supertest.Test;
  gql(query: string, variables?: Record<string, unknown>): supertest.Test;
}
