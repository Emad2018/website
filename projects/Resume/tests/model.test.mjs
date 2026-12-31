import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalize } from '../frontend/js/model/resume.js';
import { parseDate, formatDate } from '../frontend/js/model/dates.js';
import { checkResume, matchKeywords } from '../frontend/js/ats/checker.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url)));

test('dates', () => {
  assert.equal(parseDate('04/2023'), '2023-04');
  assert.equal(parseDate('Apr. 2023'), '2023-04');
  assert.equal(parseDate('present'), 'Present');
  assert.equal(formatDate('2026-07'), 'Jul 2026');
  assert.equal(formatDate('2024'), '2024');
  assert.equal(parseDate('2023-13'), '2023-13'); // kept, and reported by the checker
});

test('original-format files migrate without losing entries', () => {
  const old = load('abdelrahman.v1.json');
  const r = normalize(old);
  assert.equal(r.experience.length, old.projects.length);
  assert.equal(r.courses.length, old.courses.length);
  assert.equal(r.experience[0].title, old.projects[0].roles);
  assert.equal(r.skills.length, old.competences.tasks.length);
});

test('normalize is stable and rejects other files', () => {
  const r = normalize(load('raghda.json'));
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(r))), r);
  assert.throws(() => normalize({ hello: 1 }));
  assert.throws(() => normalize(null));
  const odd = normalize({ schemaVersion: 2, experience: 'x', basics: { name: { a: 1 } }, settings: { accent: 'red;}' } });
  assert.deepEqual([odd.experience, odd.basics.name, odd.settings.accent], [[], '', '']);
});

test('checker', () => {
  const r = normalize(load('raghda.json'));
  r.experience[1].to = '2022-01';
  const text = checkResume(r).map((i) => i.text).join('\n');
  assert.match(text, /end date is before/);
  assert.match(text, /CEFR.*English/);
  assert.deepEqual(matchKeywords('C++ and CI/CD, Kubernetes', 'I use C++ with CI/CD'), { matched: ['c++', 'ci/cd'], missing: ['kubernetes'] });
});
