import assert from "node:assert/strict";
import { test } from "node:test";

import { ledStockInSampleRows } from "@/lib/excel/ledInstanceExcel";

const now = new Date("2026-12-25T03:00:00Z");

test("dòng mẫu nêu đúng kích thước mẫu LED, ngày sản xuất đã qua", () => {
  const [first, second] = ledStockInSampleRows("Tấm LED Lumintra 64x32 Gọn Nhẹ", now);
  assert.equal(first[0], "LMT-64X32-20261224-0001");
  assert.equal(second[0], "LMT-64X32-20261224-0002");
  assert.equal(first[2], "2026-12-24T08:00:00Z");
  assert.equal(ledStockInSampleRows(undefined, now)[0][0], "LMT-LED-20261224-0001");
});

test("MAC mẫu đúng định dạng và khác nhau", () => {
  for (let i = 0; i < 200; i += 1) {
    const [first, second] = ledStockInSampleRows("Tấm LED 64x64", now);
    assert.match(first[1], /^D4:8A:FC(:[0-9A-F]{2}){3}$/);
    assert.match(second[1], /^D4:8A:FC(:[0-9A-F]{2}){3}$/);
    assert.notEqual(first[1], second[1]);
  }
});
