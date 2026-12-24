export function startProjectZoom({ scene, rect }) {
  if (!scene || !rect.width || !rect.height || matchMedia('(prefers-reduced-motion: reduce)').matches) return null

  const stage = document.createElement('div')
  stage.className = 'project-zoom-stage'
  stage.setAttribute('aria-hidden', 'true')
  const painting = scene.cloneNode()
  painting.className = 'scroll-scene project-zoom-image'
  stage.append(painting)
  document.body.append(stage)

  // Start inside the rollers, keeping the lettering visible during the first push.
  const width = rect.width * .8
  const height = rect.height * .84
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height * .52
  const dx = x - innerWidth / 2
  const dy = y - innerHeight / 2
  const root = document.getElementById('root')
  const bounds = root.getBoundingClientRect()
  const timing = { duration: 680, easing: 'cubic-bezier(.42,0,.2,1)', fill: 'both' }
  const camera = root.animate([
    { transform: 'none' },
    { transform: 'translate(' + -dx + 'px,' + -dy + 'px) scale(' + Math.max(innerWidth / width, innerHeight / height) + ')' },
  ].map(frame => ({ ...frame, transformOrigin: (x - bounds.left) + 'px ' + (y - bounds.top) + 'px' })), timing)
  const travel = painting.animate([
    { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + width / painting.offsetWidth + ',' + height / painting.offsetHeight + ')' },
    { transform: 'none' },
  ], timing)
  const reveal = stage.animate([{ opacity: 0 }, { opacity: 1, offset: .65 }, { opacity: 1 }], timing)
  const previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'

  return {
    finished: travel.finished,
    previousOverflow,
    settle(dialog) {
      dialog.append(stage)
      camera.cancel()
      return stage.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 370, easing: 'ease-out', fill: 'forwards',
      }).finished
    },
    dispose() {
      stage.remove()
      camera.cancel()
      travel.cancel()
      reveal.cancel()
    },
  }
}
