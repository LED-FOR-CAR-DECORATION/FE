// Tùy chọn trang trí lưu trên trình duyệt theo từng tài khoản. localStorage có thể bị chặn nên mọi truy cập đều bọc try.

const CHANGED_EVENT = "lumintra-membership-cosmetics-changed";
const hiddenKey = (userId: string) => `lumintra:cosmetics-hidden:${userId}`;
const celebratedKey = (userId: string) => `lumintra:cosmetics-celebrated:${userId}`;

/** Giữ lựa chọn trong phiên khi trình duyệt không cho ghi localStorage. */
const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

function write(key: string, value: string | null) {
  if (value === null) memory.delete(key);
  else memory.set(key, value);
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Đã giữ trong `memory`.
  }
}

export const isCosmeticsHidden = (userId: string) => read(hiddenKey(userId)) === "1";

export function setCosmeticsHidden(userId: string, hidden: boolean) {
  write(hiddenKey(userId), hidden ? "1" : null);
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

export function subscribeCosmetics(onChange: () => void) {
  window.addEventListener(CHANGED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function readCelebratedKeys(userId: string): string[] {
  try {
    const saved: unknown = JSON.parse(read(celebratedKey(userId)) ?? "[]");
    return Array.isArray(saved) ? saved.filter((key): key is string => typeof key === "string") : [];
  } catch {
    return [];
  }
}

export function markCelebrated(userId: string, activationKeys: string[]) {
  const keys = Array.from(new Set([...readCelebratedKeys(userId), ...activationKeys]));
  write(celebratedKey(userId), JSON.stringify(keys.slice(-50)));
}
