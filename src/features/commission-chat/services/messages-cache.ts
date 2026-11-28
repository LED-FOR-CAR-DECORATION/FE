/**
 * Lịch sử tin nhắn của mỗi commission nằm trong cache TanStack (một key cho cả hộp thư lẫn phòng chat).
 *
 * Hộp thư lấy tin cuối từ API hội thoại (BE PERF-03); khi BE chưa có API đó thì tải lịch sử từng hội thoại.
 * Làm mới lịch sử của phòng đang mở chỉ tải tin mới (`after`, BE PERF-04). Dùng chung cache giúp: mở hội thoại vừa
 * thấy trong hộp thư không tải lại, quay lại hộp thư trong vòng MESSAGES_STALE_MS không tải lại, tin realtime ghi
 * thẳng vào cache.
 */
import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { createLimiter } from "@/lib/query/limit";
import { listCommissionMessages, listCommissionMessagesAfter, mergeMessages, type CommissionMessage } from "./commission-messages.api";

export const MESSAGES_STALE_MS = 60_000;
const runHistory = createLimiter(6);

/** Lịch sử đầy đủ; `force` bỏ qua cache (kết nối lại, poll dự phòng, kiểm tra kết nối). */
export function fetchMessagesCached(
  queryClient: QueryClient,
  commissionId: number,
  { force = false }: { force?: boolean } = {},
): Promise<CommissionMessage[]> {
  return queryClient.fetchQuery({
    queryKey: queryKeys.commissions.messages(commissionId),
    queryFn: () => runHistory(async () => (await listCommissionMessages(commissionId)).data ?? []),
    staleTime: force ? 0 : MESSAGES_STALE_MS,
    retry: false,
  });
}

/**
 * Chỉ tin mới hơn `afterMessageId` (BE PERF-04) và gộp vào cache. Dùng khi kết nối lại / poll / đối chiếu thay cho
 * tải lại cả lịch sử. BE cũ trả cả lịch sử — vẫn đúng vì gộp theo messageId.
 */
export async function fetchNewMessages(
  queryClient: QueryClient,
  commissionId: number,
  afterMessageId: number,
): Promise<CommissionMessage[]> {
  const delta = (await runHistory(() => listCommissionMessagesAfter(commissionId, afterMessageId))).data ?? [];
  appendMessagesToCache(queryClient, commissionId, delta);
  return delta;
}

/** Tin cuối của hội thoại (undefined nếu chưa có tin hoặc lỗi). */
export async function fetchLastMessageCached(
  queryClient: QueryClient,
  commissionId: number,
  options?: { force?: boolean },
): Promise<CommissionMessage | undefined> {
  try {
    const list = await fetchMessagesCached(queryClient, commissionId, options);
    return list.length ? list[list.length - 1] : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Gộp tin mới (realtime, tin vừa gửi, thẻ trả về từ thao tác) vào cache nếu hội thoại đã có trong cache.
 * Không tạo mục mới: cache chỉ giữ lịch sử đầy đủ, một tin lẻ không phải là lịch sử.
 */
export function appendMessagesToCache(queryClient: QueryClient, commissionId: number, incoming: CommissionMessage[]): void {
  if (incoming.length === 0) return;
  queryClient.setQueryData<CommissionMessage[]>(queryKeys.commissions.messages(commissionId), (current) =>
    current ? mergeMessages(current, incoming) : current,
  );
}
