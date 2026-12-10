import { useLayoutEffect, useRef } from "react";

/**
 * Lets a textarea grow with its content like a chat box: it starts at its `rows` height,
 * grows line by line up to `maxHeight` px, then scrolls. Shrinks again when text is deleted.
 */
export function useAutoGrowTextarea(value: string, maxHeight: number) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = "auto";
    const borders = element.offsetHeight - element.clientHeight;
    const next = Math.min(element.scrollHeight + borders, maxHeight);
    element.style.height = `${next}px`;
    element.style.overflowY = element.scrollHeight + borders > maxHeight ? "auto" : "hidden";
  }, [value, maxHeight]);

  return ref;
}
