"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import { loginPath, productPath } from "@/config/routes";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getApiErrorMessage } from "@/lib/api/auth";
import {
  deleteMyProductReview,
  fetchMyProductReview,
  fetchProductReviews,
  MAX_REVIEW_COMMENT_LENGTH,
  saveMyProductReview,
  type ProductReview,
} from "@/lib/api/productReviews";
import { queryKeys } from "@/lib/query/keys";

const STARS = [1, 2, 3, 4, 5];

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span role="img" aria-label={`${value} trên 5 sao`} className="inline-flex gap-0.5">
      {STARS.map((star) => (
        <Star key={star} size={size} aria-hidden className={star <= Math.round(value) ? "fill-amber-400 text-black" : "text-black/35"} />
      ))}
    </span>
  );
}

/** Điểm trung bình đặt cạnh tên sản phẩm, bấm để xuống phần đánh giá. Dùng chung cache với trang đầu của danh sách. */
export function ProductRatingLink({ productId }: { productId: number }) {
  const { data } = useQuery({
    queryKey: queryKeys.store.productReviews(productId, 0),
    queryFn: () => fetchProductReviews(productId, 0),
  });
  if (!data) return null;
  return (
    <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-xs font-bold text-black hover:underline">
      {data.averageRating != null && <Stars value={data.averageRating} />}
      {data.averageRating != null
        ? `${data.averageRating.toLocaleString("vi-VN")} (${data.reviewCount} đánh giá)`
        : "Chưa có đánh giá"}
    </a>
  );
}

export function ReviewForm({ productId, review, onDone }: {
  productId: number;
  review?: ProductReview | null;
  onDone: () => Promise<unknown>;
}) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function run(task: () => Promise<unknown>, done: string, fallback: string) {
    if (busy) return false;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task();
      await onDone();
      setNotice(done);
      return true;
    } catch (failure) {
      setError(getApiErrorMessage(failure, fallback));
      return false;
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!rating) {
      setError("Hãy chọn số sao.");
      return;
    }
    void run(() => saveMyProductReview(productId, { rating, comment }), "Đã lưu đánh giá.", "Không lưu được đánh giá.");
  }

  async function remove() {
    if (await run(() => deleteMyProductReview(productId), "Đã xóa đánh giá.", "Không xóa được đánh giá.")) {
      setRating(0);
      setComment("");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 border-2 border-black bg-[#f7fbf8] p-4">
      <fieldset disabled={busy} className="space-y-3">
        <legend className="text-xs font-black uppercase text-black">
          {review ? "Đánh giá của bạn" : "Viết đánh giá"}
        </legend>
        <div className="flex">
          {STARS.map((star) => (
            <label key={star} className="cursor-pointer p-1.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-black">
              <input
                type="radio"
                name="rating"
                value={star}
                checked={rating === star}
                onChange={() => setRating(star)}
                className="sr-only"
              />
              <span className="sr-only">{star} sao</span>
              <Star size={26} aria-hidden className={star <= rating ? "fill-amber-400 text-black" : "text-black/40"} />
            </label>
          ))}
        </div>
        <label className="block text-xs font-bold text-black">
          Bình luận (không bắt buộc)
          <textarea
            value={comment}
            maxLength={MAX_REVIEW_COMMENT_LENGTH}
            rows={3}
            onChange={(event) => setComment(event.target.value)}
            className="mt-1 w-full border-2 border-black bg-white p-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className="btn-primary px-4 py-2 text-xs font-black disabled:opacity-50">
            {busy ? "Đang lưu…" : review ? "Lưu thay đổi" : "Gửi đánh giá"}
          </button>
          {review && (
            <button type="button" onClick={remove} className="btn-secondary px-4 py-2 text-xs font-bold disabled:opacity-50">
              Xóa đánh giá
            </button>
          )}
        </div>
      </fieldset>
      {error && <p role="alert" className="text-xs font-bold text-red-700">{error}</p>}
      {notice && <p role="status" className="text-xs font-bold text-primary-ink">{notice}</p>}
    </form>
  );
}

/** Đánh giá đã gửi của chính khách, kèm nút mở lại form để sửa hoặc xóa. */
export function MyReviewCard({ review, onEdit, editLabel }: { review: ProductReview; onEdit: () => void; editLabel?: string }) {
  return (
    <div className="border-2 border-black bg-[#f7fbf8] p-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-xs font-black uppercase text-black">Đánh giá của bạn</span>
        <Stars value={review.rating} />
        <button
          type="button"
          onClick={onEdit}
          aria-label={editLabel}
          className="ml-auto cursor-pointer text-xs font-bold text-black underline"
        >
          Sửa
        </button>
      </div>
      {review.comment && (
        <p className="mt-1.5 whitespace-pre-line break-words text-sm font-medium leading-relaxed text-black">{review.comment}</p>
      )}
    </div>
  );
}

/** Một bình luận trong danh sách. Có `onEdit` nghĩa là đánh giá của chính khách đang xem. */
function ReviewItem({ review, onEdit }: { review: ProductReview; onEdit?: () => void }) {
  return (
    <div className="flex gap-3">
      <span
        aria-hidden
        className={`grid h-9 w-9 shrink-0 place-items-center border-2 border-black text-sm font-black uppercase text-black ${onEdit ? "bg-primary" : "bg-gray-100"}`}
      >
        {review.reviewerName.trim().charAt(0) || "?"}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <strong className="break-words text-sm font-black text-black">{review.reviewerName}</strong>
          {onEdit && (
            <>
              <span className="border border-black bg-primary/30 px-1.5 text-xs font-bold text-black">Bạn</span>
              <button type="button" onClick={onEdit} className="ml-auto cursor-pointer text-xs font-bold text-black underline">
                Sửa
              </button>
            </>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Stars value={review.rating} />
          <time dateTime={review.createdAt} className="text-xs font-medium text-text-muted">
            {new Date(review.createdAt).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}
          </time>
        </div>
        {review.comment && (
          <p className="mt-2 whitespace-pre-line break-words text-sm font-medium leading-relaxed text-black">{review.comment}</p>
        )}
      </div>
    </div>
  );
}

export default function ProductReviewsSection({ productId }: { productId: number }) {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const isCustomer = isAuthenticated && user?.role === "CUSTOMER";
  const [page, setPage] = useState(1);
  const [isEditing, setIsEditing] = useState(false);

  const list = useQuery({
    queryKey: queryKeys.store.productReviews(productId, page - 1),
    queryFn: () => fetchProductReviews(productId, page - 1),
    placeholderData: (previous) => previous,
  });
  const mine = useQuery({
    queryKey: queryKeys.store.myProductReview(productId, user?.userId ?? ""),
    queryFn: () => fetchMyProductReview(productId),
    enabled: isCustomer,
  });

  const handleDone = async () => {
    setPage(1);
    await queryClient.invalidateQueries({ queryKey: queryKeys.store.reviewsOf(productId) });
    setIsEditing(false);
  };

  const data = list.data;
  const myReview = mine.data?.canReview ? mine.data.review : null;
  // Đánh giá của khách luôn đứng đầu trang 1 nên bỏ khỏi vị trí gốc để không lặp lại.
  const otherReviews = data?.reviews.filter((review) => review.reviewId !== myReview?.reviewId) ?? [];

  return (
    <section id="reviews" className="neo-box-no-hover mt-8 scroll-mt-24 bg-white p-6">
      <h2 className="mb-4 border-b-2 border-black pb-3 text-sm font-black uppercase tracking-wider text-black">
        Đánh giá sản phẩm{data ? ` (${data.reviewCount})` : ""}
      </h2>

      <div className={data?.averageRating != null ? "grid gap-6 md:grid-cols-[260px_1fr]" : undefined}>
        {data?.averageRating != null && (
          <div>
            <p className="flex items-center gap-2">
              <strong className="text-3xl font-black text-black">{data.averageRating.toLocaleString("vi-VN")}</strong>
              <Stars value={data.averageRating} size={18} />
            </p>
            <ul className="mt-3 space-y-1 text-xs font-bold text-black">
              {[...STARS].reverse().map((star) => {
                const count = data.ratingCounts[star] ?? 0;
                return (
                  <li key={star} className="flex items-center gap-2">
                    <span className="w-10 shrink-0">{star} sao</span>
                    <span aria-hidden className="h-2 flex-1 border border-black bg-white">
                      <span className="block h-full bg-amber-400" style={{ width: `${(count / data.reviewCount) * 100}%` }} />
                    </span>
                    <span className="w-6 text-right tabular-nums">{count}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="min-w-0 space-y-4">
          {list.isPending ? (
            <p role="status" className="text-xs font-bold text-text-muted">Đang tải đánh giá…</p>
          ) : !data ? (
            <p role="alert" className="text-xs font-bold text-red-700">
              Không tải được đánh giá.{" "}
              <button type="button" onClick={() => list.refetch()} className="cursor-pointer underline">Thử lại</button>
            </p>
          ) : data.reviewCount === 0 ? (
            <p className="text-sm font-medium text-text-muted">Sản phẩm chưa có đánh giá nào.</p>
          ) : (
            <ul className="divide-y-2 divide-dashed divide-gray-200">
              {myReview && page === 1 && (
                <li className="py-4 first:pt-0">
                  {isEditing ? (
                    <div className="space-y-2">
                      <ReviewForm productId={productId} review={myReview} onDone={handleDone} />
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="cursor-pointer text-xs font-bold text-black underline"
                      >
                        Đóng
                      </button>
                    </div>
                  ) : (
                    <ReviewItem review={myReview} onEdit={() => setIsEditing(true)} />
                  )}
                </li>
              )}
              {otherReviews.map((review) => (
                <li key={review.reviewId} className="py-4 first:pt-0">
                  <ReviewItem review={review} />
                </li>
              ))}
            </ul>
          )}

          {data && data.totalPages > 1 && (
            <Pagination page={page} totalPages={data.totalPages} onPageChange={setPage} ariaLabel="Phân trang đánh giá" />
          )}

          {mine.data?.canReview ? (
            !myReview && <ReviewForm productId={productId} onDone={handleDone} />
          ) : mine.data ? (
            <p className="text-xs font-semibold text-text-muted">Bạn có thể đánh giá sau khi hoàn tất đơn hàng có sản phẩm này.</p>
          ) : !authLoading && !isAuthenticated ? (
            <p className="text-xs font-semibold text-text-muted">
              <Link href={loginPath(productPath(productId))} className="font-black text-primary-ink underline">Đăng nhập</Link>{" "}
              để đánh giá sản phẩm bạn đã mua.
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
