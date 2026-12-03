import { Eye, EyeOff } from "lucide-react";

export default function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      aria-pressed={shown}
      className="cursor-pointer p-1 text-text-muted transition-colors hover:text-black"
    >
      {shown ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );
}
