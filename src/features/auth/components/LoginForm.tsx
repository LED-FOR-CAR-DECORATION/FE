"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import { ROUTES } from "@/config/routes";
import { useAuthRedirect } from "../hooks/useAuthRedirect";
import { isPasswordField, ledMessage } from "../ledMessage";
import { EMAIL_PATTERN } from "../passwordRules";
import { withReturnUrl } from "../redirect";
import { AuthError, authService } from "../services/auth.service";
import type { AuthUser } from "../types";
import AuthField from "./AuthField";
import AuthMessage, { type Message } from "./AuthMessage";
import AuthShell from "./AuthShell";
import ForgotPasswordModal from "./ForgotPasswordModal";
import GoogleSignInButton from "./GoogleSignInButton";
import OtpStep from "./OtpStep";
import PasswordToggle from "./PasswordToggle";

export default function LoginForm() {
  const { redirectTo, completeSignIn } = useAuthRedirect();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [typingSecret, setTypingSecret] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [message, setMessage] = useState<Message>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  /** Có giá trị khi tài khoản chưa xác thực email: chuyển sang bước nhập OTP. */
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("passwordChanged") === "1") {
      setMessage({ text: "Đổi mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.", error: false });
    }
    // Next giữ trang cũ khi chuyển trang; xoá mật khẩu và trạng thái để quay lại thấy form sạch.
    return () => {
      setPassword("");
      setShowPassword(false);
      setTypingSecret(false);
      setErrors({});
      setMessage(null);
      setIsSubmitting(false);
      setIsDone(false);
      setPendingEmail(null);
    };
  }, []);

  const finish = (user: AuthUser) => {
    setIsDone(true);
    setMessage({ text: "Đăng nhập thành công! Đang chuyển hướng...", error: false });
    completeSignIn(user);
  };

  const attempt = async (signIn: () => Promise<AuthUser>) => {
    if (isSubmitting || isDone) return;
    setIsSubmitting(true);
    setMessage(null);
    try {
      finish(await signIn());
    } catch (error) {
      if (error instanceof AuthError && error.code === "ACCOUNT_NOT_VERIFIED" && email.trim()) {
        setPendingEmail(email.trim());
      } else {
        setMessage({
          text: error instanceof Error ? error.message : "Đăng nhập không thành công. Vui lòng kiểm tra lại.",
          error: true,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    const nextErrors: typeof errors = {};
    if (!trimmedEmail) nextErrors.email = "Vui lòng nhập địa chỉ email.";
    else if (!EMAIL_PATTERN.test(trimmedEmail)) nextErrors.email = "Email không đúng định dạng.";
    if (!password) nextErrors.password = "Vui lòng nhập mật khẩu.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    void attempt(() => authService.login(trimmedEmail, password, rememberMe));
  };

  const sign = ledMessage({
    mode: "login",
    email,
    typingSecret,
    step: isDone ? "done" : pendingEmail ? "otp" : "form",
  });

  return (
    <AuthShell
      sign={sign}
      title={pendingEmail ? "Xác thực email" : "Đăng nhập"}
      lead={pendingEmail ? "Tài khoản của bạn cần xác thực trước khi vào" : "Chào mừng bạn quay lại Lumintra"}
    >
      {pendingEmail ? (
        <OtpStep
          email={pendingEmail}
          intro="Nhập mã OTP đã gửi tới email của bạn, hoặc bấm gửi lại."
          onVerified={async () => finish(await authService.login(pendingEmail, password, rememberMe))}
          fallback={
            <button type="button" onClick={() => setPendingEmail(null)} className="btn-primary w-full py-2.5 text-sm font-black uppercase">
              Quay lại đăng nhập
            </button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          <GoogleSignInButton onCredential={(idToken) => void attempt(() => authService.loginWithGoogle(idToken, rememberMe))} />
          <form
            onSubmit={submit}
            onFocus={(event) => setTypingSecret(isPasswordField(event.target))}
            onBlur={() => setTypingSecret(false)}
            className="flex flex-col gap-3"
            noValidate
          >
            <AuthMessage message={message} />
            <AuthField
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              label="Email"
              value={email}
              onChange={(value) => {
                setEmail(value);
                setErrors((current) => ({ ...current, email: undefined }));
              }}
              placeholder="tenban@gmail.com"
              error={errors.email}
              icon={<Mail size={15} />}
            />
            <AuthField
              id="login-password"
              name="password"
              autoComplete="current-password"
              label="Mật khẩu"
              value={password}
              onChange={(value) => {
                setPassword(value);
                setErrors((current) => ({ ...current, password: undefined }));
              }}
              type={showPassword ? "text" : "password"}
              placeholder="Nhập mật khẩu"
              error={errors.password}
              icon={<Lock size={15} />}
              action={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((value) => !value)} />}
            />
            <div className="flex items-center justify-between gap-2 text-xs">
              <label className="flex cursor-pointer select-none items-center gap-2 font-medium text-black">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-primary-ink"
                />
                Ghi nhớ đăng nhập
              </label>
              <button type="button" onClick={() => setIsForgotPasswordOpen(true)} className="cursor-pointer font-extrabold text-black underline">
                Quên mật khẩu?
              </button>
            </div>
            <button
              type="submit"
              disabled={isSubmitting || isDone}
              className="btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-sm font-black uppercase tracking-wider shadow-[3px_3px_0_0_#000] disabled:cursor-wait disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Đang xác thực...
                </>
              ) : (
                <>
                  Đăng nhập <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
          <p className="text-center text-xs font-medium text-text-muted">
            Chưa có tài khoản?{" "}
            <Link href={withReturnUrl(ROUTES.register, redirectTo)} className="font-black text-black underline">
              Đăng ký
            </Link>
          </p>
        </div>
      )}

      <ForgotPasswordModal
        isOpen={isForgotPasswordOpen}
        initialEmail={email}
        onClose={() => setIsForgotPasswordOpen(false)}
        onSuccess={(resetEmail) => {
          setEmail(resetEmail);
          setPassword("");
          setMessage({ text: "Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.", error: false });
        }}
      />
    </AuthShell>
  );
}
