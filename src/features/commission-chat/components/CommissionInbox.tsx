"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Loader2, MessageCircle, RefreshCw, Search } from "lucide-react";
import "@/styles/transitions.css";
import { getApiErrorMessage } from "@/lib/api/auth";
import { commissionStatusLabel, formatCommissionSystemMessage } from "../commission-status";
import { canReadHistory, type CommissionMessage } from "../services/commission-messages.api";
import { appendMessagesToCache, fetchLastMessageCached, MESSAGES_STALE_MS } from "../services/messages-cache";
import { useQueryClient } from "@tanstack/react-query";
import CommissionAvatar from "./CommissionAvatar";
import CommissionChatRoom from "./CommissionChatRoom";
import { subscribeHubStatus, subscribeTopic, type StompStatus } from "../services/stomp-hub";
import type { ChatViewer } from "../hooks/useCommissionRoom";

/**
 * Hộp thư bố cục kiểu Messenger, dùng chung cho staff và khách: mỗi commission đã mở chat là một hội thoại.
 * Danh sách bên trái, phòng chat ở giữa (realtime qua STOMP), thông tin commission bên phải.
 * Đoạn tin cuối của các hội thoại khác được làm mới định kỳ.
 */

export interface InboxItem {
  commissionId: number;
  title: string;
  status: string;
  /** Dòng phụ dưới tên commission, ví dụ "Khách: An · 32x64". */
  subtitle?: string;
  /**
   * Tin cuối do BE trả kèm (API hội thoại, PERF-03): `null` = chưa có tin. `undefined` = BE chưa hỗ trợ →
   * hộp thư tự tải lịch sử của hội thoại để lấy tin cuối (cách cũ).
   */
  last?: CommissionMessage | null;
}

interface Conversation {
  item: InboxItem;
  last?: CommissionMessage;
}

export interface InboxFilter { key: string; label: string; statuses?: string[] }

const PREVIEW_CONCURRENCY = 6;
const PREVIEW_REFRESH_MS = 60_000;
/**
 * Số hội thoại (mới nhất) nhận tin realtime qua kết nối dùng chung; phần còn lại vẫn làm mới định kỳ.
 * Giữ nhỏ: mỗi SUBSCRIBE là một lần BE kiểm quyền bằng DB, và một topic bị từ chối làm BE đóng CẢ kết nối.
 */
const MAX_LIVE_CONVERSATIONS = 20;
/** Sau khi kết nối lại, gộp nhiều topic cùng kích hoạt lại thành một lần tải bù tin cuối. */
const CATCH_UP_DELAY_MS = 500;

/** Bộ lọc mặc định của staff: giữ Tất cả và Chưa đọc (bỏ lọc theo status). */
export const STAFF_FILTERS: InboxFilter[] = [
  { key: "all", label: "Tất cả" },
  { key: "unread", label: "Chưa đọc" },
];

function readSeen(prefix: string, commissionId: number) {
  try { return Number(window.localStorage.getItem(`${prefix}${commissionId}`)) || 0; } catch { return 0; }
}
function writeSeen(prefix: string, commissionId: number, messageId: number) {
  try { window.localStorage.setItem(`${prefix}${commissionId}`, String(messageId)); } catch { /* bỏ qua */ }
}

/** Tin do chính người đang xem gửi. */
function isOwn(message: CommissionMessage, viewer: ChatViewer) {
  return viewer === "CUSTOMER" ? message.senderRole === "CUSTOMER" : message.senderRole !== "CUSTOMER" && message.senderRole !== "SYSTEM";
}

function previewText(viewer: ChatViewer, message?: CommissionMessage) {
  if (!message) return "Chưa có tin nhắn";
  if (message.messageType === "SYSTEM" || message.senderRole === "SYSTEM") {
    return formatCommissionSystemMessage(message.content);
  }
  const own = isOwn(message, viewer);
  const other = viewer === "CUSTOMER" ? "LUMINTRA: " : "Khách: ";
  const prefix = own ? "Bạn: " : other;
  switch (message.messageType) {
    case "IMAGE": return `${prefix}Đã gửi một ảnh${message.content ? ` · ${message.content}` : ""}`;
    case "DELIVERABLE_CARD": return viewer === "CUSTOMER" ? "Có bản xem trước mới cho bạn" : "Bản xem trước đã được gửi cho khách";
    case "EXTRA_FEE_CARD": return "Thẻ yêu cầu chỉnh sửa";
    default: return `${prefix}${message.content ?? ""}`;
  }
}

function shortTime(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

async function mapLimited<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
  const results: R[] = new Array(items.length);
  let index = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index++;
      results[current] = await fn(items[current]);
    }
  }));
  return results;
}


export default function CommissionInbox({ viewer, loadItems, filters, className = "", emptyText }: {
  viewer: ChatViewer;
  /** Tải danh sách commission (component tự lọc theo canReadHistory). Truyền hàm ổn định (khai báo ngoài component). */
  loadItems: () => Promise<InboxItem[]>;
  filters: InboxFilter[];
  className?: string;
  emptyText: string;
}) {
  const seenPrefix = viewer === "CUSTOMER" ? "customer_chat_seen_" : "staff_chat_seen_";
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedId = Number(searchParams.get("commissionId")) || undefined;

  const [conversations, setConversations] = useState<Conversation[]>();
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [seen, setSeen] = useState<Record<number, number>>({});
  const [revision, setRevision] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const itemsRef = useRef<InboxItem[]>([]);
  const selectedIdRef = useRef(selectedId);
  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);
  /** Hội thoại nhận tin realtime (chốt lúc tải danh sách để không đăng ký lại mỗi khi có tin mới). */
  const [liveIds, setLiveIds] = useState<number[]>([]);
  const [deniedIds, setDeniedIds] = useState<ReadonlySet<number>>(() => new Set());
  const [hubStatus, setHubStatus] = useState<StompStatus>("disconnected");
  useEffect(() => subscribeHubStatus(setHubStatus), []);
  /** Giá trị mới nhất cho vòng làm mới định kỳ (đọc qua ref để interval không phải tạo lại). */
  const pollStateRef = useRef({ liveIds, deniedIds, hubStatus });
  useEffect(() => {
    pollStateRef.current = { liveIds, deniedIds, hubStatus };
  }, [liveIds, deniedIds, hubStatus]);

  const select = useCallback((commissionId?: number) => {
    router.replace(commissionId ? `${pathname}?commissionId=${commissionId}` : pathname, { scroll: false });
  }, [pathname, router]);

  // Danh sách commission đã mở chat (từ hàng đợi staff) + tin cuối của từng hội thoại.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // Bấm "Làm mới" (revision > 0) thì bỏ qua cache; mở lại hộp thư trong MESSAGES_STALE_MS dùng cache.
        const force = revision > 0;
        const allItems = await queryClient.fetchQuery({
          queryKey: ["commissions", "inbox", viewer],
          queryFn: loadItems,
          staleTime: force ? 0 : MESSAGES_STALE_MS,
        });
        const chatItems = allItems.filter((item) => canReadHistory(item.status));
        itemsRef.current = chatItems;
        const lasts = await mapLimited(chatItems, PREVIEW_CONCURRENCY, async (item) =>
          item.last !== undefined ? item.last ?? undefined : fetchLastMessageCached(queryClient, item.commissionId, { force }));
        if (!active) return;
        const loaded = chatItems.map((item, index) => ({ item, last: lasts[index] }));
        setConversations(loaded);
        setLiveIds(
          [...loaded]
            .sort((a, b) => new Date(b.last?.createdAt ?? 0).getTime() - new Date(a.last?.createdAt ?? 0).getTime())
            .slice(0, MAX_LIVE_CONVERSATIONS)
            .map((entry) => entry.item.commissionId),
        );
        setDeniedIds(new Set());
        setSeen(Object.fromEntries(chatItems.map((item) => [item.commissionId, readSeen(seenPrefix, item.commissionId)])));
        setError("");
      } catch (failure) {
        if (active) setError(getApiErrorMessage(failure, "Không tải được danh sách hội thoại."));
      } finally {
        if (active) setRefreshing(false);
      }
    })();
    return () => { active = false; };
  }, [loadItems, revision, seenPrefix, queryClient, viewer]);

  /** Tải lại tin cuối cho các hội thoại chỉ định (bỏ qua hội thoại đang mở — phòng chat đã báo qua onLastMessage). */
  const refreshPreviews = useCallback(async (ids: ReadonlySet<number> | "all") => {
    const items = itemsRef.current.filter((item) =>
      item.commissionId !== selectedIdRef.current && (ids === "all" || ids.has(item.commissionId)));
    if (items.length === 0) return;
    // BE có API hội thoại: một request cho cả danh sách thay vì tải lịch sử từng hội thoại.
    if (items.every((item) => item.last !== undefined)) {
      const fresh = await queryClient.fetchQuery({ queryKey: ["commissions", "inbox", viewer], queryFn: loadItems, staleTime: 0 });
      const lastById = new Map(fresh.map((item) => [item.commissionId, item.last ?? undefined]));
      setConversations((current) => current?.map((conversation) => {
        const last = lastById.get(conversation.item.commissionId);
        return last && last.messageId !== conversation.last?.messageId ? { ...conversation, last } : conversation;
      }));
      return;
    }
    const lasts = await mapLimited(items, PREVIEW_CONCURRENCY, (item) =>
      fetchLastMessageCached(queryClient, item.commissionId, { force: true }));
    setConversations((current) => current?.map((conversation) => {
      const index = items.findIndex((item) => item.commissionId === conversation.item.commissionId);
      return index >= 0 && lasts[index] ? { ...conversation, last: lasts[index] } : conversation;
    }));
  }, [queryClient, loadItems, viewer]);

  // Làm mới định kỳ CHỈ cho hội thoại không có realtime: ngoài MAX_LIVE_CONVERSATIONS, bị từ chối quyền,
  // hoặc tất cả khi kết nối chung đang mất.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible" || itemsRef.current.length === 0) return;
      const { liveIds: live, deniedIds: denied, hubStatus: hub } = pollStateRef.current;
      if (hub !== "connected") {
        void refreshPreviews("all");
        return;
      }
      const liveSet = new Set(live);
      const targets = new Set(itemsRef.current
        .map((item) => item.commissionId)
        .filter((id) => !liveSet.has(id) || denied.has(id)));
      if (targets.size > 0) void refreshPreviews(targets);
    }, PREVIEW_REFRESH_MS);
    return () => clearInterval(timer);
  }, [refreshPreviews]);

  const updateLastMessage = useCallback((message: CommissionMessage) => {
    setConversations((current) => current?.map((conversation) =>
      conversation.item.commissionId === message.commissionId && conversation.last?.messageId !== message.messageId
        ? { ...conversation, last: message }
        : conversation,
    ));
  }, []);

  // Tin realtime của các hội thoại trong hộp thư, dùng chung socket với phòng chat đang mở.
  const catchUpTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(catchUpTimer.current), []);
  useEffect(() => {
    if (liveIds.length === 0) return;
    const scheduleCatchUp = () => {
      clearTimeout(catchUpTimer.current);
      catchUpTimer.current = setTimeout(() => void refreshPreviews(new Set(liveIds)), CATCH_UP_DELAY_MS);
    };
    const unsubscribes = liveIds.map((commissionId) => subscribeTopic(`/topic/commissions/${commissionId}`, {
      onMessage: (body) => {
        try {
          const message = JSON.parse(body) as CommissionMessage;
          if (typeof message?.messageId === "number") {
            updateLastMessage(message);
            appendMessagesToCache(queryClient, commissionId, [message]);
          }
        } catch {
          // bỏ qua frame không hợp lệ
        }
      },
      // Lần đầu: tin cuối vừa tải bằng REST. Kết nối lại: tải bù một lần cho cả hộp thư.
      onActive: (isReconnect) => {
        if (isReconnect) scheduleCatchUp();
      },
      onDenied: () => setDeniedIds((current) => (current.has(commissionId) ? current : new Set(current).add(commissionId))),
    }));
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }, [liveIds, refreshPreviews, updateLastMessage, queryClient]);

  // Hội thoại đang mở coi như đã đọc tới tin cuối.
  const selectedLastId = conversations?.find((entry) => entry.item.commissionId === selectedId)?.last?.messageId;
  useEffect(() => {
    if (!selectedId || !selectedLastId) return;
    writeSeen(seenPrefix, selectedId, selectedLastId);
    setSeen((current) => (current[selectedId] === selectedLastId ? current : { ...current, [selectedId]: selectedLastId }));
  }, [seenPrefix, selectedId, selectedLastId]);

  const isUnread = useCallback((entry: Conversation) => Boolean(
    entry.last && !isOwn(entry.last, viewer) && entry.last.messageId > (seen[entry.item.commissionId] ?? 0),
  ), [seen, viewer]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (conversations ?? [])
      .filter((entry) => {
        if (filter === "all") return true;
        if (filter === "unread") return isUnread(entry);
        return filters.find((option) => option.key === filter)?.statuses?.includes(entry.item.status) ?? true;
      })
      .filter((entry) => !needle || [entry.item.title, entry.item.subtitle ?? "", `#${entry.item.commissionId}`]
        .some((value) => value.toLowerCase().includes(needle)))
      .sort((a, b) => new Date(b.last?.createdAt ?? 0).getTime() - new Date(a.last?.createdAt ?? 0).getTime());
  }, [conversations, filter, filters, isUnread, query]);

  const unreadCount = (conversations ?? []).filter(isUnread).length;

  return (
    <div className={`neo-box-no-hover flex min-h-[520px] overflow-hidden bg-white ${className}`}>
      {/* Danh sách hội thoại */}
      <section aria-label="Danh sách hội thoại"
        className={`${selectedId ? "hidden md:flex" : "flex"} w-full min-w-0 flex-col border-black md:w-[340px] md:shrink-0 md:border-r-2`}>
        <div className="space-y-3 border-b-2 border-black bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="flex items-center gap-2 text-xl font-black uppercase tracking-tight text-black">
              Tin nhắn
              {unreadCount > 0 && (
                <span className="border border-black bg-red-600 px-2 py-0.5 text-xs font-black text-white" aria-label={`${unreadCount} hội thoại chưa đọc`}>
                  {unreadCount}
                </span>
              )}
            </h1>
            <button type="button" aria-label="Làm mới danh sách" disabled={refreshing}
              onClick={() => { setRefreshing(true); setRevision((value) => value + 1); }}
              className="grid h-11 w-11 cursor-pointer place-items-center border-2 border-black bg-white text-black shadow-[2px_2px_0_0_#000] transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50">
              <RefreshCw size={17} className={refreshing ? "animate-spin" : ""} />
            </button>
          </div>
          <label className="relative block">
            <span className="sr-only">Tìm hội thoại</span>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-primary-ink" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
              placeholder={viewer === "CUSTOMER" ? "Tìm theo tên yêu cầu hoặc #mã" : "Tìm theo tên yêu cầu thiết kế, #mã hoặc khách"}
              className="min-h-11 w-full border-2 border-black bg-gray-50 pl-9 pr-3 text-sm font-medium text-text-main transition-colors focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black" />
          </label>
          <div role="tablist" aria-label="Lọc hội thoại" className="flex gap-1.5 overflow-x-auto pb-1">
            {filters.map((entry) => (
              <button key={entry.key} type="button" role="tab" aria-selected={filter === entry.key} onClick={() => setFilter(entry.key)}
                className={`min-h-9 shrink-0 cursor-pointer border-2 border-black px-2.5 text-xs uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                  filter === entry.key
                    ? "bg-primary font-black text-black shadow-[2px_2px_0_0_#000]"
                    : "bg-white font-bold text-black hover:bg-gray-50"
                }`}>
                {entry.label}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto bg-background">
          {error && <p role="alert" className="m-4 border-2 border-red-600 bg-red-50 p-3 text-xs font-bold text-red-700">{error}</p>}
          {!conversations && !error ? (
            <ul className="t-skel-skeleton is-pulsing space-y-2 p-3" style={{ "--pulse-count": "infinite" } as CSSProperties} aria-busy="true">
              <li className="sr-only" role="status">Đang tải hội thoại…</li>
              {Array.from({ length: 6 }, (_, index) => (
                <li key={index} className="flex items-center gap-3 border-2 border-black/20 bg-white p-3" aria-hidden="true">
                  <span className="h-12 w-12 shrink-0 bg-gray-200" />
                  <span className="flex-1 space-y-2"><span className="block h-3 w-2/3 bg-gray-200" /><span className="block h-3 w-1/2 bg-gray-200" /></span>
                </li>
              ))}
            </ul>
          ) : visible.length === 0 ? (
            <div className="p-8 text-center text-sm text-text-muted">
              <MessageCircle size={32} className="mx-auto mb-2 text-primary-ink" />
              <p className="font-semibold">{conversations?.length ? "Không có hội thoại khớp bộ lọc." : emptyText}</p>
            </div>
          ) : (
            <ul className="space-y-2 p-2.5">
              {visible.map((entry) => {
                const { item, last } = entry;
                const unread = isUnread(entry);
                const active = item.commissionId === selectedId;
                return (
                  <li key={item.commissionId}>
                    <button type="button" onClick={() => select(item.commissionId)} aria-current={active ? "true" : undefined}
                      className={`flex w-full cursor-pointer items-center gap-3 border-2 p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                        active
                          ? "border-black bg-primary/15 shadow-[3px_3px_0_0_#000]"
                          : "border-black/20 bg-white hover:border-black hover:bg-gray-50"
                      }`}>
                      <CommissionAvatar commissionId={item.commissionId} badge={item.status === "INTERNAL_REVIEW"} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={`truncate text-sm ${unread ? "font-black text-black" : "font-bold text-black"}`}>{item.title}</span>
                          <span className={`shrink-0 text-[11px] tabular-nums ${unread ? "font-black text-primary-ink" : "font-semibold text-text-muted"}`}>{shortTime(last?.createdAt)}</span>
                        </span>
                        {item.subtitle && <span className="block truncate text-xs font-medium text-text-muted">{item.subtitle}</span>}
                        <span className="mt-0.5 flex items-center gap-2">
                          <span className={`min-w-0 flex-1 truncate text-xs ${unread ? "font-bold text-black" : "text-text-muted"}`}>{previewText(viewer, last)}</span>
                          {unread && <span className="h-2.5 w-2.5 shrink-0 border border-black bg-primary-ink" aria-label="Chưa đọc" />}
                        </span>
                        <span className="mt-1.5 inline-flex border border-black bg-white px-2 py-0.5 text-[10px] font-black uppercase text-black">
                          {commissionStatusLabel(item.status)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Phòng chat */}
      <section aria-label="Cuộc trò chuyện" className={`${selectedId ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col bg-white`}>
        {selectedId ? (
          <CommissionChatRoom key={selectedId} commissionId={selectedId} viewer={viewer} variant="messenger" onBack={() => select(undefined)} onLastMessage={updateLastMessage} />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 bg-background p-8 text-center text-text-muted">
            {conversations ? <MessageCircle size={44} className="text-primary-ink" /> : <Loader2 size={28} className="animate-spin text-primary-ink" />}
            <p className="text-base font-black uppercase text-black">Chọn một cuộc trò chuyện</p>
            <p className="max-w-xs text-xs font-medium">{viewer === "CUSTOMER"
              ? "Trao đổi với nhân viên LUMINTRA, xem bản xem trước và xác nhận chỉnh sửa cho từng yêu cầu thiết kế riêng."
              : "Tin nhắn với khách, bản nháp chờ duyệt và thẻ chỉnh sửa của từng yêu cầu thiết kế nằm ở đây."}</p>
          </div>
        )}
      </section>
    </div>
  );
}
