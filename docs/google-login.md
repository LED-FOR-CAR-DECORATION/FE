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

Biến được gắn vào bundle lúc build, nên đổi giá trị thì phải build lại.
Bản xem trước của pull request có tên miền ngẫu nhiên, không khai trước được, nên không đăng nhập Google ở đó.

## Hành vi

- Email chưa có tài khoản: backend tự tạo tài khoản khách.
- Tài khoản nhân viên không đăng nhập bằng Google.
