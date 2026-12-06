# Kiểm thử

Dự án có bốn loại test. Chúng **không thay thế nhau**: Unit nhanh và nhiều, Integration vừa, E2E chậm và ít nhưng bắt được lỗi ráp nối mà hai loại trên không thấy.

| Loại | Kiểm tra gì | Thứ được thay bằng đồ giả | Ví dụ trong dự án |
|---|---|---|---|
| **Unit Test** | Một hàm, một lớp hoặc một use case riêng lẻ | Mọi thứ nó gọi tới | `tests/auth/auth-rules.test.mjs` (luật mật khẩu, `returnUrl`); `GoogleLoginUseCaseTest` (backend, Mockito) |
| **Integration Test** | Nhiều phần **thật** chạy cùng nhau qua một ranh giới (HTTP, DB, lưu trữ) | Chỉ dịch vụ bên ngoài (Google, Redis, email) | `tests/auth/auth-service.test.mjs` (service + client API + lưu phiên); `GoogleAccountLinkingIntegrationTest` (cả backend trên H2 qua HTTP) |
| **Widget Test** | Một **màn hình hoặc thành phần UI** dựng riêng với dữ liệu giả, kiểm tra thứ người dùng thấy và bấm được | API, router, các thành phần khác | Tên gọi của Flutter (bên mobile). Bên web gọi là *component test*. **Web chưa có** (thiếu jsdom và Testing Library) |
| **E2E / UI blackbox** | Cả ứng dụng đã build chạy trong trình duyệt thật; test chỉ thấy giao diện như người dùng | Chỉ ranh giới mạng (API giả lập ở các luồng đăng nhập) | `e2e/specs/*` |

## E2E bằng Playwright

### Chạy

```bash
npm run e2e:install   # tải Chromium của Playwright (một lần, khoảng 150 MB)
npm run e2e           # build ứng dụng rồi chạy tất cả luồng, desktop và mobile
npm run e2e:run       # chạy lại không build (khi mã không đổi)
npm run e2e:report    # mở báo cáo nghiệm thu
npm run e2e:typecheck # kiểm tra kiểu cho thư mục e2e
```

Chạy một luồng: `npx playwright test 02-dang --project=desktop`.

Biến môi trường:

| Biến | Tác dụng |
|---|---|
| `E2E_API` | Địa chỉ API dùng khi build và khi giả lập (mặc định `https://dev-api.lumintra.shop`) |
| `E2E_PORT` / `E2E_BASE_URL` | Cổng hoặc địa chỉ ứng dụng (mặc định `http://localhost:3100`) |
| `E2E_SKIP_BUILD=1` | Bỏ qua `next build` |
| `E2E_EMAIL`, `E2E_PASSWORD` | Bật luồng E (đăng nhập thật). Chỉ đọc từ môi trường, không ghi vào file, log hay báo cáo |

### Các nhóm luồng

| File | Nhóm | Dữ liệu |
|---|---|---|
| `01-khach-vang-lai.spec.ts` | A. Khách vãng lai: trang chủ, trang thông tin, cửa hàng, gói hội viên, trang bị chặn, 404 | API dev thật, chỉ đọc cửa hàng; bỏ qua nếu API không với tới |
| `02-dang-nhap-dang-ky.spec.ts` | B. Đăng nhập, đăng ký, OTP, quên mật khẩu, Google (nút giả) | API giả lập |
| `03-khach-da-dang-nhap.spec.ts` | C. Hồ sơ, thẻ bảo mật, gói hội viên, màn ăn mừng, giỏ hàng, phiên hết hạn | Phiên và API giả lập |
| `04-phan-quyen-noi-bo.spec.ts` | D. Phân quyền theo vai trò, menu, đăng xuất | Phiên và API giả lập |
| `05-dang-nhap-that.spec.ts` | E. Đăng nhập thật (tuỳ chọn) | API dev thật |

### Cách viết

- Định vị bằng vai trò và nhãn chữ (`getByRole`, `getByLabel`), không dùng `data-testid`, để đúng tinh thần blackbox.
- Mỗi bước dùng `step("tên bước", async () => ...)`: chạy bước rồi chụp ảnh, ảnh gắn vào báo cáo nghiệm thu.
- API giả lập ở ranh giới mạng (`e2e/support/mockApi.ts`). Request tới API dev chưa khai báo làm test **lỗi** và in ra đường dẫn; khai báo thêm bằng `api.on("GET /api/...", ok(...))`. Hình dạng dữ liệu phải khớp `swagger.json`.
- Phiên giả lập (`e2e/support/session.ts`) dựng cookie và localStorage như sau một lần đăng nhập thật, để các trang sau đăng nhập chạy mà không cần mật khẩu.
- Chạy bản đã build với `reducedMotion: "reduce"` để ảnh ổn định.

### Đọc báo cáo nghiệm thu

Mở `e2e-report/acceptance/index.html`. Báo cáo gom theo luồng, mỗi bước kèm ảnh máy tính (1366×768) và điện thoại (390×844) cạnh nhau, đạt hoặc lỗi, tổng số đạt, ngày chạy, mã commit và ô ký duyệt. Bước lỗi hiện ảnh lúc lỗi và thông báo. Báo cáo HTML mặc định của Playwright (`e2e-report/html`, có trace) là bản phụ để điều tra lỗi.

Thư mục `e2e-report/` và `test-results/` không được commit.
