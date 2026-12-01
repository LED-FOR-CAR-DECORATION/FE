import { parseMetadata, type CommissionMessage } from "./services/commission-messages.api";

/**
 * Quy tắc trạng thái của hai loại thẻ trong phòng chat. Thẻ trong chat, mục "Cần xử lý" và dòng tiến độ
 * cùng dùng các hàm này để không bao giờ lệch nhau.
 */
export interface CardStateContext {
  /** Trạng thái hiện tại của commission. */
  status: string;
  latestDeliverableId?: number;
  latestRevisionId?: number;
}

export function deliverableCardState(message: CommissionMessage, ctx: CardStateContext) {
  const isLatest = message.messageId === ctx.latestDeliverableId;
  const awaitingCustomer = isLatest && ctx.status === "PREVIEW_DELIVERED";
  const accepted = isLatest && ctx.status === "COMPLETED";
  const label = accepted ? "Đã chấp nhận" : awaitingCustomer ? "Chờ khách duyệt" : isLatest ? "Đã gửi khách" : "Bản cũ";
  return { isLatest, awaitingCustomer, accepted, label };
}

export function revisionCardState(message: CommissionMessage, ctx: CardStateContext) {
  const meta = parseMetadata(message.metadataJson);
  const cardStatus = typeof meta?.status === "string" ? meta.status : "PENDING";
  const usesFreeQuota = meta?.usesFreeQuota === true;

  // Chỉ thẻ mới nhất, đăng sau bản xem trước mới nhất, mới còn xác nhận/từ chối được (giống kiểm tra ở backend).
  const isCurrent = message.messageId === ctx.latestRevisionId && (ctx.latestDeliverableId ?? 0) < message.messageId;
  const terminalCommission = ctx.status === "COMPLETED" || ctx.status === "CANCELLED" || ctx.status === "EXPIRED";
  const canConfirm = isCurrent && cardStatus === "PENDING" && ctx.status === "PREVIEW_DELIVERED";
  const syncingCardStatus = isCurrent && cardStatus === "PENDING" && !terminalCommission && ctx.status !== "PREVIEW_DELIVERED";
  const awaitingPayment = isCurrent && cardStatus === "CONFIRMED" && !usesFreeQuota && ctx.status === "AWAITING_EXTRA_PAYMENT";

  const label = cardStatus === "PAID" ? "Đã thanh toán"
    : cardStatus === "CONFIRMED" ? (usesFreeQuota ? "Đã xác nhận" : awaitingPayment ? "Chờ thanh toán" : "Đã xác nhận")
      : cardStatus === "REJECTED" ? "Đã từ chối"
        : canConfirm ? "Chờ khách xác nhận"
          : syncingCardStatus ? "Đang đồng bộ"
            : "Hết hiệu lực";

  return { meta, cardStatus, usesFreeQuota, isCurrent, canConfirm, awaitingPayment, label };
}

const isHttpUrl = (value: unknown): value is string => typeof value === "string" && /^https?:\/\//i.test(value);

export type ProgressEntry = {
  messageId: number;
  kind: "preview" | "revision";
  title: string;
  statusLabel: string;
  /** Thẻ đang chờ khách bấm (duyệt bản xem trước, xác nhận hoặc thanh toán phiếu sửa). */
  needsCustomer: boolean;
  createdAt: string;
  imageUrl?: string;
  detail?: string;
};

/** Các mốc chính của đơn, mới nhất ở trên: bản xem trước đã giao và phiếu chỉnh sửa. */
export function buildProgress(messages: CommissionMessage[], ctx: CardStateContext): ProgressEntry[] {
  const entries: ProgressEntry[] = [];
  let revisionCount = 0;
  for (const message of [...messages].sort((a, b) => a.messageId - b.messageId)) {
    if (message.messageType === "DELIVERABLE_CARD") {
      const meta = parseMetadata(message.metadataJson);
      const state = deliverableCardState(message, ctx);
      const version = typeof meta?.versionNumber === "number" ? meta.versionNumber : undefined;
      entries.push({
        messageId: message.messageId,
        kind: "preview",
        title: version !== undefined ? `Bản xem trước v${version}` : "Bản xem trước",
        statusLabel: state.label,
        needsCustomer: state.awaitingCustomer,
        createdAt: message.createdAt,
        imageUrl: [message.mediaUrl, meta?.imageUrl].find(isHttpUrl),
      });
    } else if (message.messageType === "EXTRA_FEE_CARD") {
      const state = revisionCardState(message, ctx);
      const brief = typeof state.meta?.brief === "string" && state.meta.brief ? state.meta.brief : message.content;
      revisionCount += 1;
      entries.push({
        messageId: message.messageId,
        kind: "revision",
        title: `Phiếu sửa #${revisionCount}`,
        statusLabel: state.label,
        needsCustomer: state.canConfirm || state.awaitingPayment,
        createdAt: message.createdAt,
        detail: brief ?? undefined,
      });
    }
  }
  return entries.reverse();
}
