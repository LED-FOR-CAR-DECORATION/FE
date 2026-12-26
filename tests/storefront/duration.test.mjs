import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatDuration, secondsUntil } from "@/lib/duration";

describe("thời gian còn lại để thanh toán", () => {
  it("tách ngày, giờ, phút, giây và bỏ đơn vị 0 ở đầu", () => {
    assert.equal(formatDuration(4319 * 60 + 54), "2 ngày 23 giờ 59 phút 54 giây");
    assert.equal(formatDuration(86400), "1 ngày 0 giờ 0 phút 0 giây");
    assert.equal(formatDuration(63), "1 phút 3 giây");
    assert.equal(formatDuration(0), "0 giây");
  });
  it("dừng ở 0 khi quá hạn và không tạo số khi thiếu ngày", () => {
    const at = "2026-12-21T10:00:00Z";
    assert.equal(secondsUntil(at, Date.parse(at) - 1500), 1);
    assert.equal(secondsUntil(at, Date.parse(at) + 9000), 0);
    for (const value of [undefined, null, "", "sai"]) assert.equal(secondsUntil(value), null);
  });
});
