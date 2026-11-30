"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  ChevronDown,
  Copy,
  Cpu,
  Loader2,
  MousePointerClick,
  RefreshCw,
  Search,
  Upload,
  X,
} from "lucide-react";
import CommissionPagination from "@/features/commission/components/CommissionPagination";
import { useAdaptiveListRows } from "@/features/designer/hooks/useResponsiveGrid";
import {
  fetchFirmwareModels,
  fetchFirmwareReleases,
  firmwareErrorMessage,
  type DeprecateFirmwareResult,
  type FirmwareModel,
  type FirmwareRelease,
  type UploadFirmwareResult,
} from "@/lib/api/firmware";
import { formatBytes, formatDateTime } from "../binary";
import FirmwareStatusBadge from "./FirmwareStatusBadge";
import UploadFirmwareModal from "./UploadFirmwareModal";
import DeprecateFirmwareModal from "./DeprecateFirmwareModal";
import ModalPortal from "./ModalPortal";

type ModelStatusFilter = "ALL" | FirmwareModel["status"];
const MODEL_STATUS_FILTERS: Array<{ value: ModelStatusFilter; label: string }> = [
  { value: "ALL", label: "Tất cả" },
  { value: "ACTIVE", label: "Đang bán" },
  { value: "OUT_OF_STOCK", label: "Hết hàng" },
  { value: "DEPRECATED", label: "Ngừng bán" },
];
const MODEL_STATUS_LABELS: Record<FirmwareModel["status"], string> = {
  ACTIVE: "Đang bán",
  OUT_OF_STOCK: "Hết hàng",
  DEPRECATED: "Ngừng bán",
};

type Notice = { kind: "success" | "error"; text: string } | null;

/**
 * Firmware administration (/admin/firmware):
 * Equal 50/50 split (LED Models left, Release History right), equal full-viewport height on xl+,
 * Neo-Brutalist tokens, /hover-button row actions, and bottom-pinned /paging on both columns.
 */
export default function FirmwareReleasesPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedId = Number(searchParams.get("modelId")) || null;

  const [models, setModels] = useState<FirmwareModel[]>([]);
  const [modelsLoading, setModelsLoading] = useState(true);
  const [modelsError, setModelsError] = useState("");
  const [refreshSignal, setRefreshSignal] = useState(0);

  const loadModels = useCallback(async () => {
    setModelsLoading(true);
    setModelsError("");
    try {
      setModels(await fetchFirmwareModels());
    } catch (error) {
      setModels([]);
      setModelsError(firmwareErrorMessage(error, "Không thể tải danh sách mẫu LED."));
    } finally {
      setModelsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadModels();
  }, [loadModels]);

  const handleGlobalRefresh = () => {
    void loadModels();
    setRefreshSignal((n) => n + 1);
  };

  const selectModel = (modelId: number | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (modelId) params.set("modelId", String(modelId));
    else params.delete("modelId");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const selectedModel = models.find((model) => model.modelId === selectedId) ?? null;

  return (
    <div className="manager-neo-dashboard flex min-h-[calc(100dvh-114px)] w-full flex-col gap-3 font-sans text-black xl:h-[calc(100dvh-114px)] xl:overflow-hidden">
      {/* 3-Tier Workspace Header (single unified Làm mới button) */}
      <header className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-xs font-black uppercase tracking-widest text-primary-ink">
            Admin Workspace
          </p>
          <h1 className="mt-0.5 pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
            Quản lý firmware
          </h1>
          <p className="mt-0.5 text-xs text-black/75 sm:text-sm">
            Chọn một mẫu LED để phát hành, theo dõi và thu hồi firmware OTA của mẫu đó.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGlobalRefresh}
          disabled={modelsLoading}
          className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${modelsLoading ? "animate-spin" : ""}`} aria-hidden="true" />
          Làm mới
        </button>
      </header>

      {/* Equal 50/50 Split Grid filling 1 desktop viewport */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
        <div className={selectedModel ? "hidden min-h-0 flex-col lg:flex" : "flex min-h-0 flex-col"}>
          <ModelList
            models={models}
            loading={modelsLoading}
            error={modelsError}
            selectedId={selectedId}
            onSelect={selectModel}
            onRetry={() => void loadModels()}
          />
        </div>

        <div className={selectedModel ? "flex min-h-0 flex-col" : "hidden min-h-0 flex-col lg:flex"}>
          {selectedModel ? (
            <ModelReleases
              key={selectedModel.modelId}
              model={selectedModel}
              refreshSignal={refreshSignal}
              onBack={() => selectModel(null)}
              onReleasesChanged={() => void loadModels()}
            />
          ) : (
            <SelectModelPrompt missing={selectedId !== null && !modelsLoading && !modelsError} />
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Left column: searchable & paginated LED model list (50% width)
// ---------------------------------------------------------------------------

function ModelList({
  models,
  loading,
  error,
  selectedId,
  onSelect,
  onRetry,
}: {
  models: FirmwareModel[];
  loading: boolean;
  error: string;
  selectedId: number | null;
  onSelect: (modelId: number) => void;
  onRetry: () => void;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ModelStatusFilter>("ALL");
  const [page, setPage] = useState(0);

  const { rows: pageSize } = useAdaptiveListRows({
    estimatedRowHeight: 54,
    rowGap: 0,
    chromeHeight: 380,
    minRows: 4,
    maxRows: 10,
    defaultRows: 6,
  });

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return models
      .filter((model) => statusFilter === "ALL" || model.status === statusFilter)
      .filter((model) => !q || model.modelName.toLowerCase().includes(q) || String(model.modelId) === q)
      .sort((a, b) => a.modelName.localeCompare(b.modelName, "vi"));
  }, [models, query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));

  // Auto-jump to the page containing the URL-selected modelId (per /paging §3.2)
  useEffect(() => {
    if (!selectedId || visible.length === 0) return;
    const idx = visible.findIndex((m) => m.modelId === selectedId);
    if (idx >= 0) {
      const targetPage = Math.floor(idx / pageSize);
      setPage(targetPage);
    }
  }, [selectedId, visible, pageSize]);

  // Clamp out-of-range page when filter or resize changes
  useEffect(() => {
    if (page >= totalPages) setPage(Math.max(0, totalPages - 1));
  }, [page, totalPages]);

  const pagedModels = useMemo(
    () => visible.slice(page * pageSize, page * pageSize + pageSize),
    [visible, page, pageSize],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <section aria-label="Mẫu LED" className="neo-box-no-hover flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
        {/* Header + Search + Status Filter Tabs */}
        <div className="flex shrink-0 flex-col gap-2.5 border-b-2 border-black bg-[#f7fbf8] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-black">Danh mục mẫu LED</h2>
            <span className="border border-black bg-white px-2 py-0.5 font-mono text-[10px] font-black uppercase text-black tabular-nums">
              {visible.length}/{models.length} mẫu
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[160px] flex-1">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-black"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(0);
                }}
                placeholder="Tìm mẫu LED theo tên hoặc #ID…"
                aria-label="Tìm mẫu LED"
                className="w-full border-2 border-black bg-white py-1.5 pl-8 pr-2.5 text-xs font-bold text-black placeholder:font-medium placeholder:text-text-muted focus:outline-none"
              />
            </div>

            <div role="group" aria-label="Lọc theo trạng thái bán" className="flex flex-wrap gap-1">
              {MODEL_STATUS_FILTERS.map((filter) => {
                const active = statusFilter === filter.value;
                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => {
                      setStatusFilter(filter.value);
                      setPage(0);
                    }}
                    aria-pressed={active}
                    className={`cursor-pointer border-2 border-black px-2 py-1 text-[11px] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                      active
                        ? "bg-primary font-black text-black shadow-[2px_2px_0_0_#000]"
                        : "bg-white font-bold text-black hover:bg-primary/20"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* List Body */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {loading && models.length === 0 ? (
            <p className="flex items-center justify-center gap-2 p-8 text-xs font-bold text-text-muted">
              <Loader2 size={14} className="animate-spin text-primary-ink" /> Đang tải mẫu LED…
            </p>
          ) : error ? (
            <div className="flex flex-col items-center gap-2 p-6 text-center">
              <AlertCircle size={22} className="text-red-600" />
              <p className="text-xs font-bold text-red-700">{error}</p>
              <button type="button" onClick={onRetry} className="btn-secondary px-3 py-1.5 text-xs font-bold">
                Thử lại
              </button>
            </div>
          ) : pagedModels.length === 0 ? (
            <p className="p-8 text-center text-xs font-bold text-text-muted">
              {models.length === 0 ? "Chưa có mẫu LED nào." : "Không có mẫu LED khớp bộ lọc."}
            </p>
          ) : (
            <ul className="divide-y-2 divide-black/15">
              {pagedModels.map((model) => {
                const active = model.activeFirmware;
                const selected = model.modelId === selectedId;
                return (
                  <li key={model.modelId}>
                    <button
                      type="button"
                      onClick={() => onSelect(model.modelId)}
                      aria-current={selected ? "true" : undefined}
                      className={`flex w-full cursor-pointer items-center gap-3 px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black ${
                        selected ? "bg-primary/25" : "bg-white hover:bg-[#f3faf5]"
                      }`}
                    >
                      <span
                        className={`h-8 w-1.5 shrink-0 ${selected ? "bg-black" : "bg-transparent"}`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span
                          className="block truncate pt-0.5 text-sm font-black leading-normal text-black"
                          title={model.modelName}
                        >
                          {model.modelName}
                        </span>
                        <span className="text-[11px] font-bold text-text-muted">
                          #{model.modelId} · {MODEL_STATUS_LABELS[model.status]}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        {active ? (
                          <span className="inline-flex border border-black bg-primary px-2 py-0.5 font-mono text-xs font-black text-black">
                            v{active.version}
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 border border-black bg-[#fef08a] px-2 py-0.5 text-[11px] font-black text-black"
                            title="Chưa có bản đang phát hành"
                          >
                            <AlertTriangle size={11} aria-hidden="true" /> Chưa có
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Detached Bottom Pagination for Models */}
      <CommissionPagination
        page={page}
        size={pageSize}
        totalElements={visible.length}
        totalPages={totalPages}
        onPageChange={setPage}
        ariaLabel="Phân trang danh mục mẫu LED"
        disabled={loading}
        className="mt-auto shrink-0"
      />
    </div>
  );
}

function SelectModelPrompt({ missing }: { missing: boolean }) {
  return (
    <div className="neo-box-no-hover flex min-h-0 flex-1 flex-col items-center justify-center gap-2 bg-white p-10 text-center">
      <MousePointerClick size={30} className="text-black/40" />
      <p className="text-sm font-black uppercase text-black">
        {missing ? "Không tìm thấy mẫu LED này" : "Chọn một mẫu LED để xem và quản lý firmware"}
      </p>
      <p className="max-w-sm text-xs font-medium text-text-muted">
        Mỗi mẫu LED có lịch sử phát hành riêng và đúng một bản đang phát hành mà ứng dụng sẽ đề nghị khách cài.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right column: one model's release history (50% width, equal height)
// ---------------------------------------------------------------------------

function ModelReleases({
  model,
  refreshSignal,
  onBack,
  onReleasesChanged,
}: {
  model: FirmwareModel;
  refreshSignal: number;
  onBack: () => void;
  onReleasesChanged: () => void;
}) {
  const { rows: pageSize, ready: rowsReady } = useAdaptiveListRows({
    estimatedRowHeight: 46,
    rowGap: 0,
    chromeHeight: 430,
    minRows: 4,
    maxRows: 10,
    defaultRows: 6,
  });

  const [releases, setReleases] = useState<FirmwareRelease[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deprecating, setDeprecating] = useState<FirmwareRelease | null>(null);
  const active = model.activeFirmware;
  const [highestVersion, setHighestVersion] = useState<string | undefined>(undefined);

  const load = useCallback(async () => {
    if (!rowsReady) return;
    setLoading(true);
    setLoadError("");
    try {
      const [list, newest] = await Promise.all([
        fetchFirmwareReleases({ modelId: model.modelId, page, size: pageSize }),
        page === 0 ? null : fetchFirmwareReleases({ modelId: model.modelId, size: 1 }),
      ]);
      setReleases(list.items);
      setTotalPages(Math.max(1, list.totalPages));
      setTotalElements(list.totalElements);
      setHighestVersion((newest ?? list).items[0]?.version);
    } catch (error) {
      setLoadError(firmwareErrorMessage(error, "Không thể tải lịch sử firmware."));
      setReleases([]);
    } finally {
      setLoading(false);
    }
  }, [model.modelId, page, pageSize, rowsReady]);

  useEffect(() => {
    void load();
  }, [load, refreshSignal]);

  // Clamp page on resize
  useEffect(() => {
    if (page >= totalPages) setPage(Math.max(0, totalPages - 1));
  }, [page, totalPages]);

  const copyHash = async (release: FirmwareRelease) => {
    try {
      await navigator.clipboard.writeText(release.sha256);
      setCopiedId(release.firmwareId);
      setTimeout(() => setCopiedId((current) => (current === release.firmwareId ? null : current)), 1500);
    } catch {
      // clipboard unavailable
    }
  };

  const handleUploaded = (result: UploadFirmwareResult) => {
    setUploadOpen(false);
    setNotice({
      kind: "success",
      text: `Đã phát hành v${result.version}.${result.supersededFirmwareId ? " Bản phát hành trước chuyển thành bản cũ." : ""}`,
    });
    setPage(0);
    void load();
    onReleasesChanged();
  };

  const handleDeprecated = (result: DeprecateFirmwareResult) => {
    const wasActive = active?.firmwareId === result.deprecated.firmwareId;
    setDeprecating(null);
    const rollback = result.newActiveFirmware
      ? ` Mẫu quay về v${result.newActiveFirmware.version}.`
      : wasActive
        ? " Mẫu hiện không còn bản đang phát hành."
        : "";
    setNotice({ kind: "success", text: `Đã thu hồi v${result.deprecated.version}.${rollback}` });
    void load();
    onReleasesChanged();
  };

  return (
    <section aria-label={`Firmware của ${model.modelName}`} className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Selected Model Summary Bar */}
      <div className="neo-box-no-hover shrink-0 bg-white p-3.5">
        <button
          type="button"
          onClick={onBack}
          className="mb-2 inline-flex cursor-pointer items-center gap-1 text-xs font-black uppercase text-black hover:underline lg:hidden"
        >
          <ArrowLeft size={14} aria-hidden="true" /> Danh mục mẫu LED
        </button>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                className="truncate pt-0.5 text-base font-black uppercase leading-normal text-black"
                title={model.modelName}
              >
                {model.modelName}
              </h2>
              <span className="shrink-0 border border-black bg-[#f7fbf8] px-2 py-0.5 text-[10px] font-black uppercase text-black">
                {MODEL_STATUS_LABELS[model.status]}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-0.5 text-xs font-medium text-text-muted">
              <span>
                Bản đang phát hành:{" "}
                {active ? (
                  <strong className="font-mono font-black text-primary-ink">v{active.version}</strong>
                ) : (
                  <strong className="font-bold text-amber-700">chưa có</strong>
                )}
              </span>
              {active && <span>{active.installedDeviceCount} thiết bị đang chạy</span>}
              {active && <span>Phát hành {formatDateTime(active.uploadedAt)}</span>}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="btn-primary inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2 text-xs font-black whitespace-nowrap"
          >
            <Upload size={14} aria-hidden="true" />
            Tải lên firmware
          </button>
        </div>
      </div>

      {notice && (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={`flex shrink-0 items-start gap-2.5 border-2 border-black px-3.5 py-2.5 text-xs font-bold shadow-[3px_3px_0_0_#000] ${
            notice.kind === "error" ? "bg-[#fecaca] text-black" : "bg-primary/30 text-black"
          }`}
        >
          {notice.kind === "error" ? (
            <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <span className="flex-1">{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Ẩn thông báo"
            className="cursor-pointer border border-black bg-white p-0.5 text-black hover:bg-neutral-100"
          >
            <X size={12} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Release History Table Card */}
      <div className="neo-box-no-hover flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
        <div className="flex shrink-0 items-center justify-between border-b-2 border-black bg-[#f7fbf8] px-3.5 py-2.5">
          <h3 className="text-xs font-black uppercase tracking-wider text-black">Lịch sử phát hành</h3>
          {!loadError && (
            <span className="border border-black bg-white px-2 py-0.5 font-mono text-[10px] font-black uppercase text-black tabular-nums">
              {totalElements} bản
            </span>
          )}
        </div>

        {loading && releases.length === 0 ? (
          <div className="flex min-h-0 flex-1 items-center justify-center p-8 text-xs font-bold text-text-muted">
            <Loader2 size={16} className="mr-2 animate-spin text-primary-ink" />
            Đang tải lịch sử firmware…
          </div>
        ) : loadError ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <AlertCircle size={26} className="text-red-600" />
            <p className="text-xs font-bold text-red-700">{loadError}</p>
            <button type="button" onClick={() => void load()} className="btn-secondary px-3 py-1.5 text-xs font-bold">
              Thử lại
            </button>
          </div>
        ) : releases.length === 0 ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
            <Cpu size={30} className="text-black/35" />
            <p className="text-sm font-black uppercase text-black">Mẫu này chưa có bản firmware nào</p>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="btn-primary mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-black"
            >
              <Upload size={13} aria-hidden="true" /> Tải lên bản đầu tiên
            </button>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-auto lg:overflow-x-hidden">
            <table className="w-full table-fixed border-collapse text-left text-sm">
              <colgroup>
                <col className="w-[27%]" />
                <col className="w-[12%]" />
                <col className="w-[17%]" />
                <col className="w-[9%]" />
                <col className="w-[17%]" />
                <col className="w-[18%]" />
              </colgroup>
              <thead className="border-b-2 border-black bg-[#f7fbf8] text-xs font-black uppercase tracking-wider text-black">
                <tr>
                  <th className="px-3 py-2">Phiên bản</th>
                  <th className="px-2 py-2">Dung lượng</th>
                  <th className="px-2 py-2">SHA-256</th>
                  <th className="px-2 py-2 text-right" title="Số thiết bị đang chạy">
                    TB
                  </th>
                  <th className="px-2 py-2">Tải lên</th>
                  <th className="px-3 py-2 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-black/15">
                {releases.slice(0, pageSize).map((release) => {
                  const expanded = expandedId === release.firmwareId;
                  return (
                    <Fragment key={release.firmwareId}>
                      <tr
                        className={
                          release.status === "ACTIVE"
                            ? "bg-primary/15 transition-colors hover:bg-primary/25"
                            : "transition-colors hover:bg-[#f3faf5]"
                        }
                      >
                        <td className="px-3 py-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <span className="font-mono text-xs font-black text-black">v{release.version}</span>
                            <FirmwareStatusBadge status={release.status} />
                          </div>
                        </td>
                        <td className="px-2 py-2 font-mono text-xs font-semibold text-black/80">
                          {formatBytes(release.fileSizeBytes)}
                        </td>
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            onClick={() => void copyHash(release)}
                            title={release.sha256}
                            aria-label={`Sao chép SHA-256 của v${release.version}`}
                            className="inline-flex max-w-full cursor-pointer items-center gap-1 border border-transparent px-1 py-0.5 font-mono text-xs font-semibold text-black/80 hover:border-black hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                          >
                            <span className="truncate">{release.sha256.slice(0, 8)}…</span>
                            {copiedId === release.firmwareId ? (
                              <CheckCircle2 size={12} className="shrink-0 text-primary-ink" aria-hidden="true" />
                            ) : (
                              <Copy size={12} className="shrink-0" aria-hidden="true" />
                            )}
                          </button>
                        </td>
                        <td className="px-2 py-2 text-right font-mono text-xs font-black text-black tabular-nums">
                          {release.installedDeviceCount}
                        </td>
                        <td className="px-2 py-2 font-mono text-[11px] font-semibold text-black/80 tabular-nums">
                          {formatDateTime(release.uploadedAt)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <div className="inline-flex flex-nowrap items-center justify-end gap-1">
                            {/* /hover-button: Chi tiết */}
                            <button
                              type="button"
                              onClick={() => setExpandedId(expanded ? null : release.firmwareId)}
                              aria-expanded={expanded}
                              aria-label={`Xem chi tiết v${release.version}`}
                              title="Chi tiết"
                              className={`group/btn inline-flex h-8 cursor-pointer items-center border-2 border-black px-2 text-xs font-black uppercase text-black transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                                expanded ? "bg-primary" : "bg-white hover:bg-primary/25"
                              }`}
                            >
                              <ChevronDown
                                className={`h-3.5 w-3.5 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
                                aria-hidden="true"
                              />
                              <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-200 motion-reduce:transition-none group-hover/btn:ml-1.5 group-hover/btn:max-w-[72px] group-hover/btn:opacity-100 group-focus-visible/btn:ml-1.5 group-focus-visible/btn:max-w-[72px] group-focus-visible/btn:opacity-100">
                                Chi tiết
                              </span>
                            </button>

                            {/* /hover-button: Thu hồi */}
                            {release.status !== "DEPRECATED" && (
                              <button
                                type="button"
                                onClick={() => setDeprecating(release)}
                                aria-label={`Thu hồi v${release.version}`}
                                title="Thu hồi"
                                className="group/btn inline-flex h-8 cursor-pointer items-center border-2 border-black bg-white px-2 text-xs font-black uppercase text-red-700 transition-colors hover:bg-[#fecaca] hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                              >
                                <Ban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-200 motion-reduce:transition-none group-hover/btn:ml-1.5 group-hover/btn:max-w-[72px] group-hover/btn:opacity-100 group-focus-visible/btn:ml-1.5 group-focus-visible/btn:max-w-[72px] group-focus-visible/btn:opacity-100">
                                  Thu hồi
                                </span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {expanded && (
                        <tr className="bg-[#f7fbf8]">
                          <td colSpan={6} className="px-3.5 py-3 text-xs">
                            <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
                              <div>
                                <p className="text-[10px] font-black uppercase tracking-wider text-text-muted">
                                  Ghi chú thay đổi
                                </p>
                                <p className="mt-1 whitespace-pre-line font-medium text-black">{release.changelog}</p>
                                <p className="mt-2.5 text-[10px] font-black uppercase tracking-wider text-text-muted">
                                  SHA-256
                                </p>
                                <p className="mt-1 break-all font-mono text-[11px] font-semibold text-black/80">
                                  {release.sha256}
                                </p>
                              </div>
                              <dl className="grid grid-cols-[auto_1fr] content-start gap-x-3 gap-y-1 text-black/80">
                                <dt className="font-bold text-black">Mã</dt>
                                <dd className="font-mono">#{release.firmwareId}</dd>
                                <dt className="font-bold text-black">Người tải lên</dt>
                                <dd>{release.uploadedBy ?? "—"}</dd>
                                {release.status === "DEPRECATED" && (
                                  <>
                                    <dt className="font-bold text-red-700">Thu hồi lúc</dt>
                                    <dd>{formatDateTime(release.deprecatedAt)}</dd>
                                    <dt className="font-bold text-red-700">Bởi</dt>
                                    <dd>{release.deprecatedBy ?? "—"}</dd>
                                    <dt className="font-bold text-red-700">Lý do</dt>
                                    <dd>{release.deprecationReason ?? "—"}</dd>
                                  </>
                                )}
                              </dl>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detached Bottom Pagination for Releases (aligns flush with Left column pager) */}
      <CommissionPagination
        page={page}
        size={pageSize}
        totalElements={totalElements}
        totalPages={totalPages}
        onPageChange={setPage}
        ariaLabel="Phân trang lịch sử phát hành"
        disabled={loading}
        className="mt-auto shrink-0"
      />

      {uploadOpen && (
        <ModalPortal>
          <UploadFirmwareModal
            model={model}
            activeVersion={active?.version}
            highestVersion={highestVersion}
            onClose={() => setUploadOpen(false)}
            onUploaded={handleUploaded}
          />
        </ModalPortal>
      )}
      {deprecating && (
        <ModalPortal>
          <DeprecateFirmwareModal
            release={deprecating}
            onClose={() => setDeprecating(null)}
            onDeprecated={handleDeprecated}
          />
        </ModalPortal>
      )}
    </section>
  );
}
