"use client";

import type { MemberTier } from "../tier";
import { useTierLook } from "../useTierLook";

/** Vị trí và nhịp cố định để server và client vẽ giống nhau. */
const SPARKS = Array.from({ length: 16 }, (_, index) => ({
  "--mt-x": `${(index * 61 + 7) % 96}%`,
  "--mt-y": `${(index * 37 + 11) % 82}%`,
  "--mt-z": `${6 + ((index * 5) % 9)}px`,
  "--mt-duration": `${(1.8 + (index % 5) * 0.45).toFixed(2)}s`,
  "--mt-delay": `${(-index * 0.37).toFixed(2)}s`,
}));

/** Nền động. Phần tử cha cần class `mt-scene`. */
export default function TierBackdrop({ tier, frame }: { tier: MemberTier; frame?: MemberTier }) {
  const look = useTierLook();
  const style = frame ?? look.frame(tier);
  return (
    <span className="mt-backdrop" data-tier={style} aria-hidden="true">
      <span className="mt-wash" />
      {style !== "bronze" &&
        SPARKS.slice(0, style === "silver" ? 6 : SPARKS.length).map((style, index) => (
          <i key={index} style={style as React.CSSProperties} />
        ))}
    </span>
  );
}
