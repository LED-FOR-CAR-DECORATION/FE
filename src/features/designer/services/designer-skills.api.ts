import { request } from "@/api_client/core/request";
import { OpenAPI } from "@/lib/api/client";

const endpoint = "/api/management/designer/skills";

/** Giới hạn của BE: tối đa 20 kỹ năng mỗi designer, mỗi tên tối đa 50 ký tự. */
export const MAX_DESIGNER_SKILLS = 20;
export const MAX_SKILL_NAME_LENGTH = 50;

export type DesignerSkill = { skillId: number; name: string; createdAt?: string | null };

export function listMySkills() {
  return request<{ data: DesignerSkill[] }>(OpenAPI, { method: "GET", url: endpoint });
}

export function addMySkill(name: string) {
  return request<{ data: DesignerSkill }>(OpenAPI, {
    method: "POST", url: endpoint, mediaType: "application/json", body: { name },
  });
}

export function deleteMySkill(skillId: number) {
  return request<void>(OpenAPI, { method: "DELETE", url: endpoint + "/{skillId}", path: { skillId } });
}
