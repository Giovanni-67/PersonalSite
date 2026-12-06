export const projects = [
  {
    title: 'Newton — AI Study Companion',
    variant: 'newton',
    context: 'Team Twofold · Cal Poly AI Hackathon · November 2026',
    stack: ['TypeScript', 'Next.js', 'Supabase'],
    description: 'An AI study companion that reads handwritten algebra and gives students hints grounded in their own work.',
    details: [
      'Integrated Groq-hosted Qwen handwriting recognition with student review before checking.',
      'Used exact arithmetic to verify supported distributive-property expansions.',
      'Added Google sign-in and Supabase learning history with row-level security.',
      'Built local Deepgram voice tutoring for spoken hints.',
    ],
    url: 'https://newton-weld-gamma.vercel.app',
  },
  {
    title: 'Exam Registration System',
    variant: 'exam',
    stack: ['Python', 'Flask', 'MySQL'],
    context: 'CIT 260: Systems Analysis and Design · Aug–Dec 2025',
    description: 'A full-stack application with student and instructor/admin portals for managing exams and registration.',
    details: [
      'Built the frontend, Flask backend, and relational MySQL database',
      'Connected secure login and role-based access to exam creation and student registration',
      'Practiced both Waterfall planning and Agile iteration, comparing the two approaches',
      'Worked through requirements, design, testing, and deployment to understand the full development lifecycle',
    ],
  },
  {
    title: 'Minecraft Server Development',
    variant: 'minecraft',
    context: 'Developer · WindPvP · Aug 2026–present',
    stack: ['Java', 'Velocity', 'Maven', 'Git/GitHub'],
    description: 'An unpaid contributor working with the founder on a two-person team, learning an existing Java codebase through focused pull requests and Maven build checks.',
    details: [
      'Added /discord to print the community’s Discord link',
      'Updated Angel to restore two Chemist health potions instead of one',
      'Rebalanced Archer: 4 hearts at 20–25 blocks, 6 at 25–30, 8 at 30–35, and headshots at 35+',
      'Gave Heavy Speed I by default',
      'Combined Paladin’s resistance and regeneration discs so its items fit the hotbar',
    ],
  },
  {
    title: 'SLO Opportunities',
    variant: 'slo',
    status: 'Currently Building',
    stack: ['JavaScript', 'HTML', 'CSS'],
    description: 'An independent discovery tool helping Cal Poly students find clubs, research, competitions, and hands-on opportunities by major or interest.',
    details: ['Search and filter a sourced opportunity catalog', 'Expandable details with matching explanations and official links', 'Keyboard-accessible browsing and responsive layouts'],
  },
  {
    title: 'Rewind',
    variant: 'rewind',
    status: 'Currently Building',
    stack: ['JavaScript SDK', 'Gemini', 'Playwright'],
    description: 'An AI-powered, privacy-first debugging platform in development that aims to turn website bug reports into reproducible tests.',
    details: [
      'A lightweight SDK is designed to capture interactions and errors leading up to a failure, with sensitive data redacted before storage or transmission.',
      'Gemini analyzes the sanitized timeline and drafts a Playwright test for a controlled environment.',
      'The planned dashboard shows the timeline, suspected cause, generated test, and reproduction result.',
    ],
  },
  { title: 'Redis-like Network Service', variant: 'redis', status: 'Currently Building', stack: ['Python', 'TCP sockets', 'Threading', 'JSON'], description: 'A learning-oriented TCP client/server service inspired by Redis, built to explore networking, concurrency, and race conditions.', details: ['Implemented PING, SET, GET, and DEL commands', 'JSON-based data persistence', 'Multithreaded support for multiple clients'] },
]

export const experience = [
  { role: 'State Competition Award', organization: 'Technology Student Association', date: 'Feb 2024', description: 'Placed 2nd in a state-level competitive coding event and qualified for TSA Nationals.' },
  { role: 'Teaching Assistant', organization: 'theCoderSchool', date: 'May 2024 – Aug 2024', description: 'Assisted introductory Python instruction for elementary and middle-school students, providing individual support with programming concepts and problem-solving.' },
  { role: 'Founder', organization: 'Hack Club', date: 'Aug 2024 – May 2026', description: 'Founded a Hack Club at my previous school, bringing together approximately 30 peers each week to code, share projects, and mentor beginners.' },
  { role: 'Member', organization: 'CSAI Club, Cal Poly', date: 'Current', description: 'Member of Cal Poly’s computer science and AI community.' },
  { role: 'Member', organization: 'Vibe Coding Club, Cal Poly', date: 'Current', description: 'Member of Cal Poly’s Vibe Coding Club.' },
]

export const education = [
  { school: 'Cal Poly San Luis Obispo', program: 'Bachelor of Science, Computer Science', date: 'CURRENT', detail: 'Currently attending. Expected graduation: May 2029.' },
  { school: 'College of Southern Nevada', program: 'Associate of Arts, Computer Science', date: 'AUG 2024 – MAY 2026', detail: 'Completed through dual enrollment while in high school, emphasizing computer science, mathematics, and college-level coursework.', gpa: 'GPA: 3.97 / 4.00' },
  { school: 'College of Southern Nevada High School', program: 'High School Diploma', date: 'AUG 2022 – MAY 2026', detail: 'Valedictorian', gpa: 'GPA: 4.00 unweighted / 4.95 weighted' },
]

// Newest first, following Giovanni’s course sequence. Courses taken together
// remain adjacent; catalog numbering is not a substitute for chronology.
export const courses = [
  { code: 'CSC 2001', title: 'Data Structures', summary: 'Designs and analyzes data structures in Java, choosing representations to fit a problem and comparing mutable with immutable data. Develops structural recursion and divide-and-conquer algorithms such as merge sort, traces function calls and scope, and evaluates average- and worst-case behavior. Emphasizes decomposition, debugging, and tests alongside implementation.', source: 'https://www.brinckerhoff.org/clements/2268-csc2001/index.html', sourceLabel: 'Course outline' },
  { code: 'CSC 1000', title: 'Computing Majors Orientation', summary: 'Introduces the computing majors and the habits and resources that support academic success. Covers mentoring, building a learning community, personal well-being, and navigating department and university support. Also examines inclusion in computing and the responsibilities computing professionals have to society.', source: 'https://catalog.calpoly.edu/courses/csc/', sourceLabel: 'Catalog description' },
  { code: 'CIT 230', title: 'Advanced Java', summary: 'Continues Beginning Java with more advanced programming and application examples. Builds on the language and object-oriented foundations established in CIT 130, applying Java to more substantial programming problems and examining applications for which the language is designed.', source: 'https://www.csn.edu/sites/default/files/pdf_file/0020/128612/2016-2017generalcatalogstudenthandbook.pdf#page=362', sourceLabel: 'Archived catalog' },
  { code: 'CS 202', title: 'Computer Science II', summary: 'Develops larger C++ programs using classes, abstract data types, inheritance, composition, operator overloading, and templates. Covers pointers, dynamic arrays, linked lists, stacks, queues, recursion, searching, and sorting, with string and file processing. Emphasizes program specification, design, testing, and debugging rather than isolated syntax exercises.', source: 'https://bellagio.csn.edu/~kmess/syllabi/cs202-syllabus.pdf', sourceLabel: 'Instructor syllabus' },
  { code: 'CIT 130', title: 'Beginning Java', summary: 'Introduces Java through control flow and object-oriented programming. Combines decisions and loops with objects and simple graphical displays, then adds file input/output and error handling so programs can work with stored data and respond to failures. Establishes the language foundation used in Advanced Java.', source: 'https://www.csn.edu/sites/default/files/pdf_file/0020/128612/2016-2017generalcatalogstudenthandbook.pdf#page=360', sourceLabel: 'Archived catalog' },
  { code: 'CIT 260', title: 'Systems Analysis & Design', summary: 'Examines how information systems are organized and how their elements and processes work together. Focuses on discovering user requirements, analyzing what a system needs to accomplish, and translating those needs into design specifications. Connects programming experience with the analysis and planning that precede implementation.', source: 'https://www.csn.edu/sites/default/files/pdf_file/0020/128612/2016-2017generalcatalogstudenthandbook.pdf#page=362', sourceLabel: 'Archived catalog' },
  { code: 'CIT 180', title: 'Database Concepts & SQL', summary: 'Introduces data modeling and relational database design alongside hands-on SQL. Connects the structure of a database with the queries used to work with its data, building a foundation for designing relational systems and expressing data requests in Structured Query Language.', source: 'https://www.csn.edu/jumpstart', sourceLabel: 'Course description' },
  { code: 'CIT 129', title: 'Introduction to Programming', summary: 'Introduces algorithmic problem-solving: breaking a task into steps and translating those steps into a working program. Covers user input and output, calculations, decisions, loops, and array processing, with attention to readable code and documentation.', source: 'https://bellagio.csn.edu/~etaghva/courses/cit129_syl_SP23_Etaghva.pdf', sourceLabel: 'Department syllabus' },
  { code: 'AP CS A', title: 'AP Computer Science A', summary: 'Introduces college-level computer science through Java. Covers using objects and methods, selection and iteration, class design, and data collections such as arrays, ArrayLists, and two-dimensional arrays. Develops the ability to design algorithms, implement and test programs, analyze code, and document solutions.', source: 'https://apstudents.collegeboard.org/courses/ap-computer-science-a', sourceLabel: 'College Board course overview' },
]

export const skills = [
  { label: 'Programming & web languages', items: ['Java', 'Python', 'C++', 'JavaScript', 'TypeScript', 'SQL', 'HTML', 'CSS'] },
  { label: 'Frameworks & technologies', items: ['React', 'Next.js', 'Node.js', 'Flask', 'Supabase', 'PostgreSQL', 'MySQL', 'Google OAuth', 'GSAP', 'Vite'] },
  { label: 'Tools & environments', items: ['Git', 'GitHub', 'Maven', 'Vercel', 'Groq', 'Qwen', 'Deepgram', 'VLM integration', 'Vitest', 'Playwright'] },
  { label: 'Areas of interest', items: ['Frontend development', 'UI design and interaction', 'Backend development', 'Artificial intelligence and machine learning', 'Systems and networking'] },
  { label: 'Spoken languages', items: ['English (native/bilingual)', 'Mandarin (native/bilingual)'] },
]
