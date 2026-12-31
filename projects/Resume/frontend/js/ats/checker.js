// Readiness hints based on how CV parsers and recruiter filters work. Not a score from any real ATS.
import { isValidDate, parseDate } from '../model/dates.js';
import { LANGUAGE_LEVELS } from '../model/resume.js';
import { getTemplate } from '../render/templates.js';

export function checkResume(r) {
  const out = [];
  const fail = (text) => out.push({ level: 'fail', text });
  const warn = (text) => out.push({ level: 'warn', text });
  const b = r.basics;
  const shown = (k) => !r.settings.hidden.includes(k);

  if (!b.name.trim()) fail('Add your full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim())) fail('Add a valid email address.');
  if (b.phone.replace(/\D/g, '').length < 7) fail('Add a phone number.');
  else if (!/^\s*(\+|00)/.test(b.phone)) warn('Start the phone number with the country code (for example +49 or +20).');
  if (!b.location.trim()) warn('Add your city and country; recruiters filter by location.');
  if (!b.headline.trim()) warn('Add a headline with your target job title.');
  if (!r.summary.trim() || !shown('summary')) warn('Add a short Profile of 2–4 lines with your key skills.');

  if (!r.experience.length || !shown('experience')) warn('No work experience is shown.');
  if (!r.education.length || !shown('education')) warn('No education is shown.');
  if (!r.skills.length || !shown('skills')) fail('No skills section is shown; keyword filters rely on it.');

  for (const [key, label] of [['experience', 'title'], ['education', 'degree'], ['courses', 'name']]) {
    r[key].forEach((e, i) => {
      const what = e[label].trim() || `${key} entry ${i + 1}`;
      if (!e[label].trim()) fail(`${what}: ${label} is missing.`);
      for (const d of [e.from, e.to]) if (!isValidDate(parseDate(d))) fail(`${what}: date "${d}" is not YYYY-MM or YYYY.`);
      const from = parseDate(e.from), to = parseDate(e.to);
      if (isValidDate(from) && isValidDate(to) && from && to && to !== 'Present' && to.slice(0, from.length) < from.slice(0, to.length)) {
        fail(`${what}: the end date is before the start date.`);
      }
      if (key === 'experience') {
        if (!e.company.trim()) warn(`${what}: company is missing.`);
        if (!from) warn(`${what}: start date is missing.`);
        const long = e.details.split('\n').filter((l) => l.length > 220).length;
        if (long) warn(`${what}: ${long} bullet(s) longer than about two lines.`);
      }
    });
  }
  const odd = r.languages.filter((l) => l.name.trim() && !LANGUAGE_LEVELS.includes(l.level));
  if (odd.length) warn(`Use European (CEFR) levels A1–C2 for: ${odd.map((l) => l.name).join(', ')}.`);
  if (getTemplate(r.settings.template).sidebar) warn('Two-column layouts are often read in the wrong order by CV scanners. Use a one-column template for applications.');
  return out;
}

const STOP = new Set(`a about above after all also an and any are as at be been being both but by can could do does for from had has have
 he her here his how i if in into is it its may more most must no not of on one or other our out over per should so some such than
 that the their them then there these they this those through to too under up us very was we well were what when where which while
 who will with within without would you your yours
 ability able apply applicant benefits candidate company environment excellent experience experienced good great including job join
 knowledge looking offer opportunity plus position preferred required requirements responsibilities role skills strong team teams
 work working years year new using use used based etc us ideal senior junior engineer developer
 aber als am auch auf aus bei bin bis das dass dem den der des die du ein eine einem einen einer es für im in ist mit nach nicht
 oder sie sind und von vor wie wir zu zum zur dein deine ihr ihre unser unsere sowie erfahrung kenntnisse`.split(/\s+/));

const tokens = (text) => (String(text).toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}+#./-]*[\p{L}\p{N}+#]|[\p{L}]/gu) || []);

/** Words from a job advert that do / do not appear in the CV text. */
export function matchKeywords(jobText, cvText, limit = 30) {
  const count = new Map();
  for (const t of tokens(jobText)) if (t.length > 1 && !STOP.has(t) && !/^\d+$/.test(t)) count.set(t, (count.get(t) || 0) + 1);
  const wanted = [...count].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([t]) => t);
  const have = new Set(tokens(cvText).flatMap((t) => [t, ...t.split(/[/-]/)]));
  return { matched: wanted.filter((t) => have.has(t)), missing: wanted.filter((t) => !have.has(t)) };
}
