"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Grid,
  Palette,
  PenTool,
  Plus,
  Store,
} from "lucide-react";
import { getApiErrorMessage } from "@/lib/api/auth";
import {
  DesignerCharactersProvider,
  useDesignerCharacters,
  type MatrixSize,
} from "@/features/designer/context/DesignerCharactersContext";
import { useDashboardRowLimit } from "@/features/designer/hooks/useResponsiveGrid";
import CreateCharacterModal from "@/features/designer/components/CreateCharacterModal";
import { getCharacterArtwork } from "@/features/designer/character-artwork";
import { linkedCommissionId, stripCommissionMarker } from "@/features/designer/commission-link";
import {
  getRecentCharacterAccessMap,
  getStudioDraftMeta,
  recordRecentCharacterAccess,
} from "@/features/designer/studio-draft";
import {
  getCommissionQueue,
  type CommissionQueueItem,
} from "@/features/commission/services/management-commission.api";
import { isRequestCancelled } from "@/features/commission/errors";
import { COMMISSION_STATUS_LABELS } from "@/features/commission-chat/commission-status";
import { ROUTES, designerCommissionPath, studioPath } from "@/config/routes";
import CommissionDeadline from "@/features/commission/components/CommissionDeadline";

const TODO_STATUSES = [
  "IN_PROGRESS",
  "INTERNAL_REVISION_REQUIRED",
  "AWAITING_ESTIMATE",
] as const;

const RECENT_CHARACTER_LIMIT = 5;
const DASHBOARD_CHARACTER_FETCH_SIZE = 50;

type CommissionFilterTab = "ALL" | "URGENT" | "IN_PROGRESS";

function formatModifiedLabel(iso?: string | null): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isUrgentCommission(item: CommissionQueueItem): boolean {
  return (
    Boolean(item.isSlaOverdue) ||
    item.status === "INTERNAL_REVISION_REQUIRED" ||
    item.status === "AWAITING_ESTIMATE"
  );
}

function getCommissionPriority(item: CommissionQueueItem): number {
  if (item.isSlaOverdue) return 0;
  if (item.status === "INTERNAL_REVISION_REQUIRED") return 1;
  if (item.status === "AWAITING_ESTIMATE") return 2;
  return 3;
}

function formatSlaBadge(
  item: CommissionQueueItem,
  nowMs: number,
): { label: string; tone: "danger" | "warning" | "neutral" } | null {
  if (!item.slaDueAt) {
    return item.isSlaOverdue ? { label: "Quá hạn", tone: "danger" } : null;
  }
  const dueMs = new Date(item.slaDueAt).getTime();
  if (Number.isNaN(dueMs)) return null;
  const diffMs = dueMs - nowMs;
  if (item.isSlaOverdue || diffMs <= 0) {
    const overdueHours = Math.max(1, Math.round(Math.abs(diffMs) / 3_600_000));
    const label =
      overdueHours >= 24
        ? `Quá hạn ${Math.round(overdueHours / 24)} ngày`
        : `Quá hạn ${overdueHours} giờ`;
    return { label, tone: "danger" };
  }
  const leftHours = diffMs / 3_600_000;
  if (leftHours < 1) {
    const mins = Math.max(1, Math.round(diffMs / 60_000));
    return { label: `Còn ${mins} phút`, tone: "warning" };
  }
  if (leftHours < 24) {
    const rounded = Math.round(leftHours);
    return { label: `Còn ${rounded} giờ`, tone: leftHours <= 6 ? "warning" : "neutral" };
  }
  const days = Math.round(leftHours / 24);
  return { label: `Còn ${days} ngày`, tone: "neutral" };
}

function getCommissionActionLabel(status: string): string {
  if (status === "AWAITING_ESTIMATE") return "Ước lượng";
  if (status === "INTERNAL_REVISION_REQUIRED") return "Sửa ngay";
  return "Vẽ & Nộp";
}

function useAssignedTodoQueue(ready: boolean) {
  const [allItems, setAllItems] = useState<CommissionQueueItem[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    let active = true;
    const cancelers: Array<() => void> = [];
    setLoading(true);

    const reqs = TODO_STATUSES.map((status) =>
      getCommissionQueue({
        page: 0,
        size: 50,
        assigned: true,
        status,
      }),
    );
    for (const req of reqs) {
      cancelers.push(() => req.cancel());
    }

    Promise.all(reqs)
      .then((responses) => {
        if (!active) return;
        let sum = 0;
        const merged: CommissionQueueItem[] = [];
        for (const res of responses) {
          sum += res.meta?.totalElements ?? res.data.length;
          merged.push(...res.data);
        }
        // Sort by urgency first: Overdue -> Revision Required -> Awaiting Estimate -> Earliest SLA -> Latest Updated
        merged.sort((a, b) => {
          const pa = getCommissionPriority(a);
          const pb = getCommissionPriority(b);
          if (pa !== pb) return pa - pb;
          const slaA = a.slaDueAt ? new Date(a.slaDueAt).getTime() : Number.POSITIVE_INFINITY;
          const slaB = b.slaDueAt ? new Date(b.slaDueAt).getTime() : Number.POSITIVE_INFINITY;
          if (slaA !== slaB) return slaA - slaB;
          const ta = new Date(a.updatedAt ?? a.createdAt ?? 0).getTime();
          const tb = new Date(b.updatedAt ?? b.createdAt ?? 0).getTime();
          return tb - ta || b.commissionId - a.commissionId;
        });
        setAllItems(merged);
        setTotalElements(sum);
        setError("");
        setLoading(false);
      })
      .catch((failure) => {
        if (active && !isRequestCancelled(failure)) {
          setError(getApiErrorMessage(failure, "Không tải được commission được phân công."));
          setLoading(false);
        }
      });

    return () => {
      active = false;
      for (const cancel of cancelers) cancel();
    };
  }, [ready]);

  return { allItems, totalElements, loading, error };
}

function DashboardContent({ rowLimit, ready }: { rowLimit: number; ready: boolean }) {
  const router = useRouter();
  const {
    characters,
    loading,
    error,
    getMatrixSize,
  } = useDesignerCharacters();

  const [todoPage, setTodoPage] = useState(0);
  const [commissionFilter, setCommissionFilter] = useState<CommissionFilterTab>("ALL");
  const {
    allItems: allTodoItems,
    loading: todoLoading,
    error: commissionError,
  } = useAssignedTodoQueue(ready);

  const [createPresetSize, setCreatePresetSize] = useState<MatrixSize | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Local artwork, draft timestamps & recent Studio access read after mount to keep SSR and client markup identical.
  const [artwork, setArtwork] = useState<Record<number, string | null>>({});
  const [draftMetaMap, setDraftMetaMap] = useState<
    Record<number, { hasDraft: boolean; updatedAt: string | null }>
  >({});
  const [recentAccessMap, setRecentAccessMap] = useState<Record<number, string>>({});

  useEffect(() => {
    setArtwork(
      Object.fromEntries(characters.map((item) => [item.characterId, getCharacterArtwork(item)])),
    );
    setDraftMetaMap(
      Object.fromEntries(characters.map((item) => [item.characterId, getStudioDraftMeta(item.characterId)])),
    );
    setRecentAccessMap(getRecentCharacterAccessMap());
  }, [characters]);

  const recentCharacters = useMemo(() => {
    const enriched = characters.map((char) => {
      const draftInfo = draftMetaMap[char.characterId] ?? { hasDraft: false, updatedAt: null };
      const accessedIso = recentAccessMap[char.characterId] ?? null;
      const commissionId = char.commissionId ?? linkedCommissionId(char.description);
      const isCommissionChar =
        (char.characterType ?? "STORE") === "COMMISSION" || commissionId !== undefined;

      const accessMs = accessedIso ? Date.parse(accessedIso) || 0 : 0;
      const draftMs = draftInfo.updatedAt ? Date.parse(draftInfo.updatedAt) || 0 : 0;
      const createdMs = char.createdAt ? Date.parse(char.createdAt) || 0 : 0;
      const hasActivity = accessMs > 0 || draftMs > 0;
      const latestActivityMs = Math.max(accessMs, draftMs, createdMs);
      const modifiedIso =
        accessMs >= draftMs && accessedIso
          ? accessedIso
          : draftInfo.updatedAt || char.createdAt;

      return {
        char,
        hasDraft: draftInfo.hasDraft,
        hasActivity,
        latestActivityMs,
        modifiedIso,
        commissionId,
        isCommissionChar,
      };
    });

    return enriched
      .sort((a, b) => {
        if (a.hasActivity !== b.hasActivity) return a.hasActivity ? -1 : 1;
        return b.latestActivityMs - a.latestActivityMs;
      })
      .slice(0, RECENT_CHARACTER_LIMIT);
  }, [characters, draftMetaMap, recentAccessMap]);

  const draftEntries = useMemo(
    () =>
      characters
        .map((c) => ({ char: c, meta: draftMetaMap[c.characterId] }))
        .filter((entry) => entry.meta?.hasDraft)
        .sort((a, b) => {
          const ta = a.meta?.updatedAt ? new Date(a.meta.updatedAt).getTime() : 0;
          const tb = b.meta?.updatedAt ? new Date(b.meta.updatedAt).getTime() : 0;
          return tb - ta;
        }),
    [characters, draftMetaMap],
  );
  const latestDraftChar = draftEntries[0]?.char ?? null;

  // Commission filter views
  const urgentCommissions = useMemo(
    () => allTodoItems.filter(isUrgentCommission),
    [allTodoItems],
  );
  const inProgressCommissions = useMemo(
    () => allTodoItems.filter((item) => item.status === "IN_PROGRESS"),
    [allTodoItems],
  );

  const filteredTodoItems = useMemo(() => {
    if (commissionFilter === "URGENT") return urgentCommissions;
    if (commissionFilter === "IN_PROGRESS") return inProgressCommissions;
    return allTodoItems;
  }, [allTodoItems, urgentCommissions, inProgressCommissions, commissionFilter]);

  const safeTodoTotalPages = Math.max(1, Math.ceil(filteredTodoItems.length / rowLimit));
  const safeTodoPage = Math.min(todoPage, safeTodoTotalPages - 1);
  const pagedTodoItems = useMemo(
    () => filteredTodoItems.slice(safeTodoPage * rowLimit, (safeTodoPage + 1) * rowLimit),
    [filteredTodoItems, safeTodoPage, rowLimit],
  );

  useEffect(() => {
    if (todoPage > 0 && todoPage >= safeTodoTotalPages) {
      setTodoPage(Math.max(0, safeTodoTotalPages - 1));
    }
  }, [todoPage, safeTodoTotalPages]);

  const todoRangeStart = filteredTodoItems.length === 0 ? 0 : safeTodoPage * rowLimit + 1;
  const todoRangeEnd =
    filteredTodoItems.length === 0 || pagedTodoItems.length === 0
      ? 0
      : Math.min(filteredTodoItems.length, todoRangeStart + pagedTodoItems.length - 1);

  return (
    <div className="manager-neo-dashboard viewport-lock-xl flex w-full flex-col gap-3 font-sans text-black">
      {/* Header */}
      <header className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
            Tổng quan thiết kế
          </h1>
          <p className="mt-0.5 text-xs text-black/75 sm:text-sm">
            Theo dõi nhanh các yêu cầu thiết kế cần làm và 5 nhân vật bạn vừa truy cập gần đây.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {latestDraftChar && (
            <Link
              href={studioPath(latestDraftChar.characterId)}
              onClick={() => recordRecentCharacterAccess(latestDraftChar.characterId)}
              className="inline-flex items-center gap-1.5 border-2 border-black bg-[#fef08a] px-3 py-1.5 text-xs font-black text-black shadow-[2px_2px_0_0_#000] transition hover:-translate-y-0.5"
              title={`Mở lại bản nháp "${latestDraftChar.characterName}" trong Studio`}
            >
              <PenTool size={13} aria-hidden="true" />
              <span className="max-w-[160px] truncate">
                Vẽ tiếp: {latestDraftChar.characterName}
              </span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCreatePresetSize("32x32")}
            className="btn-primary inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-1.5 text-xs font-black"
          >
            <Plus size={14} strokeWidth={2.75} aria-hidden="true" />
            Tạo nhân vật mới
          </button>
        </div>
      </header>

      {/* Main 2-Column Workspace: Left = Priority Design Request Queue, Right = 5 Recently Accessed Characters */}
      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] xl:grid-rows-[minmax(0,1fr)]">
        {/* Left Column: Design Request To-do Queue sorted by Urgency + SLA */}
        <section className="neo-box-no-hover flex min-h-0 flex-col bg-white">
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-black px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="mr-1 text-xs font-black uppercase tracking-wider text-black">
                Yêu cầu thiết kế cần làm
              </h2>
              {(
                [
                  { key: "ALL" as const, label: `Tất cả (${allTodoItems.length})` },
                  { key: "URGENT" as const, label: `Gấp (${urgentCommissions.length})` },
                  { key: "IN_PROGRESS" as const, label: `Đang vẽ (${inProgressCommissions.length})` },
                ] as const
              ).map((tab) => {
                const active = commissionFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setCommissionFilter(tab.key);
                      setTodoPage(0);
                    }}
                    className={`cursor-pointer border border-black px-2 py-0.5 text-[10px] uppercase transition ${active
                        ? "bg-primary font-black text-black shadow-[1px_1px_0_0_#000]"
                        : "bg-white font-bold text-black hover:bg-gray-100"
                      }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <Link
              href={ROUTES.designer.commissions}
              className="inline-flex items-center gap-1 text-[11px] font-black uppercase text-primary-ink hover:underline"
            >
              Xem bảng <ArrowRight size={12} />
            </Link>
          </header>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            {commissionError ? (
              <p className="m-3 flex items-center gap-2 border-2 border-black bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                <AlertCircle size={14} /> {commissionError}
              </p>
            ) : todoLoading ? (
              <div className="divide-y divide-gray-200">
                {Array.from({ length: rowLimit }).map((_, idx) => (
                  <div key={idx} className="flex items-center gap-2.5 px-3.5 py-2.5">
                    <div className="h-9 w-9 shrink-0 animate-pulse border-2 border-black bg-gray-200" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="h-3 w-40 animate-pulse bg-gray-200" />
                      <div className="h-2.5 w-28 animate-pulse bg-gray-100" />
                    </div>
                    <div className="h-5 w-16 shrink-0 animate-pulse border border-black bg-gray-200" />
                  </div>
                ))}
              </div>
            ) : pagedTodoItems.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-1.5 p-6 text-center">
                <CheckCircle2 size={24} className="text-primary-ink" />
                <p className="text-xs font-black uppercase text-black">
                  {commissionFilter === "URGENT"
                    ? "Không có yêu cầu gấp"
                    : "Không có việc tồn đọng"}
                </p>
                <p className="text-[11px] font-medium text-text-muted">
                  Yêu cầu thiết kế mới được phân công sẽ hiện tại đây theo độ ưu tiên hạn hoàn thành.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-200">
                {pagedTodoItems.map((item) => {
                  const sla = formatSlaBadge(item, nowMs);
                  const urgent = isUrgentCommission(item);
                  const revisionLabel =
                    typeof item.revisionsUsed === "number" && typeof item.maxRevisions === "number"
                      ? `Sửa ${item.revisionsUsed}/${item.maxRevisions}`
                      : null;

                  return (
                    <li key={item.commissionId}>
                      <Link
                        href={designerCommissionPath(item.commissionId)}
                        className={`group flex items-center gap-2.5 px-3.5 py-2.5 transition hover:bg-[#eef8f0] ${item.isSlaOverdue ? "bg-red-50/50" : ""
                          }`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black font-mono text-[10px] font-black text-black ${urgent ? "bg-[#fee2e2]" : "bg-primary"
                            }`}
                        >
                          #{item.commissionId}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-black text-black group-hover:underline">
                              {item.title}
                            </span>
                            {sla && (
                              <span
                                className={`inline-flex shrink-0 items-center gap-0.5 border border-black px-1.5 py-0.2 text-[9px] font-black uppercase tabular-nums ${sla.tone === "danger"
                                    ? "bg-red-300 text-black"
                                    : sla.tone === "warning"
                                      ? "bg-amber-200 text-black"
                                      : "bg-gray-100 text-black"
                                  }`}
                              >
                                {sla.tone === "danger" && (
                                  <AlertTriangle size={9} aria-hidden="true" />
                                )}
                                {sla.label}
                              </span>
                            )}
                          </span>

                          <span className="mt-0.5 block truncate text-[11px] font-medium text-text-muted">
                            {item.customerName ?? "Khách hàng"}
                            {item.targetMatrixDimensions ? ` · ${item.targetMatrixDimensions}` : ""}
                            {revisionLabel ? ` · ${revisionLabel}` : ""}
                          </span>
                          <CommissionDeadline dueAt={item.slaDueAt} overdue={item.isSlaOverdue} status={item.status} />
                        </span>

                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <span
                            className={`border border-black px-1.5 py-0.5 text-[9px] font-black uppercase text-black ${item.status === "INTERNAL_REVISION_REQUIRED"
                                ? "bg-red-200"
                                : item.status === "AWAITING_ESTIMATE"
                                  ? "bg-amber-200"
                                  : "bg-sky-100"
                              }`}
                          >
                            {COMMISSION_STATUS_LABELS[item.status] ?? item.status}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-black uppercase text-primary-ink group-hover:underline">
                            {getCommissionActionLabel(item.status)}
                            <ArrowRight size={10} aria-hidden="true" />
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="mt-auto flex shrink-0 items-center justify-between gap-2 border-t-2 border-black bg-[#f7fbf8] px-3.5 py-2 text-[11px]">
            <span className="font-bold text-black">
              {filteredTodoItems.length > 0
                ? `${todoRangeStart}–${todoRangeEnd} / ${filteredTodoItems.length} · `
                : ""}
              Trang <strong className="font-mono">{safeTodoPage + 1}</strong> / {safeTodoTotalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={todoLoading || safeTodoPage <= 0}
                onClick={() => setTodoPage((p) => Math.max(0, p - 1))}
                className="btn-secondary inline-flex items-center gap-0.5 px-2 py-0.5 text-[11px] font-black uppercase disabled:opacity-40"
              >
                <ChevronLeft size={12} /> Trước
              </button>
              <button
                type="button"
                disabled={todoLoading || safeTodoPage >= safeTodoTotalPages - 1}
                onClick={() => setTodoPage((p) => Math.min(safeTodoTotalPages - 1, p + 1))}
                className="btn-secondary inline-flex items-center gap-0.5 px-2 py-0.5 text-[11px] font-black uppercase disabled:opacity-40"
              >
                Sau <ChevronRight size={12} />
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: Top 5 Recently Accessed Characters */}
        <section className="neo-box-no-hover flex min-h-0 flex-col bg-white">
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-black px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-black uppercase tracking-wider text-black">
                Nhân vật mới truy cập gần đây
              </h2>
              <span className="border border-black bg-primary/25 px-1.5 py-0.5 font-mono text-[10px] font-black text-black">
                {loading ? "…" : `${recentCharacters.length}/${RECENT_CHARACTER_LIMIT}`}
              </span>
            </div>

            <Link
              href={ROUTES.designer.characters}
              className="inline-flex items-center gap-1 text-[11px] font-black uppercase text-primary-ink hover:underline"
            >
              Xem tất cả <ArrowRight size={12} />
            </Link>
          </header>

          {error && (
            <p className="m-3 flex items-center gap-2 border-2 border-black bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
              <AlertCircle size={14} /> {error}
            </p>
          )}

          {/* Table Header */}
          <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-black/15 bg-[#f7fbf8] px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-text-muted sm:grid-cols-[minmax(0,1fr)_130px_115px]">
            <span>Nhân vật</span>
            <span className="hidden sm:block">Tiến độ</span>
            <span className="text-right">Thao tác / Truy cập</span>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            {loading ? (
              <div className="divide-y divide-gray-200">
                {Array.from({ length: RECENT_CHARACTER_LIMIT }).map((_, idx) => (
                  <div key={idx} className="flex items-center gap-3 px-3.5 py-2.5">
                    <div className="h-9 w-9 shrink-0 animate-pulse border border-black bg-gray-200" />
                    <div className="flex-1 space-y-1">
                      <div className="h-3 w-40 animate-pulse bg-gray-200" />
                      <div className="h-2.5 w-24 animate-pulse bg-gray-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentCharacters.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-1.5 p-8 text-center">
                <Palette size={24} className="text-black/40" />
                <p className="text-xs font-black uppercase text-black">
                  Chưa có nhân vật nào gần đây
                </p>
                <p className="text-[11px] font-medium text-text-muted">
                  Bấm nút “Tạo nhân vật mới” ở góc trên bên phải để bắt đầu vẽ trên Studio.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-200">
                {recentCharacters.map(
                  ({
                    char,
                    hasDraft,
                    modifiedIso,
                    commissionId,
                    isCommissionChar,
                  }) => {
                    const thumb = artwork[char.characterId];
                    const matrixSize = getMatrixSize(char.characterId);
                    const cleanDesc = stripCommissionMarker(char.description);
                    const canPublishStore = !isCommissionChar && Boolean(char.currentVersion);

                    return (
                      <li
                        key={char.characterId}
                        className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-2.5 transition hover:bg-[#eef8f0] sm:grid-cols-[minmax(0,1fr)_130px_115px]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            recordRecentCharacterAccess(char.characterId);
                            router.push(studioPath(char.characterId));
                          }}
                          className="flex min-w-0 cursor-pointer items-center gap-2.5 text-left"
                        >
                          <div className="h-10 w-10 shrink-0 overflow-hidden border-2 border-black bg-[#090d14]">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt={char.characterName}
                                className="h-full w-full object-contain"
                                style={{ imageRendering: "pixelated" }}
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-slate-400">
                                <Grid size={14} />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-xs font-black text-black group-hover:underline">
                                {char.characterName}
                              </span>
                              <span className="border border-black bg-gray-100 px-1 py-0.2 font-mono text-[10px] font-bold text-black">
                                {matrixSize}
                              </span>
                            </div>
                            <p className="truncate text-[11px] text-text-muted">
                              {char.currentVersion
                                ? `v${char.currentVersion.versionNumber}`
                                : "Chưa chốt bản vẽ"}
                              {cleanDesc ? ` · ${cleanDesc}` : ""}
                            </p>
                          </div>
                        </button>

                        <div className="hidden flex-wrap items-center gap-1 sm:flex">
                          {hasDraft ? (
                            <span className="border border-black bg-amber-200 px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                              Đang nháp
                            </span>
                          ) : isCommissionChar ? (
                            <span className="border border-black bg-amber-100 px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                              {commissionId !== undefined
                                ? `Yêu cầu #${commissionId}`
                                : "Thiết kế riêng"}
                            </span>
                          ) : char.currentVersion ? (
                            <span className="border border-black bg-primary/30 px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                              Sẵn sàng Store
                            </span>
                          ) : (
                            <span className="border border-black bg-gray-100 px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                              Chưa chốt
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col items-end justify-center gap-0.5 text-right">
                          {canPublishStore ? (
                            <Link
                              href={`${ROUTES.designer.publish}?characterId=${char.characterId}`}
                              className="inline-flex items-center gap-1 border border-black bg-white px-2 py-0.5 text-[10px] font-black uppercase text-black shadow-[1px_1px_0_0_#000] transition hover:bg-primary"
                            >
                              <Store size={10} aria-hidden="true" />
                              Đăng bán
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                recordRecentCharacterAccess(char.characterId);
                                router.push(studioPath(char.characterId));
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 border border-black bg-white px-2 py-0.5 text-[10px] font-black uppercase text-black shadow-[1px_1px_0_0_#000] transition hover:bg-[#fef08a]"
                            >
                              <PenTool size={10} aria-hidden="true" />
                              Vẽ tiếp
                            </button>
                          )}
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-text-muted">
                            {formatModifiedLabel(modifiedIso)}
                          </span>
                        </div>
                      </li>
                    );
                  },
                )}
              </ul>
            )}
          </div>
        </section>
      </div>

      {createPresetSize && (
        <CreateCharacterModal
          defaultMatrixSize={createPresetSize}
          onClose={() => setCreatePresetSize(null)}
          onCreated={(created) => {
            setCreatePresetSize(null);
            recordRecentCharacterAccess(created.characterId);
            router.push(studioPath(created.characterId));
          }}
        />
      )}
    </div>
  );
}

export default function DesignerDashboard() {
  const { rows: rowLimit, ready } = useDashboardRowLimit();

  return (
    <DesignerCharactersProvider pageSize={DASHBOARD_CHARACTER_FETCH_SIZE} ready={ready}>
      <DashboardContent rowLimit={rowLimit} ready={ready} />
    </DesignerCharactersProvider>
  );
}
