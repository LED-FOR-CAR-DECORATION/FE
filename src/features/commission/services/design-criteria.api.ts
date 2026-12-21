import { request } from "@/api_client/core/request";
import { OpenAPI } from "@/lib/api/client";

const base = "/api/management";
const catalogue = base + "/design-criteria";
const json = "application/json";

/** Giới hạn của BE. */
export const MAX_CRITERION_NAME_LENGTH = 50;
export const MAX_ASSIGNMENT_CRITERIA = 20;

export type DesignCriterion = { criterionId: number; name: string };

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

/** Tiêu chí của chính designer đang đăng nhập. */
export function listMyCriteria() {
  return request<{ data: DesignCriterion[] }>(OpenAPI, { method: "GET", url: base + "/designer/criteria" });
}

export function saveMyCriteria(criterionIds: number[]) {
  return request<{ data: DesignCriterion[] }>(OpenAPI, {
    method: "PUT", url: base + "/designer/criteria", mediaType: json, body: { criterionIds },
  });
}

/** Quản lý đặt tiêu chí cho một họa sĩ. */
export function saveDesignerCriteria(designerId: number, criterionIds: number[]) {
  return request<{ data: DesignCriterion[] }>(OpenAPI, {
    method: "PUT", url: base + "/designers/{designerId}/criteria", path: { designerId }, mediaType: json, body: { criterionIds },
  });
}
