// All CV and editor content is built through these helpers: user text only ever becomes text nodes.
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== false && c != null && c !== ''));
  return el;
}

/** "**bold**" -> <strong>. Nothing else is interpreted. */
export const rich = (text) => String(text).split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? h('strong', {}, part) : part));

/** "## Heading", "- bullet" (dash optional), 2+ leading spaces = sub-bullet. */
export function detailBlocks(text) {
  const out = [];
  let ul = null;
  for (const line of String(text).split('\n')) {
    if (!line.trim()) continue;
    const heading = line.match(/^\s*##\s*(.+)$/);
    if (heading) { out.push(h('h4', {}, rich(heading[1]))); ul = null; continue; }
    const nested = /^(\s{2,}|\t)/.test(line);
    const li = h('li', {}, rich(line.trim().replace(/^[-•*]\s+/, '')));
    if (!ul) { ul = h('ul'); out.push(ul); }
    if (nested && ul.lastElementChild) {
      const parent = ul.lastElementChild;
      let sub = parent.querySelector(':scope > ul');
      if (!sub) parent.append((sub = h('ul')));
      sub.append(li);
    } else ul.append(li);
  }
  return out;
}
