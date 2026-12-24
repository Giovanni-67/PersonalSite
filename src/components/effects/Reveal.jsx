import { useLayoutEffect, useRef } from 'react'

export default function Reveal({ children, className = '', delay = 0 }) {
  const element = useRef(null)
  useLayoutEffect(() => {
    const node = element.current
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches || !window.IntersectionObserver || !node.animate) return
    const animation = node.animate(
      [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 650, delay: delay * 1000, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' }
    )
    animation.pause()
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.intersectionRatio >= .18)) {
        observer.disconnect()
        animation.play()
      }
    }, { threshold: .18 })
    observer.observe(node)
    function showImmediately() {
      observer.disconnect()
      animation.cancel()
    }
    motion.addEventListener('change', showImmediately)
    node.addEventListener('focusin', showImmediately)
    return () => {
      motion.removeEventListener('change', showImmediately)
      node.removeEventListener('focusin', showImmediately)
      showImmediately()
    }
  }, [delay])
  return <div ref={element} className={className}>{children}</div>
}
