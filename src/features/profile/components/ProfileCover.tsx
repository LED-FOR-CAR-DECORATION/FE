"use client";

import { useState, type ReactNode } from "react";

/**
 * Ảnh bìa phủ kín phần tử cha (cha cần `relative` và `overflow-hidden`, vd. `mt-scene`),
 * có lớp tối để chữ trắng phía trên vẫn đọc được. Ảnh lỗi thì vẽ `fallback`.
 */
export default function ProfileCover({ src, fallback = null }: { src: string; fallback?: ReactNode }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (failedSrc === src) return <>{fallback}</>;
  return (
    <span className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh người dùng tải lên, nằm trên bucket lưu trữ */}
      <img src={src} alt="" className="h-full w-full object-cover" onError={() => setFailedSrc(src)} />
      <span className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/40 to-black/10" />
    </span>
  );
}
