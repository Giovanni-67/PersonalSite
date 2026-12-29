import { projects } from '../../data/portfolio.js'
import { skillCategories, neighbors, projectId } from './skillNetwork.js'
import { skillEvidence } from './skillEvidence.js'

// The four presentation groups follow the approved visual reference.
// Paired HTML/CSS shares a lantern but both original skill identities remain.
const row = (label, names) => ({label, items:names.map(name => ({
  name, members:name==='HTML/CSS' ? ['HTML','CSS'] : [name],
}))})
export const groupedSkills = [
  row('Programming and Web',['Java','Python','HTML/CSS','JavaScript','SQL','TypeScript','C++']),
  row('Frameworks and Data',['React','Next.js','Node.js','Flask','PostgreSQL','Vite']),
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
  'Gemini (proposed)':'Project Integrations',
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
// Keep HTML/CSS a single badge. A direct HTML-only relationship is
// explicitly identified, never presented as CSS use. Project filtering
// still exposes only the matching member(s).
export function evidenceFor(item) {
  const links=projects.flatMap(project=>{
    const id=projectId(project)
    const matches=item.members.filter(member=>neighbors(member).some(peer=>peer.id===id))
    if(!matches.length)return []
    const node=neighbors(matches[0]).find(peer=>peer.id===id)
    return [{...node,members:matches,label:matches.length===item.members.length?node.label:node.label+' ('+matches.join('/')+' only)'}]
  })
  const record=skillEvidence[item.name]
  const note=item.name==='HTML/CSS'
    ? 'HTML structures a webpage; CSS styles its layout. Built responsive interfaces and HTML fixtures for browser replay.'
    : record.note
  return {note,links,context:record?.context}
}
