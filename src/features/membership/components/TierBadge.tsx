import { TIER_LABEL, type MemberTier } from "../tier";

export default function TierBadge({ tier, className = "" }: { tier: MemberTier; className?: string }) {
  return (
    <span className={`mt-badge ${className}`} data-tier={tier}>
      {TIER_LABEL[tier]}
    </span>
  );
}
