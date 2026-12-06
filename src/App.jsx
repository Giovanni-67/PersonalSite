import ContourBackground from './components/ContourBackground'
import AboutReveal from './components/AboutReveal'
import LiquidHeading from './components/LiquidHeading'
import Experience from './components/Experience'
import Education from './components/Education'
import Skills from './components/Skills'
import SpokenLanguages from './components/SpokenLanguages'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Reveal from './components/Reveal'
import ProjectRail from './components/ProjectRail'
import { projects } from './data/portfolio'
import { useLayoutEffect } from 'react'


const headers = { about: 'About', experience: 'Experience / Leadership', education: 'Education', skills: 'Skills' }

function SectionHeading({ id }) {
  return <Reveal className="section-heading"><h2 id={`${id}-heading`}>{headers[id]}</h2></Reveal>
}

export default function App() {

  useLayoutEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1))
    if (!target) return
    const align = () => target.scrollIntoView({ behavior: 'instant' })
    align()
    let cancelled = false
    const cancel = () => { cancelled = true }
    const inputs = ['pointerdown', 'wheel', 'keydown', 'hashchange']
    inputs.forEach(type => window.addEventListener(type, cancel, { passive: true }))
    document.fonts.ready.then(() => { if (!cancelled) align() })
    return () => {
      cancel()
      inputs.forEach(type => window.removeEventListener(type, cancel))
    }
  }, [])

  return <>
    <a className="skip-link" href="#work">Skip to selected work</a>
    <Navbar />
    <main>
      <ContourBackground />
      <div className="cinematic-intro">
        <Hero />
        <AboutReveal>
          <div className="container about-layout">
            <div><SectionHeading id="about" /><div className="about-copy" id="about-title">
              <Reveal><p>I’m Giovanni Peila, a Computer Science student at Cal Poly San Luis Obispo with interests in software engineering, artificial intelligence and machine learning, and systems.</p></Reveal>
              <Reveal delay={0.08}><p>I started programming and building websites at a young age—the original version of this portfolio was one of those early projects. Since then, my work has grown from small programming exercises into full-stack applications and systems-focused projects.</p></Reveal>
              <Reveal delay={0.16}><p>I’m especially interested in building reliable software, understanding how systems communicate, and exploring technology across finance, privacy, and security.</p></Reveal>
              <Reveal delay={0.24}><SpokenLanguages /></Reveal>
            </div></div>
          </div>
        </AboutReveal>
      </div>
      <ProjectRail projects={projects} />
      <Experience />
      <Education />
      <Skills />
      <section id="contact" className="section section--contact" aria-labelledby="contact-title"><div className="container"><Reveal className="contact-surface"><LiquidHeading /><p>I’m always interested in connecting with people working in software, AI/ML, systems, and related technical areas.</p><a className="contact-email" href="mailto:giovannipeila67@gmail.com">giovannipeila67@gmail.com</a><div className="contact-links" aria-label="Professional links"><a href="https://github.com/Giovanni-67" target="_blank" rel="noreferrer">GitHub</a><a href="https://linkedin.com/in/giovanni-p-60a9973a5" target="_blank" rel="noreferrer">LinkedIn</a></div></Reveal></div></section>
    </main>
  </>
}
