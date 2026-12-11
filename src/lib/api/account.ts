import { OpenAPI } from "@/api_client";
import { request } from "@/api_client/core/request";
import { toAuthError } from "@/features/auth/authErrors";
import "./client";

export interface SignInMethods {
  hasPassword: boolean;
  googleLinked: boolean;
}

async function call(method: "GET" | "PUT" | "DELETE", url: string, body?: unknown): Promise<SignInMethods> {
  try {
    const response = await request<{ data?: SignInMethods }>(OpenAPI, { method, url, body });
    if (!response.data) throw new Error("Phản hồi không có dữ liệu cách đăng nhập.");
    return response.data;
  } catch (error) {
    throw toAuthError(error, "Không thực hiện được. Vui lòng thử lại.");
  }
}

export const fetchSignInMethods = () => call("GET", "/api/users/me/sign-in-methods");
export const linkGoogleAccount = (idToken: string) => call("PUT", "/api/users/me/google-link", { idToken });
export const unlinkGoogleAccount = () => call("DELETE", "/api/users/me/google-link");
