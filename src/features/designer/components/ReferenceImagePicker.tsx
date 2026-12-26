"use client";

import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Loader2, X } from "lucide-react";
import {
  fetchCommissionReferenceImage,
  getManagementCommission,
  type CommissionManagementDetail,
} from "@/features/commission/services/management-commission.api";
import { commissionErrorMessage, isRequestCancelled } from "@/features/commission/errors";

type ReferenceImage = NonNullable<CommissionManagementDetail["attachments"]>[number];

/** Chọn một ảnh khách đính kèm trong yêu cầu thiết kế để đưa vào bảng vẽ. */
export default function ReferenceImagePicker({ commissionId, onPick, onClose }: {
  commissionId: number;
  onPick: (file: File) => void;
  onClose: () => void;
}) {
  const [images, setImages] = useState<ReferenceImage[] | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);
  const download = useRef<AbortController | null>(null);

  useEffect(() => {
    closeRef.current?.focus();
    return () => download.current?.abort();
  }, []);

  useEffect(() => {
    let active = true;
    const query = getManagementCommission(commissionId);
    query
      .then(({ data }) => { if (active) setImages(data.attachments ?? []); })
      .catch((failure) => {
        if (!active || isRequestCancelled(failure)) return;
        setImages([]);
        setError(commissionErrorMessage(failure, "Không tải được danh sách ảnh tham khảo."));
      });
    return () => { active = false; query.cancel(); };
  }, [commissionId]);

  async function pick(image: ReferenceImage) {
    if (loadingId !== null) return;
    const controller = new AbortController();
    download.current = controller;
    setLoadingId(image.attachmentId);
    setError("");
    try {
      onPick(await fetchCommissionReferenceImage(commissionId, image.attachmentId, controller.signal));
    } catch (failure) {
      if (controller.signal.aborted) return;
      const status = axios.isAxiosError(failure) ? failure.response?.status : undefined;
      setError(
        status === 403
          ? "Chỉ họa sĩ được giao yêu cầu này mới lấy được ảnh."
          : status === 404
            ? "Ảnh này không còn tồn tại."
            : "Không tải được ảnh. Ảnh phải là PNG, JPEG, GIF hoặc WebP, tối đa 10 MB.",
      );
      setLoadingId(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reference-picker-title"
      onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
    >
      <div className="ase-panel flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden shadow-2xl">
        <div className="ase-panel-head flex items-center justify-between px-3 py-2">
          <h3 id="reference-picker-title" className="text-xs font-black uppercase tracking-wide text-[#1f2a24]">
            Ảnh khách gửi · Yêu cầu #{commissionId}
          </h3>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Đóng danh sách ảnh khách gửi" className="ase-btn p-1 text-[#1f2a24]">
            <X size={14} />
          </button>
        </div>

        <div className="overflow-y-auto p-4">
          {error && (
            <p role="alert" className="mb-3 border border-red-600 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{error}</p>
          )}
          {images === null ? (
            <p role="status" className="flex items-center justify-center gap-2 py-8 text-xs font-bold text-[#1f2a24]">
              <Loader2 size={14} className="animate-spin" /> Đang tải ảnh tham khảo…
            </p>
          ) : images.length === 0 ? (
            !error && <p className="py-8 text-center text-xs font-semibold text-[#4b554f]">Khách không đính kèm ảnh tham khảo nào.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map((image, index) => {
                const label = image.caption || `Ảnh tham khảo ${index + 1}`;
                return (
                  <li key={image.attachmentId}>
                    <button
                      type="button"
                      disabled={loadingId !== null}
                      onClick={() => pick(image)}
                      className="ase-btn relative w-full overflow-hidden p-1 text-left disabled:cursor-wait disabled:opacity-60"
                    >
                      {/* Signed private URL: next/image would cache or rewrite it. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image.imageUrl} alt="" className="aspect-square w-full bg-[#0d1117] object-contain" />
                      <span className="mt-1 block truncate text-[11px] font-bold text-[#1f2a24]">
                        {loadingId === image.attachmentId ? "Đang tải ảnh…" : label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
