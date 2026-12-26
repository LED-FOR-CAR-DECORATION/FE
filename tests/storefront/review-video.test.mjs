import assert from "node:assert/strict";
import { test } from "node:test";

import { reviewVideoError, reviewVideoUpdate, youtubeVideoId } from "@/lib/youtube";

test("lấy đúng mã video từ các dạng link YouTube", () => {
  for (const link of [
    "https://www.youtube.com/watch?v=3AVt0jK6KXk",
    "https://www.youtube.com/watch?list=abc&v=3AVt0jK6KXk&t=12s",
    "https://m.youtube.com/watch?v=3AVt0jK6KXk",
    " https://youtu.be/3AVt0jK6KXk?si=abc ",
    "https://www.youtube.com/shorts/3AVt0jK6KXk",
  ]) {
    assert.equal(youtubeVideoId(link), "3AVt0jK6KXk", link);
    assert.equal(reviewVideoError(link), null, link);
  }
});

test("từ chối link không phải video YouTube", () => {
  for (const link of [
    "https://vimeo.com/123456789",
    "https://youtube.com.evil.example/watch?v=3AVt0jK6KXk",
    "https://www.youtube.com/@lumintra",
    "javascript:alert(1)",
  ]) {
    assert.equal(youtubeVideoId(link), null, link);
    assert.ok(reviewVideoError(link), link);
  }
});

test("không có link thì không báo lỗi và không có video", () => {
  assert.equal(reviewVideoError("  "), null);
  assert.equal(youtubeVideoId(null), null);
  assert.equal(youtubeVideoId(undefined), null);
});

test("chỉ gửi link khi quản lý đã đổi, chuỗi rỗng để xóa", () => {
  const link = "https://www.youtube.com/watch?v=3AVt0jK6KXk";
  assert.equal(reviewVideoUpdate(link, link), undefined);
  assert.equal(reviewVideoUpdate("", ""), undefined);
  assert.equal(reviewVideoUpdate("", link), "");
  assert.equal(reviewVideoUpdate(` ${link} `, ""), link);
});
