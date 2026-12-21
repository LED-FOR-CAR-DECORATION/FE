import { decodeGifBytesToFrames, encodeFramesToGifBytes } from "@/features/designer/domain/gifCodec";
import { hexToRgb, rgbToHex, type PixelDocumentState } from "@/features/designer/domain/pixelDocument";
import { SITE } from "@/config/site";

/** Cạnh dài tối thiểu của bản có watermark: ảnh gốc 32–64px quá nhỏ để đọc được chữ. */
const TARGET_EDGE = 384;
const MAX_SCALE = 12;
const STRENGTH = 0.3;
/** Điểm LED tắt không có màu để pha, nên chữ ở đó dùng một màu xám tối. */
const OFF_PIXEL_INK = "#4A4A4A";

export const watermarkText = (commissionId: number) => `${SITE.name.toUpperCase()} · #${commissionId}`;

export function watermarkScale(width: number, height: number) {
  return Math.min(MAX_SCALE, Math.max(1, Math.ceil(TARGET_EDGE / Math.max(width, height))));
}

/** Chữ sáng hơn trên nền tối và tối hơn trên nền sáng, nên luôn nhìn thấy. */
export function watermarkInk(hex: string): string {
  if (!hex) return OFF_PIXEL_INK;
  const { r, g, b } = hexToRgb(hex);
  const target = 0.299 * r + 0.587 * g + 0.114 * b > 140 ? 0 : 255;
  const mix = (value: number) => Math.round(value + (target - value) * STRENGTH);
  return rgbToHex(mix(r), mix(g), mix(b));
}

/** Phóng to một khung và phủ `mask` (kích thước đã phóng to, 1 = điểm thuộc chữ). */
export function watermarkFrame(frame: PixelDocumentState, scale: number, mask: Uint8Array): PixelDocumentState {
  const width = frame.width * scale;
  const height = frame.height * scale;
  const pixels = new Array<string>(width * height);
  const inks = new Map<string, string>();
  for (let y = 0; y < height; y += 1) {
    const row = Math.floor(y / scale) * frame.width;
    for (let x = 0; x < width; x += 1) {
      const source = frame.pixels[row + Math.floor(x / scale)] ?? "";
      const index = y * width + x;
      if (!mask[index]) {
        pixels[index] = source;
        continue;
      }
      let ink = inks.get(source);
      if (!ink) inks.set(source, (ink = watermarkInk(source)));
      pixels[index] = ink;
    }
  }
  return { width, height, pixels, texts: [] };
}

export function encodeWatermarkedGif(
  frames: PixelDocumentState[],
  frameDelayMs: number,
  drawMask: (width: number, height: number) => Uint8Array,
): Uint8Array {
  const { width, height } = frames[0];
  const scale = watermarkScale(width, height);
  const mask = drawMask(width * scale, height * scale);
  return encodeFramesToGifBytes(frames, frameDelayMs, 1, undefined, (frame) => watermarkFrame(frame, scale, mask));
}

function canvasContext(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Trình duyệt không tạo được bản có watermark.");
  return context;
}

/** Chữ nghiêng lặp lại kín khung hình. */
function drawTextMask(text: string, width: number, height: number): Uint8Array {
  const context = canvasContext(width, height);
  const size = Math.max(14, Math.round(Math.max(width, height) * 0.052));
  context.font = `800 ${size}px Arial, sans-serif`;
  context.textBaseline = "middle";
  const stepX = context.measureText(text).width + size * 1.6;
  const stepY = size * 3;
  const reach = Math.hypot(width, height) / 2;
  context.translate(width / 2, height / 2);
  context.rotate(-Math.PI / 6);
  for (let row = 0, y = -reach; y <= reach; row += 1, y += stepY) {
    for (let x = -reach - (row % 2) * (stepX / 2); x <= reach; x += stepX) context.fillText(text, x, y);
  }
  const { data } = context.getImageData(0, 0, width, height);
  return Uint8Array.from({ length: width * height }, (_, index) => (data[index * 4 + 3] >= 128 ? 1 : 0));
}

/** Ảnh tĩnh (PNG, WEBP, JPG) thành một khung; giữ nguyên điểm trong suốt. */
async function decodeStillImage(blob: Blob): Promise<PixelDocumentState> {
  const bitmap = await createImageBitmap(blob);
  const shrink = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * shrink));
  const height = Math.max(1, Math.round(bitmap.height * shrink));
  const context = canvasContext(width, height);
  context.imageSmoothingEnabled = shrink < 1;
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const { data } = context.getImageData(0, 0, width, height);
  const pixels = Array.from({ length: width * height }, (_, index) => {
    const at = index * 4;
    return data[at + 3] < 128 ? "" : rgbToHex(data[at], data[at + 1], data[at + 2]);
  });
  return { width, height, pixels, texts: [] };
}

/** Bản khách xem trước khi chấp nhận: phóng to và có watermark trên mọi khung hình. */
export async function createWatermarkedCopy(artwork: Blob, commissionId: number): Promise<Blob> {
  const bytes = new Uint8Array(await artwork.arrayBuffer());
  const isGif = bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46;
  let frames: PixelDocumentState[];
  let frameDelayMs = 100;
  if (isGif) {
    const decoded = decodeGifBytesToFrames(bytes, bytes[6] | (bytes[7] << 8), bytes[8] | (bytes[9] << 8));
    if (!decoded) throw new Error("Không đọc được ảnh GIF của phiên bản. Hãy mở trình vẽ và lưu lại.");
    frames = decoded.frames;
    frameDelayMs = decoded.frameDelayMs;
  } else {
    frames = [await decodeStillImage(artwork)];
  }
  const text = watermarkText(commissionId);
  const encoded = encodeWatermarkedGif(frames, frameDelayMs, (width, height) => drawTextMask(text, width, height));
  return new Blob([encoded as Uint8Array<ArrayBuffer>], { type: "image/gif" });
}
