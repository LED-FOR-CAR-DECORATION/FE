"use client";

import { useEffect, useRef, useState } from "react";
import { CURRENCY, amountToInput, formatAmountInput, formatPrice, parseAmountInput, pastedAmountToInput } from "@/lib/currency";

type MoneyInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step" | "inputMode"
> & {
  value?: number | string;
  defaultValue?: number | string;
  /** Nhận giá trị dạng số chuẩn ("1234567.89"), ô trống là "". */
  onValueChange?: (value: string) => void;
  max?: number;
  /** Số chữ số thập phân cho phép; 0 là chỉ nhập số nguyên. */
  decimals?: 0 | 2;
};

const sameAmount = (first: string, second: string) =>
  first === "" || second === "" ? first === second : Number(first) === Number(second);

/** Vị trí con trỏ sau khi định dạng lại: đứng sau đúng số chữ số và dấu phẩy như trước. */
function caretAfter(formatted: string, significant: number) {
  let seen = 0;
  let index = 0;
  while (index < formatted.length && seen < significant) {
    if (formatted[index] !== ".") seen += 1;
    index += 1;
  }
  return index;
}

/**
 * Ô nhập tiền tự chèn dấu khi gõ (1.234.567,89). Có `name` thì giá trị số chuẩn được gửi theo form qua một ô ẩn,
 * nên đọc bằng `FormData` vẫn như ô số thường. Không nhận số âm.
 */
export default function MoneyInput({
  value,
  defaultValue,
  onValueChange,
  max,
  decimals = 2,
  name,
  disabled,
  onKeyDown,
  onPaste,
  ...props
}: MoneyInputProps) {
  const ref = useRef<HTMLInputElement>(null);
  const initial = useRef(amountToInput(defaultValue, decimals));
  const [text, setText] = useState(() => amountToInput(value ?? defaultValue, decimals));
  // Ô có kiểm soát: giá trị đổi từ ngoài (nút chọn nhanh, nạp dữ liệu) thì hiển thị theo giá trị đó.
  const display =
    value === undefined || sameAmount(parseAmountInput(text), String(value)) ? text : amountToInput(value, decimals);
  const raw = parseAmountInput(display);

  useEffect(() => {
    ref.current?.setCustomValidity(
      max !== undefined && Number(raw) > max ? `Số tiền tối đa là ${formatPrice(max)}.` : "",
    );
  }, [raw, max]);

  // `form.reset()` không tự đặt lại state của React.
  useEffect(() => {
    const form = ref.current?.form;
    const reset = () => setText(initial.current);
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, []);

  const commit = (next: string) => {
    setText(next);
    onValueChange?.(parseAmountInput(next));
  };

  return (
    <>
      <input
        {...props}
        ref={ref}
        type="text"
        inputMode={decimals ? "decimal" : "numeric"}
        autoComplete="off"
        title={props.title ?? `Số tiền (${CURRENCY})`}
        disabled={disabled}
        value={display}
        onChange={(event) => {
          const input = event.target;
          const typed = input.value;
          const caret = input.selectionStart ?? typed.length;
          const next = formatAmountInput(typed, decimals);
          const significant = typed.slice(0, caret).replace(/[^\d,]/g, "").length;
          input.value = next;
          const position = caretAfter(next, significant);
          input.setSelectionRange(position, position);
          commit(next);
        }}
        onKeyDown={(event) => {
          // Xóa ngay cạnh dấu chấm tự chèn thì nhảy qua nó để xóa được chữ số.
          const input = event.currentTarget;
          const start = input.selectionStart;
          if (start !== null && start === input.selectionEnd) {
            if (event.key === "Backspace" && input.value[start - 1] === ".") input.setSelectionRange(start - 1, start - 1);
            if (event.key === "Delete" && input.value[start] === ".") input.setSelectionRange(start + 1, start + 1);
          }
          onKeyDown?.(event);
        }}
        onPaste={(event) => {
          onPaste?.(event);
          if (event.defaultPrevented) return;
          const input = event.currentTarget;
          const replacesAll = input.value === "" || (input.selectionStart === 0 && input.selectionEnd === input.value.length);
          if (!replacesAll) return;
          event.preventDefault();
          commit(pastedAmountToInput(event.clipboardData.getData("text"), decimals));
        }}
      />
      {name !== undefined && <input type="hidden" name={name} value={raw} disabled={disabled} />}
    </>
  );
}
