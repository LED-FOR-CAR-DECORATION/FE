import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { commissionSubmitDestination, SUBMIT_NAVIGATION_FALLBACK_MS, SUBMIT_SLOW_NOTICE_MS } from "@/features/commission/submitNavigation";

describe("điều hướng sau khi gửi yêu cầu thiết kế riêng", () => {
  it("chuyển tới trang thanh toán của commission vừa tạo", () => {
    assert.equal(commissionSubmitDestination({ commissionId: 102 }), "/commissions/102/payment");
    assert.equal(commissionSubmitDestination({ commissionId: "57" }), "/commissions/57/payment");
  });
  it("về danh sách khi phản hồi thiếu id hợp lệ, không để form kẹt hay gửi trùng", () => {
    for (const data of [undefined, null, {}, { commissionId: null }, { commissionId: 0 }, { commissionId: -3 }, { commissionId: 1.5 }, { commissionId: "abc" }]) {
      assert.equal(commissionSubmitDestination(data), "/profile/commissions");
    }
  });
  it("chuyển cứng dự phòng xảy ra trước khi báo gửi chậm", () => {
    assert.ok(SUBMIT_NAVIGATION_FALLBACK_MS > 0 && SUBMIT_NAVIGATION_FALLBACK_MS < SUBMIT_SLOW_NOTICE_MS);
  });
});
