import { cachedManagerStore, markStoreChanged } from "@/lib/query/manager-store";
import axios from "axios";
import type { ApiMemberTier } from "@/features/membership/tierSettings";
import { getApiBaseUrl, OpenAPI } from "./client";
import { getApiErrorMessage } from "./auth";
import { translateEnglishMessage } from "./errorMessages";
import { getSessionToken } from "../auth/session";
import { fetchStoreProductDetail, fetchStoreProducts } from "./products";
import { ProductFilterRequest } from "@/api_client/models/ProductFilterRequest";
import type { CatalogProduct } from "@/features/cart/catalog";

export type SubscriptionPlanStatus =
  | "UNPUBLISHED"
  | "PUBLISHED"
  | "ARCHIVED"
  | "DELETED";

export interface ManagedSubscriptionPlan {
  subscriptionDetailId: number;
  productId: number;
  planCode: string;
  planName: string;
  basePrice: number;
  isLifetime: boolean;
  durationDays: number | null;
  /** Validity in seconds; absent on plans returned by an older backend (use durationDays then). */
  durationSeconds?: number | null;
  allAccessCharacters?: boolean;
  maxCommissionRevisions?: number;
  maxMobileProfiles?: number;
  maxDiyDesigns?: number;
  /** Hạng quản lý chọn; null thì suy từ quyền lợi. */
  memberTier?: ApiMemberTier | null;
  status: SubscriptionPlanStatus;
  createdAt: string;
  /** API #15: có khi BE đã deploy (ảnh và lần sửa cuối của sản phẩm liên kết). */
  thumbnailUrl?: string | null;
  updatedAt?: string | null;
}

export interface SubscriptionDetailResult extends ManagedSubscriptionPlan {
  description?: string | null;
  thumbnailUrl?: string | null;
  tagIds?: number[];
}

export interface CreateSubscriptionPayload {
  planName: string;
  planCode: string;
  basePrice: number;
  description?: string;
  thumbnailUrl?: string;
  galleryUrls?: string[];
  isLifetime: boolean;
  durationDays?: number | null;
  durationSeconds?: number | null;
  allAccessCharacters?: boolean;
  maxCommissionRevisions?: number;
  maxMobileProfiles?: number;
  maxDiyDesigns?: number;
  tagIds?: number[];
  memberTier?: ApiMemberTier | null;
}

export interface UpdateSubscriptionPayload {
  planName: string;
  basePrice: number;
  description?: string;
  thumbnailUrl?: string;
  durationDays?: number | null;
  durationSeconds?: number | null;
  allAccessCharacters?: boolean;
  maxCommissionRevisions?: number;
  maxMobileProfiles?: number;
  maxDiyDesigns?: number;
  memberTier?: ApiMemberTier | null;
}

interface ApiEnvelope<T> {
  code?: string;
  message?: string;
  data: T;
  meta?: unknown;
}

async function fetchManagedSubscriptionsUncached(): Promise<ManagedSubscriptionPlan[]> {
  const token = await getSessionToken();
  const { data: envelope } = await axios.get<ApiEnvelope<ManagedSubscriptionPlan[]>>(
    "/api/management/admin/store/subscriptions",
    {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  return Array.isArray(envelope?.data) ? envelope.data : [];
}

/** Có cache ngắn hạn dùng chung (lib/query/manager-store.ts). */
export function fetchManagedSubscriptions() {
  return cachedManagerStore("subscriptions", null, () => fetchManagedSubscriptionsUncached());
}

export async function apiCreateSubscription(
  payload: CreateSubscriptionPayload,
): Promise<SubscriptionDetailResult> {
  const token = await getSessionToken();
  const { data: envelope } = await axios.post<ApiEnvelope<SubscriptionDetailResult>>(
    "/api/management/admin/store/subscriptions",
    payload,
    {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  markStoreChanged();
  return envelope.data;
}

export async function apiUpdateSubscription(
  subscriptionDetailId: number,
  payload: UpdateSubscriptionPayload,
): Promise<SubscriptionDetailResult> {
  const token = await getSessionToken();
  const { data: envelope } = await axios.put<ApiEnvelope<SubscriptionDetailResult>>(
    `/api/management/admin/store/subscriptions/${subscriptionDetailId}`,
    payload,
    {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  markStoreChanged();
  return envelope.data;
}

/** Fetch all PUBLISHED subscription plans with full details for the Customer storefront */
export async function fetchPublicSubscriptionPlans(
  options: { loadDetail?: (productId: string | number) => Promise<CatalogProduct | null> } = {},
): Promise<CatalogProduct[]> {
  const loadDetail = options.loadDetail ?? fetchStoreProductDetail;
  const listRes = await fetchStoreProducts({
    productType: ProductFilterRequest.productType.SUBSCRIPTION,
    page: 0,
    size: 50,
  });

  // A newer BE returns the plan benefits in the list (1 request); the detail call is only for an older BE.
  const hydrated = await Promise.all(
    listRes.items.map(async (item) => {
      if (item.subscriptionDetails) return item;
      try {
        const detail = await loadDetail(item.id);
        return detail ?? item;
      } catch {
        return item;
      }
    }),
  );

  return hydrated.sort((a, b) => a.price - b.price);
}

export function formatSubscriptionApiError(err: any): string {
  const status: number | undefined = err?.response?.status ?? err?.status;
  const data = err?.response?.data ?? err?.body;
  const code = data?.code;
  const serverMessage =
    data && typeof data === "object" && typeof data.message === "string"
      ? data.message
      : null;

  if (status === 401) {
    return "Phiên đăng nhập đã hết hạn (401). Vui lòng đăng nhập lại.";
  }
  if (status === 403) {
    return "Bạn không có quyền thực hiện thao tác này. Chức năng chỉ dành cho Quản lý (403).";
  }
  if (status === 409 || code === "PLAN_CODE_ALREADY_EXISTS") {
    return "Mã gói này đã tồn tại trên hệ thống. Vui lòng chọn mã khác.";
  }
  if (status === 404 || code === "SUBSCRIPTION_NOT_FOUND") {
    return translateEnglishMessage(serverMessage) || "Không tìm thấy gói hội viên hoặc thẻ phân loại tương ứng (404).";
  }
  if (code === "INVALID_SUBSCRIPTION_DURATION") {
    return "Thời hạn gói không hợp lệ: gói có thời hạn cần thời lượng lớn hơn 0, gói vĩnh viễn không được nhập thời lượng.";
  }
  if (status === 400) {
    const details = Array.isArray(data?.details) ? data.details : [];
    const translatedDetails = details
      .map((d: any) => translateEnglishMessage(d?.message))
      .filter((m: string | null): m is string => Boolean(m));
    if (translatedDetails.length > 0) {
      return translatedDetails.join("; ");
    }
    return translateEnglishMessage(serverMessage) || "Dữ liệu nhập vào chưa hợp lệ (400).";
  }

  return getApiErrorMessage(err, "Thao tác thất bại. Vui lòng thử lại.");
}
