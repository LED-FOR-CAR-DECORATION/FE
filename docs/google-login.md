# Đăng nhập bằng Google

Trang đăng nhập và đăng ký luôn hiện nút "Tiếp tục với Google". Client ID mặc định nằm ở
`src/features/auth/googleClient.ts`; đặt biến `NEXT_PUBLIC_GOOGLE_CLIENT_ID` lúc build để dùng ID khác.
Client ID là thông tin công khai, **không** cần client secret ở FE.

Client mặc định là "Lumintra Web" trong project Google Cloud "My First Project". Backend phải chấp nhận ID này
(`google.client.web-id` / `GOOGLE_WEB_CLIENT_ID`), nếu không sẽ từ chối token. App Android dùng client khác
(`GOOGLE_CLIENT_ID` của backend).

## Cấu hình

1. Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID (loại Web) → *Authorized JavaScript origins*:
   - `https://www.lumintra.shop`
   - `https://lumintra.shop`
   - `https://lumintra-frontpage.vercel.app`
   - `https://lively-bay-03f83b400.4.azurestaticapps.net`
   - `http://localhost:3000`
2. Chỉ khi cần ID khác: GitHub repo FE → Settings → Secrets and variables → Actions → tab **Variables**, Vercel →
   Environment Variables, hoặc `.env.local` khi chạy local, cùng tên `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.

Biến được gắn vào Bundle lúc build, nên đổi giá trị thì phải build lại.
Bản xem trước của pull request có tên miền ngẫu nhiên, không khai trước được, nên không đăng nhập Google ở đó.

## Hành vi

| Tình huống | Kết quả |
|---|---|
| Email chưa có tài khoản | Tự tạo tài khoản khách và liên kết Google |
| Đã có tài khoản mật khẩu, cùng email | Tự liên kết rồi cho vào; mật khẩu giữ nguyên |
| Đã đăng ký nhưng chưa nhập OTP | Kích hoạt, **xoá mật khẩu chưa xác thực**, liên kết |
| Đã huỷ liên kết trong Hồ sơ | Từ chối tới khi liên kết lại |
| Tài khoản tạo bằng Google, chưa có mật khẩu | Đặt mật khẩu trong Hồ sơ (qua OTP email) hoặc "Quên mật khẩu" |
| Tài khoản nhân viên | Không đăng nhập bằng Google |

Liên kết trong Hồ sơ chỉ nhận Gmail trùng email tài khoản; huỷ liên kết cần đã có mật khẩu.
