import { cachedManagerStore, markStoreChanged } from "@/lib/query/manager-store";
import axios from "axios";
import { fetchAllPages } from "./paging";
import {
  ProductFilterRequest,
  StoreProductsService,
  StoreTagsService,
  type ApiResponseListProductItem,
  type ApiResponseProductDetailResponse,
  type CreateStoreProductRequest,
  type CreatedStoreProductResponse,
  type ProductDetailResponse,
  type ProductItem,
  type TagItem,
  type UpdateStoreProductRequest,
  type UpdatedStoreProductResponse,
} from "@/api_client";
import { request } from "@/api_client/core/request";
import type { CatalogProduct } from "@/features/cart/catalog";
import type { ProductType } from "@/features/cart/types";
import { getApiBaseUrl, OpenAPI } from "./client";
import { notifyManagerCountsChanged } from "./dashboard";
import { getSessionToken } from "../auth/session";

export function mapBackendProductType(type?: string): ProductType {
  if (type === "LED" || type === "LED_MODEL") return "LED_MODEL";
  if (type === "CHARACTER") return "CHARACTER";
  if (type === "BUNDLE") return "BUNDLE";
  if (type === "SUBSCRIPTION") return "SUBSCRIPTION";
  return "LED_MODEL";
}

export function mapFrontendToBackendProductType(
  type?: ProductType | "all",
): ProductFilterRequest.productType | undefined {
  if (!type || type === "all") return undefined;
  if (type === "LED_MODEL") return ProductFilterRequest.productType.LED;
  if (type === "CHARACTER") return ProductFilterRequest.productType.CHARACTER;
  if (type === "BUNDLE") return ProductFilterRequest.productType.BUNDLE;
  if (type === "SUBSCRIPTION") return ProductFilterRequest.productType.SUBSCRIPTION;
  return undefined;
}

/** Plan items of the list carry their benefits on a newer BE (absent on an older one). */
type ProductItemWithPlan = ProductItem & {
  soldCount?: number;
  stockQuantity?: number | null;
  subscriptionDetails?: ProductDetailResponse["subscriptionDetails"];
  ledDetails?: ProductDetailResponse["ledDetails"];
  characterDetails?: ProductDetailResponse["characterDetails"];
  bundleDetails?: ProductDetailResponse["bundleDetails"];
};

type ProductDetailWithStock = ProductDetailResponse & {
  stockQuantity?: number | null;
};

export interface RecommendedProductApiItem extends ProductItemWithPlan {
  soldCount?: number;
  rank?: number | null;
  reason?: string | null;
  latestStockedAt?: string | null;
}

export interface RecommendedCatalogProduct extends CatalogProduct {
  soldCount?: number;
  rank?: number;
  reason?: string;
  latestStockedAt?: string;
}

export function mapProductItemToCatalog(item: ProductItemWithPlan): CatalogProduct {
  const numericId = item.productId ?? 0;
  return {
    id: String(numericId),
    productId: numericId,
    productType: mapBackendProductType(item.productType),
    name: item.productName ?? "Sản phẩm",
    price: Number(item.basePrice ?? 0),
    description: item.description ?? "",
    previewUrl: item.thumbnailUrl || item.galleryUrls?.[0] || undefined,
    galleryUrls: item.galleryUrls ?? [],
    tags: item.tags ?? [],
    ...(typeof item.soldCount === "number" ? { soldCount: item.soldCount } : {}),
    ...(item.stockQuantity !== undefined
      ? { stockQuantity: item.stockQuantity }
      : typeof item.ledDetails?.stockQuantity === "number"
        ? { stockQuantity: item.ledDetails.stockQuantity }
        : {}),
    ...(item.ledDetails ? { ledDetails: item.ledDetails } : {}),
    ...(item.characterDetails ? { characterDetails: item.characterDetails } : {}),
    ...(item.bundleDetails ? { bundleDetails: item.bundleDetails } : {}),
    ...(item.subscriptionDetails ? { subscriptionDetails: item.subscriptionDetails } : {}),
  };
}

export function mapRecommendedItemToCatalog(item: RecommendedProductApiItem): RecommendedCatalogProduct {
  return {
    ...mapProductItemToCatalog(item),
    soldCount: typeof item.soldCount === "number" ? item.soldCount : 0,
    rank: item.rank ?? undefined,
    reason: item.reason ?? undefined,
    latestStockedAt: item.latestStockedAt ?? undefined,
  };
}

export function mapProductDetailToCatalog(detail: ProductDetailWithStock): CatalogProduct {
  const components: CatalogProduct[] | undefined = detail.bundleDetails?.items?.map((bItem, idx) => ({
    id: String(bItem.productId ?? bItem.modelId ?? bItem.versionId ?? idx),
    productId: bItem.productId ?? undefined,
    productType: bItem.itemType === "LED" ? "LED_MODEL" : "CHARACTER",
    name: bItem.modelName ?? bItem.characterName ?? "Thành phần gói",
    price: Number(bItem.unitPrice ?? 0),
    quantity: bItem.quantity,
    previewUrl: bItem.previewGifUrl || bItem.thumbnailUrl || undefined,
    ...(typeof bItem.stockQuantity === "number" ? { stockQuantity: bItem.stockQuantity } : {}),
  }));

  const resolvedStock =
    detail.stockQuantity !== undefined
      ? detail.stockQuantity
      : typeof detail.ledDetails?.stockQuantity === "number"
        ? detail.ledDetails.stockQuantity
        : undefined;

  return {
    id: String(detail.productId),
    productId: detail.productId,
    productType: mapBackendProductType(detail.productType),
    name: detail.productName,
    price: Number(detail.basePrice ?? 0),
    description: detail.description ?? "",
    previewUrl:
      detail.characterDetails?.previewGifUrl ||
      detail.thumbnailUrl ||
      detail.galleryUrls?.[0] ||
      undefined,
    galleryUrls: detail.galleryUrls ?? [],
    reviewVideoUrl: detail.reviewVideoUrl,
    tags: detail.tags ?? [],
    ...(resolvedStock !== undefined ? { stockQuantity: resolvedStock } : {}),
    format: detail.characterDetails ? "GIF" : undefined,
    animationType:
      detail.characterDetails && (detail.characterDetails.frameCount ?? 0) > 1
        ? "LOOP"
        : "STATIC",
    components,
    ledDetails: detail.ledDetails,
    characterDetails: detail.characterDetails,
    bundleDetails: detail.bundleDetails,
    subscriptionDetails: detail.subscriptionDetails,
  };
}

export interface FetchProductsParams {
  productType?: ProductFilterRequest.productType;
  categoryTag?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "priceAsc" | "priceDesc" | "name" | "nameDesc";
  page?: number;
  size?: number;
}

export async function fetchStoreProducts(
  params: FetchProductsParams = {},
): Promise<{ items: CatalogProduct[]; totalElements: number; totalPages: number }> {
  const res = await request<ApiResponseListProductItem>(OpenAPI, {
    method: "GET",
    url: "/api/store/products",
    query: {
      productType: params.productType,
      categoryTag: params.categoryTag,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      sort: params.sort,
      page: params.page ?? 0,
      size: params.size ?? 100,
    },
  });
  const rawItems = res.data ?? [];
  return {
    items: rawItems.map(mapProductItemToCatalog),
    totalElements: res.meta?.totalElements ?? rawItems.length,
    totalPages: res.meta?.totalPages ?? 1,
  };
}

export async function fetchStoreProductDetail(productId: string | number): Promise<CatalogProduct | null> {
  const numericId = Number(productId);
  if (!Number.isFinite(numericId) || numericId <= 0) return null;
  try {
    const res: ApiResponseProductDetailResponse = await StoreProductsService.getProductDetail(numericId);
    if (!res.data) return null;
    return mapProductDetailToCatalog(res.data);
  } catch {
    return null;
  }
}

export async function fetchStoreTags(): Promise<TagItem[]> {
  try {
    const res = await StoreTagsService.listTags();
    return (res.data as unknown as TagItem[] | undefined) ?? [];
  } catch {
    return [];
  }
}

export async function fetchBestSellingProducts(limit = 8): Promise<RecommendedCatalogProduct[]> {
  const { data } = await axios.get<{ data?: RecommendedProductApiItem[] }>(
    "/api/store/products/best-sellers",
    {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      params: { limit },
    },
  );
  return (data.data ?? []).map(mapRecommendedItemToCatalog);
}

export async function fetchNewLedArrivals(limit = 5): Promise<RecommendedCatalogProduct[]> {
  const { data } = await axios.get<{ data?: RecommendedProductApiItem[] }>(
    "/api/store/products/new-led-arrivals",
    {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      params: { limit },
    },
  );
  return (data.data ?? []).map(mapRecommendedItemToCatalog);
}

export async function fetchCartRecommendations(
  cartProductIds: Array<string | number> = [],
  limit = 8,
): Promise<RecommendedCatalogProduct[]> {
  const token = await getSessionToken();
  if (!token) return [];
  const numericIds = cartProductIds
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id) && id > 0);
  const { data } = await axios.get<{ data?: RecommendedProductApiItem[] }>(
    "/api/store/products/recommendations/cart",
    {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      headers: { Authorization: `Bearer ${token}` },
      params: {
        ...(numericIds.length > 0 ? { cartProductIds: numericIds.join(",") } : {}),
        limit,
      },
    },
  );
  return (data.data ?? []).map(mapRecommendedItemToCatalog);
}

export async function apiCreateStoreTag(payload: { name: string; description?: string }): Promise<TagItem> {
  const token = await getSessionToken();
  const { data } = await axios.post<{ data: TagItem }>(
    "/api/management/admin/store/tags",
    payload,
    {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  markStoreChanged();
  return data.data;
}

export async function apiUpdateStoreTag(
  id: number,
  payload: { name: string; description?: string },
): Promise<TagItem> {
  const token = await getSessionToken();
  const { data } = await axios.put<{ data: TagItem }>(
    `/api/management/admin/store/tags/${id}`,
    payload,
    {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  markStoreChanged();
  return data.data;
}

export async function apiDeleteStoreTag(id: number): Promise<void> {
  const token = await getSessionToken();
  await axios.delete(`/api/management/admin/store/tags/${id}`, {
    baseURL: getApiBaseUrl(),
    withCredentials: OpenAPI.WITH_CREDENTIALS,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  markStoreChanged();
  notifyManagerCountsChanged();
}

export type BackendProductStatus =
  | "UNPUBLISHED"
  | "PUBLISHED"
  | "ARCHIVED"
  | "REJECTED"
  | "DELETED";

export interface ManagedCharacterReviewInfo {
  characterId?: number | null;
  characterName?: string | null;
  previewGifUrl?: string | null;
  frameCount?: number | null;
  frameDelayMs?: number | null;
  creatorName?: string | null;
  creatorEmail?: string | null;
}

export interface ManagedStoreProductItem {
  productId: number;
  productName: string;
  description?: string | null;
  rejectionReason?: string | null;
  productType: "LED" | "CHARACTER" | "BUNDLE" | "SUBSCRIPTION";
  status: BackendProductStatus;
  basePrice: number;
  thumbnailUrl?: string | null;
  galleryUrls: string[];
  reviewVideoUrl?: string | null;
  tags: TagItem[];
  createdAt?: string | null;
  updatedAt?: string | null;
  characterInfo?: ManagedCharacterReviewInfo | null;
}

async function fetchManagedStoreProductsPage(params?: {
  productType?: "LED" | "CHARACTER" | "BUNDLE" | "SUBSCRIPTION";
  status?: BackendProductStatus;
  page?: number;
  size?: number;
}): Promise<{ items: ManagedStoreProductItem[]; totalElements: number; totalPages: number }> {
  const token = await getSessionToken();
  const { data: envelope } = await axios.get<{
    data?: ManagedStoreProductItem[];
    meta?: { totalElements?: number; totalPages?: number };
  }>("/api/management/admin/store/products", {
    baseURL: getApiBaseUrl(),
    withCredentials: OpenAPI.WITH_CREDENTIALS,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    params: {
      productType: params?.productType,
      status: params?.status,
      page: params?.page ?? 0,
      size: params?.size ?? 200,
    },
  });
  const items = Array.isArray(envelope?.data) ? envelope.data : [];
  return {
    items,
    totalElements: envelope?.meta?.totalElements ?? items.length,
    totalPages: envelope?.meta?.totalPages ?? 1,
  };
}

const createdTime = (item: ManagedStoreProductItem) => Date.parse(item.createdAt ?? "") || 0;

/**
 * Sắp mới nhất trước. Backend trả theo mã tăng dần, nên phải tải đủ các trang rồi mới sắp: nếu chỉ lấy trang đầu
 * thì khi quá một trang, chính các sản phẩm mới nhất bị thiếu. Truyền `page` để chỉ lấy đúng trang đó.
 */
async function fetchManagedStoreProductsUncached(params?: Parameters<typeof fetchManagedStoreProductsPage>[0]) {
  let result: { items: ManagedStoreProductItem[]; totalElements: number; totalPages: number };
  if (params?.page !== undefined) {
    result = await fetchManagedStoreProductsPage(params);
  } else {
    let totalElements = 0;
    const items = await fetchAllPages(async (page) => {
      const res = await fetchManagedStoreProductsPage({ ...params, page });
      if (page === 0) totalElements = res.totalElements;
      return res;
    });
    result = { items, totalElements, totalPages: 1 };
  }
  return {
    ...result,
    items: [...result.items].sort((a, b) => createdTime(b) - createdTime(a) || b.productId - a.productId),
  };
}

/** BE chưa có GET managed product/{id} (route chỉ có PUT/DELETE → 405): nhớ để khỏi thử lại. */
let managedDetailUnsupported = false;

/**
 * GET /api/management/admin/store/products/{id} (API #15): một sản phẩm ở mọi trạng thái, không phải tải cả danh sách.
 * BE cũ trả 405 → tìm trong danh sách quản lý như trước. 404 = sản phẩm không tồn tại → null.
 */
export async function fetchManagedStoreProductDetail(
  productId: number,
  fallbackType?: "LED" | "CHARACTER" | "BUNDLE" | "SUBSCRIPTION",
): Promise<ManagedStoreProductItem | null> {
  if (!managedDetailUnsupported) {
    try {
      const token = await getSessionToken();
      const { data: envelope } = await axios.get<{ data?: ManagedStoreProductItem }>(
        `/api/management/admin/store/products/${productId}`,
        {
          baseURL: getApiBaseUrl(),
          withCredentials: OpenAPI.WITH_CREDENTIALS,
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        },
      );
      return envelope?.data ?? null;
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      if (status === 404) return null;
      if (status !== 405) throw err;
      managedDetailUnsupported = true;
    }
  }
  const res = await fetchManagedStoreProducts({ productType: fallbackType, size: 200 });
  return res.items.find((item) => Number(item.productId) === Number(productId)) ?? null;
}

/** Có cache ngắn hạn dùng chung (lib/query/manager-store.ts). */
export function fetchManagedStoreProducts(params?: Parameters<typeof fetchManagedStoreProductsUncached>[0]) {
  return cachedManagerStore("products", params, () => fetchManagedStoreProductsUncached(params));
}

export async function apiUpdateProductStatus(
  productId: number,
  status: "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED" | "REJECTED",
  rejectionReason?: string,
): Promise<void> {
  const token = await getSessionToken();
  const trimmedReason = rejectionReason?.trim();
  await axios.patch(
    `/api/management/admin/store/products/${productId}/status`,
    {
      status,
      ...(status === "REJECTED" && trimmedReason ? { rejectionReason: trimmedReason } : {}),
    },
    {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  markStoreChanged();
  notifyManagerCountsChanged();
}

export async function apiCreateStoreProduct(
  payload: CreateStoreProductRequest,
): Promise<CreatedStoreProductResponse> {
  const token = await getSessionToken();
  const { data } = await axios.post<{ data: CreatedStoreProductResponse }>(
    "/api/management/admin/store/products",
    payload,
    {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  markStoreChanged();
  return data.data;
}

export async function apiUpdateStoreProduct(
  productId: number,
  payload: UpdateStoreProductRequest,
): Promise<UpdatedStoreProductResponse> {
  const token = await getSessionToken();
  const { data } = await axios.put<{ data: UpdatedStoreProductResponse }>(
    `/api/management/admin/store/products/${productId}`,
    payload,
    {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  markStoreChanged();
  return data.data;
}

export async function apiDeleteStoreProduct(productId: number): Promise<void> {
  const token = await getSessionToken();
  try {
    await axios.delete(`/api/management/admin/store/products/${productId}`, {
      baseURL: getApiBaseUrl(),
      withCredentials: OpenAPI.WITH_CREDENTIALS,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  } catch (err: any) {
    if (err?.response?.status === 404) {
      // Đã được xóa mềm trên server trước đó
      markStoreChanged();
      return;
    }
    throw err;
  }
  markStoreChanged();
  notifyManagerCountsChanged();
}

export interface AdminCharacterSummary {
  characterId: number;
  characterName: string;
  description: string | null;
  characterType?: "STORE" | "COMMISSION";
  commissionId?: number | null;
  author?: {
    employeeId: number;
    fullName: string;
    email: string;
  } | null;
  totalVersions: number;
  createdAt: string;
}

export async function fetchAdminCharacters(params?: {
  query?: string;
  creatorEmployeeId?: number;
  characterType?: "STORE" | "COMMISSION";
  commissionId?: number;
  page?: number;
  size?: number;
}): Promise<AdminCharacterSummary[]> {
  const token = await getSessionToken();
  try {
    const res = await axios.get<{ data: AdminCharacterSummary[] }>(
      "/api/management/admin/characters",
      {
        baseURL: getApiBaseUrl(),
        withCredentials: OpenAPI.WITH_CREDENTIALS,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        params: {
          query: params?.query || undefined,
          creatorEmployeeId: params?.creatorEmployeeId || undefined,
          characterType: params?.characterType || undefined,
          commissionId: params?.commissionId || undefined,
          page: params?.page ?? 0,
          size: params?.size ?? 100,
        },
      },
    );
    return (res.data?.data ?? []).map((item) => ({
      ...item,
      characterType: item.characterType ?? "STORE",
      commissionId: item.commissionId ?? null,
    }));
  } catch (err) {
    console.warn("fetchAdminCharacters backend call failed:", err);
    return [];
  }
}
