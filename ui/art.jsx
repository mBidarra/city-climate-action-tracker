import React from "react";
export function Logo() {
  return (
    <svg className="mark" viewBox="0 0 42 42" aria-hidden="true">
      <rect width="42" height="42" rx="13" fill="currentColor" />
      <circle cx="24.5" cy="13" r="5" fill="#ffcd69" />
      <g fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
        <path d="M8 22q6-7 13 0t13 0M8 28q6-7 13 0t13 0" />
      </g>
    </svg>
  );
}
function Tree({ x, y, s = 1, c = "#418b68", f = "#154f4b", kind = 0 }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + s + ")"}>
      {kind === 0 ? (
        <path
          fill={c}
          d="M-15 -22 C-15 -35 -6 -53 0 -53 S15 -35 15 -22 A15 15 0 1 1 -15 -22"
        />
      ) : kind === 1 ? (
        <path d="M-16 -9 L-7 -25 H-13 L0 -57 13 -25 H7 L16 -9Z" fill={c} />
      ) : (
        <circle cy="-23" r="17" fill={c} />
      )}
      <path
        d="M0 0V-35 M0 -22 l-7 -7 M0 -17 l7 -7"
        fill="none"
        stroke={f}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </g>
  );
}
function Turbine({ x, y, s = 1, a = -15 }) {
  return (
    <g
      transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
      fill="white"
    >
      <path d="M-2 71 L-1 0 H1 L2 71Z" fill="#fafff3" />
      <g transform={"rotate(" + a + ")"}>
        {[0, 120, 240].map((i) => (
          <path
            key={i}
            transform={"rotate(" + i + ")"}
            d="M0 1L-2 -10Q-3 -12 0 -48Q2 -49 2 -10L1 1Z"
          />
        ))}
      </g>
      <circle r="3.4" fill="#578e83" />
      <circle r="2" fill="white" />
    </g>
  );
}
function House({
  x,
  y = 184,
  w,
  h,
  c = "#84c6ad",
  side = "#59a894",
  wc = "#338578",
  step = 8,
  cap = true,
}) {
  return (
    <g transform={"translate(" + x + " " + (y - h) + ")"}>
      {cap && <path fill={side} d={"M4 1V-5H" + (w - 2) + "V1Z"} />}
      <rect width={w} height={h} fill={c} />
      <rect x={w * 0.72} width={w * 0.28} height={h} fill={side} />
      {Array.from({ length: Math.floor((h - 4) / step) }, (_, j) => (
        <g key={j}>
          {Array.from({ length: Math.floor((w * 0.68) / 7) }, (_, i) => (
            <rect
              key={i}
              x={3 + i * 6.6}
              y={5 + j * step}
              width="3.5"
              height={step * 0.48}
              fill={wc}
              opacity=".69"
            />
          ))}
        </g>
      ))}
    </g>
  );
}
function Birds({ x = 0, y = 0 }) {
  return (
    <g
      transform={"translate(" + x + " " + y + ")"}
      stroke="#31605c"
      strokeWidth="1.75"
      strokeLinecap="round"
      fill="none"
    >
      <path d="M0 5q6 -1 8 4q3 -6 9 -6M20 -8q6 0 8 4q2 -5 7 -5M34 12q4 -1 7 3q1 -4 6 -5" />
    </g>
  );
}
function Bike({ x = 0, y = 0, s = 1 }) {
  return (
    <g
      transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <g stroke="#173f40" strokeWidth="3.5">
        <circle cx="-35" cy="-20" r="20" />
        <circle cx="35" cy="-20" r="20" />
      </g>
      <path
        d="M-35 -20L-12 -46H23L-1 -20Z M-1 -20L-15 -54M35 -20L18 -61H28"
        stroke="#da5b35"
        strokeWidth="4"
      />
      <path
        d="M-24 -55h15M22 -61h9 M-7 -26l12 12"
        stroke="#193f38"
        strokeWidth="4"
      />
      <circle cx="-1" cy="-20" r="5" fill="#19433d" />
    </g>
  );
}
const line = (n, f) =>
  Array.from({ length: n }, (_, i) => (
    <React.Fragment key={i}>{f(i)}</React.Fragment>
  ));
export function Landscape({ wide = false }) {
  return (
    <svg
      viewBox={wide ? "-130 -65 780 305" : "0 0 650 240"}
      preserveAspectRatio="xMaxYMax meet"
      className="landscape"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="water" x1="0" x2="1" y1="0" y2="0">
          <stop stopColor="#acdbcc" />
          <stop offset="1" stopColor="#69bbb6" />
        </linearGradient>
      </defs>
      {wide && (
        <>
          <path
            fill="#b0dbca"
            d="M-135 158Q-82 122 -15 151T139 140L190 181V241H-135Z"
          />
          <path fill="#83c6aa" d="M-135 180Q-67 130 33 180T200 165V241H-135Z" />
          <path
            d="M-135 209Q-85 171 -21 185T176 204V240H-135Z"
            fill="#4e9f89"
          />
          <path
            fill="#fff"
            opacity=".77"
            d="M252 -23q6 -11 18 -10q11 -25 31 -9q11 -3 17 11q13 0 16 8ZM466 -2q4 -8 15 -8q8 -14 21 -6q8 -2 12 8q12 1 15 6Z"
          />
          <Birds x={396} y={-35} />
        </>
      )}
      <circle cx="428" cy="80" r="51" fill="#ffd678" />
      <g fill="white" opacity=".83">
        <path d="M145 72q2 -10 18 -10q12 -23 33 -10q15 -2 18 12q11 0 16 8Z M492 42q5 -8 18 -8q9 -21 30 -7q10 -2 17 9q12 0 15 6Z M369 66q10 -9 24 -8q18 -2 21 3q14 -1 18 6Z" />
      </g>
      <Birds x={313} y={38} />
      <path
        d="M5 194Q129 154 171 132T278 103Q346 61 405 107Q442 123 491 103L557 68Q599 69 650 46V205Z"
        fill="#b0dbca"
      />
      <path
        d="M55 194Q138 169 211 131Q252 106 298 124Q363 160 402 143Q500 112 531 114Q594 81 650 79V212Z"
        fill="#83c6aa"
      />
      <Turbine x={572} y={57} s={0.96} a={14} />
      <Turbine x={618} y={67} s={0.65} a={-24} />
      <Turbine x={227} y={105} s={0.59} a={7} />
      <path d="M404 167Q501 144 547 120Q610 96 650 112V182Z" fill="#4e9f89" />
      {[
        [241, 23, 43],
        [256, 24, 59],
        [277, 32, 51],
        [306, 28, 81],
        [340, 32, 90],
        [384, 28, 70],
        [423, 33, 95],
        [455, 24, 64],
        [527, 29, 50],
        [575, 36, 43],
      ].map(([x, w, h]) => (
        <House
          key={x}
          x={x}
          w={w}
          h={h}
          c="#9fd6bc"
          side="#69b39f"
          wc="#61a58e"
        />
      ))}
      <House x={320} w={31} h={88} c="#ffedc5" side="#d4bc8d" wc="#71a08b" />
      <House x={357} w={40} h={113} c="#41847a" side="#286962" wc="#afe5cc" />
      <path d="M360 53V71H388V53Z" fill="#579b8b" />
      <path
        stroke="#286962"
        strokeWidth="2"
        d="M374 40V55M363 57h18M363 62h18"
      />
      <House x={284} w={38} h={61} c="#e7efc9" side="#a6be98" wc="#689681" />
      <House x={393} w={46} h={61} c="#87bc9f" side="#519886" wc="#256b63" />
      <House x={446} w={35} h={91} c="#f6dfaa" side="#d4a276" wc="#5c8876" />
      <House x={481} w={36} h={67} c="#397c74" side="#225f58" wc="#a7d39d" />
      <House x={519} w={42} h={44} c="#f8eecf" side="#e5bc84" wc="#619b89" />
      <path d="M519 140l16 -15h22l12 15Z" fill="#c77548" />
      {line(28, (i) => (
        <Tree
          x={201 + i * 17}
          y={180 + Math.sin(i * 4) * 4}
          s={0.43 + ((i * 7) % 11) * 0.033}
          c={["#2f8468", "#73ad65", "#1c6e5f", "#538d51"][i % 4]}
          kind={i % 3}
        />
      ))}
      <path
        d="M0 222Q90 199 156 194Q226 181 300 177H650V240H0Z"
        fill="url(#water)"
      />
      <path
        d="M194 207h143m11 0h47m107 0h32m7 -14h67m-387 27h153m32 -2h43m-8 8h44m-192 9h120"
        stroke="#e0f8df"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity=".82"
      />
      <g stroke="#ecf9df" fill="none">
        <path d="M194 190H594 M231 182H594" strokeWidth="3" />
        <path
          d="M216 188q48 -3 76 -50q46 52 104 48q61 0 101 -48q42 45 91 49"
          strokeWidth="2.8"
        />
        {line(18, (i) => (
          <path
            d={
              "M" +
              (301 + i * 11) +
              " 189 V" +
              (148 + Math.sin((i * Math.PI) / 17) * 36)
            }
            strokeWidth="1.35"
          />
        ))}
        <path d="M292 201V134M497 201V134" strokeWidth="5" />
      </g>
      <path
        d="M236 191H569M284 201h17m185 0h20"
        stroke="#398278"
        strokeWidth="3.8"
      />
      <path d="M67 240Q120 201 213 207T410 240Z" fill="#89bc71" />
      <path d="M0 240Q151 180 279 240Z" fill="#528f58" />
      <Tree x={168} y={222} s={1.32} c="#589d65" />
      <Tree x={193} y={219} s={1.13} c="#20695b" kind={1} />
      <path d="M445 240Q529 203 564 208L650 189V240Z" fill="#2b795e" />
      <Tree x={615} y={214} s={2.02} c="#196252" kind={1} />
      <Tree x={643} y={208} s={1.57} c="#3d905f" />
      <Tree x={572} y={218} s={1.1} c="#7db055" kind={2} />
      <Tree x={594} y={212} s={1.59} c="#44925d" />
      <path
        d="M507 240Q522 218 534 229Q547 199 575 220Q606 193 622 215Q641 206 650 224V240Z"
        fill="#155346"
      />
      <path d="M102 240Q124 219 165 225T220 240Z" fill="#2c7852" />
      {wide && (
        <>
          <path d="M-135 223Q-57 174 85 216T206 240H-135Z" fill="#589b63" />
          <Tree x={-91} y={230} s={1.84} c="#237463" kind={1} />
          <Tree x={-112} y={220} s={1.85} c="#398d60" />
          <Tree x={-66} y={229} s={1.24} c="#8dbc61" kind={2} />
          <Tree x={-48} y={230} s={1.28} c="#257361" />
          <path
            d="M-135 204Q-116 192 -96 217Q-65 207 -50 224Q-37 205 -12 226Q12 224 24 240H-135Z"
            fill="#195747"
          />
        </>
      )}
      <Bike x={242} y={222} s={0.49} />
    </svg>
  );
}
