"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import {
  FILTER_FIELDS,
  OPERATORS,
  fieldByKey,
  firstAvailableField,
  isSingleUse,
  newRule,
  type FilterFieldKey,
  type FilterOperator,
  type FilterRule,
} from "../endpointFilterRules";

const CONTROL =
  "h-8 border-2 border-black bg-white px-2 text-xs font-bold text-black focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-black";

/**
 * Editable list of filter rules. Every row picks a field, an operator for that field's kind, and a
 * value input that matches it: a text box, a dropdown of options, or one or two numbers.
 */
export default function FilterRuleBuilder({
  rules,
  onChange,
  onApply,
  onClear,
  error,
}: {
  rules: FilterRule[];
  onChange: (rules: FilterRule[]) => void;
  onApply: () => void;
  onClear: () => void;
  error: string;
}) {
  const update = (id: string, patch: Partial<FilterRule>) =>
    onChange(rules.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)));

  const changeField = (id: string, field: FilterFieldKey) =>
    // A new field has its own operators and value type, so start the row afresh (keeping its position).
    onChange(rules.map((rule) => (rule.id === id ? { ...newRule(field), id } : rule)));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onApply();
      }}
      className="border-b-2 border-black bg-gray-50 px-4 py-3 sm:px-5"
    >
      {rules.length === 0 ? (
        <p className="py-1 text-xs font-medium text-text-muted">Chưa có điều kiện nào. Bấm “Thêm điều kiện” để bắt đầu lọc.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {rules.map((rule, index) => {
            const field = fieldByKey(rule.field);
            const usedSingle = new Set(rules.filter((r) => r.id !== rule.id).map((r) => r.field));
            return (
              <li key={rule.id} className="flex flex-wrap items-center gap-2">
                <span className="w-9 shrink-0 text-right text-[11px] font-black uppercase tracking-wider text-text-muted">
                  {index === 0 ? "Khi" : "và"}
                </span>

                <select
                  aria-label={`Trường của điều kiện ${index + 1}`}
                  value={rule.field}
                  onChange={(e) => changeField(rule.id, e.target.value as FilterFieldKey)}
                  className={`${CONTROL} w-[150px]`}
                >
                  {FILTER_FIELDS.map((option) => (
                    <option key={option.key} value={option.key} disabled={isSingleUse(option) && usedSingle.has(option.key)}>
                      {option.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label={`Phép so sánh của điều kiện ${index + 1}`}
                  value={rule.operator}
                  onChange={(e) => update(rule.id, { operator: e.target.value as FilterOperator })}
                  disabled={OPERATORS[field.kind].length === 1}
                  className={`${CONTROL} w-[130px] disabled:bg-gray-100 disabled:text-text-muted`}
                >
                  {OPERATORS[field.kind].map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>

                {/* Same minimum width for every value type, so the delete buttons line up. */}
                <span className="inline-flex min-w-[240px] items-center">
                  {field.kind === "text" && (
                    <input
                      type="text"
                      aria-label={`Giá trị của điều kiện ${index + 1}`}
                      placeholder={field.placeholder}
                      value={rule.value}
                      onChange={(e) => update(rule.id, { value: e.target.value })}
                      className={`${CONTROL} w-[240px] font-mono placeholder:font-sans placeholder:font-medium placeholder:text-text-muted`}
                    />
                  )}

                  {field.kind === "enum" && (
                    <OptionsDropdown
                      label={`Giá trị của điều kiện ${index + 1}`}
                      options={field.options}
                      selected={rule.options}
                      onChange={(options) => update(rule.id, { options })}
                    />
                  )}

                  {field.kind === "number" && (
                    <span className="inline-flex items-center gap-1.5">
                      <NumberInput
                        label={`Giá trị${rule.operator === "between" ? " đầu" : ""} của điều kiện ${index + 1}`}
                        value={rule.value}
                        unit={field.unit}
                        onChange={(value) => update(rule.id, { value })}
                      />
                      {rule.operator === "between" && (
                        <>
                          <span className="text-xs font-black text-text-muted" aria-hidden="true">
                            –
                          </span>
                          <NumberInput
                            label={`Giá trị cuối của điều kiện ${index + 1}`}
                            value={rule.value2}
                            unit={field.unit}
                            onChange={(value2) => update(rule.id, { value2 })}
                          />
                        </>
                      )}
                    </span>
                  )}
                </span>

                <button
                  type="button"
                  onClick={() => onChange(rules.filter((r) => r.id !== rule.id))}
                  aria-label={`Xóa điều kiện ${index + 1}`}
                  title="Xóa điều kiện"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border-2 border-black bg-white text-black transition-colors hover:bg-[#fecaca]"
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs font-bold text-red-700">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onChange([...rules, newRule(firstAvailableField(rules))])}
          className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-dashed border-black bg-white px-2.5 py-1 text-xs font-black uppercase tracking-wide text-black transition-colors hover:bg-primary/20"
        >
          <Plus size={13} strokeWidth={2.5} aria-hidden="true" />
          Thêm điều kiện
        </button>
        <span className="ml-auto flex gap-2">
          <button type="button" onClick={onClear} className="btn-secondary px-3 py-1 text-xs font-black uppercase shadow-[2px_2px_0_0_#000]">
            Xóa tất cả
          </button>
          <button type="submit" className="btn-primary px-3 py-1 text-xs font-black uppercase shadow-[2px_2px_0_0_#000]">
            Áp dụng
          </button>
        </span>
      </div>
    </form>
  );
}

function NumberInput({ label, value, unit, onChange }: { label: string; value: string; unit: string; onChange: (value: string) => void }) {
  return (
    <span className="inline-flex items-center">
      <input
        type="number"
        min={0}
        step="any"
        inputMode="decimal"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${CONTROL} w-[96px] tabular-nums ${unit ? "border-r-0" : ""}`}
      />
      {unit && (
        <span className="inline-flex h-8 items-center border-2 border-black bg-gray-100 px-1.5 text-[11px] font-black text-text-muted">
          {unit}
        </span>
      )}
    </span>
  );
}

/** Dropdown with a checkbox per option; closes on outside click or Escape. */
function OptionsDropdown({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: readonly string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = (option: string) =>
    onChange(selected.includes(option) ? selected.filter((o) => o !== option) : [...selected, option]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`${CONTROL} inline-flex w-[240px] cursor-pointer items-center justify-between gap-2 text-left`}
      >
        <span className={`truncate font-mono ${selected.length === 0 ? "font-sans font-medium text-text-muted" : ""}`}>
          {selected.length === 0 ? "Chọn giá trị…" : selected.join(", ")}
        </span>
        <ChevronDown size={13} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div role="listbox" aria-multiselectable="true" className="absolute left-0 top-full z-30 mt-1 w-[240px] border-2 border-black bg-white py-1 shadow-[3px_3px_0_0_#000]">
          {options.map((option) => {
            const checked = selected.includes(option);
            return (
              <label
                key={option}
                role="option"
                aria-selected={checked}
                className="flex cursor-pointer items-center gap-2 px-3 py-1.5 font-mono text-xs font-bold text-black hover:bg-primary/20"
              >
                <input type="checkbox" checked={checked} onChange={() => toggle(option)} className="h-3.5 w-3.5 accent-[#1f432b]" />
                {option}
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
