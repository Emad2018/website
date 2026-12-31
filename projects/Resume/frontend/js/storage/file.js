import { normalize } from '../model/resume.js';

const MAX_BYTES = 1_000_000;

export async function readResumeFile(file) {
  if (file.size > MAX_BYTES) throw new Error('File is too large for a CV');
  let data;
  try { data = JSON.parse(await file.text()); } catch { throw new Error('Not a valid JSON file'); }
  return normalize(data);
}

export function exportResumeFile(resume) {
  const name = (resume.id || resume.basics.name || 'resume').replace(/[^\p{L}\p{N}_-]+/gu, '_');
  const url = URL.createObjectURL(new Blob([JSON.stringify(resume, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `${name}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
