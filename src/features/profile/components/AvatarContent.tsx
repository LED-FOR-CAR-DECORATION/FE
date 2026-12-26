"use client";

import { useState } from "react";

/** Nội dung ô avatar: ảnh nếu có và tải được, không thì chữ cái đầu. Ô cha cần `overflow-hidden`. */
export default function AvatarContent({ src, initial }: { src?: string; initial: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) return <>{initial}</>;
  // eslint-disable-next-line @next/next/no-img-element -- ảnh người dùng tải lên, nằm trên bucket lưu trữ
  return <img src={src} alt="" className="h-full w-full object-cover" onError={() => setFailedSrc(src)} />;
}
