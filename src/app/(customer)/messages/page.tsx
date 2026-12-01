import type { Metadata } from "next";
import { Suspense } from "react";
import CustomerSidebar from "@/components/layout/CustomerSidebar";
import Header from "@/components/layout/Header";
import CustomerInbox from "@/features/commission-chat/components/CustomerInbox";

export const metadata: Metadata = {
  title: "Tin nhắn | LUMINTRA",
  description: "Trao đổi với nhân viên LUMINTRA về các yêu cầu thiết kế riêng của bạn.",
};

/** Hộp thư kiểu Messenger: hiển thị cùng CustomerSidebar đồng bộ với các trang tài khoản. */
export default function CustomerMessagesPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-text-main">
      <Header />
      <main className="viewport-lock-lg flex-1 bg-background py-5 lg:py-3">
        <div className="flex w-full flex-col gap-5 px-4 lg:h-full lg:min-h-0 lg:flex-row lg:items-stretch lg:px-5">
          <div className="shrink-0">
            <CustomerSidebar />
          </div>
          <div className="flex min-h-[540px] min-w-0 flex-1 flex-col lg:h-full lg:min-h-0">
            <Suspense
              fallback={
                <div className="neo-box-no-hover flex flex-1 items-center justify-center bg-white p-6 text-sm font-bold text-text-muted">
                  Đang tải tin nhắn…
                </div>
              }
            >
              <CustomerInbox />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}
