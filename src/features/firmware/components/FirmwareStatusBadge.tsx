import type { FirmwareStatus } from "@/lib/api/firmware";

const STYLES: Record<FirmwareStatus, { label: string; className: string }> = {
  ACTIVE: { label: "Đang phát hành", className: "border-black bg-primary text-black" },
  SUPERSEDED: { label: "Bản cũ", className: "border-black bg-gray-100 text-black" },
  DEPRECATED: { label: "Đã thu hồi", className: "border-black bg-[#fecaca] text-black" },
};

export const FIRMWARE_STATUS_LABELS: Record<FirmwareStatus, string> = {
  ACTIVE: STYLES.ACTIVE.label,
  SUPERSEDED: STYLES.SUPERSEDED.label,
  DEPRECATED: STYLES.DEPRECATED.label,
};

export default function FirmwareStatusBadge({ status }: { status: FirmwareStatus }) {
  const style = STYLES[status];
  return (
    <span
      title={style.label}
      className={`inline-flex shrink-0 items-center whitespace-nowrap border px-1.5 py-0.5 text-[10px] font-black uppercase leading-normal ${style.className}`}
    >
      {style.label}
    </span>
  );
}
