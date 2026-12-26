import { AlertCircle, Check } from "lucide-react";

export type Message = { text: string; error: boolean } | null;

export default function AuthMessage({ message }: { message: Message }) {
  if (!message) return null;
  return (
    <p
      role={message.error ? "alert" : "status"}
      className={`flex items-start gap-2 border-2 p-2.5 text-xs font-bold ${
        message.error ? "border-red-500 bg-red-50 text-red-800" : "border-green-600 bg-green-50 text-green-800"
      }`}
    >
      {message.error ? <AlertCircle size={15} className="mt-0.5 shrink-0" /> : <Check size={15} className="mt-0.5 shrink-0" />}
      <span>{message.text}</span>
    </p>
  );
}
