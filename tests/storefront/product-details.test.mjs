import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bundlePeriodText, describedTags, productDetailTexts } from "@/features/storefront/productDetails";

describe("nội dung chi tiết sản phẩm", () => {
  it("gộp mô tả sản phẩm, bundle, nhân vật và quyền lợi, bỏ đoạn trống", () => {
    const titles = (item) => productDetailTexts(item).map((entry) => entry.title);
    assert.deepEqual(titles({ description: "A", bundleDetails: { description: "B" } }), ["Giới thiệu sản phẩm", "Về bundle"]);
    assert.deepEqual(titles({ description: " ", characterDetails: { description: "C" } }), ["Về nhân vật"]);
    assert.deepEqual(titles({ subscriptionDetails: { perksDescription: "D" } }), ["Quyền lợi của gói"]);
    assert.deepEqual(titles({}), []);
  });
  it("không lặp lại mô tả giống hệt nhau", () => {
    assert.equal(productDetailTexts({ description: "A", characterDetails: { description: " A " } }).length, 1);
  });
  it("chỉ lấy thẻ có giải thích", () => {
    assert.deepEqual(
      describedTags({ tags: [{ name: "Anime", description: "Phong cách anime" }, { name: "Neon", description: null }] }),
      [{ name: "Anime", description: "Phong cách anime" }],
    );
  });
  it("hiện thời gian bundle theo giờ Việt Nam", () => {
    assert.match(bundlePeriodText({ endAt: "2026-12-24T17:30:00Z" }), /^Đến .*00:30.*25\/12\/2026|^Đến .*25\/12\/2026.*00:30/);
    assert.match(bundlePeriodText({ startAt: "2026-12-01T00:00:00Z", endAt: "2026-12-31T00:00:00Z" }), / đến /);
    assert.equal(bundlePeriodText({ startAt: null, endAt: "không hợp lệ" }), "");
    assert.equal(bundlePeriodText(undefined), "");
  });
});
