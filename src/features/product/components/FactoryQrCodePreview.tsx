"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Copy,
  Download,
  Eye,
  Loader2,
  Printer,
  QrCode,
  ShieldAlert,
  Smartphone,
  X,
} from "lucide-react";
import {
  downloadFactoryQrPng,
  generateFactoryQrDataUrl,
  parseFactoryQrPayload,
  printFactoryQrSticker,
} from "@/lib/qr/factoryQr";

interface FactoryQrCodeImageProps {
  qrPayload: unknown;
  serialNumber: string;
  size?: number;
}

/**
 * Renders a real, scannable QR code PNG generated client-side from the canonical compact
 * factory JSON payload {"v":1,"sn":"...","mac":"...","sig":"..."} so it can be scanned
 * directly on screen by Lumintra Mobile (ClaimDeviceScreen).
 */
export function FactoryQrCodeImage({
  qrPayload,
  serialNumber,
  size = 196,
}: FactoryQrCodeImageProps) {
  const parsed = parseFactoryQrPayload(qrPayload);
  const compactPayload = parsed?.compactPayload ?? null;

  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!compactPayload) {
      setDataUrl(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setError(null);
    generateFactoryQrDataUrl(compactPayload, Math.max(size * 2, 440))
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) {
          setDataUrl(null);
          setError("Không thể tạo hình ảnh mã QR.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [compactPayload, size]);

  if (!compactPayload) return null;

  return (
    <div
      style={{ width: size, height: size }}
      className="relative flex shrink-0 items-center justify-center border-2 border-black bg-white p-1.5 shadow-[3px_3px_0_0_#000]"
    >
      {error ? (
        <div className="flex flex-col items-center gap-1 p-2 text-center text-[11px] font-bold text-red-700">
          <ShieldAlert size={20} aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : dataUrl ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={dataUrl}
          alt={`Mã QR kích hoạt thiết bị ${serialNumber}`}
          width={size - 12}
          height={size - 12}
          className="h-full w-full object-contain [image-rendering:pixelated]"
        />
      ) : (
        <Loader2 size={22} className="animate-spin text-primary-ink" aria-hidden="true" />
      )}
    </div>
  );
}

export interface QuickQrTarget {
  instanceId: number;
  serialNumber: string;
  macAddress: string;
  modelName: string;
  qrPayload: string;
}

interface QuickFactoryQrModalProps {
  target: QuickQrTarget;
  onClose: () => void;
  onOpenDetail?: (instanceId: number) => void;
}

/**
 * Quick preview & sticker print modal triggered when clicking the "Có sẵn" QR badge
 * directly in the LED Instances inventory table.
 */
export function QuickFactoryQrModal({
  target,
  onClose,
  onOpenDetail,
}: QuickFactoryQrModalProps) {
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  const parsed = parseFactoryQrPayload(target.qrPayload);

  useEffect(() => {
    setMounted(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const handleCopy = async () => {
    if (!parsed) return;
    try {
      await navigator.clipboard.writeText(parsed.compactPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handlePrint = async () => {
    if (!parsed || isPrinting) return;
    setIsPrinting(true);
    try {
      await printFactoryQrSticker({
        serialNumber: target.serialNumber,
        macAddress: target.macAddress,
        modelName: target.modelName,
        qrPayload: parsed.compactPayload,
      });
    } finally {
      setIsPrinting(false);
    }
  };

  const handleDownload = async () => {
    if (!parsed) return;
    await downloadFactoryQrPng({
      serialNumber: target.serialNumber,
      qrPayload: parsed.compactPayload,
    });
  };

  if (!mounted || !parsed) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 font-sans text-text-main"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-qr-modal-title"
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden border-2 border-black bg-white shadow-[6px_6px_0_0_#000]"
      >
        <div className="flex items-start justify-between gap-3 border-b-2 border-black bg-primary/20 px-5 py-3.5">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 border border-black bg-primary px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[1px_1px_0_0_#000]">
              <QrCode size={11} aria-hidden="true" />
              TEM QR NHÀ MÁY · #{target.instanceId}
            </span>
            <h2
              id="quick-qr-modal-title"
              className="mt-1 truncate font-mono text-base font-black uppercase text-black"
            >
              {target.serialNumber}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại mã QR"
            className="btn-secondary p-1.5! shadow-[2px_2px_0_0_#000]"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-4 overflow-y-auto px-5 py-5">
          <FactoryQrCodeImage
            qrPayload={parsed.compactPayload}
            serialNumber={target.serialNumber}
            size={236}
          />

          <div className="flex items-center gap-1.5 border border-black bg-[#f3faf5] px-3 py-1.5 text-[11px] font-bold text-black">
            <Smartphone size={14} className="shrink-0 text-primary-ink" aria-hidden="true" />
            <span>Quét trực tiếp bằng app Lumintra Mobile để kích hoạt thiết bị</span>
          </div>

          <div className="w-full space-y-1.5 border-2 border-black bg-gray-50 p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase text-text-muted">Mẫu LED</span>
              <span className="font-black text-black">{target.modelName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase text-text-muted">Serial</span>
              <span className="font-mono font-black text-black">{target.serialNumber}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase text-text-muted">MAC</span>
              <span className="font-mono font-black text-black">{target.macAddress}</span>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => void handlePrint()}
              disabled={isPrinting}
              className="btn-primary inline-flex flex-1 items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
            >
              {isPrinting ? (
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              ) : (
                <Printer size={14} aria-hidden="true" />
              )}
              In tem QR
            </button>

            <button
              type="button"
              onClick={() => void handleDownload()}
              className="btn-secondary inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
            >
              <Download size={14} aria-hidden="true" />
              Tải PNG
            </button>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="btn-secondary inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
            >
              {copied ? (
                <>
                  <Check size={14} className="text-primary-ink" aria-hidden="true" />
                  Đã chép
                </>
              ) : (
                <>
                  <Copy size={14} aria-hidden="true" />
                  Chép JSON
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t-2 border-dashed border-gray-200 bg-white px-5 py-3">
          {onOpenDetail ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDetail(target.instanceId);
              }}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
            >
              <Eye size={13} aria-hidden="true" />
              Chi tiết thiết bị
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="btn-secondary px-4 py-1.5 text-[11px] font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
