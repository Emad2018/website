import { FONT_STACKS as F } from './fonts.js';

// To add a template: add an entry here and a ".cv-t-<id>" block in css/cv.css.
export const TEMPLATES = [
  { id: 'standard', name: 'Standard (navy, one column)', accent: '#0f3a5f', font: F.arial, headingStyle: 'line' },
  { id: 'european', name: 'European (Europass-inspired)', accent: '#0e4194', font: F.calibri, headingStyle: 'bar',
    order: ['summary', 'experience', 'education', 'skills', 'personal', 'courses', 'projects'] },
  { id: 'classic', name: 'Classic (serif, centred)', accent: '#222222', font: F.georgia, headingStyle: 'rule' },
  { id: 'modern', name: 'Modern (colour band)', accent: '#0f766e', font: F.calibri, headingStyle: 'plain' },
  { id: 'compact', name: 'Compact (fits more per page)', accent: '#7c2d12', font: F.arial, headingStyle: 'line' },
  { id: 'sidebar', name: 'Two columns (for people, weaker for CV scanners)', accent: '#334155', font: F.arial, headingStyle: 'line',
    sidebar: ['skills', 'personal'] },
];
export const getTemplate = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
