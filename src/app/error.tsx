"use client";

import { useEffect } from "react";
import RoleHomeLink from "@/components/ui/RoleHomeLink";
import StatusScreen from "@/components/ui/StatusScreen";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusScreen code="Lỗi" title="Trang gặp sự cố" message="Đã có lỗi khi hiển thị trang này. Bạn có thể thử tải lại.">
      <button type="button" onClick={() => retry()} className="btn-primary inline-flex min-h-11 items-center px-4 text-xs font-black uppercase">
        Thử lại
      </button>
      <RoleHomeLink variant="secondary" />
    </StatusScreen>
  );
}
