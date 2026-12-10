import { ApiError } from "@/api_client";
import { request } from "@/api_client/core/request";
import { OpenAPI } from "./client";
import type { CustomerCommissionSummaryItem } from "@/api_client/models/CustomerCommissionSummaryItem";
import { getCustomerCommission } from "@/features/commission/services/customer-commission.api";

export interface CustomerOwnedCharacterItem {
  sourceType: "ORDER" | "OTHER";
  characterId: number;
  characterName: string;
  previewGifUrl: string;
  frameCount: number | null;
  frameDelayMs: number | null;
  orderId: number | null;
  storeProductId: number | null;
  productName: string;
  purchasedPrice: number | null;
  purchasedAt: string;
  unlockedBySubscription: boolean;
}

export interface CustomerActiveSubscription {
  subscriptionId: number;
  productId: number;
  orderId: number | null;
  planCode: string | null;
  planName: string | null;
  isLifetime: boolean;
  durationDays: number | null;
  durationSeconds: number | null;
  memberTier: string | null;
  allAccessCharacters: boolean;
  maxCommissionRevisions: number;
  remainingCommissionRevisions: number;
  maxMobileProfiles: number;
  maxDiyDesigns: number;
  activatedAt: string;
  expiresAt: string | null;
  paidPrice: number | null;
}

export interface CustomerSubscriptionHistoryItem {
  subscriptionId: number;
  productId: number;
  orderId: number | null;
  planCode: string | null;
  planName: string | null;
  isLifetime: boolean;
  durationDays: number | null;
  durationSeconds: number | null;
  memberTier: string | null;
  allAccessCharacters: boolean;
  maxCommissionRevisions: number;
  maxMobileProfiles: number;
  maxDiyDesigns: number;
  status: string;
  activatedAt: string;
  expiresAt: string | null;
  paidPrice: number | null;
}

export interface CustomerSubscriptionBenefits {
  hasActiveSubscription: boolean;
  allAccessCharacters: boolean;
  defaultMobileProfiles: number;
  maxMobileProfiles: number;
  defaultDiyDesigns: number;
  maxDiyDesigns: number;
  defaultCommissionRevisions: number;
  maxCommissionRevisions: number;
  upgradeCreditAvailable: number;
  activeSubscriptions: CustomerActiveSubscription[];
  subscriptionHistory: CustomerSubscriptionHistoryItem[];
}

export interface CustomerAcceptedCommissionItem extends Omit<CustomerOwnedCharacterItem, "sourceType" | "characterId"> {
  sourceType: "COMMISSION";
  characterId: null;
  commissionId: number;
  submissionId: number;
}

export type CustomerGalleryItem = CustomerOwnedCharacterItem | CustomerAcceptedCommissionItem;

interface ApiEnvelope<T> {
  data?: T;
}

export function formatOwnedCharactersError(
  error: unknown,
  fallbackMessage = "Không thể tải danh sách nhân vật đã sở hữu.",
): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Vui lòng đăng nhập để xem thư viện nhân vật đã sở hữu.";
    }
    if (error.status === 403) {
      return "Chỉ tài khoản Khách hàng mới có thể truy cập thư viện nhân vật đã mua.";
    }
    const serverMessage =
      error.body &&
      typeof error.body === "object" &&
      typeof (error.body as { message?: unknown }).message === "string"
        ? (error.body as { message: string }).message
        : null;
    if (serverMessage) return serverMessage;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallbackMessage;
}

/** Item thô từ BE; BE mới có thêm sourceType/commissionId/submissionId (API #7). */
type RawOwnedItem = Omit<CustomerOwnedCharacterItem, "sourceType" | "characterId"> & {
  characterId: number | null;
  sourceType?: string;
  commissionId?: number | null;
  submissionId?: number | null;
};

async function fetchRawOwnedItems(includeCommissions: boolean): Promise<RawOwnedItem[]> {
  const res = await request<ApiEnvelope<RawOwnedItem[]>>(OpenAPI, {
    method: "GET",
    url: "/api/customer/characters/owned",
    query: includeCommissions ? { includeCommissions: true } : undefined,
    errors: {
      401: "Authentication is required.",
      403: "Access is denied.",
    },
  });
  return Array.isArray(res.data) ? res.data : [];
}

export async function fetchCustomerOwnedCharacters(): Promise<
  CustomerOwnedCharacterItem[]
> {
  return mapOwnedItems(await fetchRawOwnedItems(false));
}

function mapOwnedItems(rawItems: RawOwnedItem[]): CustomerOwnedCharacterItem[] {
  return rawItems.map((item) => ({
    sourceType: item.orderId == null ? "OTHER" : "ORDER",
    characterId: Number(item.characterId),
    characterName: item.characterName ?? "Nhân vật",
    previewGifUrl: item.previewGifUrl ?? "",
    frameCount: item.frameCount ?? null,
    frameDelayMs: item.frameDelayMs ?? null,
    orderId: item.orderId == null ? null : Number(item.orderId),
    storeProductId: item.storeProductId == null ? null : Number(item.storeProductId),
    productName: item.productName ?? item.characterName ?? "Sản phẩm nhân vật",
    purchasedPrice: item.purchasedPrice == null ? null : Number(item.purchasedPrice),
    purchasedAt: item.purchasedAt ?? "",
    unlockedBySubscription: Boolean(item.unlockedBySubscription),
  }));
}

type CommissionDetailLoader = (commissionId: number) => Promise<Awaited<ReturnType<typeof getCustomerCommission>>>;

/** Accepted artwork remains persisted by Commission; use its authorized, fresh media URLs. */
async function fetchAcceptedCommissionArtwork(
  loadDetail: CommissionDetailLoader = getCustomerCommission,
): Promise<CustomerAcceptedCommissionItem[]> {
  const commissions: CustomerCommissionSummaryItem[] = [];
  const size = 100;
  for (let page = 0; ; page++) {
    const response = await request<{ data: CustomerCommissionSummaryItem[]; meta?: { hasNext?: boolean } }>(OpenAPI, {
      method: "GET", url: "/api/commissions/my", query: { status: "COMPLETED", page, size },
    });
    const items = response.data ?? [];
    commissions.push(...items);
    if (items.length === 0 || !(response.meta?.hasNext ?? items.length === size)) break;
  }

  const artwork: CustomerAcceptedCommissionItem[] = [];
  // Bound parallel detail requests for accounts with a large commission history.
  for (let offset = 0; offset < commissions.length; offset += 6) {
    const details = await Promise.all(commissions.slice(offset, offset + 6).map((item) => loadDetail(item.commissionId!)));
    for (const { data } of details) {
      if (data.status !== "COMPLETED") continue;
      const accepted = data.deliveredPreviews.find((preview) =>
        preview.submissionId === data.approvedSubmissionId && preview.status === "CUSTOMER_ACCEPTED",
      );
      if (!accepted) continue;
      artwork.push({
        sourceType: "COMMISSION", commissionId: data.commissionId, submissionId: accepted.submissionId,
        characterId: null, characterName: data.title, previewGifUrl: accepted.imageUrl,
        frameCount: null, frameDelayMs: null, orderId: null, storeProductId: null,
        productName: data.targetMatrixDimensions ? `Thiết kế riêng · ${data.targetMatrixDimensions}` : "Thiết kế riêng",
        purchasedPrice: data.totalPrice, purchasedAt: data.updatedAt ?? accepted.deliveredAt ?? accepted.createdAt,
        unlockedBySubscription: false,
      });
    }
  }
  return artwork;
}

/**
 * `loadCommissionDetail` cho phép cache chi tiết commission (đã COMPLETED thì ảnh được duyệt không đổi),
 * để mỗi lần làm mới gallery không phải gọi lại chi tiết từng commission. Chỉ dùng khi BE chưa có API #7.
 */
export async function fetchCustomerGallery(
  options: { loadCommissionDetail?: CommissionDetailLoader } = {},
): Promise<CustomerGalleryItem[]> {
  // API #7: 1 request trả cả nhân vật đã mua lẫn ảnh commission đã nhận. BE cũ bỏ qua tham số và không có
  // `sourceType`; khi đó (hoặc danh sách rỗng, không phân biệt được) lấy ảnh commission theo cách cũ.
  const raw = await fetchRawOwnedItems(true);
  const purchases = mapOwnedItems(raw.filter((item) => item.sourceType !== "COMMISSION"));
  const beSupportsCommissions = raw.length > 0 && raw.every((item) => typeof item.sourceType === "string");
  const commissions = beSupportsCommissions
    ? raw.filter((item) => item.sourceType === "COMMISSION").map(mapCommissionItem)
    : await fetchAcceptedCommissionArtwork(options.loadCommissionDetail).catch(() => []);
  return [...purchases, ...commissions].sort((a, b) =>
    (Date.parse(b.purchasedAt) || 0) - (Date.parse(a.purchasedAt) || 0),
  );
}

function mapCommissionItem(item: RawOwnedItem): CustomerAcceptedCommissionItem {
  return {
    sourceType: "COMMISSION",
    commissionId: Number(item.commissionId),
    submissionId: Number(item.submissionId),
    characterId: null,
    characterName: item.characterName ?? "Thiết kế riêng",
    previewGifUrl: item.previewGifUrl ?? "",
    frameCount: null,
    frameDelayMs: null,
    orderId: null,
    storeProductId: null,
    productName: (item.productName ?? "Thiết kế riêng").replace(/^Commission\b/i, "Thiết kế riêng"),
    purchasedPrice: item.purchasedPrice == null ? null : Number(item.purchasedPrice),
    purchasedAt: item.purchasedAt ?? "",
    unlockedBySubscription: false,
  };
}

function normalizeActiveSubscription(
  raw: CustomerActiveSubscription,
): CustomerActiveSubscription {
  return {
    subscriptionId: Number(raw.subscriptionId),
    productId: Number(raw.productId),
    orderId: raw.orderId != null ? Number(raw.orderId) : null,
    planCode: raw.planCode ?? null,
    planName: raw.planName ?? null,
    isLifetime: Boolean(raw.isLifetime),
    durationDays: raw.durationDays ?? null,
    durationSeconds: raw.durationSeconds ?? null,
    memberTier: raw.memberTier ?? null,
    allAccessCharacters: false,
    maxCommissionRevisions: Number(raw.maxCommissionRevisions ?? 0),
    remainingCommissionRevisions: Number(
      raw.remainingCommissionRevisions ?? raw.maxCommissionRevisions ?? 0,
    ),
    maxMobileProfiles: Number(raw.maxMobileProfiles ?? 3),
    maxDiyDesigns: Number(raw.maxDiyDesigns ?? 3),
    activatedAt: raw.activatedAt ?? "",
    expiresAt: raw.expiresAt ?? null,
    paidPrice: raw.paidPrice != null ? Number(raw.paidPrice) : null,
  };
}

export async function fetchActiveCustomerSubscription(): Promise<CustomerActiveSubscription | null> {
  const res = await request<ApiEnvelope<CustomerActiveSubscription | null>>(OpenAPI, {
    method: "GET",
    url: "/api/customer/subscriptions/active",
    errors: {
      401: "Authentication is required.",
      403: "Access is denied.",
    },
  });

  if (!res.data) return null;
  return normalizeActiveSubscription(res.data);
}

export async function fetchActiveCustomerSubscriptions(): Promise<CustomerActiveSubscription[]> {
  try {
    const res = await request<ApiEnvelope<CustomerActiveSubscription[]>>(OpenAPI, {
      method: "GET",
      url: "/api/customer/subscriptions/active/all",
      errors: {
        401: "Authentication is required.",
        403: "Access is denied.",
      },
    });
    return Array.isArray(res.data) ? res.data.map(normalizeActiveSubscription) : [];
  } catch {
    const single = await fetchActiveCustomerSubscription().catch(() => null);
    return single ? [single] : [];
  }
}

export async function fetchCustomerSubscriptionBenefits(): Promise<CustomerSubscriptionBenefits> {
  const res = await request<ApiEnvelope<CustomerSubscriptionBenefits>>(OpenAPI, {
    method: "GET",
    url: "/api/customer/subscriptions/benefits",
    errors: {
      401: "Authentication is required.",
      403: "Access is denied.",
    },
  });

  const raw = res.data;
  const activeSubscriptions = Array.isArray(raw?.activeSubscriptions)
    ? raw.activeSubscriptions.map(normalizeActiveSubscription)
    : [];
  const subscriptionHistory = Array.isArray(raw?.subscriptionHistory)
    ? raw.subscriptionHistory.map((item) => ({
        subscriptionId: Number(item.subscriptionId),
        productId: Number(item.productId),
        orderId: item.orderId != null ? Number(item.orderId) : null,
        planCode: item.planCode ?? null,
        planName: item.planName ?? null,
        isLifetime: Boolean(item.isLifetime),
        durationDays: item.durationDays ?? null,
        durationSeconds: item.durationSeconds ?? null,
        memberTier: item.memberTier ?? null,
        allAccessCharacters: false,
        maxCommissionRevisions: Number(item.maxCommissionRevisions ?? 0),
        maxMobileProfiles: Number(item.maxMobileProfiles ?? 3),
        maxDiyDesigns: Number(item.maxDiyDesigns ?? 3),
        status: item.status ?? "EXPIRED",
        activatedAt: item.activatedAt ?? "",
        expiresAt: item.expiresAt ?? null,
        paidPrice: item.paidPrice != null ? Number(item.paidPrice) : null,
      }))
    : [];

  return {
    hasActiveSubscription: Boolean(raw?.hasActiveSubscription),
    allAccessCharacters: false,
    defaultMobileProfiles: Number(raw?.defaultMobileProfiles ?? 3),
    maxMobileProfiles: Number(raw?.maxMobileProfiles ?? 3),
    defaultDiyDesigns: Number(raw?.defaultDiyDesigns ?? 3),
    maxDiyDesigns: Number(raw?.maxDiyDesigns ?? 3),
    defaultCommissionRevisions: Number(raw?.defaultCommissionRevisions ?? 1),
    maxCommissionRevisions: Number(raw?.maxCommissionRevisions ?? 1),
    upgradeCreditAvailable: 0,
    activeSubscriptions,
    subscriptionHistory,
  };
}

