import { EMAIL_PATTERN, isStrongPassword } from "./passwordRules";

export interface LoginErrors {
  email?: string;
  password?: string;
}

export function loginErrors(email: string, password: string): LoginErrors {
  const trimmed = email.trim();
  const errors: LoginErrors = {};
  if (!trimmed) errors.email = "Vui lòng nhập địa chỉ email.";
  else if (!EMAIL_PATTERN.test(trimmed)) errors.email = "Email không đúng định dạng.";
  if (!password) errors.password = "Vui lòng nhập mật khẩu.";
  return errors;
}

export interface RegisterValues {
  email: string;
  password: string;
  confirmPassword: string;
}

/** `submitted`: trước khi bấm Đăng ký chỉ báo hai mật khẩu lệch nhau, chưa báo ô còn trống hay chưa đạt. */
export function registerErrors({ email, password, confirmPassword }: RegisterValues, submitted: boolean) {
  const mismatch = confirmPassword !== "" && confirmPassword !== password;
  return {
    email: submitted && !EMAIL_PATTERN.test(email.trim()) ? "Vui lòng nhập đúng định dạng email." : undefined,
    password: submitted && !isStrongPassword(password) ? "Mật khẩu chưa đạt đủ các điều kiện bên dưới." : undefined,
    confirmPassword: mismatch || (submitted && !confirmPassword) ? "Hai mật khẩu chưa trùng khớp." : undefined,
  };
}

export const isValidRegistration = (values: RegisterValues) =>
  Object.values(registerErrors(values, true)).every((error) => error === undefined);
