"use client";

import { useEffect, useRef } from "react";
import { ellipsize } from "../ledMessage";

/** Đủ rộng để mọi câu cố định (dài nhất "THÀNH VIÊN MỚI") đứng vừa bảng ở đúng cỡ chữ. */
const COLUMNS = 160;
const ROWS = 22;
const CELL = 8;
const FONT_SIZE = 15;
const BASELINE = 18;
/** Khoảng trống giữa hai lần lặp khi chữ chạy. */
const GAP = 24;
const COLUMNS_PER_SECOND = 22;
const FRAME_MS = 33;

/** Tahoma giữ được khe giữa các nét ở cỡ chấm này; chữ giãn 1 cột để M, N không dính thành mảng. */
const FONT = `700 ${FONT_SIZE}px Tahoma, Verdana, Arial, sans-serif`;
const LIT_ALPHA = 128;

function applyFont(context: CanvasRenderingContext2D) {
  context.font = FONT;
  context.letterSpacing = "1px";
}

/** Chữ rộng hơn mức này thì không đứng vừa bảng: chạy ngang, hoặc cắt bớt nếu máy yêu cầu giảm chuyển động. */
const MAX_STILL_WIDTH = COLUMNS - 4;

/** Vẽ chữ ra canvas phụ rồi đọc từng điểm để biết đèn nào sáng. Chữ luôn giữ nguyên cỡ để còn đọc được. */
function rasterize(message: string, still: boolean) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  applyFont(context);
  const measure = (text: string) => Math.ceil(context.measureText(text).width) + 2;
  const shown = still ? ellipsize(message, (text) => measure(text) <= MAX_STILL_WIDTH) : message;
  const width = measure(shown);
  canvas.width = width;
  canvas.height = ROWS;
  // Đổi kích thước canvas làm mất thiết lập chữ.
  applyFont(context);
  context.fillStyle = "#fff";
  context.fillText(shown, 1, BASELINE);
  return { width, pixels: context.getImageData(0, 0, width, ROWS).data };
}

/** Bảng LED ma trận. Chỉ để trang trí nên ẩn với trình đọc màn hình. */
export default function LedSign({ message }: { message: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = ref.current?.getContext("2d");
    if (!context) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let startedAt = 0;
    let drawnAt = 0;
    let text = rasterize(message, motion.matches);

    const draw = (elapsed: number) => {
      if (!text) return;
      const { width, pixels } = text;
      const scrolling = !motion.matches && width > MAX_STILL_WIDTH;
      const offset = Math.floor((elapsed / 1000) * COLUMNS_PER_SECOND);
      context.clearRect(0, 0, COLUMNS * CELL, ROWS * CELL);
      for (let x = 0; x < COLUMNS; x += 1) {
        const column = scrolling ? (x + offset) % (width + GAP) : x - Math.floor((COLUMNS - width) / 2);
        for (let y = 0; y < ROWS; y += 1) {
          const lit = column >= 0 && column < width && pixels[(y * width + column) * 4 + 3] > LIT_ALPHA;
          context.fillStyle = lit ? `hsl(${135 + Math.sin((x + elapsed / 90) / 14) * 35} 95% 66%)` : "#122018";
          context.beginPath();
          context.arc(x * CELL + CELL / 2, y * CELL + CELL / 2, lit ? CELL * 0.39 : CELL * 0.28, 0, Math.PI * 2);
          context.fill();
        }
      }
    };

    const tick = (now: number) => {
      startedAt ||= now;
      if (now - drawnAt >= FRAME_MS) {
        drawnAt = now;
        draw(now - startedAt);
      }
      frame = window.requestAnimationFrame(tick);
    };

    const start = () => {
      window.cancelAnimationFrame(frame);
      text = rasterize(message, motion.matches);
      startedAt = 0;
      draw(0);
      if (!motion.matches) frame = window.requestAnimationFrame(tick);
    };

    start();
    motion.addEventListener("change", start);
    return () => {
      window.cancelAnimationFrame(frame);
      motion.removeEventListener("change", start);
    };
  }, [message]);

  return (
    <div
      aria-hidden="true"
      className="w-full max-w-[min(660px,80vh)] border-[3px] border-black bg-[#060b08] p-2.5 shadow-[0_0_0_3px_#2b3b30,0_0_45px_rgba(137,200,155,0.35)]"
    >
      <canvas ref={ref} width={COLUMNS * CELL} height={ROWS * CELL} className="block h-auto w-full" />
    </div>
  );
}
