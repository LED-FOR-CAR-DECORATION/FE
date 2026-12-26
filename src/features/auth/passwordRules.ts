// Khớp quy tắc backend (RegisterRequest và ResetPasswordRequest): 8-72 ký tự, có chữ hoa, chữ thường, chữ số,
// ký tự đặc biệt, và chỉ gồm chữ không dấu, chữ số, @$!%*?& (không khoảng trắng).

export const PASSWORD_RULES: ReadonlyArray<{ id: string; label: string; test: (value: string) => boolean }> = [
  { id: "length", label: "8–72 ký tự", test: (value) => value.length >= 8 && value.length <= 72 },
  { id: "upper", label: "Có chữ hoa", test: (value) => /[A-Z]/.test(value) },
  { id: "lower", label: "Có chữ thường", test: (value) => /[a-z]/.test(value) },
  { id: "digit", label: "Có chữ số", test: (value) => /\d/.test(value) },
  { id: "special", label: "Ký tự @$!%*?&", test: (value) => /[@$!%*?&]/.test(value) },
  { id: "charset", label: "Không dấu, không cách", test: (value) => /^[A-Za-z\d@$!%*?&]+$/.test(value) },
];

export const PASSWORD_HINT =
  "8–72 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt (@$!%*?&); chỉ dùng chữ không dấu, không khoảng trắng.";

export const isStrongPassword = (value: string) => PASSWORD_RULES.every((rule) => rule.test(value));

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
