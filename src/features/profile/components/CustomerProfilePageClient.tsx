"use client";

import { useState } from "react";
import CustomerSidebar from "@/components/layout/CustomerSidebar";
import MemberHero from "@/features/membership/components/MemberHero";
import { useMemberTier } from "@/features/membership/useMemberTier";
import Header from "@/components/layout/Header";
import AddAddressModal from "@/components/ui/AddAddressModal";
import UndoToast from "@/components/ui/UndoToast";
import { useUndoableDelete } from "@/lib/hooks/useUndoableDelete";
import { formatVnMobile } from "@/lib/validation/contact";
import { useAddresses } from "@/features/address/context/AddressContext";
import {
  MapPin,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import AccountProfileCards from "@/features/profile/components/AccountProfileCards";

const ADDRESS_PAGE_SIZE = 3;

function AccountInfoTab() {
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const { addresses, isLoading, addAddress, removeAddress, setDefaultAddress } = useAddresses();
  const [addressError, setAddressError] = useState("");
  const [addrPage, setAddrPage] = useState(0);
  const addressUndo = useUndoableDelete({ onCommit: removeAddress });
  const visibleAddresses = addresses.filter((entry) => !addressUndo.isPending(entry.id));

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

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Left Column: Personal Info + Password */}
        <div className="flex min-h-0 flex-col gap-3 lg:col-span-7">
          <AccountProfileCards showDateOfBirth />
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

export default function CustomerProfilePageClient() {
  const { user } = useAuth();
  const displayName = user?.fullName ?? "Người dùng";
  const memberTier = useMemberTier();
  const title = `Hồ sơ của tôi — ${displayName}`;
  const description = `Quản lý thông tin hồ sơ, bảo mật mật khẩu và địa chỉ nhận hàng (${user?.email ?? ""})`;

  return (
    <>
      <Header />
      <main className="viewport-lock-lg flex-1 bg-background py-5 text-text-main lg:py-3">
        <div className="flex w-full flex-col gap-5 px-4 lg:h-full lg:min-h-0 lg:flex-row lg:items-stretch lg:px-5">
          <div className="shrink-0">
            <CustomerSidebar />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3 lg:h-full lg:min-h-0">
            {memberTier ? (
              <MemberHero tier={memberTier} name={displayName} title={title} description={description} avatarSrc={user?.avatarUrl} coverSrc={user?.coverUrl} />
            ) : (
              <div className="flex shrink-0 flex-wrap items-end justify-between gap-2 border-b-2 border-black pb-2">
                <div className="min-w-0">
                  <h1 className="pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
                    {title}
                  </h1>
                  <p className="text-xs font-medium text-text-muted">{description}</p>
                </div>
              </div>
            )}
            <AccountInfoTab />
          </div>
        </div>
      </main>
    </>
  );
}

