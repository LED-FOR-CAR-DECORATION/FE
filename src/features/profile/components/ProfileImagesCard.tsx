"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Camera, ImageIcon, Loader2, Trash2 } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { uploadMediaFile } from "@/lib/api/media";
import { getApiErrorMessage } from "@/lib/api/auth";
import { isValidAvatarUrl, profileImageFileName, type ProfileImageKind } from "../avatarUrl";
import AvatarContent from "./AvatarContent";
import ProfileCover from "./ProfileCover";

const ACCEPT = "image/png,image/jpeg,image/webp,image/gif";
const LABEL: Record<ProfileImageKind, string> = { avatar: "ảnh đại diện", cover: "ảnh bìa" };

const smallBtn =
  "inline-flex cursor-pointer items-center gap-1 border-2 border-black bg-white px-2 py-1 text-[11px] font-black uppercase text-black shadow-[2px_2px_0_0_#000] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black";

/** Ảnh bìa và ảnh đại diện của hồ sơ: chọn tệp là tải lên và lưu ngay. */
export default function ProfileImagesCard() {
  const { user, updateAvatar, updateCover } = useAuth();
  const avatarInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<ProfileImageKind | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const initial = (user?.fullName?.trim() || user?.email || "?").charAt(0).toUpperCase();

  const save = (kind: ProfileImageKind, url: string | null) => (kind === "avatar" ? updateAvatar(url) : updateCover(url));

  async function run(kind: ProfileImageKind, action: () => Promise<void>, done: string) {
    setBusy(kind);
    setMessage(null);
    try {
      await action();
      setMessage({ text: done, error: false });
    } catch (error) {
      setMessage({ text: getApiErrorMessage(error, `Không cập nhật được ${LABEL[kind]}.`), error: true });
    } finally {
      setBusy(null);
    }
  }

  const pick = (kind: ProfileImageKind) => async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    await run(
      kind,
      async () => {
        const named = new File([file], profileImageFileName(kind, file), { type: file.type });
        const { publicUrl } = await uploadMediaFile(named, kind === "avatar" ? "PROFILE_AVATAR" : "PROFILE_COVER");
        if (!isValidAvatarUrl(publicUrl)) throw new Error(`Máy chủ trả về đường dẫn ${LABEL[kind]} không hợp lệ.`);
        await save(kind, publicUrl);
      },
      `Đã cập nhật ${LABEL[kind]}.`,
    );
  };

  const remove = (kind: ProfileImageKind) => run(kind, () => save(kind, null), `Đã xóa ${LABEL[kind]}.`);

  const disabled = busy !== null || !user;

  return (
    <section className="neo-box-no-hover overflow-hidden bg-white" aria-label="Ảnh bìa và ảnh đại diện">
      <div className="mt-scene relative h-28 border-b-2 border-black bg-[repeating-linear-gradient(135deg,#f7fbf8_0_10px,#e6f4ea_10px_20px)]">
        {user?.coverUrl && <ProfileCover src={user.coverUrl} />}
        <div className="absolute right-2 top-2 z-10 flex gap-1.5">
          <button type="button" className={smallBtn} disabled={disabled} onClick={() => coverInput.current?.click()}>
            {busy === "cover" ? <Loader2 size={12} className="animate-spin" aria-hidden="true" /> : <ImageIcon size={12} aria-hidden="true" />}
            {user?.coverUrl ? "Đổi ảnh bìa" : "Thêm ảnh bìa"}
          </button>
          {user?.coverUrl && (
            <button type="button" className={smallBtn} disabled={disabled} onClick={() => remove("cover")} aria-label="Xóa ảnh bìa">
              <Trash2 size={12} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 px-4 pb-3">
        <div className="relative z-10 -mt-9 flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden border-2 border-black bg-primary text-2xl font-black uppercase text-black shadow-[3px_3px_0_0_#000]">
          {busy === "avatar" ? <Loader2 size={20} className="animate-spin" aria-hidden="true" /> : <AvatarContent src={user?.avatarUrl} initial={initial} />}
        </div>
        <div className="flex flex-wrap gap-1.5 pt-2">
          <button type="button" className={smallBtn} disabled={disabled} onClick={() => avatarInput.current?.click()}>
            <Camera size={12} aria-hidden="true" /> {user?.avatarUrl ? "Đổi ảnh đại diện" : "Thêm ảnh đại diện"}
          </button>
          {user?.avatarUrl && (
            <button type="button" className={smallBtn} disabled={disabled} onClick={() => remove("avatar")}>
              <Trash2 size={12} aria-hidden="true" /> Xóa ảnh
            </button>
          )}
        </div>
        <p className="w-full text-[11px] font-medium text-text-muted">PNG, JPG, WEBP hoặc GIF, tối đa 10MB.</p>
        {message && (
          <p
            role={message.error ? "alert" : "status"}
            className={`w-full border-2 border-black px-3 py-1.5 text-xs font-black ${message.error ? "bg-[#fecaca] text-black" : "bg-primary text-black"}`}
          >
            {message.text}
          </p>
        )}
      </div>

      <input ref={avatarInput} type="file" accept={ACCEPT} className="hidden" onChange={pick("avatar")} aria-label="Chọn ảnh đại diện" />
      <input ref={coverInput} type="file" accept={ACCEPT} className="hidden" onChange={pick("cover")} aria-label="Chọn ảnh bìa" />
    </section>
  );
}
