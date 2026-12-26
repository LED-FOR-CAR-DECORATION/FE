import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ROUTES } from "@/config/routes";
import { SITE } from "@/config/site";
import LedSign from "./LedSign";

/** Khung chung của trang đăng nhập và đăng ký: logo, bảng LED, thẻ form ở giữa. */
export default function AuthShell({
  sign,
  title,
  lead,
  children,
}: {
  sign: string;
  title: string;
  lead: string;
  children: React.ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen flex-col items-center bg-[#0b1a11] bg-[radial-gradient(rgba(137,200,155,0.16)_1px,transparent_1px)] bg-[length:22px_22px] px-4 py-4 text-text-main">
      <header className="flex w-full items-center justify-between gap-3 lg:absolute lg:inset-x-4 lg:top-4 lg:w-auto">
        <Link
          href={ROUTES.home}
          className="border-2 border-black bg-white px-3 py-1 text-base font-black uppercase tracking-wider text-black shadow-[3px_3px_0_0_#000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {SITE.name}
        </Link>
        <Link
          href={ROUTES.home}
          className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-2.5 py-1.5 text-xs font-extrabold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft size={13} /> Trang chủ
        </Link>
      </header>

      <div className="my-auto flex w-full flex-col items-center gap-3 py-3 lg:py-0">
        <LedSign message={sign} />
        <section className="w-full max-w-[400px] border-2 border-black bg-white px-5 py-4 shadow-[7px_7px_0_0_#000] sm:px-6">
          <h1 className="text-center text-xl font-black uppercase tracking-tight text-black">{title}</h1>
          <p className="mb-3 mt-1 text-center text-xs font-medium text-text-muted">{lead}</p>
          {children}
        </section>
      </div>
    </main>
  );
}
