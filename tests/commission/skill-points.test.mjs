import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { changePoints, fromAllocation, sameAllocation, spentPoints, toAllocation } from "@/features/commission/skillPoints";

describe("điểm kỹ năng của họa sĩ", () => {
  it("cộng, bớt và không vượt số điểm đang có", () => {
    let points = changePoints({ 1: 7 }, 2, 3, 10);
    assert.deepEqual(points, { 1: 7, 2: 3 });
    assert.equal(changePoints(points, 2, 4, 10), points);
    points = changePoints(points, 1, 6, 10);
    assert.equal(spentPoints(points), 9);
  });
  it("không giới hạn mỗi kỹ năng ngoài tổng số điểm", () => {
    assert.equal(changePoints({ 1: 10 }, 1, 11, 30)[1], 11);
    assert.equal(changePoints({ 1: 10 }, 1, 99, 30)[1], 30);
    assert.equal(changePoints({ 1: 0 }, 1, -1, 30)[1], 0);
  });
  it("không bớt được điểm đã lưu, chỉ bớt điểm vừa cộng", () => {
    assert.equal(changePoints({ 1: 6 }, 1, 5, 10, 4)[1], 5);
    assert.equal(changePoints({ 1: 5 }, 1, 0, 10, 4)[1], 4);
  });
  it("không cộng thêm được khi đang dùng quá số điểm", () => {
    assert.equal(changePoints({ 1: 6, 2: 9 }, 1, 7, 10)[1], 6);
  });
  it("chỉ gửi kỹ năng có điểm và coi 0 như chưa cộng", () => {
    assert.deepEqual(fromAllocation({ 1: 0, 2: 3 }), [{ criterionId: 2, points: 3 }]);
    assert.ok(sameAllocation({ 1: 0, 2: 3 }, toAllocation([{ criterionId: 2, points: 3 }])));
    assert.ok(!sameAllocation({ 2: 3 }, {}));
  });
});
