"use client";

import CommissionPagination from "@/features/commission/components/CommissionPagination";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Eye, Plus, RefreshCw, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useManagedUsers } from "../hooks/useManagedUsers";
import type { ManagedUserQuery } from "../types";

const initialQuery: ManagedUserQuery = { page: 0, size: 10 };

export default function ManagedUsersPanel() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const canList = user?.role === "ADMIN" || user?.role === "MANAGER";
  const [query, setQuery] = useState(initialQuery);
  const [attempt, setAttempt] = useState(0);
  const result = useManagedUsers(canList ? user.userId : undefined, query, attempt);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const active = values.get("active");
    setQuery({
      page: 0,
      size: Number(values.get("size")),
      search: String(values.get("search")),
      role: String(values.get("role")),
      active: active === "" ? undefined : active === "true",
    });
  }

  const data = result?.data;

  return (
    <div className="manager-neo-dashboard flex min-h-[calc(100dvh-114px)] w-full flex-col gap-3 font-sans text-black xl:h-[calc(100dvh-114px)] xl:overflow-hidden">
      {/* 3-Tier Workspace Header & Toolbar */}
      <header className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-xs font-black uppercase tracking-widest text-primary-ink">
            Admin Workspace
          </p>
          <h1 className="mt-0.5 pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
            Quản lý người dùng
          </h1>
          <p className="mt-0.5 text-xs text-black/75 sm:text-sm">
            Tra cứu tài khoản nội bộ, lọc theo vai trò và quản lý trạng thái hoạt động.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Làm mới
          </button>

          {user?.role === "ADMIN" && (
            <button
              type="button"
              onClick={() => router.push("/admin/users/create")}
              className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Thêm người dùng
            </button>
          )}
        </div>
      </header>

      {isLoading ? (
        <div className="neo-box-no-hover bg-white p-6 text-sm font-bold text-text-muted" role="status">
          Đang kiểm tra phiên đăng nhập…
        </div>
      ) : !user || result?.unauthorized ? (
        <div className="neo-box-no-hover bg-white p-6 text-sm font-bold text-black">
          {result?.error ?? "Vui lòng đăng nhập bằng tài khoản Admin hoặc Manager."}{" "}
          <Link className="underline" href="/login">
            Đăng nhập
          </Link>
        </div>
      ) : !canList ? (
        <div className="neo-box-no-hover bg-[#fecaca] p-6 text-sm font-black text-black" role="alert">
          Chỉ tài khoản Admin hoặc Manager được xem danh sách này.
        </div>
      ) : (
        <>
          {/* Filter Bar */}
          <form
            onSubmit={applyFilters}
            className="neo-box-no-hover flex shrink-0 flex-wrap items-end gap-2.5 bg-white px-3.5 py-2.5"
          >
            <label className="relative min-w-[200px] flex-1">
              <span className="sr-only">Tìm kiếm</span>
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-black"
                aria-hidden="true"
              />
              <input
                className="w-full border-2 border-black bg-[#f7fbf8] py-1.5 pl-8 pr-3 text-xs font-bold text-black focus:bg-white focus:outline-none"
                name="search"
                placeholder="Tìm theo tên hoặc email..."
                maxLength={255}
              />
            </label>

            <label className="inline-flex items-center gap-2 border-2 border-black bg-white px-2.5 py-1.5 text-xs font-bold text-black">
              <span className="shrink-0 uppercase text-black/65">Vai trò:</span>
              <select className="bg-transparent font-bold text-black focus:outline-none" name="role">
                <option value="">Tất cả</option>
                {["ADMIN", "MANAGER", "STAFF", "DESIGNER"].map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-2 border-2 border-black bg-white px-2.5 py-1.5 text-xs font-bold text-black">
              <span className="shrink-0 uppercase text-black/65">Trạng thái:</span>
              <select className="bg-transparent font-bold text-black focus:outline-none" name="active">
                <option value="">Tất cả</option>
                <option value="true">Đang hoạt động</option>
                <option value="false">Không hoạt động</option>
              </select>
            </label>

            <label className="inline-flex items-center gap-2 border-2 border-black bg-white px-2.5 py-1.5 text-xs font-bold text-black">
              <span className="shrink-0 uppercase text-black/65">Hiển thị:</span>
              <select
                className="bg-transparent font-mono font-bold text-black focus:outline-none"
                name="size"
                defaultValue={query.size}
              >
                {[10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>

            <button type="submit" className="btn-primary px-3.5 py-1.5 text-xs font-black uppercase">
              Áp dụng
            </button>
          </form>

          {result?.error && (
            <div
              role="alert"
              className="flex shrink-0 items-center justify-between border-2 border-black bg-[#fecaca] px-3.5 py-2 text-xs font-black text-black"
            >
              <span>{result.error}</span>
              <button
                type="button"
                className="btn-secondary px-2.5 py-1 text-xs font-black uppercase"
                onClick={() => setAttempt((value) => value + 1)}
              >
                Thử lại
              </button>
            </div>
          )}

          {/* Standardized Table Card */}
          <div className="neo-box-no-hover flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-auto lg:overflow-x-hidden">
              <table className="w-full table-fixed border-collapse text-left text-sm">
                <colgroup>
                  <col className="w-[20%]" />
                  <col className="w-[26%]" />
                  <col className="w-[15%]" />
                  <col className="w-[12%]" />
                  <col className="w-[16%]" />
                  <col className="w-[11%]" />
                </colgroup>
                <thead className="border-b-2 border-black bg-[#f7fbf8] text-xs font-black uppercase tracking-wider text-black">
                  <tr>
                    <th className="px-3.5 py-2.5">Tên</th>
                    <th className="px-3.5 py-2.5">Email</th>
                    <th className="px-3 py-2.5">Điện thoại</th>
                    <th className="px-3 py-2.5">Vai trò</th>
                    <th className="px-3 py-2.5">Trạng thái</th>
                    <th className="px-3.5 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-black/15">
                  {!result ? (
                    Array.from({ length: 6 }).map((_, idx) => (
                      <tr key={`skeleton-user-${idx}`} className="animate-pulse">
                        <td className="px-3.5 py-2.5"><div className="h-4 w-28 bg-gray-200" /></td>
                        <td className="px-3.5 py-2.5"><div className="h-4 w-40 bg-gray-200" /></td>
                        <td className="px-3 py-2.5"><div className="h-4 w-24 bg-gray-200" /></td>
                        <td className="px-3 py-2.5"><div className="h-5 w-16 bg-gray-200" /></td>
                        <td className="px-3 py-2.5"><div className="h-5 w-24 bg-gray-200" /></td>
                        <td className="px-3.5 py-2.5 text-right"><div className="ml-auto h-8 w-8 bg-gray-200" /></td>
                      </tr>
                    ))
                  ) : data && data.items.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-sm font-bold text-text-muted">
                        Không tìm thấy tài khoản phù hợp.
                      </td>
                    </tr>
                  ) : (
                    data?.items.map((row) => (
                      <tr key={row.accountId} className="transition-colors hover:bg-[#f3faf5]">
                        <td className="px-3.5 py-2 font-bold text-black">
                          <span className="block truncate" title={row.name ?? "—"}>
                            {row.name ?? "—"}
                          </span>
                        </td>
                        <td className="px-3.5 py-2 font-mono text-xs font-semibold text-text-muted">
                          <span className="block truncate" title={row.email}>
                            {row.email}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono text-xs font-bold text-black">
                          {row.phone ?? "—"}
                        </td>
                        <td className="px-3 py-2">
                          <span className="inline-flex border-2 border-black bg-[#f7fbf8] px-2 py-0.5 font-mono text-xs font-black uppercase leading-normal">
                            {row.role}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <span
                            title={row.active ? "Đang hoạt động" : row.status}
                            className={`inline-flex max-w-full items-center truncate border-2 border-black px-2 pb-0.5 pt-0.5 text-xs font-black uppercase leading-normal ${
                              row.active ? "bg-primary text-black" : "bg-gray-200 text-black"
                            }`}
                          >
                            {row.active ? "Đang hoạt động" : row.status}
                          </span>
                        </td>
                        <td className="px-3.5 py-2 text-right">
                          <div className="inline-flex flex-nowrap items-center justify-end gap-1">
                            <Link
                              href={`/admin/users/${row.accountId}`}
                              aria-label={`Xem chi tiết ${row.email}`}
                              title="Chi tiết"
                              className="group/btn inline-flex h-8 items-center border-2 border-black bg-white px-2 text-xs font-black uppercase text-black transition-colors hover:bg-primary/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                            >
                              <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-200 motion-reduce:transition-none group-hover/btn:ml-1.5 group-hover/btn:max-w-[84px] group-hover/btn:opacity-100 group-focus-visible/btn:ml-1.5 group-focus-visible/btn:max-w-[84px] group-focus-visible/btn:opacity-100">
                                Chi tiết
                              </span>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <CommissionPagination
            page={data?.meta.page ?? query.page}
            size={query.size}
            totalElements={data?.meta.totalElements ?? 0}
            totalPages={Math.max(1, data?.meta.totalPages ?? 1)}
            onPageChange={(nextPage) => setQuery({ ...query, page: nextPage })}
            disabled={!result}
            className="mt-auto shrink-0"
          />
        </>
      )}
    </div>
  );
}
