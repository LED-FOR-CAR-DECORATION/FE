"use client";

import { useRef, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Ban, Lock, LockOpen, Pencil, ShieldCheck } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import StoreModal from "@/features/store-listing/components/StoreModal";
import { deactivateManagedUser, updateManagedUser } from "@/lib/api/users";
import {
  ASSIGNABLE_ROLES,
  DEACTIVATION_REASONS,
  type DeactivationReason,
  type ManagedUserDetail,
  type UpdateManagedUserPayload,
} from "../types";

type Action = "info" | "role" | "lock" | "deactivate";

const inputCls =
  "mt-1.5 w-full border-2 border-black bg-white px-3 py-2 text-sm font-normal text-black focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60";
const buttonCls = "inline-flex items-center gap-1.5 px-3 py-2 text-xs font-black";
/** Quy tắc số điện thoại của UpdateManagedUserRequest ở backend. */
const PHONE_PATTERN = /^\+?[0-9]{8,15}$/;
const SESSION_WARNING = "Người dùng này sẽ bị đăng xuất khỏi mọi phiên.";
const COMMISSION_WARNING = "Đơn commission đang gán cho họ không tự chuyển sang người khác.";

function actionErrorMessage(error: unknown) {
  if (!isAxiosError(error)) return "Thao tác không thành công. Vui lòng thử lại.";
  const status = error.response?.status;
  const message = (error.response?.data as { message?: string } | undefined)?.message;
  if (status === 401) return "Phiên đã hết hạn. Vui lòng đăng nhập lại.";
  if (status === 403) return `Máy chủ từ chối thao tác này${message ? `: ${message}` : "."}`;
  return message || "Thao tác không thành công. Vui lòng thử lại.";
}

export default function UserAccountActions({ user, onChanged }: { user: ManagedUserDetail; onChanged: () => void }) {
  const { user: viewer } = useAuth();
  const [action, setAction] = useState<Action | null>(null);
  const [notice, setNotice] = useState("");

  const blockedReason =
    viewer?.role !== "ADMIN"
      ? "Chỉ Admin được chỉnh sửa tài khoản."
      : viewer.userId === String(user.accountId)
        ? "Bạn không thể tự chỉnh sửa hay vô hiệu hóa tài khoản của chính mình."
        : user.status === "DELETED"
          ? "Tài khoản đã bị vô hiệu hóa nên không chỉnh sửa được nữa."
          : undefined;
  const suspended = user.status === "SUSPENDED";
  const lockableStatus = suspended || user.status === "ACTIVE";
  const lockReason =
    blockedReason ?? (lockableStatus ? undefined : `Không khóa hoặc mở khóa được tài khoản ở trạng thái ${user.status}.`);

  function open(next: Action) {
    setNotice("");
    setAction(next);
  }

  function done(message: string) {
    setAction(null);
    setNotice(message);
    onChanged();
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Thao tác tài khoản">
        <button type="button" disabled={Boolean(blockedReason)} onClick={() => open("info")} className={`btn-secondary ${buttonCls}`}>
          <Pencil size={14} aria-hidden="true" /> Sửa thông tin
        </button>
        <button type="button" disabled={Boolean(blockedReason)} onClick={() => open("role")} className={`btn-secondary ${buttonCls}`}>
          <ShieldCheck size={14} aria-hidden="true" /> Đổi vai trò
        </button>
        <button type="button" disabled={Boolean(lockReason)} onClick={() => open("lock")} className={`btn-secondary ${buttonCls}`}>
          {suspended ? <LockOpen size={14} aria-hidden="true" /> : <Lock size={14} aria-hidden="true" />}
          {suspended ? "Mở khóa tài khoản" : "Khóa tài khoản"}
        </button>
        <button type="button" disabled={Boolean(blockedReason)} onClick={() => open("deactivate")} className={`btn-danger ml-auto ${buttonCls}`}>
          <Ban size={14} aria-hidden="true" /> Vô hiệu hóa
        </button>
      </div>

      {lockReason && (
        <p role="note" className="text-xs font-semibold text-gray-600">{lockReason}</p>
      )}
      {notice && (
        <p role="status" className="rounded border border-green-200 bg-green-50 px-3 py-2 text-sm font-semibold text-green-700">{notice}</p>
      )}

      {action === "info" && <InfoDialog user={user} onClose={() => setAction(null)} onDone={done} />}
      {action === "role" && <RoleDialog user={user} onClose={() => setAction(null)} onDone={done} />}
      {action === "lock" && <LockDialog user={user} onClose={() => setAction(null)} onDone={done} />}
      {action === "deactivate" && <DeactivateDialog user={user} onClose={() => setAction(null)} onDone={done} />}
    </div>
  );
}

type DialogProps = { user: ManagedUserDetail; onClose: () => void; onDone: (message: string) => void };

/** Khung chung: gửi một lần, hiện lỗi trong hộp thoại, không cho đóng khi đang gửi. */
function ActionDialog({ title, user, onClose, onSubmit, submitLabel, danger = false, disabled = false, children }: {
  title: string;
  user: ManagedUserDetail;
  onClose: () => void;
  /** Trả về chuỗi để báo lỗi nhập liệu, không gửi gì. */
  onSubmit: () => string | Promise<void>;
  submitLabel: string;
  danger?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const formId = `user-action-${user.accountId}`;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending.current || disabled) return;
    setError("");
    const result = onSubmit();
    if (typeof result === "string") {
      setError(result);
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      await result;
    } catch (failure) {
      setError(actionErrorMessage(failure));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <StoreModal
      title={title}
      description={`${user.name ?? "—"} · ${user.email}`}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" disabled={busy} onClick={onClose} className="btn-secondary px-4 py-2 text-xs font-bold">Hủy</button>
          <button type="submit" form={formId} disabled={busy || disabled} className={`${danger ? "btn-danger" : "btn-primary"} px-4 py-2 text-xs font-black`}>
            {busy ? "Đang xử lý…" : submitLabel}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="space-y-3 text-sm">
        <fieldset disabled={busy} className="space-y-3">{children}</fieldset>
        {error && (
          <p role="alert" className="border-2 border-red-600 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{error}</p>
        )}
      </form>
    </StoreModal>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return <p className="border-2 border-black bg-amber-100 px-3 py-2 text-xs font-bold text-black">{children}</p>;
}

function InfoDialog({ user, onClose, onDone }: DialogProps) {
  const [name, setName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const nextName = name.trim();
  const nextPhone = phone.replace(/[\s.()-]/g, "");
  const nameChanged = nextName !== (user.name ?? "");
  const phoneChanged = nextPhone !== (user.phone ?? "");

  return (
    <ActionDialog
      title="Sửa thông tin"
      user={user}
      onClose={onClose}
      submitLabel="Lưu thay đổi"
      disabled={!nameChanged && !phoneChanged}
      onSubmit={() => {
        if (!nextName || nextName.length > 255) return "Họ tên phải có từ 1 đến 255 ký tự.";
        // API coi trường không gửi là giữ nguyên và không nhận chuỗi rỗng, nên không xóa được số.
        if (phoneChanged && !nextPhone) return "Hệ thống chưa hỗ trợ xóa số điện thoại. Hãy nhập số mới hoặc giữ số cũ.";
        if (phoneChanged && !PHONE_PATTERN.test(nextPhone)) return "Số điện thoại gồm 8–15 chữ số, có thể bắt đầu bằng dấu +.";
        const payload: UpdateManagedUserPayload = {
          ...(nameChanged && { name: nextName }),
          ...(phoneChanged && { phone: nextPhone }),
        };
        return updateManagedUser(user.accountId, payload).then(() => onDone("Đã cập nhật thông tin."));
      }}
    >
      <label className="block text-xs font-black uppercase">
        Họ và tên
        <input value={name} maxLength={255} onChange={(event) => setName(event.target.value)} className={inputCls} />
      </label>
      <label className="block text-xs font-black uppercase">
        Số điện thoại
        <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className={inputCls} />
      </label>
      <Warning>{SESSION_WARNING}</Warning>
    </ActionDialog>
  );
}

function RoleDialog({ user, onClose, onDone }: DialogProps) {
  const [role, setRole] = useState(user.role);
  const [adminConfirmed, setAdminConfirmed] = useState(false);
  const changed = role !== user.role;
  const promotingToAdmin = changed && role === "ADMIN";

  return (
    <ActionDialog
      title="Đổi vai trò"
      user={user}
      onClose={onClose}
      submitLabel="Đổi vai trò"
      disabled={!changed || (promotingToAdmin && !adminConfirmed)}
      onSubmit={() => updateManagedUser(user.accountId, { role }).then(() => onDone(`Đã đổi vai trò thành ${role}.`))}
    >
      <label className="block text-xs font-black uppercase">
        Vai trò mới
        <select
          value={role}
          onChange={(event) => {
            setRole(event.target.value);
            setAdminConfirmed(false);
          }}
          className={inputCls}
        >
          {ASSIGNABLE_ROLES.map((item) => (
            <option key={item} value={item}>{item}{item === user.role ? " (hiện tại)" : ""}</option>
          ))}
        </select>
      </label>
      {promotingToAdmin && (
        <label className="flex items-start gap-2 border-2 border-red-600 bg-red-50 p-3 text-xs font-bold text-red-700">
          <input type="checkbox" checked={adminConfirmed} onChange={(event) => setAdminConfirmed(event.target.checked)} className="mt-0.5" />
          Tôi hiểu ADMIN là quyền cao nhất: người này có thể sửa và vô hiệu hóa tài khoản khác.
        </label>
      )}
      <Warning>
        {SESSION_WARNING}
        {user.role === "STAFF" && ` ${COMMISSION_WARNING}`}
      </Warning>
    </ActionDialog>
  );
}

function LockDialog({ user, onClose, onDone }: DialogProps) {
  const locked = user.status !== "SUSPENDED";
  return (
    <ActionDialog
      title={locked ? "Khóa tài khoản" : "Mở khóa tài khoản"}
      user={user}
      onClose={onClose}
      submitLabel={locked ? "Xác nhận khóa" : "Xác nhận mở khóa"}
      danger={locked}
      onSubmit={() =>
        updateManagedUser(user.accountId, { locked }).then(() => onDone(locked ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản."))
      }
    >
      <p>{locked ? "Tài khoản bị tạm đình chỉ cho đến khi được mở khóa." : "Tài khoản được hoạt động trở lại."}</p>
      <p className="text-xs text-gray-600">Thao tác này không gỡ khóa do nhập sai mật khẩu.</p>
      <Warning>
        {SESSION_WARNING}
        {locked && user.role === "STAFF" && ` ${COMMISSION_WARNING}`}
      </Warning>
    </ActionDialog>
  );
}

function DeactivateDialog({ user, onClose, onDone }: DialogProps) {
  const [reason, setReason] = useState<DeactivationReason | "">("");
  const [confirmed, setConfirmed] = useState(false);

  return (
    <ActionDialog
      title="Vô hiệu hóa tài khoản"
      user={user}
      onClose={onClose}
      submitLabel="Vô hiệu hóa"
      danger
      disabled={!reason || !confirmed}
      onSubmit={() => {
        if (!reason) return "Chọn lý do vô hiệu hóa.";
        return deactivateManagedUser(user.accountId, reason).then(() => onDone("Đã vô hiệu hóa tài khoản."));
      }}
    >
      <label className="block text-xs font-black uppercase">
        Lý do
        <select value={reason} onChange={(event) => setReason(event.target.value as DeactivationReason | "")} className={inputCls}>
          <option value="">Chọn lý do…</option>
          {DEACTIVATION_REASONS.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
      </label>
      <Warning>
        Trang quản trị không có chức năng khôi phục tài khoản. {SESSION_WARNING}
        {user.role === "STAFF" && ` ${COMMISSION_WARNING}`}
      </Warning>
      <label className="flex items-start gap-2 text-xs font-bold">
        <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5" />
        Tôi muốn vô hiệu hóa tài khoản {user.email}.
      </label>
    </ActionDialog>
  );
}
