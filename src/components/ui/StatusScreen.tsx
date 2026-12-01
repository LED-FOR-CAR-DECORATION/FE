import type { ReactNode } from "react";

/** Khung chung cho trang 404 và trang lỗi. */
export default function StatusScreen({ code, title, message, children }: {
  code: string;
  title: string;
  message: string;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-background px-4 py-12">
      <div className="neo-box-no-hover w-full max-w-md space-y-4 bg-white p-6 text-center">
        <p className="inline-block border-2 border-black bg-primary px-3 py-1 text-2xl font-black uppercase text-black shadow-[3px_3px_0_0_#000]">
          {code}
        </p>
        <h1 className="text-xl font-black uppercase text-black">{title}</h1>
        <p className="text-sm font-medium text-text-muted">{message}</p>
        <div className="flex flex-wrap justify-center gap-3 pt-1">{children}</div>
      </div>
    </main>
  );
}
