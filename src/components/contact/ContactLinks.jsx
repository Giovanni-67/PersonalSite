const channels = [
  { label: 'LinkedIn', href: 'https://linkedin.com/in/giovanni-p-60a9973a5' },
  { label: 'GitHub', href: 'https://github.com/Giovanni-67' },
]

export default function ContactLinks() {
  return <><a className="contact-email-address" href="mailto:giovannipeila67@gmail.com">giovannipeila67@gmail.com</a><div className="contact-options" aria-label="Contact options">
    {channels.map(({label,href}) => (
      <a key={label} className="contact-channel" href={href} target="_blank" rel="noreferrer">
        <span>{label}</span>
      </a>
    ))}
  </div></>
}
