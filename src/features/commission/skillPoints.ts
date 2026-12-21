// Điểm kỹ năng của họa sĩ. Hàm thuần; BE giữ cùng giới hạn trong SkillPointRules.

export const MAX_POINTS_PER_CRITERION = 10;

/** criterionId → số điểm đã cộng. Không có hoặc 0 là chưa cộng. */
export type PointAllocation = Record<number, number>;

type Allocated = { criterionId: number; points: number };

export const toAllocation = (criteria: readonly Allocated[] = []): PointAllocation =>
  Object.fromEntries(criteria.map(({ criterionId, points }) => [criterionId, points]));

export const fromAllocation = (points: PointAllocation): Allocated[] =>
  Object.entries(points)
    .filter(([, value]) => value > 0)
    .map(([criterionId, value]) => ({ criterionId: Number(criterionId), points: value }));

export const spentPoints = (points: PointAllocation) => Object.values(points).reduce((sum, value) => sum + value, 0);

/** Đổi điểm của một kỹ năng, chặn ở 0, mức tối đa mỗi kỹ năng và số điểm còn lại. */
export function changePoints(points: PointAllocation, criterionId: number, wanted: number, total: number): PointAllocation {
  const current = points[criterionId] ?? 0;
  const available = Math.max(0, total - spentPoints(points));
  const next = Math.max(0, Math.min(wanted, MAX_POINTS_PER_CRITERION, wanted > current ? current + available : wanted));
  return next === current ? points : { ...points, [criterionId]: next };
}

export const sameAllocation = (a: PointAllocation, b: PointAllocation) =>
  [...Object.keys(a), ...Object.keys(b)].every((id) => (a[Number(id)] ?? 0) === (b[Number(id)] ?? 0));
