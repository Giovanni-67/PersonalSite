const records = {
  newton: {
    photo: 'newton.png', alt: 'Newton presentation cover asking what if every student had a personal tutor.',
    source: 'https://github.com/Giovanni-67/newton',
    problem: 'A student can know where they got stuck without knowing how to describe the mistake to a tutor.',
    decision: 'Keep recognition and verification separate. A student reviews the transcription before a deterministic checker evaluates the two sides using exact rational arithmetic.',
    limit: 'The deployed demo verifies supported distributive-property expansions. An expanded local checker supports selected tasks from arithmetic through Calculus I; broader handwriting accuracy is unmeasured. Voice tutoring runs locally. Signed-in learning history stores derived observations.',
    layers: [
      ['Whiteboard', 'Excalidraw supplies the handwritten input. A worksheet can sit alongside as a reference.'],
      ['Recognition & Review', 'Groq-hosted Qwen transcribes the handwriting. The student compares and confirms the draft, including any mistakes.'],
      ['Exact Verification', 'The checker expands both sides of the confirmed equation and identifies a missed multiplication before offering a targeted hint.'],
    ],
    question: 'Choose A Handwriting Sample', action: 'Trace Handwriting',
    examples: [
      { name: 'Missed distribution', steps: [['Handwritten Work', '7(6k + 2) = 42k + 2'], ['Confirmed Transcription', '7(6k + 2) = 42k + 2'], ['Contextual Hint', 'What happens when you multiply 7 by the second term, 2?']] },
      { name: 'Correct expansion', steps: [['Handwritten Work', '7(6k + 2) = 42k + 14'], ['Confirmed Transcription', '7(6k + 2) = 42k + 14'], ['Exact Comparison', 'Both sides expand to 42k + 14.']] },
    ],
  },
  exam: {
    photo: 'exam-registration.webp', alt: 'Students seated at desks in an examination room.', source: 'https://github.com/Giovanni-67/ExamRegistration',
    problem: 'Students need to choose an available exam session while instructors manage sessions and capacity.',
    decision: 'The registration route checks the student’s existing reservation and rechecks capacity under a database lock before inserting a new registration.',
    limit: 'The example uses one fictional session and a local seat count. The full application requires sign-in and a configured database; the public demo is not deployed.',
    layers: [
      ['Student Portal', 'A signed-in student chooses an exam session from the available appointments.'],
      ['Flask Registration', 'The route checks for an existing booking, then checks session capacity before creating a new booking.'],
      ['PostgreSQL Records', 'A registration joins a student to an exam session. Instructors and administrators manage the sessions made available.'],
    ],
    question: 'Choose A Booking Request', action: 'Submit Sample Request',
    examples: [
      { name: 'One seat available', steps: [['Student Request', 'Book the afternoon exam'], ['Capacity Check', '11 of 12 seats booked'], ['Registration Record', 'Booking confirmed · 12 of 12 seats']] },
      { name: 'Session full', steps: [['Student Request', 'Book the afternoon exam'], ['Capacity Check', '12 of 12 seats booked'], ['Registration Record', 'Session full · no new booking']] },
      { name: 'Already registered', steps: [['Student Request', 'Book the afternoon exam'], ['Existing Booking', 'Active registration found'], ['Registration Record', 'Existing booking retained']] },
    ],
  },
  minecraft: {
    photo: 'minecraft.webp', alt: 'A Minecraft town with block-built streets and towers.',
    problem: 'Small changes to kit behavior affect the balance of play on WindPvP. Contributions need to fit the founder’s existing Java codebase.',
    decision: 'The Archer change scales hit damage with distance. This example isolates that contribution from the server’s other mechanics.',
    limit: 'This local range comparison covers the documented Archer distance bands. It omits the rest of the multiplayer combat system.',
    layers: [
      ['Player Action', 'An Archer lands a ranged hit at a given distance.'],
      ['Archer Rules', 'The contribution assigns different hit outcomes to the documented distance bands.'],
      ['Hit Outcome', 'Damage increases through the first three bands. The 35+ block band has a headshot outcome.'],
    ],
    question: 'Choose Shot Distance', action: 'Resolve Hit',
    examples: [[22, '20–25 blocks', '4 hearts'], [27, '25–30 blocks', '6 hearts'], [32, '30–35 blocks', '8 hearts'], [38, '35+ blocks', 'Headshot']].map(([range, band, outcome]) => ({
      name: range + ' blocks', steps: [['Archer Hit', range + ' blocks from target'], ['Distance Band', band], ['Hit Outcome', outcome]],
    })),
  },
  slo: {
    photo: 'cal-poly-slo.webp', alt: 'Aerial view of the Cal Poly San Luis Obispo campus.', source: 'https://github.com/Giovanni-67/Cal-Poly-Opportunities',
    problem: 'Club and research opportunities are spread across different campus sources. Students need a way to find options relevant to their interests.',
    decision: 'Associate catalog entries with types, interests, majors, and official sources so a match can be explained and checked.',
    limit: 'This example filters three catalog records. Schedules, openings, and participation details depend on the official source.',
    layers: [
      ['Source Catalog', 'Records contain an opportunity name, type, topic tags, and a link to a campus source.'],
      ['Interest Filter', 'The example matches the selected interest against tags on three actual catalog entries.'],
      ['Matches', 'Matching records retain their names and source context for a student to explore.'],
    ],
    question: 'Filter The Sample Catalog', action: 'Apply Interest',
    examples: [['Hardware', 'Cal Poly Robotics Club · Engineering Summer Research'], ['Cybersecurity', 'CP Security Education Club'], ['Research', 'Engineering Summer Research']].map(([tag, matches]) => ({
      name: tag, steps: [['Sample Catalog', 'Robotics Club · Engineering Summer Research · Security Education Club'], ['Interest Tag', tag], ['Matching Records', matches]],
    })),
  },
  rewind: {
    photo: 'rewind.webp', alt: 'An illustration of a figure inspecting a display through a magnifying glass.',
    problem: 'A bug report can leave developers without the sequence of events needed to reproduce a failure. Browser activity can also contain sensitive information.',
    decision: 'The proposed SDK redacts sensitive input before a timeline is stored or sent for analysis. The planned analysis and reproduction steps consume that sanitized timeline.',
    limit: 'Rewind is a design concept, not a released product. This example uses fictional events and a prewritten test illustration. It captures no visitor activity and calls no external model.',
    layers: [
      ['Browser Events', 'The planned SDK captures interactions and errors leading up to a failure.'],
      ['Privacy Filter', 'The proposed privacy filter would remove sensitive input before downstream storage or transmission.'],
      ['Test Draft', 'The design uses Gemini to draft a Playwright reproduction from a sanitized timeline for a controlled environment.'],
    ],
    question: 'Choose A Sample Failure', action: 'Trace Sample Failure',
    examples: [
      { name: 'Form submission', steps: [['Fixture Events', 'Fill email field → submit → form error'], ['Sanitized Timeline', 'Email value [redacted] → submit → form error'], ['Illustrative Test', 'fill(email, fixture) → click(Submit) → check error']] },
      { name: 'Settings save', steps: [['Fixture Events', 'Edit profile name → save → error'], ['Sanitized Timeline', 'Profile value [redacted] → save → error'], ['Illustrative Test', 'fill(name, fixture) → click(Save) → check error']] },
    ],
  },
  redis: {
    photo: 'redis.webp', alt: 'A diagram of network service data structures.',
    problem: 'When multiple clients operate on the same key, the order in which requests are handled changes what each client observes.',
    decision: 'A threaded TCP service accepts commands from multiple clients and persists data in JSON. This example varies the order of SET and GET on an initially empty key.',
    limit: 'This simplified Redis-inspired learning project is not Redis itself. The examples show two possible local request orders, with no guarantee about lock behavior or production throughput.',
    layers: [
      ['TCP Clients', 'Two clients submit commands that refer to the same key.'],
      ['Command Service', 'The server supports PING, SET, GET, and DEL. Multiple clients can connect through threads.'],
      ['Shared Data', 'The current value depends on request order. The project also supports JSON-based persistence.'],
    ],
    question: 'Choose Request Order', action: 'Run Requests',
    examples: [
      { name: 'SET then GET', steps: [['Clients A And B', 'A: SET score 7 · B: GET score'], ['Service Order', 'SET score 7 → GET score'], ['Client B Reads', '7']] },
      { name: 'GET then SET', steps: [['Clients A And B', 'A: SET score 7 · B: GET score'], ['Service Order', 'GET score → SET score 7'], ['Client B Reads', 'No value · the write follows the read']] },
    ],
  },
}

export const studyFor = project => records[project.variant]
export const photoUrl = (project, gallery = false) => {
  const photo = studyFor(project).photo
  return import.meta.env.BASE_URL + 'assets/projects/' + (gallery ? 'gallery/' + photo.replace(/\.[^.]+$/, '.webp') : photo)
}
