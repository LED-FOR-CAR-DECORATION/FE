"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ROUTES, getRoleHomePath, canAccess } from "@/config/routes";

export default function ManagerRouteGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();
  const allowed = Boolean(user?.role) && user?.role !== "CUSTOMER" && canAccess(user?.role, pathname);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace(ROUTES.home);
      return;
    }
    if (!allowed) router.replace(getRoleHomePath(user?.role));
  }, [allowed, isAuthenticated, isLoading, router, user?.role]);

  if (isLoading) {
    return <main className="min-h-screen bg-background flex items-center justify-center text-sm font-semibold text-text-muted">Đang kiểm tra quyền truy cập...</main>;
  }
  if (!isAuthenticated) {
    return null;
  }
  if (!allowed) {
    return <main className="min-h-screen bg-background flex items-center justify-center text-sm font-semibold text-text-muted">Đang chuyển đến khu vực phù hợp...</main>;
  }

  return <>{children}</>;
}
