// Small brush figures for the willow bank and the rocks by the falls.
export function Panda() {
  return (
    <svg className="river-panda" viewBox="0 0 100 95" fill="#474137">
      <path fill="var(--ground)" stroke="#645948" d="M2 89L17 79L54 75L87 82L97 92L79 90L70 94L43 90L22 93Z" />
      <path fill="var(--leaf)" d="M4 87L17 72L44 80L86 74L99 86L69 91Z" />
      <path opacity=".4" d="M8 86Q52 78 95 86Q59 92 8 86" />
      <path d="M69 29C93 38 100 79 74 85Q53 88 28 76L25 44Z" />
      <path fill="#d4bf98" d="M78 45Q98 63 78 81L51 79Q35 78 30 65Q60 72 78 45" />
      <path d="M68 67Q81 63 84 78Q80 88 57 86L43 80Q38 71 46 70Q55 68 59 76ZM37 85Q18 90 17 73Q21 64 31 71L45 80Z" />
      <g className="panda-chew">
        <path d="M27 17C9 8 12 33 24 29M51 17C66 -1 80 25 63 28" />
        <path fill="#e5d3af" stroke="#433931" strokeWidth="1.7" d="M18 39C16 12 49 7 63 24Q79 45 56 54Q30 61 18 39" />
        <path d="M22 34Q25 26 31 30Q34 36 26 40Q21 41 22 34M42 34C49 20 62 39 52 43Q41 43 42 34M30 40Q36 37 39 41L34 45Z" />
        <path fill="#f4d5a0" d="M45 32L50 34L46 35ZM27 33L30 32L29 35Z" />
        <path fill="none" stroke="#393235" strokeWidth="1.8" d="M34 44Q35 50 40 46" />
      </g>
      <g className="bamboo">
        <path fill="none" stroke="#68673c" strokeWidth="3" d="M12 78Q21 55 49 38" />
        <path fill="#52603a" d="M16 69Q3 67 1 50L16 66Q10 51 15 30Q21 45 17 63L24 45Q28 55 16 69M32 52L45 25Q46 42 32 52" />
        <path fill="#959353" d="M23 57L3 41Q19 42 23 57M33 51L32 28Q38 39 33 51" />
      </g>
      <path d="M74 42Q76 66 48 65L27 59Q20 51 31 49L48 54Q61 52 64 43Z" />
      <path fill="#706c6a" d="M33 54Q58 64 69 50Q66 65 33 54" />
      <path fill="var(--leaf)" d="M0 87L18 82L9 68L26 82L32 70L30 84L50 89ZM72 89L85 76L84 65L90 78L100 66L92 87Z" />
    </svg>
  )
}

export function Tiger() {
  return (
    <svg className="river-tiger" viewBox="0 0 160 90" fill="#d78a40" stroke="#372f29" strokeWidth="2" strokeLinejoin="round">
      <path fill="var(--ground)" strokeWidth="1" d="M3 82L22 76L103 73L137 77L150 84L112 82L87 89L60 83L28 86Z" />
      <ellipse cx="79" cy="80" rx="66" ry="3" stroke="none" fill="#222327" opacity=".4" />
      <g className="tiger-tail" fill="none" strokeLinecap="round">
        <path strokeWidth="8" d="M119 62Q150 68 150 45T134 23Q126 23 126 31" />
        <path stroke="#c88742" strokeWidth="5" strokeDasharray="8 5" d="M119 62Q150 68 150 45T134 23Q126 23 126 31" />
      </g>
      <path d="M29 51L44 36Q55 29 78 40C99 50 117 26 132 49Q147 72 127 78L92 79Q89 69 101 69Q88 61 64 72L29 77Z" />
      <path fill="#f8ebce" stroke="none" d="M45 69Q64 53 100 63L93 69L72 70L53 76M94 72H106L104 78H93Z" />
      <path fill="#282729" stroke="none" d="M48 36L57 34L55 44L63 56ZM63 36L69 37L72 51ZM76 40L86 43L85 60L79 49ZM94 42L102 41L96 54ZM109 39L117 39L107 62ZM125 42L130 48L118 56ZM136 56L126 62L136 61L134 67L121 70L130 74L117 76L111 68Z" />
      <path d="M66 56Q68 78 35 80H13Q8 71 22 71L39 68L44 55" />
      <path fill="#f8ebce" stroke="none" d="M15 78Q14 72 22 72L34 71L31 78Z" />
      <path fill="#282729" stroke="none" d="M49 56L57 62L53 67ZM44 64L52 71L43 69L36 76L38 67Z" />
      <g className="tiger-head">
        <path d="M17 37C8 22 17 13 26 24L40 23C51 9 61 20 52 35L56 51L47 49L46 56L35 63L18 56L9 45Z" />
        <path fill="#f8ebce" stroke="none" d="M14 40L27 43L31 49L46 42L40 53L31 61L16 54L10 47Z" />
        <path fill="#282729" stroke="none" d="M17 30L15 22L24 25ZM43 26L53 19L49 30ZM20 29L40 28L31 31L30 36L38 34L29 40L24 35L27 35L27 31ZM13 35L24 40L19 43ZM32 41L45 35L38 42ZM55 38L42 45L53 44ZM21 47L30 46L26 51Z" />
        <path fill="none" strokeWidth="1.4" d="M14 43Q18 46 22 44M33 44Q38 46 41 42M26 50L26 54L33 55M26 54L21 56M18 51L3 53M34 50L51 51" />
      </g>
      <path stroke="none" fill="var(--leaf)" d="M12 85L0 75L14 80L9 67L22 81L37 86ZM100 85L117 80L112 68L124 79L135 64L131 78L151 71L140 85Z" />
    </svg>
  )
}
