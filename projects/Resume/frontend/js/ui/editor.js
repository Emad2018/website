import { h } from '../render/dom.js';
import { LIST_FIELDS, LANGUAGE_LEVELS } from '../model/resume.js';
import { sectionTitle } from '../render/document.js';
import { BASIC_FIELDS, LISTS } from './fields.js';

/**
 * The resume object is the single source of truth: inputs write straight into it.
 * onChange() = a value changed (refresh preview); rebuild() = structure changed (redraw form too).
 */
export function createEditor(root, getResume, onChange) {
  const open = new Set(['basics']);
  const rebuild = () => { render(); onChange(); };

  const field = (target, [key, label, type]) => {
    const props = { 'aria-label': label, placeholder: label, value: target[key], oninput: (e) => { target[key] = e.target.value; onChange(); } };
    if (type === 'area') return h('label', { class: 'wide' }, h('span', {}, label), h('textarea', { ...props, rows: key === 'details' ? 6 : 2 }));
    if (type === 'level') {
      const options = [...new Set(['', ...LANGUAGE_LEVELS, target[key]])];
      const select = h('select', { 'aria-label': label, onchange: props.oninput }, options.map((o) => h('option', { value: o }, o || 'Level…')));
      select.value = target[key];
      return h('label', {}, h('span', {}, label), select);
    }
    return h('label', {}, h('span', {}, label), h('input', props));
  };

  const move = (arr, from, to) => {
    if (to < 0 || to >= arr.length || from === to) return;
    arr.splice(to, 0, ...arr.splice(from, 1));
    rebuild();
  };

  const icon = (label, text, onclick) => h('button', { type: 'button', class: 'icon', title: label, 'aria-label': label,
    onclick: (e) => { e.preventDefault(); e.stopPropagation(); onclick(); } }, text);

  // Only the handle starts a drag, so text selection works and an item drag never drags its section.
  function sortable(el, handle, arr, index, group) {
    handle.addEventListener('pointerdown', () => { el.draggable = true; });
    handle.addEventListener('pointerup', () => { el.draggable = false; });
    el.addEventListener('dragstart', (e) => { e.stopPropagation(); e.dataTransfer.setData(`text/${group}`, String(index)); });
    el.addEventListener('dragend', () => { el.draggable = false; });
    el.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes(`text/${group}`)) { e.preventDefault(); e.stopPropagation(); } });
    el.addEventListener('drop', (e) => {
      const from = e.dataTransfer.getData(`text/${group}`);
      if (from === '') return;
      e.preventDefault(); e.stopPropagation();
      move(arr, Number(from), index);
    });
    return el;
  }

  const controls = (arr, index) => [
    icon('Move up', '↑', () => move(arr, index, index - 1)),
    icon('Move down', '↓', () => move(arr, index, index + 1)),
  ];

  function items(key) {
    const resume = getResume();
    const def = LISTS[key];
    const arr = resume[key];
    return [
      arr.map((item, i) => {
        const handle = h('span', { class: 'handle', title: 'Drag to reorder' }, '⋮⋮');
        const card = h('div', { class: 'card' },
          h('div', { class: 'card-bar' }, handle, h('span', { class: 'grow' }), controls(arr, i),
            icon('Delete', '✕', () => { arr.splice(i, 1); rebuild(); })),
          h('div', { class: 'grid' }, def.fields.map((f) => field(item, f))));
        return sortable(card, handle, arr, i, `item-${key}`);
      }),
      h('button', { type: 'button', class: 'add', onclick: () => {
        arr.push(Object.fromEntries(LIST_FIELDS[key].map((f) => [f, '']))); rebuild();
      } }, `+ ${def.add}`),
    ];
  }

  function panel(id, summaryChildren, body) {
    const el = h('details', { class: 'panel', 'data-section': id }, h('summary', {}, summaryChildren), h('div', { class: 'panel-body' }, body));
    el.open = open.has(id);
    el.addEventListener('toggle', () => { el.open ? open.add(id) : open.delete(id); });
    return el;
  }

  function render() {
    const resume = getResume();
    const st = resume.settings;
    const sections = st.sectionOrder.map((key, i) => {
      const handle = h('span', { class: 'handle', title: 'Drag to reorder' }, '⋮⋮');
      const include = h('input', { type: 'checkbox', title: 'Show in CV', 'aria-label': `Show ${key} in CV`, checked: !st.hidden.includes(key),
        onclick: (e) => e.stopPropagation(),
        onchange: (e) => { st.hidden = e.target.checked ? st.hidden.filter((k) => k !== key) : [...st.hidden, key]; onChange(); } });
      const title = h('input', { class: 'section-title', 'aria-label': `${key} heading`, value: sectionTitle(resume, key),
        onclick: (e) => e.preventDefault(), onkeyup: (e) => e.preventDefault(),
        oninput: (e) => { st.titles[key] = e.target.value; onChange(); } });
      const body = key === 'summary' ? field(resume, ['summary', 'Short profile (2–4 lines)', 'area'])
        : key === 'personal' ? [field(resume, ['personalSkills', 'Personal skills (comma separated)', 'area']), h('h4', {}, 'Languages'), items('languages')]
        : items(key);
      const el = panel(key, [handle, include, title, h('span', { class: 'grow' }), controls(st.sectionOrder, i)], body);
      return sortable(el, handle, st.sectionOrder, i, 'section');
    });
    root.replaceChildren(
      panel('basics', h('strong', {}, 'Personal & contact details'), h('div', { class: 'grid' }, BASIC_FIELDS.map((f) => field(resume.basics, f)))),
      ...sections);
  }

  return { render };
}
