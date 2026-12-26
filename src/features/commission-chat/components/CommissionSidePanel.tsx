"use client";

import { revisionQuotaLabel } from "@/features/commission/designerFacts";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { CircleDollarSign, FileText, Images, MessageSquare } from "lucide-react";
import { galleryArtworkPath } from "@/config/routes";
import { ENTITLEMENTS_CHANGED_EVENT } from "@/features/character/services/entitlement.service";
import StoreModal from "@/features/store-listing/components/StoreModal";
import { formatPrice } from "@/lib/currency";
import { buildProgress, type ProgressEntry } from "../card-state";
import { commissionStatusLabel } from "../commission-status";
import type { ChatViewer, CommissionRoomInfo } from "../hooks/useCommissionRoom";
import type { CommissionMessage } from "../services/commission-messages.api";
import { DeliverableCard, RevisionCard, type CardContext } from "./CommissionCards";

/** Bản designer nộp nhưng chưa giao cho khách (chỉ staff thấy). */
const UNRELEASED_LABELS: Record<string, string> = {
  PENDING_STAFF_REVIEW: "Chờ nhân viên duyệt",
  STAFF_REJECTED: "Nhân viên từ chối",
};

const TERMINAL_STATUSES = new Set(["COMPLETED", "CANCELLED", "EXPIRED"]);

type Sheet = "request" | "price" | "references";

const isHttpUrl = (value: unknown): value is string => typeof value === "string" && /^https?:\/\//i.test(value);

function formatDateTime(iso?: string | null) {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
}

/**
 * Thanh bên phải của phòng chat: việc đang chờ xử lý và các mốc phiên bản. Thông số của phiếu nằm sau các nút bấm.
 * Các thẻ vẫn nằm trong dòng chat như cũ; ở đây chỉ thêm lối thao tác không bị trôi theo tin nhắn.
 */
export default function CommissionSidePanel({ info, viewer, messages, historyLoaded, readable, cardCtx, staffActions, onShowInChat }: {
  info: CommissionRoomInfo;
  viewer: ChatViewer;
  messages: CommissionMessage[];
  historyLoaded: boolean;
  readable: boolean;
  cardCtx: CardContext;
  /** Khối thao tác của staff (phân công họa sĩ, duyệt bản nháp, tạo phiếu sửa). */
  staffActions?: ReactNode;
  onShowInChat: (messageId: number) => void;
}) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const progress = useMemo(
    () => buildProgress(messages, {
      status: info.status,
      latestDeliverableId: cardCtx.latestDeliverableId,
      latestRevisionId: cardCtx.latestRevisionId,
    }),
    [messages, info.status, cardCtx.latestDeliverableId, cardCtx.latestRevisionId],
  );
  // Phiếu sửa mới hơn bản xem trước nên đứng trên; khách vẫn có thể chấp nhận bản xem trước thay vì sửa.
  const waiting = progress.filter((entry) => entry.needsCustomer);
  const unreleased = viewer === "STAFF" ? info.deliveredPreviews.filter((item) => item.status in UNRELEASED_LABELS) : [];
  const references = info.attachments.filter((item) => isHttpUrl(item.imageUrl));
  // Hạn bàn giao chỉ còn ý nghĩa khi commission đang chạy; đã xong/hủy/hết hạn thì ẩn để không gây hiểu nhầm.
  const deadline = TERMINAL_STATUSES.has(info.status) ? null : formatDateTime(info.slaDueAt);
  const staffHasWork = info.status === "PAID" || info.status === "INTERNAL_REVIEW" || info.status === "PREVIEW_DELIVERED";
  const completedForCustomer = viewer === "CUSTOMER" && info.status === "COMPLETED";

  return (
    <div className="space-y-4 text-xs">
      <header className="space-y-3 border-2 border-black bg-white p-3 shadow-[3px_3px_0_0_#000]">
        <div>
          <h2 className="break-words text-base font-black uppercase text-black">{info.title}</h2>
          <span className="mt-1.5 inline-block max-w-full break-words border border-black bg-primary/15 px-2 py-0.5 text-[11px] font-black uppercase leading-snug text-primary-ink">
            {commissionStatusLabel(info.status)}
          </span>
        </div>
        {(deadline || typeof info.maxRevisions === "number") && (
          <dl className="space-y-1">
            {deadline && <Row label="Hạn bàn giao" value={deadline} />}
            {typeof info.maxRevisions === "number" && <Row label="Lượt chỉnh sửa" value={revisionQuotaLabel(info.revisionsUsed, info.maxRevisions, info.lateBonusRevisions)} />}
          </dl>
        )}
        <div className="grid grid-cols-3 gap-2">
          <SheetButton icon={<FileText size={16} aria-hidden="true" />} label="Phiếu yêu cầu" onClick={() => setSheet("request")} />
          <SheetButton icon={<CircleDollarSign size={16} aria-hidden="true" />} label="Giá & gói" onClick={() => setSheet("price")} />
          <SheetButton icon={<Images size={16} aria-hidden="true" />} label={`Ảnh mẫu (${references.length})`}
            disabled={references.length === 0} onClick={() => setSheet("references")} />
        </div>
      </header>

      <section aria-label={completedForCustomer ? "Đã hoàn thành" : "Việc cần xử lý"} className="space-y-3">
        <h3 className="font-black uppercase text-black">{completedForCustomer ? "Đã hoàn thành" : "Cần xử lý"}</h3>
        {completedForCustomer ? (
          <div className="space-y-2.5 border-2 border-black bg-primary/10 p-3 shadow-[2px_2px_0_0_#000]">
            <p className="font-semibold text-black">Tác phẩm đã được thêm vào thư viện nhân vật của bạn.</p>
            <CompletedGalleryLink commissionId={info.commissionId}
              className="btn-primary flex min-h-11 w-full items-center justify-center gap-2 text-xs font-black uppercase" />
          </div>
        ) : viewer === "STAFF" ? (
          <>
            {staffActions}
            {!staffHasWork && <Empty>Chưa có việc cần bạn xử lý ở bước này.</Empty>}
          </>
        ) : waiting.length === 0 ? (
          <Empty>Chưa có gì cần bạn duyệt.</Empty>
        ) : (
          waiting.map((entry) => {
            const message = messages.find((item) => item.messageId === entry.messageId);
            if (!message) return null;
            return (
              <div key={entry.messageId} className="space-y-1.5">
                {/* Cùng thẻ trong chat, chỉ giãn đầy thanh và thu thấp ảnh để phần tiến độ không bị đẩy khuất. */}
                <div className="[&>div]:w-full [&_img]:h-32">
                  {entry.kind === "preview"
                    ? <DeliverableCard message={message} ctx={cardCtx} />
                    : <RevisionCard message={message} ctx={cardCtx} />}
                </div>
                <ShowInChat onClick={() => onShowInChat(entry.messageId)} />
              </div>
            );
          })
        )}
      </section>

      <section aria-label="Tiến độ và phiên bản" className="space-y-2 border-t-2 border-black pt-3">
        <h3 className="font-black uppercase text-black">Tiến độ & phiên bản</h3>
        {unreleased.length > 0 && (
          <ul className="space-y-2">
            {[...unreleased].sort((a, b) => b.versionNumber - a.versionNumber).map((item) => (
              <li key={item.id} className="flex gap-2.5 border-2 border-dashed border-black/40 bg-white p-2">
                <Thumb url={item.imageUrl} label={`Bản nháp v${item.versionNumber}`} />
                <div className="min-w-0">
                  <p className="font-black text-black">Bản nháp v{item.versionNumber}</p>
                  <p className="font-semibold text-text-muted">{UNRELEASED_LABELS[item.status]} · khách chưa thấy</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        {readable && !historyLoaded ? (
          <p role="status" className="font-semibold text-text-muted">Đang tải các mốc…</p>
        ) : progress.length === 0 ? (
          <Empty>Chưa có phiên bản nào được gửi cho khách.</Empty>
        ) : (
          <ol className="space-y-2">
            {progress.map((entry) => <ProgressItem key={entry.messageId} entry={entry} onShowInChat={onShowInChat} />)}
          </ol>
        )}
      </section>

      {sheet === "request" && (
        <StoreModal title="Phiếu yêu cầu" description={info.title} badge={`#${info.commissionId}`} onClose={() => setSheet(null)}>
          <div className="space-y-4 text-sm">
            <DetailList rows={[
              ["Trạng thái", commissionStatusLabel(info.status)],
              ["Khách hàng", viewer === "STAFF" ? info.customerName : undefined],
              ["Điện thoại", viewer === "STAFF" ? info.customerPhone : undefined],
              ["Kích thước LED", info.targetMatrixDimensions],
              ["Nhân viên phụ trách", info.assignedStaffName],
              ["Họa sĩ", viewer === "STAFF" ? info.assignedDesignerName : undefined],
              ["Tiêu chí phân công", viewer === "STAFF" ? info.criteria?.map((item) => item.name).join(", ") : undefined],
              ["Ngày tạo", formatDateTime(info.createdAt)],
            ]} />
            <div>
              <h3 className="mb-1.5 text-xs font-black uppercase text-black">Mô tả yêu cầu</h3>
              <p className="whitespace-pre-wrap break-words border-2 border-black bg-background p-3 leading-relaxed text-text-main">
                {info.description || "Không có mô tả."}
              </p>
            </div>
          </div>
        </StoreModal>
      )}
      {sheet === "price" && (
        <StoreModal title="Giá & gói" description={info.title} badge={`#${info.commissionId}`} onClose={() => setSheet(null)}>
          <div className="text-sm">
            <DetailList rows={[
              ["Gói", info.tierCode],
              ["Giá ban đầu", typeof info.initialPrice === "number" ? formatPrice(info.initialPrice) : undefined],
              ["Phí bổ sung", info.extraRevisionFee ? formatPrice(info.extraRevisionFee) : undefined],
              ["Tổng", typeof info.totalPrice === "number" ? formatPrice(info.totalPrice) : undefined],
              ["Lượt chỉnh sửa", typeof info.maxRevisions === "number" ? revisionQuotaLabel(info.revisionsUsed, info.maxRevisions, info.lateBonusRevisions) : undefined],
            ]} />
          </div>
        </StoreModal>
      )}
      {sheet === "references" && (
        <StoreModal title="Ảnh tham khảo" description={info.title} badge={`#${info.commissionId}`} size="lg" onClose={() => setSheet(null)}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {references.map((item) => (
              <li key={item.id} className="space-y-1">
                <Thumb url={item.imageUrl} label={item.caption || "Ảnh tham khảo"} large />
                {item.caption && <p className="break-words text-xs font-semibold text-text-muted">{item.caption}</p>}
              </li>
            ))}
          </ul>
        </StoreModal>
      )}
    </div>
  );
}

/** Đi thẳng tới tác phẩm đã chấp nhận: thư viện đọc `?commissionId=` để mở đúng trang và khung xem ảnh. */
export function CompletedGalleryLink({ commissionId, className }: { commissionId: number; className: string }) {
  return (
    <Link href={galleryArtworkPath(commissionId)} className={className}
      // Đơn có thể tự hoàn thành phía server, nên buộc thư viện tải lại thay vì dùng dữ liệu còn trong cache.
      onClick={() => window.dispatchEvent(new CustomEvent(ENTITLEMENTS_CHANGED_EVENT))}>
      <Images size={16} aria-hidden="true" /> Xem trong thư viện
    </Link>
  );
}

function ProgressItem({ entry, onShowInChat }: { entry: ProgressEntry; onShowInChat: (messageId: number) => void }) {
  return (
    <li className={`flex gap-2.5 border-2 border-black p-2 ${entry.needsCustomer ? "bg-amber-50 shadow-[2px_2px_0_0_#000]" : "bg-white"}`}>
      {entry.imageUrl && <Thumb url={entry.imageUrl} label={entry.title} />}
      <div className="min-w-0 flex-1">
        <p className="font-black text-black">{entry.title}</p>
        <p className="font-bold text-primary-ink">{entry.statusLabel}</p>
        {entry.detail && <p className="line-clamp-2 break-words text-text-main">{entry.detail}</p>}
        <p className="text-text-muted">{formatDateTime(entry.createdAt)}</p>
        <ShowInChat onClick={() => onShowInChat(entry.messageId)} />
      </div>
    </li>
  );
}

function ShowInChat({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="inline-flex min-h-8 cursor-pointer items-center gap-1 text-xs font-black text-primary-ink underline hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black">
      <MessageSquare size={13} aria-hidden="true" /> Xem trong chat
    </button>
  );
}

function Thumb({ url, label, large = false }: { url: string; label: string; large?: boolean }) {
  if (!isHttpUrl(url)) return null;
  return (
    <a href={url} target="_blank" rel="noreferrer" title={label}
      className={`block shrink-0 overflow-hidden border-2 border-black bg-black ${large ? "w-full" : "h-14 w-14"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={label} loading="lazy" decoding="async"
        className={`w-full bg-black object-contain [image-rendering:pixelated] ${large ? "aspect-square" : "h-full"}`} />
    </a>
  );
}

function SheetButton({ icon, label, onClick, disabled = false }: { icon: ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-haspopup="dialog"
      className="btn-secondary flex min-h-14 flex-col items-center justify-center gap-1 px-1! py-1.5! text-center text-[11px] font-black leading-tight">
      {icon}
      {label}
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="shrink-0 font-semibold text-text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-right font-black text-black">{value}</dd>
    </div>
  );
}

function DetailList({ rows }: { rows: [string, string | null | undefined][] }) {
  return (
    <dl className="space-y-2">
      {rows.filter((row): row is [string, string] => Boolean(row[1])).map(([label, value]) => <Row key={label} label={label} value={value} />)}
    </dl>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="border-2 border-dashed border-black/30 bg-white p-3 text-center font-semibold text-text-muted">{children}</p>;
}
