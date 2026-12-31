// Editor definition. To add a field: add it here, in LIST_FIELDS (model) and in render/document.js.
const DETAILS_HELP = 'One bullet per line. "## Title" = sub-heading, two spaces = sub-bullet, **bold**.';
const dates = [['from', 'From (YYYY-MM)'], ['to', 'To (YYYY-MM or Present)']];

export const BASIC_FIELDS = [
  ['name', 'Full name'], ['headline', 'Headline / target job title'], ['location', 'City, country'], ['phone', 'Phone (+country code)'],
  ['email', 'Email'], ['linkedin', 'LinkedIn URL'], ['github', 'GitHub URL'], ['website', 'Website'],
];

export const LISTS = {
  experience: { add: 'Add position', fields: [['title', 'Job title'], ['company', 'Company'], ['location', 'Location'], ['subtitle', 'Department / project'], ...dates,
    ['details', DETAILS_HELP, 'area'], ['tools', 'Tools (comma separated)'], ['platform', 'Platform']] },
  education: { add: 'Add education', fields: [['degree', 'Degree'], ['institution', 'University / school'], ['location', 'Location'], ...dates, ['details', DETAILS_HELP, 'area']] },
  courses: { add: 'Add course', fields: [['name', 'Course / certificate'], ['provider', 'Provider'], ...dates, ['details', DETAILS_HELP, 'area']] },
  skills: { add: 'Add skill group', fields: [['category', 'Group (e.g. Programming Languages)'], ['items', 'Skills, comma or line separated', 'area']] },
  projects: { add: 'Add project', fields: [['name', 'Project name'], ['description', 'What it does and with what', 'area']] },
  languages: { add: 'Add language', fields: [['name', 'Language'], ['level', 'Level', 'level']] },
};
