# Đăng nhập bằng Google

Trang đăng nhập và đăng ký hiện nút "Tiếp tục với Google" khi build có biến `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
Không có biến thì nút tự ẩn. Client ID là thông tin công khai, **không** cần client secret ở FE.

Giá trị phải **trùng** với `GOOGLE_CLIENT_ID` của backend, nếu khác backend sẽ từ chối token.

## Cấu hình

1. Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID (loại Web) → *Authorized JavaScript origins*:
   - `https://www.lumintra.shop`
   - `https://lumintra.shop`
   - `https://lumintra-frontpage.vercel.app`
   - `https://lively-bay-03f83b400.4.azurestaticapps.net`
   - `http://localhost:3000`
2. GitHub repo FE → Settings → Secrets and variables → Actions → tab **Variables** → `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
3. Vercel → Project → Settings → Environment Variables → cùng tên, rồi deploy lại.
4. Chạy local: thêm dòng `NEXT_PUBLIC_GOOGLE_CLIENT_ID=...` vào `.env.local`.

Biến được gắn vào bundle lúc build, nên đổi giá trị thì phải build lại.
Bản xem trước của pull request có tên miền ngẫu nhiên, không khai trước được, nên không đăng nhập Google ở đó.

## Hành vi

- Email chưa có tài khoản: backend tự tạo tài khoản khách.
- Tài khoản nhân viên không đăng nhập bằng Google.
