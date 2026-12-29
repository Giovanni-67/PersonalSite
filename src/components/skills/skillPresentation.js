import { projects } from '../../data/portfolio.js'
import { skillCategories, neighbors, projectId } from './skillNetwork.js'

// The four presentation groups follow the approved visual reference.
// Paired HTML/CSS shares a lantern but both original skill identities remain.
const row = (label, names) => ({label, items:names.map(name => ({
  name, members:name==='HTML/CSS' ? ['HTML','CSS'] : [name],
}))})
export const groupedSkills = [
  row('Programming and Web',['Java','Python','HTML/CSS','JavaScript','SQL','TypeScript','C++']),
  row('Frameworks and Data',['React','Next.js','Node.js','Flask','PostgreSQL','MySQL','GSAP','Vite']),
  row('Tools and Platforms',['Git','GitHub','Maven','Supabase','Vercel','Vitest','Playwright']),
  row('Project Integrations',['Groq','Qwen','Deepgram','Google OAuth','VLM integration']),
]
export const listedSourceSkills = skillCategories.slice(0,3).flatMap(group=>group.items)
export const interests = skillCategories[3]
export const projectOptions = [{value:'all',label:'All Skills'}, ...projects.map(p=>({value:projectId(p),label:p.title}))]
export const displaySkill = name => groupedSkills.flatMap(g=>g.items).find(item=>item.name===name) || {name,members:[name]}

// Existing project-specific source technologies, not additions to All Skills.
const projectOnlyGroups = {
  'Velocity':'Frameworks and Data', 'JSON':'Frameworks and Data',
  'TCP sockets':'Tools and Platforms', 'Threading':'Tools and Platforms',
  'Gemini':'Project Integrations',
}
const existingNames = new Set(listedSourceSkills)
export function visibleSkillGroups(project='all') {
  if(project==='all') return groupedSkills
  const direct = neighbors(project).filter(node=>node.category!==interests.label)
  const names = new Set(direct.map(node=>node.label))
  return groupedSkills.map(group=>{
    const items = group.items.flatMap(item=>{
      const members=item.members.filter(name=>names.has(name))
      return members.length ? [{name:members.length===item.members.length?item.name:members[0],members}] : []
    })
    for(const node of direct) {
      if(!existingNames.has(node.label) && (projectOnlyGroups[node.label] || 'Tools and Platforms')===group.label)
        items.push({name:node.label,members:[node.label]})
    }
    return {...group,items}
  }).filter(group=>group.items.length)
}
const notes = {
  Groq:'Hosts the Qwen model used to read handwritten equations.',
  Qwen:'Transcribes handwritten algebra for students to review before the equation is checked.',
  Deepgram:'Supports spoken hints in the local voice tutor.',
  'Google OAuth':'Signs students in to access their learning history.',
  'VLM integration':'Turns handwriting into a draft equation for student review.',
  'C++':'Coursework in Computer Science II.',
  Java:'Rebalanced four character classes on a live Minecraft server.',
  Python:'Built the Flask registration service and a multithreaded TCP server.',
  SQL:'Used transactional checks to protect exam capacity.',
  TypeScript:'Built the Newton study companion with Next.js.',
}
// A pair links only projects with direct evidence for both members. Do not
// infer project use by traversing the technology-to-technology graph.
export function evidenceFor(item) {
  const links=neighbors(item.members[0]).filter(node=>node.project &&
    item.members.every(member=>neighbors(member).some(peer=>peer.id===node.id)))
  const note=notes[item.name] || (links.length ? 'Used in' : 'No linked project recorded.')
  return {note,links}
}
