// Regenerate the transparent walk and waiting strips with node tools/animation/monks.mjs.
import { writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const colors = [
  ['#ef292f', '#a01649', '#ff7655'],
  ['#147bea', '#223c9d', '#62caff'],
  ['#ffbd08', '#e27118', '#fff06a'],
]
const ink = '#302b43', skin = '#ffcb96', paper = '#fffbde'
// Heel position, lift, foot pitch. First six poses are planted, then swing.
const steps = [
  [-15, 1, 10], [-10, 0, 0], [-5, 0, 0], [0, 0, 0], [5, 0, 0], [10, 1, -8],
  [15, 3, -17], [17, 7, -29], [12, 10, -26], [2, 10, -12], [-8, 7, 4], [-14, 4, 14],
]

function pose(monk, frame, idle) {
  const phase = frame * Math.PI / 6
  const [robe, shade, light] = colors[monk]
  const swing = Math.cos(phase)
  const sway = Math.sin(phase)
  const bob = idle ? 2 * swing : 2 * Math.cos(2 * phase)
  const lift = idle ? Math.max(0, sway) : 0
  const lean = idle ? 4 * sway : -3
  const turn = idle ? 7 * sway : 0
  const blink = frame === (idle ? 5 : 10)
  function leg(near) {
    const [x, rise, angle] = idle ? [near ? -9 - 3 * lift : 9, near ? lift * 4 : 0, 0] : steps[(frame + (near ? 0 : 6)) % 12]
    return `<g transform="translate(${x} ${119 - rise}) rotate(${angle})">
      <path fill="${near ? paper : '#aeb9cf'}" d="M${-x - 8} -37L${11 - x} -35L6 0H-6L${-x / 2 - 9} -18Z"/>
      <path d="M-7 -9H6" stroke-width="2"/>
      <path fill="${ink}" d="M-7 -4Q-16 -2 -17 -6Q-22 4 -11 4H7V-4Q0 -1 -7 -4Z"/>
    </g>`
  }
  return `<g stroke="${ink}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" transform="translate(48 0)">
    ${leg(false)}${leg(true)}
    <g transform="translate(${lean} ${bob}) scale(${[1, .89, 1.16][monk]} 1)">
      <g transform="rotate(${idle ? 6 * swing : -14 * swing} 12 56)">
        <path fill="${skin}" d="M18 76C16 92 32 90 27 74Z"/>
        <path fill="${shade}" d="M9 52Q23 53 30 76L16 80L4 63Z"/>
      </g>
      <path fill="${robe}" d="M-12 47Q-23 53 -18 71L-28 99Q-4 111 ${28 + 4 * swing} 100Q18 82 18 61Q17 51 9 47Z"/>
      <path fill="${shade}" stroke="none" d="M12 57Q15 79 2 92L11 85L4 103L${26 + 4 * swing} 99Q17 85 16 60Z"/>
      <path fill="${light}" stroke="none" d="M-16 74L-23 98L-16 100L-6 79L-13 86L-5 73Z"/>
      <path fill="${paper}" stroke-width="1.4" d="M-17 51L-11 46L-6 57L9 46L16 51L-18 77L-19 69L-10 62Z"/>
      <path fill="${shade}" stroke-width="1.4" d="M-19 72L18 69V76L-19 79Z"/>
      <path fill="#ffdb74" stroke="none" d="M-19 73L18 70V73L-19 76Z"/>
      <g transform="translate(${turn / 2 - 3} 30) rotate(${idle ? turn * 1.7 : 3 * swing})">
        <path fill="${skin}" d="M-22 1C-25 -32 23 -30 21 -1Q27 6 16 9Q10 24 -12 19Q-22 16 -21 10L-25 8Z"/>
        <path fill="#f39573" stroke="none" d="M16 -13Q21 7 7 17L17 8Q24 1 16 -13"/>
        <path fill="${skin}" stroke-width="1.6" d="M13 2Q21 -7 22 3Q23 11 14 10"/>
        <path stroke="#fff1cb" fill="none" stroke-width="3" d="M-16 -11Q-13 -16 -6 -16"/>
        <g transform="translate(${turn * .67} 0)">
          <ellipse fill="#f48973" stroke="none" cx="1" cy="10" rx="5" ry="2.4"/>
          <path fill="none" d="M-16 -3Q-13 -6 -9 ${monk === 1 ? -1 : -4}M-15 13Q-11 ${monk === 0 ? 17 : 12} -7 12"/>
          ${blink ? '<path d="M-15 4H-8"/>' : '<ellipse fill="#262034" cx="-12" cy="4" rx="1.6" ry="2.8"/>'}
        </g>
      </g>
      <g transform="rotate(${idle ? -39 + 19 * sway : 3 * swing} 7 60)">
        <path fill="${skin}" d="M-16 56Q-20 44 -26 49Q-34 48 -32 57Q-30 64 -18 64Z"/>
        <path fill="${paper}" d="M-23 52L-15 54L-16 67L-24 65Z"/>
        <path fill="${robe}" d="M5 54Q-4 58 -17 52L-20 70Q3 82 14 66Q20 56 11 53"/>
        <path stroke="none" fill="${light}" d="M-15 55Q-8 59 9 55Q4 61 -14 62Z"/>
        <path stroke="none" fill="${shade}" d="M-18 68Q0 73 14 62Q9 78 -18 69"/>
      </g>
    </g>
  </g>`
}

const rows = Array.from({length: 6}, (_, row) =>
  steps.map((_, col) => `<g transform="translate(${96 * col} ${128 * row})">${pose(row % 3, col, row >= 3)}</g>`).join('')
)
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="1152" height="768">${rows.join('')}</svg>`
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const data = await page.evaluate(async svg => {
    const image = new Image()
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    canvas.getContext('2d').drawImage(image, 0, 0)
    return canvas.toDataURL().split(',')[1]
  }, sheet)
  await writeFile(new URL('../../public/assets/ink/monks.png', import.meta.url), Buffer.from(data, 'base64'))
} finally {
  await browser.close()
}
