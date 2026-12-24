import sharp from "sharp";

import { characterImageSource } from "@/lib/characterImage";

const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
const SOURCE_TIMEOUT_MS = 10_000;

const failure = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

/** Phát ảnh nhân vật dưới dạng WebP, giữ đủ khung hình của GIF. Không bao giờ trả về ảnh gốc. */
export async function GET(request: Request) {
  const source = characterImageSource(new URL(request.url).pathname);
  if (!source) return failure(404);

  try {
    const original = await fetch(source, { redirect: "error", signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS) });
    if (!original.ok) return failure(original.status === 404 ? 404 : 502);
    if (Number(original.headers.get("content-length")) > MAX_SOURCE_BYTES) return failure(502);

    const webp = await sharp(await original.arrayBuffer(), { animated: true })
      .webp({ quality: 90, smartSubsample: true, effort: 2 })
      .toBuffer();

    return new Response(new Uint8Array(webp), {
      headers: {
        "Content-Type": "image/webp",
        "Content-Disposition": `inline; filename="character.webp"; filename*=UTF-8''${webpName(source)}`,
        "Cache-Control": "public, max-age=86400, s-maxage=604800",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Không đổi được ảnh nhân vật sang WebP", source.pathname, error);
    return failure(502);
  }
}

/** Tên gợi ý khi lưu, đã mã hóa sẵn trong URL: `Haiku%20Day.gif` → `Haiku%20Day.webp`. */
function webpName(source: URL): string {
  const name = source.pathname.split("/").at(-1) ?? "character";
  return name.replace(/\.[^.]+$/, ".webp").replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}
