import test from 'node:test'
import assert from 'node:assert/strict'
import { skills, projects } from '../src/data/portfolio.js'
import { groupedSkills, listedSourceSkills, visibleSkillGroups, evidenceFor } from '../src/components/skills/skillPresentation.js'
import { neighbors, projectId } from '../src/components/skills/skillNetwork.js'
import { skillEvidence, skillsForProject } from '../src/components/skills/skillEvidence.js'

test('skills use topic groups rather than implied proficiency tiers', () => {
  assert.deepEqual(skills.map(group => group.label), [
    'Programming & Web Languages', 'Frameworks & Data',
    'Tools & Platforms', 'Areas Of Interest', 'Spoken languages',
  ])
  assert.doesNotMatch(JSON.stringify(skills), /concepts explored|currently expanding|binary trees|TCP sockets|multithreading|race conditions/i)
  const interests = skills.find(group => group.label === 'Areas Of Interest').items
  for (const area of ['Frontend development', 'UI design and interaction', 'Backend development']) {
    assert.ok(interests.includes(area), area)
  }
})

test('bilingual fluency is separate from programming languages', () => {
  assert.deepEqual(skills.find(group => group.label === 'Spoken languages').items, ['English (native/bilingual)', 'Mandarin (native/bilingual)'])
  assert.deepEqual(skills.find(group => group.label === 'Programming & Web Languages').items, ['Java', 'Python', 'C++', 'JavaScript', 'TypeScript', 'SQL', 'HTML', 'CSS'])
})

test('skill groups have unique labels and nonempty, unique items', () => {
  assert.equal(new Set(skills.map(group => group.label)).size, skills.length)
  for (const group of skills) {
    assert.ok(group.items.length > 0)
    assert.ok(group.items.every(item => typeof item === 'string' && item.trim()))
    assert.equal(new Set(group.items).size, group.items.length)
  }
})

test('approved displayed group map keeps all original identities and the HTML/CSS pairing', () => {
  assert.deepEqual(groupedSkills.map(g=>[g.label,g.items.map(item=>item.name)]), [
    ['Programming and Web',['Java','Python','HTML/CSS','JavaScript','SQL','TypeScript','C++']],
    ['Frameworks and Data',['React','Next.js','Node.js','Flask','PostgreSQL','MySQL','GSAP','Vite']],
    ['Tools and Platforms',['Git','GitHub','Maven','Supabase','Vercel','Vitest','Playwright']],
    ['Project Integrations',['Groq','Qwen','Deepgram','Google OAuth','VLM integration']],
  ])
  const ids=groupedSkills.flatMap(g=>g.items.flatMap(item=>item.members))
  assert.deepEqual([...ids].sort(),[...listedSourceSkills].sort())
  assert.equal(new Set(ids).size,28)
})

test('every source-backed project filter and evidence link uses direct graph membership', () => {
  for(const project of projects) {
    const id=projectId(project)
    const directlyUsed=neighbors(id).filter(n=>n.category!=='Areas Of Interest').map(n=>n.label)
    const shown=visibleSkillGroups(id).flatMap(g=>g.items)
    assert.deepEqual([...shown.flatMap(item=>item.members)].sort(),[...directlyUsed].sort())
    for(const item of shown) {
      const proof=evidenceFor(item)
      assert.ok(proof.links.some(link=>link.id===id),item.name)
      assert.ok(proof.links.every(link=>link.members.length && link.members.every(member=>item.members.includes(member)&&neighbors(member).some(n=>n.id===link.id))))
    }
  }
  const paired=groupedSkills[0].items.find(item=>item.name==='HTML/CSS')
  assert.deepEqual(evidenceFor(paired).links.map(n=>n.project.variant),['newton','exam','slo','rewind'])
  assert.deepEqual(evidenceFor(paired).links.find(n=>n.project.variant==='rewind').members,['HTML'])
  assert.match(evidenceFor(paired).links.find(n=>n.project.variant==='rewind').label,/HTML only/)
  const mysql=groupedSkills[1].items.find(item=>item.name==='MySQL')
  assert.deepEqual(evidenceFor(mysql).links.map(n=>n.project.variant),['exam'])
  assert.match(evidenceFor(mysql).note,/original.*migrated/i)
})

test('all 27 selectable cards have audited use or accurate coursework/portfolio context',()=>{
  const cards=groupedSkills.flatMap(group=>group.items)
  assert.equal(cards.length,27)
  for(const item of cards){
    const {note,links,context}=evidenceFor(item)
    assert.ok(note.length>25,item.name)
    assert.doesNotMatch(note,/No linked project|^Used in$/i)
    assert.ok(links.length||context,item.name)
    for(const member of item.members)assert.ok(skillEvidence[member],member)
  }
  assert.deepEqual(cards.filter(item=>!evidenceFor(item).links.length).map(item=>item.name),['C++','GSAP','Vite'])
  assert.deepEqual(skillsForProject('newton').filter(name=>['React','Node.js','Vitest','Vercel','Playwright'].includes(name)),['React','Node.js','Vercel','Vitest','Playwright'])
  assert.match(skillEvidence.GSAP.note,/earlier.*no longer/i)
  assert.match(skillEvidence['Gemini (proposed)'].note,/proposed.*without a model/i)
  assert.equal(skillEvidence['C++'].context.href,'#education')
  assert.equal(skillEvidence.Vite.context.href,'https://github.com/Giovanni-67/PersonalSite')
  assert.ok(!skillsForProject('rewind').includes('GitHub'))
})
