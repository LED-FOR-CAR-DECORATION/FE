# Quy chuẩn routing

Mọi đường dẫn trang và quyền vào khu nội bộ nằm ở `src/config/routes.ts`.

## Đặt tên
1. URL tiếng Anh, chữ thường, kebab-case.
2. Danh sách dùng số nhiều (`orders`, `commissions`, `messages`, `subscriptions`). Số ít chỉ cho thứ duy nhất hoặc
   danh từ không đếm được (`cart`, `checkout`, `profile`, `gallery`, `inventory`, `warranty`, `firmware`,
   `monitoring`, `store`).
3. Cấu trúc `/{khu vực}/{tài nguyên}/{id}/{hành động}`. Trang tạo mới là `/new`.
4. Tiền tố nội bộ là vai trò sở hữu trang: `/staff`, `/manager`, `/designer`, `/admin`. Trang chủ vai trò là
   `/{vai trò}`.
5. Tham số: chọn một bản ghi dùng `<tài nguyên>Id` (`commissionId`, `orderId`, `ticketId`). Quay lại sau đăng nhập
   dùng `returnUrl`.

## Quyền
- Admin vào được mọi trang nội bộ.
- Ngoại lệ có chủ đích: Manager vào được `/staff/commissions` và `/staff/messages`.
- `/manager/character-orders` chỉ dành cho Admin; Manager không vào được và không có trong menu.
- Quyền nội bộ khai báo trong `ROLE_SECTIONS`, kiểm tra bằng `canAccess`. `ManagerRouteGuard` (layout của
  `app/(internal)`) và trang đăng nhập dùng chung hàm này, nên trang nội bộ mới phải đặt trong `app/(internal)`.
- Trang khách cần đăng nhập khai báo trong `CustomerRouteGuard`. Trang con cho khách vãng lai xem (vd. `/commissions/new`, chỉ cần đăng
  nhập khi gửi) khai báo trong `guestRoutes` ở cùng file.
- Guard phía FE chỉ để điều hướng; quyền dữ liệu do backend kiểm tra.

## Khi thêm hoặc đổi trang
- Thêm hằng số hoặc hàm dựng đường dẫn vào `routes.ts`; không viết chuỗi đường dẫn trong component.
- Trang nội bộ có mục menu thì thêm vào `src/components/layout/internal-nav.ts`.
- Đổi hoặc gộp URL đã phát hành thì thêm vào `MOVED_ROUTES` trong `next.config.ts`.

## Trang còn lại ngoài menu
`/designer/my-characters` là giao diện cũ, không có link dẫn vào. Trang được giữ vì là nơi duy nhất còn chức năng
xóa nhân vật; xóa trang sau khi chức năng này có ở trang mới.
