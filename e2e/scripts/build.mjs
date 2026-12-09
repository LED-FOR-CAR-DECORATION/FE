// Build bản production để test chạy trên đúng thứ sẽ được deploy. API trỏ về server dev; luồng đăng nhập và sau đăng
// nhập được giả lập ở mức trình duyệt nên không phụ thuộc server.
import { spawnSync } from "node:child_process";

if (process.env.E2E_SKIP_BUILD === "1") {
  console.log("E2E_SKIP_BUILD=1: dùng bản build có sẵn.");
  process.exit(0);
}

const result = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, NEXT_PUBLIC_API_URL: process.env.E2E_API ?? "https://dev-api.lumintra.shop" },
});
process.exit(result.status ?? 1);
