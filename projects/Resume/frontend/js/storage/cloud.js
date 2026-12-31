import { API_URL } from '../config.js';
import { normalize } from '../model/resume.js';

function check(id, key) {
  if (!id) throw new Error('Enter a Profile ID');
  if (key.length < 8) throw new Error('Enter your access key (at least 8 characters)');
}

async function request(url, options) {
  let res;
  try { res = await fetch(url, options); } catch { throw new Error('Cloud is not reachable (network or CORS)'); }
  if (res.status === 403) throw new Error('Wrong access key for this Profile ID');
  if (res.status === 404) throw new Error('No record found for this Profile ID');
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) throw new Error(body?.message || `Cloud request failed (${res.status})`);
  return body;
}

export async function loadFromCloud(id, key) {
  check(id, key);
  const body = await request(`${API_URL}?employeeId=${encodeURIComponent(id)}`, { headers: { 'X-Profile-Key': key } });
  const resume = normalize(body);
  resume.id = id;
  return resume;
}

export async function saveToCloud(resume, key) {
  check(resume.id, key);
  await request(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Profile-Key': key },
    body: JSON.stringify(resume),
  });
}
