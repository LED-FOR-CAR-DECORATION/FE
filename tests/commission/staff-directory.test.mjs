import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { commissionStaffOptions } from "@/features/commission/staff-directory";
import { buildCommissionReassignment } from "@/features/commission/reassignment";
import { commissionSlaLabels } from "@/features/commission/deadline";

const staff = { accountId: 42, employeeId: 9, name: "An", email: "an@example.com", role: "STAFF", active: true, status: "ACTIVE" };

describe("chọn nhân viên phân công lại", () => {
  it("gửi mã hồ sơ nhân viên thay vì mã tài khoản", () => {
    const [option] = commissionStaffOptions([staff]);
    const payload = buildCommissionReassignment({ staffId: String(option.employeeId), designerId: "", reason: "Chuyển ca" }, { status: "IN_PROGRESS", assignedStaffId: 3 });
    assert.equal(payload.staffId, 9);
    assert.notEqual(payload.staffId, staff.accountId);
  });
  it("không suy đoán mã từ tài khoản nếu BE chưa có employeeId", () => {
    for (const employeeId of [undefined, null, 0, -1, 1.5, "9", NaN, 9007199254740992]) {
      assert.deepEqual(commissionStaffOptions([{ ...staff, employeeId }]), []);
    }
  });
  it("loại nhân viên hiện tại, tài khoản bị khóa và vai trò khác", () => {
    assert.deepEqual(commissionStaffOptions([staff], 9), []);
    for (const override of [{ active: false }, { status: "SUSPENDED" }, { role: "DESIGNER" }, { role: "MANAGER" }]) {
      assert.deepEqual(commissionStaffOptions([{ ...staff, ...override }]), []);
    }
    assert.equal(commissionStaffOptions([{ ...staff, name: null }])[0].name, staff.email);
  });
});

describe("diễn giải hạn công việc", () => {
  it("nêu rõ công việc bị trễ theo trạng thái hiện tại", () => {
    assert.equal(commissionSlaLabels("IN_PROGRESS").overdue, "Quá hạn nộp bản vẽ");
    assert.equal(commissionSlaLabels("INTERNAL_REVIEW").overdue, "Quá hạn duyệt bản vẽ nội bộ");
    assert.equal(commissionSlaLabels("INTERNAL_REVISION_REQUIRED").overdue, "Quá hạn nộp bản chỉnh sửa");
    assert.equal(commissionSlaLabels("AWAITING_ESTIMATE").deadline, "Hạn dự kiến thời gian chỉnh sửa");
    assert.equal(commissionSlaLabels("UNKNOWN").deadline, "Hạn xử lý thiết kế");
  });
});
