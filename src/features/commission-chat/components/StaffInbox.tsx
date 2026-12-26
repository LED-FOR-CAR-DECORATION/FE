"use client";

import { getCommissionQueue, type CommissionQueueItem } from "@/features/commission/services/management-commission.api";
import { listConversations } from "../services/commission-messages.api";
import CommissionInbox, { STAFF_FILTERS, type InboxItem } from "./CommissionInbox";

const MAX_PAGES = 5;

function toInboxItem(item: CommissionQueueItem): InboxItem {
  return {
    commissionId: item.commissionId,
    title: item.title,
    status: item.status,
    subtitle: `Khách: ${item.customerName || "Khách hàng"}${item.targetMatrixDimensions ? ` · ${item.targetMatrixDimensions}` : ""}`,
  };
}

/** Hàng đợi staff → hội thoại; mỗi commission một dòng, tên khách ở dòng phụ. */
async function loadStaffItems(): Promise<InboxItem[]> {
  // BE PERF-03: 1 request trả cả tin cuối của mỗi hội thoại.
  const conversations = await listConversations<CommissionQueueItem>("STAFF", { maxPages: MAX_PAGES });
  if (conversations) {
    return conversations.map(({ commission, lastMessage }) => ({ ...toInboxItem(commission), last: lastMessage }));
  }
  const items: CommissionQueueItem[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { data, meta } = await getCommissionQueue(page, false);
    items.push(...data);
    if (!meta?.hasNext) break;
  }
  return items.map(toInboxItem);
}

export default function StaffInbox() {
  return (
    <CommissionInbox viewer="STAFF" loadItems={loadStaffItems} filters={STAFF_FILTERS}
      className="h-[calc(100dvh-81px)]"
      emptyText="Chưa có hội thoại nào. Phòng trò chuyện mở khi khách thanh toán yêu cầu thiết kế." />
  );
}
