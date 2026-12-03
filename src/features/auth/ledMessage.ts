/** Ô đang được gõ có phải ô mật khẩu (kể cả khi đang bấm hiện chữ) không. */
export const isPasswordField = (target: EventTarget) => target instanceof HTMLInputElement && /password/i.test(target.name);

/** Chữ chạy trên bảng LED của trang đăng nhập / đăng ký, theo việc khách đang làm. */
export function ledMessage({
  mode,
  email,
  typingSecret,
  step,
}: {
  mode: "login" | "register";
  email: string;
  typingSecret: boolean;
  step: "form" | "otp" | "done";
}): string {
  if (step === "done") return "VÀO THÔI!";
  if (step === "otp") return "KIỂM TRA EMAIL";
  if (typingSecret) return "● BẢO MẬT ●";
  const name = email.split("@")[0].trim().slice(0, 12);
  if (name) return `CHÀO ${name.toLocaleUpperCase("vi")}`;
  return mode === "register" ? "THÀNH VIÊN MỚI" : "XIN CHÀO";
}
