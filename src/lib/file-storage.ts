import { toast } from "sonner";

export type StudentFile = {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  dataUrl?: string;
};

const DB_NAME = "digital_tutor_db";
const STORE_NAME = "student_files";
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      return reject(new Error("IndexedDB is not supported in this environment"));
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

const MAX_CLOUD_DATA_URL_BYTES = 512 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

/** Сохранить файл в IndexedDB с возвратом метаданных StudentFile */
export async function saveStudentFile(file: File): Promise<StudentFile> {
  const id = `f_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const metadata: StudentFile = {
    id,
    name: file.name,
    size: file.size,
    type: file.type || "application/octet-stream",
    uploadedAt: new Date().toISOString(),
  };

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put({ id, blob: file });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    if (file.size <= MAX_CLOUD_DATA_URL_BYTES) {
      const dataUrl = await readFileAsDataUrl(file);
      if (dataUrl) metadata.dataUrl = dataUrl;
    }
  } catch {
    // Резервный вариант, если IndexedDB недоступен: сохраняем как dataUrl (для небольших файлов)
    if (file.size < 3 * 1024 * 1024) {
      const dataUrl = await readFileAsDataUrl(file);
      if (dataUrl) metadata.dataUrl = dataUrl;
    }
  }

  return metadata;
}

/** Получить Blob файла из IndexedDB */
export async function getStudentFileBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openDB();
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => {
        if (req.result && req.result.blob) {
          resolve(req.result.blob);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

/** Удалить файл из IndexedDB */
export async function deleteStudentFile(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    /* ignore */
  }
}

/** Скачать или открыть файл */
export async function downloadStudentFile(file: StudentFile): Promise<void> {
  let blob = await getStudentFileBlob(file.id);
  if (!blob && file.dataUrl) {
    const res = await fetch(file.dataUrl);
    blob = await res.blob();
  }

  if (!blob) {
    toast.error("Файл не найден на этом устройстве");
    return;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
}

/** Форматирование размера файла (КБ, МБ) */
export function formatFileSize(bytes: number): string {
  if (!bytes || bytes === 0) return "0 Б";
  const k = 1024;
  const sizes = ["Б", "КБ", "МБ", "ГБ"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/** Очистить все файлы учеников в IndexedDB при удалении аккаунта */
export async function clearAllStudentFiles(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    /* ignore */
  }
}
