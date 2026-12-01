"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  HelpCircle,
  Image as ImageIcon,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Store,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import CustomerSidebar from "@/components/layout/CustomerSidebar";
import Header from "@/components/layout/Header";
import { useAuth } from "@/features/auth/hooks/useAuth";
import type { CustomerDeviceItem } from "@/api_client/models/CustomerDeviceItem";
import {
  createWarrantyClaim,
  getCustomerDevices,
  getCustomerDeviceWarranty,
  WARRANTY_CHANGED_EVENT,
  type CustomerWarrantyResponse,
  type WarrantyClaimItem,
  type WarrantyTicketStatus,
} from "@/lib/api/warranty";
import { uploadMediaFile } from "@/lib/api/media";

const STATUS_CONFIG: Record<
  WarrantyTicketStatus,
  { label: string; badgeClass: string; icon: typeof Clock }
> = {
  PENDING: {
    label: "Đang chờ duyệt",
    badgeClass: "bg-[#fef08a] text-black border-black",
    icon: Clock,
  },
  APPROVED: {
    label: "Đã duyệt - Mang đến cửa hàng",
    badgeClass: "bg-[#e0f2fe] text-black border-black",
    icon: Store,
  },
  REJECTED: {
    label: "Từ chối tiếp nhận",
    badgeClass: "bg-[#fecaca] text-black border-black",
    icon: ShieldAlert,
  },
  COMPLETED: {
    label: "Đã xử lý hoàn tất",
    badgeClass: "bg-primary text-black border-black",
    icon: CheckCircle2,
  },
};

export default function CustomerWarrantyPage() {
  const { user } = useAuth();

  const [devices, setDevices] = useState<CustomerDeviceItem[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<number | null>(null);
  const [warrantyData, setWarrantyData] = useState<CustomerWarrantyResponse | null>(null);
  const [isLoadingDevices, setIsLoadingDevices] = useState(true);
  const [isLoadingWarranty, setIsLoadingWarranty] = useState(false);
  const [devicesError, setDevicesError] = useState<string | null>(null);
  const [warrantyError, setWarrantyError] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Claim modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [issueDescription, setIssueDescription] = useState("");
  // objectKey: gửi lên BE (WARRANTY_EVIDENCE là media private, không có publicUrl); previewUrl: blob local để xem trước
  const [uploadedEvidence, setUploadedEvidence] = useState<{ objectKey: string; previewUrl: string }[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load real customer devices from API
  const loadDevices = useCallback(async () => {
    setIsLoadingDevices(true);
    setDevicesError(null);
    try {
      const items = await getCustomerDevices();
      setDevices(items);
    } catch (err: any) {
      setDevicesError(err.message || "Không thể tải danh sách thiết bị từ hệ thống.");
    } finally {
      setIsLoadingDevices(false);
    }
  }, []);

  // Load warranty data & claims history for selected device
  const loadDeviceWarranty = useCallback(async (devId: number) => {
    setIsLoadingWarranty(true);
    setWarrantyError(null);
    try {
      const data = await getCustomerDeviceWarranty(devId);
      setWarrantyData(data);
    } catch (err: any) {
      setWarrantyError(err.message || "Không thể tải thông tin bảo hành.");
    } finally {
      setIsLoadingWarranty(false);
    }
  }, []);

  useEffect(() => {
    loadDevices();
  }, [loadDevices]);

  useEffect(() => {
    if (selectedDeviceId) {
      loadDeviceWarranty(selectedDeviceId);
    }
  }, [selectedDeviceId, loadDeviceWarranty]);

  // Sync when warranty claims change
  useEffect(() => {
    const handleWarrantyChange = () => {
      if (selectedDeviceId) {
        loadDeviceWarranty(selectedDeviceId);
      }
    };
    window.addEventListener(WARRANTY_CHANGED_EVENT, handleWarrantyChange);
    return () => {
      window.removeEventListener(WARRANTY_CHANGED_EVENT, handleWarrantyChange);
    };
  }, [selectedDeviceId, loadDeviceWarranty]);

  const selectedDevice = devices.find((d) => d.deviceId === selectedDeviceId);

  // Check if device already has an active claim (PENDING or APPROVED)
  const activeClaim =
    warrantyData?.activeTicket ||
    warrantyData?.claims?.find(
      (c) => c.status === "PENDING" || c.status === "APPROVED"
    );

  const canCreateClaim =
    (selectedDevice?.warrantyStatus === "ACTIVE" || warrantyData?.warrantyStatus === "ACTIVE") &&
    !activeClaim;

  // Handle image upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (uploadedEvidence.length + files.length > 5) {
      setFormError("Chỉ được đính kèm tối đa 5 hình ảnh bằng chứng.");
      return;
    }

    setIsUploading(true);
    setFormError(null);

    try {
      const newEvidence: { objectKey: string; previewUrl: string }[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith("image/")) {
          setFormError(`Tệp ${file.name} không phải là hình ảnh.`);
          continue;
        }
        if (file.size > 10 * 1024 * 1024) {
          setFormError(`Hình ảnh ${file.name} vượt quá kích thước tối đa 10MB.`);
          continue;
        }

        try {
          const res = await uploadMediaFile(
            file,
            "WARRANTY_EVIDENCE",
            selectedDeviceId ?? undefined
          );
          if (!res.objectKey) {
            throw new Error("Không nhận được mã ảnh bằng chứng");
          }
          newEvidence.push({
            objectKey: res.objectKey,
            previewUrl: res.localPreviewUrl ?? "",
          });
        } catch (uploadErr: any) {
          setFormError(
            `Không thể tải ảnh lên (${uploadErr.message || "Lỗi máy chủ lưu trữ"}). Bạn vẫn có thể gửi yêu cầu bảo hành bình thường với phần mô tả lỗi mà không cần đính kèm ảnh.`
          );
        }
      }
      setUploadedEvidence((prev) => [...prev, ...newEvidence].slice(0, 5));
    } catch {
      setFormError("Tải ảnh lên thất bại. Vui lòng thử lại.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const removeUploadedImage = (indexToRemove: number) => {
    setUploadedEvidence((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Submit claim
  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeviceId) return;

    const trimmed = issueDescription.trim();
    if (trimmed.length < 10) {
      setFormError("Mô tả lỗi phải có ít nhất 10 ký tự.");
      return;
    }
    if (trimmed.length > 1000) {
      setFormError("Mô tả lỗi không được vượt quá 1000 ký tự.");
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const newClaim = await createWarrantyClaim(selectedDeviceId, {
        issueDescription: trimmed,
        evidenceMediaUrls: uploadedEvidence.map((item) => item.objectKey),
      });

      setFormSuccess(
        `Gửi yêu cầu bảo hành thành công! Mã phiếu của bạn là #${newClaim.ticketId}. Quản lý sẽ tiếp nhận xét duyệt và gửi email hướng dẫn bạn mang máy đến cửa hàng.`
      );
      setIssueDescription("");
      setUploadedEvidence([]);
      setIsModalOpen(false);
      await loadDeviceWarranty(selectedDeviceId);
    } catch (err: any) {
      setFormError(err.message || "Không thể gửi yêu cầu bảo hành. Vui lòng kiểm tra lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-text-main">
      <Header />

      <main className="viewport-lock-lg flex-1 py-5 lg:py-3">
        <div className="flex w-full flex-col gap-5 px-4 lg:h-full lg:min-h-0 lg:flex-row lg:items-stretch lg:px-5">
          {/* Sidebar */}
          <div className="shrink-0">
            <CustomerSidebar />
          </div>

          {/* Content Area */}
          <div className="flex min-w-0 flex-1 flex-col gap-3 lg:h-full lg:min-h-0">
            {/* Compact Header Bar */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-2">
              <div className="min-w-0">
                <h1 className="pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
                  Bảo hành thiết bị phần cứng
                </h1>
                <p className="text-xs font-medium text-text-muted">
                  Chính sách bảo hành 180 ngày cho phần cứng đèn LED ma trận kể từ ngày kích hoạt.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (selectedDeviceId) loadDeviceWarranty(selectedDeviceId);
                  else loadDevices();
                }}
                className="btn-secondary inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase"
              >
                <RefreshCw size={13} className={isLoadingWarranty || isLoadingDevices ? "animate-spin" : ""} />
                Làm mới
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
              {/* Success Message Banner */}
              {formSuccess && (
                <div className="flex items-start justify-between border-2 border-black bg-primary p-3 text-xs font-bold text-black shadow-[3px_3px_0_0_#000]">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                    <div>
                      <p className="font-black uppercase">Đã gửi yêu cầu bảo hành thành công!</p>
                      <p className="mt-0.5">{formSuccess}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormSuccess(null)}
                    className="p-0.5 text-black hover:opacity-70"
                  >
                    <X size={15} />
                  </button>
                </div>
              )}

              {/* Devices Error */}
              {devicesError && (
                <div className="flex items-start gap-2 border-2 border-black bg-[#fecaca] p-3 text-xs font-bold text-black">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-black uppercase">Không thể tải thiết bị</p>
                    <p className="mt-0.5">{devicesError}</p>
                  </div>
                </div>
              )}

              {/* Step 1: Device Selector Section */}
              {!selectedDevice && (
                <section className="neo-box-no-hover bg-white p-4">
                  <div className="mb-3 flex flex-col justify-between gap-1 border-b-2 border-black pb-2 sm:flex-row sm:items-center">
                    <h2 className="pt-0.5 text-xs font-black uppercase tracking-wider text-black sm:text-sm">
                      Thiết bị của bạn ({devices.length})
                    </h2>
                    <span className="text-xs font-medium text-text-muted">
                      Chọn thiết bị để xem thời hạn bảo hành và lịch sử phiếu
                    </span>
                  </div>

                  {isLoadingDevices ? (
                    <div className="flex h-24 items-center justify-center bg-[#f7fbf8]">
                      <Loader2 size={20} className="animate-spin text-primary-ink" />
                      <span className="ml-2 text-xs font-bold text-text-muted">Đang tải danh sách thiết bị...</span>
                    </div>
                  ) : devices.length === 0 ? (
                    <div className="border-2 border-dashed border-black/25 bg-[#f7fbf8] p-6 text-center">
                      <p className="text-xs font-black uppercase text-black">
                        Bạn chưa có thiết bị LED nào được liên kết với tài khoản.
                      </p>
                      <p className="mt-1 text-xs font-medium text-text-muted">
                        Quét mã QR trên hộp đèn LED hoặc thân thiết bị để liên kết và kích hoạt bảo hành 180 ngày.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {devices.map((device) => {
                        const isExpired = device.warrantyStatus === "EXPIRED";
                        const isNotActivated = device.warrantyStatus === "NOT_ACTIVATED";

                        return (
                          <button
                            type="button"
                            key={device.deviceId}
                            onClick={() => {
                              if (!device.deviceId) return;
                              setWarrantyData(null);
                              setWarrantyError(null);
                              setFormSuccess(null);
                              setSelectedDeviceId(device.deviceId);
                            }}
                            className="relative cursor-pointer border-2 border-black bg-white p-3 text-left transition-transform hover:-translate-y-0.5 hover:bg-[#f3faf5] hover:shadow-[3px_3px_0_0_#000]"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="truncate pt-0.5 text-xs font-black uppercase leading-normal text-black">
                                {device.deviceName || `Thiết bị #${device.deviceId}`}
                              </span>
                              <ArrowRight size={14} className="mt-0.5 shrink-0 text-primary-ink" />
                            </div>

                            <p className="mt-1 truncate font-mono text-xs font-bold text-text-muted">
                              SN: {device.serialNumber || "—"}
                            </p>
                            <p className="truncate text-[11px] font-medium text-text-muted">
                              {device.modelName || `Tấm LED ${device.widthPx || 64}×${device.heightPx || 32}`}
                            </p>

                            <div className="mt-2 flex items-center justify-between border-t border-black/15 pt-2 text-xs">
                              <span className="text-[11px] font-bold text-text-muted">Bảo hành:</span>
                              {isNotActivated ? (
                                <span className="border border-black bg-[#fef08a] px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                                  Chưa kích hoạt
                                </span>
                              ) : isExpired ? (
                                <span className="border border-black bg-gray-200 px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                                  Hết hạn
                                </span>
                              ) : (
                                <span className="border border-black bg-primary px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                                  Đang hiệu lực
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* Step 2: Selected Device Details & Warranty Claims */}
              {selectedDevice && (
                <section className="neo-box-no-hover bg-white p-4">
                  <div className="mb-3 border-b-2 border-black pb-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDeviceId(null);
                        setWarrantyData(null);
                        setWarrantyError(null);
                      }}
                      className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase"
                    >
                      <ArrowLeft size={13} />
                      Quay lại Thiết bị của bạn
                    </button>
                  </div>

                  {/* Top info and action */}
                  <div className="flex flex-col gap-3 border-b-2 border-black pb-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="pt-0.5 text-sm font-black uppercase leading-normal text-black sm:text-base">
                          {selectedDevice.deviceName || `Thiết bị #${selectedDevice.deviceId}`}
                        </h2>
                        {warrantyData?.warrantyStatus === "ACTIVE" || selectedDevice.warrantyStatus === "ACTIVE" ? (
                          <span className="inline-flex items-center gap-1 border-2 border-black bg-primary px-2 py-0.5 text-[11px] font-black uppercase leading-normal text-black">
                            <ShieldCheck size={12} />
                            Đang bảo hành ({warrantyData?.remainingDays ?? warrantyData?.remainingWarrantyDays ?? 180} ngày)
                          </span>
                        ) : selectedDevice.warrantyStatus === "NOT_ACTIVATED" ? (
                          <span className="inline-flex items-center gap-1 border-2 border-black bg-[#fef08a] px-2 py-0.5 text-[11px] font-black uppercase leading-normal text-black">
                            <AlertTriangle size={12} />
                            Chưa quét QR kích hoạt
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 border-2 border-black bg-gray-200 px-2 py-0.5 text-[11px] font-black uppercase leading-normal text-black">
                            <Clock size={12} />
                            Hết hạn bảo hành
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs font-bold text-text-muted">
                        <span>SN: <strong className="text-black">{warrantyData?.serialNumber || selectedDevice.serialNumber}</strong></span>
                        {selectedDevice.boundAt && (
                          <span className="font-sans">
                            Kích hoạt: {new Date(selectedDevice.boundAt).toLocaleDateString("vi-VN")}
                          </span>
                        )}
                        {(selectedDevice.warrantyExpiresAt || warrantyData?.warrantyExpiresAt) && (
                          <span className="font-sans">
                            Hết hạn: {new Date(selectedDevice.warrantyExpiresAt || warrantyData?.warrantyExpiresAt!).toLocaleDateString("vi-VN")}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setFormError(null);
                          setIsModalOpen(true);
                        }}
                        disabled={!canCreateClaim}
                        className="btn-primary inline-flex w-full items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-black uppercase disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
                      >
                        <Plus size={14} />
                        Gửi yêu cầu bảo hành
                      </button>
                    </div>
                  </div>

                  {/* Warning banner if claim already exists */}
                  {activeClaim && (
                    <div className="mt-3 flex items-start gap-2.5 border-2 border-black bg-[#e0f2fe] p-3 text-xs text-black">
                      <Info size={15} className="mt-0.5 shrink-0" />
                      <div>
                        <p className="font-black uppercase">
                          Thiết bị đang có phiếu #{activeClaim.ticketId} ({STATUS_CONFIG[activeClaim.status]?.label})
                        </p>
                        <p className="mt-0.5 font-medium">
                          {activeClaim.status === "APPROVED"
                            ? "Phiếu đã duyệt tiếp nhận! Vui lòng mang thiết bị đến cửa hàng Lumintra và đọc mã phiếu cho kỹ thuật viên."
                            : "Yêu cầu đang chờ quản lý xét duyệt."}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Claims History List */}
                  <div className="mt-4">
                    <h3 className="text-xs font-black uppercase tracking-wider text-black">
                      Lịch sử phiếu bảo hành ({warrantyData?.claims?.length || 0})
                    </h3>

                    {warrantyError && (
                      <div className="mt-2 flex items-start gap-2 border-2 border-black bg-[#fecaca] p-2.5 text-xs font-bold text-black">
                        <AlertCircle size={14} className="mt-0.5 shrink-0" />
                        <span>{warrantyError}</span>
                      </div>
                    )}

                    {isLoadingWarranty ? (
                      <div className="flex h-20 items-center justify-center">
                        <Loader2 size={18} className="animate-spin text-primary-ink" />
                        <span className="ml-2 text-xs font-bold text-text-muted">Đang tải lịch sử...</span>
                      </div>
                    ) : !warrantyData?.claims || warrantyData.claims.length === 0 ? (
                      <div className="mt-2.5 border-2 border-dashed border-black/25 bg-[#f7fbf8] p-5 text-center text-xs font-medium text-text-muted">
                        Chưa có phiếu bảo hành nào được tạo cho thiết bị này.
                      </div>
                    ) : (
                      <div className="mt-2.5 space-y-2.5">
                        {warrantyData.claims.map((claim) => {
                          const config = STATUS_CONFIG[claim.status] || STATUS_CONFIG.PENDING;
                          const StatusIcon = config.icon;

                          return (
                            <div
                              key={claim.ticketId}
                              className="border-2 border-black bg-[#f7fbf8] p-3.5"
                            >
                              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-sm font-black text-black">
                                    #{claim.ticketId}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 border-2 px-2 py-0.5 text-[11px] font-black uppercase leading-normal ${config.badgeClass}`}
                                  >
                                    <StatusIcon size={12} />
                                    {config.label}
                                  </span>
                                </div>
                                <span className="font-mono text-[11px] font-bold text-text-muted">
                                  {new Date(claim.createdAt).toLocaleString("vi-VN")}
                                </span>
                              </div>

                              <div className="mt-2">
                                <p className="text-[11px] font-black uppercase text-text-muted">Mô tả sự cố:</p>
                                <p className="mt-1 border-2 border-black bg-white p-2.5 text-xs font-medium text-black whitespace-pre-wrap">
                                  {claim.issueDescription}
                                </p>
                              </div>

                              {claim.evidenceMediaUrls && claim.evidenceMediaUrls.length > 0 && (
                                <div className="mt-2">
                                  <p className="text-[11px] font-black uppercase text-text-muted">
                                    Ảnh bằng chứng ({claim.evidenceMediaUrls.length}):
                                  </p>
                                  <div className="mt-1.5 flex flex-wrap gap-2">
                                    {claim.evidenceMediaUrls.map((url, idx) => (
                                      <div
                                        key={idx}
                                        onClick={() => setPreviewImage(url)}
                                        className="group relative h-14 w-14 shrink-0 cursor-pointer overflow-hidden border-2 border-black bg-white"
                                      >
                                        <img
                                          src={url}
                                          alt={`Bằng chứng ${idx + 1}`}
                                          className="h-full w-full object-cover transition group-hover:scale-110"
                                        />
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition group-hover:opacity-100">
                                          <Eye size={14} className="text-white" />
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {claim.resolutionNotes && (
                                <div
                                  className={`mt-2.5 border-2 border-black p-2.5 text-xs ${
                                    claim.status === "APPROVED"
                                      ? "bg-[#e0f2fe] text-black"
                                      : claim.status === "COMPLETED"
                                        ? "bg-primary/35 text-black"
                                        : "bg-[#fecaca] text-black"
                                  }`}
                                >
                                  <div className="flex items-center gap-1.5 font-black uppercase">
                                    {claim.status === "APPROVED" && <Store size={13} />}
                                    {claim.status === "COMPLETED" && <CheckCircle2 size={13} />}
                                    {claim.status === "REJECTED" && <ShieldAlert size={13} />}
                                    <span>
                                      {claim.status === "APPROVED"
                                        ? "Hướng dẫn từ Quản lý / Cửa hàng:"
                                        : claim.status === "COMPLETED"
                                          ? "Kết quả xử lý kỹ thuật:"
                                          : "Lý do từ chối:"}
                                    </span>
                                  </div>
                                  <p className="mt-1 font-medium whitespace-pre-wrap">
                                    {claim.resolutionNotes}
                                  </p>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Modal: Tạo phiếu bảo hành mới */}
      {isModalOpen && selectedDevice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto border-2 border-black bg-white p-5 shadow-[6px_6px_0_0_#000]">
            <div className="flex items-center justify-between border-b-2 border-black pb-3">
              <div>
                <h3 className="pt-0.5 text-base font-black uppercase leading-normal text-black">
                  Tạo phiếu yêu cầu bảo hành
                </h3>
                <p className="mt-0.5 text-xs font-medium text-text-muted">
                  Thiết bị: <strong className="font-black text-black">{selectedDevice.deviceName}</strong> ({selectedDevice.serialNumber})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="border-2 border-black bg-white p-1 text-black hover:bg-gray-100"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitClaim} className="mt-4 space-y-4">
              {formError && (
                <div className="flex items-start gap-2 border-2 border-black bg-[#fecaca] p-3 text-xs font-bold text-black">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-black">
                  Mô tả chi tiết sự cố phần cứng <span className="text-red-600">*</span>
                </label>
                <textarea
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Mô tả cụ thể biểu hiện lỗi: mất đèn hàng nào, có chập chờn hay không, xảy ra khi nào (tối thiểu 10 ký tự)..."
                  rows={4}
                  className="mt-1.5 w-full border-2 border-black bg-[#f7fbf8] p-3 text-xs font-medium text-black focus:bg-white focus:outline-none sm:text-sm"
                />
                <div className="mt-1 flex justify-between font-mono text-[11px] font-bold text-text-muted">
                  <span>Tối thiểu 10 ký tự</span>
                  <span>{issueDescription.length} / 1000</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-black">
                  Ảnh bằng chứng lỗi (Tối đa 5 ảnh)
                </label>
                <p className="mt-0.5 text-xs text-text-muted">
                  Đính kèm ảnh chụp màn hình LED bị lỗi hoặc tem sản phẩm để kỹ thuật viên kiểm tra nhanh hơn.
                </p>

                {uploadedEvidence.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {uploadedEvidence.map((item, idx) => (
                      <div
                        key={idx}
                        className="group relative h-16 w-16 shrink-0 overflow-hidden border-2 border-black bg-gray-100"
                      >
                        <img
                          src={item.previewUrl}
                          alt="preview"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeUploadedImage(idx)}
                          className="absolute right-0.5 top-0.5 border border-black bg-[#fecaca] p-0.5 text-black opacity-0 transition group-hover:opacity-100"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {uploadedEvidence.length < 5 && (
                  <label
                    className={`mt-2 flex cursor-pointer items-center justify-center gap-2 border-2 border-dashed border-black bg-[#f7fbf8] p-3 text-xs font-black uppercase text-black transition hover:bg-primary/20 ${
                      isUploading ? "pointer-events-none opacity-50" : ""
                    }`}
                  >
                    {isUploading ? (
                      <>
                        <Loader2 size={15} className="animate-spin text-primary-ink" />
                        <span>Đang tải ảnh lên Cloud...</span>
                      </>
                    ) : (
                      <>
                        <UploadCloud size={15} className="text-primary-ink" />
                        <span>Chọn ảnh tải lên từ thiết bị</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFileUpload}
                      className="hidden"
                      disabled={isUploading}
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 border-t-2 border-black pt-3.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="btn-secondary px-4 py-2 text-xs font-black uppercase"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || issueDescription.trim().length < 10}
                  className="btn-primary inline-flex items-center gap-1.5 px-5 py-2 text-xs font-black uppercase disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                  Gửi yêu cầu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="relative max-h-[90vh] max-w-[90vw]">
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              className="absolute -top-10 right-0 border-2 border-black bg-white p-1.5 text-black"
            >
              <X size={18} />
            </button>
            <img
              src={previewImage}
              alt="Ảnh phóng to"
              className="max-h-[85vh] max-w-[90vw] border-2 border-black bg-white object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
