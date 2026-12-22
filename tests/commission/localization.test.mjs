import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatCommissionDeliverableMessage, formatCommissionSystemMessage, commissionStatusLabel } from "@/features/commission-chat/commission-status";
import { commissionPricingLabel } from "@/features/commission/localization";

describe("nội dung tự động trong luồng thiết kế", () => {
  it("dịch mẫu bản xem trước cũ từ BE, giữ đúng số phiên bản", () => {
    assert.equal(formatCommissionDeliverableMessage("Preview version 1 is ready for your review."), "Bản xem trước phiên bản 1 đã sẵn sàng để bạn kiểm tra.");
    assert.equal(formatCommissionDeliverableMessage("  Preview version 12 is ready for your review.  "), "Bản xem trước phiên bản 12 đã sẵn sàng để bạn kiểm tra.");
    assert.equal(formatCommissionDeliverableMessage("Staff đã kiểm duyệt và gửi bản phác thảo v3 tới quý khách."), "Nhân viên đã kiểm duyệt và gửi bản phác thảo phiên bản 3 tới bạn.");
  });
  it("giữ nguyên lời nhắn tự do và nội dung đã là tiếng Việt", () => {
    for (const content of ["Please keep the blue sky.", "Đã cập nhật theo yêu cầu.", "Preview version blue is ready for your review."]) {
      assert.equal(formatCommissionDeliverableMessage(content), content);
    }
    assert.equal(formatCommissionDeliverableMessage(null), "");
  });
  it("hiển thị tiếng Việt cho thanh toán, nghiệm thu và phân công tự động", () => {
    assert.equal(
      formatCommissionSystemMessage("Payment confirmed. Initial deposit of 100,000 VND received. Commission workflow and chat room are now unlocked."),
      "Đã thanh toán thành công 100.000 VND. Quy trình thiết kế và phòng trò chuyện đã được mở.",
    );
    // Tin cũ đã lưu ở DB còn chữ "cọc" và số tiền thô.
    assert.equal(
      formatCommissionSystemMessage("Đã xác nhận thanh toán. Đã nhận khoản cọc ban đầu 11500 VNĐ. Quy trình thiết kế và phòng trò chuyện hiện đã được mở khóa."),
      "Đã thanh toán thành công 11.500 VND. Quy trình thiết kế và phòng trò chuyện đã được mở.",
    );
    assert.doesNotMatch(
      formatCommissionSystemMessage("Đã xác nhận thanh toán. Đã nhận khoản cọc theo yêu cầu. Quy trình thiết kế và phòng trò chuyện hiện đã được mở khóa."),
      /cọc/,
    );
    assert.match(formatCommissionSystemMessage("Customer approved preview version 2. The commission is now completed."), /phiên bản 2/);
    assert.match(formatCommissionSystemMessage("This commission has been reassigned to a new designer."), /nhà thiết kế mới/);
    assert.equal(commissionStatusLabel("AWAITING_ESTIMATE"), "Chờ họa sĩ dự kiến thời gian sửa");
  });
  it("chuẩn hóa nhãn cấu hình cũ và giữ nguyên tiêu chí tùy chỉnh", () => {
    assert.equal(commissionPricingLabel("Định dạng hiển thị (Format Type)"), "Định dạng hiển thị");
    assert.equal(commissionPricingLabel("Matrix Size"), "Kích thước ma trận LED");
    assert.equal(commissionPricingLabel("Standard 30 FPS GIF"), "GIF tiêu chuẩn 30 khung hình/giây");
    assert.equal(commissionPricingLabel("Tông màu Ocean Blue do khách chọn"), "Tông màu Ocean Blue do khách chọn");
  });
});
