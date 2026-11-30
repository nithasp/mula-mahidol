import { api, demoData } from '../support/api';

describe('App', () => {
  beforeAll(demoData);

  it('reports a healthy database', async () => {
    const res = await api.get('/healthz').expect(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('lists its entry points at the root', async () => {
    const res = await api.get('/').expect(200);
    expect(res.body.graphql).toBe('/api/v1/graphql');
    expect(res.body.altair).toBe('/altair/');
  });

  it('answers an unknown route with a JSON 404', async () => {
    const res = await api.get('/api/v1/nothing-here').expect(404);
    expect(res.body.code).toBe('not_found');
  });

  it('serves the REST reference and the Altair explorer', async () => {
    await api.get('/docs').expect(200).expect('Content-Type', /html/);
    await api.get('/openapi.yaml').expect(200);
    const altair = await api.get('/altair/').expect(200);
    expect(altair.text).toContain('altair');
    const options = await api.get('/altair/initial_options.js').expect(200);
    expect(options.text).toContain('/api/v1/graphql');
  });

  it('rejects a malformed JSON body with 400', async () => {
    const res = await api
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"username":')
      .expect(400);
    expect(res.body.message).toBe('Request body must be valid JSON');
  });
});
