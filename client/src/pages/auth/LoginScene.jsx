import React from 'react';
import { COMPANY } from '../../data/mockHrmsData';

const SKIN = '#f3a878';
const HAIR = '#152a5c';

/** Standing figure; the origin is the floor point between the feet. */
function Person({ x, y, shirt, trousers, hair, backArm, frontArm, children }) {
  const arm = ({ sleeve, forearm, hand }) => (
    <>
      <path d={forearm} stroke={SKIN} strokeWidth="13" />
      <circle cx={hand[0]} cy={hand[1]} r="9" fill={SKIN} stroke="none" />
      <path d={sleeve} stroke={shirt} strokeWidth="21" />
    </>
  );
  return (
    <g transform={`translate(${x} ${y})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {arm(backArm)}
      <path d="M-34-6h22v6h-34q0-6 12-6zM12-6h22q12 0 12 6H12z" fill={HAIR} />
      <path d="M-27-158h54q9 74 7 152H13L1-112-13-6h-22q-2-78 8-152z" fill={trousers} />
      <path d="M-8-276H8v26H-8z" fill="#e2935f" />
      <path d="M-18-254q18 9 36 0 14 4 14 18-6 40-4 84h-56q2-44-4-84 0-14 14-18z" fill={shirt} />
      <ellipse cx="0" cy="-292" rx="19" ry="23" fill={SKIN} />
      <path d={hair} fill={HAIR} />
      {children}
      {arm(frontArm)}
    </g>
  );
}

function Plant({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g fill="none" stroke="#6f9be8" strokeWidth="4" strokeLinecap="round">
        <path d="M0-44Q-6-84-34-100M0-44Q2-96 8-128M0-44Q10-78 40-88" />
      </g>
      <path d="M-34-100q-30 4-36-24 32-12 48 12 0 10-12 12z" fill="#8db4f7" />
      <path d="M8-124q-26-20-8-52 28 14 22 46-4 8-14 6z" fill="#b3cefb" />
      <path d="M38-86q4-32 38-30 2 32-26 38-10 0-12-8z" fill="#7aa5f0" />
      <path d="M-2-58q-26 4-38-16 24-14 42 4z" fill="#a4c4fa" />
      <path d="M-28-46h56l-8 46h-40z" fill="#c9dcfd" />
      <path d="M-32-50h64v10h-64z" fill="#a4c4fa" />
    </g>
  );
}

/** Night skyline seen through the office windows. Purely decorative. */
export function LoginBackdrop() {
  const towers = [
    [30, 210, 90], [130, 150, 70], [215, 250, 110], [350, 180, 80], [445, 300, 100], [560, 130, 90],
    [670, 230, 75], [760, 170, 120], [895, 290, 85], [995, 200, 95], [1105, 260, 110], [1230, 160, 80], [1325, 230, 100],
  ];
  return (
    <svg className="lgn-backdrop" viewBox="0 0 1440 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle cx="620" cy="80" r="30" fill="#e8effd" opacity="0.85" />
      {towers.map(([x, h, w], i) => (
        <g key={x}>
          <rect x={x} y={560 - h} width={w} height={h} fill={i % 2 ? '#152b5a' : '#1a3264'} />
          <g fill="#f5cf7a" opacity="0.4">
            <rect x={x + 16} y={560 - h + 24} width="7" height="12" />
            <rect x={x + 30} y={560 - h + 24} width="7" height="12" />
            <rect x={x + w - 24} y={560 - h + 66} width="7" height="12" />
            <rect x={x + 18} y={560 - h + 98} width="7" height="12" />
          </g>
        </g>
      ))}
      <path d="M330 0h16v560h-16zM850 0h16v560h-16z" fill="#33476f" />
    </svg>
  );
}

/** Original illustration: a team presenting the company values on a board in the office. */
export default function LoginScene() {
  return (
    <svg className="lgn-scene" viewBox="0 0 800 500">
      <g stroke="#5b76ab" strokeWidth="3">
        <path d="M118-900V44M650-900V66" />
      </g>
      <path d="M80 78q4-34 38-34t38 34z" fill="#8db4f7" />
      <path d="M612 100q4-34 38-34t38 34z" fill="#8db4f7" />
      <path d="M92 78h52l-6 9H98zM624 100h52l-6 9h-40z" fill="#ffd97a" />

      <ellipse cx="390" cy="470" rx="385" ry="20" fill="#223c70" opacity="0.6" />

      {/* Board with the company's vision, mission, purpose and values */}
      <path d="M262 350l-16 118M498 350l16 118" stroke="#7aa5f0" strokeWidth="7" strokeLinecap="round" />
      <rect x="196" y="38" width="368" height="322" rx="10" fill="#7aa5f0" />
      <rect x="206" y="48" width="348" height="302" rx="5" fill="#eef4ff" />
      <foreignObject x="206" y="48" width="348" height="302">
        <div className="lgn-board">
          {['Vision', 'Mission', 'Purpose'].map((title) => (
            <section key={title}>
              <h2>{title}</h2>
              <p>{COMPANY[title.toLowerCase()]}</p>
            </section>
          ))}
          <section>
            <h2>Values</h2>
            <p>{COMPANY.values.map((value) => value.title).join(' · ')}</p>
          </section>
        </div>
      </foreignObject>

      {/* Desk with laptop */}
      <g transform="translate(-34 0)">
        <path d="M38 362v106M196 362v106" stroke="#7aa5f0" strokeWidth="7" strokeLinecap="round" />
        <rect x="18" y="350" width="200" height="13" rx="6" fill="#a4c4fa" />
        <path d="M58 292h78l10 52H68z" fill="#4c74c9" />
        <path d="M62 344h98v6H62z" fill="#c9dcfd" />
        <path d="M170 326h16v24h-16z" fill="#f58a3c" />
      </g>

      <Person
        x={150} y={470} shirt="#b7bdfb" trousers="#f58a3c"
        hair="M-21-288q-6-34 22-34 28 0 21 32-6-14-18-16-14 2-25 18z"
        backArm={{ sleeve: 'M-24-238L-40-196', forearm: 'M-40-196L-22-160', hand: [-20, -158] }}
        frontArm={{ sleeve: 'M24-238L40-206', forearm: 'M40-206L51-242', hand: [52, -246] }}
      />
      <Person
        x={626} y={470} shirt="#2fb4bd" trousers="#27488f"
        hair="M20-288q8-36-20-36-30 0-24 40 2 32-6 42 18 4 22-14 0-24-6-34 22 0 34 2z"
        backArm={{ sleeve: 'M-24-238L-46-226', forearm: 'M-46-226L-70-252', hand: [-72, -255] }}
        frontArm={{ sleeve: 'M24-238L38-198', forearm: 'M38-198L14-178', hand: [10, -178] }}
      />
      <Person
        x={712} y={470} shirt="#ffe1c4" trousers="#f58a3c"
        hair="M-21-286q-4-38 22-38t21 38q-4-20-16-22-18 2-27 22z"
        backArm={{ sleeve: 'M24-238L36-196', forearm: 'M36-196L8-180', hand: [4, -180] }}
        frontArm={{ sleeve: 'M-24-238L-38-196', forearm: 'M-38-196L-14-176', hand: [-10, -176] }}
      >
        <rect x="-22" y="-216" width="44" height="56" rx="4" fill="#27488f" />
        <rect x="-17" y="-209" width="34" height="44" rx="2" fill="#eef4ff" />
        <path d="M-10-198h20M-10-188h20" stroke="#9ab6e8" strokeWidth="4" />
      </Person>

      <Plant x={776} y={478} scale={0.6} />
    </svg>
  );
}
