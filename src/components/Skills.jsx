import { useEffect, useMemo, useRef, useState } from 'react'
import { projects, skills } from '../data/portfolio'
import SkillGraph from './SkillGraph'
import { categoryNames, graphNodes, graphView, neighbors, projectId, skillCategories, spokenLanguages } from './skillNetwork'
import './Skills.css'

function LanguageList() {
  return <ul className="spoken-language-list">{spokenLanguages.items.map(item => {
    const [language, proficiency] = item.replace(/\)$/, '').split(' (')
    return <li key={language}><strong>{language}</strong><span>{proficiency === 'native/bilingual' ? 'Native / bilingual proficiency' : proficiency}</span></li>
  })}</ul>
}

export default function Skills() {
  const [view, setView] = useState('Network')
  const [category, setCategory] = useState('')
  const [project, setProject] = useState('')
  const [selected, setSelected] = useState('')
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 700px)').matches)
  const detailTitle = useRef(null)
  useEffect(() => {
    const media = matchMedia('(max-width: 700px)')
    const change = () => setCompact(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  const model = useMemo(() => graphView({ category, project, compact }), [category, project, compact])
  const node = graphNodes.get(selected)
  const peers = useMemo(() => selected ? neighbors(selected) : [], [selected])
  const related = useMemo(() => new Set(peers.map(peer => peer.id)), [peers])

  function focusProject(id) {
    setCategory('')
    setProject(id)
    setSelected(id)
  }

  function choose(id, fromDetails = false) {
    if (graphNodes.get(id)?.project) focusProject(id)
    else {
      if (!model.nodes.some(n => n.id === id)) {
        const group = graphNodes.get(id).category
        setCategory(categoryNames.has(group) ? group : 'all-connections')
        setProject('')
      }
      setSelected(id)
    }
    if (fromDetails) requestAnimationFrame(() => detailTitle.current?.focus({ preventScroll: true }))
  }

  function relationList(title, list) {
    if (!list.length) return null
    return <div className="skill-detail__group"><p>{title}</p><ul>{list.map(peer => <li key={peer.id}>
      <button type="button" onClick={() => choose(peer.id, true)}>{peer.project?.title || peer.label}</button>
    </li>)}</ul></div>
  }

  return <section id="skills" className="skill-section" aria-labelledby="skills-heading">
    <div className="skill-section__inner">
      <div className="skill-section__header"><h2 id="skills-heading">Skills</h2>
        <div className="skill-views" role="group" aria-label="Skills view">{['Network', 'List'].map(name =>
          <button type="button" key={name} aria-pressed={view === name} onClick={() => setView(name)}>{name}</button>)}</div>
      </div>
      {view === 'List' ? <div className="skill-inventory">{skills.map(group => <div key={group.label} className="skill-inventory__row">
        <h3>{group.label}</h3>{group.label === spokenLanguages.label ? <LanguageList /> : <p>{group.items.join(' · ')}</p>}
      </div>)}</div> : <>
        <div className="skill-filters">
          <label>Category<select value={category} onChange={event => { setCategory(event.target.value); setProject(''); setSelected('') }}>
            <option value="">Overview</option><option value="all-connections">All connections</option>
            {skillCategories.map(group => <option key={group.label} value={group.label}>{categoryNames.get(group.label)}</option>)}
          </select></label>
          <label>Project<select value={project} onChange={event => focusProject(event.target.value)}>
            <option value="">All projects</option>{projects.map(p => <option key={p.variant} value={projectId(p)}>{p.title}</option>)}
          </select></label>
        </div>
        <div className="skill-explorer">
          <SkillGraph model={model} selected={selected} related={related} choose={choose} full={category === 'all-connections'} />
          {node && <aside className="skill-detail" aria-label="Selected connections">
            <h3 tabIndex="-1" ref={detailTitle}>{node?.project?.title || node?.label || 'Explore connections'}</h3>
            {node ? <>
              <p>{node.project?.description || node.category}</p>
              {node.project?.status && <p>{node.project.status}</p>}
              {node.project ? relationList('Connected skills and technologies', peers) : <>
                {relationList('Connected projects', peers.filter(peer => peer.project))}
                {!peers.some(peer => peer.project) && <p>No project use is listed in this portfolio.</p>}
                {relationList('Related technologies', peers.filter(peer => !peer.project))}
              </>}
              {node.project && <a href={'#project/'+node.project.variant}>Click to see more ↗</a>}
              <button className="skill-reset" type="button" onClick={() => { setSelected(''); setProject(''); detailTitle.current?.focus({ preventScroll: true }) }}>Clear selection</button>
            </> : null}
            <span className="skill-announcement" role="status">{node ? 'Showing connections for ' + (node.project?.title || node.label) : ''}</span>
          </aside>}
        </div>
        <div className="skill-spoken"><h3>{spokenLanguages.label}</h3><LanguageList /></div>
      </>}
    </div>
  </section>
}
