import { Lake, InkWash } from './components/effects/InkScenes'
import AboutReveal from './components/about/AboutReveal'
import ContactLinks from './components/contact/ContactLinks'
import Experience from './components/experience/Experience'
import Education from './components/education/Education'
import Skills from './components/skills/Skills'
import SpokenLanguages from './components/about/SpokenLanguages'
import Navbar from './components/navigation/Navbar'
import Hero from './components/hero/Hero'
import Reveal from './components/effects/Reveal'
import ProjectRail from './components/projects/ProjectRail'
import { projects } from './data/portfolio'
import { useLayoutEffect } from 'react'


// Keep anchors and layout available even while distant paintings are deferred.
function useSectionArt() {
  useLayoutEffect(() => {
    const sections = document.querySelectorAll('#work, #experience, #education, #skills')
    if (!window.IntersectionObserver) {
      sections.forEach(section => section.setAttribute('data-art-ready', ''))
      return
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-art-ready', '')
        observer.unobserve(entry.target)
      }
    }, { rootMargin: '560px 0px' })
    for (const section of sections) {
      observer.observe(section)
    }
    return () => {
      observer.disconnect()
      sections.forEach(section => section.removeAttribute('data-art-ready'))
    }
  }, [])
}

const headers = { about: 'About', experience: 'Experience / Leadership', education: 'Education', skills: 'Skills' }

function SectionHeading({ id }) {
  return <Reveal className="section-heading"><h2 id={`${id}-heading`}>{headers[id]}</h2></Reveal>
}

export default function App() {
  useSectionArt()

  useLayoutEffect(() => {
    const target = document.getElementById(location.hash.startsWith('#project/') ? 'work' : location.hash.slice(1))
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
    <a className="skip-link" href="#about" aria-label="Skip to About">Skip</a>
    <Navbar />
    {/* Balance the amber paper in the river painting while retaining local pigment. */}
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <filter id="paper-balance" colorInterpolationFilters="sRGB">
        <feComponentTransfer>
          <feFuncR type="linear" slope="1.04" />
          <feFuncG type="linear" slope="1.15" />
          <feFuncB type="linear" slope="1.34" />
        </feComponentTransfer>
      </filter>
      <filter id="skills-upper-pigment" colorInterpolationFilters="sRGB">
        {/* Desaturate the neutral support, then enrich only distinctly red or
            green pigment using continuous chroma masks. Warm wood/paper does
            not reach the blossom threshold. */}
        <feComponentTransfer result="balanced">
          <feFuncR type="linear" slope="1.06" />
          <feFuncG type="linear" slope="1.20" />
          <feFuncB type="linear" slope="1.56" />
        </feComponentTransfer>
        <feColorMatrix in="balanced" type="saturate" values=".42" result="neutral" />
        <feColorMatrix in="balanced" values="0 0 0 0 0
                                               0 0 0 0 0
                                               0 0 0 0 0
                                               6 -6 0 0 -.64" result="coral-mask" />
        <feColorMatrix in="balanced" values="0 0 0 0 0
                                               0 0 0 0 0
                                               0 0 0 0 0
                                               -7 9 -2 0 -.06" result="sage-mask" />
        <feComposite in="coral-mask" in2="sage-mask" operator="arithmetic" k2="1" k3="1" result="pigment-mask" />
        <feColorMatrix in="balanced" type="saturate" values="1.85" result="pigment" />
        <feComposite in="pigment" in2="pigment-mask" operator="in" result="selected-pigment" />
        <feMerge>
          <feMergeNode in="neutral" />
          <feMergeNode in="selected-pigment" />
        </feMerge>
      </filter>
      <filter id="river-pigment" colorInterpolationFilters="sRGB">
        <feColorMatrix values="1.38 -.55 0 0 .015
                               -.08 1.08 0 0 .015
                               0 -.19 1.45 0 .025
                               0 0 0 1 0" />
      </filter>
    </svg>
    <main>
      <div className="cinematic-intro">
        <Hero />
        <AboutReveal>
          <InkWash />
          <div className="container about-layout">
            <div><SectionHeading id="about" /><div className="about-copy" id="about-title">
              <Reveal><p>I’m Giovanni Peila, a Computer Science student at Cal Poly San Luis Obispo with interests in software engineering, artificial intelligence and machine learning, and system design.</p></Reveal>
              <Reveal delay={0.08}><p>I started programming and building websites at a young age—the original version of this portfolio was one of those early projects. Since then, my work has grown from small programming exercises into full-stack applications and systems-focused projects.</p></Reveal>
              <Reveal delay={0.16}><p>Outside of programming, I enjoy going to the gym, playing sports and video games, investing, collecting cards, and reading historical nonfiction.</p></Reveal>
              <Reveal delay={0.24}><SpokenLanguages /></Reveal>
              <a className="about-resume-link" href={import.meta.env.BASE_URL + 'assets/Giovanni_Peila_Resume.pdf'} download>Resume</a>
            </div></div>
          </div>
        </AboutReveal>
      </div>
      <ProjectRail projects={projects} />
      <Experience />
      <Education />
      <div className="lake-world">
        <Skills />
        <section id="contact" className="section section--contact" aria-labelledby="contact-title">
          <Lake />
          <div className="container">
            <Reveal className="contact-surface">
              <h2 id="contact-title">Let’s Connect</h2>
              <ContactLinks />
            </Reveal>
          </div>
        </section>
      </div>
    </main>
  </>
}
