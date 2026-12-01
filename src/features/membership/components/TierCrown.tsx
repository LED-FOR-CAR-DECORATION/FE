"use client";

import { useId } from "react";
import type { MemberTier } from "../tier";

type Point = readonly [number, number];

const CROWNS: Record<MemberTier, { fill: [string, string]; shape: string; tips: Point[] }> = {
  bronze: {
    fill: ["#f0bd93", "#a85f2c"],
    shape: "M8 38 L6 14 L20 24 L32 10 L44 24 L58 14 L56 38 Z",
    tips: [],
  },
  silver: {
    fill: ["#ffffff", "#98a8ba"],
    shape: "M8 38 L5 13 L20 24 L32 7 L44 24 L59 13 L56 38 Z",
    tips: [[5, 13], [32, 7], [59, 13]],
  },
  gold: {
    fill: ["#fff1a0", "#f0a500"],
    shape: "M7 38 L3 14 L15 24 L20 8 L27 23 L32 3 L37 23 L44 8 L49 24 L61 14 L57 38 Z",
    tips: [[3, 14], [20, 8], [32, 4], [44, 8], [61, 14]],
  },
  legend: {
    fill: ["#a5f3fc", "#a855f7"],
    shape: "M7 38 L1 9 L15 23 L18 3 L27 21 L32 -2 L37 21 L46 3 L49 23 L63 9 L57 38 Z",
    tips: [[2, 9], [18, 4], [32, 1], [46, 4], [62, 9]],
  },
};

/** Đá nạm: [hoành độ, màu, nửa đường chéo]. */
const GEMS: Record<MemberTier, readonly (readonly [number, string, number])[]> = {
  bronze: [],
  silver: [[32, "#3b82f6", 4]],
  gold: [[32, "#e11d48", 4.4]],
  legend: [[19, "#22d3ee", 3.6], [32, "#f43f5e", 5], [45, "#22d3ee", 3.6]],
};

export default function TierCrown({ tier }: { tier: MemberTier }) {
  const gradientId = useId();
  const { fill, shape, tips } = CROWNS[tier];
  return (
    <svg className="mt-crown" viewBox="-2 -5 68 51" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={fill[0]} />
          <stop offset="1" stopColor={fill[1]} />
        </linearGradient>
      </defs>
      <path d={shape} fill={`url(#${gradientId})`} stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="8" y="38" width="48" height="6" fill={fill[1]} stroke="#000" strokeWidth="2.5" />
      {tips.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3.2" fill={fill[0]} stroke="#000" strokeWidth="1.5" />
      ))}
      {GEMS[tier].map(([x, color, r]) => (
        <path
          key={x}
          d={`M${x} ${31 - r} L${x + r} 31 L${x} ${31 + r} L${x - r} 31 Z`}
          fill={color}
          stroke="#000"
          strokeWidth="1.3"
        />
      ))}
    </svg>
  );
}
