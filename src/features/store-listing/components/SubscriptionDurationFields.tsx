"use client";

import type { DurationParts } from "@/lib/subscriptionDuration";

const FIELDS: { key: keyof DurationParts; label: string; max: number }[] = [
  { key: "days", label: "Ngày", max: 3650 },
  { key: "hours", label: "Giờ", max: 23 },
  { key: "minutes", label: "Phút", max: 59 },
  { key: "seconds", label: "Giây", max: 59 },
];

export type DurationDraft = Record<keyof DurationParts, string>;

export function draftFromParts(parts: DurationParts): DurationDraft {
  return {
    days: String(parts.days),
    hours: String(parts.hours),
    minutes: String(parts.minutes),
    seconds: String(parts.seconds),
  };
}

/** Parses the draft; returns an error message when a field is not a whole number in range. */
export function parseDurationDraft(draft: DurationDraft): DurationParts | string {
  const parts = {} as DurationParts;
  for (const { key, label, max } of FIELDS) {
    const raw = draft[key].trim();
    const value = raw === "" ? 0 : Number(raw);
    if (!Number.isInteger(value) || value < 0 || value > max) {
      return `${label} phải là số nguyên từ 0 đến ${max}.`;
    }
    parts[key] = value;
  }
  return parts;
}

export default function SubscriptionDurationFields({
  value,
  onChange,
  idPrefix,
}: {
  value: DurationDraft;
  onChange: (next: DurationDraft) => void;
  idPrefix: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {FIELDS.map(({ key, label, max }) => (
        <div key={key}>
          <label
            htmlFor={`${idPrefix}-${key}`}
            className="mb-1 block text-[11px] font-black uppercase tracking-wide text-black"
          >
            {label}
          </label>
          <input
            id={`${idPrefix}-${key}`}
            type="number"
            inputMode="numeric"
            min={0}
            max={max}
            step={1}
            value={value[key]}
            onChange={(event) => onChange({ ...value, [key]: event.target.value })}
            className="w-full border-2 border-black bg-gray-50 px-3 py-1.5 text-sm font-bold text-black tabular-nums focus:bg-white focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
          />
        </div>
      ))}
    </div>
  );
}
