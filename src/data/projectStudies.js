const records = {
  newton: {
    photo: 'newton.png', alt: 'Newton presentation cover asking what if every student had a personal tutor.',
    source: 'https://github.com/Giovanni-67/newton',
    overview: 'At the Cal Poly AI Hackathon, my team built Newton around a student’s own handwritten work. I worked on the part that turns a line of algebra into a hint the student can act on.',
    problem: 'Imagine writing 7(6k + 2) = 42k + 2. You multiplied the first term by 7. Instead of giving away the answer, Newton can ask, “What happens when you multiply the second term by 7?”',
    example: 'That hint only makes sense if the student really wrote +2. If the handwriting model misread +14, the tutor would be correcting its own mistake. That’s why I put the student in charge of confirming the transcription before checking the math.',
    decision: 'Qwen reads the handwriting. Once the student confirms the line, a separate checker expands both sides using exact arithmetic. The hint can then point to the term that differs.',
    limit: 'The deployed demo verifies supported distributive-property expansions. An expanded local checker supports selected tasks from arithmetic through Calculus I. Broader recognition accuracy is not validated in the deployed demo. Voice tutoring runs locally. Signed-in learning history stores derived observations.',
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
    overview: 'I built two views of the same exam schedule. Instructors create sessions and set capacity. Students can reserve a time, review their appointments and cancel a booking to free up a seat.',
    problem: 'Two students open the same exam schedule. Both see one seat left, and both click Book. Even if each page showed the right count when it loaded, the second request may arrive while the first is still saving.',
    example: 'I had to handle a second race too. One student could submit several requests at once and exceed the three-booking limit. Locking the student record lets the app check that limit in order, while locking the session protects the last seat across different students.',
    decision: 'I moved the final availability check into the booking transaction. New and restored reservations both lock the session before counting seats, so the next request sees the previous booking.',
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
    overview: 'I worked directly with the server founder on a live Java update. My part was translating player feedback into specific rules for how characters deal damage, recover health and move.',
    problem: 'A balance change can come down to a single block. If an Archer lands a shot from 24 blocks away and then from 25, those hits fall into different damage bands. The boundary matters as much as the damage value.',
    example: 'Other classes had a different constraint. A Paladin could have the right abilities and still run out of room to use them. Combining two effects on one disc freed a hotbar slot while keeping both effects available.',
    decision: 'For Archer, I tied damage to distance. The range comparison below lets you check the thresholds one shot at a time.',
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
    overview: 'I built SLO Opportunities for students who have an interest in mind but don’t know which club, lab or event to search for. They can start with a major, combine interests or browse the whole catalog.',
    problem: 'Suppose you want to build a robot. A club might offer weekly build sessions, a lab might need programming help, and a competition might be recruiting a team. Searching one campus directory at a time makes it easy to miss two of those paths.',
    example: 'I wanted students to see why a suggestion appeared. A major can be a useful starting point, but it can also hide a good fit in another department. Students can remove that restriction, compare the reasons for each match and check the original listing before committing.',
    decision: 'I tagged each entry by type, major and interest. The same tags that produce a match also explain it, and each result links back to its source.',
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
    source: 'https://github.com/Giovanni-67/Rewind',
    overview: 'Rewind is an automated bug reproduction and regression-testing project: a developer needs the sequence that caused a failure, not just an error message. I built a privacy-first browser recorder and a verified replay runner that reconstruct supported failures from action identifiers instead of retaining what the user typed.',
    problem: 'A screenshot or exception tells a developer where something went wrong, but often not which interactions caused it. Recording an entire session can expose credentials, form values and personal information. Rewind separates evidence collection from replay so the original defect can be checked without copying the original input.',
    example: 'Consider a checkout that incorrectly reports an empty cart after Add Product, entering an email address and Place Order. The recorder exports only add, email, submit and CART_EMPTY. The same validated plan runs with a synthetic email against a broken fixture, a repaired fixture and one that fails differently; a valid reproduction requires matching the original error and sequence, not just any exception.',
    decision: 'The core workflow is capture, validate, reproduce, verify. DOM event filtering and typed action tokens minimize sensitive evidence at the source; Node.js and Playwright replay a constrained JSON plan and compare actual browser outcomes. The interactive example shows those three verified checkout verdicts.',
    limit: 'The public implementation covers a synthetic checkout. The reusable TypeScript SDK and registration capture fixture were verified locally. This illustration does not record visitors or run the browser runner. Broader network replay and AI-generated regression tests are planned.',
    layers: [
      ['Consent-Gated Recorder', 'JavaScript and the local TypeScript SDK bind approved DOM controls by object identity, check consent and private subtrees, coalesce repeated input events, and normalize errors. Form values are never included in exported action tokens.'],
      ['Evidence & Plan Validation', 'Node.js consumes a versioned JSON contract containing action IDs and a failure code. Runtime validation rejects unsupported plans before opening a replay page; only known actions are interpreted and synthetic inputs are substituted.'],
      ['Verified Browser Replay', 'Playwright executes the approved trace in a new offline Chrome context with intercepted requests, blocked service workers and timeouts. The runner distinguishes a matching error from confirmed success or a different failure.'],
    ],
    roadmap: 'The next architecture pairs rrweb session capture with Microsoft Presidio for PII detection before Gemini drafts test cases. Mock Service Worker and Docker would provide controlled replay, Redis and BullMQ would queue jobs, and delta debugging would minimize failure-preserving sequences into regression tests. These are planned integrations, not features of the current runner.',
    question: 'Choose A Checkout Variant', action: 'Trace Replay',
    examples: [
      { name: 'Broken checkout', steps: [['Captured Tokens', 'add → email → submit'], ['Validated Plan', 'version: 1 / CART_EMPTY'], ['Replay Verdict', 'REPRODUCED']] },
      { name: 'Fixed checkout', steps: [['Captured Tokens', 'add → email → submit'], ['Validated Plan', 'version: 1 / CART_EMPTY'], ['Replay Verdict', 'NOT_REPRODUCED']] },
      { name: 'Unrelated failure', steps: [['Captured Tokens', 'add → email → submit'], ['Validated Plan', 'version: 1 / CART_EMPTY'], ['Replay Verdict', 'DIFFERENT_FAILURE']] },
    ],
  },
  redis: {
    photo: 'redis.webp', alt: 'A diagram of network service data structures.',
    overview: 'I built a Python server that several clients can connect to over TCP. Each client sends commands over its own connection, but they all read and write the same set of keys.',
    problem: 'Imagine two clients sharing a scoreboard. One saves a score of 7 while another asks for the current score. If the key is new, the reader might get 7 or find nothing. The order in which the server handles the commands explains both results.',
    example: 'The two command sequences show what each one can observe. Swapping the order of the read and write changes the reply even though the commands are identical. Restarting the server raises a separate question about which values survive after every connection closes.',
    decision: 'I used Python threads to handle separate connections and a JSON file to keep values across restarts. The example below isolates how request order affects a read.',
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
