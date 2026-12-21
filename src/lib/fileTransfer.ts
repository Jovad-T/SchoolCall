import { ref, set, get, remove } from 'firebase/database';

export const MAX_SHARE_FILE_BYTES = 10 * 1024 * 1024; // 10MB
const CHUNK_CHAR_SIZE = 1_500_000; // ~1.1MB binary per chunk for fast, reliable RTDB writes

export const ALLOWED_SHARE_FILE_EXTS = [
  'ppt', 'pptx',
  'xls', 'xlsx',
  'pdf',
  'hwp', 'hwpx',
  'doc', 'docx',
  'txt', 'csv',
  'png', 'jpg', 'jpeg', 'webp',
] as const;

export interface UploadedSharedFileMeta {
  fileId: string;
  fileName: string;
  fileExt: string;
  fileSize: number;
  mimeType: string;
}

const memoryFileCache = new Map<string, { fileName: string; mimeType: string; base64Data: string }>();

export function getFileExtension(fileName: string): string {
  const parts = String(fileName || '').trim().split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

export function formatFileSize(bytes?: number): string {
  const b = Number(bytes || 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

export function guessMimeType(ext: string, fallback = 'application/octet-stream'): string {
  const map: Record<string, string> = {
    pdf: 'application/pdf',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    hwp: 'application/x-hwp',
    hwpx: 'application/hwp+zip',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain',
    csv: 'text/csv',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
  };
  return map[ext.toLowerCase()] || fallback;
}

export function getFileDisplayMeta(ext: string): {
  label: string;
  openButtonLabel: string;
  badgeColor: string;
  emoji: string;
} {
  const e = ext.toLowerCase();
  if (e === 'ppt' || e === 'pptx') {
    return {
      label: 'PowerPoint 프레젠테이션',
      openButtonLabel: '파워포인트로 바로 열기',
      badgeColor: 'bg-orange-600',
      emoji: '📊',
    };
  }
  if (e === 'xls' || e === 'xlsx' || e === 'csv') {
    return {
      label: 'Excel 스프레드시트',
      openButtonLabel: '엑셀로 바로 열기',
      badgeColor: 'bg-emerald-600',
      emoji: '📈',
    };
  }
  if (e === 'hwp' || e === 'hwpx') {
    return {
      label: '한글 문서 (HWP)',
      openButtonLabel: '한글(HWP)로 바로 열기',
      badgeColor: 'bg-sky-600',
      emoji: '📝',
    };
  }
  if (e === 'pdf') {
    return {
      label: 'PDF 문서',
      openButtonLabel: 'PDF 전체화면 바로 보기',
      badgeColor: 'bg-rose-600',
      emoji: '📄',
    };
  }
  if (e === 'doc' || e === 'docx') {
    return {
      label: 'Word 문서',
      openButtonLabel: '워드로 바로 열기',
      badgeColor: 'bg-blue-600',
      emoji: '📘',
    };
  }
  if (['png', 'jpg', 'jpeg', 'webp'].includes(e)) {
    return {
      label: '이미지 파일',
      openButtonLabel: '이미지 바로 열기',
      badgeColor: 'bg-purple-600',
      emoji: '🖼️',
    };
  }
  return {
    label: `${e.toUpperCase() || '문서'} 파일`,
    openButtonLabel: '파일 바로 열기',
    badgeColor: 'bg-indigo-600',
    emoji: '📁',
  };
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(new Error('파일을 읽는 중 오류가 발생했습니다.'));
    reader.readAsDataURL(file);
  });
}

export function base64ToBlob(base64Data: string, mimeType: string): Blob {
  const binaryString = atob(base64Data);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'application/octet-stream' });
}

export function triggerBrowserDownload(fileName: string, base64Data: string, mimeType: string): void {
  const blob = base64ToBlob(base64Data, mimeType);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function pruneExpiredSharedFiles(db: any): Promise<void> {
  if (!db) return;
  try {
    const snap = await get(ref(db, 'sharedFilesMeta'));
    const metaMap = snap.val();
    if (!metaMap || typeof metaMap !== 'object') return;
    const now = Date.now();
    const maxAgeMs = 12 * 60 * 60 * 1000; // 12시간 경과 파일 자동 정리
    const tasks: Promise<any>[] = [];
    Object.entries(metaMap).forEach(([fileId, meta]: [string, any]) => {
      const createdAt = Number(meta?.createdAt || 0);
      if (!createdAt || now - createdAt > maxAgeMs) {
        tasks.push(remove(ref(db, `sharedFiles/${fileId}`)).catch(() => {}));
        tasks.push(remove(ref(db, `sharedFilesMeta/${fileId}`)).catch(() => {}));
      }
    });
    if (tasks.length > 0) await Promise.all(tasks);
  } catch {
    // ignore cleanup failures
  }
}

export async function uploadSharedFileToFirebase(
  db: any,
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedSharedFileMeta> {
  const ext = getFileExtension(file.name);
  if (!ALLOWED_SHARE_FILE_EXTS.includes(ext as any)) {
    throw new Error(`지원하지 않는 파일 형식입니다 (.${ext || '없음'}). PPT, XLS/XLSX, PDF, HWP/HWPX, DOC/DOCX, 이미지 파일을 선택해 주세요.`);
  }
  if (file.size === 0) {
    throw new Error('빈 파일은 전송할 수 없습니다.');
  }
  if (file.size > MAX_SHARE_FILE_BYTES) {
    throw new Error(`파일 용량이 10MB를 초과합니다 (현재 ${formatFileSize(file.size)}). 10MB 이하 파일만 전송 가능하며, 대용량 파일은 구글 드라이브 링크 전송을 이용해 주세요.`);
  }

  if (onProgress) onProgress(5);
  const base64Data = await readFileAsBase64(file);
  const mimeType = file.type || guessMimeType(ext);
  const fileId = `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  memoryFileCache.set(fileId, { fileName: file.name, mimeType, base64Data });

  if (!db) {
    throw new Error('Firebase 실시간 데이터베이스가 연결되어 있지 않습니다.');
  }

  // 오래된 만료 파일 백그라운드 정리
  pruneExpiredSharedFiles(db).catch(() => {});

  const totalChunks = Math.max(1, Math.ceil(base64Data.length / CHUNK_CHAR_SIZE));
  const createdAt = Date.now();

  await set(ref(db, `sharedFiles/${fileId}/meta`), {
    id: fileId,
    fileName: file.name,
    fileExt: ext,
    fileSize: file.size,
    mimeType,
    chunkCount: totalChunks,
    createdAt,
  });

  for (let i = 0; i < totalChunks; i++) {
    const slice = base64Data.slice(i * CHUNK_CHAR_SIZE, (i + 1) * CHUNK_CHAR_SIZE);
    await set(ref(db, `sharedFiles/${fileId}/chunks/${i}`), slice);
    if (onProgress) {
      onProgress(Math.min(95, Math.round(10 + ((i + 1) / totalChunks) * 85)));
    }
  }

  await set(ref(db, `sharedFilesMeta/${fileId}`), {
    fileName: file.name,
    fileSize: file.size,
    createdAt,
  });

  if (onProgress) onProgress(100);
  return {
    fileId,
    fileName: file.name,
    fileExt: ext,
    fileSize: file.size,
    mimeType,
  };
}

export async function downloadSharedFileFromFirebase(
  db: any,
  fileId: string,
  fallbackFileName = 'document',
  fallbackMimeType = 'application/octet-stream',
  onProgress?: (percent: number) => void
): Promise<{ fileName: string; mimeType: string; base64Data: string }> {
  const cached = memoryFileCache.get(fileId);
  if (cached) {
    if (onProgress) onProgress(100);
    return cached;
  }

  if (!db) {
    throw new Error('Firebase 연결이 없어 파일을 불러올 수 없습니다.');
  }

  if (onProgress) onProgress(10);
  const metaSnap = await get(ref(db, `sharedFiles/${fileId}/meta`));
  const meta = metaSnap.val();
  if (!meta) {
    throw new Error('파일이 만료되었거나 찾을 수 없습니다. 리모컨에서 다시 전송해 주세요.');
  }

  const chunkCount = Number(meta.chunkCount || 1);
  const chunks: string[] = [];
  for (let i = 0; i < chunkCount; i++) {
    const cSnap = await get(ref(db, `sharedFiles/${fileId}/chunks/${i}`));
    const val = cSnap.val();
    if (typeof val !== 'string') {
      throw new Error(`파일 데이터(${i + 1}/${chunkCount})가 손상되었거나 만료되었습니다.`);
    }
    chunks.push(val);
    if (onProgress) {
      onProgress(Math.min(95, Math.round(15 + ((i + 1) / chunkCount) * 80)));
    }
  }

  const result = {
    fileName: String(meta.fileName || fallbackFileName),
    mimeType: String(meta.mimeType || fallbackMimeType),
    base64Data: chunks.join(''),
  };
  memoryFileCache.set(fileId, result);
  if (onProgress) onProgress(100);
  return result;
}
