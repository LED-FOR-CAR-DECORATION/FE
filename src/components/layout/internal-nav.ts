/** Menu entries and role helpers for the internal (back-office) shell. */
import {
  Activity,
  Award,
  Boxes,
  ClipboardList,
  Cpu,
  LayoutDashboard,
  MessageCircle,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Store,
  Tag,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/features/auth/types";
import { ROUTES } from "@/config/routes";

export type MenuItem = {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  roles: UserRole[];
};

export const menuItems: MenuItem[] = [
  // First entry: the admin sidebar starts with it, and it is the admin's home page (getRoleHomePath).
  {
    label: "Giám sát hệ thống",
    description: "Lưu lượng API, độ trễ, lỗi và tình trạng máy chủ",
    href: ROUTES.admin.monitoring,
    icon: Activity,
    roles: ["ADMIN"],
  },
  {
    label: "Nhân vật cửa hàng",
    description: "Quản lý nhân vật cửa hàng tự tạo và đăng bán lên Store",
    href: ROUTES.designer.characters,
    icon: Store,
    roles: ["DESIGNER"],
  },
  {
    label: "Yêu cầu thiết kế riêng",
    description: "Thực hiện và nộp bản thiết kế cho yêu cầu riêng được giao",
    href: ROUTES.designer.commissions,
    icon: ClipboardList,
    roles: ["DESIGNER"],
  },
  {
    label: "Kỹ năng của tôi",
    description: "Chọn tiêu chí bạn làm tốt để được phân công đúng việc",
    href: ROUTES.designer.skills,
    icon: Award,
    roles: ["DESIGNER"],
  },
  {
    label: "Tổng quan",
    description: "Thống kê và tình trạng hoạt động hệ thống",
    href: "/",
    icon: LayoutDashboard,
    roles: ["DESIGNER", "STAFF", "MANAGER"],
  },
  {
    label: "Quản lý đơn hàng",
    description: "Xác nhận đơn và chuẩn bị giao hàng",
    href: ROUTES.staff.orders,
    icon: ShoppingCart,
    roles: ["STAFF"],
  },
  {
    label: "Giao hàng",
    description: "Theo dõi vận đơn và trạng thái giao hàng",
    href: ROUTES.staff.deliveries,
    icon: Truck,
    roles: ["STAFF"],
  },
  {
    label: "Quản lý Yêu cầu thiết kế nhân vật",
    description: "Duyệt yêu cầu, báo giá và phân công nhà thiết kế",
    href: ROUTES.staff.commissions,
    icon: ClipboardList,
    roles: ["STAFF"],
  },
  {
    label: "Tin nhắn khách hàng",
    description: "Trao đổi với khách, duyệt bản nháp và gửi thẻ chỉnh sửa",
    href: ROUTES.staff.messages,
    icon: MessageCircle,
    roles: ["STAFF"],
  },
  {
    label: "Quản lý kho LED",
    description: "Theo dõi mẫu thiết bị và số lượng tồn kho",
    href: ROUTES.manager.inventory,
    icon: Boxes,
    roles: ["MANAGER"],
  },

  {
    label: "Quản lý cửa hàng sản phẩm",
    description: "Quản lý sản phẩm, giá bán và hiển thị",
    href: ROUTES.manager.store,
    icon: Store,
    roles: ["MANAGER"],
  },
  {
    label: "Quản lý thẻ sản phẩm",
    description: "Tạo, sửa và xóa thẻ danh mục phân loại",
    href: ROUTES.manager.tags,
    icon: Tag,
    roles: ["MANAGER"],
  },
  {
    label: "Ghi nhận bảo hành",
    description: "Thẩm định, duyệt và theo dõi phiếu bảo hành",
    href: ROUTES.manager.warranty,
    icon: ShieldCheck,
    roles: ["MANAGER"],
  },
  {
    label: "Ghi nhận bảo hành",
    description: "Tiếp nhận tại quầy, hoàn thành và từ chối bảo hành",
    href: ROUTES.staff.warranty,
    icon: ShieldCheck,
    roles: ["STAFF"],
  },
  {
    label: "Quản lý yêu cầu thiết kế",
    description: "Theo dõi yêu cầu, phân công họa sĩ, duyệt bản nháp và quản lý ảnh gửi khách hàng",
    href: ROUTES.manager.commissions,
    icon: ClipboardList,
    roles: ["MANAGER"],
  },
  {
    label: "Cấu hình giá Yêu cầu thiết kế",
    description: "Thiết lập tiêu chí, tùy chọn và phụ thu",
    href: ROUTES.manager.commissionPricing,
    icon: Settings2,
    roles: ["MANAGER"],
  },
  {
    label: "Tiêu chí họa sĩ",
    description: "Đặt tiêu chí và gắn cho từng họa sĩ để phân công đúng người",
    href: ROUTES.manager.designCriteria,
    icon: Award,
    roles: ["MANAGER"],
  },
  {
    label: "Quản lý người dùng",
    description: "Xem danh sách tài khoản nội bộ",
    href: ROUTES.admin.users,
    icon: Users,
    roles: ["ADMIN"],
  },
  {
    label: "Quản lý firmware",
    description: "Phát hành, theo dõi và thu hồi firmware OTA cho mẫu LED",
    href: ROUTES.admin.firmware,
    icon: Cpu,
    roles: ["ADMIN"],
  },
];

export const roleLabels: Record<UserRole, string> = {
  CUSTOMER: "Khách hàng",
  DESIGNER: "Designer",
  STAFF: "Nhân viên",
  MANAGER: "Quản lý",
  ADMIN: "Quản trị viên",
};
