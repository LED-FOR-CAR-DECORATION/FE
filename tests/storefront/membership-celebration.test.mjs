import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { activationKey, newActivations } from "@/features/membership/tier";

const now = Date.parse("2026-12-21T10:00:00Z");
const plan = (subscriptionId, activatedAt) => ({ subscriptionId, activatedAt, memberTier: "GOLD" });

describe("màn ăn mừng gói hội viên", () => {
  it("hiện một lần cho mỗi lần kích hoạt", () => {
    const bought = plan(2, "2026-12-21T09:59:00Z");
    assert.deepEqual(newActivations([bought], [], now), [bought]);
    assert.deepEqual(newActivations([bought], [activationKey(bought)], now), []);
  });
  it("vẫn hiện khi gói mới trùng mã với gói cũ đã ăn mừng", () => {
    const before = plan(2, "2026-12-20T08:00:00Z");
    const bought = plan(2, "2026-12-21T09:59:00Z");
    assert.deepEqual(newActivations([bought], [activationKey(before)], now), [bought]);
  });
  it("bỏ qua gói kích hoạt quá 24 giờ", () => {
    assert.deepEqual(newActivations([plan(1, "2026-12-20T09:00:00Z")], [], now), []);
  });
});
