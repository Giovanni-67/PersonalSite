// Audited relationships, not inferred from a neighboring technology.
// Test/build tooling and proposed integrations are named
// explicitly instead of presented as application runtime dependencies.
export const skillEvidence = {
  Java: { projects: ['minecraft'], note: 'An object-oriented programming language. Used it to rebalance damage, healing and movement across four WindPvP classes.' },
  Python: { projects: ['exam','redis'], note: 'A general-purpose programming language. Built an exam-booking backend and a multithreaded TCP server.' },
  'C++': { projects: [], note: 'A compiled systems programming language. Applied classes, pointers, templates and data structures in Computer Science II coursework.', context: { label: 'Computer Science II coursework', href: '#education' } },
  JavaScript: { projects: ['newton','exam','slo','rewind'], note: 'The language behind interactive webpages. Built browser features, bug replay scripts and asset tooling.' },
  TypeScript: { projects: ['newton','rewind'], note: 'JavaScript with static type checking. Implemented Newton’s deterministic math checker and Rewind’s typed recorder SDK.' },
  SQL: { projects: ['newton','exam'], note: 'A language for querying relational databases. Used relational schemas for learning history and transactional exam reservations.' },
  HTML: { projects: ['newton','exam','slo','rewind'], note: 'HTML structures webpage content. Built semantic web interfaces and browser replay test fixtures.' },
  CSS: { projects: ['newton','exam','slo'], note: 'CSS controls webpage appearance. Styled responsive study, registration and campus-discovery interfaces.' },
  React: { projects: ['newton'], note: 'A library for building interactive interfaces. Built Newton’s study workspace using reusable React components.' },
  'Next.js': { projects: ['newton'], note: 'A React framework for full-stack web apps. Built Newton’s study interface and server routes using the App Router.' },
  'Node.js': { projects: ['newton','slo','rewind'], note: 'A JavaScript runtime outside the browser. Ran development builds, automated verification and local bug replay.' },
  Flask: { projects: ['exam'], note: 'A lightweight Python web framework. Implemented student bookings, faculty sessions and role-protected routes.' },
  PostgreSQL: { projects: ['newton','exam'], note: 'A relational database system. Enforced exam-booking constraints and persisted Newton’s learning history.' },
  Vite: { projects: [], note: 'A fast development server and web bundler. Builds and serves this interactive React portfolio.', context: { label: 'PersonalSite repository', href: 'https://github.com/Giovanni-67/PersonalSite' } },
  Git: { projects: ['newton','exam','minecraft','slo','rewind'], note: 'A version-control system. Managed feature branches, reviewed changes and reproducible development checkpoints.' },
  GitHub: { projects: ['newton','exam','minecraft','slo'], note: 'A platform for hosting and collaborating on code. Coordinated pull requests, automated checks and GitHub Pages publishing.' },
  Maven: { projects: ['minecraft'], note: 'A Java build and dependency-management tool. Compiled WindPvP plugin changes with managed Java dependencies.' },
  Supabase: { projects: ['newton'], note: 'A backend platform with database and authentication services. Integrated student sign-in and learning history protected by row-level security.' },
  Vercel: { projects: ['newton'], note: 'A platform for deploying web applications. Hosts Newton’s public Next.js study demo.' },
  Vitest: { projects: ['newton'], note: 'A JavaScript and TypeScript testing framework. Automates unit tests for Newton’s math checker and React workspace.' },
  Playwright: { projects: ['newton','slo','rewind'], note: 'A browser automation framework. Verified user journeys and reproduced checkout bugs in real browser sessions.' },
  Groq: { projects: ['newton'], note: 'A service for running AI models. Integrated its vision endpoint for handwritten math transcription.' },
  Qwen: { projects: ['newton'], note: 'A family of AI models supporting text and images. Configured Qwen as Newton’s default Groq model for handwriting review.' },
  Deepgram: { projects: ['newton'], note: 'A speech and voice-AI platform. Integrated real-time voice tutoring in Newton’s voice prototype.' },
  'Google OAuth': { projects: ['newton'], note: 'Secure sign-in using a Google account. Connected Newton students with their saved learning history.' },
  'VLM integration': { projects: ['newton'], note: 'Vision-language models interpret images and text. Converted whiteboard images into editable equations for review before grading.' },
  // Project-filter-only technologies already present in the case studies.
  Velocity: { projects: ['minecraft'], note: 'A proxy API for Minecraft servers. Built Java server commands using Velocity.' },
  'TCP sockets': { projects: ['redis'], note: 'Interfaces for reliable network connections. Implemented client-server command exchange over TCP.' },
  Threading: { projects: ['redis'], note: 'Runs multiple tasks concurrently. Handled concurrent TCP client connections using Python threads.' },
  JSON: { projects: ['redis'], note: 'A text format for structured data. Persisted the key-value store across server restarts.' },
  'Gemini (proposed)': { projects: ['rewind'], note: 'Google’s family of AI models. Planned AI-assisted analysis of redacted debugging timelines.' },
}

export const skillsForProject = variant => Object.entries(skillEvidence)
  .filter(([,record]) => record.projects.includes(variant))
  .map(([name]) => name)
