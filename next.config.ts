import type { NextConfig } from "next";

/**
 * URL đã đổi hoặc trang đã gộp (xem `docs/routing.md`). Tham số trên URL được Next giữ lại.
 * `permanent: false` để trình duyệt không nhớ vĩnh viễn; quy tắc cụ thể đặt trước.
 */
const MOVED_ROUTES: Array<[source: string, destination: string]> = [
  ["/commission", "/profile/commissions"],
  ["/commission/new", "/commissions/new"],
  ["/commission/:commissionId/payment", "/commissions/:commissionId/payment"],
  ["/commission/:commissionId/chat", "/messages?commissionId=:commissionId"],
  ["/profile/subscription", "/profile/subscriptions"],
  ["/profile/account", "/profile"],
  ["/profile/addresses", "/profile"],
  ["/designer/dashboard", "/designer"],
  ["/designer/store-uploads", "/designer/publish"],
  ["/designer/commissions/:commissionId/design", "/designer/commissions/:commissionId"],
  ["/designer/commissions/:commissionId/submissions/:submissionId", "/designer/commissions/:commissionId"],
  ["/staff/commission/pricing", "/manager/commissions/pricing"],
  ["/staff/commission/:commissionId/chat", "/staff/messages?commissionId=:commissionId"],
  ["/staff/commission", "/staff/commissions"],
  ["/staff/chat", "/staff/messages"],
  ["/staff/pricing", "/manager/store"],
  ["/admin/users/create", "/admin/users/new"],
];

const nextConfig: NextConfig = {
  async redirects() {
    return MOVED_ROUTES.map(([source, destination]) => ({ source, destination, permanent: false }));
  },
  cacheComponents: true,
  partialPrefetching: false,
  reactCompiler: true,
  experimental: {
    agentUpgrade: "security",
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
