import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isProductOwned } from "@/features/storefront/ownership";

const plan = { id: "20", productType: "SUBSCRIPTION", price: 100000, subscriptionDetails: { planCode: "PLUS" } };
const owned = [{ storeProductId: 5, characterId: 7, sourceType: "ORDER" }];

describe("quyền sở hữu trên thẻ sản phẩm", () => {
  it("nhận ra gói còn hiệu lực dù không phải gói đầu tiên", () => {
    assert.equal(isProductOwned(plan, [], [{ productId: 10, planCode: "BASIC" }, { productId: 20, planCode: "PLUS" }]), true);
  });
  it("giữ cách nhận diện theo mã gói khi API dùng ID sản phẩm khác", () => {
    assert.equal(isProductOwned(plan, [], [{ productId: 99, planCode: "PLUS" }]), true);
  });
  it("không khóa mua gói khác hoặc gói đã hết hạn không còn trong danh sách active", () => {
    assert.equal(isProductOwned(plan, [], [{ productId: 10, planCode: "BASIC" }]), false);
    assert.equal(isProductOwned(plan, [], []), false);
    assert.equal(isProductOwned(plan, []), false);
  });
  it("giữ nguyên quyền sở hữu nhân vật", () => {
    assert.equal(isProductOwned({ id: "5", productType: "CHARACTER" }, owned, []), true);
    assert.equal(isProductOwned({ id: "8", productType: "CHARACTER", characterDetails: { characterId: 7 } }, owned, []), true);
    assert.equal(isProductOwned({ id: "8", productType: "CHARACTER" }, owned, []), false);
  });
  it("không coi thiết bị là sản phẩm chỉ mua một lần", () => {
    assert.equal(isProductOwned({ ...plan, productType: "LED" }, owned, [{ productId: 20 }]), false);
  });
  it("giữ quy tắc gói nhân vật đã sở hữu toàn bộ và gói kèm LED", () => {
    const character = { productId: 5, characterId: 7, itemType: "CHARACTER", quantity: 1, unitPrice: 50000 };
    const bundle = { id: "30", productType: "BUNDLE", price: 45000, bundleDetails: { items: [character] } };
    assert.equal(isProductOwned(bundle, owned, []), true);
    assert.equal(isProductOwned({ ...bundle, bundleDetails: { items: [character, { productId: 12, itemType: "LED", quantity: 1, unitPrice: 150000 }] } }, owned, []), false);
  });
});
