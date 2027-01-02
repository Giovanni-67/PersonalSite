import { studyFor } from '../src/data/projectStudies.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { projects, courses, experience, education } from '../src/data/portfolio.js'

test('Newton leads the requested project sequence without placeholders', () => {
  assert.deepEqual(projects.map(project => project.variant), ['newton', 'exam', 'minecraft', 'slo', 'rewind', 'redis'])
  assert.equal(new Set(projects.map(project => project.title)).size, projects.length)
})

test('poster summaries distinguish real implementations, local verification and proposed work', () => {
  const by = variant => projects.find(project => project.variant === variant)
  for (const project of projects) {
    assert.doesNotMatch([project.status, project.description].join(' '), /currently building/i)
    assert.ok(project.description.length <= 190, project.title + ': concise poster copy')
  }
  assert.match(by('newton').description, /AI math tutor/)
  assert.match(by('newton').details.join(' '), /local version/)
  assert.match(by('newton').details.join(' '), /step-by-step answer checking for selected topics from arithmetic to Calculus I/)
  assert.match(by('exam').description, /students book exams and instructors manage sessions/)
  assert.match(by('exam').details.join(' '), /public demo is not deployed/)
  assert.equal(by('minecraft').title, 'WindPvP — Minecraft Server Development')
  assert.match(by('minecraft').context, /Java contributor/)
  assert.match(by('minecraft').details.join(' '), /server founder/)
  assert.doesNotMatch(by('minecraft').description, /unpaid contributor/i)
  assert.match(by('minecraft').description, /50\+ unique players/)
  assert.match(by('minecraft').description, /four character classes/)
  assert.match(by('slo').description, /Cal Poly clubs, research and competitions/)
  assert.equal(by('slo').status, undefined)
  assert.equal(by('rewind').status, 'In Progress')
  assert.match(by('rewind').description, /with consent/)
  assert.match(by('rewind').details.join(' '), /public source contains the original checkout workflow/)
  assert.match(studyFor(by('rewind')).roadmap, /planned integrations, not features of the current runner/)
  assert.equal(by('redis').title, 'Redis-Inspired Network Service')
  assert.match(by('redis').description, /learn TCP networking, concurrency and persistence/)
  assert.match(by('redis').description, /saved across restarts/)
  assert.equal(by('redis').status, undefined)
})

test('experience descriptions use the approved December 27 resume wording', () => {
  const by = id => experience.find(entry => entry.id === id)
  assert.equal(by('coder-school').description, 'Guided elementary and middle school students through Python exercises, breaking coding problems into manageable steps and explaining technical concepts in plain language.')
  assert.equal(by('hack-club').description, 'Led weekly coding sessions for approximately 30 peers, helping members apply programming concepts by developing small projects to establish a strong foundation in programming fundamentals.')
})

test('every card has complete, nonempty display content and unique details', () => {
  for (const project of projects) {
    for (const key of ['title', 'variant', 'description']) {
      assert.equal(typeof project[key], 'string')
      assert.ok(project[key].trim())
    }
    for (const key of ['stack', 'details']) {
      assert.ok(Array.isArray(project[key]) && project[key].length > 0)
      assert.equal(new Set(project[key]).size, project[key].length)
      assert.ok(project[key].every(value => typeof value === 'string' && value.trim()))
    }
  }
})

test('coursework follows the confirmed newest-first sequence with correct prefixes', () => {
  assert.deepEqual(courses.map(course => course.code), ['CSC 2001', 'CIT 230', 'CS 202', 'CIT 130', 'CIT 260', 'CIT 180', 'CIT 129', 'AP CS A'])
  assert.equal(new Set(courses.map(course => course.code)).size, courses.length)
  for (const course of courses) {
    assert.ok(course.title.trim())
    assert.ok(course.summary.trim())
  }
})

test('portfolio identifies the current exam database and retains only approved experience entries', () => {
  assert.deepEqual(projects.find(project => project.variant === 'exam').stack, ['Python', 'Flask', 'PostgreSQL'])
  assert.deepEqual(experience.map(entry => [entry.id, entry.organization]), [
    ['coder-school', 'theCoderSchool'],
    ['hack-club', 'Hack Club'],
    ['tsa', 'Technology Student Association'],
    ['csai', 'CSAI Club, Cal Poly'],
  ])
  assert.equal(new Set(experience.map(entry => entry.id)).size, experience.length)
  assert.deepEqual(experience.map(({id,date}) => [id,date]), [
    ['coder-school', 'May 2024 – Aug 2024'],
    ['hack-club', 'Aug 2024 – May 2026'],
    ['tsa', 'Feb 2024'],
    ['csai', 'Current'],
  ])
})

test('Cal Poly GPA omits graded-unit annotation and other education GPAs remain unchanged', () => {
  assert.deepEqual(education.map(({gpa}) => gpa), [
    'GPA: 4.00 / 4.00',
    'GPA: 3.97 / 4.00',
    'GPA: 4.00 unweighted / 4.95 weighted',
  ])
})

test('project descriptions reflect the confirmed contributions', () => {
  const minecraft = JSON.stringify(projects.find(project => project.variant === 'minecraft'))
  assert.match(minecraft, /\/discord/)
  assert.doesNotMatch(minecraft, /\/ping|\/ms|latency|Online-player lookup/)
  for (const change of ['two Chemist health potions', '20–25', '25–30', '30–35', '35+', 'Heavy Speed I', 'resistance and regeneration']) {
    assert.ok(minecraft.includes(change), change)
  }
  const exam = JSON.stringify(projects.find(project => project.variant === 'exam'))
  for (const detail of ['instructor/admin', 'student', 'frontend', 'Flask backend', 'PostgreSQL', 'Waterfall', 'Agile']) {
    assert.ok(exam.includes(detail), detail)
  }
})

test('each study adds a distinct overview, problem and worked example', () => {
  for (const project of projects) {
    const { overview, problem, example, decision } = studyFor(project)
    const parts = [project.description, overview, problem, example, decision]
    for (const part of parts) assert.ok(part?.trim(), project.variant)
    assert.equal(new Set(parts).size, parts.length, project.variant)
  }
})

test('only Newton retains the case study photo that is actually rendered', () => {
  for (const project of projects) {
    const study = studyFor(project)
    if (project.variant === 'newton') {
      assert.equal(study.photo, 'newton.png')
      assert.match(study.alt, /personal tutor/)
    } else {
      assert.equal(study.photo, undefined)
      assert.equal(study.alt, undefined)
    }
  }
})
