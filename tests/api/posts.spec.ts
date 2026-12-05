import { expect, test } from '@playwright/test';
import { contractErrors, postSchema } from './schema';

test.describe('Posts API', () => {
  test('@TC-101 returns a single post that matches the contract', async ({ request }) => {
    const res = await request.get('/posts/1');

    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');
    const post = await res.json();
    expect(contractErrors(post, postSchema)).toEqual([]);
    expect(post.id).toBe(1);
  });

  test('@TC-102 filters posts by user', async ({ request }) => {
    const res = await request.get('/posts', { params: { userId: 1 } });

    expect(res.status()).toBe(200);
    const posts: Array<Record<string, unknown>> = await res.json();
    expect(posts.length).toBeGreaterThan(0);
    for (const post of posts) {
      expect(contractErrors(post, postSchema)).toEqual([]);
      expect(post.userId).toBe(1);
    }
  });

  test('@TC-103 creates a post and returns it with a new id', async ({ request }) => {
    const payload = { userId: 7, title: 'AI-assisted QA', body: 'Generated, reviewed, merged.' };

    const res = await request.post('/posts', { data: payload });

    expect(res.status()).toBe(201);
    const created = await res.json();
    expect(created).toMatchObject(payload);
    expect(typeof created.id).toBe('number');
  });

  test('@TC-104 returns 404 for a post that does not exist', async ({ request }) => {
    const res = await request.get('/posts/999999');

    expect(res.status()).toBe(404);
  });
});
