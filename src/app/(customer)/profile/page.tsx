"use client";

import React, { useState } from "react";
import CustomerSidebar from "@/components/layout/CustomerSidebar";
import Header from "@/components/layout/Header";
import AddAddressModal from "@/components/ui/AddAddressModal";
import UndoToast from "@/components/ui/UndoToast";
import { useUndoableDelete } from "@/lib/hooks/useUndoableDelete";
import { formatVnMobile } from "@/lib/validation/contact";
import { useAddresses } from "@/features/address/context/AddressContext";
import {
  User,
  MapPin,
  Edit2,
  Plus,
  Trash2,
  Phone,
  Mail,
  Calendar,
  Lock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import ChangePasswordModal from "@/features/auth/components/ChangePasswordModal";

const ADDRESS_PAGE_SIZE = 3;

function AccountInfoTab() {
  const [editMode, setEditMode] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const { addresses, isLoading, addAddress, removeAddress, setDefaultAddress } = useAddresses();
  const [addressError, setAddressError] = useState("");
  const [addrPage, setAddrPage] = useState(0);
  const addressUndo = useUndoableDelete({ onCommit: removeAddress });
  const visibleAddresses = addresses.filter((entry) => !addressUndo.isPending(entry.id));
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    fullName: user?.fullName ?? "",
    phoneNumber: user?.phoneNumber ?? "",
    dateOfBirth: user?.dateOfBirth ?? "",
  });

  const inputCls =
    "w-full border-2 border-black bg-[#f7fbf8] px-3 py-1.5 text-xs font-bold text-black outline-none transition-colors focus:bg-white disabled:cursor-not-allowed disabled:opacity-60";

  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  const saveProfile = () => {
    if (!form.fullName.trim()) {
      setProfileMessage({ text: "Họ tên hiển thị không được để trống.", error: true });
      return;
    }
    updateProfile({ ...form, fullName: form.fullName.trim() });
    setEditMode(false);
    setProfileMessage({ text: "Đã cập nhật thông tin cá nhân.", error: false });
  };

  const totalAddrPages = Math.max(1, Math.ceil(visibleAddresses.length / ADDRESS_PAGE_SIZE));
  const safeAddrPage = Math.min(addrPage, totalAddrPages - 1);
  const pagedAddresses = visibleAddresses.slice(
    safeAddrPage * ADDRESS_PAGE_SIZE,
    (safeAddrPage + 1) * ADDRESS_PAGE_SIZE,
  );

  return (
    <>
      <AddAddressModal
        isOpen={isAddressModalOpen}
        onClose={() => setIsAddressModalOpen(false)}
        onSave={addAddress}
      />
      <UndoToast
        message={addressUndo.pending ? `Đã xóa địa chỉ của ${addressUndo.pending.label}` : null}
        onUndo={addressUndo.undo}
      />
      {user && isPasswordModalOpen && (
        <ChangePasswordModal email={user.email} onClose={() => setIsPasswordModalOpen(false)} />
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Left Column: Personal Info + Password */}
        <div className="flex min-h-0 flex-col gap-3 lg:col-span-7">
          <section className="neo-box-no-hover flex flex-1 flex-col justify-between bg-white p-4">
            <div>
              <div className="mb-3 flex items-center justify-between border-b-2 border-black pb-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black bg-primary text-black shadow-[2px_2px_0_0_#000]">
                    <User size={16} />
                  </span>
                  <div>
                    <h2 className="pt-0.5 text-sm font-black uppercase leading-normal text-black">
                      Thông tin cá nhân
                    </h2>
                    <p className="text-xs font-medium text-text-muted">
                      Cập nhật họ tên, số điện thoại và ngày sinh.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditMode((v) => !v)}
                  className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase"
                >
                  <Edit2 size={12} /> {editMode ? "Hủy" : "Chỉnh sửa"}
                </button>
              </div>

              {profileMessage && (
                <p
                  role={profileMessage.error ? "alert" : "status"}
                  className={`mb-3 border-2 border-black px-3 py-2 text-xs font-black ${
                    profileMessage.error ? "bg-[#fecaca] text-black" : "bg-primary text-black"
                  }`}
                >
                  {profileMessage.text}
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-full-name"
                    className="mb-1 flex items-center gap-1.5 text-xs font-black uppercase text-black"
                  >
                    <User size={13} /> Họ tên hiển thị
                  </label>
                  <input
                    id="profile-full-name"
                    type="text"
                    value={form.fullName}
                    onChange={update("fullName")}
                    disabled={!editMode}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label
                    htmlFor="profile-email"
                    className="mb-1 flex items-center gap-1.5 text-xs font-black uppercase text-black"
                  >
                    <Mail size={13} /> Email
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    value={user?.email ?? ""}
                    disabled
                    className={inputCls}
                  />
                  <p className="mt-1 text-[11px] font-medium text-text-muted">
                    Email định danh không thể thay đổi.
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="profile-phone"
                    className="mb-1 flex items-center gap-1.5 text-xs font-black uppercase text-black"
                  >
                    <Phone size={13} /> Số điện thoại
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    value={form.phoneNumber}
                    onChange={update("phoneNumber")}
                    disabled={!editMode}
                    placeholder="Nhập số điện thoại"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label
                    htmlFor="profile-date-of-birth"
                    className="mb-1 flex items-center gap-1.5 text-xs font-black uppercase text-black"
                  >
                    <Calendar size={13} /> Ngày sinh
                  </label>
                  <input
                    id="profile-date-of-birth"
                    type="date"
                    value={form.dateOfBirth}
                    onChange={update("dateOfBirth")}
                    disabled={!editMode}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            {editMode && (
              <div className="mt-4 flex justify-end gap-2 border-t-2 border-black/15 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      fullName: user?.fullName ?? "",
                      phoneNumber: user?.phoneNumber ?? "",
                      dateOfBirth: user?.dateOfBirth ?? "",
                    });
                    setEditMode(false);
                  }}
                  className="btn-secondary px-4 py-1.5 text-xs font-black uppercase"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={saveProfile}
                  className="btn-primary px-4 py-1.5 text-xs font-black uppercase"
                >
                  Lưu thay đổi
                </button>
              </div>
            )}
          </section>

          {/* Security / Password Card */}
          <section className="neo-box-no-hover flex shrink-0 items-center justify-between gap-4 bg-white p-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black bg-[#fef08a] text-black shadow-[2px_2px_0_0_#000]">
                <Lock size={16} />
              </span>
              <div>
                <h2 className="pt-0.5 text-sm font-black uppercase leading-normal text-black">
                  Bảo mật mật khẩu
                </h2>
                <p className="text-xs font-medium text-text-muted">
                  Đổi mật khẩu định kỳ để bảo vệ tài khoản của bạn.
                </p>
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
        </div>

        {/* Right Column: Paged Shipping Addresses */}
        <section className="neo-box-no-hover flex min-h-0 flex-col overflow-hidden bg-white p-4 lg:col-span-5">
          <div className="mb-3 flex shrink-0 items-center justify-between gap-2 border-b-2 border-black pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black bg-[#e0f2fe] text-black shadow-[2px_2px_0_0_#000]">
                <MapPin size={16} />
              </span>
              <div>
                <h2 className="pt-0.5 text-sm font-black uppercase leading-normal text-black">
                  Địa chỉ ({visibleAddresses.length})
                </h2>
                <p className="text-xs font-medium text-text-muted">Sổ địa chỉ nhận hàng</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsAddressModalOpen(true)}
              className="btn-primary inline-flex shrink-0 items-center gap-1 px-3 py-1.5 text-xs font-black uppercase"
            >
              <Plus size={13} /> Thêm
            </button>
          </div>

          {(addressError || addressUndo.error) && (
            <p
              role="alert"
              className="mb-2.5 shrink-0 border-2 border-black bg-[#fecaca] p-2.5 text-xs font-black text-black"
            >
              {addressError || addressUndo.error}
            </p>
          )}

          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto">
            {isLoading ? (
              <p className="py-8 text-center text-xs font-bold text-text-muted">
                Đang tải sổ địa chỉ...
              </p>
            ) : visibleAddresses.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center border-2 border-dashed border-black/25 bg-[#f7fbf8] p-6 text-center">
                <MapPin size={24} className="mb-2 text-black/40" />
                <p className="text-xs font-black uppercase text-black">Chưa có địa chỉ nhận hàng</p>
                <p className="mt-1 text-[11px] font-medium text-text-muted">
                  Thêm địa chỉ để thanh toán đơn hàng LED nhanh hơn.
                </p>
              </div>
            ) : (
              pagedAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`relative border-2 border-black p-3 ${
                    addr.isDefault ? "bg-[#f3faf5] shadow-[2px_2px_0_0_#000]" : "bg-white"
                  }`}
                >
                  {addr.isDefault && (
                    <span className="absolute right-2 top-2 border border-black bg-primary px-1.5 py-0.5 text-[10px] font-black uppercase text-black">
                      Mặc định
                    </span>
                  )}
                  <p className="pr-16 text-xs font-black uppercase text-black">{addr.fullName}</p>
                  <p className="font-mono text-xs font-bold text-text-muted">
                    {formatVnMobile(addr.phoneNumber)}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs font-medium text-black">
                    {addr.fullAddress}
                  </p>
                  <div className="mt-2 flex items-center gap-3 border-t border-black/15 pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAddressError("");
                        addressUndo.schedule(addr.id, addr.fullName);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-black uppercase text-red-700 hover:underline"
                    >
                      <Trash2 size={11} /> Xóa
                    </button>
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => {
                          setAddressError("");
                          setDefaultAddress(addr.id).catch((err: unknown) =>
                            setAddressError(
                              err instanceof Error
                                ? err.message
                                : "Không thể đặt địa chỉ mặc định.",
                            ),
                          );
                        }}
                        className="text-[11px] font-black uppercase text-primary-ink hover:underline"
                      >
                        Đặt mặc định
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-auto flex shrink-0 items-center justify-between border-t-2 border-black pt-2.5 text-xs">
            <span className="font-mono font-bold text-black">
              Trang {safeAddrPage + 1}/{totalAddrPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeAddrPage <= 0}
                onClick={() => setAddrPage((p) => Math.max(0, p - 1))}
                className="btn-secondary inline-flex items-center gap-0.5 px-2.5 py-1 text-[11px] font-black uppercase disabled:opacity-40"
              >
                <ChevronLeft size={12} /> Trước
              </button>
              <button
                type="button"
                disabled={safeAddrPage >= totalAddrPages - 1}
                onClick={() => setAddrPage((p) => Math.min(totalAddrPages - 1, p + 1))}
                className="btn-secondary inline-flex items-center gap-0.5 px-2.5 py-1 text-[11px] font-black uppercase disabled:opacity-40"
              >
                Sau <ChevronRight size={12} />
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const displayName = user?.fullName ?? "Người dùng";

  return (
    <>
      <Header />
      <main className="flex-1 bg-background py-5 text-text-main lg:h-[calc(100dvh-106px)] lg:flex-none lg:overflow-hidden lg:py-3">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 lg:h-full lg:min-h-0 lg:flex-row lg:items-stretch">
          <div className="shrink-0">
            <CustomerSidebar />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3 lg:h-full lg:min-h-0">
            <div className="flex shrink-0 flex-wrap items-end justify-between gap-2 border-b-2 border-black pb-2">
              <div className="min-w-0">
                <h1 className="pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
                  Hồ sơ của tôi — {displayName}
                </h1>
                <p className="text-xs font-medium text-text-muted">
                  Quản lý thông tin hồ sơ, bảo mật mật khẩu và địa chỉ nhận hàng ({user?.email ?? ""})
                </p>
              </div>
            </div>
            <AccountInfoTab />
          </div>
        </div>
      </main>
    </>
  );
}
