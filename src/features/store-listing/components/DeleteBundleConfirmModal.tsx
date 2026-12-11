"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { apiDeleteBundle, type ManagedBundleItem } from "@/lib/api/Bundles";
import StoreModal from "./StoreModal";

interface DeleteBundleConfirmModalProps {
  Bundle: ManagedBundleItem;
  onClose: () => void;
  onSuccess: () => void;
}

export default function DeleteBundleConfirmModal({
  Bundle,
  onClose,
  onSuccess,
}: DeleteBundleConfirmModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleDelete = async () => {
    setIsDeleting(true);
    setErrorMessage(null);
    try {
      await apiDeleteBundle(Bundle.BundleId);
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error("Delete Bundle failed:", err);
      const msg =
        err?.response?.data?.message || err?.message || "Xóa Bundle thất bại.";
      setErrorMessage(msg);
      setIsDeleting(false);
    }
  };

  return (
    <StoreModal
      title="Xóa / Ngưng Bundle?"
      description={`Bạn có chắc chắn muốn xóa gói "${Bundle.BundleName} " (Mã #${Bundle.BundleId})?`}
      icon={< AlertTriangle size={18} />}
      iconBoxClassName="bg-[#fecaca]"
      onClose={onClose}
      busy={isDeleting}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="btn-secondary px-4 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="btn-danger inline-flex items-center gap-1.5 px-4 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
          >
            {isDeleting ? (
              <>
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                Đang xử lý...
              </>
            ) : (
              <>
                <Trash2 size={14} aria-hidden="true" />
                Xác nhận Xóa / Ngưng
              </>
            )}
          </button>
        </>
      }
    >
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 border-2 border-black bg-[#fee2e2] p-3 text-xs font-bold text-black shadow-[2px_2px_0_0_#000]"
        >
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}
    </StoreModal >
  );
}
