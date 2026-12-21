import { initializeApp, deleteApp, FirebaseApp } from 'firebase/app';
import { getDatabase, ref, get } from 'firebase/database';
import { getAuth, signInAnonymously } from 'firebase/auth';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain?: string;
  databaseURL: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

export interface CustomSchoolFirebaseProfile {
  schoolLabel?: string;
  config: FirebaseWebConfig;
  updatedAt: number;
}

export const CUSTOM_FIREBASE_STORAGE_KEY = 'schoolcall_custom_firebase_v1';
export const SCHOOL_CODE_PREFIX = 'SCFB1:';

export const DEFAULT_FIREBASE_CONFIG: FirebaseWebConfig = {
  apiKey: 'AIzaSyBDSR5PlGMZv6lUex279A4yWYL_QVmwKUs',
  authDomain: 'schoolcallapp-cdb3d.firebaseapp.com',
  databaseURL: 'https://schoolcallapp-cdb3d-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'schoolcallapp-cdb3d',
  storageBucket: 'schoolcallapp-cdb3d.firebasestorage.app',
  messagingSenderId: '18583169071',
  appId: '1:18583169071:web:bb43ad116d189f1a1bbeda',
};

const SCHOOL_LOCAL_DATA_KEYS = [
  'school_config',
  'class_rosters_map',
  'class_timetables_map',
  'meal_data',
  'timetable_details',
  'pending_announcements_queue',
  'class_popup_timeouts',
  'daily_schedule',
  'custom_call_presets',
  'school_neis_api_key',
  'school_ai_gemini_api_key',
  'school_ai_openrouter_api_key',
  'school_ai_chatgpt_api_key',
  'school_ai_claude_api_key',
  'school_ai_groq_api_key',
  'school_ai_provider',
  'school_ai_thinking_level',
  'school_ai_gemini_model',
  'school_ai_openrouter_model',
  'school_ai_chatgpt_model',
  'school_ai_claude_model',
  'school_ai_groq_model',
];

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64url: string): string {
  let b64 = b64url.trim().replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) b64 += '=';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function normalizeFirebaseConfig(raw: any): FirebaseWebConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const apiKey = String(raw.apiKey || '').trim();
  const projectId = String(raw.projectId || '').trim();
  let databaseURL = String(raw.databaseURL || '').trim().replace(/\/+$/, '');
  const authDomain = String(raw.authDomain || (projectId ? `${projectId}.firebaseapp.com` : '')).trim();
  const storageBucket = String(raw.storageBucket || '').trim();
  const messagingSenderId = String(raw.messagingSenderId || '').trim();
  const appId = String(raw.appId || '').trim();

  if (!apiKey || !projectId || !databaseURL) return null;
  if (!/^https:\/\/[a-zA-Z0-9.-]+$/i.test(databaseURL)) return null;

  const result: FirebaseWebConfig = {
    apiKey,
    projectId,
    databaseURL,
  };
  if (authDomain) result.authDomain = authDomain;
  if (storageBucket) result.storageBucket = storageBucket;
  if (messagingSenderId) result.messagingSenderId = messagingSenderId;
  if (appId) result.appId = appId;
  return result;
}

export function encodeSchoolProfile(profile: CustomSchoolFirebaseProfile): string {
  const c = profile.config;
  const compact: Record<string, string> = {
    k: c.apiKey,
    d: c.databaseURL,
    p: c.projectId,
  };
  if (profile.schoolLabel?.trim()) compact.s = profile.schoolLabel.trim();
  if (c.authDomain && c.authDomain !== `${c.projectId}.firebaseapp.com`) compact.a = c.authDomain;
  if (c.storageBucket) compact.b = c.storageBucket;
  if (c.messagingSenderId) compact.m = c.messagingSenderId;
  if (c.appId) compact.i = c.appId;

  return `${SCHOOL_CODE_PREFIX}${toBase64Url(JSON.stringify(compact))}`;
}

export function decodeSchoolProfile(codeOrToken: string): CustomSchoolFirebaseProfile | null {
  try {
    const trimmed = String(codeOrToken || '').trim();
    if (!trimmed) return null;
    const token = trimmed.startsWith(SCHOOL_CODE_PREFIX)
      ? trimmed.slice(SCHOOL_CODE_PREFIX.length)
      : trimmed;
    const jsonStr = fromBase64Url(token);
    const parsed = JSON.parse(jsonStr);
    const config = normalizeFirebaseConfig({
      apiKey: parsed.k ?? parsed.apiKey,
      databaseURL: parsed.d ?? parsed.databaseURL,
      projectId: parsed.p ?? parsed.projectId,
      authDomain: parsed.a ?? parsed.authDomain,
      storageBucket: parsed.b ?? parsed.storageBucket,
      messagingSenderId: parsed.m ?? parsed.messagingSenderId,
      appId: parsed.i ?? parsed.appId,
    });
    if (!config) return null;
    return {
      schoolLabel: typeof parsed.s === 'string' ? parsed.s.trim() : typeof parsed.schoolLabel === 'string' ? parsed.schoolLabel.trim() : '',
      config,
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

export interface ParsedFirebaseInputResult {
  ok: boolean;
  profile?: CustomSchoolFirebaseProfile;
  error?: string;
}

/**
 * Firebase 콘솔 JS 코드(`const firebaseConfig = { ... }`), JSON, 학교 연결 코드(`SCFB1:...`),
 * 또는 학교 전용 접속 URL(`https://schoolcall.pages.dev/?fb=...`)을 모두 자동 파싱합니다.
 */
export function parseSchoolFirebaseInput(rawText: string, fallbackSchoolLabel?: string): ParsedFirebaseInputResult {
  const text = String(rawText || '').trim();
  if (!text) {
    return { ok: false, error: 'Firebase 설정 코드, JSON 또는 학교 연결 코드를 입력해 주세요.' };
  }

  // 1) 학교 전용 URL (?fb=...) 붙여넣기 지원
  if (/^https?:\/\//i.test(text) && text.includes('fb=')) {
    try {
      const parsedUrl = new URL(text);
      const fbParam = parsedUrl.searchParams.get('fb');
      if (fbParam) {
        const decoded = decodeSchoolProfile(fbParam);
        if (decoded) {
          if (!decoded.schoolLabel && fallbackSchoolLabel?.trim()) {
            decoded.schoolLabel = fallbackSchoolLabel.trim();
          }
          return { ok: true, profile: decoded };
        }
      }
    } catch {}
  }

  // 2) 학교 연결 코드 (SCFB1:...) 지원
  if (text.startsWith(SCHOOL_CODE_PREFIX)) {
    const decoded = decodeSchoolProfile(text);
    if (decoded) {
      if (!decoded.schoolLabel && fallbackSchoolLabel?.trim()) {
        decoded.schoolLabel = fallbackSchoolLabel.trim();
      }
      return { ok: true, profile: decoded };
    }
    return { ok: false, error: '학교 연결 코드(SCFB1:...) 형식이 올바르지 않거나 일부가 잘렸습니다.' };
  }

  // 3) JSON 파일 / 내보내기 객체 형식 지원
  try {
    const asJson = JSON.parse(text);
    const candidateConfig = asJson.config && typeof asJson.config === 'object' ? asJson.config : asJson;
    const normalized = normalizeFirebaseConfig(candidateConfig);
    if (normalized) {
      return {
        ok: true,
        profile: {
          schoolLabel: String(asJson.schoolLabel || fallbackSchoolLabel || '').trim(),
          config: normalized,
          updatedAt: Date.now(),
        },
      };
    }
  } catch {}

  // 4) Firebase 콘솔에서 그대로 복사한 JS 스니펫 파싱
  //    예: const firebaseConfig = { apiKey: "...", databaseURL: "...", projectId: "..." };
  const extractField = (key: string): string => {
    const re = new RegExp(`["']?${key}["']?\\s*:\\s*["'\`]([^"'\`]+)["'\`]`, 'i');
    const m = text.match(re);
    return m ? m[1].trim() : '';
  };

  const apiKey = extractField('apiKey');
  const projectId = extractField('projectId');
  const databaseURL = extractField('databaseURL');
  const authDomain = extractField('authDomain');
  const storageBucket = extractField('storageBucket');
  const messagingSenderId = extractField('messagingSenderId');
  const appId = extractField('appId');
  const schoolLabel = extractField('schoolLabel') || String(fallbackSchoolLabel || '').trim();

  if (apiKey && projectId && !databaseURL) {
    return {
      ok: false,
      error:
        'databaseURL 항목이 없습니다! Firebase 콘솔 → [빌드] → [Realtime Database]를 먼저 생성하신 뒤, 생성된 주소(예: https://프로젝트-default-rtdb.asia-southeast1.firebasedatabase.app)를 함께 넣어 주세요.',
    };
  }

  const normalized = normalizeFirebaseConfig({
    apiKey,
    projectId,
    databaseURL,
    authDomain,
    storageBucket,
    messagingSenderId,
    appId,
  });

  if (!normalized) {
    return {
      ok: false,
      error:
        '필수 항목(apiKey, databaseURL, projectId)을 찾지 못했습니다. Firebase 콘솔의 firebaseConfig 코드 전체 또는 학교 연결 코드를 붙여넣어 주세요.',
    };
  }

  return {
    ok: true,
    profile: {
      schoolLabel,
      config: normalized,
      updatedAt: Date.now(),
    },
  };
}

export function loadCustomSchoolFirebaseProfile(): CustomSchoolFirebaseProfile | null {
  try {
    const raw = localStorage.getItem(CUSTOM_FIREBASE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const config = normalizeFirebaseConfig(parsed?.config);
    if (!config) return null;
    return {
      schoolLabel: typeof parsed?.schoolLabel === 'string' ? parsed.schoolLabel.trim() : '',
      config,
      updatedAt: Number(parsed?.updatedAt || Date.now()),
    };
  } catch {
    return null;
  }
}

export function clearCachedSchoolLocalData(seedSchoolName?: string): void {
  try {
    SCHOOL_LOCAL_DATA_KEYS.forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {}
    });
    if (seedSchoolName && seedSchoolName.trim()) {
      localStorage.setItem(
        'school_config',
        JSON.stringify({
          schoolName: seedSchoolName.trim(),
          eduCode: '',
          schoolCode: '',
        })
      );
    }
  } catch {}
}

export function saveCustomSchoolFirebaseProfile(profile: CustomSchoolFirebaseProfile): void {
  const prev = loadCustomSchoolFirebaseProfile();
  const isDifferentTarget =
    !prev ||
    prev.config.databaseURL !== profile.config.databaseURL ||
    prev.config.projectId !== profile.config.projectId;

  if (isDifferentTarget) {
    clearCachedSchoolLocalData(profile.schoolLabel);
  }
  localStorage.setItem(CUSTOM_FIREBASE_STORAGE_KEY, JSON.stringify(profile));
}

export function resetToDefaultSchoolFirebase(): void {
  try {
    localStorage.removeItem(CUSTOM_FIREBASE_STORAGE_KEY);
    clearCachedSchoolLocalData();
  } catch {}
}

export interface BootstrapFirebaseResult {
  activeConfig: FirebaseWebConfig;
  customProfile: CustomSchoolFirebaseProfile | null;
  isCustom: boolean;
  justAppliedFromUrl: boolean;
  justResetFromUrl: boolean;
}

/**
 * 앱 시작 직후(Firebase initializeApp 이전)에 호출:
 * URL 쿼리(`?fb=SCFB1:...` 또는 `?fb=default`)가 있으면 자동으로 localStorage에 적용 후 URL 정리.
 */
export function bootstrapSchoolFirebase(): BootstrapFirebaseResult {
  let justAppliedFromUrl = false;
  let justResetFromUrl = false;

  try {
    const url = new URL(window.location.href);
    let fbParam = url.searchParams.get('fb');
    let fromHash = false;

    if (!fbParam && window.location.hash.includes('fb=')) {
      const hashQueryIdx = window.location.hash.indexOf('?');
      if (hashQueryIdx >= 0) {
        const hashParams = new URLSearchParams(window.location.hash.slice(hashQueryIdx + 1));
        fbParam = hashParams.get('fb');
        fromHash = Boolean(fbParam);
      }
    }

    if (fbParam) {
      if (fbParam.toLowerCase() === 'default' || fbParam.toLowerCase() === 'reset') {
        resetToDefaultSchoolFirebase();
        justResetFromUrl = true;
      } else {
        const decoded = decodeSchoolProfile(fbParam);
        if (decoded) {
          saveCustomSchoolFirebaseProfile(decoded);
          justAppliedFromUrl = true;
        }
      }

      // 주소창에서 긴 fb 파라미터를 깔끔하게 제거 (다른 쿼리/해시는 유지)
      if (!fromHash) {
        url.searchParams.delete('fb');
        window.history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash);
      } else {
        const hashBase = window.location.hash.split('?')[0];
        const hashParams = new URLSearchParams(window.location.hash.split('?')[1] || '');
        hashParams.delete('fb');
        const nextHash = hashParams.toString() ? `${hashBase}?${hashParams.toString()}` : hashBase;
        window.history.replaceState({}, '', url.pathname + url.search + nextHash);
      }
    }
  } catch (err) {
    console.warn('URL Firebase 파라미터 처리 경고:', err);
  }

  const customProfile = loadCustomSchoolFirebaseProfile();
  return {
    activeConfig: customProfile ? customProfile.config : DEFAULT_FIREBASE_CONFIG,
    customProfile,
    isCustom: Boolean(customProfile),
    justAppliedFromUrl,
    justResetFromUrl,
  };
}

export function buildSchoolShareUrl(
  profile: CustomSchoolFirebaseProfile,
  options?: { baseOrigin?: string; extraParams?: Record<string, string>; hash?: string }
): string {
  const origin =
    options?.baseOrigin ||
    (typeof window !== 'undefined' && /^https?:\/\//i.test(window.location.origin) && !window.location.hostname.includes('localhost')
      ? window.location.origin
      : 'https://schoolcall.pages.dev');
  const code = encodeSchoolProfile(profile);
  const params = new URLSearchParams({ fb: code, ...(options?.extraParams || {}) });
  const hash = options?.hash ? (options.hash.startsWith('#') ? options.hash : `#${options.hash}`) : '';
  return `${origin.replace(/\/+$/, '')}/?${params.toString()}${hash}`;
}

export function downloadSchoolConfigFile(profile: CustomSchoolFirebaseProfile): void {
  const safeName = (profile.schoolLabel || profile.config.projectId || 'school')
    .replace(/[\\/:*?"<>|\s]+/g, '_')
    .slice(0, 40);
  const payload = {
    type: 'SchoolCallFirebaseConfig',
    version: 1,
    schoolLabel: profile.schoolLabel || '',
    config: profile.config,
    connectionCode: encodeSchoolProfile(profile),
    exportedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SchoolCall_서버설정_${safeName}.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
}

export interface FirebaseConnectionTestResult {
  success: boolean;
  message: string;
  detectedSchoolName?: string;
}

export async function testFirebaseConnection(config: FirebaseWebConfig): Promise<FirebaseConnectionTestResult> {
  const appName = `schoolcall-test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  let testApp: FirebaseApp | null = null;
  try {
    testApp = initializeApp(config, appName);
    try {
      const testAuth = getAuth(testApp);
      await Promise.race([
        signInAnonymously(testAuth),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
    } catch {
      // 익명 로그인이 꺼져 있어도 DB 규칙이 열려 있으면 동작 가능하므로 계속 진행
    }

    const testDb = getDatabase(testApp);
    const snap: any = await Promise.race([
      get(ref(testDb, 'globalData/schoolConfig/schoolName')),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('TIMEOUT')), 8000)
      ),
    ]);

    const existingName = snap?.exists?.() ? String(snap.val() || '').trim() : '';
    return {
      success: true,
      detectedSchoolName: existingName || undefined,
      message: existingName
        ? `연결 성공! 기존 학교 데이터("${existingName}")가 확인되었습니다.`
        : '연결 성공! 새 학교 전용 Firebase 서버로 바로 사용할 수 있습니다.',
    };
  } catch (err: any) {
    const rawMsg = String(err?.message || err || '');
    if (rawMsg === 'TIMEOUT') {
      return {
        success: false,
        message: '연결 시간 초과(8초): databaseURL 주소가 정확한지, Realtime Database가 생성되어 있는지 확인해 주세요.',
      };
    }
    if (/permission_denied|permission denied/i.test(rawMsg)) {
      return {
        success: false,
        message: '접근 권한 거부(PERMISSION_DENIED): Firebase 콘솔 → Realtime Database → [규칙] 탭에서 읽기/쓰기 규칙을 허용해 주세요.',
      };
    }
    return {
      success: false,
      message: `연결 실패: ${rawMsg}`,
    };
  } finally {
    if (testApp) {
      deleteApp(testApp).catch(() => {});
    }
  }
}
