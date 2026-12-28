export const projects = [
  {
    title: 'Newton — AI Study Companion',
    variant: 'newton',
    category: 'Entrepreneurial experience',
    context: 'Team Twofold · Cal Poly AI Hackathon · November 2026',
    stack: ['TypeScript', 'Next.js', 'Supabase'],
    description: 'An AI math tutor that helps students understand where they went wrong. I built handwriting review and step-by-step answer checking for selected topics from arithmetic to Calculus I.',
    details: [
      'Integrated Groq-hosted Qwen handwriting recognition with student review before checking.',
      'Used exact arithmetic to verify supported distributive-property expansions in the deployed demo.',
      'Expanded and tested the local symbolic checker for selected topics from arithmetic through Calculus I; broader handwriting accuracy is not yet measured.',
      'Added Google sign-in and Supabase learning history with row-level security.',
      'Built local Deepgram voice tutoring for spoken hints.',
    ],
    url: 'https://newton-weld-gamma.vercel.app',
  },
  {
    title: 'Exam Registration System',
    variant: 'exam',
    category: 'Technical project',
    stack: ['Python', 'Flask', 'PostgreSQL'],
    context: 'CIT 260: Systems Analysis and Design · Aug–Dec 2025',
    description: 'An app that lets students book exams and instructors manage sessions. I built both portals and safeguards against duplicate bookings and overbooking.',
    details: [
      'Built the frontend, Flask backend, and relational database, originally MySQL and later migrated to PostgreSQL',
      'Connected secure login and role-based access to instructor/admin exam creation and student registration',
      'Practiced both Waterfall planning and Agile iteration, comparing the two approaches',
      'Worked through requirements, design, testing, and deployment preparation; the public demo is not deployed',
    ],
  },
  {
    title: 'WindPvP — Minecraft Server Development',
    variant: 'minecraft',
    category: 'Professional experience',
    context: 'Unpaid contributor · WindPvP · Aug 2026–present',
    stack: ['Java', 'Velocity', 'Maven', 'Git/GitHub'],
    description: 'A competitive Minecraft server. I helped improve its gameplay by rebalancing four character classes in a live update based on player feedback.',
    details: [
      'Collaborated directly with the server founder to rebalance damage, healing, and movement across four classes',
      'Added /discord to print the community’s Discord link',
      'Updated Angel to restore two Chemist health potions instead of one',
      'Rebalanced Archer: 4 hearts at 20–25 blocks, 6 at 25–30, 8 at 30–35, and headshots at 35+',
      'Submitted GitHub pull requests and checked builds with Maven',
      'Gave Heavy Speed I by default',
      'Combined Paladin’s resistance and regeneration discs so its items fit the hotbar',
    ],
  },
  {
    title: 'SLO Opportunities',
    variant: 'slo',
    url: 'https://giovanni-67.github.io/Cal-Poly-Opportunities/',
    category: 'Independent project',
    context: 'Independent campus guide, unaffiliated with Cal Poly',
    stack: ['JavaScript', 'HTML', 'CSS'],
    description: 'A guide to finding Cal Poly clubs, research and competitions in one place. I built matching by major or interest, with links to official sources.',
    details: ['Search and filter a sourced opportunity catalog', 'Expandable details with matching explanations and official links', 'Keyboard-accessible browsing and responsive layouts'],
  },
  {
    title: 'Rewind',
    variant: 'rewind',
    category: 'Independent project',
    status: 'Design concept',
    stack: ['JavaScript SDK', 'Gemini', 'Playwright'],
    description: 'A concept for helping developers reproduce website bugs. I designed a privacy-first AI workflow that would redact sensitive input before drafting a test.',
    details: [
      'A lightweight SDK is designed to capture interactions and errors leading up to a failure, with sensitive data redacted before storage or transmission.',
      'The proposed Gemini step would analyze the sanitized timeline and draft a Playwright test for a controlled environment.',
      'The planned dashboard shows the timeline, suspected cause, generated test, and reproduction result.',
    ],
  },
  { title: 'Redis-Inspired Network Service', variant: 'redis', category: 'Technical project', context: 'Personal learning project', stack: ['Python', 'TCP sockets', 'Threading', 'JSON'], description: 'I built a small Redis-inspired server to learn TCP networking, concurrency and persistence. It lets multiple clients store and retrieve data, with changes saved across restarts.', details: ['Implemented PING, SET, GET, and DEL commands', 'JSON-based data persistence', 'Multithreaded support for multiple clients'] },
]

export const experience = [
  { id: 'coder-school', role: 'Teaching Assistant', organization: 'theCoderSchool', date: 'May 2024 – Aug 2024', description: 'Guided elementary and middle school students through Python exercises, breaking coding problems into manageable steps and explaining technical concepts in plain language.' },
  { id: 'hack-club', role: 'Founder', organization: 'Hack Club', date: 'Aug 2024 – May 2026', description: 'Led weekly coding sessions for approximately 30 peers, helping members apply programming concepts by developing small projects to establish a strong foundation in programming fundamentals.' },
  { id: 'tsa', role: 'State Competition Award', organization: 'Technology Student Association', date: 'Feb 2024', description: 'Placed 2nd in a state-level competitive coding event and qualified for TSA Nationals.' },
  { id: 'csai', role: 'Member', organization: 'CSAI Club, Cal Poly', date: 'Current', description: 'Member of Cal Poly’s computer science and AI community.' },
]

export const education = [
  { school: 'Cal Poly San Luis Obispo', program: 'Bachelor of Science, Computer Science', date: 'CURRENT', detail: 'Currently attending. Expected graduation: May 2029.', gpa: 'GPA: 4.00 / 4.00' },
  { school: 'College of Southern Nevada', program: 'Associate of Arts, Computer Science', date: 'AUG 2024 – MAY 2026', detail: 'Completed through dual enrollment while in high school, emphasizing computer science, mathematics, and college-level coursework.', gpa: 'GPA: 3.97 / 4.00' },
  { school: 'College of Southern Nevada High School', program: 'High School Diploma', date: 'AUG 2022 – MAY 2026', detail: 'Valedictorian', gpa: 'GPA: 4.00 unweighted / 4.95 weighted' },
]

// Newest first, following Giovanni’s course sequence. Courses taken together
// remain adjacent; catalog numbering is not a substitute for chronology.
export const courses = [
  { code: 'CSC 2001', title: 'Data Structures', summary: 'Designs and analyzes data structures in Java, choosing representations to fit a problem and comparing mutable with immutable data. Develops structural recursion and divide-and-conquer algorithms such as merge sort, traces function calls and scope, and evaluates average- and worst-case behavior. Emphasizes decomposition, debugging, and tests alongside implementation.', source: 'https://www.brinckerhoff.org/clements/2268-csc2001/index.html', sourceLabel: 'Course outline' },
  { code: 'CIT 230', title: 'Advanced Java', summary: 'Extends object-oriented Java programming through inheritance and polymorphism. Applies those concepts in programs with graphical displays, basic animation, and multimedia elements, connecting class design with interactive application behavior. Builds directly on the Java foundations established in CIT 130.', sourceNote: 'Lina Shoshani · Spring 2026 instructor syllabus' },
  { code: 'CS 202', title: 'Computer Science II', summary: 'Develops larger C++ programs using classes, abstract data types, inheritance, composition, operator overloading, and templates. Covers pointers, dynamic arrays, linked lists, stacks, queues, recursion, searching, and sorting, with string and file processing. Emphasizes program specification, design, testing, and debugging rather than isolated syntax exercises.', source: 'https://bellagio.csn.edu/~kmess/syllabi/cs202-syllabus.pdf', sourceLabel: 'Instructor syllabus' },
  { code: 'CIT 130', title: 'Beginning Java', summary: 'Develops Java programs using classes, objects, loops, decisions, data structures, and modular design. Covers file input/output, error handling, and graphical displays built with GUI components. Emphasizes solving problems with the language’s syntax and semantics, alongside consistent programming style and documentation.', sourceNote: 'Lina Shoshani · Fall 2025 instructor syllabus' },
  { code: 'CIT 260', title: 'Systems Analysis & Design', summary: 'Connects the traditional systems development life cycle with Agile methods, Scrum roles, and stakeholder responsibilities. Covers gathering requirements, assessing feasibility, and producing project plans, data flow diagrams, entity diagrams, and decision trees. The course project uses Jira sprints, planning, reviews, and retrospectives alongside database, interface, and implementation design.', sourceNote: 'Karen Coombs · Fall 2025 instructor syllabus' },
  { code: 'CIT 180', title: 'Database Concepts & SQL', summary: 'Introduces data modeling and relational database design alongside hands-on SQL. Connects the structure of a database with the queries used to work with its data, building a foundation for designing relational systems and expressing data requests in Structured Query Language.', source: 'https://www.csn.edu/jumpstart', sourceLabel: 'Course description' },
  { code: 'CIT 129', title: 'Introduction to Programming', summary: 'Builds algorithmic problem-solving skills with RAPTOR and Python. Covers calculations, input/output, selection and repetition structures, arrays, Python lists, and functions, with an introduction to number systems. Emphasizes translating a sequence of steps into a working program and using readable code and documentation.', sourceNote: 'James Pristas · Spring 2025 instructor syllabus' },
  { code: 'AP CS A', title: 'AP Computer Science A', summary: 'Introduces college-level computer science through Java. Covers using objects and methods, selection and iteration, class design, and data collections such as arrays, ArrayLists, and two-dimensional arrays. Develops the ability to design algorithms, implement and test programs, analyze code, and document solutions.', source: 'https://apstudents.collegeboard.org/courses/ap-computer-science-a', sourceLabel: 'College Board course overview' },
]

export const skills = [
  { label: 'Programming & Web Languages', items: ['Java', 'Python', 'C++', 'JavaScript', 'TypeScript', 'SQL', 'HTML', 'CSS'] },
  { label: 'Frameworks & Data', items: ['React', 'Next.js', 'Node.js', 'Flask', 'PostgreSQL', 'MySQL', 'Google OAuth', 'GSAP', 'Vite'] },
  { label: 'Tools & Platforms', items: ['Git', 'GitHub', 'Maven', 'Supabase', 'Vercel', 'Groq', 'Qwen', 'Deepgram', 'VLM integration', 'Vitest', 'Playwright'] },
  { label: 'Areas Of Interest', items: ['Frontend development', 'UI design and interaction', 'Backend development', 'Artificial intelligence and machine learning', 'System design'] },
  { label: 'Spoken languages', items: ['English (native/bilingual)', 'Mandarin (native/bilingual)'] },
]
