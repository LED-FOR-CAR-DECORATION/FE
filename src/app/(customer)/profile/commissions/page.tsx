import { Suspense } from "react";
import CustomerSidebar from "@/components/layout/CustomerSidebar";
import Header from "@/components/layout/Header";
import CommissionRequestList from "@/features/commission/components/CommissionRequestList";

export default function ProfileCommissionsPage() {
  return (
    <>
      <Header />
      <main className="viewport-lock-lg flex-1 bg-background py-5 text-text-main lg:py-3">
        <div className="flex w-full flex-col gap-5 px-4 lg:h-full lg:min-h-0 lg:flex-row lg:items-stretch lg:px-5">
          <div className="shrink-0">
            <CustomerSidebar />
          </div>
          <div className="flex min-w-0 flex-1 flex-col lg:h-full lg:min-h-0">
            <Suspense fallback={<div className="neo-box-no-hover flex-1 bg-white p-6 text-xs font-bold text-text-muted">Đang tải danh sách yêu cầu thiết kế...</div>}>
              <CommissionRequestList />
            </Suspense>
          </div>
        </div>
      </main>
    </>
  );
}
