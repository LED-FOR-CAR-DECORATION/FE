import { Flag } from "lucide-react";

/** Số lần họa sĩ trễ hạn vẽ; không hiện gì khi chưa trễ lần nào. */
export default function LateFlagBadge({ count }: { count?: number }) {
  if (!count) return null;
  return (
    <span className="inline-flex items-center gap-1 border border-red-600 bg-red-50 px-1.5 py-0.5 text-[10px] font-black text-red-700">
      <Flag size={10} aria-hidden="true" /> Trễ hạn {count} lần
    </span>
  );
}
