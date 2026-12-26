"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { authService } from "../services/auth.service";
import AuthField from "./AuthField";
import AuthMessage, { type Message } from "./AuthMessage";

interface OtpStepProps {
  email: string;
  intro: string;
  /** Chạy sau khi OTP đúng, thường là tự đăng nhập. Ném lỗi thì hiện `fallback`. */
  onVerified: () => Promise<void>;
  /** Lối đi khi đã xác thực mà không tự đăng nhập được. */
  fallback: React.ReactNode;
}

const buttonClass = "btn-primary w-full py-2.5 text-sm font-black uppercase tracking-wider disabled:cursor-wait disabled:opacity-60";

export default function OtpStep({ email, intro, onVerified, fallback }: OtpStepProps) {
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const [signInFailed, setSignInFailed] = useState(false);
  const [message, setMessage] = useState<Message>({ text: intro, error: false });

  const run = async (action: () => Promise<void>, failure: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : failure, error: true });
    } finally {
      setBusy(false);
    }
  };

  const verify = (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || verified) return;
    if (!/^\d{6}$/.test(otp.trim())) {
      setMessage({ text: "Mã OTP gồm 6 chữ số.", error: true });
      return;
    }
    void run(async () => {
      await authService.verifyEmail(email, otp);
      setVerified(true);
      setMessage({ text: "Xác thực email thành công! Đang đăng nhập...", error: false });
      try {
        await onVerified();
      } catch {
        setSignInFailed(true);
        setMessage({ text: "Xác thực email thành công! Bạn có thể đăng nhập ngay.", error: false });
      }
    }, "Xác thực không thành công.");
  };

  const resend = () => {
    if (busy) return;
    void run(async () => {
      await authService.resendVerification(email);
      setMessage({ text: `Đã gửi lại mã OTP tới ${email}.`, error: false });
    }, "Không gửi lại được mã OTP.");
  };

  return (
    <form onSubmit={verify} className="flex flex-col gap-3.5" noValidate>
      <AuthMessage message={message} />
      {signInFailed ? (
        fallback
      ) : (
        <>
          <AuthField
            id="auth-otp"
            name="otp"
            label={`Mã OTP gửi tới ${email}`}
            value={otp}
            onChange={setOtp}
            placeholder="Nhập 6 chữ số"
            inputMode="numeric"
            autoComplete="one-time-code"
            icon={<KeyRound size={15} />}
          />
          <button type="submit" disabled={busy || verified} className={buttonClass}>
            {busy || verified ? "Đang xử lý..." : "Xác thực email"}
          </button>
          {!verified && (
            <button type="button" onClick={resend} disabled={busy} className="cursor-pointer text-center text-xs font-bold text-text-muted hover:underline disabled:opacity-60">
              Không nhận được mã? Gửi lại
            </button>
          )}
        </>
      )}
    </form>
  );
}
