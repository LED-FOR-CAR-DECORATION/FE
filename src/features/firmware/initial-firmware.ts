import { CHANGELOG_MAX, SEMVER_PATTERN, type BinaryInspection } from "./binary";

/** Firmware đầu tiên của một mẫu LED mới: backend không cho tạo mẫu nếu thiếu. */
export interface InitialFirmwareDraft {
  file: File | null;
  inspection: BinaryInspection | null;
  version: string;
  changelog: string;
}

export const EMPTY_INITIAL_FIRMWARE: InitialFirmwareDraft = {
  file: null,
  inspection: null,
  version: "1.0.0",
  changelog: "",
};

/** Lỗi đầu tiên cần sửa trước khi tạo mẫu LED, hoặc null khi firmware đã đủ. */
export function initialFirmwareError(draft: InitialFirmwareDraft): string | null {
  if (!draft.file) return "Chọn tệp firmware .bin cho mẫu LED mới.";
  if (!draft.inspection) return "Tệp firmware chưa được kiểm tra xong. Vui lòng đợi hoặc chọn lại tệp.";
  if (!draft.inspection.ok) return `Tệp firmware chưa hợp lệ: ${draft.inspection.problems.join(" ")}`;
  if (!SEMVER_PATTERN.test(draft.version.trim())) {
    return "Phiên bản firmware phải theo dạng MAJOR.MINOR.PATCH, ví dụ 1.0.0.";
  }
  if (!draft.changelog.trim()) return "Nhập ghi chú cho bản firmware đầu tiên.";
  if (draft.changelog.trim().length > CHANGELOG_MAX) return `Ghi chú firmware tối đa ${CHANGELOG_MAX} ký tự.`;
  return null;
}
