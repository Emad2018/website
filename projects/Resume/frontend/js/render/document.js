// One semantic renderer for every template. DOM order == reading order for CV parsers.
import { h, rich, detailBlocks } from './dom.js';
import { formatRange } from '../model/dates.js';
import { DEFAULT_TITLES } from '../model/resume.js';
import { getTemplate } from './templates.js';
import { FONT_STACKS } from './fonts.js';

const join = (parts, sep) => parts.map((p) => p.trim()).filter(Boolean).join(sep);
const has = (o) => Object.values(o).some((v) => String(v).trim());
export const splitItems = (s) => s.split(/\n/).map((x) => x.trim()).filter(Boolean).join(', ');

export const sectionTitle = (resume, key) =>
  resume.settings.titles[key] || (key === 'personal' && !resume.personalSkills.trim() ? 'Languages' : DEFAULT_TITLES[key]);

function link(text, kind) {
  const t = text.trim();
  if (!t) return null;
  let href = null;
  if (kind === 'email') href = `mailto:${t}`;
  else if (kind === 'phone') href = `tel:${t.replace(/[^+\d]/g, '')}`;
  else if (kind === 'url') {
    const url = /^https?:\/\//i.test(t) ? t : `https://${t}`;
    if (/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(url)) href = url;
  }
  return href ? h('a', { href }, t) : h('span', {}, t);
}

function header(b) {
  const contacts = [
    b.location && h('span', {}, b.location), link(b.phone, 'phone'), link(b.email, 'email'),
    link(b.linkedin, 'url'), link(b.github, 'url'), link(b.website, 'url'),
  ].filter(Boolean);
  return h('header', { class: 'cv-header' },
    h('h1', {}, b.name || 'Your Name'),
    b.headline && h('p', { class: 'cv-headline' }, b.headline),
    // The separator space keeps items apart when a parser extracts plain text.
    h('p', { class: 'cv-contacts' }, contacts.flatMap((c) => [c, ' '])));
}

function entry({ title, date, subtitle, details, meta = [] }) {
  return h('article', { class: 'cv-entry' },
    h('div', { class: 'cv-entry-head' },
      h('h3', {}, title), date && h('span', { class: 'cv-date' }, date)),
    subtitle && h('p', { class: 'cv-subtitle' }, subtitle),
    detailBlocks(details),
    meta.filter(([, v]) => v.trim()).map(([k, v]) => h('p', { class: 'cv-meta' }, h('strong', {}, `${k}: `), splitItems(v))));
}

const rows = (pairs) => h('dl', { class: 'cv-rows' },
  pairs.map(([k, v]) => h('div', { class: 'cv-row' }, k && h('dt', {}, k), k && ' ', h('dd', {}, rich(v)))));

const BODY = {
  summary: (r) => r.summary.trim() && r.summary.split(/\n+/).filter(Boolean).map((p) => h('p', {}, rich(p))),
  experience: (r) => r.experience.filter(has).map((e) => entry({
    title: join([e.title, e.company], ' — '), date: formatRange(e.from, e.to),
    subtitle: join([e.subtitle, e.location], ' | '), details: e.details,
    meta: [['Tools', e.tools], ['Platform', e.platform]],
  })),
  education: (r) => r.education.filter(has).map((e) => entry({
    title: join([e.degree, e.institution], ' — '), date: formatRange(e.from, e.to), subtitle: e.location, details: e.details,
  })),
  courses: (r) => r.courses.filter(has).map((c) => entry({
    title: join([c.name, c.provider], ' — '), date: formatRange(c.from, c.to), details: c.details,
  })),
  skills: (r) => {
    const list = r.skills.filter(has);
    return list.length && rows(list.map((s) => [s.category, splitItems(s.items)]));
  },
  projects: (r) => {
    const list = r.projects.filter(has);
    return list.length && h('ul', {}, list.map((p) => h('li', {},
      p.name && h('strong', {}, `${p.name}${p.description ? ': ' : ''}`), rich(splitItems(p.description)))));
  },
  personal: (r) => {
    const langs = r.languages.filter((l) => l.name.trim()).map((l) => (l.level ? `${l.name} (${l.level})` : l.name)).join(', ');
    const pairs = [['Personal Skills', splitItems(r.personalSkills)], ['Languages', langs]].filter(([, v]) => v);
    // Without personal skills the section title already says "Languages".
    if (pairs.length === 1 && pairs[0][0] === 'Languages') return h('p', {}, langs);
    return pairs.length && rows(pairs);
  },
};

export function renderResume(resume) {
  const tpl = getTemplate(resume.settings.template);
  const st = resume.settings;
  const sections = st.sectionOrder
    .filter((key) => !st.hidden.includes(key))
    .map((key) => {
      const body = BODY[key](resume);
      if (!body || (Array.isArray(body) && !body.length)) return null;
      return { key, el: h('section', { class: `cv-section cv-${key}` }, h('h2', {}, sectionTitle(resume, key)), body) };
    })
    .filter(Boolean);

  const root = h('div', { class: `cv cv-t-${tpl.id} cv-h-${st.headingStyle || tpl.headingStyle}` }, header(resume.basics));
  if (tpl.sidebar) {
    root.append(h('div', { class: 'cv-columns' },
      h('div', { class: 'cv-main' }, sections.filter((s) => !tpl.sidebar.includes(s.key)).map((s) => s.el)),
      h('aside', { class: 'cv-aside' }, sections.filter((s) => tpl.sidebar.includes(s.key)).map((s) => s.el))));
  } else root.append(...sections.map((s) => s.el));

  root.style.setProperty('--accent', st.accent || tpl.accent);
  root.style.setProperty('--cv-font', FONT_STACKS[st.font] || tpl.font);
  root.style.setProperty('--cv-size', `${st.fontSize}pt`);
  return root;
}

/** Page rules that depend on the CV (running footer). Name is reduced to safe characters for CSS. */
export function pageCss(resume) {
  const name = resume.basics.name.replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/'/g, '’');
  const footer = resume.settings.footer
    ? `@bottom-left { content: '${name ? `${name} — ` : ''}CV'; font: 8pt Arial, sans-serif; color: #7b879c; }
       @bottom-right { content: 'Page ' counter(page) ' of ' counter(pages); font: 8pt Arial, sans-serif; color: #7b879c; }`
    : '';
  return `@page { size: A4; margin: 15mm 17mm 16mm; ${footer} }`;
}
