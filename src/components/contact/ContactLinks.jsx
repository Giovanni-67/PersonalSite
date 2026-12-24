import usePhone from '../../hooks/usePhone'
import { GlassButton } from '../liquid-glass/glass-button'

const channels = [
  { label: 'LinkedIn', href: 'https://linkedin.com/in/giovanni-p-60a9973a5' },
  { label: 'GitHub', href: 'https://github.com/Giovanni-67' },
]

export default function ContactLinks() {
  const phone = usePhone()
  return <><a className="contact-email-address" href="https://mail.google.com/mail/?view=cm&fs=1&to=giovannipeila67%40gmail.com" target="_blank" rel="noreferrer">giovannipeila67@gmail.com</a><div className="contact-options" aria-label="Contact options">
    {channels.map(({label,href}) => {
      const link = (
        <a key={label} className={phone ? "contact-channel" : undefined} href={href} target="_blank" rel="noreferrer">
          <span>{label}</span><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5h14v14" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg>
        </a>
      )
      return phone ? link : <GlassButton key={label} asChild size="xl" material="tinted" pull={false} className="contact-channel">{link}</GlassButton>
    })}
  </div></>
}
