import { useId } from "react";

import { reviewVideoError } from "@/lib/youtube";

interface ReviewVideoFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Ô nhập link YouTube review của sản phẩm LED, không bắt buộc. */
export default function ReviewVideoField({ value, onChange }: ReviewVideoFieldProps) {
  const id = useId();
  const error = reviewVideoError(value);

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-black uppercase text-black">
        Link YouTube review (không bắt buộc)
      </label>
      <input
        id={id}
        type="url"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="https://www.youtube.com/watch?v=..."
        aria-invalid={error !== null}
        aria-describedby={`${id}-hint`}
        className="w-full border-2 border-black bg-white px-3 py-2 text-sm font-semibold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
      />
      <p id={`${id}-hint`} className={`mt-1 text-xs font-medium ${error ? "text-red-700" : "text-black/70"}`}>
        {error ?? "Video hiện ở cuối trang sản phẩm. Để trống thì khung video được ẩn."}
      </p>
    </div>
  );
}
