import { request } from "@/api_client/core/request";
import { OpenAPI } from "@/lib/api/client";
import { uploadMediaFile } from "@/lib/api/media";

/** CMS-11 / CMS-12 — lịch sử và gửi tin nhắn trong phòng chat Commission. */

export type CommissionMessageType = "TEXT" | "IMAGE" | "DELIVERABLE_CARD" | "EXTRA_FEE_CARD" | "SYSTEM";
export type CommissionSenderRole = "CUSTOMER" | "STAFF" | "MANAGER" | "ADMIN" | "SYSTEM";

export interface CommissionMessage {
  messageId: number;
  commissionId: number;
  senderId: number | null;
  senderRole: CommissionSenderRole | string;
  messageType: CommissionMessageType | string;
  content: string | null;
  mediaUrl: string | null;
  metadataJson: string | null;
  createdAt: string;
}

export interface SendCommissionMessageBody {
  messageType: "TEXT" | "IMAGE";
  content?: string;
  mediaUrl?: string | null;
}

export const MAX_MESSAGE_LENGTH = 2000;

/** Trạng thái cho phép GỬI tin (status.isChatActive() ở BE). */
export const CHAT_ACTIVE_STATUSES = new Set([
  "PAID",
  "IN_PROGRESS",
  "INTERNAL_REVIEW",
  "INTERNAL_REVISION_REQUIRED",
  "PREVIEW_DELIVERED",
  "AWAITING_EXTRA_PAYMENT",
  "AWAITING_ESTIMATE",
]);

/** Trạng thái cho phép XEM lịch sử (chat active hoặc COMPLETED). */
export function canReadHistory(status?: string | null) {
  return Boolean(status && (CHAT_ACTIVE_STATUSES.has(status) || status === "COMPLETED"));
}

export function listCommissionMessages(commissionId: number) {
  return request<{ data: CommissionMessage[] }>(OpenAPI, {
    method: "GET",
    url: "/api/commissions/{id}/messages",
    path: { id: commissionId },
  });
}

/**
 * Tin mới hơn `afterMessageId` (BE PERF-04). BE cũ bỏ qua tham số lạ và trả cả lịch sử — `mergeMessages` vẫn khử
 * trùng lặp, nên không cần nhánh dự phòng riêng.
 */
export function listCommissionMessagesAfter(commissionId: number, afterMessageId: number, limit = 200) {
  return request<{ data: CommissionMessage[] }>(OpenAPI, {
    method: "GET",
    url: "/api/commissions/{id}/messages",
    path: { id: commissionId },
    query: { after: afterMessageId, limit },
  });
}

/** Hội thoại trong hộp thư kèm tin cuối (BE PERF-03). `commission` giữ nguyên dạng của danh sách commission tương ứng. */
export interface CommissionConversation<TCommission> {
  commission: TCommission;
  lastMessage: CommissionMessage | null;
}

interface ConversationPage<TCommission> {
  data: CommissionConversation<TCommission>[];
  meta?: { hasNext?: boolean };
}

/** BE chưa có endpoint hội thoại (bản cũ): 404/405, hoặc 400 khi "conversations" bị hiểu là `{id}`. */
function isMissingEndpoint(failure: unknown) {
  const status = (failure as { status?: number } | null)?.status;
  return status === 404 || status === 405 || status === 400;
}

let conversationsUnsupported = false;

/**
 * Tải mọi trang hội thoại (tối đa `maxPages`). Trả `null` nếu BE chưa hỗ trợ — nơi gọi dùng cách cũ
 * (danh sách commission + tải lịch sử từng hội thoại). Kết quả "chưa hỗ trợ" được nhớ trong phiên để không gọi thử lại.
 */
export async function listConversations<TCommission>(
  scope: "CUSTOMER" | "STAFF",
  { maxPages = 5, size = 50 }: { maxPages?: number; size?: number } = {},
): Promise<CommissionConversation<TCommission>[] | null> {
  if (conversationsUnsupported) return null;
  const url = scope === "CUSTOMER" ? "/api/commissions/conversations" : "/api/management/commissions/conversations";
  const all: CommissionConversation<TCommission>[] = [];
  try {
    for (let page = 0; page < maxPages; page += 1) {
      const res = await request<ConversationPage<TCommission>>(OpenAPI, { method: "GET", url, query: { page, size } });
      all.push(...(res.data ?? []));
      if (!res.meta?.hasNext) break;
    }
    return all;
  } catch (failure) {
    if (isMissingEndpoint(failure)) {
      conversationsUnsupported = true;
      return null;
    }
    throw failure;
  }
}

export function sendCommissionMessage(commissionId: number, body: SendCommissionMessageBody) {
  return request<{ data: CommissionMessage }>(OpenAPI, {
    method: "POST",
    url: "/api/commissions/{id}/messages",
    path: { id: commissionId },
    mediaType: "application/json",
    body,
  });
}

/** Upload ảnh chat qua MED-01 (purpose = COMMISSION_CHAT), trả về publicUrl để gửi kèm messageType IMAGE. */
export async function uploadCommissionChatImage(commissionId: number, file: File) {
  const uploaded = await uploadMediaFile(file, "COMMISSION_CHAT", commissionId);
  if (uploaded.localPreviewUrl) URL.revokeObjectURL(uploaded.localPreviewUrl);
  if (!uploaded.objectKey) throw new Error("Không nhận được mã ảnh trò chuyện.");
  return uploaded.objectKey;
}

/** Gộp + khử trùng lặp theo messageId, sắp xếp createdAt ASC (REST và STOMP có thể trả cùng một tin). */
export function mergeMessages(current: CommissionMessage[], incoming: CommissionMessage[]) {
  const byId = new Map<number, CommissionMessage>();
  for (const message of current) byId.set(message.messageId, message);
  for (const message of incoming) byId.set(message.messageId, message);
  return [...byId.values()].sort((a, b) => {
    const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    return diff !== 0 ? diff : a.messageId - b.messageId;
  });
}

export function parseMetadata(metadataJson: string | null): Record<string, unknown> | null {
  if (!metadataJson) return null;
  try {
    const parsed = JSON.parse(metadataJson);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
}
