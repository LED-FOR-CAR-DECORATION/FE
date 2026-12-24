import type { Metadata } from "next";
import { Suspense } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CustomerGuideCenter from "@/features/guide/components/CustomerGuideCenter";
import { SITE } from "@/config/site";

export const metadata: Metadata = {
  title: `Hướng dẫn sử dụng | ${SITE.name}`,
  description:
    "Hướng dẫn từng bước cho khách hàng Lumintra: mua bảng LED và nhân vật Pixel Art, kết nối App Mobile, đặt thiết kế riêng, gói hội viên và bảo hành thiết bị.",
};

export default function GuidePage() {
  return (
    <>
      <Header />
      <Suspense
        fallback={
          <main className="flex-1 bg-[#f5f5f5] py-12 text-center text-sm font-bold text-text-muted">
            Đang tải hướng dẫn sử dụng...
          </main>
        }
      >
        <CustomerGuideCenter />
      </Suspense>
      <Footer />
    </>
  );
}

