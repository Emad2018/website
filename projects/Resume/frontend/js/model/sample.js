import { normalize, SCHEMA_VERSION } from './resume.js';

/** Fictional person, for trying out templates. */
export const sampleResume = () => normalize({
  schemaVersion: SCHEMA_VERSION,
  basics: { name: 'Alex Example', headline: 'Software Engineer | Embedded Systems', location: 'Utrecht, Netherlands',
    phone: '+31 6 00000000', email: 'alex@example.com', linkedin: 'linkedin.com/in/alex-example', github: 'github.com/alex-example' },
  summary: 'Embedded software engineer with five years of experience in C, AUTOSAR and automated testing.',
  experience: [{ title: 'Embedded Software Engineer', company: 'Example Automotive', location: 'Utrecht', from: '2022-03', to: 'Present',
    details: '## Platform team\nBuilt diagnostic services in **C** for an ECU platform.\nAutomated regression tests with:\n  CANoe and CAPL\n  Python' }],
  education: [{ degree: 'B.Sc. Electrical Engineering', institution: 'Example University', from: '2016', to: '2020' }],
  courses: [{ name: 'Functional Safety (ISO 26262)', provider: 'Example Academy', to: '2023' }],
  skills: [{ category: 'Programming', items: 'C, Python' }, { category: 'Tools', items: 'CANoe, Git, JIRA' }],
  projects: [{ name: 'CAN logger', description: 'Open-source logger for CAN bus traffic.' }],
  personalSkills: 'Teamwork, Communication',
  languages: [{ name: 'Dutch', level: 'Mother tongue' }, { name: 'English', level: 'C1' }],
});
