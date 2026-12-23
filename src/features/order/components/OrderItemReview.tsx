"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ReviewForm, Stars } from "@/features/storefront/components/ProductReviewsSection";
import { fetchMyProductReview } from "@/lib/api/productReviews";
import { queryKeys } from "@/lib/query/keys";

/** Đánh giá của khách cho một sản phẩm trong đơn đã hoàn thành: xem lại, viết mới, sửa hoặc xóa. */
export default function OrderItemReview({ productId, productName }: { productId: number; productName: string }) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const mine = useQuery({
    queryKey: queryKeys.store.myProductReview(productId, user?.userId ?? ""),
    queryFn: () => fetchMyProductReview(productId),
    enabled: user?.role === "CUSTOMER",
    // Cache từ trang sản phẩm có thể còn ghi "chưa được đánh giá" dù đơn vừa hoàn thành.
    refetchOnMount: "always",
  });

  const handleDone = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.store.reviewsOf(productId) });
    setIsOpen(false);
  };

  if (mine.isPending || (mine.isFetching && !mine.data?.canReview)) {
    return <p role="status" className="mt-3 text-xs font-bold text-text-muted">Đang tải đánh giá…</p>;
  }

  if (!mine.data) {
    // BE trả 404 khi sản phẩm không còn hiển thị trên cửa hàng.
    if ((mine.error as { status?: number } | null)?.status === 404) {
      return <p className="mt-3 text-xs font-semibold text-text-muted">Sản phẩm không còn trên cửa hàng nên không thể đánh giá.</p>;
    }
    return (
      <p role="alert" className="mt-3 text-xs font-bold text-red-700">
        Không tải được đánh giá.{" "}
        <button type="button" onClick={() => void mine.refetch()} className="cursor-pointer underline">Thử lại</button>
      </p>
    );
  }

  const { canReview, review } = mine.data;
  if (!canReview) {
    return <p className="mt-3 text-xs font-semibold text-text-muted">Hiện chưa thể đánh giá sản phẩm này.</p>;
  }

  if (isOpen) {
    return (
      <div className="mt-3 space-y-2">
        <ReviewForm productId={productId} review={review} onDone={handleDone} />
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="cursor-pointer text-xs font-bold text-black underline"
        >
          Đóng
        </button>
      </div>
    );
  }

  if (!review) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Đánh giá sản phẩm ${productName}`}
        className="btn-primary mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase"
      >
        <Star size={13} aria-hidden /> Đánh giá sản phẩm
      </button>
    );
  }

  return (
    <div className="mt-3 border-2 border-black bg-[#f7fbf8] p-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-xs font-black uppercase text-black">Đánh giá của bạn</span>
        <Stars value={review.rating} />
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={`Sửa đánh giá sản phẩm ${productName}`}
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
