const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('./app');
const { createUserRepository } = require('./db');

function startServer() {
  const server = http.createServer(createApp({ repository: createUserRepository() }));
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function request(baseUrl, path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { 'content-type': 'application/json' },
    ...options
  });
  return { status: response.status, body: await response.json() };
}

test('reports health', async (t) => {
  const { server, baseUrl } = await startServer();
  t.after(() => server.close());
  assert.deepEqual(await request(baseUrl, '/health'), { status: 200, body: { status: 'ok' } });
});

test('creates a trimmed user and returns 201', async (t) => {
  const { server, baseUrl } = await startServer();
  t.after(() => server.close());
  const result = await request(baseUrl, '/users', {
    method: 'POST',
    body: JSON.stringify({ name: '  Alex  ', ignored: 'field' })
  });
  assert.equal(result.status, 201);
  assert.equal(result.body.name, 'Alex');
  assert.equal(result.body.id, 3);
  assert.equal(typeof result.body.createdAt, 'string');
});

test('rejects invalid users without persisting them', async (t) => {
  const { server, baseUrl } = await startServer();
  t.after(() => server.close());
  const invalid = await request(baseUrl, '/users', { method: 'POST', body: JSON.stringify({ name: ' ' }) });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, 'INVALID_USER');
  const users = await request(baseUrl, '/users');
  assert.equal(users.body.length, 2);
});

test('finds users directly and returns 404 for missing users', async (t) => {
  const { server, baseUrl } = await startServer();
  t.after(() => server.close());
  const found = await request(baseUrl, '/users/1');
  assert.deepEqual(found.body, { id: 1, name: 'John' });
  const missing = await request(baseUrl, '/users/999');
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error.code, 'USER_NOT_FOUND');
});

test('rejects malformed IDs', async (t) => {
  const { server, baseUrl } = await startServer();
  t.after(() => server.close());
  const result = await request(baseUrl, '/users/not-a-number');
  assert.equal(result.status, 400);
  assert.equal(result.body.error.code, 'INVALID_ID');
});
