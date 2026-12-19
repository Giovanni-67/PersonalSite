import { skills } from '../../data/portfolio'
import './SpokenLanguages.css'

export default function SpokenLanguages() {
  const languages = skills.find(group => group.label === 'Spoken languages')
  return <div className="about-languages">
    <h3>{languages.label}</h3>
    <ul className="spoken-language-list">{languages.items.map(item => {
      const [language, proficiency] = item.replace(/\)$/, '').split(' (')
      return <li key={language}><strong>{language}</strong><span>{proficiency === 'native/bilingual' ? 'Native / bilingual proficiency' : proficiency}</span></li>
    })}</ul>
  </div>
}
