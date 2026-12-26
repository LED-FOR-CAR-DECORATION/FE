export interface ManagedUserQuery {
  page: number;
  size: number;
  search?: string;
  role?: string;
  active?: boolean;
}

export interface ManagedUser {
  accountId: number;
  /** Mã hồ sơ nhân viên dùng để phân công, khác mã tài khoản. */
  employeeId?: number;
  name: string | null;
  email: string;
  phone: string | null;
  avatar: string | null;
  role: string;
  status: string;
  active: boolean;
}

export interface ManagedUserList {
  items: ManagedUser[];
  meta: {
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

export const INTERNAL_ROLES = ["STAFF", "MANAGER", "DESIGNER"] as const;
export type InternalRole = (typeof INTERNAL_ROLES)[number];

export interface ManagedUserDetail {
  accountId: number;
  name: string | null;
  email: string;
  phone: string | null;
  avatar: string | null;
  role: string;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
  lockout: {
    locked: boolean;
    lockoutUntil: string | null;
    failedAttempts: number;
  };
}

export interface CreateInternalUserPayload {
  email: string;
  fullName: string;
  role: InternalRole;
  phone: string;
}

export const ASSIGNABLE_ROLES = [...INTERNAL_ROLES, "ADMIN"] as const;

/** Khớp enum UserDeletionReason của backend. */
export const DEACTIVATION_REASONS = [
  { value: "DUPLICATE_ACCOUNT", label: "Trùng tài khoản" },
  { value: "POLICY_VIOLATION", label: "Vi phạm chính sách" },
  { value: "USER_REQUEST", label: "Người dùng yêu cầu" },
  { value: "ADMINISTRATIVE", label: "Lý do hành chính" },
  { value: "OTHER", label: "Khác" },
] as const;
export type DeactivationReason = (typeof DEACTIVATION_REASONS)[number]["value"];

/** PUT chỉ đổi các trường được gửi; cần ít nhất một trường. */
export interface UpdateManagedUserPayload {
  name?: string;
  phone?: string;
  role?: string;
  locked?: boolean;
}
