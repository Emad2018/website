// Stored format: "YYYY-MM", "YYYY", "Present" or "". Printed in a fixed English form that parsers recognise.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function parseDate(input) {
  const s = String(input ?? '').trim();
  if (!s) return '';
  if (/^(present|current|now|heute)$/i.test(s)) return 'Present';
  if (/^\d{4}$/.test(s)) return s;
  let m = s.match(/^(\d{4})[-/.](\d{1,2})$/);
  if (m) return valid(m[1], +m[2]) ?? s;
  m = s.match(/^(\d{1,2})[-/.](\d{4})$/);
  if (m) return valid(m[2], +m[1]) ?? s;
  m = s.match(/^([A-Za-z]{3,})\.?\s+(\d{4})$/);
  if (m) {
    const i = MONTHS.findIndex((x) => m[1].toLowerCase().startsWith(x.toLowerCase()));
    if (i >= 0) return valid(m[2], i + 1);
  }
  return s; // keep what the user typed; the checker reports it
}

const valid = (y, m) => (m >= 1 && m <= 12 ? `${y}-${String(m).padStart(2, '0')}` : null);

export const isValidDate = (s) => s === '' || s === 'Present' || /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(s);

export function formatDate(s) {
  const v = parseDate(s);
  const m = v.match(/^(\d{4})-(\d{2})$/);
  return m && MONTHS[m[2] - 1] ? `${MONTHS[m[2] - 1]} ${m[1]}` : v;
}

export const formatRange = (from, to) => [formatDate(from), formatDate(to)].filter(Boolean).join(' – ');
