import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { designerFacts, onTimeLabel, revisionQuotaLabel } from "@/features/commission/designerFacts";

const designer = {
  designerId: 5, fullName: "An", matchedCriteria: 1, matchedPoints: 7, activeCommissions: 2,
  ratedCommissions: 3, onTimeCommissions: 2, onTimeRate: 66, lateFlags: 1,
};

describe("ba tiêu chí gợi ý họa sĩ", () => {
  it("nêu kỹ năng, số việc đang làm và tỉ lệ đúng hạn", () => {
    assert.equal(designerFacts(designer, 2), "7 điểm · khớp 1/2 tiêu chí · đang làm 2 yêu cầu · đúng hạn 66% (2/3)");
    assert.equal(designerFacts({ ...designer, activeCommissions: 0 }, 0), "chưa có việc · đúng hạn 66% (2/3)");
  });
  it("họa sĩ mới ghi chưa có dữ liệu thay vì 0% hay 100%", () => {
    assert.equal(onTimeLabel({ ratedCommissions: 0, onTimeCommissions: 0, onTimeRate: null }), "chưa có dữ liệu đúng hạn");
    assert.equal(onTimeLabel({}), "chưa có dữ liệu đúng hạn");
  });
  it("vẫn hiện 0% khi mọi yêu cầu đều trễ", () => {
    assert.equal(onTimeLabel({ ratedCommissions: 2, onTimeCommissions: 0, onTimeRate: 0 }), "đúng hạn 0% (0/2)");
  });
  it("không nói gì về đúng hạn khi BE chưa trả số liệu", () => {
    assert.equal(designerFacts({ designerId: 5, fullName: "An", activeCommissions: 1 }, 0), "đang làm 1 yêu cầu");
  });
});

describe("lượt sửa", () => {
  it("nói rõ lượt được tặng do trễ hạn", () => {
    assert.equal(revisionQuotaLabel(1, 3, 1), "1/3 (gồm 1 lượt tặng do trễ hạn)");
    assert.equal(revisionQuotaLabel(0, 2, 0), "0/2");
    assert.equal(revisionQuotaLabel(undefined, 2), "0/2");
  });
});
