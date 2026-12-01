"use client";

import Link from "next/link";
import { getRoleHomePath } from "@/config/routes";
import { useAuth } from "@/features/auth/hooks/useAuth";

/** Về trang chủ đúng vai trò: nhân viên về khu làm việc, khách về trang chủ cửa hàng. */
export default function RoleHomeLink({ variant = "primary" }: { variant?: "primary" | "secondary" }) {
  const { user } = useAuth();
  return (
    <Link href={getRoleHomePath(user?.role)}
      className={`${variant === "primary" ? "btn-primary" : "btn-secondary"} inline-flex min-h-11 items-center px-4 text-xs font-black uppercase`}>
      Về trang chủ
    </Link>
  );
}
