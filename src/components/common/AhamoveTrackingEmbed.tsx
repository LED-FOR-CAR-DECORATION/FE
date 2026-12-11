"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  MapPin,
  Maximize2,
  RefreshCw,
  X,
} from "lucide-react";

const LEGACY_AHAMOVE_TRACKING_PATTERN = /^https?:\/\/(?:www\.)?ahamove\.com\/track(?:ing)?\/([^/?#]+)/i;

/**
 * Normalizes legacy seeded AhaMove URLs (`ahamove.com/tracking/...`) to the valid
 * AhaMove v3 live tracking format (`expressstg.ahamove.com/s/...`) and verifies
 * that the URL is a safe http(s) AhaMove link before embedding in an iframe.
 */
export function resolveAhamoveTrackingUrl(rawUrl?: string | null): {
  url: string;
  canEmbed: boolean;
} | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;

  const legacyMatch = trimmed.match(LEGACY_AHAMOVE_TRACKING_PATTERN);
  const normalized = legacyMatch
    ? `https://expressstg.ahamove.com/s/${encodeURIComponent(decodeURIComponent(legacyMatch[1]))}`
    : trimmed;

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    const isAhamoveHost = host === "ahamove.com" || host.endsWith(".ahamove.com");
    return {
      url: parsed.toString(),
      canEmbed: isAhamoveHost,
    };
  } catch {
    return null;
  }
}

interface AhamoveTrackingEmbedProps {
  trackingUrl?: string | null;
  trackingNumber?: string | null;
  variant?: "customer" | "staff";
  defaultExpanded?: boolean;
  sectionId?: string;
}

export default function AhamoveTrackingEmbed({
  trackingUrl,
  trackingNumber,
  defaultExpanded = true,
  sectionId = "ahamove-tracking-map",
}: AhamoveTrackingEmbedProps) {
  const resolved = useMemo(() => resolveAhamoveTrackingUrl(trackingUrl), [trackingUrl]);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [modalOpen, setModalOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
  }, [resolved?.url, reloadKey]);

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  if (!resolved) return null;

  const handleReload = () => {
    setIsLoading(true);
    setReloadKey((prev) => prev + 1);
  };

  return (
    <>
      <section
        id={sectionId}
        className="neo-box-no-hover overflow-hidden bg-white"
      >
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black bg-[#f7fbf8] px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <MapPin size={16} className="shrink-0 text-primary-ink" />
            <h2 className="text-xs font-black uppercase tracking-wider text-black sm:text-sm">
              Bản đồ theo dõi AhaMove
            </h2>
            {trackingNumber && (
              <span className="border border-black bg-white px-2 py-0.5 font-mono text-[11px] font-black text-primary-ink">
                {trackingNumber}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {resolved.canEmbed && expanded && (
              <>
                <button
                  type="button"
                  onClick={handleReload}
                  className="btn-secondary inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[11px] font-black uppercase"
                  title="Tải lại bản đồ"
                >
                  <RefreshCw size={12} /> Tải lại
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="btn-secondary inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-[11px] font-black uppercase"
                  title="Mở bản đồ lớn"
                >
                  <Maximize2 size={12} /> Mở rộng
                </button>
              </>
            )}

            <a
              href={resolved.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-black uppercase"
            >
              <ExternalLink size={12} /> Mở trên AhaMove
            </a>

            {resolved.canEmbed && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="btn-secondary inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-[11px] font-black uppercase"
                aria-expanded={expanded}
              >
                {expanded ? (
                  <>
                    <ChevronUp size={13} /> Thu gọn
                  </>
                ) : (
                  <>
                    <ChevronDown size={13} /> Hiện bản đồ
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Embedded Map Body */}
        {resolved.canEmbed && expanded && (
          <div>
            <div className="relative h-[460px] w-full bg-gray-50 sm:h-[520px]">
              {isLoading && (
                <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-white/85 text-xs font-black uppercase text-black">
                  <Loader2 size={22} className="animate-spin text-primary-ink" />
                  <span>Đang tải bản đồ theo dõi AhaMove...</span>
                </div>
              )}
              <iframe
                key={`inline-${reloadKey}-${resolved.url}`}
                src={resolved.url}
                title={`Bản đồ theo dõi đơn hàng AhaMove${trackingNumber ? ` ${trackingNumber}` : ""}`}
                className="h-full w-full border-0 bg-white"
                loading="lazy"
                referrerPolicy="no-referrer"
                allow="geolocation"
                onLoad={() => setIsLoading(false)}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-black bg-[#f7fbf8] px-4 py-2 text-[11px] font-semibold text-text-muted">
              <span>
                Bản đồ hành trình trực tiếp từ AhaMove. Nếu không hiển thị, vui lòng bấm &ldquo;Mở trên AhaMove&rdquo;.
              </span>
              <span className="truncate font-mono text-[10px] opacity-80">{resolved.url}</span>
            </div>
          </div>
        )}
      </section>

      {/* Fullscreen Modal for Comfortable Map Inspection */}
      {modalOpen && resolved.canEmbed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Bản đồ theo dõi hành trình AhaMove"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden border-2 border-black bg-white shadow-[6px_6px_0_0_#000]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b-2 border-black bg-[#f7fbf8] px-4 py-3">
              <div className="flex items-center gap-2">
                <MapPin size={17} className="text-primary-ink" />
                <span className="text-sm font-black uppercase text-black">
                  Theo dõi hành trình AhaMove
                </span>
                {trackingNumber && (
                  <span className="border border-black bg-white px-2 py-0.5 font-mono text-xs font-black text-primary-ink">
                    {trackingNumber}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={resolved.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-black uppercase"
                >
                  <ExternalLink size={13} /> Mở tab mới
                </a>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary cursor-pointer p-1.5!"
                  aria-label="Đóng bản đồ"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="relative flex-1 bg-gray-50">
              <iframe
                key={`modal-${reloadKey}-${resolved.url}`}
                src={resolved.url}
                title={`Bản đồ theo dõi toàn màn hình AhaMove${trackingNumber ? ` ${trackingNumber}` : ""}`}
                className="h-full w-full border-0 bg-white"
                referrerPolicy="no-referrer"
                allow="geolocation"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
