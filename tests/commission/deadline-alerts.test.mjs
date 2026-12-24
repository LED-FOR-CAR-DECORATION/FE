import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { alertKey, alertTime, alertTitle, newAlertsMessage } from "@/features/commission/deadlineAlerts";

const alert = { commissionId: 5, title: "Logo garage", status: "IN_PROGRESS", slaDueAt: "2026-12-21T10:00:00Z", overdue: false };
const at = (iso) => Date.parse(iso);

describe("thông báo hạn", () => {
  it("báo lại khi quá hạn, có hạn mới hoặc chuyển sang chờ duyệt, không báo lại khi chỉ đổi tên", () => {
    const key = alertKey(alert);
    assert.equal(alertKey({ ...alert, title: "Khác" }), key);
    for (const change of [{ overdue: true }, { slaDueAt: "2026-12-24T10:00:00Z" }, { status: "INTERNAL_REVIEW" }]) {
      assert.notEqual(alertKey({ ...alert, ...change }), key);
    }
  });
  it("nói rõ ai đang trễ", () => {
    assert.equal(alertTitle(alert), "Sắp đến hạn nộp bản vẽ");
    assert.equal(alertTitle({ ...alert, overdue: true, status: "INTERNAL_REVIEW" }), "Quá hạn duyệt bản vẽ");
  });
  it("làm tròn thời gian theo phút, giờ, ngày", () => {
    assert.equal(alertTime(alert.slaDueAt, at("2026-12-21T09:35:00Z")), "Còn 25 phút");
    assert.equal(alertTime(alert.slaDueAt, at("2026-12-21T13:30:00Z")), "Trễ 3 giờ");
    assert.equal(alertTime(alert.slaDueAt, at("2026-12-23T11:00:00Z")), "Trễ 2 ngày");
    assert.equal(alertTime(alert.slaDueAt, at("2026-12-21T10:00:00Z")), "Trễ 1 phút");
  });
  it("gộp nhiều thông báo mới thành một câu", () => {
    assert.equal(newAlertsMessage([alert]), "Sắp đến hạn nộp bản vẽ: Logo garage");
    assert.equal(newAlertsMessage([{ ...alert, overdue: true }, { ...alert, overdue: true }, alert]), "2 yêu cầu quá hạn, 1 yêu cầu sắp đến hạn");
  });
});
