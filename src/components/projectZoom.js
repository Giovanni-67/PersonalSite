const pushTiming = { duration: 810, easing: 'cubic-bezier(.46,.02,.38,.98)', fill: 'both' }
const pullTiming = { duration: 490, easing: 'cubic-bezier(.22,.68,.26,1)', fill: 'both' }

function frame({ left, top, width, height }, borderRadius = '0px') {
  return { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`, borderRadius }
}

function fitPhoto({ width, height }, ratio, contain) {
  const fittedWidth = (contain ? Math.min : Math.max)(width, height * ratio)
  const fittedHeight = fittedWidth / ratio
  return {
    left: (width - fittedWidth) / 2,
    top: (height - fittedHeight) / 2,
    width: fittedWidth,
    height: fittedHeight,
  }
}

export function startProjectZoom({ image: source, rect: start, hide }) {
  if (!source?.naturalWidth || !start.width || !start.height || matchMedia('(prefers-reduced-motion: reduce)').matches) return null

  const contain = getComputedStyle(source).objectFit === 'contain'
  const ratio = source.naturalWidth / source.naturalHeight
  const viewport = { width: innerWidth, height: innerHeight }
  const peak = fitPhoto(viewport, ratio, true)
  const bitmapStart = fitPhoto(start, ratio, contain)

  const stage = document.createElement('div')
  stage.className = 'project-zoom-stage'
  stage.setAttribute('aria-hidden', 'true')
  const matte = document.createElement('div')
  matte.className = 'project-zoom-matte'
  const aperture = document.createElement('div')
  aperture.className = 'project-zoom-image'
  aperture.style.backgroundColor = getComputedStyle(source).backgroundColor
  const bitmap = document.createElement('img')
  bitmap.src = source.currentSrc || source.src
  bitmap.alt = ''
  stage.append(matte, aperture)
  aperture.append(bitmap)
  document.body.append(stage)
  hide(true)

  const root = document.getElementById('root')
  const rootBounds = root.getBoundingClientRect()
  const x = start.left + start.width / 2
  const y = start.top + start.height / 2
  const scale = Math.min(viewport.width / start.width, viewport.height / start.height)
  const camera = root.animate([
    { transform: 'none' },
    { transform: `translate(${viewport.width / 2 - x}px, ${viewport.height / 2 - y}px) scale(${scale})` },
  ].map(keyframe => ({ ...keyframe, transformOrigin: `${x - rootBounds.left}px ${y - rootBounds.top}px` })), pushTiming)
  const travel = aperture.animate([frame(start), frame(peak)], pushTiming)
  const zoom = bitmap.animate([frame(bitmapStart), frame(fitPhoto(peak, ratio, true))], pushTiming)
  const shade = matte.animate([
    { opacity: 0 },
    { opacity: .10, offset: .32 },
    { opacity: .58, offset: .78 },
    { opacity: 1 },
  ], pushTiming)
  const animations = [camera, travel, zoom, shade]
  const previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'

  return {
    finished: travel.finished,
    previousOverflow,
    settle(dialog) {
      const destination = dialog.querySelector('.detail-image')
      const rect = destination.getBoundingClientRect()
      const destinationStyle = getComputedStyle(destination)
      const destinationContainsPhoto = getComputedStyle(destination.querySelector('img')).objectFit === 'contain'
      destination.style.visibility = 'hidden'
      dialog.append(stage)
      camera.cancel()
      hide(false)
      aperture.style.backgroundColor = destinationStyle.backgroundColor

      const pullback = aperture.animate([frame(peak, '0px'), frame(rect, destinationStyle.borderRadius)], pullTiming)
      const reframe = bitmap.animate([
        frame(fitPhoto(peak, ratio, true)),
        frame(fitPhoto(rect, ratio, destinationContainsPhoto)),
      ], pullTiming)
      const reveal = matte.animate([{ opacity: 1 }, { opacity: 0 }], pullTiming)
      animations.push(pullback, reframe, reveal)
      return pullback.finished.finally(() => { destination.style.visibility = '' })
    },
    dispose() {
      stage.remove()
      hide(false)
      for (const animation of animations) animation.cancel()
    },
  }
}
