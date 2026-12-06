// Mở báo cáo nghiệm thu trong trình duyệt mặc định.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { spawn } from "node:child_process";

const file = resolve("e2e-report/acceptance/index.html");
if (!existsSync(file)) {
  console.error("Chưa có báo cáo. Chạy `npm run e2e` trước.");
  process.exit(1);
}
const [command, args] =
  process.platform === "win32" ? ["cmd", ["/c", "start", "", file]] : process.platform === "darwin" ? ["open", [file]] : ["xdg-open", [file]];
spawn(command, args, { stdio: "ignore", detached: true }).unref();
console.log(file);
