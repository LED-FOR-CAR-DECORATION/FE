import AccountProfileCards from "@/features/profile/components/AccountProfileCards";

export default function StaffProfilePage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-4">
      <div className="border-b-2 border-black pb-2">
        <h1 className="pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
          Hồ sơ của tôi
        </h1>
        <p className="text-xs font-medium text-text-muted">Quản lý thông tin cá nhân và mật khẩu.</p>
      </div>
      <AccountProfileCards />
    </div>
  );
}
