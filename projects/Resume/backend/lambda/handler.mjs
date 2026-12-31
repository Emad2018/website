// Request logic, independent of the AWS SDK so it can be tested locally.
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';

const MAX_BODY = 200_000; // DynamoDB items are limited to 400 KB
const hash = (key, salt) => scryptSync(key, salt, 32).toString('hex');
const matches = (item, key) => timingSafeEqual(Buffer.from(item.keyHash, 'hex'), Buffer.from(hash(key, item.salt), 'hex'));

/**
 * db.get(id) -> item | undefined
 * db.put(item, previousKeyHash | null) -> throws {name:'ConditionalCheckFailedException'} if the record changed owner meanwhile
 */
export function createHandler(db, { origin = '*', allowLegacyClaim = false } = {}) {
  const reply = (statusCode, body) => ({
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': 'Content-Type,X-Profile-Key',
      'Access-Control-Allow-Methods': 'OPTIONS,GET,POST',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(body),
  });
  const error = (status, message) => reply(status, { message });

  return async (event) => {
    const method = event.httpMethod || event.requestContext?.http?.method;
    if (method === 'OPTIONS') return reply(200, {});
    if (method !== 'GET' && method !== 'POST') return error(405, 'Method not allowed');
    try {
      const headers = Object.fromEntries(Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
      const key = String(headers['x-profile-key'] || '');
      if (key.length < 8 || key.length > 200) return error(401, 'Access key required (8-200 characters)');

      let resume;
      let id;
      if (method === 'GET') id = event.queryStringParameters?.employeeId;
      else {
        const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString() : event.body || '';
        if (Buffer.byteLength(raw) > MAX_BODY) return error(413, 'CV is too large');
        try { resume = JSON.parse(raw); } catch { return error(400, 'Body is not valid JSON'); }
        if (!resume || typeof resume !== 'object' || resume.schemaVersion !== 2 || typeof resume.basics !== 'object') {
          return error(400, 'Body is not a CV (schemaVersion 2 expected)');
        }
        id = resume.id;
      }
      if (typeof id !== 'string' || !id.trim() || id.length > 128) return error(400, 'Profile ID is required');

      const item = await db.get(id);
      if (item?.keyHash && !matches(item, key)) return error(403, 'Wrong access key');
      // Records written by the old app have no key. They stay closed unless you opt in while migrating.
      if (item && !item.keyHash && !allowLegacyClaim) return error(403, 'This record has no access key yet (see README: migration)');

      if (method === 'GET') {
        if (!item) return error(404, 'No record found');
        if (item.resume) return reply(200, item.resume);
        const { keyHash, salt, ...legacy } = item;
        return reply(200, legacy);
      }
      const salt = item?.salt || randomBytes(16).toString('hex');
      await db.put({ employeeId: id, resume, salt, keyHash: hash(key, salt), updatedAt: new Date().toISOString() }, item?.keyHash ?? null);
      return reply(200, { message: 'Saved' });
    } catch (e) {
      if (e.name === 'ConditionalCheckFailedException') return error(409, 'The record changed, try again');
      console.error(e);
      return error(500, 'Server error');
    }
  };
}
