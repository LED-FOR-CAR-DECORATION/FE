/** Subscription plan validity helpers: the API stores seconds, managers enter days/hours/minutes/seconds. */

export const SECONDS_PER_DAY = 86_400;
/** Mirrors the backend limit (10 years). */
export const MAX_DURATION_SECONDS = 10 * 365 * SECONDS_PER_DAY;

export interface DurationParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function splitDuration(totalSeconds: number): DurationParts {
  const safe = Math.max(0, Math.floor(totalSeconds));
  return {
    days: Math.floor(safe / SECONDS_PER_DAY),
    hours: Math.floor((safe % SECONDS_PER_DAY) / 3_600),
    minutes: Math.floor((safe % 3_600) / 60),
    seconds: safe % 60,
  };
}

export function durationToSeconds(parts: DurationParts): number {
  return parts.days * SECONDS_PER_DAY + parts.hours * 3_600 + parts.minutes * 60 + parts.seconds;
}

/** Seconds from the API, falling back to whole days for plans saved before durationSeconds existed. */
export function planDurationSeconds(plan: {
  durationSeconds?: number | null;
  durationDays?: number | null;
}): number | null {
  if (plan.durationSeconds != null && plan.durationSeconds > 0) return plan.durationSeconds;
  if (plan.durationDays != null && plan.durationDays > 0) return plan.durationDays * SECONDS_PER_DAY;
  return null;
}

/** "30 ngày", "1 ngày 2 giờ", "45 phút 30 giây"; zero parts are left out. */
export function formatDuration(totalSeconds: number | null | undefined, fallback = "—"): string {
  if (totalSeconds == null || totalSeconds <= 0) return fallback;
  const { days, hours, minutes, seconds } = splitDuration(totalSeconds);
  const parts = [
    days > 0 && `${days} ngày`,
    hours > 0 && `${hours} giờ`,
    minutes > 0 && `${minutes} phút`,
    seconds > 0 && `${seconds} giây`,
  ].filter(Boolean);
  return parts.join(" ");
}

/** Formats a plan's validity, or `fallback` when it has none (e.g. lifetime). */
export function formatPlanDuration(
  plan: { durationSeconds?: number | null; durationDays?: number | null },
  fallback = "—",
): string {
  return formatDuration(planDurationSeconds(plan), fallback);
}
