import test from 'node:test'
import assert from 'node:assert/strict'
import { projects, courses, experience } from '../src/data/portfolio.js'

test('Newton leads the requested project sequence without placeholders', () => {
  assert.deepEqual(projects.map(project => project.variant), ['newton', 'exam', 'minecraft', 'slo', 'rewind', 'redis'])
  assert.equal(new Set(projects.map(project => project.title)).size, projects.length)
})

test('in-progress projects are clearly labeled', () => {
  for (const variant of ['slo', 'rewind', 'redis']) {
    assert.equal(projects.find(project => project.variant === variant).status, 'Currently Building')
  }
  assert.match(projects.find(project => project.variant === 'rewind').description, /in development/)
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
  assert.deepEqual(courses.map(course => course.code), ['CSC 2001', 'CSC 1000', 'CIT 230', 'CS 202', 'CIT 130', 'CIT 260', 'CIT 180', 'CIT 129', 'AP CS A'])
  assert.equal(new Set(courses.map(course => course.code)).size, courses.length)
  for (const course of courses) {
    assert.ok(course.title.trim())
    assert.ok(course.summary.trim())
  }
})

test('portfolio identifies the current exam database and retains only approved experience entries', () => {
  assert.deepEqual(projects.find(project => project.variant === 'exam').stack, ['Python', 'Flask', 'PostgreSQL'])
  assert.deepEqual(experience.map(entry => [entry.id, entry.organization]), [
    ['tsa', 'Technology Student Association'],
    ['coder-school', 'theCoderSchool'],
    ['hack-club', 'Hack Club'],
    ['csai', 'CSAI Club, Cal Poly'],
  ])
  assert.equal(new Set(experience.map(entry => entry.id)).size, experience.length)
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
