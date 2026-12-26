/**
 * Query key tập trung: invalidate theo tiền tố (vd. `queryKeys.orders.all`) sẽ làm mới mọi query con.
 * Thêm key mới ở đây thay vì viết mảng rời rạc trong component.
 */
export const queryKeys = {
  me: ["me"] as const,
  account: {
    signInMethods: (userId: string) => ["account", "sign-in-methods", userId] as const,
  },
  orders: {
    all: ["orders"] as const,
    customer: () => ["orders", "customer"] as const,
    staff: () => ["orders", "staff"] as const,
    customerDetail: (orderId: string | number) => ["orders", "customer", "detail", String(orderId)] as const,
    staffDetail: (orderId: string | number) => ["orders", "staff", "detail", String(orderId)] as const,
  },
  gallery: {
    all: ["gallery"] as const,
    owned: (userId: string) => ["gallery", "owned", userId] as const,
    subscriptions: (userId: string) => ["gallery", "subscriptions", userId] as const,
  },
  store: {
    all: ["store"] as const,
    products: () => ["store", "products"] as const,
    productDetail: (productId: string | number) => ["store", "product", String(productId)] as const,
    /** Tiền tố của mọi query đánh giá thuộc một sản phẩm. */
    reviewsOf: (productId: number) => ["store", "reviews", productId] as const,
    productReviews: (productId: number, page: number) => ["store", "reviews", productId, "list", page] as const,
    myProductReview: (productId: number, userId: string) => ["store", "reviews", productId, "me", userId] as const,
    tags: () => ["store", "tags"] as const,
    bestSellers: (limit = 8) => ["store", "best-sellers", limit] as const,
    newLedArrivals: (limit = 5) => ["store", "new-led-arrivals", limit] as const,
    cartRecommendations: (userId: string, cartIdsKey: string, limit = 8) =>
      ["store", "cart-recommendations", userId, cartIdsKey, limit] as const,
  },
  commissions: {
    all: ["commissions"] as const,
    detail: (commissionId: number) => ["commissions", "detail", commissionId] as const,
    customerDetail: (commissionId: number) => ["commissions", "customer-detail", commissionId] as const,
    messages: (commissionId: number) => ["commissions", "messages", commissionId] as const,
  },
} as const;
