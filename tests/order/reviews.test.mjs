import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getReviewableItemIndexes } from "@/features/order/reviews";

const items = [{ productId: 7 }, { productId: 9 }];
const indexesOf = (status, list = items) => [...getReviewableItemIndexes({ status, items: list })];

describe("phần đánh giá trong chi tiết đơn hàng", () => {
  it("hiện cho từng sản phẩm khi đơn hoàn thành", () => {
    assert.deepEqual(indexesOf("COMPLETED"), [0, 1]);
    assert.deepEqual(indexesOf("Completed"), [0, 1]);
  });

  it("không hiện ở mọi trạng thái khác, kể cả đã giao nhưng khách chưa xác nhận", () => {
    for (const status of [
      "PENDING_PAYMENT", "PROCESSING", "PARTIALLY_FULFILLED", "SHIPPING", "DELIVERED",
      "DELIVERY_FAILED", "REFUND", "REFUNDED", "CANCELED",
      "PendingPayment", "Preparing", "HandedOver", "Shipping", "Delivered", "Cancelled", "Pending", "Confirmed",
    ]) {
      assert.deepEqual(indexesOf(status), [], status);
    }
  });

  it("sản phẩm lặp lại chỉ hiện một lần, dòng thiếu mã sản phẩm thì bỏ qua", () => {
    assert.deepEqual(indexesOf("COMPLETED", [{ productId: 7 }, {}, { productId: 7 }, { productId: 9 }]), [0, 3]);
  });
});
