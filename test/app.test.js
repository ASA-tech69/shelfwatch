const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');

async function withServer(fn) {
  const server = createApp().listen(0);
  try { await fn(`http://localhost:${server.address().port}`); } finally { server.close(); }
}
const loan = (url, body) => fetch(`${url}/loans`, { method: 'POST',
  headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('health is ok', () => withServer(async (url) => {
  assert.strictEqual((await fetch(`${url}/health`)).status, 200);
}));
test('loan and return a book', () => withServer(async (url) => {
  const res = await loan(url, { bookId: 1, reader: 'Sara' });
  assert.strictEqual(res.status, 201);
  const { id } = await res.json();
  assert.strictEqual((await fetch(`${url}/loans/${id}`, { method: 'DELETE' })).status, 204);
}));
test('no copy left gives 409', () => withServer(async (url) => {
  await loan(url, { bookId: 3, reader: 'A' });
  assert.strictEqual((await loan(url, { bookId: 3, reader: 'B' })).status, 409);
}));
test('bad input gives 400', () => withServer(async (url) => {
  assert.strictEqual((await loan(url, { bookId: 99 })).status, 400);
}));
test('demo error gives 500 and metrics exist', () => withServer(async (url) => {
  assert.strictEqual((await fetch(`${url}/demo/error`)).status, 500);
  assert.match(await (await fetch(`${url}/metrics`)).text(), /shelf_requests_total/);
}));
