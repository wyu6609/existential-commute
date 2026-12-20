import React from 'react'

// Draw the title as two custom lines of lettering. The outer strokes share
// a silhouette so every counter and keyline stays sharp on a narrow screen.
const glyphs = {
  E: [55, 'M0 0H55V20H23V34H50V54H23V70H55V90H0Z'],
  X: [67, 'M0 0H25L34 25L43 0H67L48 44L67 90H42L33 62L24 90H0L19 45Z'],
  I: [23, 'M0 0H23V90H0Z'],
  S: [
    61,
    'M12 0H49L61 12V30H38V20H23V32L52 42Q61 45 61 55V78L49 90H12L0 78V60H23V70H38V57L10 47Q0 44 0 34V12Z',
  ],
  T: [63, 'M0 0H63V21H43V90H20V21H0Z'],
  N: [67, 'M0 0H22L45 45V0H67V90H45L22 46V90H0Z'],
  A: [70, 'M0 90L18 0H53L70 90H46L44 74H26L23 90ZM29 55H41L35 18Z'],
  L: [52, 'M0 0H23V69H52V90H0Z'],
  C: [62, 'M13 0H49L62 13V36H38V20H24V70H38V53H62V77L49 90H13L0 77V13Z'],
  O: [66, 'M13 0H53L66 13V77L53 90H13L0 77V13ZM24 20V70H42V20Z'],
  M: [84, 'M0 0H28L42 39L56 0H84V90H62V43L49 79H35L22 43V90H0Z'],
  U: [65, 'M0 0H24V69H41V0H65V77L52 90H13L0 77Z'],
}
function row(text) {
  let x = 0
  return [...text].map((letter, i) => {
    const [width, path] = glyphs[letter]
    const origin = x
    x += width + 5
    return <path key={i} transform={'translate(' + origin + ' 0)'} d={path} fillRule="evenodd" />
  })
}
export function Wordmark() {
  return (
    <h1 className="wordmark" aria-label="The Existential Commute">
      <svg viewBox="-20 -12 758 336" aria-hidden="true">
        <defs>
          <linearGradient id="sunset" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#ffea64" />
            <stop offset=".46" stopColor="#ffca32" />
            <stop offset="1" stopColor="#ff8b1f" />
          </linearGradient>
          <g id="first">{row('EXISTENTIAL')}</g>
          <g id="second" transform="translate(1 99) scale(1.306 1.405)">
            {row('COMMUTE')}
          </g>
          <g id="letters">
            <use href="#first" />
            <use href="#second" />
          </g>
        </defs>
        <g transform="translate(70 60) rotate(-4 332 105) skewX(-11)" strokeLinejoin="round">
          <path fill="#0d1b2d" d="M-8 -6H660V98H669V232H-8Z" />
          <use href="#letters" stroke="#081524" strokeWidth="19" transform="translate(0 9)" />
          <use href="#letters" stroke="#081524" strokeWidth="17" />
          <use href="#first" fill="#fff9dc" />
          <use href="#second" fill="url(#sunset)" />
          <path d="M-3 -22L40 -49H241L277 -22Z" fill="none" />
          <g transform="translate(14 -26)">
            <path d="M-6 17L-4 -12H40L42 -29H135L141 -13H346L310 15Z" fill="#0a192c" />
            <path
              fill="#ff5538"
              d="M-4 -7H37V-1H-6ZM-9 3H37V9H-11ZM147 -7H326L298 -1H147ZM147 3H283L250 9H147Z"
            />
            <text
              x="46"
              y="9"
              fill="#fffae5"
              fontFamily="Display,sans-serif"
              fontWeight="700"
              fontSize="47"
              letterSpacing="4"
              textLength="91"
              lengthAdjust="spacingAndGlyphs"
            >
              THE
            </text>
          </g>
        </g>
      </svg>
    </h1>
  )
}
