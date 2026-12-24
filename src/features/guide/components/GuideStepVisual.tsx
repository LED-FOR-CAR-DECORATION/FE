"use client";

import {
  ArrowRight,
  Bluetooth,
  CheckCircle2,
  Crown,
  MessageSquare,
  Package,
  PencilRuler,
  QrCode,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Store,
  Truck,
  UserCheck,
} from "lucide-react";
import type { GuideTopicId } from "../guideData";

interface FlowNode {
  label: string;
  sub: string;
  accent?: string;
  icon: typeof Store;
}

const FLOW_BY_TOPIC: Record<GuideTopicId, FlowNode[]> = {
  shopping: [
    { label: "Cửa hàng", sub: "Chọn LED / Nhân vật / Bundle", icon: Store, accent: "bg-[#e9f5ed]" },
    { label: "Giỏ hàng", sub: "Kiểm tra & chọn địa chỉ", icon: ShoppingCart, accent: "bg-white" },
    { label: "Quét VietQR", sub: "Tự động xác nhận", icon: QrCode, accent: "bg-[#fef08a]" },
    { label: "Nhận hàng", sub: "Mở khóa ngay / Giao Ahamove", icon: Truck, accent: "bg-primary" },
  ],
  "device-app": [
    { label: "Đăng nhập App", sub: "Cùng tài khoản Web", icon: Smartphone, accent: "bg-[#e9f5ed]" },
    { label: "Quét tem QR", sub: "Gắn LED & kích hoạt BH", icon: QrCode, accent: "bg-[#fef08a]" },
    { label: "Ghép nối BLE", sub: "Kết nối Bluetooth trực tiếp", icon: Bluetooth, accent: "bg-[#dbeafe]" },
    { label: "Chiếu lên LED", sub: "Nhân vật / DIY / Chữ chạy", icon: Sparkles, accent: "bg-primary" },
  ],
  commission: [
    { label: "Tạo yêu cầu", sub: "Chọn gói & gửi ảnh mẫu", icon: PencilRuler, accent: "bg-[#e9f5ed]" },
    { label: "Thanh toán QR", sub: "Mở khóa phòng chat", icon: QrCode, accent: "bg-[#fef08a]" },
    { label: "Trao đổi & Sửa", sub: "Xem bản vẽ trong Hộp thư", icon: MessageSquare, accent: "bg-[#dbeafe]" },
    { label: "Duyệt & Lưu", sub: "Vào Thư viện vĩnh viễn", icon: CheckCircle2, accent: "bg-primary" },
  ],
  subscription: [
    { label: "Chọn gói VIP", sub: "30 ngày hoặc Trọn đời", icon: Crown, accent: "bg-[#fef08a]" },
    { label: "Thanh toán QR", sub: "Khấu trừ khi nâng cấp", icon: QrCode, accent: "bg-white" },
    { label: "Kích hoạt ngay", sub: "Mở khóa kho & tăng slot", icon: Sparkles, accent: "bg-primary" },
    { label: "Đồng bộ Mobile", sub: "Dùng Mẫu chữ & DIY mới", icon: Smartphone, accent: "bg-[#e9f5ed]" },
  ],
  warranty: [
    { label: "Hồ sơ & Thiết bị", sub: "LED đã gắn & còn hạn BH", icon: UserCheck, accent: "bg-[#e9f5ed]" },
    { label: "Tạo phiếu BH", sub: "Mô tả lỗi + tối đa 5 ảnh", icon: ShieldCheck, accent: "bg-[#fef08a]" },
    { label: "Duyệt & Kiểm tra", sub: "Online → Kiểm tra thực tế", icon: Package, accent: "bg-[#dbeafe]" },
    { label: "Sửa / Đổi mới", sub: "Cập nhật kết quả trên phiếu", icon: CheckCircle2, accent: "bg-primary" },
  ],
};

/**
 * Sơ đồ trực quan hóa quy trình bằng giao diện Neo-Brutalist thuần code (không cần ảnh chụp màn hình).
 */
export default function GuideStepVisual({ topicId }: { topicId: GuideTopicId }) {
  const nodes = FLOW_BY_TOPIC[topicId];

  return (
    <div
      aria-label="Sơ đồ tóm tắt quy trình"
      className="border-2 border-black bg-[#f7fbf8] p-4 shadow-[3px_3px_0_0_#000]"
    >
      <p className="mb-3 text-[11px] font-black uppercase tracking-wider text-text-muted">
        Tóm tắt luồng thao tác (4 bước)
      </p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {nodes.map((node, idx) => {
          const Icon = node.icon;
          const isLast = idx === nodes.length - 1;
          return (
            <div key={node.label} className="relative flex items-stretch gap-2">
              <div
                className={`flex flex-1 items-start gap-2.5 border-2 border-black p-3 shadow-[2px_2px_0_0_#000] ${
                  node.accent ?? "bg-white"
                }`}
              >
                <div className="grid h-8 w-8 shrink-0 place-items-center border-2 border-black bg-white text-black">
                  <Icon size={15} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] font-black text-black/60">
                      0{idx + 1}
                    </span>
                    <p className="truncate text-xs font-black uppercase text-black">
                      {node.label}
                    </p>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium leading-snug text-text-muted">
                    {node.sub}
                  </p>
                </div>
              </div>
              {!isLast && (
                <div
                  aria-hidden="true"
                  className="hidden shrink-0 items-center justify-center text-black lg:flex"
                >
                  <ArrowRight size={15} strokeWidth={2.5} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

