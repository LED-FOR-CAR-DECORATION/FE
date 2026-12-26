import { Check, Circle } from "lucide-react";
import { PASSWORD_RULES } from "../passwordRules";

/** Điều kiện mật khẩu, đổi trạng thái khi gõ. */
export default function PasswordChecklist({ password, className = "" }: { password: string; className?: string }) {
  return (
    <ul aria-label="Điều kiện mật khẩu" className={`grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] sm:grid-cols-3 ${className}`}>
      {PASSWORD_RULES.map((rule) => {
        const passed = rule.test(password);
        return (
          <li key={rule.id} className={`flex items-center gap-1.5 ${passed ? "font-bold text-green-700" : "text-text-muted"}`}>
            {passed ? <Check size={11} /> : <Circle size={9} />}
            {rule.label}
            <span className="sr-only">{passed ? "(đạt)" : "(chưa đạt)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
