// Leave the original canvas available if the worker cannot create a WebGL context.
export function mobileCourt(original, root, motion, fallback) {
  const worker = new Worker(new URL('./court.worker.js', import.meta.url), {type:'module'})
  const canvas = original.cloneNode(false)
  const events = new AbortController()
  const options = {signal:events.signal}
  let visible = true, pointer = null
  function view() {
    return {
      width:canvas.clientWidth, height:canvas.clientHeight, ratio:Math.min(devicePixelRatio,canvas.clientWidth <= 680 ? 1 : 1.5),
      matches:motion.matches, theme:document.documentElement.dataset.theme,
      hidden:document.hidden || !visible || !['intro','resting'].includes(root.dataset.state),
    }
  }
  const refresh = () => worker.postMessage({view:view()})
  const size = new ResizeObserver(refresh)
  const theme = new MutationObserver(refresh)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  })
  function stop() {
    events.abort()
    size.disconnect()
    visibility.disconnect()
    theme.disconnect()
    worker.onerror = worker.onmessage = null
    worker.terminate()
    canvas.replaceWith(original)
  }
  worker.onerror = event => {
    event.preventDefault()
    stop()
    fallback()
  }
  worker.onmessage = ({data}) => {
    if (data.ready) {
      root.dataset.sceneReady = root.dataset.courtReady = 'true'
    } else if (data.entered) {
      root.dispatchEvent(new Event('introduction-complete'))
    } else if (['intro','resting'].includes(root.dataset.state)) {
      if (data.camera) root.dataset.camera = data.camera
      root.style.setProperty('--arrival',data.arrival)
      root.style.setProperty('--name-x',data.x+'px')
      root.style.setProperty('--name-y',data.y+'px')
    }
  }
  try {
    const offscreen = canvas.transferControlToOffscreen()
    original.replaceWith(canvas)
    worker.postMessage({canvas:offscreen,view:view(),assetBase:document.baseURI},[offscreen])
  } catch (error) {
    stop()
    throw error
  }
  size.observe(canvas)
  visibility.observe(root)
  theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
  document.addEventListener('visibilitychange',refresh,options)
  root.addEventListener('cinematic-state',refresh,options)
  motion.addEventListener('change',refresh,options)
  canvas.addEventListener('pointerdown', e => {
    if (!motion.matches && e.isPrimary && !e.button) {
      pointer = e.pointerId
      canvas.setPointerCapture(pointer)
    }
  },options)
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId === pointer) worker.postMessage({down:true,dx:e.movementX,dy:e.movementY})
  },options)
  canvas.addEventListener('lostpointercapture', e => {
    if (e.pointerId !== pointer) return
    pointer = null
    worker.postMessage({down:false,dx:0,dy:0})
  },options)
  return stop
}
