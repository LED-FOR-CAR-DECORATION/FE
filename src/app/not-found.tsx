import type { Metadata } from "next";
import Link from "next/link";
import RoleHomeLink from "@/components/ui/RoleHomeLink";
import StatusScreen from "@/components/ui/StatusScreen";
import { ROUTES } from "@/config/routes";

export const metadata: Metadata = { title: "Không tìm thấy trang | Lumintra" };

export default function NotFound() {
  return (
    <StatusScreen code="404" title="Không tìm thấy trang" message="Đường dẫn này không tồn tại hoặc trang đã được chuyển đi.">
      <RoleHomeLink />
      <Link href={ROUTES.products} className="btn-secondary inline-flex min-h-11 items-center px-4 text-xs font-black uppercase">
        Xem cửa hàng
      </Link>
    </StatusScreen>
  );
}
