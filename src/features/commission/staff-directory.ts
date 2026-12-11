import type { ManagedUserList } from "@/features/managed-users/types";

export function commissionStaffOptions(users: ManagedUserList["items"], currentStaffId?: number | null) {
  return users.filter((user) => user.role === "STAFF" && user.active && user.status === "ACTIVE" &&
    Number.isSafeInteger(user.employeeId) && user.employeeId! > 0 && user.employeeId !== currentStaffId)
    .map((user) => ({ employeeId: user.employeeId!, name: user.name?.trim() || user.email, email: user.email }));
}

export type CommissionStaffOption = ReturnType<typeof commissionStaffOptions>[number];
