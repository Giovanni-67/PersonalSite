import { skills } from '../data/portfolio'
import './Skills.css'

export default function Skills() {
  const categories = skills.filter(group => group.label !== 'Spoken languages')
  return <section id="skills" className="skill-section" aria-labelledby="skills-heading">
    <div className="skill-section__inner">
      <div className="skill-section__header"><h2 id="skills-heading">Skills</h2></div>
      <div className="skill-inventory">{categories.map(group => <div key={group.label} className="skill-inventory__row">
        <h3>{group.label}</h3><p>{group.items.join(' · ')}</p>
      </div>)}</div>
    </div>
  </section>
}
