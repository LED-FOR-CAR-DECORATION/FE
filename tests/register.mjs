// Cho `node --test` chạy thẳng mã TypeScript trong src: hiểu alias `@/` và import không ghi đuôi file.
// Cần Node 22.15 trở lên.
import { existsSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

const SRC = new URL("../src/", import.meta.url).href;

const isFile = (url) => {
  const path = fileURLToPath(url);
  return existsSync(path) && statSync(path).isFile();
};

registerHooks({
  resolve(specifier, context, next) {
    const target = specifier.startsWith("@/")
      ? new URL(specifier.slice(2), SRC).href
      : specifier.startsWith(".") && context.parentURL?.startsWith(SRC)
        ? new URL(specifier, context.parentURL).href
        : null;
    if (target) {
      const url = [target, `${target}.ts`, `${target}/index.ts`].find(isFile);
      if (url) return { url, shortCircuit: true };
    }
    return next(specifier, context);
  },
});
