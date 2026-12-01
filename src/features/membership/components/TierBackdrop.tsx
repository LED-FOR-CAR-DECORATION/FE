import type { MemberTier } from "../tier";

/** Vị trí và nhịp cố định để server và client vẽ giống nhau. */
const SPARKS = Array.from({ length: 16 }, (_, index) => ({
  "--mt-x": `${(index * 61 + 7) % 96}%`,
  "--mt-y": `${(index * 37 + 11) % 82}%`,
  "--mt-z": `${6 + ((index * 5) % 9)}px`,
  "--mt-duration": `${(1.8 + (index % 5) * 0.45).toFixed(2)}s`,
  "--mt-delay": `${(-index * 0.37).toFixed(2)}s`,
}));

/** Nền động. Phần tử cha cần class `mt-scene`. */
export default function TierBackdrop({ tier }: { tier: MemberTier }) {
  return (
    <span className="mt-backdrop" data-tier={tier} aria-hidden="true">
      <span className="mt-wash" />
      {tier !== "bronze" &&
        SPARKS.slice(0, tier === "silver" ? 6 : SPARKS.length).map((style, index) => (
          <i key={index} style={style as React.CSSProperties} />
        ))}
    </span>
  );
}
