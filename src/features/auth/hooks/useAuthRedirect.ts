"use client";

import { useCallback, useEffect, useState } from "react";
import { ROUTES } from "@/config/routes";
import { destinationAfterSignIn, safeRedirect } from "../redirect";
import type { AuthUser } from "../types";
import { useAuth } from "./useAuth";

/** `returnUrl` trên trang đăng nhập / đăng ký, và bước hoàn tất đăng nhập dùng chung cho mọi cách đăng nhập. */
export function useAuthRedirect() {
  const { login } = useAuth();
  const [redirectTo, setRedirectTo] = useState<string>(ROUTES.home);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // `redirect` là tên tham số cũ, vẫn nhận để link đã lưu không hỏng.
    setRedirectTo(safeRedirect(params.get("returnUrl") ?? params.get("redirect"), window.location.origin));
  }, []);

  const completeSignIn = useCallback(
    (user: AuthUser) => {
      login(user);
      const destination = destinationAfterSignIn(user.role, redirectTo);
      window.setTimeout(() => window.location.assign(destination), 600);
    },
    [login, redirectTo],
  );

  return { redirectTo, completeSignIn };
}
