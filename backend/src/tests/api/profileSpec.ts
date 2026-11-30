import { PNG_PIXEL, demoData, registerUser } from '../support/api';

describe('Profile and avatar', () => {
  beforeAll(demoData);

  it('changes the display name', async () => {
    const user = await registerUser('rename');
    const res = await user.patch('/users/me', { firstName: 'สมศรี', lastName: 'ใจดี' }).expect(200);
    expect(res.body.data.name).toBe('สมศรี ใจดี');
  });

  it('uploads a photo, serves it with the access token, replaces and removes it', async () => {
    const user = await registerUser('avatar');
    const uploaded = await user
      .upload('/users/me/avatar', { name: 'me.png', type: 'image/png', content: PNG_PIXEL }, 'put')
      .expect(200);
    const url: string = uploaded.body.data.avatarUrl;
    expect(url).toMatch(new RegExp(`/api/v1/users/${user.id}/avatar\\?v=[0-9a-f]{10}$`));

    const image = await user.get(`/users/${user.id}/avatar`).buffer(true).expect(200);
    expect(image.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(image.body as Buffer, PNG_PIXEL)).toBe(0);

    const replaced = await user
      .upload('/users/me/avatar', { name: 'me.png', type: 'image/png', content: PNG_PIXEL }, 'put')
      .expect(200);
    expect(replaced.body.data.avatarUrl).not.toBe(url);

    const removed = await user.del('/users/me/avatar').expect(200);
    expect(removed.body.data.avatarUrl).toBeNull();
    await user.get(`/users/${user.id}/avatar`).expect(404);
  });

  it('refuses a file that is not really an image, whatever its name', async () => {
    const user = await registerUser('notimage');
    const res = await user
      .upload(
        '/users/me/avatar',
        { name: 'evil.png', type: 'image/png', content: Buffer.from('<script>alert(1)</script>') },
        'put',
      )
      .expect(415);
    expect(res.body.code).toBe('unsupported_file');
  });

  it('needs the access token to read a photo', async () => {
    const user = await registerUser('private');
    await user.agent.get(`/api/v1/users/${user.id}/avatar`).expect(401);
  });
});
