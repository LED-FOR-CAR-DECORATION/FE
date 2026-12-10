// Quy tắc ảnh đại diện và ảnh bìa gửi lên PUT /api/users/me và /api/users/me/cover.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

const { AVATAR_URL_MAX_LENGTH, isValidAvatarUrl, avatarForUpdate, profileImageFileName } = await import("@/features/profile/avatarUrl");

describe("đường dẫn ảnh đại diện", () => {
  it("chấp nhận URL http(s) không quá 255 ký tự", () => {
    assert.equal(isValidAvatarUrl("https://cdn.example.com/a.png"), true);
    assert.equal(isValidAvatarUrl("http://example.com/a.png"), true);
    assert.equal(isValidAvatarUrl(`https://x.vn/${"a".repeat(AVATAR_URL_MAX_LENGTH - 13)}`), true);
  });

  it("từ chối URL sai định dạng hoặc quá dài", () => {
    assert.equal(isValidAvatarUrl("ftp://example.com/a.png"), false);
    assert.equal(isValidAvatarUrl("example.com/a.png"), false);
    assert.equal(isValidAvatarUrl("https://example.com/a b.png"), false);
    assert.equal(isValidAvatarUrl(`https://x.vn/${"a".repeat(AVATAR_URL_MAX_LENGTH)}`), false);
  });
});

describe("avatar gửi khi cập nhật hồ sơ", () => {
  it("dùng avatar mới người dùng nhập, đã cắt khoảng trắng", () => {
    assert.equal(avatarForUpdate("  https://x.vn/new.png ", "https://x.vn/old.png"), "https://x.vn/new.png");
  });

  it("chuỗi rỗng hoặc null là xóa avatar", () => {
    assert.equal(avatarForUpdate("", "https://x.vn/old.png"), null);
    assert.equal(avatarForUpdate("   ", "https://x.vn/old.png"), null);
    assert.equal(avatarForUpdate(null, "https://x.vn/old.png"), null);
  });

  it("không đổi avatar thì giữ avatar đang lưu, bỏ avatar lưu sai định dạng", () => {
    assert.equal(avatarForUpdate(undefined, "https://x.vn/old.png"), "https://x.vn/old.png");
    assert.equal(avatarForUpdate(undefined, "data:image/png;base64,abc"), null);
    assert.equal(avatarForUpdate(undefined, undefined), null);
  });
});

describe("tên tệp khi tải ảnh hồ sơ lên", () => {
  it("đặt tên ngắn theo loại ảnh và định dạng thật của tệp", () => {
    assert.equal(profileImageFileName("avatar", { name: "IMG_2024 chân dung rất dài.JPEG", type: "image/jpeg" }), "avatar.jpg");
    assert.equal(profileImageFileName("cover", { name: "bia.webp", type: "image/webp" }), "cover.webp");
  });

  it("không có MIME thì lấy theo đuôi tệp, không đoán được thì dùng png", () => {
    assert.equal(profileImageFileName("avatar", { name: "a.GIF", type: "" }), "avatar.gif");
    assert.equal(profileImageFileName("cover", { name: "a.jpeg", type: "" }), "cover.jpg");
    assert.equal(profileImageFileName("cover", { name: "khong-duoi", type: "" }), "cover.png");
  });

  it("URL công khai dựng từ tên này vẫn dưới giới hạn 255 ký tự", () => {
    const url = `https://storage.googleapis.com/lumintra-public-bucket/users/123456789/cover/${crypto.randomUUID()}-${profileImageFileName("cover", { name: "x".repeat(300) + ".png", type: "image/png" })}`;
    assert.equal(isValidAvatarUrl(url), true);
  });
});
