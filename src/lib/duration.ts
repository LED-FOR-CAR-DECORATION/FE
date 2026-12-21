const UNITS: [label: string, seconds: number][] = [["ngày", 86_400], ["giờ", 3_600], ["phút", 60], ["giây", 1]];

/** Số giây còn lại tới `iso` (không âm); null khi thiếu hoặc sai ngày. */
export function secondsUntil(iso?: string | null, nowMs = Date.now()): number | null {
  if (!iso) return null;
  const target = new Date(iso).getTime();
  return Number.isFinite(target) ? Math.max(0, Math.floor((target - nowMs) / 1000)) : null;
}

/** "2 ngày 23 giờ 59 phút 54 giây"; bỏ các đơn vị bằng 0 ở đầu. */
export function formatDuration(totalSeconds: number): string {
  let rest = Math.max(0, Math.floor(totalSeconds));
  const parts = UNITS.map(([label, size]) => {
    const value = Math.floor(rest / size);
    rest %= size;
    return { label, value };
  });
  const first = parts.findIndex((part) => part.value > 0);
  return parts.slice(first < 0 ? -1 : first).map((part) => `${part.value} ${part.label}`).join(" ");
}
