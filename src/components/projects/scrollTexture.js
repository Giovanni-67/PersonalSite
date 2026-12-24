const art = import.meta.env.BASE_URL + 'assets/ink/'

async function loadImage(name) {
  const image = new Image()
  image.src = art + name + '.webp'
  try {
    await image.decode()
    return image
  } catch {
    return null
  }
}

const titleWeight = 620
const bodyWeight = 500

export async function loadPaper() {
  // Canvas text is baked into the texture and won't update when a font swaps in.
  const [silk, scenes] = await Promise.all([
    loadImage('gallery-light'),
    loadImage('scroll-scenes'),
    ...[titleWeight, bodyWeight].map(weight =>
      document.fonts.load(weight + ' 48px Satoshi').catch(() => null)
    ),
  ])
  return { silk, scenes }
}

const panels = { newton: 0, exam: 1, minecraft: 3, slo: 2, rewind: 4, redis: 5 }

export function sceneStyle(project) {
  const panel = panels[project.variant]
  return {
    '--study-art': 'url(' + art + 'study-' + project.variant + '.webp)',
    backgroundImage: 'url(' + art + 'scroll-scenes.webp)',
    backgroundPosition: (panel % 2) * 100 + '% ' + Math.floor(panel / 2) * 50 + '%',
  }
}

function paintLandscape(c, scenes, panel) {
  if (!scenes || panel == null) return
  // Each square occupies one cell in a two-column handscroll. Exclude its seams.
  const size = scenes.width / 2
  const x = (panel % 2) * size
  const y = Math.floor(panel / 2) * size
  c.save()
  c.globalAlpha = .82
  c.drawImage(scenes, x + 3, y + 3, size - 6, size - 6, 80, 120, 640, 1005)
  c.globalAlpha = 1
  const mist = c.createLinearGradient(0, 120, 0, 1125)
  mist.addColorStop(0, '#fafaf7c9')
  mist.addColorStop(.34, '#fafaf7e0')
  mist.addColorStop(.62, '#fafaf724')
  mist.addColorStop(1, '#fafaf700')
  c.fillStyle = mist
  c.fillRect(80, 120, 640, 1005)
  c.restore()
}

// Paint once per project, retaining the existing WebGL cylinder, hit tests and inertia.
export function scrollTexture(project, index, { silk, scenes }, stretch) {
  const page = document.createElement('canvas')
  page.width = Math.round(800 * stretch)
  page.height = 1200
  const c = page.getContext('2d')
  c.scale(stretch, 1)
  function roll(x, y, w, h, colors) {
    const g = c.createLinearGradient(0, y, 0, y + h)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    c.fillStyle = g
    c.fillRect(x, y, w, h)
  }
  const gold = ['#47270f', '#bda576', '#f6ecd5', '#927650', '#512a14', '#241709', '#af966c']
  for (const x of [115, 400, 685]) {
    c.fillStyle = '#543219'
    c.fillRect(x - 2, 0, 5, 104)
    c.fillStyle = '#c0ab80'
    c.fillRect(x, 0, 2, 104)
  }
  c.fillStyle = '#fafaf7'
  c.fillRect(62, 92, 676, 1058)
  c.save()
  c.filter = "grayscale(1)"
  c.globalAlpha = 0.16
  if (silk) c.drawImage(silk, 290, 185, 495, 250, 62, 92, 676, 1058)
  c.restore()
  paintLandscape(c, scenes, panels[project.variant])
  const accent = ['#637869', '#527259', '#64774d', '#995944', '#70568e', '#516d8a'][index % 6]
  c.strokeStyle = accent + '88'
  c.lineWidth = 2
  c.strokeRect(79, 119, 642, 1006)
  // Compensate for the projected aspect ratio so lettering keeps
  // natural proportions as the scrolls get wider on desktop.
  c.save()
  c.translate(120, 0)
  c.scale(1 / stretch, 1)
  c.translate(-120, 0)
  let y = 244
  function paragraph(text, size, weight, spacing) {
    c.font = weight + ' ' + size + 'px Satoshi, Arial'
    let line = ''
    for (const word of text.split(' ')) {
      if (c.measureText(line + word).width > 550 * stretch && line) {
        c.fillText(line.trim(), 120, y)
        y += spacing
        line = ''
      }
      line += word + ' '
    }
    c.fillText(line.trim(), 120, y)
    y += spacing
  }
  c.fillStyle = '#22292b'
  const typeScale = Math.min(1.25, Math.sqrt(stretch))
  paragraph(project.title, 52 * typeScale, titleWeight, 58 * typeScale)
  y += 21
  c.fillStyle = '#363b3e'
  paragraph(project.description, 26 * typeScale, bodyWeight, 31 * typeScale)
  c.restore()
  for (const y of [93, 1146]) {
    roll(38, y - 14, 724, 28, ['#977048', '#ffefd1', '#d6cbb1', '#856347', '#422b1e'])
    for (const x of [23, 737]) {
      roll(x, y - 13, 40, 26, gold)
      roll(x + 8, y - 17, 8, 34, gold)
    }
  }
  for (const x of [115, 400, 685]) roll(x - 6, 73, 12, 40, gold)
  return page
}
