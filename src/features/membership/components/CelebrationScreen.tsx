"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import type { MemberTier } from "../tier";
import { useTierLook } from "../useTierLook";
import MemberAvatar from "./MemberAvatar";

const CONFETTI_COLORS = ["var(--mt-b)", "var(--mt-c)", "var(--mt-a)", "#fff"];

const CONFETTI = Array.from({ length: 70 }, (_, index) => ({
  "--mt-x": `${(index * 47 + 3) % 100}%`,
  "--mt-color": CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  "--mt-duration": `${(2.6 + (index % 7) * 0.4).toFixed(2)}s`,
  "--mt-delay": `${(-index * 0.23).toFixed(2)}s`,
}));

export interface CelebrationScreenProps {
  tier: MemberTier;
  initial: string;
  planName: string;
  perks: string[];
  /** Có giá trị khi khách đang giữ bậc cao hơn gói vừa mua. */
  keptTier?: MemberTier;
  onClose: () => void;
}

/** Màn ăn mừng toàn màn hình khi một gói vừa được kích hoạt. */
export default function CelebrationScreen({ tier, initial, planName, perks, keptTier, onClose }: CelebrationScreenProps) {
  const titleId = useId();
  const look = useTierLook();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    buttonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
      // Chỉ có một nút nên Tab giữ nguyên ở đó.
      if (event.key === "Tab") {
        event.preventDefault();
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  return createPortal(
    <div className="mt-party" data-tier={look.frame(tier)} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <span className="mt-rays" aria-hidden="true" />
      <span className="mt-confetti" aria-hidden="true">
        {CONFETTI.map((style, index) => (
          <i key={index} style={style as React.CSSProperties} />
        ))}
      </span>
      <div className="mt-stage">
        <div className="mt-pop pt-16">
          <MemberAvatar initial={initial} tier={tier} size={128} />
        </div>
        <div id={titleId} className="mt-rise flex flex-col items-center gap-2">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em]">Đã kích hoạt {planName}</p>
          <p className="mt-party-title">{look.label(tier)}</p>
        </div>
        {perks.length > 0 && (
          <ul className="mt-rise space-y-1 text-sm font-semibold">
            {perks.map((perk) => (
              <li key={perk}>✦ {perk}</li>
            ))}
          </ul>
        )}
        {keptTier && (
          <p className="mt-rise text-xs font-bold">Khung của bạn vẫn là bậc {look.label(keptTier)}.</p>
        )}
        <button
          ref={buttonRef}
          type="button"
          onClick={onClose}
          className="btn-primary mt-rise px-6 py-2 text-xs font-black uppercase"
        >
          Tuyệt vời
        </button>
      </div>
    </div>,
    document.body,
  );
}
