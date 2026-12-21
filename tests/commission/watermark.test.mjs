import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { encodeWatermarkedGif, watermarkInk, watermarkScale, watermarkText } from "@/features/commission/watermark";
import { decodeGifBytesToFrames } from "@/features/designer/domain/gifCodec";

const frame = (color) => ({ width: 64, height: 32, pixels: Array(64 * 32).fill(color), texts: [] });

describe("watermark bản khách xem", () => {
  it("phóng to ảnh LED nhỏ, không phóng ảnh đã lớn", () => {
    assert.equal(watermarkScale(32, 32), 12);
    assert.equal(watermarkScale(64, 32), 6);
    assert.equal(watermarkScale(512, 512), 1);
    assert.match(watermarkText(42), /· #42$/);
  });

  it("chữ luôn khác màu nền, cả nền trắng, nền đen và điểm tắt", () => {
    for (const color of ["#FFFFFF", "#000000", "#12AB34", "#8C8C8C", ""]) assert.notEqual(watermarkInk(color), color);
  });

  it("phủ mọi khung hình và giữ nguyên phần ngoài chữ, tốc độ, số khung", () => {
    const mask = (width, height) => Uint8Array.from({ length: width * height }, (_, index) => (index % 7 === 0 ? 1 : 0));
    const bytes = encodeWatermarkedGif([frame("#FF0000"), frame("#00FF00"), frame("")], 120, mask);
    const decoded = decodeGifBytesToFrames(bytes, 384, 192);
    assert.equal(decoded.frames.length, 3);
    assert.equal(decoded.frameDelayMs, 120);
    ["#FF0000", "#00FF00", ""].forEach((color, index) => {
      const { pixels } = decoded.frames[index];
      assert.equal(pixels[0], watermarkInk(color));
      assert.equal(pixels[1], color);
      assert.equal(pixels.filter((pixel) => pixel === watermarkInk(color)).length, Math.ceil((384 * 192) / 7));
    });
  });
});
