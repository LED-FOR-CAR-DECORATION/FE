"use client";

import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileUp, Loader2 } from "lucide-react";
import { CHANGELOG_MAX, formatBytes, inspectFirmwareBinary, MAX_FIRMWARE_BYTES, SEMVER_PATTERN } from "../binary";
import type { InitialFirmwareDraft } from "../initial-firmware";

type Props = {
  value: InitialFirmwareDraft;
  onChange: (update: (previous: InitialFirmwareDraft) => InitialFirmwareDraft) => void;
  disabled?: boolean;
};

const INPUT_CLASS =
  "w-full border-2 border-black bg-white px-3 py-2 text-xs font-bold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black";
const LABEL_CLASS = "mb-1.5 block text-[11px] font-black uppercase tracking-wider text-black";

/** Phần firmware bắt buộc trong form tạo mẫu LED (DEV-02). */
export default function InitialFirmwareSection({ value, onChange, disabled = false }: Props) {
  const [inspecting, setInspecting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const latestFile = useRef<File | null>(null);
  const { file, inspection, version, changelog } = value;
  const versionInvalid = version.trim() !== "" && !SEMVER_PATTERN.test(version.trim());

  const handleFile = async (selected: File | null) => {
    if (inputRef.current) inputRef.current.value = "";
    if (!selected) return;
    latestFile.current = selected;
    onChange((previous) => ({ ...previous, file: selected, inspection: null }));
    setInspecting(true);
    const result = await inspectFirmwareBinary(selected).catch(() => ({
      ok: false,
      sizeBytes: selected.size,
      magicByte: null,
      sha256: null,
      problems: ["Không đọc được tệp. Vui lòng chọn lại."],
    }));
    // Người dùng có thể đã đổi sang tệp khác trong lúc kiểm tra.
    if (latestFile.current !== selected) return;
    onChange((previous) => ({ ...previous, inspection: result }));
    setInspecting(false);
  };

  return (
    <section
      aria-label="Firmware đầu tiên của mẫu LED"
      className="space-y-3.5 border-2 border-black bg-[#f3faf5] p-4 shadow-[3px_3px_0_0_#000]"
    >
      <div className="border-b-2 border-dashed border-black/20 pb-2">
        <h3 className="text-xs font-black uppercase tracking-wider text-black">
          Firmware đầu tiên <span className="text-red-600">*</span>
        </h3>
        <p className="mt-0.5 text-[11px] font-medium text-text-muted">
          Mẫu LED chỉ được tạo khi có firmware. Bản này sẽ là bản đang phát hành của mẫu.
        </p>
      </div>

      <div>
        <span className={LABEL_CLASS}>Tệp firmware (.bin)</span>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="flex w-full cursor-pointer items-center gap-2.5 border-2 border-dashed border-black bg-white p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-60"
        >
          {inspecting ? (
            <Loader2 size={18} className="shrink-0 animate-spin" aria-hidden="true" />
          ) : (
            <FileUp size={18} className="shrink-0" aria-hidden="true" />
          )}
          <span className="min-w-0">
            <span className="block break-all text-xs font-bold text-black">{file ? file.name : "Chọn tệp .bin"}</span>
            <span className="block text-[11px] font-medium text-text-muted">
              {file ? formatBytes(file.size) : `Tối đa ${formatBytes(MAX_FIRMWARE_BYTES)}, firmware ESP32`}
            </span>
          </span>
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".bin,application/octet-stream"
          aria-label="Tệp firmware"
          className="hidden"
          onChange={(event) => void handleFile(event.target.files?.[0] ?? null)}
        />
        <div aria-live="polite">
          {inspection?.ok && (
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-bold text-primary-ink">
              <CheckCircle2 size={13} aria-hidden="true" /> Tệp hợp lệ
            </p>
          )}
          {inspection && !inspection.ok && (
            <ul className="mt-1.5 space-y-0.5 text-[11px] font-bold text-red-700">
              {inspection.problems.map((problem) => (
                <li key={problem} className="flex items-start gap-1.5">
                  <AlertCircle size={13} className="mt-0.5 shrink-0" aria-hidden="true" /> {problem}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="led-model-firmware-version" className={LABEL_CLASS}>
          Phiên bản <span className="text-red-600">*</span>
        </label>
        <input
          id="led-model-firmware-version"
          type="text"
          required
          maxLength={32}
          disabled={disabled}
          value={version}
          aria-invalid={versionInvalid}
          onChange={(event) => {
            const next = event.target.value;
            onChange((previous) => ({ ...previous, version: next }));
          }}
          placeholder="1.0.0"
          className={INPUT_CLASS}
        />
        {versionInvalid && (
          <p className="mt-1 text-[11px] font-bold text-red-700">Dạng MAJOR.MINOR.PATCH, ví dụ 1.0.0.</p>
        )}
      </div>

      <div>
        <label htmlFor="led-model-firmware-changelog" className={LABEL_CLASS}>
          Ghi chú phát hành <span className="text-red-600">*</span>
        </label>
        <textarea
          id="led-model-firmware-changelog"
          rows={3}
          required
          maxLength={CHANGELOG_MAX}
          disabled={disabled}
          value={changelog}
          onChange={(event) => {
            const next = event.target.value;
            onChange((previous) => ({ ...previous, changelog: next }));
          }}
          placeholder="Bản firmware đầu tiên cho mẫu này"
          className={INPUT_CLASS}
        />
      </div>
    </section>
  );
}
