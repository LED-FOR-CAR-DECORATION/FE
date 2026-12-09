"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Cpu,
  ExternalLink,
  Loader2,
  MapPin,
  Package,
  Pencil,
  Phone,
  QrCode,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Truck,
  User,
  X,
  XCircle,
} from "lucide-react";
import AhamoveTrackingEmbed, { resolveAhamoveTrackingUrl } from "@/components/common/AhamoveTrackingEmbed";
import EditOrderDeliveryAddressModal from "@/components/ui/EditOrderDeliveryAddressModal";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useOrder } from "@/features/order/context/OrderContext";
import { formatDeliveryFailureReason } from "@/features/order/deliveryLocalization";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { getOrderKind } from "@/features/order/fulfillment";
import type { OrderKind } from "@/features/order/types";
import {
  fetchLedInstances,
  fetchManagedLedModels,
  LedInstanceFilterRequest,
  LedInstanceItem,
} from "@/lib/api/ledInstances";
import { fetchStoreProductDetail } from "@/lib/api/products";
import {
  apiInspectReturnedOrder,
  apiLinkOrderFulfillmentDevice,
  apiUnlinkOrderFulfillmentDevice,
  fetchOrderFulfillmentOptions,
  fetchStaffOrderDetail,
  type FulfillmentOptionDevice,
  type LinkOrderFulfillmentDeviceResponse,
  type UpdateStaffDeliveryAddressRequest,
} from "@/lib/api/orders";
import { fetchAllPages } from "@/lib/api/paging";
import { ROUTES } from "@/config/routes";
import { formatPrice } from "@/lib/currency";

function getOrderSteps(orderKind: OrderKind, status: string) {
  if (orderKind === "DIGITAL") {
    return [
      { key: "PENDING_PAYMENT", label: "Chờ thanh toán" },
      { key: "COMPLETED", label: "Đã cấp nhân vật &\nHoàn thành" },
    ];
  }

  const packingStep =
    orderKind === "MIXED" ||
    status === "PARTIALLY_FULFILLED" ||
    status === "HandedOver"
      ? { key: "PARTIALLY_FULFILLED", label: "Đã cấp nhân vật &\nchờ đóng hàng" }
      : { key: "PROCESSING", label: "Chờ đóng hàng" };

  return [
    { key: "PENDING_PAYMENT", label: "Chờ thanh toán" },
    packingStep,
    { key: "SHIPPING", label: "Đang vận chuyển" },
    { key: "DELIVERED", label: "Đã giao" },
    { key: "COMPLETED", label: "Đã hoàn thành" },
  ];
}

const AHAMOVE_SERVICES = [
  {
    id: "SGN-BIKE",
    name: "SGN-BIKE — Xe máy nội thành TP.HCM (Khuyên dùng cho đơn LED lẻ)",
  },
  {
    id: "SGN-EXPRESS",
    name: "SGN-EXPRESS — Giao hỏa tốc nội thành TP.HCM (Lấy & giao ngay)",
  },
  {
    id: "SGN-SAMEDAY",
    name: "SGN-SAMEDAY — Giao trong ngày nội thành TP.HCM (Tiết kiệm)",
  },
  {
    id: "SGN-SUPER",
    name: "SGN-SUPER — Siêu tốc TP.HCM (Ưu tiên tài xế gần nhất)",
  },
  {
    id: "SGN-BULKY",
    name: "SGN-BULKY — Xe máy chở hàng cồng kềnh TP.HCM (Nhiều bảng LED)",
  },
  {
    id: "SGN-VAN-500",
    name: "SGN-VAN-500 — Xe Van 500kg (Nội thành không cấm tải)",
  },
  {
    id: "SGN-TRUCK-500",
    name: "SGN-TRUCK-500 — Xe tải 500kg (Đơn sỉ số lượng lớn)",
  },
  {
    id: "SGN-TRUCK-1000",
    name: "SGN-TRUCK-1000 — Xe tải 1 tấn (Đơn đại lý / sự kiện)",
  },
  {
    id: "BIKE",
    name: "BIKE — Xe máy tiêu chuẩn ngoại thành / tỉnh lân cận",
  },
  {
    id: "2H",
    name: "2H — Giao hàng siêu tốc trong 2 giờ",
  },
  {
    id: "HAN-BIKE",
    name: "HAN-BIKE — Xe máy nội thành Hà Nội",
  },
  {
    id: "HAN-EXPRESS",
    name: "HAN-EXPRESS — Giao hỏa tốc nội thành Hà Nội",
  },
];

function getStepIndex(status: string, orderKind: OrderKind): number {
  if (orderKind === "DIGITAL") {
    switch (status) {
      case "COMPLETED":
      case "Completed":
        return 1;
      default:
        return 0;
    }
  }

  switch (status) {
    case "PENDING_PAYMENT":
    case "PendingPayment":
    case "Pending":
      return 0;
    case "PROCESSING":
    case "PARTIALLY_FULFILLED":
    case "Preparing":
    case "Confirmed":
    case "HandedOver":
      return 1;
    case "SHIPPING":
    case "Shipping":
      return 2;
    case "DELIVERED":
    case "Delivered":
      return 3;
    case "COMPLETED":
    case "Completed":
      return 4;
    default:
      return 1;
  }
}

const BADGE_CONFIG: Record<
  string,
  { label: string; bg: string; text: string }
> = {
  PENDING_PAYMENT: { label: "CHỜ THANH TOÁN", bg: "bg-[#fef08a]", text: "text-black" },
  PROCESSING: { label: "CHỜ ĐÓNG HÀNG", bg: "bg-[#e0f2fe]", text: "text-black" },
  PARTIALLY_FULFILLED: { label: "ĐÃ CẤP NV & CHỜ ĐÓNG HÀNG", bg: "bg-[#ede9fe]", text: "text-black" },
  SHIPPING: { label: "ĐANG VẬN CHUYỂN", bg: "bg-[#e0f2fe]", text: "text-black" },
  DELIVERED: { label: "ĐÃ GIAO", bg: "bg-primary/50", text: "text-black" },
  COMPLETED: { label: "ĐÃ HOÀN THÀNH", bg: "bg-primary", text: "text-black" },
  DELIVERY_FAILED: { label: "VẬN CHUYỂN THẤT BẠI", bg: "bg-[#fed7aa]", text: "text-black" },
  REFUND: { label: "CẦN HOÀN TIỀN", bg: "bg-[#fde047]", text: "text-black" },
  REFUNDED: { label: "ĐÃ HOÀN TIỀN", bg: "bg-gray-200", text: "text-black" },
  CANCELED: { label: "ĐÃ HỦY", bg: "bg-[#fecaca]", text: "text-black" },
  PendingPayment: { label: "CHỜ THANH TOÁN", bg: "bg-[#fef08a]", text: "text-black" },
  Preparing: { label: "CHỜ ĐÓNG HÀNG", bg: "bg-[#e0f2fe]", text: "text-black" },
  HandedOver: { label: "ĐÃ CẤP NV & CHỜ ĐÓNG HÀNG", bg: "bg-[#ede9fe]", text: "text-black" },
  Shipping: { label: "ĐANG VẬN CHUYỂN", bg: "bg-[#e0f2fe]", text: "text-black" },
  Delivered: { label: "ĐÃ GIAO", bg: "bg-primary/50", text: "text-black" },
  Completed: { label: "ĐÃ HOÀN THÀNH", bg: "bg-primary", text: "text-black" },
  Cancelled: { label: "ĐÃ HỦY", bg: "bg-[#fecaca]", text: "text-black" },
  Pending: { label: "CHỜ THANH TOÁN", bg: "bg-[#fef08a]", text: "text-black" },
  Confirmed: { label: "CHỜ ĐÓNG HÀNG", bg: "bg-[#e0f2fe]", text: "text-black" },
};

const ORDER_KIND_BADGE: Record<OrderKind, { label: string; className: string }> = {
  PHYSICAL: { label: "Physical", className: "border border-black bg-[#e0f2fe] text-black" },
  MIXED: { label: "Mixed", className: "border border-black bg-[#ede9fe] text-black" },
  DIGITAL: { label: "Character", className: "border border-black bg-primary/40 text-black" },
};

function formatDate(isoDate?: string) {
  if (!isoDate) return "";
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return isoDate;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatShortTime(isoDate?: string, addMinutes = 0) {
  const d = isoDate ? new Date(isoDate) : new Date();
  if (isNaN(d.getTime())) return "";
  d.setMinutes(d.getMinutes() + addMinutes);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const REFERENCE_STALE_MS = 5 * 60_000;
const INSTANCES_STALE_MS = 30_000;
const LED_MODELS_KEY = ["led", "managedModels"] as const;
const ledInstancesKey = (modelId: number, status: string) => ["led", "instances", modelId, status] as const;
// Cùng tiền tố ["led", "instances"] để gán/gỡ thiết bị làm mới luôn.
const fulfillmentOptionsKey = (orderId: number) => ["led", "instances", "fulfillment-options", orderId] as const;

/** Thiết bị từ `fulfillment-options` (BE PERF-05) → dạng LedInstanceItem mà phần hiển thị đang dùng. */
function optionDeviceToInstance(device: FulfillmentOptionDevice, orderId: number): LedInstanceItem {
  return {
    instanceId: device.instanceId,
    modelId: device.modelId,
    modelName: device.modelName,
    serialNumber: device.serialNumber,
    macAddress: device.macAddress,
    status: device.status as LedInstanceItem.status,
    fulfillment: device.orderItemId != null ? { orderId, orderItemId: device.orderItemId } : undefined,
    createdAt: "",
  };
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const { isLoading: isAuthLoading } = useAuth();
  const queryClient = useQueryClient();
  const {
    order,
    staffDetail,
    isLoading: isOrdersLoading,
    error: ordersError,
    refreshOrder: refreshOrders,
    updateOrderStatus,
    updateOrderDeliveryAddress,
    dispatchOrder,
  } = useOrder(orderId);

  const [isPrepareModalOpen, setIsPrepareModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isInspectReturnModalOpen, setIsInspectReturnModalOpen] = useState(false);
  const [damagedInstanceIds, setDamagedInstanceIds] = useState<number[]>([]);
  const [inspectionNote, setInspectionNote] = useState("");
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [isCompleteRefundModalOpen, setIsCompleteRefundModalOpen] = useState(false);
  const [refundTransferNote, setRefundTransferNote] = useState("");
  const [isEditAddressModalOpen, setIsEditAddressModalOpen] = useState(false);
  const [actionSuccessBanner, setActionSuccessBanner] = useState("");
  const [serviceId, setServiceId] = useState("SGN-BIKE");
  const [weight, setWeight] = useState("1.5");
  const [remarks, setRemarks] = useState("Handle fragile LED package with care");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [dispatchSuccessBanner, setDispatchSuccessBanner] = useState<{
    trackingNumber: string;
    trackingUrl?: string | null;
  } | null>(null);

  // Fulfillment LED device scanning/linking state
  const [warehouseInstances, setWarehouseInstances] = useState<LedInstanceItem[]>([]);
  const [inStockByModelId, setInStockByModelId] = useState<Record<number, LedInstanceItem[]>>({});
  const [itemModelIdsMap, setItemModelIdsMap] = useState<Record<number, number[]>>({});
  const [loadingFulfillment, setLoadingFulfillment] = useState(false);
  const [serialByItem, setSerialByItem] = useState<Record<number, string>>({});
  const [linkingItemId, setLinkingItemId] = useState<number | null>(null);
  const [unlinkingInstanceId, setUnlinkingInstanceId] = useState<number | null>(null);
  const [fulfillmentError, setFulfillmentError] = useState("");
  const [fulfillmentSuccess, setFulfillmentSuccess] = useState("");
  const [lastLinkResult, setLastLinkResult] =
    useState<LinkOrderFulfillmentDeviceResponse | null>(null);

  // Các danh sách tham chiếu đi qua cache: mở lại đơn khác / gán thiết bị không phải tải lại toàn bộ.
  const loadFulfillmentData = useCallback(async () => {
    if (!staffDetail) return;

    setLoadingFulfillment(true);
    try {
      // BE PERF-05: một request thay cho models + bundle + instances theo từng model × số trang.
      const numericOrderId = Number(staffDetail.orderId);
      const options = await queryClient
        .fetchQuery({
          queryKey: fulfillmentOptionsKey(numericOrderId),
          queryFn: () => fetchOrderFulfillmentOptions(numericOrderId),
          staleTime: INSTANCES_STALE_MS,
        })
        .catch(() => null);
      if (options) {
        const nextItemModelIds: Record<number, number[]> = {};
        const nextInStockByModel: Record<number, LedInstanceItem[]> = {};
        const linked: LedInstanceItem[] = [];
        for (const item of options.items) {
          nextItemModelIds[item.orderItemId] = item.modelIds;
          for (const device of item.inStockCandidates) {
            const list = (nextInStockByModel[device.modelId] ??= []);
            if (!list.some((existing) => existing.instanceId === device.instanceId)) {
              list.push(optionDeviceToInstance(device, numericOrderId));
            }
          }
          for (const device of item.linkedDevices) linked.push(optionDeviceToInstance(device, numericOrderId));
        }
        setItemModelIdsMap(nextItemModelIds);
        setInStockByModelId(nextInStockByModel);
        setWarehouseInstances(linked);
        return;
      }

      const managedModels = await queryClient
        .fetchQuery({ queryKey: LED_MODELS_KEY, queryFn: () => fetchManagedLedModels(), staleTime: REFERENCE_STALE_MS })
        .catch(() => []);
      const modelIdByProductId = new Map<number, number>();
      const modelIdByName = new Map<string, number>();
      for (const m of managedModels) {
        if (m.productId != null && m.modelId != null) {
          modelIdByProductId.set(Number(m.productId), Number(m.modelId));
        }
        if (m.modelName && m.modelId != null) {
          modelIdByName.set(m.modelName.trim().toLowerCase(), Number(m.modelId));
        }
      }

      const nextItemModelIds: Record<number, number[]> = {};
      const physicalDetailItems = (staffDetail.items ?? []).filter(
        (item) => item.productType !== "CHARACTER" && item.productType !== "SUBSCRIPTION",
      );

      await Promise.all(
        physicalDetailItems.map(async (item) => {
          const typeUpper = (item.productType ?? "LED").toUpperCase();
          if (typeUpper === "BUNDLE") {
            const productDetail = await queryClient
              .fetchQuery({
                queryKey: queryKeys.store.productDetail(item.productId),
                queryFn: () => fetchStoreProductDetail(item.productId),
                staleTime: REFERENCE_STALE_MS,
              })
              .catch(() => null);
            const bundleModelIds = Array.from(
              new Set(
                (productDetail?.bundleDetails?.items ?? [])
                  .filter((bi) => bi.itemType === "LED" && bi.modelId != null)
                  .map((bi) => Number(bi.modelId)),
              ),
            );
            nextItemModelIds[item.orderItemId] = bundleModelIds;
          } else {
            const resolvedModelId =
              modelIdByProductId.get(Number(item.productId)) ??
              modelIdByName.get(item.productName.trim().toLowerCase());
            nextItemModelIds[item.orderItemId] =
              resolvedModelId != null ? [resolvedModelId] : [];
          }
        }),
      );

      setItemModelIdsMap(nextItemModelIds);

      const uniqueModelIds = Array.from(
        new Set(Object.values(nextItemModelIds).flat()),
      );

      const fetchModelInstances = (modelId: number, status?: LedInstanceFilterRequest.status) =>
        queryClient
          .fetchQuery({
            queryKey: ledInstancesKey(modelId, status ?? "ALL"),
            queryFn: () =>
              fetchAllPages(async (page) => {
                const res = await fetchLedInstances({ page, size: 100, modelId, status });
                return { items: res.items, totalPages: res.meta.totalPages };
              }),
            staleTime: INSTANCES_STALE_MS,
          })
          .catch(() => [] as LedInstanceItem[]);

      if (uniqueModelIds.length > 0) {
        const [inStockEntries, allModelEntries] = await Promise.all([
          Promise.all(
            uniqueModelIds.map(async (modelId) => {
              const items = await fetchModelInstances(modelId, LedInstanceFilterRequest.status.IN_STOCK);
              return [modelId, items] as const;
            }),
          ),
          Promise.all(uniqueModelIds.map((modelId) => fetchModelInstances(modelId))),
        ]);

        const nextInStockByModel: Record<number, LedInstanceItem[]> = {};
        for (const [mId, list] of inStockEntries) {
          nextInStockByModel[mId] = list;
        }
        setInStockByModelId(nextInStockByModel);

        const dedupedInstances = new Map<number, LedInstanceItem>();
        for (const list of allModelEntries) {
          for (const inst of list) {
            dedupedInstances.set(inst.instanceId, inst);
          }
        }
        setWarehouseInstances(Array.from(dedupedInstances.values()));
      } else {
        setInStockByModelId({});
        const fallbackRes = await fetchLedInstances({ page: 0, size: 100 }).catch(() => ({
          items: [] as LedInstanceItem[],
        }));
        setWarehouseInstances(fallbackRes.items);
      }
    } finally {
      setLoadingFulfillment(false);
    }
  }, [queryClient, staffDetail]);

  useEffect(() => {
    void loadFulfillmentData();
  }, [loadFulfillmentData]);

  /** Sau khi gán/gỡ thiết bị: chỉ làm mới đơn này + danh sách thiết bị, không tải lại toàn bộ đơn hàng. */
  const refreshAfterDeviceChange = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["led", "instances"] });
    await refreshOrders();
    await loadFulfillmentData();
  }, [queryClient, refreshOrders, loadFulfillmentData]);

  if (!order && (isAuthLoading || isOrdersLoading)) {
    return (
      <div className="manager-neo-dashboard mx-auto flex w-full max-w-4xl flex-col items-center justify-center py-20 text-center font-sans">
        <div
          role="status"
          aria-live="polite"
          className="neo-box-no-hover flex flex-col items-center bg-white p-10"
        >
          <Loader2 size={28} className="animate-spin text-primary-ink" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-black uppercase text-black">
            Đang tải chi tiết đơn hàng #{orderId}...
          </h2>
          <p className="mt-1.5 text-sm font-medium text-text-muted">
            Vui lòng chờ trong giây lát.
          </p>
        </div>
      </div>
    );
  }

  if (!order && ordersError) {
    return (
      <div className="manager-neo-dashboard mx-auto flex w-full max-w-4xl flex-col items-center justify-center py-20 text-center font-sans">
        <div role="alert" className="neo-box-no-hover bg-white p-8">
          <AlertTriangle size={28} className="mx-auto mb-3 text-red-700" aria-hidden="true" />
          <h2 className="mb-2 text-2xl font-black uppercase text-black">
            Không thể tải đơn hàng #{orderId}
          </h2>
          <p className="mb-6 text-sm font-medium text-text-muted">{ordersError}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void refreshOrders()}
              className="btn-primary inline-flex items-center gap-2 px-5! py-2.5! text-xs font-black uppercase"
            >
              <RefreshCw size={15} /> Thử lại
            </button>
            <Link
              href={ROUTES.staff.orders}
              className="btn-secondary inline-flex items-center gap-2 px-5! py-2.5! text-xs font-black uppercase"
            >
              <ArrowLeft size={15} /> Quay lại danh sách đơn hàng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="manager-neo-dashboard mx-auto flex w-full max-w-4xl flex-col items-center justify-center py-20 text-center font-sans">
        <div className="neo-box-no-hover bg-white p-8">
          <h2 className="mb-2 text-2xl font-black uppercase text-black">Không tìm thấy đơn hàng #{orderId}</h2>
          <p className="mb-6 text-sm font-medium text-text-muted">
            Đơn hàng không tồn tại hoặc đã bị xóa khỏi hệ thống.
          </p>
          <Link
            href={ROUTES.staff.orders}
            className="btn-primary inline-flex items-center gap-2 px-5! py-2.5! text-xs font-black uppercase"
          >
            <ArrowLeft size={15} /> Quay lại danh sách đơn hàng
          </Link>
        </div>
      </div>
    );
  }

  const orderKind = getOrderKind(order);
  const kindBadge = ORDER_KIND_BADGE[orderKind];
  const orderSteps = getOrderSteps(orderKind, order.status);
  const currentStepIndex = getStepIndex(order.status, orderKind);
  const badge = BADGE_CONFIG[order.status] || {
    label: order.status,
    bg: "bg-gray-700",
    text: "text-white",
  };

  // Điều kiện được phép bấm "Chuẩn bị hàng" -> Dispatch sang AhaMove
  const isReadyStatus =
    order.status === "PROCESSING" ||
    order.status === "PARTIALLY_FULFILLED" ||
    order.status === "Preparing" ||
    order.status === "HandedOver" ||
    order.status === "Confirmed";

  const hasPhysicalItem = orderKind !== "DIGITAL";
  const rawDeliveryStatus = order.delivery?.rawStatus || "";
  const isDeliveryNotDispatched =
    !rawDeliveryStatus || ["PENDING", "FAILED", "RETURNED"].includes(rawDeliveryStatus.toUpperCase());

  const canPrepareOrder = isReadyStatus && hasPhysicalItem && isDeliveryNotDispatched;

  const isDeliveryFailedOrder = order.status === "DELIVERY_FAILED";
  const isRefundPendingOrder = order.status === "REFUND";
  const deliveryAttemptCount =
    staffDetail?.delivery?.deliveryAttemptCount ?? order.delivery?.attemptCount ?? 0;
  const maxDeliveryAttempts =
    staffDetail?.delivery?.maxDeliveryAttempts ?? order.delivery?.maxAttempts ?? 3;
  const maxRedeliveryAttempts = Math.max(0, maxDeliveryAttempts - 1);
  const remainingRedeliveries = Math.max(0, maxDeliveryAttempts - deliveryAttemptCount);
  const canRedeliver = isDeliveryFailedOrder && remainingRedeliveries > 0;
  const returnInspectedAt = staffDetail?.delivery?.returnInspectedAt ?? null;
  const returnInspectionNote = staffDetail?.delivery?.returnInspectionNote ?? null;
  const isReturnInspected = Boolean(returnInspectedAt);
  const requiresReturnInspection = isDeliveryFailedOrder && hasPhysicalItem && !isReturnInspected;
  const canPrepareRedeliveryNow = canRedeliver && !requiresReturnInspection;
  const deliveryFailureReason = formatDeliveryFailureReason(
    staffDetail?.delivery?.failureReason || order.delivery?.failureReason,
  ) || null;
  const canStaffCancelUnpaid =
    order.status === "PENDING_PAYMENT" ||
    order.status === "PendingPayment" ||
    order.status === "Pending";
  const canEditDeliveryAddress =
    hasPhysicalItem &&
    isDeliveryNotDispatched &&
    (canStaffCancelUnpaid || isReadyStatus || isDeliveryFailedOrder);

  const canLinkDevices =
    hasPhysicalItem &&
    (order.status === "PROCESSING" ||
      order.status === "PARTIALLY_FULFILLED" ||
      order.status === "Preparing" ||
      order.status === "HandedOver");

  const physicalLineItems = (
    staffDetail?.items?.length
      ? staffDetail.items.map((item) => ({
          orderItemId: item.orderItemId,
          productName: item.productName,
          productType: item.productType ?? "LED",
          quantity: item.quantity,
        }))
      : order.items
          .filter((item) => typeof item.orderItemId === "number")
          .map((item) => ({
            orderItemId: item.orderItemId as number,
            productName: item.name,
            productType: item.productType,
            quantity: item.quantity,
          }))
  ).filter(
    (item) =>
      item.productType !== "CHARACTER" && item.productType !== "SUBSCRIPTION",
  );

  const numericOrderId = Number(order.id);
  const linkedInstancesForOrder = warehouseInstances.filter(
    (inst) => inst.fulfillment?.orderId === numericOrderId,
  );
  const inStockByItemMap = new Map<number, LedInstanceItem[]>();
  for (const line of physicalLineItems) {
    const modelIds = itemModelIdsMap[line.orderItemId] ?? [];
    const seen = new Set<number>();
    const matching: LedInstanceItem[] = [];
    for (const mId of modelIds) {
      for (const inst of inStockByModelId[mId] ?? []) {
        if (inst.status === LedInstanceItem.status.IN_STOCK && !seen.has(inst.instanceId)) {
          seen.add(inst.instanceId);
          matching.push(inst);
        }
      }
    }
    inStockByItemMap.set(line.orderItemId, matching);
  }
  const linkedByItemMap = new Map<number, LedInstanceItem[]>();
  for (const inst of linkedInstancesForOrder) {
    const itemId = inst.fulfillment?.orderItemId;
    if (!itemId) continue;
    const list = linkedByItemMap.get(itemId) ?? [];
    list.push(inst);
    linkedByItemMap.set(itemId, list);
  }

  const totalRequiredLedUnits =
    lastLinkResult?.progress?.orderRequiredCount ??
    physicalLineItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalLinkedLedUnits = Math.max(
    linkedInstancesForOrder.length,
    lastLinkResult?.progress?.orderFulfilledCount ?? 0,
  );

  const handleLinkDevice = async (orderItemId: number) => {
    if (linkingItemId !== null || unlinkingInstanceId !== null) return;
    const rawSerial = serialByItem[orderItemId] ?? "";
    const trimmedSerial = rawSerial.trim();
    if (!trimmedSerial) {
      setFulfillmentError("Vui lòng nhập hoặc chọn Serial Number thiết bị LED.");
      setFulfillmentSuccess("");
      return;
    }

    setLinkingItemId(orderItemId);
    setFulfillmentError("");
    setFulfillmentSuccess("");
    try {
      const res = await apiLinkOrderFulfillmentDevice(order.id, {
        orderItemId,
        serialNumber: trimmedSerial,
      });
      setLastLinkResult(res);
      setSerialByItem((prev) => ({ ...prev, [orderItemId]: "" }));
      setFulfillmentSuccess(
        `Đã gán thiết bị ${res.serialNumber} (${res.modelName}) vào mục #${res.orderItemId}. Tiến độ đơn: ${res.progress.orderFulfilledCount}/${res.progress.orderRequiredCount}.`,
      );
      await refreshAfterDeviceChange().catch(() => undefined);
    } catch (err) {
      setFulfillmentError(
        err instanceof Error ? err.message : "Gán thiết bị LED thất bại.",
      );
    } finally {
      setLinkingItemId(null);
    }
  };

  const handleUnlinkDevice = async (instance: LedInstanceItem) => {
    if (linkingItemId !== null || unlinkingInstanceId !== null) return;
    setUnlinkingInstanceId(instance.instanceId);
    setFulfillmentError("");
    setFulfillmentSuccess("");
    try {
      await apiUnlinkOrderFulfillmentDevice(order.id, instance.instanceId);
      setLastLinkResult(null);
      setFulfillmentSuccess(
        `Đã gỡ thiết bị ${instance.serialNumber} khỏi đơn hàng (trả về trạng thái Trong kho).`,
      );
      await refreshAfterDeviceChange().catch(() => undefined);
    } catch (err) {
      setFulfillmentError(
        err instanceof Error ? err.message : "Gỡ thiết bị LED thất bại.",
      );
    } finally {
      setUnlinkingInstanceId(null);
    }
  };

  // Hành trình vận chuyển chỉ bắt đầu hoạt động khi đơn đã được đóng gói & bàn giao AhaMove
  const isJourneyActive =
    order.status === "SHIPPING" ||
    order.status === "Shipping" ||
    order.status === "DELIVERED" ||
    order.status === "Delivered" ||
    order.status === "COMPLETED" ||
    order.status === "Completed" ||
    order.status === "DELIVERY_FAILED" ||
    order.status === "REFUND" ||
    order.status === "REFUNDED" ||
    Boolean(rawDeliveryStatus && rawDeliveryStatus.toUpperCase() !== "PENDING");

  const handleOpenPrepareModal = () => {
    const physicalQty = order.items
      .filter((i) => i.productType !== "CHARACTER" && i.productType !== "SUBSCRIPTION")
      .reduce((sum, i) => sum + i.quantity, 0);
    setServiceId("SGN-BIKE");
    setWeight(String(Math.max(0.5, Number((physicalQty * 0.8).toFixed(1)) || 1.5)));
    setRemarks("Linh kiện LED dán kính xe dễ vỡ, vui lòng liên hệ trước khi giao.");
    setErrorMessage("");
    setIsPrepareModalOpen(true);
  };

  const handleDispatchPackage = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    const numericWeight = Number(weight);
    if (!serviceId.trim()) {
      setErrorMessage("Vui lòng chọn gói dịch vụ vận chuyển AhaMove.");
      return;
    }
    if (weight.trim() && (!Number.isFinite(numericWeight) || numericWeight <= 0 || numericWeight > 10000)) {
      setErrorMessage("Khối lượng kiện hàng phải lớn hơn 0 và không vượt quá 10.000 kg.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const result = await dispatchOrder(order.id, {
        serviceId: serviceId.trim(),
        remarks: remarks.trim() || null,
        weight: weight.trim() ? numericWeight : null,
      });
      setIsPrepareModalOpen(false);
      setDispatchSuccessBanner({
        trackingNumber: result.trackingNumber,
        trackingUrl: result.trackingUrl,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Không thể bàn giao đơn hàng sang AhaMove."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelOrder = async () => {
    setIsSubmitting(true);
    setErrorMessage("");
    try {
      await updateOrderStatus(order.id, "CANCELED");
      await loadFulfillmentData();
      setIsCancelModalOpen(false);
      setActionSuccessBanner("Đã hủy đơn hàng chưa thanh toán và hoàn lại tồn kho LED.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Hủy đơn hàng thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenInspectReturnModal = () => {
    setErrorMessage("");
    setDamagedInstanceIds([]);
    setInspectionNote(returnInspectionNote || "");
    setIsInspectReturnModalOpen(true);
  };

  const toggleDamagedInstance = (instanceId: number, damaged: boolean) => {
    setDamagedInstanceIds((prev) => {
      if (damaged) {
        return prev.includes(instanceId) ? prev : [...prev, instanceId];
      }
      return prev.filter((id) => id !== instanceId);
    });
  };

  const handleConfirmReturnInspection = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage("");
    setActionSuccessBanner("");
    try {
      const result = await apiInspectReturnedOrder(order.id, {
        damagedInstanceIds,
        note: inspectionNote.trim() || undefined,
      });
      setLastLinkResult(null);
      await queryClient.invalidateQueries({ queryKey: ["led", "instances"] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      await refreshOrders();
      await loadFulfillmentData();
      setIsInspectReturnModalOpen(false);
      setDamagedInstanceIds([]);
      setActionSuccessBanner(
        result.decommissionedInstanceIds.length > 0
          ? `Đã xác nhận tình trạng hàng hoàn: ${result.decommissionedInstanceIds.length} thiết bị LED bị hư đã chuyển sang DECOMMISSIONED và tự động gỡ khỏi đơn hàng (${result.intactInstanceIds.length} thiết bị còn nguyên vẹn ở trạng thái RETURNED). Khi bấm "Chuẩn bị giao lại", bạn có thể gắn thiết bị LED mới thay thế.`
          : `Đã xác nhận tình trạng hàng hoàn: tất cả thiết bị LED còn nguyên vẹn (trạng thái RETURNED). Bạn có thể bấm "Chuẩn bị giao lại" hoặc "Hoàn hàng & Cần hoàn tiền".`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Không thể xác nhận tình trạng hàng hoàn.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrepareRedelivery = async () => {
    if (isSubmitting || !canPrepareRedeliveryNow) return;
    setIsSubmitting(true);
    setErrorMessage("");
    setActionSuccessBanner("");
    const needsReplacementDevice = totalLinkedLedUnits < totalRequiredLedUnits;
    try {
      await updateOrderStatus(order.id, "PROCESSING");
      setLastLinkResult(null);
      await queryClient.invalidateQueries({ queryKey: ["led", "instances"] });
      await refreshOrders();
      await loadFulfillmentData();
      setActionSuccessBanner(
        needsReplacementDevice
          ? "Đã chuyển đơn sang Chờ đóng hàng để giao lại. Thiết bị LED bị hư đã được gỡ khỏi đơn — vui lòng bấm \"Chuẩn bị hàng\" hoặc mục Gán thiết bị bên dưới để gắn thiết bị LED mới (IN_STOCK) trước khi bàn giao AhaMove."
          : "Đã chuyển đơn sang Chờ đóng hàng để giao lại. Thiết bị LED nguyên vẹn đã sẵn sàng — bạn có thể bấm \"Chuẩn bị hàng\" để tạo vận đơn AhaMove mới.",
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Không thể chuyển đơn sang trạng thái giao lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmRefund = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage("");
    setActionSuccessBanner("");
    try {
      await updateOrderStatus(order.id, "REFUND", refundReason.trim() || undefined);
      setLastLinkResult(null);
      await queryClient.invalidateQueries({ queryKey: ["led", "instances"] });
      await refreshOrders();
      await loadFulfillmentData();
      setIsRefundModalOpen(false);
      setRefundReason("");
      setActionSuccessBanner(
        isReturnInspected && totalLinkedLedUnits < totalRequiredLedUnits
          ? "Đã nhập lại kho các thiết bị LED còn nguyên vẹn (giữ nguyên trạng thái DECOMMISSIONED với thiết bị bị hư), thu hồi nhân vật đi kèm (nếu có) và chuyển đơn sang Cần hoàn tiền (REFUND)."
          : "Đã nhập lại tồn kho & chuyển thiết bị LED về kho (IN_STOCK), thu hồi nhân vật đi kèm (nếu có) và chuyển đơn sang Cần hoàn tiền (REFUND). Vui lòng liên hệ khách hàng để chuyển khoản hoàn tiền ngoài hệ thống.",
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Chuyển đơn sang Cần hoàn tiền thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteManualRefund = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage("");
    setActionSuccessBanner("");
    try {
      await updateOrderStatus(order.id, "REFUNDED", refundTransferNote.trim() || undefined);
      await loadFulfillmentData();
      setIsCompleteRefundModalOpen(false);
      setRefundTransferNote("");
      setActionSuccessBanner(
        "Đã xác nhận chuyển khoản hoàn tiền thành công! Đơn hàng đã chuyển sang Đã hoàn tiền (REFUNDED).",
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Xác nhận đã hoàn tiền thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEditAddressModal = () => {
    setErrorMessage("");
    setIsEditAddressModalOpen(true);
  };

  const handleSaveDeliveryAddress = async (payload: UpdateStaffDeliveryAddressRequest) => {
    await updateOrderDeliveryAddress(order.id, payload);
    await loadFulfillmentData();
    setActionSuccessBanner("Đã cập nhật thông tin người nhận, địa chỉ và tọa độ giao hàng.");
  };

  const getTimelineMilestones = () => {
    const upperDelivery = rawDeliveryStatus.toUpperCase();
    const isCompleted =
      order.status === "COMPLETED" ||
      order.status === "Completed" ||
      order.status === "DELIVERED" ||
      order.status === "Delivered" ||
      upperDelivery === "DELIVERED";
    const isDeliveryFailed = order.status === "DELIVERY_FAILED" || upperDelivery === "FAILED";
    const isRefunded = order.status === "REFUND" || order.status === "REFUNDED" || upperDelivery === "RETURNED";
    const isPickedUp = upperDelivery === "PICKED_UP" || upperDelivery === "PICKING_UP";
    const isInTransit = upperDelivery === "SHIPPING" || upperDelivery === "IN_TRANSIT" || upperDelivery === "DRIVING";
    const isAssigned = upperDelivery === "ASSIGNED" || upperDelivery === "ASSIGNING_DRIVER";

    let activeTimelineStep = -1;
    if (isJourneyActive) {
      if (isRefunded) activeTimelineStep = 6;
      else if (isDeliveryFailed) activeTimelineStep = 5;
      else if (isCompleted) activeTimelineStep = 4;
      else if (isInTransit) activeTimelineStep = 3;
      else if (isPickedUp) activeTimelineStep = 2;
      else if (isAssigned || order.status === "SHIPPING" || order.status === "Shipping") activeTimelineStep = 1;
      else activeTimelineStep = 0;
    }

    const baseTime = order.delivery?.createdAt || order.createdAt;

    return [
      {
        index: 0,
        title: "Đang chờ",
        subTitle: "Đơn vận chuyển đã được tạo trên AhaMove",
        time: formatShortTime(baseTime, 0),
      },
      {
        index: 1,
        title: "Đang tìm tài xế",
        subTitle: "Hệ thống AhaMove đang điều phối tài xế nhận đơn",
        time: formatShortTime(baseTime, 2),
      },
      {
        index: 2,
        title: "Đã lấy hàng",
        subTitle: "Đã bàn giao kiện hàng cho tài xế",
        time: formatShortTime(baseTime, 20),
      },
      {
        index: 3,
        title: "Đang giao",
        subTitle: "Tài xế đang trên đường giao hàng đến khách",
        time: formatShortTime(baseTime, 45),
      },
      {
        index: 4,
        title: "Đã giao",
        subTitle: "Đã giao hàng thành công đến khách nhận",
        time: isCompleted ? formatShortTime(baseTime, 75) : undefined,
      },
      {
        index: 5,
        title: "Vận chuyển thất bại",
        subTitle: "Không liên lạc được hoặc giao không thành công",
        time: isDeliveryFailed ? formatShortTime(baseTime, 90) : undefined,
      },
      {
        index: 6,
        title: "Hoàn hàng",
        subTitle: "Đơn hàng được chuyển hoàn về kho",
        time: isRefunded ? formatShortTime(baseTime, 120) : undefined,
      },
    ].map((m) => {
      if (!isJourneyActive) {
        return { ...m, time: undefined, status: "pending" as const };
      }
      let status: "done" | "current" | "pending" = "pending";
      if (isCompleted && m.index <= 4) {
        status = "done";
      } else if (m.index < activeTimelineStep) {
        status = "done";
      } else if (m.index === activeTimelineStep) {
        status = "current";
      }
      return {
        ...m,
        time: status === "pending" ? undefined : m.time,
        status,
      };
    });
  };

  const timelineMilestones = getTimelineMilestones();

  return (
    <div className="manager-neo-dashboard mx-auto flex w-full max-w-[1400px] flex-col gap-5 font-sans text-black">
      {/* Top Navigation & Stepper Bar */}
      <div className="neo-box-no-hover bg-white p-4 md:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b-2 border-black pb-3">
          <Link
            href={ROUTES.staff.orders}
            className="btn-secondary inline-flex items-center gap-1.5 px-3! py-1.5! text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
          >
            <ArrowLeft size={14} /> Quay lại danh sách
          </Link>
          <h2 className="text-sm font-black uppercase tracking-wider text-black">
            Tiến trình xử lý đơn hàng
          </h2>
          <div className="hidden w-12 md:block" />
        </div>

        {/* Stepper */}
        <div className="relative mt-3 flex items-center justify-between overflow-x-auto py-1.5">
          {orderSteps.map((step, idx) => {
            const isDone = idx < currentStepIndex;
            const isCurrent = idx === currentStepIndex;

            return (
              <div key={step.key} className="flex flex-1 items-center">
                <div className="flex flex-col items-center gap-1.5">
                  {isDone ? (
                    <div className="flex items-center gap-1.5">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center border-2 border-black bg-primary text-black">
                        <Check size={14} strokeWidth={3} />
                      </div>
                      <span className="whitespace-pre-line text-center text-xs font-black text-primary-ink">
                        {step.label}
                      </span>
                    </div>
                  ) : isCurrent ? (
                    <div className="flex items-center gap-1.5 border-2 border-black bg-primary px-3 py-1 text-xs font-black text-black shadow-[2px_2px_0_0_#000]">
                      <Truck size={14} className="animate-pulse" />
                      <span>{step.label.toUpperCase().replace("\n", " ")}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center border-2 border-black/30 bg-gray-100 text-gray-400">
                        <Circle size={10} />
                      </div>
                      <span className="whitespace-pre-line text-center text-xs font-bold text-text-muted">
                        {step.label}
                      </span>
                    </div>
                  )}
                </div>

                {idx < orderSteps.length - 1 && (
                  <div className="mx-2 flex-1">
                    {idx < currentStepIndex ? (
                      <div className="h-0.5 w-full bg-black" />
                    ) : (
                      <div className="h-0.5 w-full border-t-2 border-dashed border-gray-300" />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Dispatch Success Notification Banner */}
      {dispatchSuccessBanner && (
        <div
          role="status"
          className="neo-box-no-hover flex flex-wrap items-center justify-between gap-3 border-l-8 border-l-[#2d6a4f] bg-primary/25 px-4 py-3 text-xs font-bold text-black sm:text-sm"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="shrink-0 text-primary-ink" />
            <span>
              Đóng gói và bàn giao AhaMove thành công! Mã vận đơn:{" "}
              <strong className="font-mono">#{dispatchSuccessBanner.trackingNumber}</strong>
            </span>
          </div>
          <div className="flex items-center gap-3">
            {dispatchSuccessBanner.trackingUrl && (() => {
              const tracking = resolveAhamoveTrackingUrl(dispatchSuccessBanner.trackingUrl);
              if (!tracking) return null;
              return (
                <a
                  href={tracking.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-black uppercase text-primary-ink underline"
                >
                  <ExternalLink size={13} /> Theo dõi hành trình tài xế
                </a>
              );
            })()}
            <button
              type="button"
              onClick={() => setDispatchSuccessBanner(null)}
              className="btn-secondary p-1!"
              aria-label="Đóng thông báo"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Action Success Notification Banner */}
      {actionSuccessBanner && (
        <div
          role="status"
          className="neo-box-no-hover flex flex-wrap items-center justify-between gap-3 border-l-8 border-l-[#2d6a4f] bg-primary/25 px-4 py-3 text-xs font-bold text-black sm:text-sm"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="shrink-0 text-primary-ink" />
            <span>{actionSuccessBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccessBanner("")}
            className="btn-secondary p-1!"
            aria-label="Đóng thông báo"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Delivery Failed Alert & Action Panel */}
      {isDeliveryFailedOrder && (
        <div
          role="alert"
          className="neo-box-no-hover border-l-8 border-l-orange-500 bg-[#fff7ed] p-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle size={20} className="mt-0.5 shrink-0 text-orange-700" />
              <div className="space-y-1.5 text-sm text-black">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-black uppercase">Đơn hàng giao thất bại — Cần nhân viên xử lý</p>
                  <span className="border border-black bg-[#fed7aa] px-2 py-0.5 text-[11px] font-black text-black">
                    Số lần giao: {deliveryAttemptCount}/{maxDeliveryAttempts}
                    {remainingRedeliveries > 0
                      ? ` (Còn ${remainingRedeliveries}/${maxRedeliveryAttempts} lần giao lại)`
                      : " (Đã hết lượt giao lại)"}
                  </span>
                  {hasPhysicalItem && (
                    <span
                      className={`border border-black px-2 py-0.5 text-[11px] font-black uppercase text-black ${
                        isReturnInspected ? "bg-primary" : "bg-[#fef08a]"
                      }`}
                    >
                      {isReturnInspected ? "Đã kiểm tra hàng hoàn" : "Chưa kiểm tra hàng hoàn"}
                    </span>
                  )}
                </div>
                {deliveryFailureReason && (
                  <p className="text-xs font-medium text-black">
                    <strong>Lý do từ đơn vị vận chuyển:</strong> {deliveryFailureReason}
                  </p>
                )}

                {hasPhysicalItem && isReturnInspected && (
                  <div className="border-2 border-black bg-white px-3 py-2 text-xs">
                    <p className="font-black text-black">
                      Đã xác nhận tình trạng hàng hoàn
                      {returnInspectedAt
                        ? ` lúc ${new Date(returnInspectedAt).toLocaleString("vi-VN")}`
                        : ""}
                    </p>
                    {returnInspectionNote && (
                      <p className="mt-0.5 font-medium text-text-muted">
                        <strong>Ghi chú kiểm tra:</strong> {returnInspectionNote}
                      </p>
                    )}
                    {totalLinkedLedUnits < totalRequiredLedUnits ? (
                      <p className="mt-1 font-bold text-red-700">
                        Có {totalRequiredLedUnits - totalLinkedLedUnits} thiết bị LED bị hư đã được chuyển sang{" "}
                        <span className="font-mono">DECOMMISSIONED</span> và tự động gỡ khỏi đơn hàng. Khi bấm{" "}
                        <strong>Chuẩn bị giao lại</strong>, bạn sẽ cần gắn thiết bị LED mới (IN_STOCK) thay thế.
                      </p>
                    ) : (
                      <p className="mt-1 font-bold text-primary-ink">
                        Tất cả {totalLinkedLedUnits} thiết bị LED còn nguyên vẹn (trạng thái RETURNED), sẵn sàng giao lại hoặc nhập kho hoàn tiền.
                      </p>
                    )}
                  </div>
                )}

                <p className="text-xs font-medium text-text-muted">
                  {requiresReturnInspection
                    ? "Trước khi bấm \"Chuẩn bị giao lại\", nhân viên bắt buộc phải xác nhận tình trạng hàng hoàn (còn nguyên vẹn hay bị hư hỏng). Nếu thiết bị LED bị hư, hệ thống sẽ chuyển sang DECOMMISSIONED và tự động gỡ khỏi đơn để bạn gắn thiết bị mới."
                    : canRedeliver
                      ? "Bạn có thể sửa thông tin người nhận (nếu cần) rồi chọn \"Chuẩn bị giao lại\" để tạo vận đơn AhaMove mới, hoặc chọn \"Hoàn hàng & Cần hoàn tiền\" nếu khách không nhận nữa."
                      : `Đơn hàng đã đạt giới hạn tối đa ${maxRedeliveryAttempts} lần giao lại. Vui lòng thực hiện "Hoàn hàng & Cần hoàn tiền" để nhập lại kho thiết bị LED còn nguyên vẹn và thu hồi nhân vật số đi kèm.`}
                </p>
                {errorMessage && !isRefundModalOpen && !isEditAddressModalOpen && !isInspectReturnModalOpen && (
                  <p className="pt-1 text-xs font-bold text-red-700">{errorMessage}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasPhysicalItem && (!isReturnInspected || linkedInstancesForOrder.length > 0) && (
                <button
                  type="button"
                  onClick={handleOpenInspectReturnModal}
                  disabled={isSubmitting}
                  className={`${
                    isReturnInspected ? "btn-secondary" : "btn-primary"
                  } inline-flex items-center gap-1.5 px-3.5! py-1.5! text-xs font-black uppercase`}
                >
                  <ClipboardCheck size={14} />
                  {isReturnInspected ? "Kiểm tra lại hàng hoàn" : "Xác nhận tình trạng hàng hoàn"}
                </button>
              )}
              <button
                type="button"
                onClick={() => void handlePrepareRedelivery()}
                disabled={isSubmitting || !canPrepareRedeliveryNow}
                title={
                  !canRedeliver
                    ? `Đã đạt tối đa ${maxRedeliveryAttempts} lần giao lại`
                    : requiresReturnInspection
                      ? "Vui lòng xác nhận tình trạng hàng hoàn trước khi chuẩn bị giao lại"
                      : "Chuyển đơn về Chờ đóng hàng để tạo vận đơn giao lại"
                }
                className="btn-primary inline-flex items-center gap-1.5 px-3.5! py-1.5! text-xs font-black uppercase disabled:opacity-50"
              >
                <RefreshCw size={13} className={isSubmitting ? "animate-spin" : ""} />
                Chuẩn bị giao lại
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage("");
                  setRefundReason(deliveryFailureReason || "");
                  setIsRefundModalOpen(true);
                }}
                disabled={isSubmitting}
                className="btn-danger inline-flex items-center gap-1.5 px-3.5! py-1.5! text-xs font-black uppercase"
              >
                <RotateCcw size={13} /> Hoàn hàng &amp; Cần hoàn tiền
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Refund Pending Action Banner (REFUND -> REFUNDED) */}
      {isRefundPendingOrder && (
        <div
          role="alert"
          className="neo-box-no-hover border-l-8 border-l-amber-500 bg-[#fefce8] p-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <RotateCcw size={20} className="mt-0.5 shrink-0 text-amber-800" />
              <div className="space-y-1.5 text-sm text-black">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-black uppercase">Đơn hàng cần hoàn tiền — Chờ nhân viên chuyển khoản</p>
                  <span className="border border-black bg-[#fde047] px-2 py-0.5 font-mono text-[11px] font-black text-black">
                    Số tiền hoàn: {formatPrice(order.total)}
                  </span>
                </div>
                <p className="text-xs font-medium text-black">
                  Tồn kho mẫu LED và trạng thái thiết bị LED đã được trả về <strong>Trong kho (IN_STOCK)</strong>.
                  Vì SePay không hỗ trợ API hoàn tiền tự động, vui lòng liên hệ khách hàng để lấy số tài khoản ngân hàng,
                  tự chuyển khoản hoàn tiền ngoài hệ thống rồi bấm xác nhận bên dưới.
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border border-black/20 bg-white px-3 py-2 text-xs">
                  <span>
                    <strong>Khách hàng:</strong>{" "}
                    {order.address.fullName || order.customer.fullName || "—"}
                  </span>
                  <span>
                    <strong>SĐT:</strong>{" "}
                    <span className="font-mono font-bold">
                      {order.address.phoneNumber || "—"}
                    </span>
                  </span>
                  {order.customer.email && (
                    <span>
                      <strong>Email:</strong> {order.customer.email}
                    </span>
                  )}
                </div>
                {deliveryFailureReason && (
                  <p className="text-xs font-medium text-text-muted">
                    <strong>Ghi chú / Lý do hoàn:</strong> {deliveryFailureReason}
                  </p>
                )}
                {errorMessage && !isCompleteRefundModalOpen && (
                  <p className="pt-1 text-xs font-bold text-red-700">{errorMessage}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setErrorMessage("");
                  setRefundTransferNote("");
                  setIsCompleteRefundModalOpen(true);
                }}
                disabled={isSubmitting}
                className="btn-primary inline-flex items-center gap-1.5 px-4! py-2! text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
              >
                <CheckCircle2 size={14} />
                Xác nhận đã chuyển khoản hoàn tiền
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order Header: ID, Badge, Date & Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-2 border-black border-l-8 border-l-primary bg-white px-5 py-4 shadow-[4px_4px_0_0_#000]">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-mono text-xl font-black uppercase tracking-tight text-black sm:text-2xl">
            Đơn hàng #ORD-{order.id}
          </h1>
          <span
            className={`border border-black px-2.5 py-0.5 text-[11px] font-black uppercase shadow-[1px_1px_0_0_#000] ${badge.bg} ${badge.text}`}
          >
            {badge.label}
          </span>
          <span className={`px-2 py-0.5 text-[11px] font-black uppercase ${kindBadge.className}`}>
            Loại: {kindBadge.label}
          </span>
          <span className="font-mono text-xs font-semibold text-text-muted">
            Ngày tạo: {formatDate(order.createdAt)}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {canPrepareOrder && (
            <button
              type="button"
              onClick={handleOpenPrepareModal}
              className="btn-primary inline-flex items-center gap-1.5 px-4! py-1.5! text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
            >
              <Package size={14} /> Chuẩn bị hàng
            </button>
          )}

          {canStaffCancelUnpaid && (
            <button
              type="button"
              onClick={() => {
                setErrorMessage("");
                setIsCancelModalOpen(true);
              }}
              className="btn-danger inline-flex items-center gap-1.5 px-3.5! py-1.5! text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
            >
              <XCircle size={14} /> Hủy đơn
            </button>
          )}
        </div>
      </div>

      {/* Main Content Layout: 2 Columns */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(360px,1fr)]">
        {/* Left Column: Danh sách sản phẩm & Quét/Gán thiết bị LED */}
        <div className="flex flex-col gap-5">
        <div className="neo-box-no-hover bg-white p-5">
          <h2 className="mb-4 border-b-2 border-black pb-2.5 text-sm font-black uppercase tracking-wider text-black">
            Danh sách sản phẩm
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[550px] border-collapse text-left text-xs text-black">
              <thead>
                <tr className="border-b-2 border-black bg-[#e9f5ed] text-[11px] font-black uppercase tracking-wider text-black">
                  <th className="px-3 py-2.5 text-left">Ảnh</th>
                  <th className="px-3 py-2.5 text-left">Tên</th>
                  <th className="px-3 py-2.5 text-left">Phân loại</th>
                  <th className="px-3 py-2.5 text-right">Đơn giá</th>
                  <th className="px-3 py-2.5 text-center">SL</th>
                  <th className="px-3 py-2.5 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-black/10">
                {order.items.map((item, index) => {
                  const isCharacter = item.productType === "CHARACTER";
                  const isLed = item.productType === "LED_MODEL";

                  return (
                    <tr key={`${item.id}-${index}`} className="hover:bg-[#f3faf5]">
                      <td className="px-3 py-3">
                        <div className="flex h-12 w-12 items-center justify-center overflow-hidden border-2 border-black bg-gray-100">
                          {item.previewUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.previewUrl}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="text-lg">🦊</div>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-xs font-black text-black">{item.name}</p>
                        <p className="mt-0.5 text-[11px] font-medium text-text-muted">
                          {isCharacter
                            ? "Đã cấp trực tiếp"
                            : isLed
                            ? "Thiết bị phần cứng"
                            : "Sản phẩm hệ thống"}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        {isCharacter ? (
                          <span className="inline-block whitespace-nowrap border border-black bg-[#ede9fe] px-2 py-0.5 text-[10px] font-black uppercase text-black">
                            Vật phẩm ảo (Digital)
                          </span>
                        ) : isLed ? (
                          <span className="inline-block whitespace-nowrap border border-black bg-[#e0f2fe] px-2 py-0.5 text-[10px] font-black uppercase text-black">
                            Bảng LED (Vật lý)
                          </span>
                        ) : (
                          <span className="inline-block whitespace-nowrap border border-black bg-primary/40 px-2 py-0.5 text-[10px] font-black uppercase text-black">
                            Gói combo (Bundle)
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-black">
                        {formatPrice(item.price)}
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-black text-black">
                        {item.quantity}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-black text-black">
                        {formatPrice(item.price * item.quantity)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pricing Summary Block */}
          <div className="mt-5 flex flex-col items-end gap-1.5 border-t-2 border-black pt-4 text-xs">
            <div className="flex w-64 justify-between font-semibold text-text-muted">
              <span>Tạm tính:</span>
              <span className="font-mono font-bold text-black">{formatPrice(order.subtotal)}</span>
            </div>
            <div className="flex w-64 justify-between font-semibold text-text-muted">
              <span>Phí vận chuyển:</span>
              <span className="font-mono font-bold text-black">{formatPrice(order.shipping)}</span>
            </div>
            <div className="flex w-64 justify-between font-semibold text-text-muted">
              <span>Giảm giá:</span>
              <span className="font-mono font-bold text-black">{formatPrice(0)}</span>
            </div>
            <div className="mt-1 flex w-64 justify-between border-t-2 border-dashed border-gray-300 pt-2 text-sm font-black uppercase text-black">
              <span>Tổng cộng:</span>
              <span className="font-mono">{formatPrice(order.total)}</span>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5 border border-black bg-[#e9f5ed] px-2.5 py-1 text-xs font-black text-primary-ink">
              <CheckCircle2 size={14} />
              <span>
                {order.paymentStatus === "Paid"
                  ? `Đã thanh toán (SePay - ${formatDate(order.paidAt || order.createdAt)})`
                  : "Chờ thanh toán (SePay)"}
              </span>
            </div>
          </div>
        </div>
        </div>

        {/* Right Column: 2 Cards */}
        <div className="flex flex-col gap-5">
          {/* Card 1: Thông tin giao hàng */}
          <div className="neo-box-no-hover bg-white p-5">
            <div className="mb-4 flex items-center justify-between gap-2 border-b-2 border-black pb-2.5">
              <h2 className="text-sm font-black uppercase tracking-wider text-black">
                Thông tin giao hàng
              </h2>
              {canEditDeliveryAddress && (
                <button
                  type="button"
                  onClick={handleOpenEditAddressModal}
                  className="btn-secondary inline-flex items-center gap-1.5 px-2.5! py-1! text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000]"
                >
                  <Pencil size={12} /> Cập nhật địa chỉ
                </button>
              )}
            </div>
            <div className="flex flex-col gap-2 text-xs">
              <p>
                <strong className="font-black uppercase text-black">Khách hàng: </strong>
                <span className="font-semibold text-black">
                  {staffDetail?.delivery?.recipientName || order.address.fullName || order.customer.fullName}
                </span>
              </p>
              <p>
                <strong className="font-black uppercase text-black">Điện thoại: </strong>
                <span className="font-mono font-semibold text-black">
                  {staffDetail?.delivery?.recipientPhone || order.address.phoneNumber || "—"}
                </span>
              </p>
              <p>
                <strong className="font-black uppercase text-black">Địa chỉ: </strong>
                <span className="font-medium text-black">
                  {staffDetail?.delivery?.fullAddress || order.address.fullAddress}
                </span>
              </p>
              <p>
                <strong className="font-black uppercase text-black">Ghi chú: </strong>
                <span className="font-medium text-text-muted">Giao giờ hành chính, gọi trước khi giao.</span>
              </p>

              <div className="mt-2 border-2 border-black bg-[#f7fbf8] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase text-text-muted">Đơn vị giao hàng:</span>
                  <span className="text-xs font-black text-black">AhaMove (Hỏa tốc)</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase text-text-muted">Mã vận đơn:</span>
                  <span className="font-mono text-xs font-black text-primary-ink">
                    {isJourneyActive
                      ? order.delivery?.orderId || `DEL-${order.id}`
                      : "Chưa tạo vận đơn"}
                  </span>
                </div>
                {hasPhysicalItem && (
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase text-text-muted">Lượt giao hàng:</span>
                    <span className="font-mono text-xs font-black text-black">
                      {deliveryAttemptCount}/{maxDeliveryAttempts} (tối đa {maxRedeliveryAttempts} lần giao lại)
                    </span>
                  </div>
                )}
                {deliveryFailureReason && (
                  <div className="mt-2 border border-black bg-[#fed7aa] px-2.5 py-1.5 text-xs font-medium text-black">
                    <strong>Ghi chú sự cố:</strong> {deliveryFailureReason}
                  </div>
                )}
                {typeof order.delivery?.carrierFee === "number" && (
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase text-text-muted">Cước AhaMove:</span>
                    <span className="font-mono text-xs font-black text-black">
                      {formatPrice(order.delivery.carrierFee)}
                    </span>
                  </div>
                )}
                {order.delivery?.trackingUrl && (() => {
                  const tracking = resolveAhamoveTrackingUrl(order.delivery.trackingUrl);
                  if (!tracking) return null;
                  return (
                    <div className="mt-2.5 flex flex-wrap items-center justify-end gap-3">
                      {tracking.canEmbed && (
                        <button
                          type="button"
                          onClick={() => {
                            document
                              .getElementById("staff-ahamove-tracking-map")
                              ?.scrollIntoView({ behavior: "smooth", block: "start" });
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-black uppercase text-black underline"
                        >
                          <MapPin size={12} /> Xem bản đồ trực tiếp
                        </button>
                      )}
                      <a
                        href={tracking.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-black uppercase text-primary-ink underline"
                      >
                        <ExternalLink size={12} /> Mở trên AhaMove
                      </a>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Card 2: Hành trình vận chuyển */}
          <div className="neo-box-no-hover bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-2.5">
              <h2 className="text-sm font-black uppercase tracking-wider text-black">
                Hành trình vận chuyển
              </h2>
              {isJourneyActive ? (
                <span className="inline-flex items-center gap-1.5 border border-black bg-primary px-2 py-0.5 text-[10px] font-black uppercase text-black">
                  <span className="h-1.5 w-1.5 animate-ping bg-black" />
                  Đang hoạt động
                </span>
              ) : (
                <span className="inline-flex items-center border border-black bg-gray-100 px-2 py-0.5 text-[10px] font-black uppercase text-text-muted">
                  Chưa kích hoạt
                </span>
              )}
            </div>

            {!isJourneyActive && (
              <div className="mb-4 border-2 border-dashed border-black/30 bg-[#f7fbf8] px-3 py-2 text-xs font-medium text-text-muted">
                Hành trình sẽ tự động kích hoạt sau khi bạn bấm{" "}
                <strong className="font-black text-black">Chuẩn bị hàng</strong> ➔{" "}
                <strong className="font-black text-black">Đóng gói hàng</strong> để bàn giao cho AhaMove.
              </div>
            )}

            <div className="relative flex flex-col gap-3.5 pl-2">
              {timelineMilestones.map((milestone, idx) => {
                const isLast = idx === timelineMilestones.length - 1;

                return (
                  <div key={milestone.title} className="relative flex items-start gap-3">
                    {!isLast && (
                      <div
                        className={`absolute left-[7px] top-[18px] bottom-[-14px] w-0.5 ${
                          milestone.status === "done" ? "bg-black" : "bg-gray-200"
                        }`}
                      />
                    )}

                    <div className="relative z-10 shrink-0">
                      {milestone.status === "done" ? (
                        <div className="flex h-4 w-4 items-center justify-center border border-black bg-primary text-black">
                          <Check size={10} strokeWidth={3} />
                        </div>
                      ) : milestone.status === "current" ? (
                        <div className="flex h-4 w-4 items-center justify-center border-2 border-black bg-[#fef08a]">
                          <div className="h-1.5 w-1.5 bg-black" />
                        </div>
                      ) : (
                        <div className="h-4 w-4 border-2 border-gray-300 bg-white" />
                      )}
                    </div>

                    <div className="flex-1 pb-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {milestone.time && (
                          <span className="font-mono text-[11px] font-bold text-text-muted">
                            {milestone.time} -
                          </span>
                        )}
                        <span
                          className={`text-xs font-black ${
                            milestone.status === "done"
                              ? "text-primary-ink"
                              : milestone.status === "current"
                              ? "text-black"
                              : "text-gray-400"
                          }`}
                        >
                          {milestone.title}
                        </span>
                      </div>
                      {milestone.status !== "pending" && milestone.subTitle && (
                        <p className="mt-0.5 text-[11px] font-medium text-text-muted">{milestone.subTitle}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Embedded AhaMove Live Tracking Map */}
      {order.delivery?.trackingUrl && (
        <AhamoveTrackingEmbed
          trackingUrl={order.delivery.trackingUrl}
          trackingNumber={order.delivery.orderId}
          variant="staff"
          sectionId="staff-ahamove-tracking-map"
        />
      )}

      {/* Pop-up Chuẩn bị hàng & Đóng gói hàng (POST /api/management/staff/orders/{id}/dispatch) */}
      {isPrepareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="prepare-order-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleDispatchPackage}
            className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden border-2 border-black bg-white shadow-[6px_6px_0_0_#000]"
          >
            {/* Header Pop-up */}
            <div className="flex items-center justify-between border-b-2 border-black bg-[#f7fbf8] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center border-2 border-black bg-primary text-black shadow-[2px_2px_0_0_#000]">
                  <Package size={18} />
                </div>
                <div>
                  <h3 id="prepare-order-title" className="text-sm font-black uppercase text-black sm:text-base">
                    Chuẩn bị hàng &amp; Bàn giao vận chuyển AhaMove
                  </h3>
                  <p className="text-xs font-medium text-text-muted">
                    Đơn hàng #ORD-{order.id} · Truy xuất thông tin khách hàng &amp; kiện hàng trước khi xuất kho
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPrepareModalOpen(false)}
                disabled={isSubmitting}
                className="btn-secondary p-1.5!"
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body Pop-up (Scrollable, 2-column spacious layout) */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Cột trái: Thông tin nhận hàng + Quét/Gán thiết bị LED */}
                <div className="flex flex-col gap-5 lg:col-span-7">
                  {/* 1. Thông tin khách hàng & Địa chỉ giao hàng truy xuất từ đơn hàng */}
                  <section className="border-2 border-black bg-[#f7fbf8] p-4">
                    <h4 className="mb-3 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-black">
                      <User size={14} /> Thông tin khách hàng nhận hàng
                    </h4>
                    <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                      <div>
                        <span className="text-gray-500">Người nhận:</span>
                        <p className="mt-0.5 font-bold text-gray-900">
                          {staffDetail?.delivery?.recipientName || order.address.fullName || order.customer.fullName}
                        </p>
                      </div>
                      <div>
                        <span className="flex items-center gap-1 text-gray-500">
                          <Phone size={11} /> Số điện thoại:
                        </span>
                        <p className="mt-0.5 font-bold text-gray-900">
                          {staffDetail?.delivery?.recipientPhone || order.address.phoneNumber || "Chưa có số điện thoại"}
                        </p>
                      </div>
                      {order.customer.email && (
                        <div className="sm:col-span-2">
                          <span className="text-gray-500">Email khách hàng:</span>
                          <p className="mt-0.5 font-semibold text-gray-800">{order.customer.email}</p>
                        </div>
                      )}
                      <div className="sm:col-span-2">
                        <span className="flex items-center gap-1 text-gray-500">
                          <MapPin size={11} /> Địa chỉ giao hàng:
                        </span>
                        <p className="mt-0.5 font-bold text-gray-900">
                          {staffDetail?.delivery?.fullAddress || order.address.fullAddress}
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* 2b. Quét QR / Gán Serial Number thiết bị LED thực tế */}
                  {hasPhysicalItem && (
                    <FulfillmentDevicesPanel
                      compact
                      orderId={order.id}
                      physicalLineItems={physicalLineItems}
                      linkedByItemMap={linkedByItemMap}
                      inStockByItemMap={inStockByItemMap}
                      totalLinked={totalLinkedLedUnits}
                      totalRequired={totalRequiredLedUnits}
                      canLink={canLinkDevices}
                      isLoading={loadingFulfillment}
                      serialByItem={serialByItem}
                      onSerialChange={(itemId, value) =>
                        setSerialByItem((prev) => ({ ...prev, [itemId]: value }))
                      }
                      linkingItemId={linkingItemId}
                      unlinkingInstanceId={unlinkingInstanceId}
                      errorMessage={fulfillmentError}
                      successMessage={fulfillmentSuccess}
                      onRefresh={() => void loadFulfillmentData()}
                      onLink={(itemId) => void handleLinkDevice(itemId)}
                      onUnlink={(instance) => void handleUnlinkDevice(instance)}
                    />
                  )}
                </div>

                {/* Cột phải: Sản phẩm cần đóng gói + Thông số AhaMove */}
                <div className="flex flex-col gap-5 lg:col-span-5">
                  {/* 2. Danh sách sản phẩm trong đơn hàng cần đóng gói */}
                  <section className="border-2 border-black bg-white p-4">
                    <div className="mb-3 flex items-center justify-between border-b-2 border-black pb-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-black">
                        Sản phẩm cần đóng gói ({order.items.length} mặt hàng)
                      </h4>
                      <span className="font-mono text-xs font-black text-primary-ink">
                        Tổng giá trị: {formatPrice(order.total)}
                      </span>
                    </div>
                    <div className="divide-y-2 divide-black/10">
                      {order.items.map((item, idx) => (
                        <div
                          key={`${item.id}-${idx}`}
                          className="flex items-center justify-between gap-3 py-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="h-9 w-9 shrink-0 overflow-hidden border-2 border-black bg-gray-100">
                              {item.previewUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={item.previewUrl}
                                  alt={item.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="grid h-full w-full place-items-center text-sm">📦</div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-black text-black">{item.name}</p>
                              <p className="text-[11px] font-medium text-text-muted">
                                {item.productType === "CHARACTER"
                                  ? "Vật phẩm ảo (Đã cấp trực tiếp)"
                                  : item.productType === "LED_MODEL"
                                  ? "Bảng LED (Cần đóng gói vật lý)"
                                  : "Gói Combo"}
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-mono font-black text-black">× {item.quantity}</p>
                            <p className="font-mono text-[11px] font-semibold text-text-muted">
                              {formatPrice(item.price * item.quantity)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* 3. Thông số bàn giao AhaMove */}
                  <section className="flex flex-col gap-3 border-2 border-black bg-[#e9f5ed] p-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-black">
                      <Truck size={14} /> Thông số điều phối AhaMove
                    </h4>

                    <div>
                      <label htmlFor="dispatch-service-id" className="text-xs font-black uppercase text-black">
                        Gói dịch vụ vận chuyển <span className="text-red-600">*</span>
                      </label>
                      <select
                        id="dispatch-service-id"
                        value={serviceId}
                        onChange={(e) => setServiceId(e.target.value)}
                        className="mt-1 w-full border-2 border-black bg-white px-3 py-2 text-xs font-bold text-black outline-none"
                      >
                        {AHAMOVE_SERVICES.map((svc) => (
                          <option key={svc.id} value={svc.id}>
                            {svc.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                      <div>
                        <label htmlFor="dispatch-weight" className="whitespace-nowrap text-xs font-black uppercase text-black">
                          Khối lượng kiện hàng (kg)
                        </label>
                        <input
                          id="dispatch-weight"
                          type="number"
                          step="0.1"
                          min="0.1"
                          max="10000"
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                          placeholder="1.5"
                          className="mt-1 w-full border-2 border-black bg-white px-3 py-2 font-mono text-xs font-bold text-black outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-black uppercase text-black">Đơn vị giao vận</label>
                        <input
                          readOnly
                          value="AhaMove Partner v3"
                          className="mt-1 w-full border-2 border-black bg-gray-100 px-3 py-2 text-xs font-bold text-text-muted"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="dispatch-remarks" className="text-xs font-black uppercase text-black">
                        Ghi chú dặn dò tài xế
                      </label>
                      <textarea
                        id="dispatch-remarks"
                        rows={3}
                        maxLength={500}
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="Ví dụ: Linh kiện LED dễ vỡ, gọi trước khi giao..."
                        className="mt-1 w-full border-2 border-black bg-white px-3 py-2 text-xs font-medium text-black outline-none"
                      />
                    </div>
                  </section>
                </div>
              </div>

              {errorMessage && !isEditAddressModalOpen && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 border-2 border-black bg-[#fee2e2] p-3 text-xs font-bold text-red-800"
                >
                  <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            {/* Footer Pop-up với nút "Đóng gói hàng" */}
            <div className="flex items-center justify-end gap-2.5 border-t-2 border-black bg-[#f7fbf8] px-6 py-4">
              <button
                type="button"
                onClick={() => setIsPrepareModalOpen(false)}
                disabled={isSubmitting}
                className="btn-secondary px-4! py-2! text-xs font-black uppercase"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary inline-flex items-center gap-2 px-5! py-2! text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
              >
                <Truck size={15} />
                {isSubmitting ? "Đang gửi đơn AhaMove..." : "Đóng gói hàng"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Hủy đơn */}
      {isCancelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md border-2 border-black bg-white p-6 shadow-[6px_6px_0_0_#000]">
            <div className="flex items-center gap-2 text-red-700">
              <AlertTriangle size={20} />
              <h3 className="text-base font-black uppercase text-black">Xác nhận hủy đơn hàng</h3>
            </div>
            <p className="mt-2 text-xs font-medium text-text-muted">
              Bạn có chắc chắn muốn hủy đơn hàng <strong className="text-black">#ORD-{order.id}</strong> không? Hành động này sẽ
              đổi trạng thái đơn thành <strong className="font-mono text-black">CANCELED</strong>.
            </p>

            {errorMessage && (
              <p className="mt-3 text-xs font-bold text-red-700">{errorMessage}</p>
            )}

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(false)}
                disabled={isSubmitting}
                className="btn-secondary px-4! py-2! text-xs font-black uppercase"
              >
                Không, giữ lại
              </button>
              <button
                type="button"
                onClick={handleCancelOrder}
                disabled={isSubmitting}
                className="btn-danger px-4! py-2! text-xs font-black uppercase"
              >
                {isSubmitting ? "Đang hủy..." : "Xác nhận hủy đơn"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xác nhận tình trạng hàng hoàn trước khi giao lại / hoàn tiền */}
      {isInspectReturnModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-return-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden border-2 border-black bg-white shadow-[6px_6px_0_0_#000]">
            <div className="flex items-center justify-between border-b-2 border-black bg-[#f7fbf8] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center border-2 border-black bg-primary text-black shadow-[2px_2px_0_0_#000]">
                  <ClipboardCheck size={18} />
                </div>
                <div>
                  <h3 id="inspect-return-modal-title" className="text-sm font-black uppercase text-black sm:text-base">
                    Xác nhận tình trạng hàng hoàn — #ORD-{order.id}
                  </h3>
                  <p className="text-xs font-medium text-text-muted">
                    Kiểm tra từng thiết bị LED trả về trước khi chuẩn bị giao lại hoặc hoàn tiền.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsInspectReturnModalOpen(false)}
                disabled={isSubmitting}
                className="btn-secondary p-1.5!"
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <div className="border-2 border-black bg-[#fefce8] px-3.5 py-2.5 text-xs font-medium text-black">
                <ul className="list-disc space-y-1 pl-4">
                  <li>
                    <strong>Nguyên vẹn:</strong> Giữ nguyên gắn với đơn và để trạng thái thiết bị ở{" "}
                    <strong className="font-mono">RETURNED (Đã hoàn trả)</strong>.
                  </li>
                  <li>
                    <strong>Bị hư hỏng:</strong> Chuyển thiết bị sang{" "}
                    <strong className="font-mono text-red-700">DECOMMISSIONED (Bị hư / Ngừng lưu hành)</strong> và{" "}
                    <strong>tự động gỡ khỏi đơn hàng</strong> để có thể gắn thiết bị mới thay thế khi giao lại.
                  </li>
                </ul>
              </div>

              {linkedInstancesForOrder.length === 0 ? (
                <div className="border-2 border-dashed border-black/40 bg-[#f7fbf8] p-4 text-center text-xs font-medium text-text-muted">
                  Hiện không còn thiết bị LED nào đang gắn với đơn hàng này (đã được gỡ trước đó). Bấm xác nhận để hoàn tất kiểm tra.
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs font-black uppercase tracking-wider text-black">
                    Danh sách thiết bị LED gắn với đơn ({linkedInstancesForOrder.length})
                  </p>
                  {linkedInstancesForOrder.map((inst) => {
                    const isDamaged = damagedInstanceIds.includes(inst.instanceId);
                    return (
                      <div
                        key={inst.instanceId}
                        className={`border-2 border-black p-3.5 transition-colors ${
                          isDamaged ? "bg-[#fee2e2]" : "bg-white"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <Cpu size={14} className="text-primary-ink" />
                              <span className="font-mono text-xs font-black text-black">
                                {inst.serialNumber}
                              </span>
                              <span className="border border-black bg-[#fef08a] px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                                {inst.status === "RETURNED"
                                  ? "Đã hoàn trả"
                                  : inst.status === "IN_TRANSIT"
                                    ? "Đang vận chuyển"
                                    : inst.status}
                              </span>
                            </div>
                            <p className="font-mono text-[11px] font-semibold text-text-muted">
                              {inst.modelName || `Model #${inst.modelId}`} · MAC: {inst.macAddress}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleDamagedInstance(inst.instanceId, false)}
                              disabled={isSubmitting}
                              className={`cursor-pointer border-2 border-black px-3 py-1.5 text-[11px] font-black uppercase transition ${
                                !isDamaged
                                  ? "bg-primary text-black shadow-[2px_2px_0_0_#000]"
                                  : "bg-white text-black hover:bg-gray-100"
                              }`}
                            >
                              Nguyên vẹn
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleDamagedInstance(inst.instanceId, true)}
                              disabled={isSubmitting}
                              className={`cursor-pointer border-2 border-black px-3 py-1.5 text-[11px] font-black uppercase transition ${
                                isDamaged
                                  ? "bg-red-600 text-white shadow-[2px_2px_0_0_#000]"
                                  : "bg-white text-red-700 hover:bg-red-50"
                              }`}
                            >
                              Bị hư hỏng
                            </button>
                          </div>
                        </div>

                        {isDamaged && (
                          <p className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-red-800">
                            <ShieldAlert size={13} className="shrink-0" />
                            Sẽ chuyển sang DECOMMISSIONED và tự động gỡ khỏi đơn hàng này.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div>
                <label
                  htmlFor="return-inspection-note-input"
                  className="text-xs font-black uppercase text-black"
                >
                  Ghi chú tình trạng hàng hoàn (không bắt buộc)
                </label>
                <textarea
                  id="return-inspection-note-input"
                  rows={3}
                  maxLength={500}
                  value={inspectionNote}
                  onChange={(e) => setInspectionNote(e.target.value)}
                  placeholder="Ví dụ: Đèn LED bị móp khung / vỡ màn hình khi vận chuyển trả về, cần đổi thiết bị mới..."
                  className="mt-1 w-full border-2 border-black bg-white px-3 py-2 text-xs font-medium text-black outline-none"
                />
              </div>

              {errorMessage && (
                <p className="text-xs font-bold text-red-700">{errorMessage}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-black bg-[#f7fbf8] px-6 py-4">
              <p className="text-xs font-bold text-black">
                {damagedInstanceIds.length > 0 ? (
                  <span className="text-red-700">
                    {damagedInstanceIds.length} thiết bị hư (DECOMMISSIONED) ·{" "}
                    {Math.max(0, linkedInstancesForOrder.length - damagedInstanceIds.length)} nguyên vẹn (RETURNED)
                  </span>
                ) : (
                  <span className="text-primary-ink">
                    Tất cả {linkedInstancesForOrder.length} thiết bị nguyên vẹn (RETURNED)
                  </span>
                )}
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsInspectReturnModalOpen(false)}
                  disabled={isSubmitting}
                  className="btn-secondary px-4! py-2! text-xs font-black uppercase"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmReturnInspection()}
                  disabled={isSubmitting}
                  className="btn-primary inline-flex items-center gap-1.5 px-4! py-2! text-xs font-black uppercase"
                >
                  <ClipboardCheck size={14} />
                  {isSubmitting ? "Đang xác nhận..." : "Xác nhận kiểm tra hàng hoàn"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xác nhận Hoàn hàng & Chuyển sang Cần hoàn tiền (DELIVERY_FAILED -> REFUND) */}
      {isRefundModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg border-2 border-black bg-white p-6 shadow-[6px_6px_0_0_#000]">
            <div className="flex items-center gap-2 text-red-700">
              <RotateCcw size={20} />
              <h3 className="text-base font-black uppercase text-black">
                Xác nhận hoàn hàng &amp; chuyển sang Cần hoàn tiền
              </h3>
            </div>
            <p className="mt-2 text-xs font-medium text-text-muted">
              Đơn hàng <strong className="text-black">#ORD-{order.id}</strong> sẽ được chuyển sang trạng thái{" "}
              <strong className="font-mono text-black">REFUND (Cần hoàn tiền)</strong> để nhân viên liên hệ khách chuyển khoản hoàn tiền. Hệ thống sẽ tự động thực hiện ngay:
            </p>
            <ul className="mt-2.5 list-disc space-y-1 pl-5 text-xs font-medium text-black">
              {isReturnInspected && totalLinkedLedUnits < totalRequiredLedUnits ? (
                <>
                  <li>
                    Chỉ cộng trả tồn kho và đưa về <strong>Trong kho (IN_STOCK)</strong> cho{" "}
                    <strong>{totalLinkedLedUnits} thiết bị LED còn nguyên vẹn</strong> (không nhập kho lại các thiết bị đã đánh dấu <strong>DECOMMISSIONED</strong>).
                  </li>
                </>
              ) : (
                <>
                  <li>Cộng trả lại tồn kho <strong>mẫu LED</strong> trong hệ thống.</li>
                  <li>Gỡ liên kết serial thiết bị LED đã đóng gói và chuyển về <strong>Trong kho (IN_STOCK)</strong>.</li>
                </>
              )}
              <li>Thu hồi toàn bộ <strong>quyền sở hữu nhân vật số</strong> đi kèm đơn hàng này (nếu là đơn kết hợp).</li>
              <li>Chuyển trạng thái vận đơn sang <strong>Hoàn hàng (RETURNED)</strong>.</li>
            </ul>
            {hasPhysicalItem && !isReturnInspected && linkedInstancesForOrder.length > 0 && (
              <div className="mt-3 border-2 border-black bg-[#fef08a] px-3 py-2 text-xs font-bold text-black">
                Lưu ý: Nếu thiết bị LED hoàn về bị hư hỏng, hãy bấm{" "}
                <button
                  type="button"
                  onClick={() => {
                    setIsRefundModalOpen(false);
                    handleOpenInspectReturnModal();
                  }}
                  className="underline hover:text-red-700"
                >
                  Xác nhận tình trạng hàng hoàn
                </button>{" "}
                trước để đánh dấu DECOMMISSIONED thay vì trả về Trong kho (IN_STOCK).
              </div>
            )}

            <div className="mt-4">
              <label htmlFor="refund-reason-input" className="text-xs font-black uppercase text-black">
                Lý do hoàn hàng / hoàn tiền
              </label>
              <textarea
                id="refund-reason-input"
                rows={3}
                maxLength={500}
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Ví dụ: Khách từ chối nhận hàng sau 2 lần giao lại, nhập lại kho và chờ chuyển khoản hoàn tiền..."
                className="mt-1 w-full border-2 border-black bg-white px-3 py-2 text-xs font-medium text-black outline-none"
              />
            </div>

            {errorMessage && (
              <p className="mt-3 text-xs font-bold text-red-700">{errorMessage}</p>
            )}

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsRefundModalOpen(false)}
                disabled={isSubmitting}
                className="btn-secondary px-4! py-2! text-xs font-black uppercase"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmRefund()}
                disabled={isSubmitting}
                className="btn-danger inline-flex items-center gap-1.5 px-4! py-2! text-xs font-black uppercase"
              >
                <RotateCcw size={14} />
                {isSubmitting ? "Đang xử lý..." : "Nhập kho & Chuyển Cần hoàn tiền"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xác nhận đã chuyển khoản hoàn tiền ngoài hệ thống (REFUND -> REFUNDED) */}
      {isCompleteRefundModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg border-2 border-black bg-white p-6 shadow-[6px_6px_0_0_#000]">
            <div className="flex items-center gap-2 text-primary-ink">
              <CheckCircle2 size={20} />
              <h3 className="text-base font-black uppercase text-black">
                Xác nhận đã chuyển khoản hoàn tiền
              </h3>
            </div>
            <p className="mt-2 text-xs font-medium text-text-muted">
              Xác nhận bạn đã liên hệ khách hàng và chuyển khoản hoàn lại{" "}
              <strong className="font-mono text-black">{formatPrice(order.total)}</strong> cho đơn hàng{" "}
              <strong className="text-black">#ORD-{order.id}</strong>. Trạng thái đơn và giao dịch thanh toán sẽ được cập nhật thành{" "}
              <strong className="font-mono text-black">REFUNDED (Đã hoàn tiền)</strong>.
            </p>

            <div className="mt-4">
              <label htmlFor="refund-transfer-note-input" className="text-xs font-black uppercase text-black">
                Ghi chú giao dịch chuyển khoản (không bắt buộc)
              </label>
              <textarea
                id="refund-transfer-note-input"
                rows={3}
                maxLength={500}
                value={refundTransferNote}
                onChange={(e) => setRefundTransferNote(e.target.value)}
                placeholder="Ví dụ: Đã chuyển khoản VCB 250.000 VND tới STK 0123456789 - Chủ TK Nguyễn Văn A..."
                className="mt-1 w-full border-2 border-black bg-white px-3 py-2 text-xs font-medium text-black outline-none"
              />
            </div>

            {errorMessage && (
              <p className="mt-3 text-xs font-bold text-red-700">{errorMessage}</p>
            )}

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsCompleteRefundModalOpen(false)}
                disabled={isSubmitting}
                className="btn-secondary px-4! py-2! text-xs font-black uppercase"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => void handleCompleteManualRefund()}
                disabled={isSubmitting}
                className="btn-primary inline-flex items-center gap-1.5 px-4! py-2! text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
              >
                <CheckCircle2 size={14} />
                {isSubmitting ? "Đang xác nhận..." : "Xác nhận Đã hoàn tiền"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cập nhật địa chỉ giao hàng (trình bày đồng bộ với Customer Address + Goong Map) */}
      <EditOrderDeliveryAddressModal
        isOpen={isEditAddressModalOpen}
        orderId={order.id}
        initialData={{
          recipientName:
            staffDetail?.delivery?.recipientName || order.address.fullName || order.customer.fullName || "",
          recipientPhone: staffDetail?.delivery?.recipientPhone || order.address.phoneNumber || "",
          fullAddress: staffDetail?.delivery?.fullAddress || order.address.fullAddress || "",
          latitude: staffDetail?.delivery?.latitude ?? order.delivery?.latitude,
          longitude: staffDetail?.delivery?.longitude ?? order.delivery?.longitude,
        }}
        onClose={() => setIsEditAddressModalOpen(false)}
        onSave={handleSaveDeliveryAddress}
      />
    </div>
  );
}

interface FulfillmentDevicesPanelProps {
  compact?: boolean;
  orderId: string;
  physicalLineItems: Array<{
    orderItemId: number;
    productName: string;
    productType: string;
    quantity: number;
  }>;
  linkedByItemMap: Map<number, LedInstanceItem[]>;
  inStockByItemMap: Map<number, LedInstanceItem[]>;
  totalLinked: number;
  totalRequired: number;
  canLink: boolean;
  isLoading: boolean;
  serialByItem: Record<number, string>;
  onSerialChange: (orderItemId: number, value: string) => void;
  linkingItemId: number | null;
  unlinkingInstanceId: number | null;
  errorMessage: string;
  successMessage: string;
  onRefresh: () => void;
  onLink: (orderItemId: number) => void;
  onUnlink: (instance: LedInstanceItem) => void;
}

function FulfillmentDevicesPanel({
  compact = false,
  physicalLineItems,
  linkedByItemMap,
  inStockByItemMap,
  totalLinked,
  totalRequired,
  canLink,
  isLoading,
  serialByItem,
  onSerialChange,
  linkingItemId,
  unlinkingInstanceId,
  errorMessage,
  successMessage,
  onRefresh,
  onLink,
  onUnlink,
}: FulfillmentDevicesPanelProps) {
  const isComplete = totalRequired > 0 && totalLinked >= totalRequired;

  return (
    <section
      className={
        compact
          ? "border-2 border-black bg-[#f7fbf8] p-4"
          : "neo-box-no-hover bg-white p-5"
      }
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center border-2 border-black bg-[#e0f2fe] text-black shadow-[2px_2px_0_0_#000]">
            <QrCode size={16} />
          </div>
          <div>
            <h2 className="text-xs font-black uppercase tracking-wider text-black sm:text-sm">
              Quét QR &amp; Gán thiết bị LED đóng hàng
            </h2>
            <p className="text-[11px] font-medium text-text-muted">
              Gán Serial Number thiết bị trong kho cho từng sản phẩm trước khi bàn giao vận chuyển
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center border border-black px-2 py-0.5 font-mono text-[11px] font-black ${
              isComplete
                ? "bg-primary text-black"
                : "bg-[#fef08a] text-black"
            }`}
          >
            Đã gán {totalLinked} / {totalRequired} thiết bị LED
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            title="Làm mới danh sách thiết bị"
            className="btn-secondary p-1.5!"
          >
            <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-3 flex items-start gap-2 border-2 border-black bg-[#fee2e2] px-3 py-2 text-xs font-bold text-red-800"
        >
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mb-3 flex items-start gap-2 border-2 border-black bg-primary/25 px-3 py-2 text-xs font-bold text-black"
        >
          <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-primary-ink" />
          <span>{successMessage}</span>
        </div>
      )}

      {physicalLineItems.length === 0 ? (
        <p className="border-2 border-dashed border-black/30 bg-[#f7fbf8] px-3 py-4 text-center text-xs font-medium text-text-muted">
          {isLoading
            ? "Đang tải chi tiết Order Item từ hệ thống..."
            : "Không có mục LED / Bundle cần gán thiết bị hoặc thiếu orderItemId."}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {physicalLineItems.map((line) => {
            const linkedList = linkedByItemMap.get(line.orderItemId) ?? [];
            const matchingInStock = inStockByItemMap.get(line.orderItemId) ?? [];
            const currentSerial = serialByItem[line.orderItemId] ?? "";
            const isLinkingThis = linkingItemId === line.orderItemId;

            return (
              <div
                key={line.orderItemId}
                className="border-2 border-black bg-[#f7fbf8] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="border border-black bg-primary px-1.5 py-0.5 font-mono text-[10px] font-black text-black">
                        Item #{line.orderItemId}
                      </span>
                      <span className="text-xs font-black text-black">
                        {line.productName}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-text-muted">
                      Số lượng đặt: {line.quantity} · Đã gán: {linkedList.length} thiết bị
                    </p>
                  </div>
                </div>

                {/* Linked Devices */}
                {linkedList.length > 0 && (
                  <div className="mt-2.5 flex flex-col gap-1.5">
                    {linkedList.map((inst) => (
                      <div
                        key={inst.instanceId}
                        className="flex flex-wrap items-center justify-between gap-2 border-2 border-black bg-white px-3 py-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Cpu size={14} className="text-primary-ink" />
                          <span className="font-mono font-black text-black">
                            {inst.serialNumber}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-text-muted">
                            MAC: {inst.macAddress}
                          </span>
                          <span
                            className={`border border-black px-1.5 py-0.5 text-[10px] font-black uppercase text-black ${
                              inst.status === "RETURNED"
                                ? "bg-[#fef08a]"
                                : inst.status === "DECOMMISSIONED"
                                  ? "bg-[#fecaca]"
                                  : inst.status === "IN_STOCK"
                                    ? "bg-primary"
                                    : inst.status === "BOUND"
                                      ? "bg-[#ede9fe]"
                                      : "bg-[#e0f2fe]"
                            }`}
                          >
                            {inst.status === "RETURNED"
                              ? "Đã hoàn trả"
                              : inst.status === "DECOMMISSIONED"
                                ? "Bị hư / Ngừng lưu hành"
                                : inst.status === "IN_STOCK"
                                  ? "Trong kho"
                                  : inst.status === "BOUND"
                                    ? "Đã kích hoạt"
                                    : inst.status === "IN_TRANSIT"
                                      ? "Đang vận chuyển"
                                      : inst.status}
                          </span>
                        </div>
                        {canLink && (
                          <button
                            type="button"
                            disabled={unlinkingInstanceId === inst.instanceId}
                            onClick={() => onUnlink(inst)}
                            className="btn-danger inline-flex items-center gap-1 px-2! py-1! text-[10px] font-black uppercase"
                          >
                            {unlinkingInstanceId === inst.instanceId ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <Trash2 size={11} />
                            )}
                            Gỡ
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Scan / Quick-pick IN_STOCK LED Form */}
                {canLink ? (
                  <div className="mt-3 flex flex-col gap-2">
                    {matchingInStock.length > 0 ? (
                      <select
                        aria-label={`Chọn nhanh thiết bị trong kho cho mục ${line.orderItemId}`}
                        value={
                          matchingInStock.some(
                            (inst) => inst.serialNumber === currentSerial,
                          )
                            ? currentSerial
                            : ""
                        }
                        onChange={(e) =>
                          onSerialChange(line.orderItemId, e.target.value)
                        }
                        className="w-full border-2 border-black bg-white px-2.5 py-1.5 text-xs font-bold text-black outline-none"
                      >
                        <option value="">
                          -- Chọn nhanh thiết bị IN_STOCK của mẫu này ({matchingInStock.length}) --
                        </option>
                        {matchingInStock.map((inst) => (
                          <option key={inst.instanceId} value={inst.serialNumber}>
                            {inst.serialNumber} — {inst.modelName || `Model #${inst.modelId}`} (MAC: {inst.macAddress})
                          </option>
                        ))}
                      </select>
                    ) : (
                      !isLoading && (
                        <p className="border-2 border-dashed border-black/40 bg-[#fef08a] px-3 py-1.5 text-[11px] font-bold text-black">
                          Không còn thiết bị IN_STOCK thuộc mẫu LED này trong kho.
                        </p>
                      )
                    )}

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={currentSerial}
                        onChange={(e) =>
                          onSerialChange(line.orderItemId, e.target.value)
                        }
                        placeholder="Nhập hoặc quét Serial Number (VD: LMT-64X64-SEED-0001)"
                        aria-label={`Serial Number cho mục ${line.orderItemId}`}
                        className="flex-1 border-2 border-black bg-white px-3 py-1.5 font-mono text-xs font-bold text-black outline-none"
                      />
                      <button
                        type="button"
                        disabled={isLinkingThis}
                        onClick={() => onLink(line.orderItemId)}
                        className="btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 px-3.5! py-1.5! text-xs font-black uppercase"
                      >
                        {isLinkingThis ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <QrCode size={13} />
                        )}
                        {isLinkingThis ? "Đang gán..." : "Gán thiết bị LED"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-[11px] font-medium italic text-text-muted">
                    Đơn hàng không ở trạng thái Chờ đóng hàng (PROCESSING / PARTIALLY_FULFILLED) nên không thể chỉnh sửa gán thiết bị.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
