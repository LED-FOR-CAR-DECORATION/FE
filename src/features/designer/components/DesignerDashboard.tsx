"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FilePlus2,
  Flame,
  Grid,
  Palette,
  PenTool,
  Plus,
  Search,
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
import { getStudioDraftMeta } from "@/features/designer/studio-draft";
import { fetchMyCharacters } from "@/lib/api/designerCharacters";
import {
  getCommissionQueue,
  type CommissionQueueItem,
} from "@/features/commission/services/management-commission.api";
import { isRequestCancelled } from "@/features/commission/errors";
import { COMMISSION_STATUS_LABELS } from "@/features/commission-chat/commission-status";
import { ROUTES, designerCommissionPath, studioPath } from "@/config/routes";

const TODO_STATUSES = [
  "IN_PROGRESS",
  "INTERNAL_REVISION_REQUIRED",
  "AWAITING_ESTIMATE",
] as const;

type FileFilterTab = "RECENT" | "DRAFT" | "STORE" | "COMMISSION";
type CommissionFilterTab = "ALL" | "URGENT" | "IN_PROGRESS";

const NEW_TEMPLATES: Array<{
  key: string;
  title: string;
  subtitle: string;
  size: MatrixSize;
  isCustom?: boolean;
}> = [
  {
    key: "custom",
    title: "Tạo tùy chỉnh",
    subtitle: "Tên, mô tả & cỡ",
    size: "32x32",
    isCustom: true,
  },
  {
    key: "32x32",
    title: "32 × 32",
    subtitle: "Vuông chuẩn",
    size: "32x32",
  },
  {
    key: "64x64",
    title: "64 × 64",
    subtitle: "Chi tiết cao",
    size: "64x64",
  },
  {
    key: "64x32",
    title: "64 × 32",
    subtitle: "LED rộng",
    size: "64x32",
  },
];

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
    return item.isSlaOverdue ? { label: "Quá hạn SLA", tone: "danger" } : null;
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
    meta,
    page,
    setPage,
    setQuery,
    setCharacterTypeFilter,
    loading,
    error,
    getMatrixSize,
  } = useDesignerCharacters();

  const [todoPage, setTodoPage] = useState(0);
  const [commissionFilter, setCommissionFilter] = useState<CommissionFilterTab>("ALL");
  const {
    allItems: allTodoItems,
    totalElements: todoTotal,
    loading: todoLoading,
    error: commissionError,
  } = useAssignedTodoQueue(ready);

  const [storeTotalCount, setStoreTotalCount] = useState<number | null>(null);
  const [createPresetSize, setCreatePresetSize] = useState<MatrixSize | null>(null);
  const [fileTab, setFileTab] = useState<FileFilterTab>("RECENT");
  const [fileSearch, setFileSearch] = useState("");
  const lastQueryRef = useRef("");
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Fetch exact count of STORE characters once for the KPI strip
  useEffect(() => {
    if (!ready) return;
    let active = true;
    fetchMyCharacters({ page: 0, size: 1, characterType: "STORE" })
      .then((res) => {
        if (active) setStoreTotalCount(res.meta.totalElements);
      })
      .catch(() => {
        // Keep null fallback silently
      });
    return () => {
      active = false;
    };
  }, [ready, meta.totalElements]);

  // Debounce search query directly to backend pagination without extra mount fetch
  useEffect(() => {
    const trimmed = fileSearch.trim();
    if (trimmed === lastQueryRef.current) return;
    const timer = window.setTimeout(() => {
      lastQueryRef.current = trimmed;
      setPage(0);
      setQuery(trimmed);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [fileSearch, setPage, setQuery]);

  // Local artwork & draft timestamps read after mount to keep SSR and client markup identical.
  const [artwork, setArtwork] = useState<Record<number, string | null>>({});
  const [draftMetaMap, setDraftMetaMap] = useState<
    Record<number, { hasDraft: boolean; updatedAt: string | null }>
  >({});

  useEffect(() => {
    setArtwork(
      Object.fromEntries(characters.map((item) => [item.characterId, getCharacterArtwork(item)])),
    );
    setDraftMetaMap(
      Object.fromEntries(characters.map((item) => [item.characterId, getStudioDraftMeta(item.characterId)])),
    );
  }, [characters]);

  const visibleFiles = useMemo(() => {
    const enriched = characters.map((char) => {
      const draftInfo = draftMetaMap[char.characterId] ?? { hasDraft: false, updatedAt: null };
      const commissionId = char.commissionId ?? linkedCommissionId(char.description);
      const isCommissionChar =
        (char.characterType ?? "STORE") === "COMMISSION" || commissionId !== undefined;
      const modifiedIso = draftInfo.updatedAt || char.createdAt;
      const modifiedMs = modifiedIso ? new Date(modifiedIso).getTime() || 0 : 0;

      return {
        char,
        hasDraft: draftInfo.hasDraft,
        modifiedIso,
        modifiedMs,
        commissionId,
        isCommissionChar,
      };
    });

    const filtered = fileTab === "DRAFT" ? enriched.filter((entry) => entry.hasDraft) : enriched;
    return filtered.sort((a, b) => {
      if (a.hasDraft !== b.hasDraft) return a.hasDraft ? -1 : 1;
      return b.modifiedMs - a.modifiedMs;
    });
  }, [characters, draftMetaMap, fileTab]);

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
  const draftCount = draftEntries.length;
  const latestDraftChar = draftEntries[0]?.char ?? null;

  // Commission KPI breakdowns & filtered view
  const urgentCommissions = useMemo(
    () => allTodoItems.filter(isUrgentCommission),
    [allTodoItems],
  );
  const inProgressCommissions = useMemo(
    () => allTodoItems.filter((item) => item.status === "IN_PROGRESS"),
    [allTodoItems],
  );
  const nearestInProgressSla = useMemo(() => {
    const withDue = inProgressCommissions
      .filter((item) => Boolean(item.slaDueAt))
      .sort(
        (a, b) =>
          new Date(a.slaDueAt ?? 0).getTime() - new Date(b.slaDueAt ?? 0).getTime(),
      );
    return withDue[0] ? formatSlaBadge(withDue[0], nowMs) : null;
  }, [inProgressCommissions, nowMs]);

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

  const handleTabChange = (nextTab: FileFilterTab) => {
    setFileTab(nextTab);
    setPage(0);
    if (nextTab === "STORE") setCharacterTypeFilter("STORE");
    else if (nextTab === "COMMISSION") setCharacterTypeFilter("COMMISSION");
    else setCharacterTypeFilter("ALL");
  };

  const recentTotalPages = Math.max(1, meta.totalPages);
  const recentPage = Math.min(page, recentTotalPages - 1);
  const recentRangeStart = meta.totalElements === 0 ? 0 : recentPage * rowLimit + 1;
  const recentRangeEnd =
    meta.totalElements === 0 || characters.length === 0
      ? 0
      : Math.min(meta.totalElements, recentRangeStart + characters.length - 1);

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
            Theo dõi nhanh commission cần ưu tiên, bản vẽ đang dở và nhân vật đăng bán Store.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {latestDraftChar && (
            <Link
              href={studioPath(latestDraftChar.characterId)}
              className="inline-flex items-center gap-1.5 border-2 border-black bg-[#fef08a] px-3 py-1.5 text-xs font-black text-black shadow-[2px_2px_0_0_#000] transition hover:-translate-y-0.5"
              title={`Mở lại bản nháp "${latestDraftChar.characterName}" trong Studio`}
            >
              <PenTool size={13} aria-hidden="true" />
              <span className="max-w-[160px] truncate">
                Vẽ tiếp: {latestDraftChar.characterName}
              </span>
            </Link>
          )}
          <Link
            href={ROUTES.designer.publish}
            className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
          >
            <Store size={13} aria-hidden="true" />
            Đăng bán Store
          </Link>
          <Link
            href={ROUTES.designer.characters}
            className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-black"
          >
            Tất cả nhân vật <ArrowRight size={13} />
          </Link>
        </div>
      </header>

      {/* 1. Compact 4-Card Status KPI Strip */}
      <section aria-label="Trạng thái công việc nhanh" className="shrink-0">
        <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
          <button
            type="button"
            onClick={() => {
              setCommissionFilter("URGENT");
              setTodoPage(0);
            }}
            className={`neo-box flex cursor-pointer items-center justify-between gap-2 p-3 text-left transition hover:-translate-y-0.5 ${
              urgentCommissions.length > 0 ? "bg-[#fee2e2]" : "bg-white"
            }`}
          >
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wider text-black/75">
                Cần xử lý gấp
              </p>
              <p className="mt-0.5 font-mono text-2xl font-black leading-none text-black tabular-nums">
                {todoLoading ? "…" : urgentCommissions.length}
              </p>
              <p className="mt-1 truncate text-[11px] font-semibold text-black/70">
                {urgentCommissions.length > 0
                  ? "Quá hạn · Cần sửa · Chờ ước lượng"
                  : "Không có đơn gấp"}
              </p>
            </div>
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center border-2 border-black shadow-[2px_2px_0_0_#000] ${
                urgentCommissions.length > 0 ? "bg-red-400 text-black" : "bg-gray-100 text-black"
              }`}
            >
              <Flame size={17} aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCommissionFilter("IN_PROGRESS");
              setTodoPage(0);
            }}
            className="neo-box flex cursor-pointer items-center justify-between gap-2 bg-white p-3 text-left transition hover:-translate-y-0.5"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wider text-black/75">
                Commission đang vẽ
              </p>
              <p className="mt-0.5 font-mono text-2xl font-black leading-none text-black tabular-nums">
                {todoLoading ? "…" : inProgressCommissions.length}
              </p>
              <p className="mt-1 truncate text-[11px] font-semibold text-text-muted">
                {nearestInProgressSla
                  ? `Hạn gần nhất: ${nearestInProgressSla.label}`
                  : `Tổng cần làm: ${todoTotal} đơn`}
              </p>
            </div>
            <span className="grid h-9 w-9 shrink-0 place-items-center border-2 border-black bg-[#fef08a] text-black shadow-[2px_2px_0_0_#000]">
              <Clock size={17} aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange("STORE")}
            className="neo-box flex cursor-pointer items-center justify-between gap-2 bg-white p-3 text-left transition hover:-translate-y-0.5"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wider text-black/75">
                Nhân vật Store
              </p>
              <p className="mt-0.5 font-mono text-2xl font-black leading-none text-black tabular-nums">
                {storeTotalCount === null ? "…" : storeTotalCount}
              </p>
              <p className="mt-1 truncate text-[11px] font-semibold text-text-muted">
                Nhấn để lọc bản vẽ Store
              </p>
            </div>
            <span className="grid h-9 w-9 shrink-0 place-items-center border-2 border-black bg-[#bae6fd] text-black shadow-[2px_2px_0_0_#000]">
              <Store size={17} aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange("DRAFT")}
            className="neo-box flex cursor-pointer items-center justify-between gap-2 bg-white p-3 text-left transition hover:-translate-y-0.5"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wider text-black/75">
                Bản nháp Studio
              </p>
              <p className="mt-0.5 font-mono text-2xl font-black leading-none text-black tabular-nums">
                {draftCount}
              </p>
              <p className="mt-1 truncate text-[11px] font-semibold text-text-muted">
                {latestDraftChar
                  ? `Gần nhất: ${latestDraftChar.characterName}`
                  : "Chưa có nháp chưa lưu"}
              </p>
            </div>
            <span className="grid h-9 w-9 shrink-0 place-items-center border-2 border-black bg-primary text-black shadow-[2px_2px_0_0_#000]">
              <PenTool size={17} aria-hidden="true" />
            </span>
          </button>
        </div>
      </section>

      {/* 2. Slim Quick-Create Strip */}
      <section aria-label="Khởi tạo file pixel art nhanh" className="shrink-0">
        <div className="flex flex-wrap items-center gap-2 border-2 border-black bg-white px-3 py-2 shadow-[3px_3px_0_0_#000]">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-black">
            <FilePlus2 size={14} aria-hidden="true" />
            Tạo nhanh bản vẽ:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {NEW_TEMPLATES.map((tpl) => (
              <button
                key={tpl.key}
                type="button"
                onClick={() => setCreatePresetSize(tpl.size)}
                className={`inline-flex cursor-pointer items-center gap-1.5 border-2 border-black px-2.5 py-1 text-xs font-black transition hover:-translate-y-0.5 ${
                  tpl.isCustom
                    ? "bg-primary text-black shadow-[2px_2px_0_0_#000]"
                    : "bg-gray-50 text-black hover:bg-[#eef8f0]"
                }`}
              >
                {tpl.isCustom ? (
                  <Plus size={13} strokeWidth={2.75} aria-hidden="true" />
                ) : (
                  <span className="border border-black bg-[#090d14] px-1 py-0.2 font-mono text-[10px] font-black text-primary">
                    {tpl.size}
                  </span>
                )}
                <span>{tpl.title}</span>
                <span className="hidden text-[10px] font-semibold text-text-muted sm:inline">
                  · {tpl.subtitle}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Main 2-Column Workspace: Left = Priority Commission Queue, Right = Recent & Store Files */}
      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] xl:grid-rows-[minmax(0,1fr)]">
        {/* Left Column: Commission To-do Queue sorted by Urgency + SLA */}
        <section className="neo-box-no-hover flex min-h-0 flex-col bg-white">
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-black px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="mr-1 text-xs font-black uppercase tracking-wider text-black">
                Commission cần làm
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
                    className={`cursor-pointer border border-black px-2 py-0.5 text-[10px] uppercase transition ${
                      active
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
                    ? "Không có commission gấp"
                    : "Không có việc tồn đọng"}
                </p>
                <p className="text-[11px] font-medium text-text-muted">
                  Commission mới được staff phân công sẽ hiện tại đây theo độ ưu tiên SLA.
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
                        className={`group flex items-center gap-2.5 px-3.5 py-2.5 transition hover:bg-[#eef8f0] ${
                          item.isSlaOverdue ? "bg-red-50/50" : ""
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black font-mono text-[10px] font-black text-black ${
                            urgent ? "bg-[#fee2e2]" : "bg-primary"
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
                                className={`inline-flex shrink-0 items-center gap-0.5 border border-black px-1.5 py-0.2 text-[9px] font-black uppercase tabular-nums ${
                                  sla.tone === "danger"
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
                        </span>

                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <span
                            className={`border border-black px-1.5 py-0.5 text-[9px] font-black uppercase text-black ${
                              item.status === "INTERNAL_REVISION_REQUIRED"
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

        {/* Right Column: Store Characters & Recent Studio Files */}
        <section className="neo-box-no-hover flex min-h-0 flex-col bg-white">
          {/* Toolbar: Tabs + Inline Search */}
          <div className="flex shrink-0 flex-col gap-2 border-b-2 border-black p-3 sm:flex-row sm:items-center sm:justify-between">
            <div role="tablist" aria-label="Lọc file nhân vật" className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: "RECENT" as const, label: "Gần đây" },
                  {
                    key: "DRAFT" as const,
                    label: draftCount > 0 ? `Nháp (${draftCount})` : "Nháp",
                  },
                  { key: "STORE" as const, label: "Bán Store" },
                  { key: "COMMISSION" as const, label: "Commission" },
                ] as const
              ).map((tab) => {
                const active = fileTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(tab.key)}
                    className={`cursor-pointer border-2 border-black px-2 py-1 text-[10px] uppercase transition-transform hover:-translate-y-0.5 ${
                      active
                        ? "bg-primary font-black text-black shadow-[2px_2px_0_0_#000]"
                        : "bg-white font-bold text-black hover:bg-gray-50"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative min-w-[160px] sm:w-48">
              <Search
                size={13}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-black"
              />
              <input
                type="text"
                value={fileSearch}
                onChange={(e) => setFileSearch(e.target.value)}
                placeholder="Tìm nhanh nhân vật..."
                aria-label="Tìm nhanh tên file nhân vật"
                className="w-full border-2 border-black bg-white py-1 pl-8 pr-2.5 text-xs font-semibold text-black placeholder:font-normal placeholder:text-gray-400 focus:shadow-[2px_2px_0_0_#000] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="m-3 flex items-center gap-2 border-2 border-black bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
              <AlertCircle size={14} /> {error}
            </p>
          )}

          {/* Table Header */}
          <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-black/15 bg-[#f7fbf8] px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-text-muted sm:grid-cols-[minmax(0,1fr)_130px_115px]">
            <span>Nhân vật</span>
            <span className="hidden sm:block">Tiến độ</span>
            <span className="text-right">Thao tác / Cập nhật</span>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            {loading ? (
              <div className="divide-y divide-gray-200">
                {Array.from({ length: rowLimit }).map((_, idx) => (
                  <div key={idx} className="flex items-center gap-3 px-3.5 py-2.5">
                    <div className="h-9 w-9 shrink-0 animate-pulse border border-black bg-gray-200" />
                    <div className="flex-1 space-y-1">
                      <div className="h-3 w-40 animate-pulse bg-gray-200" />
                      <div className="h-2.5 w-24 animate-pulse bg-gray-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleFiles.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-1.5 p-8 text-center">
                <Palette size={24} className="text-black/40" />
                <p className="text-xs font-black uppercase text-black">
                  Chưa có bản vẽ phù hợp trong mục này
                </p>
                <p className="text-[11px] font-medium text-text-muted">
                  Chọn một cỡ bản vẽ ở thanh tạo nhanh phía trên để bắt đầu vẽ trên Studio.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-200">
                {visibleFiles.map(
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
                        className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-2 transition hover:bg-[#eef8f0] sm:grid-cols-[minmax(0,1fr)_130px_115px]"
                      >
                        <button
                          type="button"
                          onClick={() => router.push(studioPath(char.characterId))}
                          className="flex min-w-0 cursor-pointer items-center gap-2.5 text-left"
                        >
                          <div className="h-9 w-9 shrink-0 overflow-hidden border-2 border-black bg-[#090d14]">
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
                                ? `Comm #${commissionId}`
                                : "Commission"}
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
                              onClick={() => router.push(studioPath(char.characterId))}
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

          {/* Footer Paging */}
          <div className="mt-auto flex shrink-0 items-center justify-between gap-2 border-t-2 border-black bg-[#f7fbf8] px-3.5 py-2 text-[11px]">
            <span className="font-bold text-black">
              {meta.totalElements > 0
                ? `${recentRangeStart}–${recentRangeEnd} / ${meta.totalElements} · `
                : ""}
              Trang <strong className="font-mono">{meta.page + 1}</strong> / {recentTotalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={loading || !meta.hasPrevious}
                onClick={() => setPage(Math.max(0, page - 1))}
                className="btn-secondary inline-flex items-center gap-0.5 px-2 py-0.5 text-[11px] font-black uppercase disabled:opacity-40"
              >
                <ChevronLeft size={12} /> Trước
              </button>
              <button
                type="button"
                disabled={loading || !meta.hasNext}
                onClick={() => setPage(page + 1)}
                className="btn-secondary inline-flex items-center gap-0.5 px-2 py-0.5 text-[11px] font-black uppercase disabled:opacity-40"
              >
                Sau <ChevronRight size={12} />
              </button>
            </div>
          </div>
        </section>
      </div>

      {createPresetSize && (
        <CreateCharacterModal
          defaultMatrixSize={createPresetSize}
          onClose={() => setCreatePresetSize(null)}
          onCreated={(created) => {
            setCreatePresetSize(null);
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
    <DesignerCharactersProvider pageSize={rowLimit} ready={ready}>
      <DashboardContent rowLimit={rowLimit} ready={ready} />
    </DesignerCharactersProvider>
  );
}
