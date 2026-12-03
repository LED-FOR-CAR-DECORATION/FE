"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Circle, Loader2, Lock, Mail } from "lucide-react";
import { ROUTES } from "@/config/routes";
import { useAuthRedirect } from "../hooks/useAuthRedirect";
import { isPasswordField, ledMessage } from "../ledMessage";
import { EMAIL_PATTERN, PASSWORD_RULES, isStrongPassword } from "../passwordRules";
import { withReturnUrl } from "../redirect";
import { authService } from "../services/auth.service";
import type { AuthUser } from "../types";
import AuthField from "./AuthField";
import AuthMessage, { type Message } from "./AuthMessage";
import AuthShell from "./AuthShell";
import GoogleSignInButton from "./GoogleSignInButton";
import OtpStep from "./OtpStep";
import PasswordToggle from "./PasswordToggle";

const initialForm = { email: "", password: "", confirmPassword: "" };

export default function RegisterForm() {
  const { redirectTo, completeSignIn } = useAuthRedirect();
  const [form, setForm] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [typingSecret, setTypingSecret] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  /** Có giá trị khi đã tạo tài khoản và đang chờ OTP. Mật khẩu còn giữ trong `form` để tự đăng nhập. */
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  // Next giữ trang cũ khi chuyển trang; xoá sạch để lần sau không thấy lại trạng thái của phiên trước.
  useEffect(
    () => () => {
      setForm(initialForm);
      setShowPassword(false);
      setTypingSecret(false);
      setSubmitted(false);
      setMessage(null);
      setIsSubmitting(false);
      setIsDone(false);
      setPendingEmail(null);
    },
    [],
  );

  const update = (key: keyof typeof initialForm) => (value: string) => setForm((current) => ({ ...current, [key]: value }));

  const email = form.email.trim();
  const mismatch = form.confirmPassword !== "" && form.confirmPassword !== form.password;
  const errors = {
    email: submitted && !EMAIL_PATTERN.test(email) ? "Vui lòng nhập đúng định dạng email." : undefined,
    password: submitted && !isStrongPassword(form.password) ? "Mật khẩu chưa đạt đủ các điều kiện bên dưới." : undefined,
    confirmPassword: mismatch || (submitted && !form.confirmPassword) ? "Hai mật khẩu chưa trùng khớp." : undefined,
  };

  const finish = (user: AuthUser) => {
    setIsDone(true);
    setMessage({ text: "Đăng nhập thành công! Đang chuyển hướng...", error: false });
    completeSignIn(user);
  };

  const run = async (action: () => Promise<void>) => {
    if (isSubmitting || isDone) return;
    setIsSubmitting(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Không thể hoàn tất đăng ký.", error: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!EMAIL_PATTERN.test(email) || !isStrongPassword(form.password) || form.password !== form.confirmPassword) return;
    void run(async () => {
      await authService.register({ ...form, fullName: "", email });
      setPendingEmail(email);
    });
  };

  const sign = ledMessage({
    mode: "register",
    email,
    typingSecret,
    step: isDone ? "done" : pendingEmail ? "otp" : "form",
  });

  return (
    <AuthShell
      sign={sign}
      title={pendingEmail ? "Xác thực email" : "Tạo tài khoản"}
      lead={pendingEmail ? "Còn một bước nữa là xong" : "Sở hữu bảng LED và nhân vật của riêng bạn"}
    >
      {pendingEmail ? (
        <div className="flex flex-col gap-3">
          {isDone && <AuthMessage message={message} />}
          <OtpStep
            email={pendingEmail}
            intro={`Đăng ký thành công! Mã OTP 6 số đã được gửi tới ${pendingEmail}.`}
            onVerified={async () => finish(await authService.login(pendingEmail, form.password))}
            fallback={
              <Link href={withReturnUrl(ROUTES.login, redirectTo)} className="btn-primary w-full py-2.5 text-center text-sm font-black uppercase">
                Đến trang đăng nhập
              </Link>
            }
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <GoogleSignInButton onCredential={(idToken) => void run(async () => finish(await authService.loginWithGoogle(idToken)))} />
          <form
            onSubmit={submit}
            onFocus={(event) => setTypingSecret(isPasswordField(event.target))}
            onBlur={() => setTypingSecret(false)}
            className="flex flex-col gap-3"
            noValidate
          >
            <AuthMessage message={message} />
            <AuthField
              id="reg-email"
              name="email"
              type="email"
              autoComplete="username"
              label="Email"
              value={form.email}
              onChange={update("email")}
              placeholder="tenban@gmail.com"
              error={errors.email}
              icon={<Mail size={15} />}
            />
            <AuthField
              id="reg-password"
              name="password"
              autoComplete="new-password"
              label="Mật khẩu"
              value={form.password}
              onChange={update("password")}
              type={showPassword ? "text" : "password"}
              placeholder="Tạo mật khẩu"
              error={errors.password}
              icon={<Lock size={15} />}
              action={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((value) => !value)} />}
            />
            <ul aria-label="Điều kiện mật khẩu" className="-mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] sm:grid-cols-3">
              {PASSWORD_RULES.map((rule) => {
                const passed = rule.test(form.password);
                return (
                  <li key={rule.id} className={`flex items-center gap-1.5 ${passed ? "font-bold text-green-700" : "text-text-muted"}`}>
                    {passed ? <Check size={11} /> : <Circle size={9} />}
                    {rule.label}
                    <span className="sr-only">{passed ? "(đạt)" : "(chưa đạt)"}</span>
                  </li>
                );
              })}
            </ul>
            <AuthField
              id="reg-confirm"
              name="confirmPassword"
              autoComplete="new-password"
              label="Xác nhận mật khẩu"
              value={form.confirmPassword}
              onChange={update("confirmPassword")}
              type={showPassword ? "text" : "password"}
              placeholder="Nhập lại mật khẩu"
              error={errors.confirmPassword}
              icon={<Lock size={15} />}
            />
            <button
              type="submit"
              disabled={isSubmitting || isDone}
              className="btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-sm font-black uppercase tracking-wider shadow-[3px_3px_0_0_#000] disabled:cursor-wait disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Đang xử lý...
                </>
              ) : (
                "Đăng ký"
              )}
            </button>
          </form>
          <p className="text-center text-xs font-medium text-text-muted">
            Đã có tài khoản?{" "}
            <Link href={withReturnUrl(ROUTES.login, redirectTo)} className="font-black text-black underline">
              Đăng nhập
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  );
}
