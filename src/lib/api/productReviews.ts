import { request } from "@/api_client/core/request";
import { OpenAPI } from "./client";

const endpoint = "/api/store/products/{id}/reviews";

export const MAX_REVIEW_COMMENT_LENGTH = 1000;
export const REVIEWS_PAGE_SIZE = 5;

export type ProductReview = {
  reviewId: number;
  /** Tên rút gọn do BE trả ("N. V. An"). */
  reviewerName: string;
  rating: number;
  comment?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProductReviews = {
  /** Trung bình làm tròn một chữ số; null khi chưa có đánh giá. */
  averageRating?: number | null;
  reviewCount: number;
  ratingCounts: Record<string, number>;
  reviews: ProductReview[];
  totalPages: number;
};

export type MyProductReview = { canReview: boolean; review?: ProductReview | null };

/** `page` đánh số từ 0. */
export async function fetchProductReviews(productId: number, page: number): Promise<ProductReviews> {
  const res = await request<{ data: Omit<ProductReviews, "totalPages">; meta?: { totalPages?: number } }>(OpenAPI, {
    method: "GET", url: endpoint, path: { id: productId }, query: { page, size: REVIEWS_PAGE_SIZE },
  });
  return { ...res.data, totalPages: res.meta?.totalPages ?? 1 };
}

export async function fetchMyProductReview(productId: number): Promise<MyProductReview> {
  const res = await request<{ data: MyProductReview }>(OpenAPI, {
    method: "GET", url: endpoint + "/me", path: { id: productId },
  });
  return res.data;
}

export async function saveMyProductReview(productId: number, body: { rating: number; comment?: string }): Promise<ProductReview> {
  const res = await request<{ data: ProductReview }>(OpenAPI, {
    method: "PUT", url: endpoint + "/me", path: { id: productId }, mediaType: "application/json", body,
  });
  return res.data;
}

export async function deleteMyProductReview(productId: number): Promise<void> {
  await request<void>(OpenAPI, { method: "DELETE", url: endpoint + "/me", path: { id: productId } });
}
