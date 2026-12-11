"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, XCircle } from "lucide-react";
import StoreModal from "./StoreModal";
import { apiUpdateProductStatus } from "@/lib/api/products";

interface RejectCharacterModalProps {
  productId: string | number;
  productName: string;
  onClose: () => void;
  onSuccess: (productName: string) => void;
}

export default function RejectCharacterModal({
  productId,
  productName,
  onClose,
  onSuccess,
}: RejectCharacterModalProps) {
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericId = Number(productId);
    if (!Number.isFinite(numericId) || numericId <= 0) {
      setError("Mã sản phẩm không hợp lệ.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await apiUpdateProductStatus(numericId, "REJECTED", reason);
      onSuccess(productName);
      onClose();
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Từ chối nhân vật thất bại. Vui lòng thử lại.";
      setError(message);
      setIsSubmitting(false);
    }
  };

  return (
    <StoreModal
      title={`Từ chối nhân vật #${productId}`}
      badge="TỪ CHỐI DUYỆT"
      description={`Từ chối đăng bán "${productName}" lên cửa hàng và mở khóa phiên bản để Designer chỉnh sửa hoặc nộp lại.`}
      icon={<XCircle size={18} />}
      iconBoxClassName="bg-[#fdba74]"
      onClose={onClose}
      busy={isSubmitting}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="btn-secondary px-4 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
          >
            Hủy
          </button>
          <button
            type="submit"
            form="reject-character-form"
            disabled={isSubmitting}
            className="btn-danger inline-flex items-center gap-2 px-4 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
          >
            {isSubmitting ? (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            ) : (
              <XCircle size={15} aria-hidden="true" />
            )}
            Xác nhận từ chối
          </button>
        </>
      }
    >
      <form id="reject-character-form" onSubmit={handleReject} className="flex flex-col gap-3 text-sm">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 border-2 border-black bg-[#fee2e2] p-3 text-xs font-bold text-black shadow-[2px_2px_0_0_#000]"
          >
            <AlertTriangle size={15} className="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="reject-character-reason"
            className="mb-1.5 flex items-center justify-between gap-2 text-xs font-black uppercase tracking-wide text-black"
          >
            <span>Lý do từ chối (gửi cho Designer)</span>
            <span className="border border-black bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold normal-case tracking-normal text-gray-700">
              Không bắt buộc
            </span>
          </label>
          <textarea
            id="reject-character-reason"
            rows={3}
            maxLength={1000}
            autoFocus
            value={reason}
            disabled={isSubmitting}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ví dụ: Hình ảnh bị cắt viền trên khổ 32×32, màu sắc quá tối hoặc cần thêm khung hình chuyển động..."
            className="w-full border-2 border-black bg-white px-3 py-2 text-xs font-medium text-black placeholder:text-gray-400 focus:shadow-[2px_2px_0_0_#000] focus:outline-none"
          />
        </div>

        <p className="border-2 border-black bg-[#fef08a]/70 p-3 text-xs font-medium text-black">
          Khi xác nhận từ chối, sản phẩm chuyển sang trạng thái <strong>Từ chối</strong> (không bán trên Store) và phiên bản tương ứng bên Designer sẽ được mở khóa để chỉnh sửa, xóa hoặc gửi duyệt lại.
        </p>
      </form>
    </StoreModal>
  );
}

