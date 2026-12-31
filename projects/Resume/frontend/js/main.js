import { emptyResume } from './model/resume.js';
import { sampleResume } from './model/sample.js';
import { saveDraft, loadDraft, clearDraft } from './storage/local.js';
import { readResumeFile, exportResumeFile } from './storage/file.js';
import { loadFromCloud, saveToCloud } from './storage/cloud.js';
import { renderResume, pageCss } from './render/document.js';
import { TEMPLATES, getTemplate } from './render/templates.js';
import { h } from './render/dom.js';
import { createEditor } from './ui/editor.js';
import { checkResume, matchKeywords } from './ats/checker.js';

const $ = (id) => document.getElementById(id);
let resume = loadDraft() || emptyResume();
let timer;

function status(message, isError = false) {
  const el = $('status');
  el.textContent = message;
  el.classList.toggle('error', isError);
  clearTimeout(status.timer);
  if (!isError) status.timer = setTimeout(() => { el.textContent = ''; }, 4000);
}

function preview() {
  $('page-css').textContent = pageCss(resume);
  $('sheet').replaceChildren(renderResume(resume));
  fit();
  report();
}

// Scale the A4 sheet down on narrow screens (print ignores this).
function fit() {
  const sheet = $('sheet');
  sheet.style.zoom = Math.min(1, ($('preview').clientWidth - 24) / 794) || 1;
}

function report() {
  const issues = checkResume(resume);
  $('issue-count').textContent = issues.length ? `${issues.length}` : '✓';
  $('issues').replaceChildren(...(issues.length ? issues : [{ level: 'ok', text: 'No problems found.' }])
    .map((i) => h('li', { class: i.level }, i.text)));
  const job = $('job').value.trim();
  if (!job) { $('match').replaceChildren(); return; }
  const cvText = [...$('sheet').querySelectorAll('h1,h2,h3,h4,p,li,dt,dd')].map((e) => e.textContent).join(' ');
  const { matched, missing } = matchKeywords(job, cvText);
  const chips = (words, cls) => words.map((w) => h('span', { class: `chip ${cls}` }, w));
  $('match').replaceChildren(
    h('p', {}, `${matched.length} of ${matched.length + missing.length} frequent words in the advert appear in your CV.`),
    h('p', {}, h('strong', {}, 'Missing: '), chips(missing, 'miss')),
    h('p', {}, h('strong', {}, 'Found: '), chips(matched, 'hit')),
    h('p', { class: 'hint' }, 'Add a missing word only if it is true for you.'));
}

function changed() {
  clearTimeout(timer);
  timer = setTimeout(() => { preview(); if (!saveDraft(resume)) status('Browser storage is blocked: export a JSON file to keep your work', true); }, 150);
}

const editor = createEditor($('editor'), () => resume, changed);

function syncControls() {
  const s = resume.settings;
  $('template').value = getTemplate(s.template).id;
  $('accent').value = s.accent || getTemplate(s.template).accent;
  $('font').value = s.font;
  $('heading').value = s.headingStyle;
  $('size').value = s.fontSize;
  $('footer').checked = s.footer;
  $('profile-id').value = resume.id;
}

function load(next) {
  resume = next;
  syncControls();
  editor.render();
  preview();
  saveDraft(resume);
}

const hasContent = () => resume.basics.name.trim() || resume.experience.length || resume.summary.trim();
const mayReplace = () => !hasContent() || confirm('Replace the CV you are editing? Export it first if you want to keep it.');

function setting(id, key, read = (el) => el.value) {
  $(id).addEventListener('input', () => { resume.settings[key] = read($(id)); syncControls(); changed(); });
}

async function cloud(action) {
  const buttons = [$('cloud-load'), $('cloud-save')];
  buttons.forEach((b) => { b.disabled = true; });
  try { await action(); } catch (e) { status(e.message, true); }
  buttons.forEach((b) => { b.disabled = false; });
}

$('template').append(...TEMPLATES.map((t) => h('option', { value: t.id }, t.name)));
$('template').addEventListener('change', () => {
  const t = getTemplate($('template').value);
  Object.assign(resume.settings, { template: t.id, accent: '', font: '', headingStyle: '' });
  syncControls(); changed();
});
setting('accent', 'accent');
setting('font', 'font');
setting('heading', 'headingStyle');
setting('size', 'fontSize', (el) => Math.min(12, Math.max(9, Number(el.value) || 10.5)));
setting('footer', 'footer', (el) => el.checked);

$('apply-order').addEventListener('click', () => {
  const order = getTemplate(resume.settings.template).order;
  resume.settings.sectionOrder = [...(order || emptyResume().settings.sectionOrder)];
  editor.render(); changed();
});
$('profile-id').addEventListener('input', (e) => { resume.id = e.target.value.trim(); changed(); });
$('new').addEventListener('click', () => { if (mayReplace()) { clearDraft(); load(emptyResume()); } });
$('example').addEventListener('click', () => { if (mayReplace()) load(sampleResume()); });
$('import').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = ''; // allow re-importing the same file
  if (!file) return;
  try {
    const next = await readResumeFile(file);
    if (mayReplace()) { load(next); status('File loaded'); }
  } catch (err) { status(err.message, true); }
});
$('export').addEventListener('click', () => exportResumeFile(resume));
$('print').addEventListener('click', () => window.print());
$('cloud-save').addEventListener('click', () => cloud(async () => {
  status('Saving…'); await saveToCloud(resume, $('access-key').value); status('Saved to cloud');
}));
$('cloud-load').addEventListener('click', () => cloud(async () => {
  status('Loading…');
  const next = await loadFromCloud(resume.id, $('access-key').value);
  if (mayReplace()) { load(next); status('Loaded from cloud'); } else status('');
}));
$('job').addEventListener('input', report);
window.addEventListener('resize', fit);

// The browser uses the page title as the PDF file name.
const appTitle = document.title;
window.addEventListener('beforeprint', () => { if (resume.basics.name) document.title = `${resume.basics.name} - CV`; });
window.addEventListener('afterprint', () => { document.title = appTitle; });

load(resume);
