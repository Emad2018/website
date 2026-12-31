import { parseDate } from './dates.js';

export const SCHEMA_VERSION = 2;
export const SECTION_KEYS = ['summary', 'experience', 'education', 'courses', 'skills', 'projects', 'personal'];
export const DEFAULT_TITLES = {
  summary: 'Profile', experience: 'Professional Experience', education: 'Education',
  courses: 'Courses & Training', skills: 'Technical Skills', projects: 'Projects',
  personal: 'Personal Skills & Languages',
};
export const LANGUAGE_LEVELS = ['Mother tongue', 'C2', 'C1', 'B2', 'B1', 'A2', 'A1'];

// Field names of each repeatable entry. Everything is a string.
export const LIST_FIELDS = {
  experience: ['title', 'company', 'location', 'from', 'to', 'subtitle', 'details', 'tools', 'platform'],
  education: ['degree', 'institution', 'location', 'from', 'to', 'details'],
  courses: ['name', 'provider', 'from', 'to', 'details'],
  skills: ['category', 'items'],
  projects: ['name', 'description'],
  languages: ['name', 'level'],
};
const BASICS = ['name', 'headline', 'location', 'phone', 'email', 'linkedin', 'github', 'website'];

export function emptyResume() {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: '',
    settings: {
      template: 'standard', accent: '', font: '', headingStyle: '', fontSize: 10.5, footer: true,
      sectionOrder: [...SECTION_KEYS], hidden: [], titles: {},
    },
    basics: Object.fromEntries(BASICS.map((k) => [k, ''])),
    summary: '',
    experience: [], education: [], courses: [], skills: [], projects: [],
    personalSkills: '',
    languages: [],
  };
}

const str = (v, sep = '\n') => (Array.isArray(v) ? v.map((x) => str(x)).join(sep) : typeof v === 'string' || typeof v === 'number' ? String(v) : '');
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const list = (v) => (Array.isArray(v) ? v.map(obj) : []);
const entry = (key, src) => {
  const e = Object.fromEntries(LIST_FIELDS[key].map((f) => [f, str(src[f])]));
  if ('from' in e) { e.from = parseDate(e.from); e.to = parseDate(e.to); }
  return e;
};

/** Turns any imported / stored / cloud object into a complete, type-safe v2 resume. Throws if it is not a CV. */
export function normalize(input) {
  const src = obj(input);
  if (src.schemaVersion !== SCHEMA_VERSION) {
    if (['name', 'contact', 'competences', 'projects', 'education', 'profileSummary'].some((k) => k in src)) return normalize(migrateV1(src));
    throw new Error('This file is not a CV Builder file');
  }
  const out = emptyResume();
  out.id = str(src.id);
  const s = obj(src.settings);
  for (const k of ['template', 'accent', 'font', 'headingStyle']) if (typeof s[k] === 'string') out.settings[k] = s[k];
  if (!/^#[0-9a-f]{6}$/i.test(out.settings.accent)) out.settings.accent = '';
  if (Number.isFinite(s.fontSize)) out.settings.fontSize = Math.min(12, Math.max(9, s.fontSize));
  out.settings.footer = s.footer !== false;
  const order = (Array.isArray(s.sectionOrder) ? s.sectionOrder : []).filter((k) => SECTION_KEYS.includes(k));
  out.settings.sectionOrder = [...new Set([...order, ...SECTION_KEYS])];
  out.settings.hidden = (Array.isArray(s.hidden) ? s.hidden : []).filter((k) => SECTION_KEYS.includes(k));
  for (const k of SECTION_KEYS) if (str(obj(s.titles)[k])) out.settings.titles[k] = str(s.titles[k]);
  for (const k of BASICS) out.basics[k] = str(obj(src.basics)[k]);
  out.summary = str(src.summary);
  out.personalSkills = str(src.personalSkills, ', ');
  for (const key of Object.keys(LIST_FIELDS)) out[key] = list(src[key]).map((x) => entry(key, x));
  return out;
}

const LEVELS_V1 = { native: 'Mother tongue', 'advanced c1': 'C1', 'intermediate b2': 'B2', 'basic a2': 'A2' };

/** Original app format (no schemaVersion). */
export function migrateV1(v1) {
  const c = obj(v1.contact);
  const comp = obj(v1.competences);
  const out = emptyResume();
  out.id = str(v1.employeeId);
  out.settings.template = v1.layout === 'classic' ? 'classic' : v1.layout === 'modern' ? 'sidebar' : 'standard';
  Object.assign(out.basics, {
    name: str(v1.name), headline: str(comp.domain), email: str(c.email), phone: str(c.phone),
    linkedin: str(c.linkedin), github: str(c.github),
  });
  out.summary = str(v1.profileSummary);
  out.experience = list(v1.projects).map((p) => ({
    title: str(p.roles), company: str(p.customer), location: str(p.location), from: str(p.from), to: str(p.to),
    subtitle: str(p.name), details: str(p.responsibilities), tools: str(p.tools, ', '), platform: str(p.platform),
  }));
  out.education = list(v1.education).map((e) => ({ degree: str(e.degree), institution: str(e.university), from: str(e.from), to: str(e.to) }));
  out.courses = list(v1.courses).map((x) => ({ name: str(x.name), provider: str(x.provider), to: str(x.year) }));
  out.skills = Array.isArray(comp.categories)
    ? list(comp.categories).map((x) => ({ category: str(x.category), items: str(x.items, ', ') }))
    : (Array.isArray(comp.tasks) ? comp.tasks : []).map((t) => {
        const m = str(t).match(/^([^:]{2,40}):\s*(.+)$/);
        return m ? { category: m[1], items: m[2] } : { category: '', items: str(t) };
      });
  out.languages = list(v1.languages).map((l) => ({ name: str(l.name), level: LEVELS_V1[str(l.level).toLowerCase()] ?? str(l.level) }));

  const map = { profileSummary: 'summary', competences: 'skills', projects: 'experience', education: 'education', courses: 'courses', languages: 'personal' };
  const cfg = Object.entries(obj(v1.sectionConfig)).filter(([k]) => map[k]);
  if (cfg.length) {
    const ordered = cfg.sort((a, b) => (obj(a[1]).order ?? 99) - (obj(b[1]).order ?? 99)).map(([k]) => map[k]);
    out.settings.sectionOrder = [...new Set([...ordered, ...SECTION_KEYS])];
    out.settings.hidden = cfg.filter(([, v]) => obj(v).included === false).map(([k]) => map[k]);
  }
  return out;
}
