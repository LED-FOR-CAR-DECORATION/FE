"use client";

import { useEffect, useState } from "react";

/**
 * Minimum CSS viewport height (in px) required to lock desktop workspaces into
 * a single-screen non-scrolling layout.
 * - 16:10 laptops & full 1080p@100% monitors (~780-950px) -> locked 1-screen fit.
 * - 16:9 laptops at 125%/150% scaling or 1366x768 (~560-730px) -> natural scroll
 *   with comfortable page sizes instead of micro-paginating 1-3 rows per page.
 */
export const VIEWPORT_LOCK_MIN_HEIGHT = 760;

export function isViewportHeightLocked(viewportHeight: number): boolean {
  return viewportHeight >= VIEWPORT_LOCK_MIN_HEIGHT;
}

export function computeAdaptiveRows(
  viewportHeight: number,
  estimatedRowHeight: number,
  chromeHeight: number,
  maxRows: number,
  rowGap = 0,
  minRows = 1,
): number {
  const available = Math.max(0, viewportHeight - chromeHeight);
  const raw = Math.floor((available + rowGap) / (estimatedRowHeight + rowGap));
  return Math.max(minRows, Math.min(maxRows, raw));
}

/**
 * Computes compact list/table row count from viewport height (debounced 120ms on resize).
 * - On tall viewports (>= 760px, e.g. 16:10): fits rows cleanly inside 1 screen.
 * - On shorter 16:9 laptop viewports (< 760px): uses a comfortable scrollable page size
 *   instead of shrinking to 2-3 rows/page (unless `strictViewportFit` is set, e.g. for modals).
 */
export function useAdaptiveListRows({
  estimatedRowHeight = 64,
  rowGap = 0,
  chromeHeight = 360,
  minRows = 3,
  maxRows = 10,
  defaultRows = 5,
  strictViewportFit = false,
}: {
  estimatedRowHeight?: number;
  rowGap?: number;
  chromeHeight?: number;
  minRows?: number;
  maxRows?: number;
  defaultRows?: number;
  strictViewportFit?: boolean;
} = {}): { rows: number; ready: boolean; isViewportLocked: boolean } {
  const [state, setState] = useState<{
    rows: number;
    ready: boolean;
    isViewportLocked: boolean;
  }>({
    rows: defaultRows,
    ready: false,
    isViewportLocked: true,
  });

  useEffect(() => {
    let timer: number | undefined;
    const compute = () => {
      const height = window.innerHeight;
      const locked = isViewportHeightLocked(height);
      const rows =
        locked || strictViewportFit
          ? computeAdaptiveRows(
              height,
              estimatedRowHeight,
              chromeHeight,
              maxRows,
              rowGap,
              minRows,
            )
          : Math.min(
              maxRows,
              Math.max(
                minRows,
                defaultRows,
                estimatedRowHeight <= 90 ? 8 : 4,
              ),
            );
      setState({
        rows,
        ready: true,
        isViewportLocked: locked,
      });
    };

    compute();
    const onResize = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(compute, 120);
    };
    window.addEventListener("resize", onResize);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [estimatedRowHeight, rowGap, chromeHeight, minRows, maxRows, defaultRows, strictViewportFit]);

  return state;
}
