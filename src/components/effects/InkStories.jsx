// The first three sprite rows walk. The last three wait by the buckets.
function Monk({ size = 1, row }) {
  return (
    <g transform={`scale(${size})`}>
      <ellipse rx="5.7" ry="1.1" opacity=".3" />
      <svg x="-9.75" y="-25" width="19.5" height="26" viewBox="0 0 96 128" overflow="hidden">
        <image className="monk-sprite" href={import.meta.env.BASE_URL + 'assets/ink/monks.png'}
          width="1152" height="768" y={-row * 128} />
      </svg>
    </g>
  )
}

function Pail({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0V5L-3 9H3L0 5" fill="none" stroke="currentColor" strokeWidth=".85" />
      <path fill="#424666" d="M-3.6 9H3.6L2.6 15H-2.6Z" />
      <path stroke="#ffcf67" strokeWidth=".8" d="M-3.5 10H3.5M-3 14H3" />
    </g>
  )
}

export function Monks() {
  return (
    <svg viewBox="0 0 860 533" preserveAspectRatio="none" className="ink-trail" fill="currentColor">
      <g className="monks solo">
        <g className="travelers">
          <Monk row={0} />
          <path stroke="currentColor" strokeWidth="1.3" d="M-15 -12L14 -18" />
          <Pail x={-13} y={-12} />
          <Pail x={13} y={-18} />
        </g>
      </g>
      <g className="monks pair">
        <g className="travelers">
          <g transform="translate(-15 6)"><Monk row={0} /></g>
          <g transform="translate(15 -6)"><Monk size={1.12} row={1} /></g>
          <path stroke="currentColor" strokeWidth="1.4" d="M-23 -7L19 -24" />
          <Pail x={0} y={-16.3} />
        </g>
      </g>
      <g className="monks waiting">
        <g className="travelers">
          <g transform="translate(-16 6) scale(-1 1)"><Monk row={3} /></g>
          <g transform="translate(2 -1)"><Monk size={1.12} row={4} /></g>
          <g transform="translate(18 -6)"><Monk size={.87} row={5} /></g>
          <Pail x={-6} y={-11} />
          <Pail x={-23} y={-5} />
        </g>
      </g>
    </svg>
  )
}

// Qixi. The two stars stay in the sky while the magpies gather below them.
export function MagpieBridge() {
  return (
    <svg className="magpie-bridge" viewBox="0 0 360 140" fill="currentColor">
      {[[61, 52], [292, 30]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0 -5Q1 0 4 0Q0 1 0 5Q-1 0 -4 0Q0 -1 0 -5" />
          <circle r="5" opacity=".13" />
        </g>
      ))}
      {[25, 36, 46, 74, 124, 197, 221, 242, 271, 306, 320].map(x => (
        <circle key={x} cx={x} cy={34 + Math.sin(x) * 23} r={x % 2 ? 1.4 : .8} opacity=".63" />
      ))}
      {Array.from({ length: 15 }, (_, i) => {
        const side = i - 7
        const x = 181 + side * 20
        const y = 82 + .6 * side ** 2 + 3 * Math.sin(i * 4)
        const scale = .72 + (i % 4) * .085
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${side * 3}) scale(${side > 0 ? -scale : scale} ${scale})`}>
            <g className="magpie" style={{ '--delay': (7 - Math.abs(side)) * .32 + 's' }}>
              <path d="M-15 5L-2 0Q1 -2 5 -2Q8 -6 10 -3L14 -3L10 -2Q8 3 1 2Z" />
              <path d={i % 3 === 0
                ? 'M4 0Q-4 -9 -15 -7Q-8 -6 -4 -1L0 1Q-2 4 -10 8Q0 8 5 0'
                : i % 3 === 1
                  ? 'M4 0Q-1 -10 -10 -12Q-6 -9 -6 -5L0 1Q7 -7 13 -9Q6 -9 4 0'
                  : 'M4 0Q-6 -4 -12 -1Q-5 -1 0 2Q2 8 -5 12Q4 10 4 0'} />
            </g>
          </g>
        )
      })}
      <g className="qixi-pair">
        <path d="M29 110Q181 43 333 110Q181 48 29 110" opacity=".5" />
        <g className="cowherd">
          <path fill="var(--robe)" d="M-3 -19Q-7 -16 -6 -10L-10 -4L-4 -5L-5 0H-2L1 -7L4 0H7L5 -8L3 -15L7 -10L11 -13L9 -15L7 -14L3 -19Z" />
          <path d="M-5 -11L5 -12L5 -10L-6 -9Z" />
          <path fill="var(--skin)" d="M-3 -24H4L5 -20L2 -18L-2 -19Z" />
          <path d="M-10 -23L-1 -29L9 -24Q0 -22 -10 -23M-4 -23L0 -23L-3 -18L-6 -17Z" />
          <path d="M-5 -16L-14 2" stroke="currentColor" />
        </g>
        <g className="weaver">
          <path className="silk-ribbon" d="M2 -18C19 -12 25 -30 44 -22C25 -27 21 -10 2 -16C14 -8 27 -4 40 -9Q27 1 2 -15Z" />
          <circle cx="0" cy="-23" r="3.6" fill="var(--skin)" />
          <path d="M-4 -24Q-3 -29 3 -27Q7 -25 5 -19L10 -10Q2 -13 1 -23Z" />
          <circle cx="2" cy="-29" r="2.6" />
          <path fill="var(--silk)" d="M-2 -20L-8 -14L-12 -15L-13 -13Q-7 -7 -3 -14Q-2 -9 -7 0Q5 1 18 -1Q7 -4 4 -16Q3 -20 -2 -20" />
          <path d="M-3 -13L4 -14L5 -12L-2 -11Q0 -4 6 -1Q0 -4 -3 -13" />
        </g>
      </g>
    </svg>
  )
}

// Liang Shanbo and Zhu Yingtai were classmates. Their butterflies circle
// the empty space beside the Education heading.
export function ButterflyLovers() {
  return (
    <div className="butterfly-pair">
      {['indigo', 'cinnabar'].map(color => (
        <svg className={'ink-butterfly ' + color} key={color} viewBox="-20 -20 40 40">
          <path stroke="currentColor" fill="none" d="M-4 -13Q1 -10 0 9Q-1 -10 4 -13" />
          {[-1, 1].map(side => (
            <g key={side} transform={`scale(${side} 1)`}>
              <g className="butterfly-wing">
                <path fill="currentColor" d="M0 3Q4 -11 16 -13Q19 -3 10 0Q17 5 7 10L6 15L4 8Z" />
                <path fill="var(--bone)" opacity=".76" d="M3 0L14 -10Q14 -4 3 0M5 3Q11 2 8 6Z" />
              </g>
            </g>
          ))}
        </svg>
      ))}
    </div>
  )
}

// 刻舟求剑. The splash stays on the lake while the notch travels with the boat.
export function MarkedBoat() {
  return (
    <svg className="boat-tale" viewBox="0 0 280 68" fill="currentColor">
      <g className="skiff">
        <g className="skiff-rock">
          <g opacity=".3">
            <path d="M-30 2Q-5 5 31 1L22 4H-21ZM-17 6L27 5L12 7L-10 8ZM-7 10L15 9L8 11Z" />
            <path fill="var(--cloth)" d="M8 7L22 6L13 9L20 10L9 12L18 13L13 16L5 14L12 11Z" />
          </g>
          <g stroke="#50382a" strokeWidth=".62" strokeLinejoin="round">
            <path fill="#49372e" d="M-31 -5Q0 -9 34 -6L25 -2H-22Z" />
            <path fill="var(--canopy)" d="M-23 -4Q-22 -15 -17 -15Q-7 -16 1 -15Q6 -14 6 -4Z" />
            <path fill="none" stroke="#826340" d="M-21 -10Q-12 -12 1 -11M-22 -7L2 -8M-20 -13Q-9 -15 1 -13" />
            <path fill="none" strokeWidth="1" d="M-14 -15Q-18 -13 -18 -4M-7 -15Q-11 -13 -11 -4" />
            <path fill="#45362c" stroke="var(--rim)" strokeWidth="1.2" d="M-5 -4C-4 -19 5 -18 6 -4Z" />
            <path fill="#75634c" d="M-3 -4L-2 -8L4 -8L5 -4Z" />
            <path fill="#484642" d="M10 -12Q21 -12 22 -9L20 -4H15L16 -7L9 -5L6 -7Z" />
            <g className="boatman">
              <path fill="var(--cloth)" d="M14 -19Q10 -19 9 -14L7 -8Q13 -6 19 -9L17 -17Z" />
              <path fill="#973f28" d="M9 -12L18 -11L18 -9.5L8 -10Z" />
              <path fill="#efbd83" d="M12 -22L18 -22L18 -20L19 -19L18 -17L15 -17L13 -18Z" />
              <path fill="#48342a" d="M11 -22L15 -22L14 -19L12 -18Z" />
              <circle cx="17" cy="-20" r=".36" />
              <path fill="#c39050" d="M6 -21L14 -26L22 -22Q15 -20 6 -21Z" />
              <path fill="none" stroke="#f0d39a" d="M10 -22L14 -25L18 -22M14 -25L13 -22" />
              <g className="boat-arm">
                <path fill="#efbd83" d="M19 -14L23 -15Q25 -14 23 -12L19 -12Z" />
                <path fill="var(--sleeve)" d="M13 -17Q11 -15 15 -12L20 -11L21 -15L17 -14L15 -17" />
              </g>
            </g>
            <path className="lost-sword" fill="#ded4af" strokeWidth=".4" d="M21 -14L24 -12L25 -14L26 -13L24 -9L23 -10L24 -11L37 -6L39 -4L25 -10Z" />
            <path fill="var(--hull)" d="M-36 -7Q-3 -2 31 -6L38 -10Q34 -2 25 0H-24Q-32 -3 -36 -7Z" />
            <path fill="none" stroke="var(--rim)" strokeWidth=".9" d="M-35 -7Q-3 -2 31 -6L37 -9M-26 -2Q0 0 27 -2" />
            <path fill="none" d="M-22 -5L-20 -1M-7 -4V-1M8 -4L7 -1M28 -5L26 -1" />
          </g>
          <path className="boat-notch" stroke="var(--reed)" strokeWidth="1.4" d="M23 -6L21 -1" />
          <path d="M-56 2Q-40 -1 -17 0Q-32 1 -56 2M-47 4Q-35 2 -28 3Z" opacity=".35" />
        </g>
      </g>
      <g transform="translate(109 36)" fill="none" stroke="currentColor" strokeWidth=".7">
        <ellipse className="sword-ring" rx="16" ry="2.5" />
        <ellipse className="sword-ring" rx="9" ry="1.3" />
      </g>
    </svg>
  )
}

// 守株待兔. One rabbit passes. The farmer waits by the stump alone.
export function WaitingFarmer() {
  return (
    <svg className="stump-tale" viewBox="0 0 140 54" fill="#54381f" stroke="#2f251e" strokeWidth="1.25" strokeLinejoin="round">
      <path fill="var(--ground)" stroke="none" d="M0 47Q27 39 41 43T85 40Q113 35 140 46L119 49L96 48L69 51L72 48L34 50L43 47Z" />
      <path fill="var(--leaf)" opacity=".75" stroke="none" d="M1 47L14 48L26 45L24 48L44 49L38 51L16 50ZM80 48L94 46L107 49L119 46L134 47L124 51L110 50L100 53Z" />
      <path fill="none" opacity=".55" d="M10 47l23 -2m4 3l23 -2m5 2l30 -2m5 1l22 -2" />
      <path d="M75 47Q85 43 82 33L78 29L84 32L84 28L93 27L91 36L98 31L92 39Q91 44 99 46L89 45L86 48L85 45Z" />
      <ellipse cx="88.5" cy="28" rx="5" ry="1.5" fill="#dfb986" />
      <g transform="translate(108 46) scale(1.16) translate(-108 -46)">
        <path fill="#a68553" d="M108 33Q96 32 99 37L104 43L101 46H109L107 39Q117 42 117 36Z" />
        <path fill="var(--trousers)" d="M108 37L101 39L100 45H96Q94 47 105 46L106 42L115 40L116 36Z" />
        <path fill="none" strokeWidth="1.7" d="M120 46L125 18L131 21" />
        <g className="farmer">
          <path fill="var(--cloth, #557575)" d="M106 23Q116 20 118 38L105 36L106 31L100 30Z" />
          <path fill="#b26542" d="M106 32L117 34L117 36L105 34Z" />
          <path fill="#e1b686" d="M104 17L112 18L110 24Q102 25 104 17M104 27L102 23L105 22L107 27Z" />
          <path fill="var(--sleeve, #79918a)" d="M112 26Q109 33 101 31L102 26L106 27L109 25" />
          <path fill="var(--straw)" d="M97 21L108 13L120 19Q108 22 97 21Z" />
          <path fill="none" stroke="#efd299" d="M102 19L108 15L114 18M108 15L106 19" />
        </g>
      </g>
      <g className="hare" fill="#fff5d9" strokeWidth="1.5">
        <path d="M-9 -6Q-8 -14 1 -10L3 -12Q-6 -23 -1 -21L6 -14Q4 -24 8 -22L9 -13Q18 -6 8 -6L5 -3L11 0H2L-1 -2L-9 0L-6 -5Q-15 -3 -12 -10Z" />
        <circle cx="9" cy="-10" r="1" fill="#281d18" />
      </g>
      <path fill="var(--leaf)" stroke="none" d="M2 48L0 39L6 45L5 35L10 44L17 39L12 48ZM74 48L69 42L76 45L76 39L80 47ZM117 49L112 43L121 46L129 35L126 44L138 40L129 48Z" />
    </svg>
  )
}

// Wind-fire wheels, drawn in foreshortening under each foot.
function WindWheel() {
  return (
    <g>
      <path fill="#b44524" d="M10 -12Q2 -21 -26 -14Q-45 -10 -60 -24Q-52 -10 -32 -8L-46 -7Q-27 3 -9 3Q-21 7 -28 4Q-6 19 12 8Z" />
      <path fill="#e78935" d="M-51 -16Q-39 -8 -17 -12Q6 -17 11 -4Q-2 13 -20 2Q-9 4 -8 1Q-26 2 -36 -6Q-27 -3 -21 -6Q-39 -6 -51 -16Z" />
      <g fill="none" stroke="#ffda7d" transform="rotate(-18)">
        <ellipse rx="15" ry="12" strokeWidth="3.2" />
        <path strokeWidth="1.6" d="M-11 3Q-13 -8 -1 -8Q10 -9 10 0Q8 8 -1 7Q-8 6 -6 0Q-3 -4 3 -2M-15 -4Q-22 -9 -33 -10" />
      </g>
    </g>
  )
}

export function LotusRider() {
  return (
    <div className="lotus-tale">
    <svg viewBox="0 0 190 100">
      <g transform="translate(46 84)">
        <g className="river-lotus">
          <path fill="currentColor" opacity=".34" d="M-40 1Q0 -1 40 0L8 2L21 4L-19 3L-8 2Z" />
          <path fill="#5f715b" d="M-3 1C-25 5 -46 0 -28 -2L-18 -1L-26 -4Q-12 -6 -3 1M0 0Q18 -8 32 -3L24 -1Q43 2 0 1" />
          <path fill="#93464a" d="M0 0Q-16 1 -25 -6L-14 -5Q-19 -10 -20 -15Q-10 -14 -6 -8Q-7 -17 0 -23Q6 -17 6 -8Q11 -15 19 -16Q19 -10 13 -5L24 -7Q17 1 0 0" />
          <path fill="#d49372" d="M0 -1Q-13 -6 -13 -19Q-3 -14 0 -7Q4 -15 13 -19Q12 -5 0 -1M-2 0Q-15 -3 -19 -12Q-9 -10 -2 0M2 0Q15 -4 18 -12Q7 -9 2 0" />
          <path fill="#f4d3a0" d="M0 0Q-9 -7 0 -19Q8 -7 0 0M-3 -1Q-10 -3 -12 -11ZM3 -1Q10 -3 12 -11Z" />
          <path fill="#bb6661" d="M0 0Q-4 -5 0 -13Q3 -5 0 0M-3 4L18 3L10 5L-12 6Z" />
        </g>
      </g>
      </svg>
    <svg className="lotus-flight" viewBox="0 0 190 100">
      <g className="rider">
        <g transform="scale(.25)" fill="#2b2527" strokeLinejoin="round">
          <g className="trailing-leg">
            <g transform="translate(-72 -39) rotate(14)"><WindWheel /></g>
            <path d="M-4 -75Q-8 -53 -34 -47L-64 -53L-69 -48L-80 -56L-77 -66L-70 -64L-66 -61Q-49 -60 -38 -64L-23 -79Z" />
            <path fill="#dc9866" d="M-41 -51L-66 -55L-67 -60L-38 -61Z" />
            <path fill="#b33820" d="M-61 -63L-57 -62L-60 -52L-64 -51Z" />
          </g>
          <g className="leading-leg">
            <g transform="translate(38 -15)"><WindWheel /></g>
            <path d="M-9 -78Q12 -92 37 -92Q53 -92 47 -76L34 -41L37 -33Q50 -33 51 -39Q56 -29 39 -27L24 -28L28 -42L30 -74Q6 -52 -9 -61Z" />
            <path fill="#f1bb83" d="M33 -70L44 -73L33 -40L29 -40Z" />
            <path fill="#922c21" d="M27 -46L37 -45L35 -37L26 -38Z" />
            <path fill="#eece90" d="M26 -43L36 -42L35 -40L26 -41Z" />
          </g>
          <path fill="#344647" d="M-29 -85Q-19 -97 3 -90Q20 -90 32 -100L25 -94Q44 -98 49 -84Q32 -86 24 -70Q7 -54 -9 -57L-22 -47Q-38 -38 -57 -51L-46 -52Q-60 -56 -64 -67Q-40 -60 -29 -85Z" />
          <path fill="#697364" d="M-53 -61Q-37 -56 -17 -79Q-23 -61 -42 -56L-34 -57L-43 -54ZM8 -75L32 -94Q13 -84 9 -86Z" />
          <path fill="#edb580" stroke="#59352b" strokeWidth="2" d="M11 -119Q24 -117 33 -110L63 -124L69 -130L76 -129L74 -123L68 -119Q40 -95 31 -97L6 -104Z" />
          <path fill="#9e3524" d="M47 -119L53 -122L57 -111L51 -108Z" />
          <path fill="none" stroke="#f4c566" strokeWidth="3.2" d="M65 -120C90 -124 96 -161 78 -163C60 -165 48 -129 61 -122" />
          <path fill="#db9c70" d="M7 -135L28 -128L19 -117L9 -110L-4 -119Z" />
          <path fill="#a62c20" stroke="#592423" strokeWidth="2" d="M-22 -88Q-19 -112 4 -125Q15 -112 23 -111L13 -98L6 -86Z" />
          <path fill="#ed633b" d="M-12 -101L4 -123L15 -111L3 -97L9 -98L2 -91Z" />
          <path fill="#edb580" stroke="#59352b" strokeWidth="2" d="M-3 -122Q-11 -124 -17 -116L-36 -103L-66 -110L-73 -114L-80 -112L-75 -109L-80 -107L-68 -104Q-46 -92 -34 -92L-6 -104Q1 -109 -3 -122Z" />
          <path fill="#ad3420" d="M-62 -111L-55 -109L-58 -98L-65 -101Z" />
          <path fill="#e6b459" d="M-58 -110L-56 -110L-59 -98L-61 -99ZM-23 -93L9 -90L5 -82L-26 -87Z" />
          <path fill="#c14228" d="M-23 -87Q-46 -77 -83 -83Q-65 -72 -40 -76L-74 -64Q-32 -63 -13 -83L-31 -55L-7 -80L12 -66L7 -82Z" />
          <g className="red-sash">
            <path fill="var(--silk)" d="M13 -117C-45 -101 -53 -164 -104 -142C-148 -124 -155 -73 -205 -102Q-178 -77 -153 -91C-128 -101 -109 -142 -84 -134C-57 -126 -31 -91 13 -117Z" />
            <path fill="#9c2e23" d="M5 -119C-60 -104 -51 -61 -108 -87Q-82 -65 -56 -80C-36 -91 -35 -105 5 -119Z" />
            <path fill="none" stroke="#ffc36a" strokeWidth="1.6" d="M-50 -124Q-90 -161 -120 -124C-148 -90 -164 -88 -177 -91" />
          </g>
          <g className="rider-head">
            <path d="M-1 -140Q-7 -150 2 -157Q-7 -171 6 -175Q16 -178 18 -165L29 -164Q36 -182 47 -173Q54 -166 43 -158Q55 -149 43 -138Q29 -123 12 -127L1 -122L4 -133L-9 -131Z" />
            <path fill="#f0b780" stroke="#55322c" strokeWidth="1.7" d="M41 -151L42 -143L46 -138L42 -137L39 -129Q34 -123 20 -132L14 -140L21 -143L23 -151L28 -145L30 -153L35 -147Z" />
            <path d="M32 -144L41 -142L37 -140ZM10 -139Q7 -128 -5 -123Q12 -127 16 -136Z" />
            <path fill="#e6aa51" d="M1 -158Q9 -165 19 -163L16 -160L4 -156ZM31 -164L44 -158L39 -158Z" />
            <path fill="#ae3226" d="M26 -141L30 -137L26 -136ZM39 -133L42 -134L39 -132Z" />
          </g>
        </g>
      </g>
    </svg>
    </div>
  )
}
