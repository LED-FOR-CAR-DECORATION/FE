"use client";

import React, { useEffect, useState, type FormEvent } from "react";
import { Calendar, Edit2, Lock, Mail, Phone, User } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import ChangePasswordModal from "@/features/auth/components/ChangePasswordModal";
import { getApiErrorMessage } from "@/lib/api/auth";

const inputCls =
  "w-full border-2 border-black bg-[#f7fbf8] px-3 py-1.5 text-xs font-bold text-black outline-none transition-colors focus:bg-white disabled:cursor-not-allowed disabled:opacity-60";

/** Quy tắc số điện thoại của PUT /api/users/me. */
const PHONE_PATTERN = /^\+?[0-9]{8,15}$/;

/**
 * Thẻ thông tin cá nhân và mật khẩu dùng chung cho hồ sơ khách hàng và hồ sơ nội bộ.
 * Cả hai đọc/ghi cùng một nguồn `/api/users/me`.
 */
export default function AccountProfileCards({ showDateOfBirth = false }: { showDateOfBirth?: boolean }) {
  const { user, updateProfile, refreshProfile } = useAuth();
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [form, setForm] = useState({ fullName: "", phoneNumber: "", dateOfBirth: "" });

  // Lấy hồ sơ mới nhất mỗi lần mở trang, vì context chỉ tải lúc đăng nhập hoặc tải lại trang.
  useEffect(() => {
    refreshProfile().catch((error: unknown) => {
      setMessage({ text: getApiErrorMessage(error, "Không tải được hồ sơ mới nhất."), error: true });
    });
  }, [refreshProfile]);

  const savedName = user?.fullName ?? "";
  const savedPhone = user?.phoneNumber ?? "";
  const savedBirthday = user?.dateOfBirth ?? "";

  // Khi không sửa, ô nhập luôn theo dữ liệu hồ sơ hiện tại.
  useEffect(() => {
    if (!editMode) setForm({ fullName: savedName, phoneNumber: savedPhone, dateOfBirth: savedBirthday });
  }, [editMode, savedName, savedPhone, savedBirthday]);

  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    if (!editMode || saving) return;
    const fullName = form.fullName.trim();
    const phoneNumber = form.phoneNumber.replace(/[\s.()-]/g, "");
    if (!fullName) {
      setMessage({ text: "Họ tên hiển thị không được để trống.", error: true });
      return;
    }
    if (phoneNumber && !PHONE_PATTERN.test(phoneNumber)) {
      setMessage({ text: "Số điện thoại gồm 8–15 chữ số, có thể bắt đầu bằng dấu +.", error: true });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await updateProfile({ fullName, phoneNumber, dateOfBirth: form.dateOfBirth });
      setEditMode(false);
      setMessage({ text: "Đã cập nhật thông tin cá nhân.", error: false });
    } catch (error) {
      setMessage({ text: getApiErrorMessage(error, "Không cập nhật được hồ sơ."), error: true });
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { key: "fullName" as const, id: "profile-full-name", label: "Họ tên hiển thị", icon: User, type: "text", placeholder: undefined },
    { key: "phoneNumber" as const, id: "profile-phone", label: "Số điện thoại", icon: Phone, type: "tel", placeholder: "Nhập số điện thoại" },
    ...(showDateOfBirth
      ? [{ key: "dateOfBirth" as const, id: "profile-date-of-birth", label: "Ngày sinh", icon: Calendar, type: "date", placeholder: undefined }]
      : []),
  ];

  return (
    <>
      {user && isPasswordModalOpen && (
        <ChangePasswordModal email={user.email} onClose={() => setIsPasswordModalOpen(false)} />
      )}

      <form onSubmit={saveProfile} className="neo-box-no-hover flex flex-1 flex-col justify-between bg-white p-4">
        <div>
          <div className="mb-3 flex items-center justify-between border-b-2 border-black pb-2.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black bg-primary text-black shadow-[2px_2px_0_0_#000]">
                <User size={16} />
              </span>
              <div>
                <h2 className="pt-0.5 text-sm font-black uppercase leading-normal text-black">Thông tin cá nhân</h2>
                <p className="text-xs font-medium text-text-muted">
                  {showDateOfBirth ? "Cập nhật họ tên, số điện thoại và ngày sinh." : "Cập nhật họ tên và số điện thoại."}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setMessage(null);
                setEditMode((value) => !value);
              }}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase"
            >
              <Edit2 size={12} /> {editMode ? "Hủy" : "Chỉnh sửa"}
            </button>
          </div>

          {message && (
            <p
              role={message.error ? "alert" : "status"}
              className={`mb-3 border-2 border-black px-3 py-2 text-xs font-black ${message.error ? "bg-[#fecaca] text-black" : "bg-primary text-black"}`}
            >
              {message.text}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {fields.map(({ key, id, label, icon: Icon, type, placeholder }) => (
              <div key={key}>
                <label htmlFor={id} className="mb-1 flex items-center gap-1.5 text-xs font-black uppercase text-black">
                  <Icon size={13} /> {label}
                </label>
                <input
                  id={id}
                  type={type}
                  value={form[key]}
                  onChange={update(key)}
                  disabled={!editMode || saving}
                  placeholder={placeholder}
                  className={inputCls}
                />
              </div>
            ))}
            <div>
              <label htmlFor="profile-email" className="mb-1 flex items-center gap-1.5 text-xs font-black uppercase text-black">
                <Mail size={13} /> Email
              </label>
              <input id="profile-email" type="email" value={user?.email ?? ""} disabled className={inputCls} />
              <p className="mt-1 text-[11px] font-medium text-text-muted">Email định danh không thể thay đổi.</p>
            </div>
          </div>
        </div>

        {editMode && (
          <div className="mt-4 flex justify-end gap-2 border-t-2 border-black/15 pt-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setMessage(null);
                setEditMode(false);
              }}
              className="btn-secondary px-4 py-1.5 text-xs font-black uppercase"
            >
              Hủy
            </button>
            <button type="submit" disabled={saving} className="btn-primary px-4 py-1.5 text-xs font-black uppercase">
              {saving ? "Đang lưu…" : "Lưu thay đổi"}
            </button>
          </div>
        )}
      </form>

      <section className="neo-box-no-hover flex shrink-0 items-center justify-between gap-4 bg-white p-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black bg-[#fef08a] text-black shadow-[2px_2px_0_0_#000]">
            <Lock size={16} />
          </span>
          <div>
            <h2 className="pt-0.5 text-sm font-black uppercase leading-normal text-black">Bảo mật mật khẩu</h2>
            <p className="text-xs font-medium text-text-muted">Đổi mật khẩu định kỳ để bảo vệ tài khoản của bạn.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsPasswordModalOpen(true)}
          className="btn-secondary shrink-0 px-3.5 py-2 text-xs font-black uppercase"
        >
          Đổi mật khẩu
        </button>
      </section>
    </>
  );
}
