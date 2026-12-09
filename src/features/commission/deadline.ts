export function commissionDeadlineState(dueAt: string | null | undefined, nowMs: number) {
  const dueMs = dueAt ? Date.parse(dueAt) : NaN;
  if (!Number.isFinite(dueMs) || !Number.isFinite(nowMs)) return null;
  const overdue = dueMs <= nowMs;
  let seconds = Math.ceil(Math.abs(dueMs - nowMs) / 1000);
  const days = Math.floor(seconds / 86400);
  seconds %= 86400;
  const hours = Math.floor(seconds / 3600);
  seconds %= 3600;
  const minutes = Math.floor(seconds / 60);
  const duration = `${days ? `${days} ngày ` : ""}${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return { overdue, label: `${overdue ? "Quá hạn" : "Còn"} ${duration}` };
}
