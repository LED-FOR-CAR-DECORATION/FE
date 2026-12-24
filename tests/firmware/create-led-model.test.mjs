import assert from "node:assert/strict";
import { test } from "node:test";
import axios from "axios";
import { inspectFirmwareBinary } from "@/features/firmware/binary";
import { EMPTY_INITIAL_FIRMWARE, initialFirmwareError } from "@/features/firmware/initial-firmware";

// client.ts đọc biến này ngay khi được import.
process.env.NEXT_PUBLIC_API_URL = "https://api.example.test";
const { apiCreateLedModel, formatLedModelError } = await import("@/lib/api/ledModels");

const espImage = () => {
  const bytes = new Uint8Array(512);
  bytes[0] = 0xe9;
  return new File([bytes], "app.bin", { type: "application/octet-stream" });
};

const validDraft = async () => {
  const file = espImage();
  return { file, inspection: await inspectFirmwareBinary(file), version: "1.0.0", changelog: "Bản đầu tiên" };
};

test("thiếu tệp, phiên bản hoặc ghi chú firmware thì chưa được tạo mẫu LED", async () => {
  const draft = await validDraft();
  assert.equal(initialFirmwareError(draft), null);
  assert.match(initialFirmwareError(EMPTY_INITIAL_FIRMWARE), /Chọn tệp firmware/);
  assert.match(initialFirmwareError({ ...draft, inspection: null }), /chưa được kiểm tra xong/);
  assert.match(initialFirmwareError({ ...draft, version: "v1" }), /MAJOR\.MINOR\.PATCH/);
  assert.match(initialFirmwareError({ ...draft, changelog: "   " }), /ghi chú/);
});

test("tệp không phải ảnh ESP32 bị chặn", async () => {
  const file = new File([new Uint8Array(512)], "app.bin");
  const draft = { ...(await validDraft()), file, inspection: await inspectFirmwareBinary(file) };
  assert.match(initialFirmwareError(draft), /0xE9/);
});

test("mẫu LED và firmware được gửi trong cùng một yêu cầu multipart", async (t) => {
  const post = t.mock.method(axios, "post", async () => ({ data: { data: { modelId: 9 } } }));
  const payload = { modelName: "Matrix", stockQuantity: 0, spec: { widthPx: 64, heightPx: 64, attributes: [] } };

  const saved = await apiCreateLedModel(payload, { file: espImage(), version: "1.0.0", changelog: "Bản đầu tiên" });

  assert.equal(saved.modelId, 9);
  assert.equal(post.mock.callCount(), 1);
  const [url, form] = post.mock.calls[0].arguments;
  assert.equal(url, "/api/management/admin/led-models");
  assert.deepEqual([...form.keys()], ["model", "file", "version", "changelog"]);
  assert.equal(form.get("model").type, "application/json");
  assert.deepEqual(JSON.parse(await form.get("model").text()), payload);
  assert.equal(form.get("file").name, "app.bin");
  assert.equal(form.get("version"), "1.0.0");
});

test("lỗi firmware từ máy chủ hiện bằng tiếng Việt", () => {
  const error = { response: { status: 400, data: { code: "INVALID_FIRMWARE_BINARY", message: "x" } } };
  assert.match(formatLedModelError(error), /firmware ESP32 hợp lệ/);
});
