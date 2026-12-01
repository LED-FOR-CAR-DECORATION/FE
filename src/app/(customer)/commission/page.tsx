import { Suspense } from "react";
import Header from "@/components/layout/Header";
import CommissionRequestList from "@/features/commission/components/CommissionRequestList";

export default function CommissionPage() {
  return (
    <>
      <Header />
      <main className="viewport-lock-lg flex-1 bg-background py-5 text-text-main lg:py-3">
        <div className="mx-auto flex w-full max-w-6xl flex-col px-4 sm:px-6 lg:h-full lg:min-h-0">
          <Suspense fallback={<div className="neo-box-no-hover flex-1 bg-white p-6 text-xs font-bold text-text-muted">Đang tải danh sách yêu cầu thiết kế...</div>}>
            <CommissionRequestList />
          </Suspense>
        </div>
      </main>
    </>
  );
}
