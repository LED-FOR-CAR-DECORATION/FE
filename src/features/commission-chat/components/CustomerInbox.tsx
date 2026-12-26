"use client";

import "@/lib/api/client";
import { CustomerCommissionsService } from "@/api_client/services/CustomerCommissionsService";
import { formatPrice } from "@/lib/currency";
import type { CustomerCommissionSummaryItem } from "@/api_client";
import { listConversations } from "../services/commission-messages.api";
import CommissionInbox, { type InboxFilter, type InboxItem } from "./CommissionInbox";

const MAX_PAGES = 5;
const PAGE_SIZE = 50;

/** Bộ lọc mặc định của khách: đồng bộ với staff, giữ Tất cả và Chưa đọc (bỏ lọc theo status). */
const CUSTOMER_FILTERS: InboxFilter[] = [
  { key: "all", label: "Tất cả" },
  { key: "unread", label: "Chưa đọc" },
];

function toInboxItem(item: CustomerCommissionSummaryItem): InboxItem | null {
  if (item.commissionId === undefined || !item.status) return null;
  return {
    commissionId: item.commissionId,
    title: item.title || `Yêu cầu thiết kế #${item.commissionId}`,
    status: item.status,
    subtitle: [item.targetMatrixDimensions, typeof item.totalPrice === "number" ? formatPrice(item.totalPrice) : null].filter(Boolean).join(" · "),
  };
}

async function loadCustomerItems(): Promise<InboxItem[]> {
  // BE PERF-03: 1 request trả cả tin cuối của mỗi hội thoại.
  const conversations = await listConversations<CustomerCommissionSummaryItem>("CUSTOMER", { maxPages: MAX_PAGES, size: PAGE_SIZE });
  if (conversations) {
    return conversations.flatMap(({ commission, lastMessage }) => {
      const item = toInboxItem(commission);
      return item ? [{ ...item, last: lastMessage }] : [];
    });
  }
  const items: InboxItem[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { data, meta } = await CustomerCommissionsService.listMyCommissions({ page, size: PAGE_SIZE });
    for (const item of data ?? []) {
      const inboxItem = toInboxItem(item);
      if (inboxItem) items.push(inboxItem);
    }
    if (!meta?.hasNext) break;
  }
  return items;
}

export default function CustomerInbox() {
  return (
    <CommissionInbox viewer="CUSTOMER" loadItems={loadCustomerItems} filters={CUSTOMER_FILTERS}
      className="h-full"
      emptyText="Chưa có cuộc trò chuyện nào. Phòng trò chuyện mở sau khi bạn thanh toán yêu cầu thiết kế." />
  );
}
