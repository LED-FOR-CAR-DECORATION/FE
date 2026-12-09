import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { commissionDeadlineState } from "@/features/commission/deadline";
import { formatCommissionDate } from "@/features/commission/config/statusMeta";
import { buildCommissionReassignment, canReassignCommission, canReassignDesigner } from "@/features/commission/reassignment";

describe("hạn commission và giờ Việt Nam", () => {
  const due = "2026-12-08T10:00:00Z";
  it("đếm ngày và thời gian còn lại, không làm mất phần ngày", () => {
    assert.deepEqual(commissionDeadlineState(due, Date.parse(due) - 90061000), { overdue: false, label: "Còn 1 ngày 01:01:01" });
  });
  it("chuyển sang quá hạn đúng thời điểm deadline", () => {
    assert.deepEqual(commissionDeadlineState(due, Date.parse(due)), { overdue: true, label: "Quá hạn 00:00:00" });
    assert.equal(commissionDeadlineState(due, Date.parse(due) + 61000).label, "Quá hạn 00:01:01");
  });
  it("không tạo countdown giả khi thiếu hoặc sai ngày", () => {
    for (const value of [undefined, null, "", "invalid"]) assert.equal(commissionDeadlineState(value, 0), null);
  });
  it("hiển thị giờ Việt Nam kể cả khi ngày UTC khác ngày địa phương", () => {
    const formatted = formatCommissionDate("2026-12-31T18:04:00Z", true);
    assert.match(formatted, /01\/01\/2027/);
    assert.match(formatted, /01:04/);
    assert.equal(formatCommissionDate("invalid", true), "—");
  });
});

describe("điều chuyển commission theo CMS-25", () => {
  const detail = { status: "IN_PROGRESS", assignedStaffId: 12, assignedDesignerId: 20 };
  it("chỉ Manager/Admin có thao tác trên yêu cầu chưa kết thúc", () => {
    assert.equal(canReassignCommission("PAID", "MANAGER"), true);
    assert.equal(canReassignCommission("IN_PROGRESS", "ADMIN"), true);
    for (const role of ["STAFF", "DESIGNER", "CUSTOMER", undefined]) assert.equal(canReassignCommission("PAID", role), false);
    for (const status of ["COMPLETED", "CANCELLED", "EXPIRED"]) assert.equal(canReassignCommission(status, "MANAGER"), false);
  });
  it("đổi Staff không gửi Designer và giữ nguyên trạng thái", () => {
    assert.deepEqual(buildCommissionReassignment({ staffId: "13", designerId: "", reason: "  Chuyển ca  " }, detail), { staffId: 13, reason: "Chuyển ca" });
    assert.equal(detail.status, "IN_PROGRESS");
  });
  it("không nhầm phân công Designer ban đầu với reassign", () => {
    assert.equal(canReassignDesigner({ status: "PAID", assignedDesignerId: null }), false);
    assert.throws(() => buildCommissionReassignment({ staffId: "", designerId: "21", reason: "Thay người" }, { status: "PAID" }));
    assert.deepEqual(buildCommissionReassignment({ staffId: "", designerId: "21", reason: "Thay người" }, detail), { designerId: 21, reason: "Thay người" });
  });
  it("chặn mã sai, no-op, thiếu người nhận hoặc lý do", () => {
    for (const staffId of ["0", "-1", "1.5", "abc", "9007199254740992", "12"]) {
      assert.throws(() => buildCommissionReassignment({ staffId, designerId: "", reason: "Thay người" }, detail));
    }
    for (const reason of ["", "   ", "x".repeat(501)]) assert.throws(() => buildCommissionReassignment({ staffId: "13", designerId: "", reason }, detail));
    assert.throws(() => buildCommissionReassignment({ staffId: "", designerId: "", reason: "Thay người" }, detail));
    assert.throws(() => buildCommissionReassignment({ staffId: "", designerId: "20", reason: "Thay người" }, detail));
  });
});
