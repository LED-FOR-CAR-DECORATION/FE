/**
 * Bản nháp yêu cầu thiết kế của khách chưa đăng nhập. Đăng nhập xong trang tải lại hoàn toàn nên state bị mất;
 * dùng IndexedDB vì lưu được cả ảnh tham khảo (File).
 */
export type CommissionDraft = {
  tierCode: string;
  choices: Record<number, number[]>;
  values: Record<number, string>;
  title: string;
  note: string;
  references: File[];
  agreedToSla: boolean;
};

const DB_NAME = "commission-guest-draft";
const STORE = "draft";
const KEY = "current";
/** Quá hạn thì bỏ, tránh hiện bản nháp cũ cho người dùng sau trên máy dùng chung. */
const MAX_AGE_MS = 60 * 60 * 1000;

function openStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Không lưu được (vd. trình duyệt chặn lưu trữ) thì bỏ qua: khách vẫn phải đăng nhập được. */
export async function saveCommissionDraft(draft: CommissionDraft): Promise<void> {
  try {
    const db = await openStore();
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(STORE, "readwrite");
        transaction.objectStore(STORE).put({ draft, savedAt: Date.now() }, KEY);
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  } catch {
    // Mất bản nháp còn hơn chặn đăng nhập.
  }
}

/** Đọc rồi xoá bản nháp; mỗi bản chỉ khôi phục một lần. */
export async function takeCommissionDraft(): Promise<CommissionDraft | null> {
  try {
    const db = await openStore();
    try {
      return await new Promise<CommissionDraft | null>((resolve, reject) => {
        const transaction = db.transaction(STORE, "readwrite");
        const store = transaction.objectStore(STORE);
        const read = store.get(KEY);
        store.delete(KEY);
        transaction.oncomplete = () => {
          const saved = read.result as { draft: CommissionDraft; savedAt: number } | undefined;
          resolve(saved && Date.now() - saved.savedAt < MAX_AGE_MS ? saved.draft : null);
        };
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  } catch {
    return null;
  }
}
