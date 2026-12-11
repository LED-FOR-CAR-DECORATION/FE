"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link2, Lock } from "lucide-react";
import NeoDialog from "@/components/ui/NeoDialog";
import ChangePasswordModal from "@/features/auth/components/ChangePasswordModal";
import GoogleSignInButton from "@/features/auth/components/GoogleSignInButton";
import type { AuthUser } from "@/features/auth/types";
import { fetchSignInMethods, linkGoogleAccount, unlinkGoogleAccount, type SignInMethods } from "@/lib/api/account";
import { queryKeys } from "@/lib/query/keys";

const iconClass = "flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black text-black shadow-[2px_2px_0_0_#000]";
const buttonClass = "btn-secondary shrink-0 px-3.5 py-2 text-xs font-black uppercase disabled:opacity-50";

/** Mật khẩu và liên kết Google của tài khoản đang đăng nhập. Liên kết Google chỉ dành cho khách. */
export default function SignInMethodsCard({ user }: { user: AuthUser }) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.account.signInMethods(user.userId);
  const isCustomer = user.role === "CUSTOMER";
  const { data: methods, isError } = useQuery({ queryKey, queryFn: fetchSignInMethods });
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isConfirmingUnlink, setIsConfirmingUnlink] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  // Máy chủ chưa trả được trạng thái thì coi như có mật khẩu, để nút đổi mật khẩu vẫn dùng được.
  const hasPassword = methods?.hasPassword ?? true;
  // Phiên đăng nhập bằng Google không được đổi hay đặt mật khẩu; phải đăng nhập bằng email và mật khẩu mới đổi được.
  const isGoogleSession = user.loginMethod === "google";

  const change = async (action: () => Promise<SignInMethods>, done: string) => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      queryClient.setQueryData(queryKey, await action());
      setMessage({ text: done, error: false });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Không thực hiện được.", error: true });
    } finally {
      setBusy(false);
      setIsConfirmingUnlink(false);
    }
  };

  return (
    <section className="neo-box-no-hover flex shrink-0 flex-col gap-3 bg-white p-4">
      {isPasswordModalOpen && !isGoogleSession && (
        <ChangePasswordModal email={user.email} hasPassword={hasPassword} onClose={() => setIsPasswordModalOpen(false)} />
      )}
      {isConfirmingUnlink && (
        <NeoDialog
          title="Huỷ liên kết Google?"
          description="Sau khi huỷ, bạn chỉ đăng nhập được bằng email và mật khẩu. Nút Google chỉ dùng lại được khi bạn liên kết lại tại đây."
          size="sm"
          busy={busy}
          onClose={() => setIsConfirmingUnlink(false)}
          footer={
            <>
              <button type="button" disabled={busy} onClick={() => setIsConfirmingUnlink(false)} className={buttonClass}>
                Giữ liên kết
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void change(unlinkGoogleAccount, "Đã huỷ liên kết Google.")}
                className="btn-danger shrink-0 px-3.5 py-2 text-xs font-black uppercase"
              >
                {busy ? "Đang huỷ…" : "Huỷ liên kết"}
              </button>
            </>
          }
        />
      )}

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className={`${iconClass} bg-[#fef08a]`}>
            <Lock size={16} />
          </span>
          <div>
            <h2 className="pt-0.5 text-sm font-black uppercase leading-normal text-black">Bảo mật mật khẩu</h2>
            <p className="text-xs font-medium text-text-muted">
              {isGoogleSession
                ? "Bạn đang đăng nhập bằng Google nên không đổi được mật khẩu tại đây."
                : hasPassword
                  ? "Đổi mật khẩu định kỳ để bảo vệ tài khoản của bạn."
                  : "Chưa có mật khẩu. Đặt mật khẩu để đăng nhập bằng email."}
            </p>
          </div>
        </div>
        {!isGoogleSession && (
          <button type="button" onClick={() => setIsPasswordModalOpen(true)} className={buttonClass}>
            {hasPassword ? "Đổi mật khẩu" : "Đặt mật khẩu"}
          </button>
        )}
      </div>

      {isCustomer && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-black/15 pt-3">
          <div className="flex items-center gap-2.5">
            <span className={`${iconClass} bg-white`}>
              <Link2 size={16} />
            </span>
            <div>
              <h2 className="pt-0.5 text-sm font-black uppercase leading-normal text-black">Liên kết Google</h2>
              <p className="text-xs font-medium text-text-muted">
                {isError
                  ? "Chưa tải được trạng thái liên kết. Vui lòng thử lại sau."
                  : !methods
                    ? "Đang tải…"
                    : methods.googleLinked
                      ? methods.hasPassword
                        ? "Đã liên kết. Bạn đăng nhập được bằng Google hoặc mật khẩu."
                        : isGoogleSession
                          ? "Đã liên kết. Tài khoản chưa có mật khẩu nên chưa huỷ liên kết được."
                          : "Đã liên kết. Đặt mật khẩu trước nếu muốn huỷ."
                      : `Chọn đúng Gmail ${user.email} để liên kết.`}
              </p>
            </div>
          </div>
          {methods?.googleLinked && (
            <button type="button" disabled={busy || !methods.hasPassword} onClick={() => setIsConfirmingUnlink(true)} className={buttonClass}>
              Huỷ liên kết
            </button>
          )}
          {methods && !methods.googleLinked && (
            <div className="w-full sm:w-72">
              <GoogleSignInButton divider={false} onCredential={(idToken) => void change(() => linkGoogleAccount(idToken), "Đã liên kết Google.")} />
            </div>
          )}
        </div>
      )}

      {message && (
        <p
          role={message.error ? "alert" : "status"}
          className={`border-2 border-black px-3 py-2 text-xs font-black text-black ${message.error ? "bg-[#fecaca]" : "bg-primary"}`}
        >
          {message.text}
        </p>
      )}
    </section>
  );
}
