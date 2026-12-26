import { request } from "@/api_client/core/request";
import { OpenAPI } from "@/lib/api/client";
import { fromAllocation, type PointAllocation } from "../skillPoints";

const base = "/api/management";
const catalogue = base + "/design-criteria";
const json = "application/json";

/** Giới hạn của BE. */
export const MAX_CRITERION_NAME_LENGTH = 50;
export const MAX_ASSIGNMENT_CRITERIA = 20;

export type DesignCriterion = { criterionId: number; name: string };

/** Tiêu chí họa sĩ đã cộng điểm. */
export type DesignerCriterion = DesignCriterion & { points: number };

export type DesignerSkills = {
  /** 10 điểm ban đầu, thêm 1 cho mỗi yêu cầu thiết kế hoàn tất. */
  totalPoints: number;
  remainingPoints: number;
  completedCommissions: number;
  criteria: DesignerCriterion[];
};

/** Danh sách tiêu chí dùng chung do quản lý đặt. */
export function listDesignCriteria() {
  return request<{ data: DesignCriterion[] }>(OpenAPI, { method: "GET", url: catalogue });
}

export function createDesignCriterion(name: string) {
  return request<{ data: DesignCriterion }>(OpenAPI, { method: "POST", url: catalogue, mediaType: json, body: { name } });
}

export function renameDesignCriterion(criterionId: number, name: string) {
  return request<{ data: DesignCriterion }>(OpenAPI, {
    method: "PUT", url: catalogue + "/{criterionId}", path: { criterionId }, mediaType: json, body: { name },
  });
}

export function deleteDesignCriterion(criterionId: number) {
  return request<void>(OpenAPI, { method: "DELETE", url: catalogue + "/{criterionId}", path: { criterionId } });
}

/** Điểm kỹ năng của chính designer đang đăng nhập. */
export function getMySkills() {
  return request<{ data: DesignerSkills }>(OpenAPI, { method: "GET", url: base + "/designer/criteria" });
}

export function saveMySkills(points: PointAllocation) {
  return request<{ data: DesignerSkills }>(OpenAPI, {
    method: "PUT", url: base + "/designer/criteria", mediaType: json, body: { criteria: fromAllocation(points) },
  });
}

/** Quản lý chia điểm kỹ năng cho một họa sĩ. */
export function saveDesignerSkills(designerId: number, points: PointAllocation) {
  return request<{ data: DesignerSkills }>(OpenAPI, {
    method: "PUT", url: base + "/designers/{designerId}/criteria", path: { designerId }, mediaType: json, body: { criteria: fromAllocation(points) },
  });
}
