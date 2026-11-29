"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Eye,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  Upload,
  UserCog,
  Users,
} from "lucide-react";
import FirmwareDetailsModal from "./FirmwareDetailsModal";
import {
  ADMIN_KPI_MOCK,
  FIRMWARE_DISTRIBUTION_MOCK,
  FIRMWARE_RELEASES_MOCK,
  RBAC_ACTIVITIES_MOCK,
  USER_ROLE_BREAKDOWN_MOCK,
} from "../mockData";
import type { FirmwareReleaseItem, RbacActivityItem } from "../types";

interface MetricCardProps {
  title: string;
  subtitle: string;
  value: string;
  icon: LucideIcon;
  iconBgClass?: string;
  badge: {
    label: string;
    className: string;
  };
  growth?: {
    value: string;
    isPositive: boolean;
  };
  footerText: string;
  footerAction?: React.ReactNode;
}

function MetricCard({
  title,
  subtitle,
  value,
  icon: Icon,
  iconBgClass = "bg-[#e0f2fe]",
  badge,
  growth,
  footerText,
  footerAction,
}: MetricCardProps) {
  return (
    <div className="neo-box-no-hover flex h-full flex-col justify-between bg-white p-4">
      <div>
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black ${iconBgClass}`}
            >
              <Icon className="h-4 w-4 text-black" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate pt-0.5 text-xs font-black uppercase leading-normal text-black">
                {title}
              </p>
              <p className="truncate text-xs text-text-muted">{subtitle}</p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center border-2 border-black px-2 py-0.5 text-[11px] font-black uppercase leading-normal ${badge.className}`}
          >
            {badge.label}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-baseline gap-2">
          <span className="font-mono text-2xl font-black tracking-tight text-black tabular-nums">
            {value}
          </span>

          {growth && (
            <span
              className={`inline-flex items-center gap-0.5 border border-black px-1.5 py-0.5 font-mono text-[11px] font-black tabular-nums ${
                growth.isPositive ? "bg-primary text-black" : "bg-[#fecaca] text-black"
              }`}
            >
              {growth.isPositive ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {growth.value}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t-2 border-black/15 pt-3">
        <span className="text-xs font-medium text-text-muted">{footerText}</span>
        {footerAction}
      </div>
    </div>
  );
}

const RBAC_STATUS_MAP: Record<
  RbacActivityItem["status"],
  { label: string; className: string }
> = {
  SUCCESS: { label: "Thành công", className: "bg-primary text-black" },
  FLAGGED: { label: "Cảnh báo", className: "bg-[#fecaca] text-black" },
  PENDING_APPROVAL: { label: "Chờ duyệt", className: "bg-[#fef08a] text-black" },
};

const FIRMWARE_STATUS_MAP: Record<
  FirmwareReleaseItem["status"],
  { label: string; className: string }
> = {
  Released: { label: "Đã phát hành", className: "bg-primary text-black" },
  Staged: { label: "Thử nghiệm", className: "bg-[#fef08a] text-black" },
  Draft: { label: "Bản nháp", className: "bg-gray-200 text-black" },
  Deprecated: { label: "Ngừng hỗ trợ", className: "bg-[#fecaca] text-black" },
};

export default function AdminDashboard() {
  const [selectedFirmware, setSelectedFirmware] =
    useState<FirmwareReleaseItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 4000);
  };

  const featuredRelease =
    FIRMWARE_RELEASES_MOCK.find((item) => item.status === "Released") ??
    FIRMWARE_RELEASES_MOCK[0] ??
    null;

  return (
    <div className="manager-neo-dashboard w-full font-sans text-black">
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 border-2 border-black bg-white px-4 py-3 text-xs font-bold text-black shadow-[4px_4px_0_0_#000]"
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center border border-black bg-primary">
            <CheckCircle2 className="h-3.5 w-3.5 text-black" aria-hidden="true" />
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {/* 3-Tier Workspace Header & Toolbar */}
        <header className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-xs font-black uppercase tracking-widest text-primary-ink">
              Admin Workspace
            </p>
            <h1 className="mt-0.5 pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
              Tổng quan quản trị hệ thống
            </h1>
            <p className="mt-0.5 text-xs text-black/75 sm:text-sm">
              Quản trị tài khoản nội bộ, kiểm soát phân quyền hệ thống và phân phối bản cập nhật thiết bị LED.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/users"
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold"
            >
              <UserCog className="h-3.5 w-3.5" aria-hidden="true" />
              Quản lý người dùng
            </Link>

            <button
              type="button"
              onClick={() =>
                showToast("Hệ thống cập nhật đã sẵn sàng tiếp nhận gói phần mềm mới.")
              }
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Tải lên bản cập nhật
            </button>

            <Link
              href="/manager"
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold"
            >
              Trang quản lý
            </Link>

            <button
              type="button"
              onClick={() => showToast("Đã đồng bộ dữ liệu quản trị hệ thống mới nhất.")}
              className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Làm mới
            </button>
          </div>
        </header>

        {/* KPI Grid */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Tổng người dùng & nhân sự"
            subtitle="Cơ sở dữ liệu tài khoản"
            value={`${ADMIN_KPI_MOCK.totalUsers.toLocaleString("vi-VN")} TK`}
            icon={Users}
            iconBgClass="bg-[#e0f2fe]"
            badge={{ label: "Hoạt động", className: "bg-[#e0f2fe] text-black" }}
            growth={{ value: `+${ADMIN_KPI_MOCK.userGrowthPercent}%`, isPositive: true }}
            footerText={`${ADMIN_KPI_MOCK.totalEmployees.toLocaleString("vi-VN")} nhân viên & nhà thiết kế`}
          />

          <MetricCard
            title="Thiết bị LED kết nối"
            subtitle="Phần cứng đang trực tuyến"
            value={`${ADMIN_KPI_MOCK.activePairedDevices.toLocaleString("vi-VN")} TB`}
            icon={Cpu}
            iconBgClass="bg-primary/40"
            badge={{ label: "Trực tuyến", className: "bg-primary text-black" }}
            growth={{ value: "+12.4%", isPositive: true }}
            footerText={`${ADMIN_KPI_MOCK.devicesOnlineRate}% thiết bị đang truyền tín hiệu`}
          />

          <MetricCard
            title="Độ phủ phần mềm v2.4"
            subtitle="Phiên bản ổn định mới nhất"
            value={`${ADMIN_KPI_MOCK.latestFirmwareAdoptionPercent}%`}
            icon={HardDrive}
            iconBgClass="bg-[#fef08a]"
            badge={{ label: "Đã cập nhật", className: "bg-[#fef08a] text-black" }}
            footerText="Đồng bộ tự động tới thiết bị"
            footerAction={
              <button
                type="button"
                disabled={!featuredRelease}
                onClick={() => {
                  if (featuredRelease) setSelectedFirmware(featuredRelease);
                }}
                className="btn-secondary px-2.5 py-1 text-xs font-bold disabled:opacity-50"
              >
                Chi tiết
              </button>
            }
          />

          <MetricCard
            title="Vai trò & phân quyền"
            subtitle="Kiểm soát truy cập hệ thống"
            value={`${ADMIN_KPI_MOCK.activeRolesCount} Vai trò`}
            icon={ShieldCheck}
            iconBgClass="bg-gray-100"
            badge={{ label: "An toàn", className: "bg-gray-200 text-black" }}
            footerText={`${ADMIN_KPI_MOCK.totalPermissionsCount.toLocaleString("vi-VN")} quyền hạn chức năng`}
          />
        </div>

        {/* Analytics Row */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <section
            aria-label="Phân bổ phiên bản phần mềm thiết bị"
            className="neo-box-no-hover flex flex-col justify-between bg-white p-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3 border-b-2 border-black pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black bg-[#e0f2fe]">
                    <HardDrive className="h-4 w-4 text-black" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black uppercase text-black">
                      Phân bổ phiên bản phần mềm thiết bị
                    </h2>
                    <p className="text-xs text-text-muted">
                      Tỷ lệ phiên bản đang vận hành trên thiết bị LED
                    </p>
                  </div>
                </div>
                <span className="shrink-0 border-2 border-black bg-[#f7fbf8] px-2 py-0.5 font-mono text-xs font-black tabular-nums">
                  {ADMIN_KPI_MOCK.activePairedDevices.toLocaleString("vi-VN")} TB
                </span>
              </div>

              <div className="my-4 space-y-3">
                {FIRMWARE_DISTRIBUTION_MOCK.map((item) => (
                  <div key={item.version} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-2 text-black">
                        <span
                          className="h-2.5 w-2.5 border border-black"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.label} ({item.version})
                      </span>
                      <span className="font-mono font-black text-black tabular-nums">
                        {item.deviceCount.toLocaleString("vi-VN")} ({item.percentage}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden border border-black bg-gray-100">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.max(item.percentage, 4)}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-2 border-black bg-[#f7fbf8] px-3 py-2 text-xs">
              <span className="font-bold text-text-muted">Phiên bản mặc định</span>
              <span className="font-mono font-black text-black">
                {ADMIN_KPI_MOCK.latestFirmwareVersion}
              </span>
            </div>
          </section>

          <section
            aria-label="Cơ cấu tài khoản theo vai trò"
            className="neo-box-no-hover flex flex-col justify-between bg-white p-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3 border-b-2 border-black pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black bg-primary/30">
                    <Users className="h-4 w-4 text-black" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black uppercase text-black">
                      Cơ cấu tài khoản theo vai trò
                    </h2>
                    <p className="text-xs text-text-muted">
                      Phân bổ người dùng và nhân sự nội bộ
                    </p>
                  </div>
                </div>
                <span className="shrink-0 border-2 border-black bg-[#f7fbf8] px-2 py-0.5 font-mono text-xs font-black tabular-nums">
                  {ADMIN_KPI_MOCK.activeRolesCount} vai trò
                </span>
              </div>

              <div className="my-4 space-y-3">
                {USER_ROLE_BREAKDOWN_MOCK.map((roleItem) => (
                  <div key={roleItem.role} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-2 text-black">
                        <span
                          className="h-2.5 w-2.5 border border-black"
                          style={{ backgroundColor: roleItem.color }}
                        />
                        {roleItem.roleNameVi}
                      </span>
                      <span className="font-mono font-black text-black tabular-nums">
                        {roleItem.count.toLocaleString("vi-VN")} ({roleItem.percentage}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden border border-black bg-gray-100">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.max(roleItem.percentage, 4)}%`,
                          backgroundColor: roleItem.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-2 border-black bg-[#f7fbf8] px-3 py-2 text-xs">
              <span className="font-bold text-text-muted">Nhân sự nội bộ</span>
              <span className="font-mono font-black text-black tabular-nums">
                {ADMIN_KPI_MOCK.totalEmployees.toLocaleString("vi-VN")} tài khoản
              </span>
            </div>
          </section>
        </div>

        {/* Table 1: RBAC Audit Trail */}
        <section
          aria-label="Nhật ký phân quyền và tài khoản gần đây"
          className="neo-box-no-hover overflow-hidden bg-white"
        >
          <div className="flex items-center justify-between gap-3 border-b-2 border-black bg-[#f7fbf8] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <UserCog className="h-4 w-4 text-black" />
              <h2 className="text-xs font-black uppercase tracking-wider text-black">
                Nhật ký phân quyền &amp; tài khoản gần đây
              </h2>
            </div>
            <span className="border-2 border-black bg-white px-2 py-0.5 font-mono text-xs font-black tabular-nums">
              {RBAC_ACTIVITIES_MOCK.length} sự kiện
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full table-fixed border-collapse text-left text-sm">
              <colgroup>
                <col className="w-[12%]" />
                <col className="w-[18%]" />
                <col className="w-[18%]" />
                <col className="w-[18%]" />
                <col className="w-[22%]" />
                <col className="w-[12%]" />
              </colgroup>
              <thead className="border-b-2 border-black bg-[#f7fbf8] text-xs font-black uppercase tracking-wider text-black">
                <tr>
                  <th className="px-3.5 py-2.5">Thời gian</th>
                  <th className="px-3.5 py-2.5">Người thực hiện</th>
                  <th className="px-3.5 py-2.5">Tài khoản tác động</th>
                  <th className="px-3.5 py-2.5">Nội dung thay đổi</th>
                  <th className="px-3.5 py-2.5">Chi tiết</th>
                  <th className="px-3.5 py-2.5 text-right">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-black/15 bg-white">
                {RBAC_ACTIVITIES_MOCK.map((row) => {
                  const timestamp = new Date(row.timestamp);
                  const statusBadge = RBAC_STATUS_MAP[row.status];
                  return (
                    <tr key={row.id} className="transition-colors hover:bg-[#f3faf5]">
                      <td className="px-3.5 py-2 font-mono text-xs tabular-nums">
                        <p className="font-black text-black">
                          {timestamp.toLocaleTimeString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                        <p className="text-text-muted">
                          {timestamp.toLocaleDateString("vi-VN")}
                        </p>
                      </td>
                      <td className="px-3.5 py-2">
                        <p className="truncate font-bold text-black">{row.actor.name}</p>
                        <p className="truncate text-xs text-text-muted">{row.actor.email}</p>
                      </td>
                      <td className="px-3.5 py-2">
                        <p className="truncate font-bold text-black">{row.targetUser.name}</p>
                        <p className="truncate text-xs text-text-muted">{row.targetUser.email}</p>
                      </td>
                      <td className="px-3.5 py-2">
                        <span className="inline-flex border border-black bg-[#f7fbf8] px-2 py-0.5 text-xs font-bold text-black">
                          {row.actionLabel}
                        </span>
                        {row.previousRole && row.newRole && (
                          <p className="mt-0.5 font-mono text-[11px] font-bold text-text-muted">
                            {row.previousRole} → <span className="text-black">{row.newRole}</span>
                          </p>
                        )}
                      </td>
                      <td className="px-3.5 py-2 text-xs text-text-muted">
                        <span className="line-clamp-2">{row.details}</span>
                      </td>
                      <td className="px-3.5 py-2 text-right">
                        <span
                          className={`inline-flex border-2 border-black px-2 py-0.5 text-xs font-black uppercase leading-normal ${statusBadge.className}`}
                        >
                          {statusBadge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Table 2: Firmware Release History */}
        <section
          aria-label="Lịch sử phát hành phần mềm thiết bị"
          className="neo-box-no-hover overflow-hidden bg-white"
        >
          <div className="flex items-center justify-between gap-3 border-b-2 border-black bg-[#f7fbf8] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-black" />
              <h2 className="text-xs font-black uppercase tracking-wider text-black">
                Lịch sử phát hành phần mềm thiết bị
              </h2>
            </div>
            <span className="border-2 border-black bg-white px-2 py-0.5 font-mono text-xs font-black tabular-nums">
              {FIRMWARE_RELEASES_MOCK.length} bản dựng
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full table-fixed border-collapse text-left text-sm">
              <colgroup>
                <col className="w-[18%]" />
                <col className="w-[24%]" />
                <col className="w-[10%]" />
                <col className="w-[13%]" />
                <col className="w-[13%]" />
                <col className="w-[12%]" />
                <col className="w-[10%]" />
              </colgroup>
              <thead className="border-b-2 border-black bg-[#f7fbf8] text-xs font-black uppercase tracking-wider text-black">
                <tr>
                  <th className="px-3.5 py-2.5">Phiên bản &amp; bản dựng</th>
                  <th className="px-3.5 py-2.5">Mẫu thiết bị hỗ trợ</th>
                  <th className="px-3.5 py-2.5 text-right">Dung lượng</th>
                  <th className="px-3.5 py-2.5">Ngày phát hành</th>
                  <th className="px-3.5 py-2.5">Trạng thái</th>
                  <th className="px-3.5 py-2.5 text-right">Triển khai</th>
                  <th className="px-3.5 py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-black/15 bg-white">
                {FIRMWARE_RELEASES_MOCK.map((row) => {
                  const statusBadge = FIRMWARE_STATUS_MAP[row.status];
                  return (
                    <tr key={row.id} className="transition-colors hover:bg-[#f3faf5]">
                      <td className="px-3.5 py-2 font-mono">
                        <p className="font-black text-black">{row.version}</p>
                        <p className="text-xs text-text-muted">{row.buildNumber}</p>
                      </td>
                      <td className="px-3.5 py-2">
                        <div className="flex flex-wrap gap-1">
                          {row.targetModels.map((model) => (
                            <span
                              key={model}
                              className="inline-flex border border-black bg-[#f7fbf8] px-1.5 py-0.5 font-mono text-[11px] font-bold text-black"
                            >
                              {model}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono text-xs font-bold text-black tabular-nums">
                        {row.binarySize}
                      </td>
                      <td className="px-3.5 py-2 font-mono text-xs text-black tabular-nums">
                        {row.releaseDate}
                      </td>
                      <td className="px-3.5 py-2">
                        <span
                          className={`inline-flex border-2 border-black px-2 py-0.5 text-xs font-black uppercase leading-normal ${statusBadge.className}`}
                        >
                          {statusBadge.label}
                        </span>
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono text-xs tabular-nums">
                        <span className="font-black text-black">{row.rolloutPercentage}%</span>
                        <div className="ml-auto mt-1 h-1.5 w-20 overflow-hidden border border-black bg-gray-100">
                          <div
                            className="h-full bg-primary"
                            style={{ width: `${row.rolloutPercentage}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-3.5 py-2 text-right">
                        <div className="inline-flex flex-nowrap items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedFirmware(row)}
                            aria-label={`Xem chi tiết ${row.version}`}
                            title="Chi tiết"
                            className="group/btn inline-flex h-8 cursor-pointer items-center border-2 border-black bg-white px-2 text-xs font-black uppercase text-black transition-colors hover:bg-primary/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                          >
                            <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-200 motion-reduce:transition-none group-hover/btn:ml-1.5 group-hover/btn:max-w-[84px] group-hover/btn:opacity-100 group-focus-visible/btn:ml-1.5 group-focus-visible/btn:max-w-[84px] group-focus-visible/btn:opacity-100">
                              Chi tiết
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <FirmwareDetailsModal
        firmware={selectedFirmware}
        isOpen={Boolean(selectedFirmware)}
        onClose={() => setSelectedFirmware(null)}
      />
    </div>
  );
}
