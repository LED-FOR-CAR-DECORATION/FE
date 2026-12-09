import { execSync } from "node:child_process";
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { FullConfig, FullResult, Reporter, TestCase, TestResult } from "@playwright/test/reporter";

interface StepShot {
  title: string;
  passed: boolean;
  image?: string;
  error?: string;
}

interface Run {
  project: string;
  status: TestResult["status"] | "skipped";
  durationMs: number;
  steps: StepShot[];
  failureImage?: string;
  error?: string;
  skipReason?: string;
}

interface Flow {
  group: string;
  title: string;
  runs: Map<string, Run>;
}

const PROJECT_LABEL: Record<string, string> = { desktop: "Máy tính 1366×768", mobile: "Điện thoại 390×844" };

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const stripAnsi = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, "");
const slug = (text: string) => text.replace(/đ/g, "d").replace(/Đ/g, "D").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

/**
 * Báo cáo nghiệm thu: gom theo luồng, mỗi bước một ảnh, máy tính và điện thoại cạnh nhau.
 * Ảnh do hàm `step` trong e2e/support/test.ts gắn vào, tên dạng "01 · Tên bước".
 */
export default class AcceptanceReporter implements Reporter {
  private flows = new Map<string, Flow>();
  private outputDir = "";
  private startedAt = new Date();
  private baseURL = "";

  constructor(options: { outputDir?: string } = {}) {
    this.outputDir = resolve(options.outputDir ?? "e2e-report/acceptance");
  }

  onBegin(config: FullConfig) {
    rmSync(this.outputDir, { recursive: true, force: true });
    mkdirSync(join(this.outputDir, "img"), { recursive: true });
    this.baseURL = config.projects[0]?.use.baseURL ?? "";
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const project = test.parent.project()?.name ?? "default";
    const group = test.parent.title || "Khác";
    const key = `${group}::${test.title}`;
    const flow = this.flows.get(key) ?? { group, title: test.title, runs: new Map<string, Run>() };
    this.flows.set(key, flow);

    const failedSteps = new Set(result.steps.filter((s) => s.category === "test.step" && s.error).map((s) => s.title));
    const folder = join(this.outputDir, "img", project);
    mkdirSync(folder, { recursive: true });
    let counter = 0;
    const save = (name: string, attachment: TestResult["attachments"][number]): string | undefined => {
      const file = `${slug(test.title)}-${String(++counter).padStart(2, "0")}-${slug(name.replace(/^\d+ · /, ""))}.png`;
      const target = join(folder, file);
      if (attachment.path) copyFileSync(attachment.path, target);
      else if (attachment.body) writeFileSync(target, attachment.body);
      else return undefined;
      return `img/${project}/${file}`;
    };

    const steps: StepShot[] = result.attachments
      .filter((a) => a.contentType === "image/png" && /^\d+ · /.test(a.name))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((a) => {
        const title = a.name.replace(/^\d+ · /, "");
        return { title, passed: !failedSteps.has(title), image: save(a.name, a) };
      });

    const failureShot = result.attachments.find((a) => a.name === "screenshot" && a.contentType === "image/png");
    const skipped = result.status === "skipped";
    const skipReason = test.annotations.find((a) => a.type === "skip")?.description;
    flow.runs.set(project, {
      project,
      status: skipped ? "skipped" : result.status,
      durationMs: result.duration,
      steps,
      failureImage: failureShot ? save("loi", failureShot) : undefined,
      error: result.error ? stripAnsi(result.error.message ?? "").split("\n").slice(0, 8).join("\n") : undefined,
      skipReason,
    });
  }

  onEnd(result: FullResult) {
    const flows = [...this.flows.values()].sort((a, b) => a.title.localeCompare(b.title, "vi", { numeric: true }));
    const runs = flows.flatMap((flow) => [...flow.runs.values()]);
    const count = (predicate: (run: Run) => boolean) => runs.filter(predicate).length;
    const passed = count((r) => r.status === "passed");
    const failed = count((r) => r.status === "failed" || r.status === "timedOut");
    const skipped = count((r) => r.status === "skipped");
    const screenshots = runs.reduce((total, run) => total + run.steps.length, 0);

    const git = (command: string) => {
      try {
        return execSync(command, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
      } catch {
        return "không rõ";
      }
    };

    const groups = [...new Set(flows.map((flow) => flow.group))];
    const projects = ["desktop", "mobile"];
    const renderRun = (run: Run | undefined, stepIndex: number) => {
      const step = run?.steps[stepIndex];
      if (!run) return "<td class='empty'>không chạy</td>";
      if (!step) return "<td class='empty'>—</td>";
      const image = step.image ? `<a href="${step.image}" target="_blank"><img loading="lazy" src="${step.image}" alt="${escape(step.title)}"></a>` : "";
      return `<td class="${step.passed ? "pass" : "fail"}">${image}</td>`;
    };

    const renderFlow = (flow: Flow) => {
      const byProject = projects.map((p) => flow.runs.get(p));
      const stepCount = Math.max(0, ...byProject.map((run) => run?.steps.length ?? 0));
      const titles = Array.from({ length: stepCount }, (_, index) => byProject.find((run) => run?.steps[index])?.steps[index]?.title ?? "");
      const chips = projects
        .map((p) => {
          const run = flow.runs.get(p);
          const state = !run ? "skipped" : run.status === "passed" ? "passed" : run.status === "skipped" ? "skipped" : "failed";
          const label = !run ? "không chạy" : state === "passed" ? "Đạt" : state === "skipped" ? "Bỏ qua" : "Lỗi";
          return `<span class="chip ${state}">${escape(PROJECT_LABEL[p] ?? p)}: ${label}</span>`;
        })
        .join("");
      const problems = byProject
        .filter((run): run is Run => Boolean(run))
        .map((run) => {
          if (run.status === "skipped") return run.skipReason ? `<p class="note">${escape(PROJECT_LABEL[run.project] ?? run.project)}: ${escape(run.skipReason)}</p>` : "";
          if (!run.error) return "";
          const shot = run.failureImage ? `<a href="${run.failureImage}" target="_blank"><img class="failshot" loading="lazy" src="${run.failureImage}" alt="Ảnh lúc lỗi"></a>` : "";
          return `<div class="problem"><b>${escape(PROJECT_LABEL[run.project] ?? run.project)}</b><pre>${escape(run.error)}</pre>${shot}</div>`;
        })
        .join("");
      const rows = titles
        .map((title, index) => `<tr><th scope="row">${index + 1}. ${escape(title)}</th>${byProject.map((run) => renderRun(run, index)).join("")}</tr>`)
        .join("");
      return `<article class="flow"><h3>${escape(flow.title)}</h3><div class="chips">${chips}</div>${problems}${
        rows ? `<table><thead><tr><th>Bước</th>${projects.map((p) => `<th>${escape(PROJECT_LABEL[p] ?? p)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>` : ""
      }</article>`;
    };

    const body = groups
      .map((group) => `<section><h2>${escape(group)}</h2>${flows.filter((flow) => flow.group === group).map(renderFlow).join("")}</section>`)
      .join("");

    const verdict = failed > 0 ? `<b class="bad">CÓ ${failed} LUỒNG LỖI</b>` : `<b class="good">TẤT CẢ ĐẠT</b>`;
    const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Báo cáo nghiệm thu giao diện</title>
<style>
:root{color-scheme:light dark;--ink:#111;--bg:#f7fbf8;--card:#fff;--line:#111;--muted:#555;--ok:#15803d;--bad:#b91c1c;--warn:#a16207}
@media(prefers-color-scheme:dark){:root{--ink:#eee;--bg:#101712;--card:#18211b;--line:#89c89b;--muted:#aab;}}
*{box-sizing:border-box}body{margin:0;font:14px/1.5 system-ui,"Segoe UI",sans-serif;background:var(--bg);color:var(--ink)}
main{max-width:1280px;margin:0 auto;padding:20px 16px 60px}
h1{font-size:24px;margin:0 0 4px}h2{margin:32px 0 10px;padding-bottom:6px;border-bottom:2px solid var(--line);font-size:18px}h3{margin:0 0 8px;font-size:15px}
.meta{color:var(--muted);margin:0 0 14px}.summary{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}
.summary div{border:2px solid var(--line);background:var(--card);padding:8px 14px;box-shadow:3px 3px 0 var(--line)}.summary b{display:block;font-size:20px}
.good{color:var(--ok)}.bad{color:var(--bad)}
.flow{border:2px solid var(--line);background:var(--card);box-shadow:4px 4px 0 var(--line);padding:12px;margin:14px 0}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.chip{border:2px solid var(--line);padding:1px 8px;font-size:12px;font-weight:700}
.chip.passed{background:#bbf7d0;color:#14532d}.chip.failed{background:#fecaca;color:#7f1d1d}.chip.skipped{background:#fef08a;color:#713f12}
table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid color-mix(in srgb,var(--line) 30%,transparent);padding:6px;vertical-align:top}
thead th{background:color-mix(in srgb,var(--line) 12%,transparent);text-align:left}tbody th{width:22%;text-align:left;font-weight:600}
td img{display:block;width:100%;height:auto;border:1px solid color-mix(in srgb,var(--line) 40%,transparent)}td.fail img{outline:3px solid var(--bad)}td.empty{color:var(--muted);text-align:center}
.problem{margin:8px 0;padding:8px;border-left:4px solid var(--bad);background:color-mix(in srgb,var(--bad) 8%,transparent)}.problem pre{white-space:pre-wrap;margin:6px 0;font-size:12px}
.failshot{max-width:520px;border:2px solid var(--bad)}.note{margin:4px 0;color:var(--warn)}
.sign{margin-top:36px;border:2px solid var(--line);background:var(--card);padding:14px}.sign table td{height:56px}
@media(max-width:760px){tbody th{width:30%}.summary div{flex:1 1 40%}}
</style></head><body><main>
<h1>Báo cáo nghiệm thu giao diện</h1>
<p class="meta">Chạy lúc ${escape(this.startedAt.toLocaleString("vi-VN"))} · nhánh ${escape(git("git rev-parse --abbrev-ref HEAD"))} · commit ${escape(git("git rev-parse --short HEAD"))} · web ${escape(this.baseURL)} · API ${escape(process.env.E2E_API ?? "https://dev-api.lumintra.shop")} (đăng nhập và sau đăng nhập dùng API giả lập, trang công khai dùng dữ liệu thật)</p>
<div class="summary"><div>${verdict}Kết luận</div><div><b>${flows.length}</b>luồng</div><div><b class="good">${passed}</b>lần chạy đạt</div><div><b class="bad">${failed}</b>lần chạy lỗi</div><div><b>${skipped}</b>bỏ qua</div><div><b>${screenshots}</b>ảnh chụp</div></div>
${body}
<section class="sign"><h2>Ký nghiệm thu</h2><table><thead><tr><th>Người nghiệm thu</th><th>Ngày</th><th>Kết luận</th><th>Chữ ký</th></tr></thead><tbody><tr><td></td><td></td><td></td><td></td></tr></tbody></table></section>
</main></body></html>`;
    writeFileSync(join(this.outputDir, "index.html"), html);
    writeFileSync(
      join(this.outputDir, "summary.json"),
      JSON.stringify({ status: result.status, flows: flows.length, passed, failed, skipped, screenshots }, null, 2),
    );
    console.log(`\nBáo cáo nghiệm thu: ${join(this.outputDir, "index.html")}`);
  }
}
