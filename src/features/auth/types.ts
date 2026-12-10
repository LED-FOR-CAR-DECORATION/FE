export type UserRole = "CUSTOMER" | "DESIGNER" | "STAFF" | "MANAGER" | "ADMIN";

export interface AuthUser {
  userId: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  avatarUrl?: string;
  /** Ảnh bìa hồ sơ (PUT /api/users/me/cover). */
  coverUrl?: string;
  role: UserRole;
  /** Cách đăng nhập của phiên hiện tại. Phiên đăng nhập bằng Google không được đổi hoặc đặt mật khẩu. */
  loginMethod?: "password" | "google";
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}