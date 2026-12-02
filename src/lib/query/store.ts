/**
 * Dữ liệu cửa hàng công khai (catalogue, tag, chi tiết sản phẩm) dùng chung cache giữa các trang.
 * Dữ liệu này đổi rất chậm nên giữ STORE_STALE_MS; `force` dùng cho nút "Tải lại".
 *
 * BE đã có `q`/`tags`/`sort` và `/api/store/products/facets` (API #9) nhưng `/products` vẫn lọc phía client: catalogue
 * chỉ tải một lần cho cả trang chủ, `/products` và phần "sản phẩm liên quan", nên lọc phía server sẽ thêm request
 * mỗi lần đổi bộ lọc. Chuyển sang server khi catalogue lớn tới mức không tải hết được.
 */
import type { QueryClient } from "@tanstack/react-query";
import type { TagItem } from "@/api_client";
import type { CatalogProduct } from "@/features/cart/catalog";
import { fetchAllPages } from "@/lib/api/paging";
import {
  fetchBestSellingProducts,
  fetchNewLedArrivals,
  fetchStoreProductDetail,
  fetchStoreProducts,
  fetchStoreTags,
  type RecommendedCatalogProduct,
} from "@/lib/api/products";
import { queryKeys } from "./keys";

export const STORE_STALE_MS = 30_000;
export const STORE_TAGS_STALE_MS = 5 * 60_000;

type ForceOption = { force?: boolean };

export function fetchStoreCatalogCached(queryClient: QueryClient, { force = false }: ForceOption = {}): Promise<CatalogProduct[]> {
  return queryClient.fetchQuery({
    queryKey: queryKeys.store.products(),
    queryFn: () => fetchAllPages((page) => fetchStoreProducts({ sort: "newest", page, size: 100 })),
    staleTime: force ? 0 : STORE_STALE_MS,
  });
}

export function fetchStoreTagsCached(queryClient: QueryClient, { force = false }: ForceOption = {}): Promise<TagItem[]> {
  return queryClient.fetchQuery({
    queryKey: queryKeys.store.tags(),
    queryFn: () => fetchStoreTags(),
    staleTime: force ? 0 : STORE_TAGS_STALE_MS,
  });
}

export function fetchStoreProductDetailCached(
  queryClient: QueryClient,
  productId: string | number,
  { force = false }: ForceOption = {},
): Promise<CatalogProduct | null> {
  return queryClient.fetchQuery({
    queryKey: queryKeys.store.productDetail(productId),
    queryFn: () => fetchStoreProductDetail(productId),
    staleTime: force ? 0 : STORE_STALE_MS,
  });
}

export function fetchBestSellersCached(
  queryClient: QueryClient,
  limit = 8,
  { force = false }: ForceOption = {},
): Promise<RecommendedCatalogProduct[]> {
  return queryClient.fetchQuery({
    queryKey: queryKeys.store.bestSellers(limit),
    queryFn: () => fetchBestSellingProducts(limit),
    staleTime: force ? 0 : STORE_STALE_MS,
  });
}

export function fetchNewLedArrivalsCached(
  queryClient: QueryClient,
  limit = 5,
  { force = false }: ForceOption = {},
): Promise<RecommendedCatalogProduct[]> {
  return queryClient.fetchQuery({
    queryKey: queryKeys.store.newLedArrivals(limit),
    queryFn: () => fetchNewLedArrivals(limit),
    staleTime: force ? 0 : STORE_STALE_MS,
  });
}
