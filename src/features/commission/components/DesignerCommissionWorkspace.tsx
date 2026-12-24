"use client";

import { commissionSlaLabels } from "../deadline";
import { formatCommissionDate as formatDeadline } from "../config/statusMeta";
import { fetchCommissionCharactersCached, fetchCharacterVersionsCached } from "@/features/designer/designer-characters-cache";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Grid,
  History,
  Layers,
  Loader2,
  Palette,
  Plus,
  RefreshCw,
  Send,
} from "lucide-react";
import "@/styles/transitions.css";
import { getApiErrorMessage } from "@/lib/api/auth";
import {
  formatDesignerApiError,
  type CharacterVersionItem,
  type DesignerCharacterItem,
} from "@/lib/api/designerCharacters";
import { sortVersionsNewestFirst } from "@/features/designer/context/DesignerCharactersContext";
import { useAdaptiveGridLayout } from "@/features/designer/hooks/useResponsiveGrid";
import {
  createCommissionCharacter, findCommissionCharacter, linkedCommissionId, studioMatrixSize,
} from "@/features/designer/commission-link";
import { hasStudioDraft } from "@/features/designer/studio-draft";
import { commissionErrorMessage, isRequestCancelled } from "../errors";
import CommissionPagination from "./CommissionPagination";
import CommissionRevisionTimeline from "./CommissionRevisionTimeline";
import DesignerCommissionModal from "./DesignerCommissionModal";
import {
  CustomerBriefSpecs,
  DESIGNER_DRAFTABLE,
  DETAIL_POLL_MS,
  SUBMISSION_LABELS,
  StatusChip,
  TERMINAL_STATUSES,
  formatCommissionDate,
  isHttpUrl,
  latestBy,
  statusMeta,
  submitCommissionDraftVersion,
  CustomerCopyLink,
  VersionArtwork,
} from "./designer-commission-shared";
import {
  getCommissionQueue, getManagementCommission,
  type CommissionManagementDetail, type CommissionQueueItem, type CommissionSubmissionItem,
} from "../services/management-commission.api";
import { scheduleVisiblePoll } from "@/lib/polling";
import { ROUTES, studioPath } from "@/config/routes";

export { DESIGNER_DRAFTABLE };

// Neo-Brutalist style (synced with Customer / Manager)
const shell = "neo-box-no-hover bg-white";
const primaryBtn = "btn-primary inline-flex min-h-11 items-center justify-center gap-2 text-xs font-black uppercase";
const secondaryBtn = "btn-secondary inline-flex min-h-11 items-center justify-center gap-2 text-xs font-black uppercase";

function SkeletonGrid({
  count = 8,
  rows = 2,
  columns = 4,
  isViewportLocked = true,
}: {
  count?: number;
  rows?: number;
  columns?: number;
  isViewportLocked?: boolean;
}) {
  return (
    <div
      className="t-skel-skeleton is-pulsing grid min-h-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      style={{
        "--pulse-count": "infinite",
        ...(isViewportLocked && columns >= 2
          ? { gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }
          : {}),
      } as CSSProperties}
      aria-busy="true"
    >
      <span className="sr-only" role="status">Đang tải…</span>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={`${shell} flex h-full min-h-0 flex-col overflow-hidden`} aria-hidden="true">
          <div className="min-h-[112px] flex-1 border-b-2 border-black bg-gray-200" />
          <div className="shrink-0 space-y-2 p-2.5"><div className="h-3.5 w-3/4 bg-gray-200" /><div className="h-3 w-1/2 bg-gray-100" /></div>
        </div>
      ))}
    </div>
  );
}

function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="neo-box-no-hover flex flex-wrap items-center gap-3 border-l-8 border-l-red-600 bg-red-50 p-4 text-sm font-bold text-red-700">
      <AlertTriangle size={16} className="shrink-0" /> <span className="flex-1">{message}</span>
      {onRetry && <button type="button" onClick={onRetry} className="btn-secondary min-h-11 text-xs font-black uppercase">Thử lại</button>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// /designer/commissions — bảng commission được phân công
// ---------------------------------------------------------------------------

const TABS: { key: string; label: string; statuses?: string[] }[] = [
  { key: "todo", label: "Cần làm", statuses: ["IN_PROGRESS", "INTERNAL_REVISION_REQUIRED", "AWAITING_ESTIMATE"] },
  { key: "review", label: "Chờ duyệt nội bộ", statuses: ["INTERNAL_REVIEW"] },
  { key: "customer", label: "Phía khách", statuses: ["PREVIEW_DELIVERED", "AWAITING_EXTRA_PAYMENT"] },
  { key: "done", label: "Đã xong", statuses: ["COMPLETED", "CANCELLED"] },
  { key: "all", label: "Tất cả" },
];

export function DesignerCommissionBoard() {
  const router = useRouter();
  const { columns, rows, pageSize, ready, isViewportLocked } = useAdaptiveGridLayout({
    estimatedRowHeight: 248,
    chromeHeight: 320,
    maxRows: 3,
  });
  const [items, setItems] = useState<CommissionQueueItem[]>();
  const [characters, setCharacters] = useState<Map<number, DesignerCharacterItem>>(new Map());
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("todo");
  const [revision, setRevision] = useState(0);
  const [activeModalCommission, setActiveModalCommission] = useState<CommissionQueueItem | null>(null);
  const [creatingId, setCreatingId] = useState<number | null>(null);
  const [quickStartError, setQuickStartError] = useState("");

  const currentTab = TABS.find((entry) => entry.key === tab) ?? TABS[0];

  useEffect(() => {
    if (!ready) return;
    let active = true;
    const cancelers: Array<() => void> = [];
    setLoading(true);
    setError("");

    const statuses = currentTab.statuses;

    if (!statuses || statuses.length === 1) {
      const req = getCommissionQueue({
        page,
        size: pageSize,
        assigned: true,
        status: statuses?.[0],
      });
      cancelers.push(() => req.cancel());
      req
        .then(({ data, meta }) => {
          if (!active) return;
          const total = meta?.totalElements ?? data.length;
          const pages = Math.max(1, meta?.totalPages ?? Math.ceil(total / pageSize));
          if (page > 0 && page >= pages) {
            setPage(Math.max(0, pages - 1));
            return;
          }
          setItems(data);
          setTotalElements(total);
          setTotalPages(pages);
        })
        .catch((failure) => {
          if (active && !isRequestCancelled(failure)) {
            setError(getApiErrorMessage(failure, "Không tải được danh sách yêu cầu thiết kế."));
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      // Multi-status tab: fetch only up to the needed slice for the current page per status
      const neededWindow = Math.min(100, (page + 1) * pageSize);
      const reqs = statuses.map((status) =>
        getCommissionQueue({
          page: 0,
          size: neededWindow,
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
          let sumElements = 0;
          const merged: CommissionQueueItem[] = [];
          for (const res of responses) {
            sumElements += res.meta?.totalElements ?? res.data.length;
            merged.push(...res.data);
          }
          merged.sort((a, b) => {
            const ta = new Date(a.updatedAt ?? a.createdAt ?? 0).getTime();
            const tb = new Date(b.updatedAt ?? b.createdAt ?? 0).getTime();
            return tb - ta || b.commissionId - a.commissionId;
          });
          const pages = Math.max(1, Math.ceil(sumElements / pageSize));
          if (page > 0 && page >= pages) {
            setPage(Math.max(0, pages - 1));
            return;
          }
          setItems(merged.slice(page * pageSize, (page + 1) * pageSize));
          setTotalElements(sumElements);
          setTotalPages(pages);
        })
        .catch((failure) => {
          if (active && !isRequestCancelled(failure)) {
            setError(getApiErrorMessage(failure, "Không tải được danh sách yêu cầu thiết kế."));
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
      for (const cancel of cancelers) cancel();
    };
  }, [ready, page, pageSize, tab, currentTab.statuses, revision]);

  // Ảnh version hiện hành chỉ cho các thẻ commission đang hiển thị trên trang hiện tại
  useEffect(() => {
    if (!items || items.length === 0) {
      setCharacters(new Map());
      return;
    }
    let active = true;
    // Một request (danh sách COMMISSION đã cache) thay vì một request cho mỗi thẻ commission đang hiển thị.
    fetchCommissionCharactersCached()
      .catch(() => [] as DesignerCharacterItem[])
      .then((list) => {
        if (!active) return;
        const map = new Map<number, DesignerCharacterItem>();
        for (const entry of items) {
          const char = list.find((item) =>
            (item.commissionId ?? linkedCommissionId(item.description)) === entry.commissionId);
          if (char) map.set(entry.commissionId, char);
        }
        setCharacters(map);
      });
    return () => {
      active = false;
    };
  }, [items]);

  const visible = items ?? [];
  const safePage = Math.min(page, totalPages - 1);
  const rangeStart = totalElements === 0 ? 0 : safePage * pageSize + 1;
  const rangeEnd =
    totalElements === 0 ? 0 : Math.min(totalElements, rangeStart + Math.max(visible.length, 1) - 1);

  const handleTabChange = (nextTab: string) => {
    setItems(undefined);
    setTab(nextTab);
    setPage(0);
  };

  const refresh = () => {
    setItems(undefined);
    setPage(0);
    setQuickStartError("");
    setRevision((value) => value + 1);
  };

  const handleQuickStartDraw = async (item: CommissionQueueItem) => {
    if (creatingId !== null) return;
    setCreatingId(item.commissionId);
    setQuickStartError("");
    try {
      const { data: commDetail } = await getManagementCommission(item.commissionId);
      const created = await createCommissionCharacter(commDetail);
      router.push(studioPath(created.characterId));
    } catch (failure) {
      setQuickStartError(
        formatDesignerApiError(
          failure,
          `Không thể khởi tạo tệp vẽ cho yêu cầu #${item.commissionId}.`,
        ),
      );
      setCreatingId(null);
    }
  };

  return (
    <div className="manager-neo-dashboard viewport-lock-xl flex w-full flex-col gap-3 font-sans text-black">
      {/* 3-Tier Workspace Header & Toolbar */}
      <header className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
            Yêu cầu thiết kế được giao
          </h1>
          <p className="mt-0.5 text-xs text-black/75 sm:text-sm">
            Theo dõi yêu cầu được phân công, vẽ trong trình vẽ điểm ảnh và tải bản nháp gửi nhân viên duyệt.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="btn-primary inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2 text-xs font-black"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Làm mới
        </button>
      </header>

      {/* Status Filter Bar */}
      <div className="neo-box-no-hover flex shrink-0 flex-wrap items-center justify-between gap-2 bg-white px-3 py-2">
        <div role="tablist" aria-label="Lọc yêu cầu thiết kế" className="flex flex-wrap gap-1.5">
          {TABS.map((entry) => {
            const active = tab === entry.key;
            return (
              <button
                key={entry.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabChange(entry.key)}
                className={`cursor-pointer border-2 border-black px-2.5 py-1 text-xs uppercase transition-transform hover:-translate-y-0.5 ${
                  active
                    ? "bg-primary font-black text-black shadow-[2px_2px_0_0_#000]"
                    : "bg-white font-bold text-black hover:bg-gray-50"
                }`}
              >
                {entry.label}
                {active && !loading && (
                  <span className="ml-1.5 border border-black bg-white px-1.5 py-0.5 font-mono text-[10px] text-black">
                    {totalElements}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {error && <ErrorBox message={error} onRetry={refresh} />}
      {quickStartError && <ErrorBox message={quickStartError} onRetry={() => setQuickStartError("")} />}

      {loading ? <SkeletonGrid count={pageSize} rows={rows} columns={columns} isViewportLocked={isViewportLocked} /> : visible.length === 0 ? (
        <div className="neo-box-no-hover flex min-h-0 flex-1 flex-col items-center justify-center bg-white p-8 text-center">
          <h2 className="text-base font-black uppercase text-black">{tab === "todo" ? "Không có yêu cầu thiết kế nào cần làm" : "Chưa có yêu cầu thiết kế ở mục này"}</h2>
          <p className="mx-auto mt-1 max-w-md text-xs font-medium text-text-muted">Yêu cầu thiết kế mới được phân công sẽ xuất hiện ở mục “Cần làm”.</p>
          {tab !== "all" && <button type="button" onClick={() => handleTabChange("all")} className={`${secondaryBtn} mt-4`}>Xem tất cả</button>}
        </div>
      ) : (
        <ul
          className="grid min-h-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          style={
            isViewportLocked && columns >= 2
              ? { gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }
              : undefined
          }
        >
          {visible.map((item) => {
            const character = characters.get(item.commissionId);
            const preview = character?.currentVersion?.previewGifUrl;
            const todo = DESIGNER_DRAFTABLE.has(item.status);
            const hasDraft = character ? hasStudioDraft(character.characterId) : false;
            const hasSavedVersion = Boolean(character && character.totalVersions > 0);
            const isCreatingThis = creatingId === item.commissionId;

            return (
              <li key={item.commissionId} className="h-full min-h-0">
                <div
                  className={`neo-box-no-hover group flex h-full min-h-0 flex-col overflow-hidden bg-white transition hover:-translate-y-0.5 ${todo ? "border-l-8 border-l-amber-400" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveModalCommission(item)}
                    className="relative min-h-[92px] w-full flex-1 cursor-pointer overflow-hidden border-b-2 border-black bg-[#090d14] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                    title="Mở cửa sổ xem phiên bản & nộp duyệt nội bộ"
                  >
                    {isHttpUrl(preview) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={preview} alt={`Phiên bản hiện hành của ${item.title}`} loading="lazy"
                        className="h-full w-full object-contain [image-rendering:pixelated] transition-transform group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-1 text-slate-400">
                        <Palette size={22} className="opacity-60" />
                        <span className="text-[11px] font-bold">
                          {character
                            ? hasDraft
                              ? "Đang có bản nháp vẽ dở"
                              : "Nhân vật chưa có phiên bản"
                            : "Chưa tạo nhân vật"}
                        </span>
                      </div>
                    )}
                    {item.targetMatrixDimensions && (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 border border-black bg-white px-1.5 py-0.5 font-mono text-[10px] font-black text-black shadow-[2px_2px_0_0_#000]">
                        <Grid size={10} /> {item.targetMatrixDimensions}
                      </span>
                    )}
                    <span className="absolute right-2 top-2 shadow-[2px_2px_0_0_#000]"><StatusChip status={item.status} /></span>
                    {hasDraft && (
                      <span className="absolute bottom-2 left-2 border border-black bg-amber-300 px-1.5 py-0.5 text-[9px] font-black uppercase text-black shadow-[2px_2px_0_0_#000]">
                        Bản nháp vẽ dở
                      </span>
                    )}
                  </button>

                  <div className="flex shrink-0 flex-col justify-between p-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveModalCommission(item)}
                      className="w-full cursor-pointer text-left focus-visible:outline-none"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="line-clamp-1 pt-0.5 text-xs font-black uppercase leading-normal text-black group-hover:underline">{item.title}</h2>
                        <span className="shrink-0 font-mono text-[10px] font-bold text-text-muted">#{item.commissionId}</span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] font-medium text-text-muted">
                        <span className="truncate">{item.customerName ? `Khách: ${item.customerName}` : "—"}</span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-black text-black">
                          <Layers size={11} /> {character ? `${character.totalVersions} bản` : "0 bản"}
                        </span>
                      </div>
                    </button>

                    <div className="mt-2 grid grid-cols-2 gap-1.5 border-t-2 border-dashed border-gray-200 pt-2">
                      {character ? (
                        <Link
                          href={studioPath(character.characterId)}
                          className="btn-secondary inline-flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-black uppercase"
                          title={hasDraft || !hasSavedVersion ? "Mở trình vẽ để vẽ tiếp bản đang làm" : "Mở trình vẽ để chỉnh sửa bản vẽ"}
                        >
                          <Palette size={11} />
                          {hasDraft || !hasSavedVersion ? "Tiếp tục vẽ" : "Chỉnh sửa"}
                        </Link>
                      ) : todo ? (
                        <button
                          type="button"
                          onClick={() => void handleQuickStartDraw(item)}
                          disabled={isCreatingThis}
                          className="btn-secondary inline-flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-black uppercase disabled:opacity-60"
                          title="Tạo tệp nhân vật và mở ngay trình vẽ điểm ảnh"
                        >
                          {isCreatingThis ? <Loader2 size={11} className="animate-spin" /> : <Palette size={11} />}
                          {isCreatingThis ? "Đang tạo…" : "Bắt đầu vẽ"}
                        </button>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => setActiveModalCommission(item)}
                        className={`${
                          todo && hasSavedVersion
                            ? "btn-primary"
                            : todo
                              ? "border-2 border-black bg-amber-200 px-2 py-1 text-black hover:bg-amber-300"
                              : "btn-secondary"
                        } ${!character && !todo ? "col-span-2" : ""} inline-flex cursor-pointer items-center justify-center gap-1 px-2 py-1 text-[10px] font-black uppercase`}
                        title="Mở cửa sổ xem phiên bản & nộp duyệt nội bộ cho nhân viên"
                      >
                        {todo && hasSavedVersion ? (
                          <>
                            <Send size={11} /> Nộp duyệt nội bộ
                          </>
                        ) : todo ? (
                          <>
                            <Layers size={11} /> Phiên bản &amp; Nộp
                          </>
                        ) : (
                          <>Xem chi tiết</>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <CommissionPagination
        page={safePage}
        size={pageSize}
        totalElements={totalElements}
        totalPages={totalPages}
        onPageChange={setPage}
        className="mt-auto shrink-0"
      />

      {activeModalCommission && (
        <DesignerCommissionModal
          commissionId={activeModalCommission.commissionId}
          initialTitle={activeModalCommission.title}
          initialStatus={activeModalCommission.status}
          initialMatrix={activeModalCommission.targetMatrixDimensions}
          onClose={() => setActiveModalCommission(null)}
          onSubmitted={refresh}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// /designer/commissions/[id] — workspace: character, version, nộp
// ---------------------------------------------------------------------------

function SuccessCheck() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.setAttribute("data-state", "out");
    void el.offsetWidth;
    el.setAttribute("data-state", "in");
  }, []);
  return (
    <span ref={ref} className="t-success-check text-studio-link" data-state="out" aria-hidden="true">
      <svg viewBox="0 0 48 48" width="40" height="40" fill="none">
        <circle cx="24" cy="24" r="22" fill="#e9f5ed" />
        <path d="M14 25l7 7 13-14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function DesignerCommissionOverview({ commissionId }: { commissionId: number }) {
  const router = useRouter();
  const [detail, setDetail] = useState<CommissionManagementDetail>();
  const [detailError, setDetailError] = useState("");
  const [character, setCharacter] = useState<DesignerCharacterItem | null>();
  const [commissionCharacters, setCommissionCharacters] = useState<DesignerCharacterItem[]>([]);
  const [versions, setVersions] = useState<CharacterVersionItem[]>();
  const [characterError, setCharacterError] = useState("");
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState<number>();
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState<{ versionNumber: number; draftVersion: number }>();
  const [revision, setRevision] = useState(0);
  const submitLock = useRef(false);

  const reload = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    let cancelPoll: (() => void) | undefined;
    let query: ReturnType<typeof getManagementCommission>;
    let latestStatus: string | undefined;
    function refresh() {
      query = getManagementCommission(commissionId);
      query.then(({ data }) => { latestStatus = data.status; if (active) { setDetail(data); setDetailError(""); } })
        .catch((failure) => { if (active) setDetailError(getApiErrorMessage(failure, "Không tải được yêu cầu thiết kế.")); })
        .finally(() => {
          // Theo dõi duyệt/chỉnh sửa từ staff khi commission còn đang chạy; đã kết thúc thì không poll nữa.
          if (active && !TERMINAL_STATUSES.has(latestStatus ?? "")) cancelPoll = scheduleVisiblePoll(refresh, DETAIL_POLL_MS);
        });
    }
    refresh();
    return () => { active = false; cancelPoll?.(); query?.cancel(); };
  }, [commissionId, revision]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [{ items: commissionList }, linked] = await Promise.all([
          // Cùng một request (cache) với findCommissionCharacter — trước đây gọi 2 lần giống hệt nhau.
          fetchCommissionCharactersCached({ force: revision > 0 }).then((items) => ({ items })).catch(() => ({ items: [] as DesignerCharacterItem[] })),
          findCommissionCharacter(commissionId),
        ]);
        if (!active) return;
        const selectable = commissionList.filter((item) => {
          const itemCommId = item.commissionId ?? linkedCommissionId(item.description);
          return item.characterType === "COMMISSION" && (itemCommId === undefined || itemCommId === null || itemCommId === commissionId);
        });
        setCommissionCharacters(selectable);
        const found = linked ?? selectable.find((item) => item.commissionId === commissionId) ?? null;
        setCharacter(found);
        const list = found ? sortVersionsNewestFirst(await fetchCharacterVersionsCached(found.characterId)) : [];
        if (!active) return;
        setVersions(list);
        if (list.length > 0) {
          setSelectedId((prev) => (prev && list.some((v) => v.versionId === prev) ? prev : list[0].versionId));
        } else {
          setSelectedId(undefined);
        }
        setCharacterError("");
      } catch (failure) {
        if (active) setCharacterError(formatDesignerApiError(failure, "Không tải được nhân vật của yêu cầu thiết kế."));
      }
    })();
    return () => { active = false; };
  }, [commissionId, revision]);

  const handleSelectCommissionCharacter = async (nextCharacterId: number) => {
    const picked = commissionCharacters.find((item) => item.characterId === nextCharacterId);
    if (!picked) return;
    setCharacter(picked);
    setSelectedId(undefined);
    try {
      const list = sortVersionsNewestFirst(await fetchCharacterVersionsCached(picked.characterId));
      setVersions(list);
      setSelectedId(list[0]?.versionId);
      setCharacterError("");
    } catch (failure) {
      setCharacterError(formatDesignerApiError(failure, "Không tải được phiên bản của nhân vật đã chọn."));
    }
  };

  if (!detail) {
    return detailError ? (
      <div className="manager-neo-dashboard space-y-4 font-sans text-black">
        <Link href={ROUTES.designer.commissions} className={secondaryBtn}><ArrowLeft size={15} /> Yêu cầu thiết kế được phân công</Link>
        <ErrorBox message={detailError} onRetry={reload} />
      </div>
    ) : (
      <div className="manager-neo-dashboard flex min-h-[320px] items-center justify-center gap-2 text-sm font-bold text-text-muted" role="status">
        <Loader2 size={18} className="animate-spin text-primary-ink" /> Đang tải yêu cầu thiết kế…
      </div>
    );
  }

  const meta = statusMeta(detail.status);
  const draftable = DESIGNER_DRAFTABLE.has(detail.status);
  const submissions = detail.submissions ?? [];
  const rejected = detail.status === "INTERNAL_REVISION_REQUIRED" ? latestBy(submissions, (item) => item.status === "STAFF_REJECTED") : undefined;
  const submittedUrls = new Map(submissions.map((item) => [item.imageUrl, item.versionNumber]));
  const selected = versions?.find((item) => item.versionId === selectedId) ?? versions?.[0];
  const latestVersion = versions?.[0];
  const nextVersionNumber = (latestVersion?.versionNumber ?? 0) + 1;
  const hasDraft = character ? hasStudioDraft(character.characterId) : false;
  const studioHref = character ? studioPath(character.characterId) : undefined;
  const newVersionHref = studioHref ? `${studioHref}?newVersion=1` : undefined;
  const matrix = studioMatrixSize(detail.targetMatrixDimensions);

  const createCharacter = async () => {
    if (creating) return;
    setCreating(true);
    setCharacterError("");
    try {
      const created = await createCommissionCharacter(detail);
      router.push(studioPath(created.characterId));
    } catch (failure) {
      setCharacterError(formatDesignerApiError(failure, "Không tạo được nhân vật cho yêu cầu thiết kế."));
      setCreating(false);
    }
  };

  const submit = async () => {
    if (!selected || submitLock.current) return;
    if (!character || character.characterType !== "COMMISSION") {
      setSubmitError("Chỉ được nộp bản vẽ từ phiên bản của nhân vật thuộc yêu cầu thiết kế.");
      return;
    }
    const designerNote = note.trim();
    if (designerNote.length > 2000) return setSubmitError("Ghi chú tối đa 2000 ký tự.");
    submitLock.current = true;
    setSubmitting(true);
    setSubmitError("");
    try {
      const result = await submitCommissionDraftVersion({
        commissionId: detail.commissionId,
        version: selected,
        designerNote,
      });
      setSubmitted(result);
      setNote("");
      reload();
    } catch (failure) {
      setSubmitError(commissionErrorMessage(failure, "Không nộp được phiên bản này."));
      reload();
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="manager-neo-dashboard space-y-5 pb-8 font-sans text-black">
      <Link href={ROUTES.designer.commissions} className="inline-flex min-h-9 items-center gap-1.5 text-xs font-black uppercase text-black hover:underline">
        <ArrowLeft size={15} /> Yêu cầu thiết kế được phân công
      </Link>

      <header className={`${shell} flex flex-wrap items-start justify-between gap-4 p-5`}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 border border-black bg-primary px-2.5 py-0.5 text-[11px] font-black uppercase text-black shadow-[1px_1px_0_0_#000]">
              <ClipboardList size={12} /> Yêu cầu thiết kế #{detail.commissionId}
            </span>
            <StatusChip status={detail.status} />
            {detail.targetMatrixDimensions && (
              <span className="inline-flex items-center gap-1 border border-black bg-white px-2 py-0.5 font-mono text-[11px] font-black text-black">
                <Grid size={11} /> {detail.targetMatrixDimensions}
              </span>
            )}
          </div>
          <h1 className="mt-2.5 break-words text-xl font-black uppercase tracking-tight text-black">
            {detail.title}
          </h1>
          <p className="mt-1 text-xs font-medium text-text-muted">{meta.hint}</p>
        </div>
        {(detail.assignedStaffName || formatCommissionDate(detail.slaDueAt)) && (
          <dl className="grid shrink-0 grid-cols-[auto_auto] gap-x-5 gap-y-1.5 border-2 border-black bg-[#f7fbf8] px-3.5 py-2.5 text-xs">
            {detail.assignedStaffName && (
              <>
                <dt className="font-bold text-text-muted">Người phụ trách</dt>
                <dd className="text-right font-black text-black">{detail.assignedStaffName}</dd>
              </>
            )}
            {formatCommissionDate(detail.slaDueAt) && (
              <>
                <dt className="font-bold text-text-muted">{commissionSlaLabels(detail.status).deadline}</dt>
                <dd className="text-right font-mono font-black text-black">{formatDeadline(detail.slaDueAt, true)}</dd>
              </>
            )}
          </dl>
        )}
      </header>

      {rejected?.staffReviewNote && (
        <section className="neo-box-no-hover border-l-8 border-l-amber-500 bg-amber-50 p-4 text-black">
          <p className="flex items-center gap-2 text-sm font-black uppercase">
            <AlertTriangle size={16} /> Yêu cầu chỉnh sửa bản nộp #{rejected.versionNumber}
            {rejected.reviewerStaffName ? ` · ${rejected.reviewerStaffName}` : ""}
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm font-medium">{rejected.staffReviewNote}</p>
        </section>
      )}

      {submitted && (
        <section role="status" className="neo-box-no-hover flex items-center gap-4 border-l-8 border-l-[#2d6a4f] bg-[#eef8f0] p-4 text-black">
          <SuccessCheck />
          <div className="text-sm">
            <p className="font-black">Đã nộp phiên bản v{submitted.versionNumber} để kiểm duyệt (bản nộp #{submitted.draftVersion}).</p>
            <p className="font-medium text-text-muted">Bản vẽ sẽ được gửi tới khách hàng hoặc trả về kèm ghi chú nếu cần chỉnh sửa.</p>
          </div>
        </section>
      )}

      <CommissionRevisionTimeline detail={detail} designer neo onChanged={reload} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className={`${shell} p-5`} aria-labelledby="character-heading">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-4">
            <div>
              <h2 id="character-heading" className="flex items-center gap-2 text-base font-black uppercase tracking-tight text-black">
                <Palette size={17} /> Nhân vật &amp; phiên bản
              </h2>
              <p className="text-xs font-medium text-text-muted">
                Vẽ trong trình vẽ, lưu phiên bản hoàn thiện rồi bấm <strong>Nộp duyệt nội bộ cho nhân viên</strong> bên dưới.
              </p>
            </div>
            {studioHref && (
              <div className="flex flex-wrap items-center gap-2">
                <Link href={studioHref} className={secondaryBtn}>
                  <Palette size={15} />
                  {hasDraft
                    ? "Tiếp tục vẽ bản nháp"
                    : latestVersion
                      ? `Chỉnh sửa v${latestVersion.versionNumber}`
                      : "Mở trình vẽ phiên bản 1"}
                </Link>
                {newVersionHref && versions && versions.length > 0 && (
                  <Link href={newVersionHref} className={primaryBtn}>
                    <Plus size={15} /> Tạo phiên bản mới (v{nextVersionNumber})
                  </Link>
                )}
              </div>
            )}
          </div>

          {characterError && <div className="mt-4"><ErrorBox message={characterError} onRetry={reload} /></div>}

          {character === undefined && !characterError ? (
            <div className="mt-4"><SkeletonGrid count={3} /></div>
          ) : character === null ? (
            <div className="mt-4 border-2 border-dashed border-black bg-[#f7fbf8] p-10 text-center">
              <h3 className="text-lg font-black uppercase text-black">Chưa có nhân vật cho yêu cầu thiết kế này</h3>
              <p className="mx-auto mt-1 max-w-md text-sm font-medium text-text-muted">
                Nhân vật mới sẽ mang tên yêu cầu thiết kế{matrix ? ` và khóa khổ ${matrix}` : ""}, dùng riêng để vẽ và nộp bản thiết kế này.
              </p>
              <button type="button" onClick={() => void createCharacter()} disabled={creating} className={`${primaryBtn} mt-5`}>
                {creating ? <Loader2 size={15} className="animate-spin" /> : <Palette size={15} />} {creating ? "Đang tạo…" : "Tạo nhân vật"}
              </button>
              {commissionCharacters.length > 0 && (
                <div className="mx-auto mt-4 max-w-sm border-t-2 border-black pt-4 text-left">
                  <label htmlFor="pick-commission-char" className="block text-xs font-black uppercase text-black">
                    Hoặc chọn nhân vật thiết kế sẵn có:
                  </label>
                  <select
                    id="pick-commission-char"
                    defaultValue=""
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val) void handleSelectCommissionCharacter(val);
                    }}
                    className="mt-1.5 w-full border-2 border-black bg-white px-3 py-2 text-xs font-bold text-black focus:shadow-[2px_2px_0_0_#000] focus:outline-none"
                  >
                    <option value="" disabled>-- Chọn nhân vật thiết kế --</option>
                    {commissionCharacters.map((c) => (
                      <option key={c.characterId} value={c.characterId}>
                        #{c.characterId} · {c.characterName} ({c.totalVersions} phiên bản)
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          ) : character && (
            <>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm">
                  <span className="font-black text-black">{character.characterName}</span>{" "}
                  <span className="font-mono text-xs text-text-muted">· {versions?.length ?? character.totalVersions} phiên bản</span>
                </p>
                {commissionCharacters.length > 1 && (
                  <select
                    aria-label="Chọn nhân vật thiết kế"
                    value={character.characterId}
                    onChange={(e) => void handleSelectCommissionCharacter(Number(e.target.value))}
                    className="border-2 border-black bg-white px-2.5 py-1 text-xs font-bold text-black focus:shadow-[2px_2px_0_0_#000] focus:outline-none"
                  >
                    {commissionCharacters.map((c) => (
                      <option key={c.characterId} value={c.characterId}>
                        #{c.characterId} · {c.characterName}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              {!versions ? <div className="mt-4"><SkeletonGrid count={3} /></div> : versions.length === 0 ? (
                <div className="mt-4 border-2 border-dashed border-black bg-[#f7fbf8] p-10 text-center">
                  <Layers size={32} className="mx-auto mb-3 text-black/40" />
                  <h3 className="font-black uppercase text-black">Nhân vật chưa có phiên bản nào</h3>
                  <p className="mx-auto mt-1 max-w-md text-sm font-medium text-text-muted">Mở trình vẽ, vẽ và bấm “Lưu phiên bản”. Phiên bản sẽ hiện ở đây để bạn chọn nộp.</p>
                  {studioHref && <Link href={studioHref} className={`${primaryBtn} mt-5`}><Palette size={15} /> Mở trình vẽ</Link>}
                </div>
              ) : (
                <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3" aria-label="Chọn phiên bản để nộp">
                  {versions.map((version) => {
                    const isSelected = version.versionId === selectedId;
                    const submittedAs = submittedUrls.get(version.previewGifUrl);
                    return (
                      <li key={version.versionId}>
                        <button type="button" aria-pressed={isSelected} disabled={!draftable}
                          onClick={() => { setSelectedId(version.versionId); setSubmitError(""); setSubmitted(undefined); }}
                          className={`group block w-full cursor-pointer overflow-hidden border-2 border-black bg-white text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-default ${isSelected
                            ? "bg-[#eef8f0] shadow-[4px_4px_0_0_#000]" : "hover:shadow-[3px_3px_0_0_#000]"}`}>
                          <div className="relative aspect-square border-b-2 border-black bg-[#090d14]">
                            {isHttpUrl(version.previewGifUrl) ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={version.previewGifUrl} alt={`Phiên bản v${version.versionNumber}`} loading="lazy"
                                className="h-full w-full object-contain p-2 [image-rendering:pixelated]" />
                            ) : <div className="flex h-full items-center justify-center text-xs text-slate-400">Không có ảnh</div>}
                            {isSelected && <span className="absolute right-2 top-2 border border-black bg-primary p-1 text-black shadow-[1px_1px_0_0_#000]"><CheckCircle2 size={15} /></span>}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 p-2.5 text-xs">
                            <span className="font-mono font-black text-black">v{version.versionNumber}</span>
                            {version.isCurrent && <span className="border border-black bg-primary px-1.5 text-[10px] font-black uppercase text-black">Hiện hành</span>}
                            {isSelected && draftable && (
                              <span className="border border-black bg-emerald-200 px-1.5 text-[10px] font-black uppercase text-black">Đang chọn nộp</span>
                            )}
                            {submittedAs !== undefined && <span className="border border-black bg-sky-200 px-1.5 text-[10px] font-black uppercase text-black">Đã nộp (#{submittedAs})</span>}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Khu vực nộp duyệt nội bộ cho Staff — luôn hiển thị cố định để Designer dễ tìm */}
              <div className="mt-5 space-y-3 border-2 border-black bg-[#eef8f0] p-4 shadow-[4px_4px_0_0_#000]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 font-black uppercase text-black">
                    <Send size={15} /> Nộp duyệt nội bộ cho nhân viên
                    {selected && draftable ? ` (đang chọn v${selected.versionNumber})` : ""}
                  </p>
                  {selected && submittedUrls.has(selected.previewGifUrl) && (
                    <span className="border border-black bg-amber-200 px-2 py-0.5 text-[10px] font-black uppercase text-black">
                      Đã từng nộp trước đó
                    </span>
                  )}
                </div>

                {!draftable ? (
                  <p className="border border-black bg-white px-3 py-2 text-xs font-bold text-black">
                    Chỉ nộp được khi yêu cầu thiết kế ở trạng thái “Cần thiết kế” hoặc “Cần chỉnh sửa”. Bạn vẫn có thể mở trình vẽ để vẽ và lưu phiên bản mới.
                  </p>
                ) : !selected ? (
                  <p className="border border-black bg-white px-3 py-2 text-xs font-medium text-black">
                    Hãy mở trình vẽ và bấm <strong>Lưu v1</strong> để mở khóa nút nộp duyệt nội bộ cho nhân viên.
                  </p>
                ) : (
                  <>
                    <div className="border-2 border-black bg-[#090d14] p-3">
                      <VersionArtwork version={selected} commissionId={detail.commissionId}
                        className="h-56 max-w-full object-contain [image-rendering:pixelated]" />
                    </div>
                    <p className="text-xs font-medium text-black">
                      Khi nộp, hệ thống gửi kèm một bản có watermark cho khách xem. Khách nhận bản gốc sau khi chấp nhận.
                    </p>
                    <div>
                      <label htmlFor="designer-note" className="mb-1 block text-xs font-black uppercase tracking-wider text-black">
                        Ghi chú gửi nhân viên (không bắt buộc)
                      </label>
                      <textarea id="designer-note" rows={3} maxLength={2000} value={note} disabled={submitting} onChange={(event) => setNote(event.target.value)}
                        placeholder="Ví dụ: đã tăng độ sáng viền neon và làm mượt vòng lặp theo ghi chú."
                        className="w-full border-2 border-black bg-white px-3 py-2 text-sm font-medium text-black focus:shadow-[2px_2px_0_0_#000] focus:outline-none" />
                    </div>
                  </>
                )}

                {submitError && <p role="alert" className="text-xs font-bold text-red-700">{submitError}</p>}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void submit()}
                    disabled={!draftable || !selected || submitting}
                    className={`${primaryBtn} disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                    {submitting
                      ? "Đang nộp…"
                      : selected
                        ? `Nộp duyệt nội bộ (v${selected.versionNumber})`
                        : "Nộp duyệt nội bộ cho nhân viên"}
                  </button>
                  {studioHref && draftable && !selected && (
                    <Link href={studioHref} className={secondaryBtn}>
                      <Palette size={15} /> Mở trình vẽ vẽ ngay
                    </Link>
                  )}
                </div>
              </div>
            </>
          )}
        </section>

        <aside className="space-y-5">
          <section className={`${shell} space-y-3 p-5`}>
            <h2 className="flex items-center gap-2 border-b-2 border-black pb-2.5 text-sm font-black uppercase tracking-wider text-black">
              <ClipboardList size={16} /> Yêu cầu của khách
            </h2>
            <CustomerBriefSpecs detail={detail} />
          </section>
          <SubmissionHistory submissions={submissions} />
        </aside>
      </div>
    </div>
  );
}

function SubmissionHistory({ submissions }: { submissions: CommissionSubmissionItem[] }) {
  const sorted = [...submissions].sort((a, b) => b.versionNumber - a.versionNumber);
  return (
    <section className={`${shell} p-5`}>
      <h2 className="mb-3 flex items-center gap-2 border-b-2 border-black pb-2.5 text-sm font-black uppercase tracking-wider text-black"><History size={16} /> Lịch sử bản nộp</h2>
      {sorted.length === 0 ? <p className="text-sm font-medium text-text-muted">Chưa nộp bản nào.</p> : (
        <ol className="space-y-3">
          {sorted.map((item) => (
            <li key={item.submissionId} className="flex gap-3 border-2 border-black bg-[#f7fbf8] p-3">
              {isHttpUrl(item.imageUrl) && (
                <a href={item.imageUrl} target="_blank" rel="noreferrer" className="shrink-0 border-2 border-black bg-[#090d14]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.imageUrl} alt={`Bản nộp #${item.versionNumber}`} loading="lazy" className="h-14 w-20 object-contain [image-rendering:pixelated]" />
                </a>
              )}
              <div className="min-w-0 text-sm">
                <p className="font-black text-black">Bản nộp #{item.versionNumber} · <span className="font-semibold text-text-muted">{SUBMISSION_LABELS[item.status] ?? item.status}</span></p>
                {item.designerNote && <p className="break-words text-xs font-medium text-text-muted">Ghi chú: {item.designerNote}</p>}
                {item.staffReviewNote && <p className="break-words text-xs font-bold text-amber-800">Ghi chú kiểm duyệt: {item.staffReviewNote}</p>}
                <CustomerCopyLink url={item.watermarkedImageUrl} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
