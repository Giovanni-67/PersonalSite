// Audited relationships, not inferred from a neighboring technology.
// Historical use, test/build tooling, and proposed integrations are named
// explicitly instead of presented as application runtime dependencies.
export const skillEvidence = {
  Java: { projects: ['minecraft'], note: 'Rebalanced four Java character classes on the WindPvP server.' },
  Python: { projects: ['exam','redis'], note: 'Built the Flask registration service and a multithreaded TCP server.' },
  'C++': { projects: [], note: 'Computer Science II coursework: classes, pointers, templates and data structures.', context: { label: 'Computer Science II coursework', href: '#education' } },
  JavaScript: { projects: ['newton','exam','slo','rewind'], note: 'Built browser interactions and replay scripts; Newton also uses JavaScript build tooling.' },
  TypeScript: { projects: ['newton','rewind'], note: 'Implemented typed math-tutoring logic and the local Rewind recorder SDK.' },
  SQL: { projects: ['newton','exam'], note: 'Used relational schemas, learning-history queries and transactional exam-capacity checks.' },
  HTML: { projects: ['newton','exam','slo','rewind'], note: 'Authored semantic markup, server-rendered pages and the local Rewind test fixture.' },
  CSS: { projects: ['newton','exam','slo'], note: 'Styled responsive interfaces, forms and campus-discovery pages.' },
  React: { projects: ['newton'], note: 'Built Newton’s interactive learning workspace with React components.' },
  'Next.js': { projects: ['newton'], note: 'Uses the App Router for Newton’s study experience and server routes.' },
  'Node.js': { projects: ['newton','slo','rewind'], note: 'Runs Newton’s development/build tooling, SLO’s verification and Rewind’s local replay.' },
  Flask: { projects: ['exam'], note: 'Implemented booking routes, role checks and student/faculty workflows.' },
  PostgreSQL: { projects: ['newton','exam'], note: 'Stores Newton learning history and protects exam bookings with database constraints.' },
  MySQL: { projects: ['exam'], note: 'Original exam-registration database; the current application migrated to PostgreSQL.' },
  GSAP: { projects: [], note: 'Used ScrollTrigger and timelines in an earlier portfolio’s scroll-driven hero and project rail; no longer used in the current build.', context: { label: 'Earlier portfolio animation source', href: 'https://github.com/Giovanni-67/PersonalSite/blob/b61951d/src/components/Hero.jsx' } },
  Vite: { projects: [], note: 'Development server and production bundler for this React portfolio.', context: { label: 'PersonalSite repository', href: 'https://github.com/Giovanni-67/PersonalSite' } },
  Git: { projects: ['newton','exam','minecraft','slo','rewind'], note: 'Tracks project changes, review branches and reproducible local checkpoints.' },
  GitHub: { projects: ['newton','exam','minecraft','slo'], note: 'Hosts shared repositories, pull requests, automated verification and Pages publishing.' },
  Maven: { projects: ['minecraft'], note: 'Manages Java dependencies and builds the Velocity plugin.' },
  Supabase: { projects: ['newton'], note: 'Stores student learning history with row-level security and handles authentication.' },
  Vercel: { projects: ['newton'], note: 'Hosts Newton’s public Next.js demo; local-only features are not implied to be deployed.' },
  Vitest: { projects: ['newton'], note: 'Runs automated unit tests for the math checker and React workspace, not runtime tutoring.' },
  Playwright: { projects: ['newton','slo','rewind'], note: 'Verifies browser journeys in Newton/SLO and replays the local checkout bug in Rewind.' },
  Groq: { projects: ['newton'], note: 'Hosts the Qwen model used to read handwritten equations.' },
  Qwen: { projects: ['newton'], note: 'Transcribes handwritten algebra for students to review before the equation is checked.' },
  Deepgram: { projects: ['newton'], note: 'Supports spoken hints in the local voice tutor.' },
  'Google OAuth': { projects: ['newton'], note: 'Signs students in to access their learning history.' },
  'VLM integration': { projects: ['newton'], note: 'Turns handwriting into a draft equation for student review.' },
  // Project-filter-only technologies already present in the case studies.
  Velocity: { projects: ['minecraft'], note: 'The Minecraft proxy plugin API used by the server command pack.' },
  'TCP sockets': { projects: ['redis'], note: 'Uses TCP connections to exchange commands and responses with clients.' },
  Threading: { projects: ['redis'], note: 'Handles concurrent client connections using Python threads.' },
  JSON: { projects: ['redis'], note: 'Persists the key-value store as JSON across server restarts.' },
  'Gemini (proposed)': { projects: ['rewind'], note: 'Proposed analysis after redaction; the current local replay runs without a model.' },
}

export const skillsForProject = variant => Object.entries(skillEvidence)
  .filter(([,record]) => record.projects.includes(variant))
  .map(([name]) => name)
