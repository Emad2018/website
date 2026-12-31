import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../backend/lambda/handler.mjs';

const memory = (seed = {}) => {
  const rows = new Map(Object.entries(seed));
  return { rows, get: async (id) => rows.get(id), put: async (item) => { rows.set(item.employeeId, item); } };
};
const cv = (name) => ({ schemaVersion: 2, id: 'me', basics: { name } });
const post = (body, key) => ({ httpMethod: 'POST', headers: { 'X-Profile-Key': key }, body: JSON.stringify(body) });
const get = (id, key) => ({ httpMethod: 'GET', headers: { 'x-profile-key': key }, queryStringParameters: { employeeId: id } });

test('only the key owner can read or overwrite', async () => {
  const db = memory();
  const run = createHandler(db);
  assert.equal((await run(post(cv('A'), 'correct-key'))).statusCode, 200);
  assert.equal((await run(get('me', 'wrong-key-123'))).statusCode, 403);
  assert.equal((await run(post(cv('B'), 'wrong-key-123'))).statusCode, 403);
  const ok = await run(get('me', 'correct-key'));
  assert.equal(JSON.parse(ok.body).basics.name, 'A');
  assert.ok(!ok.body.includes('keyHash'));
  assert.ok(!JSON.stringify([...db.rows.values()]).includes('correct-key'), 'key must be stored hashed');
});

test('rejects bad requests', async () => {
  const run = createHandler(memory());
  assert.equal((await run(get('me', ''))).statusCode, 401);
  assert.equal((await run(get('nobody', 'long-enough'))).statusCode, 404);
  assert.equal((await run(post({ id: 7 }, 'long-enough'))).statusCode, 400);
  assert.equal((await run(post({ ...cv('x'), pad: 'a'.repeat(300_000) }, 'long-enough'))).statusCode, 413);
  assert.equal((await run({ httpMethod: 'OPTIONS' })).statusCode, 200);
});

test('old records stay closed unless migration is enabled', async () => {
  const seed = { old: { employeeId: 'old', name: 'Old' } };
  assert.equal((await createHandler(memory(seed))(get('old', 'long-enough'))).statusCode, 403);
  const open = await createHandler(memory(seed), { allowLegacyClaim: true })(get('old', 'long-enough'));
  assert.equal(JSON.parse(open.body).name, 'Old');
});
