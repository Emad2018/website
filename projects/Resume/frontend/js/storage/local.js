import { DRAFT_KEY, LEGACY_DRAFT_KEY } from '../config.js';
import { normalize } from '../model/resume.js';

export function saveDraft(resume) {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(resume)); return true; } catch { return false; }
}
export function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY) ?? localStorage.getItem(LEGACY_DRAFT_KEY);
    return raw ? normalize(JSON.parse(raw)) : null;
  } catch { return null; }
}
export function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY); localStorage.removeItem(LEGACY_DRAFT_KEY); } catch { /* storage blocked */ }
}
