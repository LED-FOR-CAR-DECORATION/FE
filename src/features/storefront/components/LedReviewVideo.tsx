"use client";

import { useState } from "react";
import { Play } from "lucide-react";

/** Mã video YouTube (phần sau `watch?v=`). Đổi video thì chỉ cần sửa ở đây. */
const LED_REVIEW_VIDEO_ID = "3AVt0jK6KXk";

/** Khung video review LED. Chỉ tải trình phát YouTube khi khách bấm xem để trang không bị nặng. */
export default function LedReviewVideo() {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <section className="neo-box-no-hover mt-8 bg-white p-6">
      <h2 className="mb-4 border-b-2 border-black pb-3 text-sm font-black uppercase tracking-wider text-black">
        Video review LED
      </h2>
      <div className="relative mx-auto aspect-video w-full max-w-3xl overflow-hidden border-2 border-black bg-black">
        {isPlaying ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${LED_REVIEW_VIDEO_ID}?autoplay=1&rel=0`}
            title="Video review LED"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            // YouTube từ chối phát (lỗi 153) nếu không nhận được referrer.
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsPlaying(true)}
            aria-label="Phát video review LED"
            className="group absolute inset-0 h-full w-full cursor-pointer focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-primary"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://i.ytimg.com/vi/${LED_REVIEW_VIDEO_ID}/hqdefault.jpg`}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-0 grid place-items-center">
              <span className="flex h-12 w-[68px] items-center justify-center rounded-xl bg-[#ff0000] text-white transition-transform group-hover:scale-110">
                <Play size={24} aria-hidden className="fill-current" />
              </span>
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
