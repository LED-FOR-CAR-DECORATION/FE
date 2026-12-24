import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import sharp from "sharp";

import { GET } from "@/app/character-images/[...path]/route";
import { characterImageSource, storeImageUrl } from "@/lib/characterImage";

const CDN = "https://cdn.lumintra.shop/characters/";
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const get = (path) => GET(new Request(`https://lumintra.test/character-images/${path}`));

test("ảnh nhân vật đi qua đường dẫn WebP và trỏ đúng ảnh gốc", () => {
  for (const name of ["seed/GIF.gif", "seed/Haiku%20Day.gif", "users/9/a.PNG", "seed/%C4%90%C3%8AM.jpg"]) {
    const shown = storeImageUrl(CDN + name);
    assert.equal(shown, `/character-images/${name}.webp`);
    assert.equal(characterImageSource(shown)?.href, CDN + name);
  }
});

test("ảnh khác giữ nguyên", () => {
  for (const url of ["https://cdn.lumintra.shop/store/led.png", "/images/led.png", "blob:abc"]) {
    assert.equal(storeImageUrl(url), url);
  }
  assert.equal(storeImageUrl(null), undefined);
  assert.equal(storeImageUrl(undefined), undefined);
});

test("không lấy được tệp ngoài thư mục ảnh nhân vật", async () => {
  globalThis.fetch = () => assert.fail("không được tải tệp này");
  for (const path of ["%2e%2e/store/led.png.webp", "seed/%2E%2E/%2E%2E/private.png.webp", "seed/animation.bin.webp", "seed/GIF.gif"]) {
    assert.equal((await get(path)).status, 404, path);
  }
});

test("GIF động thành WebP động, đủ khung hình, tên lưu là .webp", async () => {
  const frame = (color) => sharp({ create: { width: 8, height: 8, channels: 3, background: color } }).png().toBuffer();
  const gif = await sharp(await Promise.all(["red", "green", "blue"].map(frame)), { join: { animated: true } }).gif().toBuffer();
  let requested;
  globalThis.fetch = async (url) => {
    requested = String(url);
    return new Response(gif, { headers: { "content-type": "image/gif" } });
  };

  const response = await get("seed/Haiku%20Day.gif.webp");

  assert.equal(requested, `${CDN}seed/Haiku%20Day.gif`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/webp");
  assert.match(response.headers.get("content-disposition"), /filename\*=UTF-8''Haiku%20Day\.webp$/);
  const meta = await sharp(Buffer.from(await response.arrayBuffer()), { animated: true }).metadata();
  assert.equal(meta.format, "webp");
  assert.equal(meta.pages, 3);
});

test("ảnh gốc lỗi thì báo lỗi, không trả về ảnh gốc", async (t) => {
  t.mock.method(console, "error", () => {});
  globalThis.fetch = async () => new Response("not an image");
  assert.equal((await get("seed/a.png.webp")).status, 502);
  globalThis.fetch = async () => new Response(null, { status: 404 });
  assert.equal((await get("seed/a.png.webp")).status, 404);
  globalThis.fetch = async () => { throw new Error("mất mạng"); };
  assert.equal((await get("seed/a.png.webp")).status, 502);
});
