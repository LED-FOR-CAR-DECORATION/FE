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
import { linkedCommissionId } from "@/features/designer/commission-link";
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

const RECENT_CHARACTER_LIMIT = 6;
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
  return "Vẽ và nộp";
}

function commissionFacts(item: CommissionQueueItem): string {
  return [
    `#${item.commissionId}`,
    item.customerName ?? "Khách hàng",
    item.targetMatrixDimensions,
    typeof item.revisionsUsed === "number" && typeof item.maxRevisions === "number" && item.revisionsUsed > 0
      ? `Đã sửa ${item.revisionsUsed}/${item.maxRevisions} lượt`
      : null,
  ].filter(Boolean).join(" · ");
}

function CommissionStatusTag({ item }: { item: CommissionQueueItem }) {
  const tone = item.status === "INTERNAL_REVISION_REQUIRED" ? "bg-red-200" : item.status === "AWAITING_ESTIMATE" ? "bg-amber-200" : "bg-white";
  return (
    <span className={`border-2 border-black px-2 py-0.5 text-xs font-bold text-black ${tone}`}>
      {COMMISSION_STATUS_LABELS[item.status] ?? item.status}
    </span>
  );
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
          setError(getApiErrorMessage(failure, "Không tải được yêu cầu được giao."));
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

  // allTodoItems đã xếp theo độ gấp: việc đầu tiên được nêu riêng, phần còn lại vào hàng đợi.
  const nextItem = allTodoItems[0] ?? null;
  const queue = useMemo(() => allTodoItems.slice(1), [allTodoItems]);
  const urgentCount = useMemo(() => allTodoItems.filter(isUrgentCommission).length, [allTodoItems]);
  const queueFilters = useMemo(
    () =>
      [
        { key: "ALL" as const, label: "Tất cả", count: queue.length },
        { key: "URGENT" as const, label: "Gấp", count: queue.filter(isUrgentCommission).length },
        { key: "IN_PROGRESS" as const, label: "Đang vẽ", count: queue.filter((item) => item.status === "IN_PROGRESS").length },
      ].filter((filter) => filter.count > 0),
    [queue],
  );
  const filteredTodoItems = useMemo(() => {
    if (commissionFilter === "URGENT") return queue.filter(isUrgentCommission);
    if (commissionFilter === "IN_PROGRESS") return queue.filter((item) => item.status === "IN_PROGRESS");
    return queue;
  }, [queue, commissionFilter]);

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

  return (
    <div className="manager-neo-dashboard viewport-lock-xl flex w-full flex-col gap-4 font-sans text-black">
      <header className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="pt-0.5 text-2xl font-black uppercase leading-tight tracking-tight text-black">Tổng quan thiết kế</h1>
          <p className="mt-0.5 text-sm font-medium text-black/70">
            {todoLoading
              ? "Đang tải yêu cầu được giao…"
              : commissionError
                ? "Chưa tải được yêu cầu được giao."
                : allTodoItems.length === 0
                  ? "Bạn không có yêu cầu nào đang chờ."
                  : `Bạn có ${allTodoItems.length} yêu cầu cần làm${urgentCount > 0 ? `, ${urgentCount} yêu cầu gấp` : ""}.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {latestDraftChar && (
            <Link
              href={studioPath(latestDraftChar.characterId)}
              onClick={() => recordRecentCharacterAccess(latestDraftChar.characterId)}
              className="btn-secondary inline-flex min-h-10 items-center gap-1.5 px-3.5 py-1.5 text-xs font-black"
              title={`Mở lại bản nháp "${latestDraftChar.characterName}" trong trình vẽ`}
            >
              <PenTool size={14} aria-hidden="true" />
              <span className="max-w-[180px] truncate">Vẽ tiếp: {latestDraftChar.characterName}</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCreatePresetSize("32x32")}
            className="btn-primary inline-flex min-h-10 cursor-pointer items-center gap-1.5 px-3.5 py-1.5 text-xs font-black"
          >
            <Plus size={15} strokeWidth={2.75} aria-hidden="true" /> Tạo nhân vật mới
          </button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-rows-[minmax(0,1fr)]">
        {/* Trái: một việc nên làm trước, rồi hàng đợi còn lại. */}
        <div className="flex min-h-0 flex-col gap-4 xl:pb-1">
          {commissionError ? (
            <p role="alert" className="flex items-center gap-2 border-2 border-black bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
              <AlertCircle size={16} className="shrink-0" /> {commissionError}
            </p>
          ) : todoLoading ? (
            <div aria-hidden="true" className="h-44 shrink-0 animate-pulse border-2 border-black/20 bg-gray-100" />
          ) : nextItem ? (
            <section aria-label="Nên làm trước" className="shrink-0 border-2 border-black bg-primary p-4 shadow-[4px_4px_0_0_#000] sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-black text-black">Nên làm trước</p>
                <CommissionStatusTag item={nextItem} />
              </div>
              <h2 className="mt-2 line-clamp-2 break-words text-xl font-black leading-snug text-black">{nextItem.title}</h2>
              <p className="mt-1 text-sm font-medium text-black/80">{commissionFacts(nextItem)}</p>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                {nextItem.slaDueAt || nextItem.isSlaOverdue ? (
                  <div className="border-2 border-black bg-white px-3 py-1.5 [&_span]:text-xs! [&>span]:mt-0!">
                    <CommissionDeadline dueAt={nextItem.slaDueAt} overdue={nextItem.isSlaOverdue} status={nextItem.status} />
                  </div>
                ) : (
                  <p className="text-sm font-medium text-black/80">Chưa đặt hạn nộp</p>
                )}
                <Link
                  href={designerCommissionPath(nextItem.commissionId)}
                  className="inline-flex min-h-11 items-center gap-2 border-2 border-black bg-black px-5 text-sm font-black text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                >
                  {getCommissionActionLabel(nextItem.status)} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </section>
          ) : (
            <section className="flex flex-1 flex-col items-center justify-center gap-2 border-2 border-black bg-white p-8 text-center">
              <CheckCircle2 size={32} className="text-primary-ink" aria-hidden="true" />
              <h2 className="text-base font-black text-black">Đã làm xong mọi yêu cầu</h2>
              <p className="max-w-xs text-sm font-medium text-black/65">Yêu cầu mới được giao cho bạn sẽ hiện ở đây.</p>
            </section>
          )}

          {(todoLoading || queue.length > 0) && !commissionError && (
            <section className="neo-box-no-hover flex min-h-0 flex-col bg-white">
              <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-black px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="mr-1 text-base font-black text-black">Tiếp theo</h2>
                  {queueFilters.length > 2 && queueFilters.map(({ key, label, count }) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={commissionFilter === key}
                      onClick={() => { setCommissionFilter(key); setTodoPage(0); }}
                      className={`min-h-8 cursor-pointer border-2 border-black px-2.5 text-xs font-bold text-black ${commissionFilter === key ? "bg-primary" : "bg-white hover:bg-gray-100"}`}
                    >
                      {label} ({count})
                    </button>
                  ))}
                </div>
                <Link href={ROUTES.designer.commissions} className="inline-flex items-center gap-1 text-xs font-black text-primary-ink hover:underline">
                  Xem tất cả <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </header>

              <div className="min-h-0 overflow-y-auto">
                {todoLoading ? (
                  <div aria-hidden="true" className="divide-y-2 divide-black/10">
                    {Array.from({ length: 3 }).map((_, index) => (
                      <div key={index} className="space-y-2 px-4 py-3.5">
                        <div className="h-3.5 w-48 animate-pulse bg-gray-200" />
                        <div className="h-3 w-32 animate-pulse bg-gray-100" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="divide-y-2 divide-black/10">
                    {pagedTodoItems.map((item) => {
                      const sla = formatSlaBadge(item, nowMs);
                      return (
                        <li key={item.commissionId}>
                          <Link
                            href={designerCommissionPath(item.commissionId)}
                            className="group flex items-center gap-3 px-4 py-3 hover:bg-[#eef8f0] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black"
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-bold text-black group-hover:underline">{item.title}</span>
                              <span className="mt-0.5 block truncate text-xs font-medium text-black/65">{commissionFacts(item)}</span>
                            </span>
                            <span className="flex shrink-0 flex-col items-end gap-1">
                              {item.status !== "IN_PROGRESS" && <CommissionStatusTag item={item} />}
                              {sla && (
                                <span className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums ${sla.tone === "danger" ? "text-red-700" : sla.tone === "warning" ? "text-amber-800" : "text-black/70"}`}>
                                  {sla.tone === "danger" && <AlertTriangle size={12} aria-hidden="true" />}
                                  {sla.label}
                                </span>
                              )}
                            </span>
                            <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-black/50 group-hover:text-black" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {safeTodoTotalPages > 1 && (
                <div className="flex shrink-0 items-center justify-between gap-2 border-t-2 border-black px-4 py-2 text-xs">
                  <span className="font-bold text-black">Trang {safeTodoPage + 1}/{safeTodoTotalPages}</span>
                  <div className="flex items-center gap-1.5">
                    <button type="button" disabled={safeTodoPage <= 0} onClick={() => setTodoPage(safeTodoPage - 1)}
                      className="btn-secondary inline-flex min-h-8 items-center gap-0.5 px-2! py-0.5! text-xs font-bold disabled:opacity-40">
                      <ChevronLeft size={13} /> Trước
                    </button>
                    <button type="button" disabled={safeTodoPage >= safeTodoTotalPages - 1} onClick={() => setTodoPage(safeTodoPage + 1)}
                      className="btn-secondary inline-flex min-h-8 items-center gap-0.5 px-2! py-0.5! text-xs font-bold disabled:opacity-40">
                      Sau <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Phải: tranh vẽ gần đây, ảnh lớn để nhận ra ngay. */}
        <section className="flex min-h-0 flex-col gap-3">
          <header className="flex shrink-0 items-center justify-between gap-2">
            <h2 className="text-base font-black text-black">Nhân vật gần đây</h2>
            <Link href={ROUTES.designer.characters} className="inline-flex items-center gap-1 text-xs font-black text-primary-ink hover:underline">
              Xem tất cả <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </header>

          {error && (
            <p role="alert" className="flex items-center gap-2 border-2 border-black bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
              <AlertCircle size={16} className="shrink-0" /> {error}
            </p>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto pb-1 pr-1">
            {loading ? (
              <div aria-hidden="true" className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {Array.from({ length: RECENT_CHARACTER_LIMIT }).map((_, index) => (
                  <div key={index} className="aspect-[4/5] animate-pulse border-2 border-black/20 bg-gray-100" />
                ))}
              </div>
            ) : recentCharacters.length === 0 ? (
              !error && (
                <div className="flex h-full min-h-56 flex-col items-center justify-center gap-2 border-2 border-dashed border-black/40 p-8 text-center">
                  <Palette size={32} className="text-black/40" aria-hidden="true" />
                  <p className="text-base font-black text-black">Chưa có nhân vật nào</p>
                  <p className="max-w-xs text-sm font-medium text-black/65">Bấm “Tạo nhân vật mới” để mở trình vẽ.</p>
                </div>
              )
            ) : (
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {recentCharacters.map(({ char, hasDraft, modifiedIso, commissionId, isCommissionChar }) => {
                  const thumb = artwork[char.characterId];
                  const tag = hasDraft ? "Bản nháp" : commissionId !== undefined ? `Yêu cầu #${commissionId}` : isCommissionChar ? "Thiết kế riêng" : null;
                  return (
                    <li key={char.characterId} className="flex min-w-0 flex-col border-2 border-black bg-white">
                      <Link
                        href={studioPath(char.characterId)}
                        onClick={() => recordRecentCharacterAccess(char.characterId)}
                        className="group flex min-w-0 flex-1 flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                      >
                        <span className="relative block aspect-square w-full overflow-hidden border-b-2 border-black bg-[#090d14]">
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={thumb} alt="" className="h-full w-full object-contain" style={{ imageRendering: "pixelated" }} />
                          ) : (
                            <span className="flex h-full items-center justify-center text-slate-400"><Grid size={24} aria-hidden="true" /></span>
                          )}
                          {tag && (
                            <span className="absolute left-1.5 top-1.5 border-2 border-black bg-amber-200 px-1.5 text-[11px] font-bold text-black">{tag}</span>
                          )}
                        </span>
                        <span className="block min-w-0 px-2.5 pt-2">
                          <span title={char.characterName} className="block truncate text-sm font-bold text-black group-hover:underline">{char.characterName}</span>
                          <span className="block truncate text-xs font-medium text-black/65">
                            {getMatrixSize(char.characterId)} · {char.currentVersion ? `v${char.currentVersion.versionNumber}` : "Chưa có bản vẽ"}
                          </span>
                          <span className="block truncate text-xs font-medium text-black/65">{formatModifiedLabel(modifiedIso)}</span>
                        </span>
                      </Link>
                      <span className="block px-2.5 pb-2.5 pt-1.5">
                        {!isCommissionChar && char.currentVersion ? (
                          <Link href={`${ROUTES.designer.publish}?characterId=${char.characterId}`}
                            className="inline-flex items-center gap-1 text-xs font-black text-primary-ink underline hover:text-black">
                            <Store size={13} aria-hidden="true" /> Đăng bán
                          </Link>
                        ) : (
                          <Link href={studioPath(char.characterId)} onClick={() => recordRecentCharacterAccess(char.characterId)}
                            className="inline-flex items-center gap-1 text-xs font-black text-primary-ink underline hover:text-black">
                            <PenTool size={13} aria-hidden="true" /> Vẽ tiếp
                          </Link>
                        )}
                      </span>
                    </li>
                  );
                })}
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
