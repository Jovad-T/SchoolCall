import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import { callUnifiedAi } from './lib/gemini';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Clock, Settings, X, Calendar, Utensils, BookOpen, Volume2, ShieldAlert, LogOut, Send, Monitor, Smartphone, Wrench, ArrowLeft, CheckCircle2, User, MapPin, Layers, Plus, Trash2, Edit3, Upload, FileText, Image as ImageIcon, Database, Key, Lock, Loader2, Maximize, Minimize, Moon, Sun, RefreshCw, Save, ChevronLeft, ChevronRight, Eye, EyeOff, Link2, QrCode, ExternalLink, Youtube } from 'lucide-react';
import { MediaSharePayload, MediaSharePanel, MediaSharePopupContent, LocalMediaPreviewModal, ScheduledBroadcastItem } from './components/MediaShareTools';
import { bootstrapSchoolFirebase } from './lib/schoolFirebase';
import { SchoolFirebaseSetupPanel, SchoolFirebaseSetupModal } from './components/SchoolFirebaseSetup';
import { HomeOtherSchoolGuideCard, OtherSchoolGuideModal } from './components/OtherSchoolGuideModal';

// 🔥 Firebase 실시간 통신 모듈 불러오기 (기본 서버 또는 학교별 커스텀 Firebase 자동 연결)
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, set, onValue } from 'firebase/database';
import { getAuth, signInAnonymously } from 'firebase/auth';

const schoolFirebaseBoot = bootstrapSchoolFirebase();
const firebaseConfig = schoolFirebaseBoot.activeConfig;

let db: any = null;
let auth: any = null;
try {
  const app = initializeApp(firebaseConfig);
  db = getDatabase(app);
  auth = getAuth(app);
  signInAnonymously(auth).catch((err) => {
    console.warn("Firebase 익명 인증 선택적 폴백:", err?.message);
  });
} catch (e) {
  console.warn("Firebase 연결 실패:", e);
}

export const APP_VERSION = 'v1.3.11';
export const WEB_BUILD_ID = '20261223-02';

const AutoFitMealList: React.FC<{
  mealData: any;
  emptyText: string;
  textClassName: string;
}> = ({ mealData, emptyText, textClassName }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const items: string[] = React.useMemo(() => {
    if (!mealData) return [];
    if (Array.isArray(mealData)) {
      return mealData.map((s) => String(s || '').trim()).filter(Boolean);
    }
    if (typeof mealData === 'string') {
      return mealData
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    const str = String(mealData).trim();
    return str ? [str] : [];
  }, [mealData]);

  const itemsSignature = items.join('\n');

  useLayoutEffect(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content || items.length === 0) return;

    const fit = () => {
      const availH = container.clientHeight - 4;
      const availW = container.clientWidth - 4;
      if (availH <= 20 || availW <= 20) return;

      let low = 12;
      let high = 32;
      let best = low;

      const applySize = (px: number) => {
        content.style.fontSize = `${px}px`;
        const gapPx = Math.max(4, Math.round(px * 0.44));
        content.style.gap = `${gapPx}px`;
        content.style.lineHeight = px >= 24 ? '1.38' : '1.25';
      };

      // Binary search largest font size where content fits both vertically & horizontally with zero scroll
      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        applySize(mid);
        const fitsH = content.scrollHeight <= availH;
        const fitsW = content.scrollWidth <= availW;
        if (fitsH && fitsW) {
          best = mid;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }
      applySize(best);
    };

    fit();
    const ro = new ResizeObserver(() => fit());
    ro.observe(container);
    return () => ro.disconnect();
  }, [itemsSignature, items.length]);

  if (items.length === 0) {
    return (
      <div className="flex-1 min-h-0 flex items-center justify-center text-center px-2 py-3">
        <span className="text-emerald-600/60 italic text-sm">{emptyText}</span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 min-h-0 overflow-hidden flex flex-col items-center justify-center text-center px-2 py-2 w-full"
    >
      <div
        ref={contentRef}
        className={`font-black tracking-tight break-keep w-full flex flex-col items-center transition-colors duration-1000 ${textClassName}`}
        style={{ fontSize: '28px', gap: '12px', lineHeight: 1.35 }}
      >
        {items.map((item, i) => (
          <div key={i} className="max-w-full break-keep">
            {item}
          </div>
        ))}
      </div>
    </div>
  );
};

export const getTodayDateKey = (d: Date = new Date()) => {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const getPopupTheme = (color: string) => {
  return {
    rose: { hex: '#e11d48', bgDark: '#fff1f2', bgBadge: '#ffe4e6', textBadge: '#e11d48', textMain: '#881337', shadow: 'rgba(225,29,72,0.3)', icon: '#e11d48' },
    blue: { hex: '#2563eb', bgDark: '#eff6ff', bgBadge: '#dbeafe', textBadge: '#2563eb', textMain: '#1e3a8a', shadow: 'rgba(37,99,235,0.3)', icon: '#2563eb' },
    emerald: { hex: '#059669', bgDark: '#ecfdf5', bgBadge: '#d1fae5', textBadge: '#059669', textMain: '#064e3b', shadow: 'rgba(5,150,105,0.3)', icon: '#059669' },
    amber: { hex: '#d97706', bgDark: '#fffbeb', bgBadge: '#fef3c7', textBadge: '#d97706', textMain: '#78350f', shadow: 'rgba(217,119,6,0.3)', icon: '#d97706' },
    purple: { hex: '#7e22ce', bgDark: '#faf5ff', bgBadge: '#f3e8ff', textBadge: '#7e22ce', textMain: '#4c1d95', shadow: 'rgba(126,34,206,0.3)', icon: '#7e22ce' }
  }[color as 'rose'|'blue'|'emerald'|'amber'|'purple'] || { hex: '#e11d48', bgDark: '#fff1f2', bgBadge: '#ffe4e6', textBadge: '#e11d48', textMain: '#881337', shadow: 'rgba(225,29,72,0.3)', icon: '#e11d48' };
};

const AdminCalendarPicker: React.FC<{
  value: string;
  onChange: (val: string) => void;
}> = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [viewDate, setViewDate] = useState(() => {
    const d = value ? new Date(value) : new Date();
    return isNaN(d.getTime()) ? new Date() : d;
  });

  useEffect(() => {
    if (value) {
      const d = new Date(value);
      if (!isNaN(d.getTime())) setViewDate(d);
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewDate(new Date(year, month + 1, 1));
  };

  const handleSelectToday = (e: React.MouseEvent) => {
    e.stopPropagation();
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    onChange(todayStr);
    setViewDate(today);
    setIsOpen(false);
  };

  const dayOfWeekNames = ['일', '월', '화', '수', '목', '금', '토'];
  const selectedDayObj = value ? new Date(value) : new Date();
  const dayName = !isNaN(selectedDayObj.getTime()) ? dayOfWeekNames[selectedDayObj.getDay()] : '';

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-4 py-2.5 bg-[#111a15] hover:bg-[#18261f] text-white font-bold rounded-xl border border-amber-500/70 shadow-md text-sm transition-all cursor-pointer focus:ring-2 focus:ring-amber-500/40 whitespace-nowrap shrink-0 select-none group"
      >
        <Calendar size={18} className="text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
        <span className="font-mono text-sm tracking-wider font-extrabold whitespace-nowrap text-white">
          {value || '날짜 선택'}
        </span>
        {dayName && (
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30 whitespace-nowrap shrink-0">
            {dayName}요일
          </span>
        )}
        <span className="text-xs text-amber-400/70 ml-0.5 shrink-0 group-hover:translate-y-0.5 transition-transform">▼</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-[#0e1713] border border-amber-500/50 rounded-2xl p-4 shadow-2xl z-50 animate-fade-in backdrop-blur-md">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer text-xs px-2 flex items-center justify-center"
              title="이전 달"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-sm">
                {year}년 {month + 1}월
              </span>
              <button
                type="button"
                onClick={handleSelectToday}
                className="px-2 py-0.5 text-[10px] bg-emerald-600/30 text-emerald-300 hover:bg-emerald-600/50 rounded-md font-bold transition-colors cursor-pointer"
              >
                오늘
              </button>
            </div>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer text-xs px-2 flex items-center justify-center"
              title="다음 달"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {dayOfWeekNames.map((d, i) => (
              <span
                key={d}
                className={`text-[11px] font-bold py-1 ${
                  i === 0 ? 'text-rose-400' : i === 6 ? 'text-sky-400' : 'text-slate-400'
                }`}
              >
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="h-8" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const isSelected = value === dateStr;
              const todayObj = new Date();
              const isToday =
                todayObj.getFullYear() === year &&
                todayObj.getMonth() === month &&
                todayObj.getDate() === dayNum;

              const colIndex = (firstDayOfWeek + i) % 7;
              const isSunday = colIndex === 0;
              const isSaturday = colIndex === 6;

              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => {
                    onChange(dateStr);
                    setIsOpen(false);
                  }}
                  className={`h-8 rounded-xl text-xs font-bold transition-all flex items-center justify-center cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500 text-black shadow-[0_0_10px_rgba(245,158,11,0.5)] font-black scale-105'
                      : isToday
                      ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/50 hover:bg-emerald-800/80'
                      : isSunday
                      ? 'text-rose-400 hover:bg-white/10'
                      : isSaturday
                      ? 'text-sky-400 hover:bg-white/10'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const TimetableInputItem = ({ initialValue, onSave, placeholder, icon: Icon }: { initialValue: string; onSave: (val: string) => void; placeholder: string; icon: any }) => {
  const [val, setVal] = useState(initialValue);
  const debouncedSaveRef = useRef<any>(null);

  useEffect(() => {
    setVal(initialValue);
  }, [initialValue]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVal = e.target.value;
    setVal(nextVal);
    if (debouncedSaveRef.current) clearTimeout(debouncedSaveRef.current);
    debouncedSaveRef.current = setTimeout(() => {
      onSave(nextVal);
    }, 400);
  };

  return (
    <div className="flex items-center gap-2 bg-[#1a1a1a] rounded-lg px-3 border border-white/10 focus-within:border-amber-500/50">
      <Icon size={12} className="text-slate-500 shrink-0"/>
      <input
        type="text"
        placeholder={placeholder}
        value={val}
        onChange={handleChange}
        onBlur={() => {
          if (debouncedSaveRef.current) clearTimeout(debouncedSaveRef.current);
          onSave(val);
        }}
        className="w-full bg-transparent text-xs text-white py-2 outline-none"
      />
    </div>
  );
};

export default function App() {
  const defaultMode = localStorage.getItem('default_view_mode') as 'classroom' | 'remote' | 'admin' | null;
  const urlParamsForView = new URLSearchParams(window.location.search);
  const urlG = urlParamsForView.get('g');
  const urlC = urlParamsForView.get('c');
  const isDirectClass = window.location.pathname.includes('/class') && urlG && urlC;
  
  const [viewMode, setViewMode] = useState<'select' | 'classroom' | 'remote' | 'admin'>(
    isDirectClass ? 'classroom' : (defaultMode || 'select')
  );
  const viewModeRef = useRef(viewMode);
  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);
  const mountTimeRef = useRef<number>(Date.now());
  const [reloadSentToast, setReloadSentToast] = useState(false);
  const [showFirebaseSetupModal, setShowFirebaseSetupModal] = useState(false);
  const [otherSchoolGuideState, setOtherSchoolGuideState] = useState<{ isOpen: boolean; stepIdx: number }>({
    isOpen: false,
    stepIdx: 0,
  });
  const [firebaseNoticeToast, setFirebaseNoticeToast] = useState<string>(() => {
    if (schoolFirebaseBoot.justAppliedFromUrl && schoolFirebaseBoot.customProfile) {
      const label = schoolFirebaseBoot.customProfile.schoolLabel || schoolFirebaseBoot.customProfile.config.projectId;
      return `🏫 [${label}] 전용 Firebase 서버가 이 기기에 자동 연결되었습니다!`;
    }
    if (schoolFirebaseBoot.justResetFromUrl) {
      return '🌐 기본 공용 Firebase 서버로 복원되었습니다.';
    }
    return '';
  });

  useEffect(() => {
    if (!firebaseNoticeToast) return;
    const t = setTimeout(() => setFirebaseNoticeToast(''), 6000);
    return () => clearTimeout(t);
  }, [firebaseNoticeToast]);
  
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const urlParams = new URLSearchParams(window.location.search);
  let initialMode = (urlParams.get('mode') as 'all' | 'office' | 'class') || 'all';
  if (window.location.pathname.includes('/office')) initialMode = 'office';
  if (window.location.pathname.includes('/class')) initialMode = 'class';
  const [appEnvMode, setAppEnvMode] = useState<'all' | 'office' | 'class'>(initialMode);
  
  const [updateAvailable, setUpdateAvailable] = useState<{isAvailable: boolean, latest: string, url: string} | null>(null);
  const [autoUpdateStatus, setAutoUpdateStatus] = useState<{ status: string; version?: string; message?: string } | null>(null);

  useEffect(() => {
    const ipc = (window as any).electron?.ipcRenderer;
    if (ipc?.on) {
      ipc.on('auto-update-status', (payload: any) => {
        if (!payload) return;
        if (payload.status === 'error') {
          setAutoUpdateStatus(null);
        } else {
          setAutoUpdateStatus(payload);
        }
      });
    }
  }, []);

  useEffect(() => {
    const compareSemver = (latest: string, current: string) => {
      const latestParts = String(latest || '').replace(/^v/i, '').split('.').map(Number);
      const currentParts = String(current || '').replace(/^v/i, '').split('.').map(Number);
      for (let i = 0; i < 3; i++) {
        if ((latestParts[i] || 0) > (currentParts[i] || 0)) return true;
        if ((latestParts[i] || 0) < (currentParts[i] || 0)) return false;
      }
      return false;
    };

    const checkForUpdates = async () => {
      try {
        const response = await fetch('https://schoolcall.pages.dev/version.json?t=' + new Date().getTime());
        const data = await response.json();

        const isWebNewer = compareSemver(data.latestVersion, APP_VERSION);
        const isWebBuildChanged = Boolean(data.webBuild && data.webBuild !== WEB_BUILD_ID);
        let isExeNewer = false;

        const ipc = (window as any).electron?.ipcRenderer;
        if (ipc?.invoke) {
          try {
            const exeVer = await ipc.invoke('get-app-version');
            if (exeVer && compareSemver(data.latestVersion, String(exeVer))) {
              isExeNewer = true;
            }
          } catch (e) {}
        }

        if (isWebNewer || isExeNewer) {
          let finalUrl = data.downloadUrl;
          if (appEnvMode === 'class' && data.downloadUrlClass) {
            finalUrl = data.downloadUrlClass;
          } else if (appEnvMode === 'office' && data.downloadUrlOffice) {
            finalUrl = data.downloadUrlOffice;
          } else if ((appEnvMode as string) === 'remote' && data.downloadUrlOffice) {
            finalUrl = data.downloadUrlOffice;
          }

          setUpdateAvailable({
            isAvailable: true,
            latest: data.latestVersion,
            url: finalUrl
          });
        }

        // 💡 새 웹 버전/패치 배포 감지 시 팝업이 닫혀 있을 때 교실 알림판 자동 새로고침
        if ((isWebNewer || isWebBuildChanged) && viewModeRef.current !== 'remote' && viewModeRef.current !== 'admin' && !isPopupOpenRef.current) {
          window.location.reload();
        }
      } catch (e) {
        console.log('버전 확인 실패:', e);
      }
    };
    checkForUpdates();
    const versionTimer = setInterval(checkForUpdates, 60000);
    return () => clearInterval(versionTimer);
  }, []);

  const renderUpdateBadge = () => {
    if (autoUpdateStatus && (autoUpdateStatus.status === 'downloading' || autoUpdateStatus.status === 'installing')) {
      return (
        <span
          className="ml-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold animate-pulse"
          style={{ WebkitAppRegion: "no-drag" } as any}
        >
          <span>⚡ {autoUpdateStatus.message || `업데이트 진행 중 (${autoUpdateStatus.version})`}</span>
        </span>
      );
    }
    if (!updateAvailable?.isAvailable) return null;
    const handleUpdateClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
      const ipc = (window as any).electron?.ipcRenderer;
      if (ipc?.invoke) {
        try {
          e.preventDefault();
          const res = await ipc.invoke('trigger-auto-update');
          if (res?.updated || res?.reason === 'skipped' || res?.reason === 'up_to_date') return;
        } catch (err) {}
        window.open(updateAvailable.url, '_blank', 'noopener,noreferrer');
      }
    };
    return (
      <a 
        href={updateAvailable.url} 
        target="_blank" 
        rel="noopener noreferrer"
        onClick={handleUpdateClick}
        className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 text-[10px] font-bold animate-pulse hover:bg-red-500/30 transition-colors cursor-pointer"
        title="클릭하여 최신 버전 자동 업데이트 또는 설치 파일(.exe) 다운로드"
        style={{ WebkitAppRegion: "no-drag" } as any}
      >
        <span>🚀 업데이트: {updateAvailable.latest}</span>
      </a>
    );
  };

  useEffect(() => {
    if ((window as any).electron?.ipcRenderer) {
      (window as any).electron.ipcRenderer.invoke('get-app-mode')
        .then((mode: any) => {
           setAppEnvMode(mode);
           if (mode === 'class') {
             setSchoolConfig((prev: any) => {
               if (prev.currentGrade && prev.currentClass) {
                 setTimeout(() => setViewMode('classroom'), 0);
               }
               return prev;
             });
           }
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableVoices(voices);
    };
    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.warn(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };
  
  const [currentTime, setCurrentTime] = useState(new Date());

  const [schoolConfig, setSchoolConfig] = useState(() => {
    let parsed: any = {};
    try {
      const saved = localStorage.getItem('school_config');
      if (saved) parsed = JSON.parse(saved);
    } catch (e) {}

    const getStoredKey = (prop: string, dedicatedKey: string, fallback: string = '') => {
      if (parsed[prop] && typeof parsed[prop] === 'string' && parsed[prop].trim().length > 0) {
        return parsed[prop].trim();
      }
      try {
        const val = localStorage.getItem(dedicatedKey);
        if (val && val.trim().length > 0) return val.trim();
      } catch (e) {}
      return fallback;
    };

    return { 
      schoolName: parsed.schoolName || (schoolFirebaseBoot.isCustom ? (schoolFirebaseBoot.customProfile?.schoolLabel || '우리 학교') : '사직여자고등학교'), 
      schoolLevel: parsed.schoolLevel || 'high',
      gradeCounts: parsed.gradeCounts || { 1: 8, 2: 8, 3: 8, 4: 8, 5: 8, 6: 8 },
      currentGrade: parsed.currentGrade || Number(urlG) || 0, 
      currentClass: parsed.currentClass || Number(urlC) || 0,
      classroomTheme: parsed.classroomTheme || 'default',
      appinServerUrl: parsed.appinServerUrl || '',
      neisApiKey: getStoredKey('neisApiKey', 'school_neis_api_key'),
      geminiApiKey: getStoredKey('geminiApiKey', 'school_ai_gemini_api_key'),
      aiProvider: getStoredKey('aiProvider', 'school_ai_provider', 'gemini') as any,
      geminiThinkingLevel: getStoredKey('geminiThinkingLevel', 'school_ai_thinking_level', 'HIGH'),
      geminiModel: getStoredKey('geminiModel', 'school_ai_gemini_model', 'gemini-3.8-flash'),
      openrouterApiKey: getStoredKey('openrouterApiKey', 'school_ai_openrouter_api_key'),
      openrouterModel: getStoredKey('openrouterModel', 'school_ai_openrouter_model', 'openai/o3'),
      chatgptApiKey: getStoredKey('chatgptApiKey', 'school_ai_chatgpt_api_key'),
      chatgptModel: getStoredKey('chatgptModel', 'school_ai_chatgpt_model', 'o3'),
      claudeApiKey: getStoredKey('claudeApiKey', 'school_ai_claude_api_key'),
      claudeModel: getStoredKey('claudeModel', 'school_ai_claude_model', 'claude-opus-4-6'),
      groqApiKey: getStoredKey('groqApiKey', 'school_ai_groq_api_key'),
      groqModel: getStoredKey('groqModel', 'school_ai_groq_model', 'deepseek-r1-distill-llama-70b'),
      eduCode: parsed.eduCode !== undefined ? parsed.eduCode : (schoolFirebaseBoot.isCustom ? '' : 'C10'),
      schoolCode: parsed.schoolCode !== undefined ? parsed.schoolCode : (schoolFirebaseBoot.isCustom ? '' : '7150144'),
      adminPin: parsed.adminPin || '0000',
      ttsVoiceURI: parsed.ttsVoiceURI || '',
      ttsRate: parsed.ttsRate !== undefined ? parsed.ttsRate : 0.75,
      popupTimeout: parsed.popupTimeout !== undefined ? parsed.popupTimeout : 60,
      forcePopupDuringClass: parsed.forcePopupDuringClass !== undefined ? Boolean(parsed.forcePopupDuringClass) : false,
      displayDayOverride: parsed.displayDayOverride || ''
    };
  });

  const [classRosters, setClassRosters] = useState<Record<string, string[]>>(() => {
    const saved = localStorage.getItem('class_rosters_map');
    if (saved) return JSON.parse(saved);
    if (schoolFirebaseBoot.isCustom) return {};
    return {
      "2-8": [
        '1번 금리예', '2번 김아연', '3번 김혜원', '4번 문소정', '5번 박비주안', '6번 박서연', 
        '7번 박서윤', '8번 박시은', '9번 박제린', '10번 박채희', '11번 백서연', '12번 석지민', 
        '13번 석채영', '14번 성보경', '15번 성예원', '16번 양다현', '17번 우다경', '18번 유예서'
      ]
    };
  });

  const [dailySchedule, setDailySchedule] = useState(() => {
    const saved = localStorage.getItem('daily_schedule');
    return saved ? JSON.parse(saved) : {
      1: { startH: '08', startM: '40', endH: '09', endM: '30' },
      2: { startH: '09', startM: '40', endH: '10', endM: '30' },
      3: { startH: '10', startM: '40', endH: '11', endM: '30' },
      4: { startH: '11', startM: '40', endH: '12', endM: '30' },
      5: { startH: '13', startM: '30', endH: '14', endM: '20' },
      6: { startH: '14', startM: '30', endH: '15', endM: '20' },
      7: { startH: '15', startM: '30', endH: '16', endM: '20' },
    };
  });

  // 💡 [안전망 추가] 로딩할 때 저장소가 비정상적으로 크면(쓰레기 데이터) 자동으로 비워줍니다.
  const [classPopupTimeouts, setClassPopupTimeouts] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('class_popup_timeouts');
    return saved ? JSON.parse(saved) : {};
  });
  const [tempClassPopupTimeouts, setTempClassPopupTimeouts] = useState<Record<string, number>>(classPopupTimeouts);

  const [classroomZoom, setClassroomZoom] = useState<number | 'auto'>(() => {
    try {
      const saved = localStorage.getItem('classroom_zoom');
      if (saved) {
        if (saved === 'auto') return 'auto';
        const parsed = parseFloat(saved);
        return isNaN(parsed) ? 'auto' : parsed;
      }
    } catch (e) {}
    return 'auto';
  });

  const [calculatedZoom, setCalculatedZoom] = useState<number>(1.0);

  useEffect(() => {
    if (classroomZoom !== 'auto') {
      setCalculatedZoom(classroomZoom);
      return;
    }

    const calculateAutoZoom = () => {
      // 1920x1080 (Full HD) baseline so fullscreen and windowed modes never clip vertically or horizontally
      const targetWidth = 1920;
      const targetHeight = 1080;
      const currentWidth = window.innerWidth;
      const currentHeight = window.innerHeight;
      
      let zoom = Math.min(currentWidth / targetWidth, currentHeight / targetHeight);
      zoom = Math.max(0.5, Math.min(1.5, zoom));
      setCalculatedZoom(zoom);
    };

    calculateAutoZoom();
    const timer = setTimeout(calculateAutoZoom, 150);
    window.addEventListener('resize', calculateAutoZoom);
    document.addEventListener('fullscreenchange', calculateAutoZoom);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', calculateAutoZoom);
      document.removeEventListener('fullscreenchange', calculateAutoZoom);
    };
  }, [classroomZoom, isFullscreen]);

  const [timetableDetails, setTimetableDetails] = useState<Record<string, { location: string, memo: string, date?: string }>>(() => {
    try {
      const saved = localStorage.getItem('timetable_details');
      if (saved) {
        const parsed = JSON.parse(saved);
        const todayKeyStr = getTodayDateKey();
        const valid: Record<string, { location: string, memo: string, date?: string }> = {};
        let hasExpired = false;
        Object.entries(parsed).forEach(([key, val]: [string, any]) => {
          if (key === '_updatedAt') return;
          if (val && typeof val === 'object' && (val.location || val.memo)) {
            if (val.date === todayKeyStr) {
              valid[key] = val;
            } else {
              hasExpired = true;
            }
          }
        });
        if (hasExpired) {
          try { localStorage.setItem('timetable_details', JSON.stringify(valid)); } catch(e) {}
        }
        return valid;
      }
    } catch(e) {}
    return {};
  });

  const [subjectModal, setSubjectModal] = useState<{ isOpen: boolean; period: number; subject: string; location: string; memo: string }>({ isOpen: false, period: 0, subject: '', location: '', memo: '' });

  const [classTimetables, setClassTimetables] = useState<Record<string, Record<string, Record<number, string>>>>(() => {
    const saved = localStorage.getItem('class_timetables_map');
    if (saved) {
      if (saved.length > 500000) {
        console.warn("시간표 저장소 용량 초과 감지! 자동 초기화합니다.");
        localStorage.removeItem('class_timetables_map');
        return {};
      }
      try { return JSON.parse(saved); } catch(e) { return {}; }
    }
    return {};
  });

  const [meals, setMeals] = useState<Record<string, {lunch: string[], dinner: string[]}>>(() => {
    const saved = localStorage.getItem('meal_data');
    if (saved) {
      if (saved.length > 500000) {
        console.warn("급식 저장소 용량 초과 감지! 자동 초기화합니다.");
        localStorage.removeItem('meal_data');
        return {};
      }
      try { return JSON.parse(saved); } catch(e) { return {}; }
    }
    return {};
  });

  const [customCallPresets, setCustomCallPresets] = useState<string[]>(() => {
    const saved = localStorage.getItem('custom_call_presets');
    return saved ? JSON.parse(saved) : ['교무실로 오세요', '수행평가 평가지 가지고 오세요', '상담이 있으니 교무실로 오세요', '프린트물을 챙겨가세요', '긴급 호출입니다. 즉시 교무실로 오세요'];
  });
  const [tempCustomCallPresets, setTempCustomCallPresets] = useState<string[]>(customCallPresets);

  const DEFAULT_EMPTY_ANNOUNCEMENT = '조례사항 없습니다.\n오늘 하루도 즐겁게 열심히 공부합시다~';
  const hasActiveAnnouncement = (text?: string | null): boolean => {
    if (!text) return false;
    const trimmed = String(text).trim();
    return trimmed.length > 0 && trimmed !== DEFAULT_EMPTY_ANNOUNCEMENT;
  };

  const [announcement, setAnnouncement] = useState('');
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const isPopupOpenRef = useRef(isPopupOpen);
  useEffect(() => {
    isPopupOpenRef.current = isPopupOpen;
  }, [isPopupOpen]);
  const [pendingAnnouncements, setPendingAnnouncements] = useState<{id: string, text: string, time: number, duration?: number, color?: string, media?: MediaSharePayload | null}[]>(() => {
    try {
      const saved = localStorage.getItem('pending_announcements_queue');
      if (saved) {
        const parsed = JSON.parse(saved);
        const todayStr = getTodayDateKey();
        const validAnnouncements = parsed.filter((ann: any) => {
          if (!ann || !ann.time) return false;
          const annDateStr = getTodayDateKey(new Date(ann.time));
          return annDateStr === todayStr && (Date.now() - ann.time < 12 * 60 * 60 * 1000);
        });
        
        // 만약 오래된 알림이 지워졌다면 로컬스토리지도 업데이트
        if (validAnnouncements.length !== parsed.length) {
          localStorage.setItem('pending_announcements_queue', JSON.stringify(validAnnouncements));
        }
        return validAnnouncements;
      }
      return [];
    } catch(e) {
      return [];
    }
  });
  const [currentAnnouncementDuration, setCurrentAnnouncementDuration] = useState<number | null>(null);
  const [currentAnnouncementColor, setCurrentAnnouncementColor] = useState<string>('rose');
  const [currentAnnouncementMedia, setCurrentAnnouncementMedia] = useState<MediaSharePayload | null>(null);
  const [remoteLocalMediaPreview, setRemoteLocalMediaPreview] = useState<MediaSharePayload | null>(null);
  const [scheduledBroadcasts, setScheduledBroadcasts] = useState<ScheduledBroadcastItem[]>([]);
  const firedScheduledIdsRef = useRef<Set<string>>(new Set());
  const [popupCountdown, setPopupCountdown] = useState<number | null>(null);
  const [sendSuccessToast, setSendSuccessToast] = useState(false);
  const [sendSuccessMessage, setSendSuccessMessage] = useState<string>('전송 완료! 교실 알림판에 팝업이 표시됩니다.');
  const [memoSuccessToast, setMemoSuccessToast] = useState(false);
  const [saveSuccessToast, setSaveSuccessToast] = useState(false);
  const [isExited, setIsExited] = useState(false);

  const [selectedStudent, setSelectedStudent] = useState<string[]>([]);
  const [selectedStudentsByClass, setSelectedStudentsByClass] = useState<Record<string, string[]>>({});
  const [selectedCallMessage, setSelectedCallMessage] = useState<string>('교무실로 오세요');
  const [teacherName, setTeacherName] = useState<string>('');
  const [locationName, setLocationName] = useState<string>('교무실');
  const [customAnnouncement, setCustomAnnouncement] = useState<string>('');
  const [isGlobalSend, setIsGlobalSend] = useState<boolean>(false);
  const [globalTargetGrades, setGlobalTargetGrades] = useState<number[]>([]);
  const [isForcePopupSend, setIsForcePopupSend] = useState<boolean>(false);
  const [selectedPopupColor, setSelectedPopupColor] = useState<'rose' | 'blue' | 'emerald' | 'amber' | 'purple'>('rose');
  const [remoteDayOfWeek, setRemoteDayOfWeek] = useState<string>(() => {
    const d = new Date().getDay();
    return (d >= 1 && d <= 5) ? String(d) : '1';
  });
  const [remoteTheme, setRemoteTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('remote_theme_mode') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const toggleRemoteTheme = () => {
    setRemoteTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('remote_theme_mode', next); } catch {}
      return next;
    });
  };

  const [adminDate, setAdminDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  const adminDateKey = adminDate.replace(/-/g, '');
  const [adminTimetableDay, setAdminTimetableDay] = useState<string>(() => {
    const d = new Date().getDay();
    return (d >= 1 && d <= 5) ? String(d) : '1';
  });

  useEffect(() => {
    const dayVal = String(new Date(adminDate).getDay());
    if (dayVal === '0' || dayVal === '6') {
      setAdminTimetableDay('1');
    } else {
      setAdminTimetableDay(dayVal);
    }
  }, [adminDate]);

  const [adminSchoolName, setAdminSchoolName] = useState(schoolConfig.schoolName);
  const [adminSchoolLevel, setAdminSchoolLevel] = useState<'elementary' | 'middle' | 'high'>(schoolConfig.schoolLevel || 'high');
  const [adminGradeCounts, setAdminGradeCounts] = useState(schoolConfig.gradeCounts);
  const [adminNeisApiKey, setAdminNeisApiKey] = useState(() => (typeof localStorage !== 'undefined' ? localStorage.getItem('school_neis_api_key') : null) || schoolConfig.neisApiKey || '');
  const [adminGeminiApiKey, setAdminGeminiApiKey] = useState(() => (typeof localStorage !== 'undefined' ? localStorage.getItem('school_ai_gemini_api_key') : null) || schoolConfig.geminiApiKey || '');
  const [adminGeminiThinkingLevel, setAdminGeminiThinkingLevel] = useState<string>((schoolConfig as any).geminiThinkingLevel || (typeof localStorage !== 'undefined' ? localStorage.getItem('school_ai_thinking_level') || 'HIGH' : 'HIGH'));
  const [adminGeminiModel, setAdminGeminiModel] = useState<string>((schoolConfig as any).geminiModel || (typeof localStorage !== 'undefined' ? localStorage.getItem('school_ai_gemini_model') || 'gemini-3.8-flash' : 'gemini-3.8-flash'));
  const [adminAiProvider, setAdminAiProvider] = useState<'gemini' | 'openrouter' | 'chatgpt' | 'claude' | 'groq'>((schoolConfig as any).aiProvider || (typeof localStorage !== 'undefined' ? (localStorage.getItem('school_ai_provider') as any) || 'gemini' : 'gemini'));
  const [adminOpenrouterApiKey, setAdminOpenrouterApiKey] = useState<string>(() => (typeof localStorage !== 'undefined' ? localStorage.getItem('school_ai_openrouter_api_key') : null) || (schoolConfig as any).openrouterApiKey || '');
  const [adminOpenrouterModel, setAdminOpenrouterModel] = useState<string>((schoolConfig as any).openrouterModel || (typeof localStorage !== 'undefined' ? localStorage.getItem('school_ai_openrouter_model') || 'openai/o3' : 'openai/o3'));
  const [adminChatgptApiKey, setAdminChatgptApiKey] = useState<string>(() => (typeof localStorage !== 'undefined' ? localStorage.getItem('school_ai_chatgpt_api_key') : null) || (schoolConfig as any).chatgptApiKey || '');
  const [adminChatgptModel, setAdminChatgptModel] = useState<string>((schoolConfig as any).chatgptModel || (typeof localStorage !== 'undefined' ? localStorage.getItem('school_ai_chatgpt_model') || 'o3' : 'o3'));
  const [adminClaudeApiKey, setAdminClaudeApiKey] = useState<string>(() => (typeof localStorage !== 'undefined' ? localStorage.getItem('school_ai_claude_api_key') : null) || (schoolConfig as any).claudeApiKey || '');
  const [adminClaudeModel, setAdminClaudeModel] = useState<string>((schoolConfig as any).claudeModel || (typeof localStorage !== 'undefined' ? localStorage.getItem('school_ai_claude_model') || 'claude-opus-4-6' : 'claude-opus-4-6'));
  const [adminGroqApiKey, setAdminGroqApiKey] = useState(() => (typeof localStorage !== 'undefined' ? localStorage.getItem('school_ai_groq_api_key') : null) || (schoolConfig as any).groqApiKey || '');
  const [adminGroqModel, setAdminGroqModel] = useState<string>((schoolConfig as any).groqModel || (typeof localStorage !== 'undefined' ? localStorage.getItem('school_ai_groq_model') || 'deepseek-r1-distill-llama-70b' : 'deepseek-r1-distill-llama-70b'));
  const [discoveredModelsMap, setDiscoveredModelsMap] = useState<Record<string, Array<{ id: string; label: string }>>>({});
  const [aiModelAutoNotice, setAiModelAutoNotice] = useState<string>('');
  const [isDiscoveringModels, setIsDiscoveringModels] = useState<boolean>(false);
  const [showAiApiKey, setShowAiApiKey] = useState<boolean>(false);
  const discoverDebounceRef = useRef<any>(null);

  const DEFAULT_REASONING_MODELS: Record<'gemini' | 'openrouter' | 'chatgpt' | 'claude' | 'groq', Array<{ id: string; label: string }>> = {
    gemini: [
      { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (최신 초고속 심층 사고 모델 · 기본 추천)' },
      { id: 'gemini-4-argon', label: 'Gemini 4 Argon (최상위 플래그십 고차원 사고/추론 모델)' },
      { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview (정밀 복합 추론 모델)' },
      { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash Lite (경량 초고속 모델)' }
    ],
    openrouter: [
      { id: 'openai/o3', label: 'OpenAI o3 (OpenRouter 최신 최상위 심층 사고 모델 · 추천)' },
      { id: 'anthropic/claude-opus-4-6', label: 'Anthropic Claude Opus 4.6 (Extended Thinking 최고 추론)' },
      { id: 'anthropic/claude-3.7-sonnet:thinking', label: 'Claude 3.7 Sonnet Thinking (심층 사고 전용)' },
      { id: 'google/gemini-2.5-pro', label: 'Google Gemini 2.5 Pro (대용량 정밀 사고 모델)' },
      { id: 'deepseek/deepseek-r1', label: 'DeepSeek R1 (초고성능 추론 특화 사고 모델)' },
      { id: 'openrouter/auto', label: 'OpenRouter Auto (최신 최상위 사고 모델 자동 라우팅)' }
    ],
    chatgpt: [
      { id: 'o3', label: 'OpenAI o3 (최신 최상위 심층 사고/추론 모델 · 추천)' },
      { id: 'o4-mini', label: 'OpenAI o4-mini (초고속 시각·수리 추론 사고 모델)' },
      { id: 'gpt-5', label: 'GPT-5 (최신 플래그십 통합 추론 모델)' },
      { id: 'gpt-4.1', label: 'GPT-4.1 (고정밀 멀티모달 분석 모델)' },
      { id: 'gpt-4o', label: 'GPT-4o (옴니 멀티모달 비전/텍스트 모델)' }
    ],
    claude: [
      { id: 'claude-opus-4-6', label: 'Claude Opus 4.6 (최신 최상위 Extended Thinking 사고 모델 · 추천)' },
      { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5 (고성능 하이브리드 심층 사고 모델)' },
      { id: 'claude-3-7-sonnet-latest', label: 'Claude 3.7 Sonnet Latest (Extended Thinking 추론 모델)' },
      { id: 'claude-3-5-sonnet-latest', label: 'Claude 3.5 Sonnet Latest (고속 비전·문서 분석)' }
    ],
    groq: [
      { id: 'deepseek-r1-distill-llama-70b', label: 'DeepSeek R1 Distill Llama 70B (최신 심층 사고/추론 모델 · 추천)' },
      { id: 'qwen-qwq-32b', label: 'Qwen QwQ 32B (고성능 수리·논리 사고 모델)' },
      { id: 'meta-llama/llama-4-maverick-17b-128e-instruct', label: 'Llama 4 Maverick 17B (최신 멀티모달 비전/추론 모델)' },
      { id: 'meta-llama/llama-4-scout-17b-16e-instruct', label: 'Llama 4 Scout 17B (초고속 멀티모달 비전/추론)' },
      { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile (70B 고정밀 범용 분석)' }
    ]
  };

  // ⚡ 새 API 키 입력 또는 제공업체 변경 시 자동으로 최신 사고(Reasoning) 모델 및 HIGH 사고 수준으로 즉시 업데이트
  const autoUpgradeToLatestReasoningModel = (
    targetProvider: 'gemini' | 'openrouter' | 'chatgpt' | 'claude' | 'groq',
    rawNewKey: string,
    isNewKeyInput = true
  ) => {
    const trimmedKey = rawNewKey.trim();
    const defaultTopModel = DEFAULT_REASONING_MODELS[targetProvider][0].id;
    const initialModel = targetProvider === 'gemini' ? (trimmedKey ? 'gemini-4-argon' : 'gemini-3.8-flash') : defaultTopModel;

    // 1. 즉시 기본 최상위 사고 모델 및 최고 사고 수준(HIGH)으로 선반영
    setAdminGeminiThinkingLevel('HIGH');
    if (targetProvider === 'gemini') { setAdminGeminiApiKey(trimmedKey); setAdminGeminiModel(initialModel); }
    if (targetProvider === 'openrouter') { setAdminOpenrouterApiKey(trimmedKey); setAdminOpenrouterModel(defaultTopModel); }
    if (targetProvider === 'chatgpt') { setAdminChatgptApiKey(trimmedKey); setAdminChatgptModel(defaultTopModel); }
    if (targetProvider === 'claude') { setAdminClaudeApiKey(trimmedKey); setAdminClaudeModel(defaultTopModel); }
    if (targetProvider === 'groq') { setAdminGroqApiKey(trimmedKey); setAdminGroqModel(defaultTopModel); }

    // 💡 [핵심] 키 입력 즉시 전용 로컬스토리지 및 school_config에 영구 보존하여 새로고침 시에도 절대 유실되지 않도록 보장
    try {
      localStorage.setItem(`school_ai_${targetProvider}_api_key`, trimmedKey);
      localStorage.setItem('school_ai_provider', targetProvider);
      localStorage.setItem(`school_ai_${targetProvider}_model`, initialModel);
      localStorage.setItem('school_ai_thinking_level', 'HIGH');

      const saved = JSON.parse(localStorage.getItem('school_config') || '{}');
      const updatedConfig = {
        ...saved,
        aiProvider: targetProvider,
        geminiThinkingLevel: 'HIGH',
        ...(targetProvider === 'gemini' ? { geminiApiKey: trimmedKey, geminiModel: initialModel } : {}),
        ...(targetProvider === 'openrouter' ? { openrouterApiKey: trimmedKey, openrouterModel: initialModel } : {}),
        ...(targetProvider === 'chatgpt' ? { chatgptApiKey: trimmedKey, chatgptModel: initialModel } : {}),
        ...(targetProvider === 'claude' ? { claudeApiKey: trimmedKey, claudeModel: initialModel } : {}),
        ...(targetProvider === 'groq' ? { groqApiKey: trimmedKey, groqModel: initialModel } : {})
      };
      localStorage.setItem('school_config', JSON.stringify(updatedConfig));
      setSchoolConfig(updatedConfig);
    } catch (e) {}

    if (isNewKeyInput && trimmedKey.length >= 8) {
      setAiModelAutoNotice(`⚡ 새 API 키 저장 완료: [${targetProvider.toUpperCase()}] 최신 사고 모델(${initialModel}) 및 최고 사고 수준(HIGH) 자동 적용 중...`);
    }

    if (discoverDebounceRef.current) clearTimeout(discoverDebounceRef.current);
    discoverDebounceRef.current = setTimeout(async () => {
      setIsDiscoveringModels(true);
      try {
        const res = await fetch('/api/ai/discover-models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: targetProvider, apiKey: trimmedKey })
        });
        const data = await res.json();
        if (data?.success && Array.isArray(data.models) && data.models.length > 0) {
          setDiscoveredModelsMap(prev => ({ ...prev, [targetProvider]: data.models }));
          const bestModel = data.latestReasoningModel || data.models[0].id;
          setAdminGeminiThinkingLevel('HIGH');
          if (targetProvider === 'gemini') setAdminGeminiModel(bestModel);
          if (targetProvider === 'openrouter') setAdminOpenrouterModel(bestModel);
          if (targetProvider === 'chatgpt') setAdminChatgptModel(bestModel);
          if (targetProvider === 'claude') setAdminClaudeModel(bestModel);
          if (targetProvider === 'groq') setAdminGroqModel(bestModel);

          // 최신 모델 ID도 영구 저장
          try {
            localStorage.setItem(`school_ai_${targetProvider}_model`, bestModel);
            localStorage.setItem(`school_ai_${targetProvider}_api_key`, trimmedKey);
          } catch(e) {}

          setSchoolConfig(prev => {
            const updated: any = {
              ...prev,
              aiProvider: targetProvider,
              geminiThinkingLevel: 'HIGH',
              ...(targetProvider === 'gemini' ? { geminiApiKey: trimmedKey, geminiModel: bestModel } : {}),
              ...(targetProvider === 'openrouter' ? { openrouterApiKey: trimmedKey, openrouterModel: bestModel } : {}),
              ...(targetProvider === 'chatgpt' ? { chatgptApiKey: trimmedKey, chatgptModel: bestModel } : {}),
              ...(targetProvider === 'claude' ? { claudeApiKey: trimmedKey, claudeModel: bestModel } : {}),
              ...(targetProvider === 'groq' ? { groqApiKey: trimmedKey, groqModel: bestModel } : {})
            };
            try { localStorage.setItem('school_config', JSON.stringify(updated)); } catch (e) {}
            return updated;
          });

          setAiModelAutoNotice(
            `✅ [${targetProvider.toUpperCase()}] API 키 저장 및 최신 사고 모델("${bestModel}" · HIGH) 자동 업데이트 완료!`
          );
        }
      } catch (e) {
        console.warn('Model auto discovery warning:', e);
      } finally {
        setIsDiscoveringModels(false);
      }
    }, 350);
  };
  const [adminDisplayDayOverride, setAdminDisplayDayOverride] = useState<string>((schoolConfig as any).displayDayOverride || '');
  const [adminEduCode, setAdminEduCode] = useState(schoolConfig.eduCode);
  const [adminSchoolCode, setAdminSchoolCode] = useState(schoolConfig.schoolCode);
  const [adminTtsVoiceURI, setAdminTtsVoiceURI] = useState(schoolConfig.ttsVoiceURI || '');
  const [adminTtsRate, setAdminTtsRate] = useState(schoolConfig.ttsRate !== undefined ? schoolConfig.ttsRate : 0.75);
  const [adminPopupTimeout, setAdminPopupTimeout] = useState(schoolConfig.popupTimeout !== undefined ? schoolConfig.popupTimeout : 60);
  const [adminForcePopupDuringClass, setAdminForcePopupDuringClass] = useState<boolean>(Boolean(schoolConfig.forcePopupDuringClass));
  const [adminPinInput, setAdminPinInput] = useState(schoolConfig.adminPin);
  const [adminClassroomTheme, setAdminClassroomTheme] = useState(schoolConfig.classroomTheme || 'default');
  const [adminAppinServerUrl, setAdminAppinServerUrl] = useState(schoolConfig.appinServerUrl || '');
  const [adminRiroUrl, setAdminRiroUrl] = useState<string>((schoolConfig as any).riroUrl || '');
  const [adminRiroId, setAdminRiroId] = useState<string>((schoolConfig as any).riroId || '');
  const [adminRiroPw, setAdminRiroPw] = useState<string>((schoolConfig as any).riroPw || '');
  const [riroPasteText, setRiroPasteText] = useState<string>('');
  const [showRiroPasteBox, setShowRiroPasteBox] = useState<boolean>(false);
  const [riroTargetMealType, setRiroTargetMealType] = useState<'lunch' | 'dinner'>('lunch');
  const [riroStatus, setRiroStatus] = useState<{ type: 'info' | 'success' | 'warning' | 'error'; message: string } | null>(null);
  const [appinDatStatus, setAppinDatStatus] = useState<{ type: 'info' | 'success' | 'warning' | 'error'; message: string } | null>(null);
  const [appinDatPreview, setAppinDatPreview] = useState<string>('');
  const [appinAutoWatchActive, setAppinAutoWatchActive] = useState<boolean>(false);
  const [appinAutoWatchInfo, setAppinAutoWatchInfo] = useState<string>('');
  const appinFileHandleRef = useRef<any>(null);
  const appinLastModifiedRef = useRef<number>(0);

  const [editTargetGrade, setEditTargetGrade] = useState(schoolConfig.currentGrade);
  const [editTargetClass, setEditTargetClass] = useState(schoolConfig.currentClass);
  const [newStudentNum, setNewStudentNum] = useState<string>('1');
  const [newStudentNameOnly, setNewStudentNameOnly] = useState<string>('');

  const [tempClassRosters, setTempClassRosters] = useState(classRosters);
  const [tempDailySchedule, setTempDailySchedule] = useState(dailySchedule);
  const [tempClassTimetables, setTempClassTimetables] = useState(classTimetables);
  const [tempMeals, setTempMeals] = useState(meals);

  const [timetableFileName, setTimetableFileName] = useState('');
  const [mealFileName, setMealFileName] = useState('');
  const [isNeisLoading, setIsNeisLoading] = useState(false);
  const [rememberChoice, setRememberChoice] = useState(false);
  const [pinModal, setPinModal] = useState({ isOpen: false, input: '', error: '' });

  const lastSyncTimeRef = useRef<number>(Date.now());

  const todayStr = `${currentTime.getFullYear()}${String(currentTime.getMonth() + 1).padStart(2, '0')}${String(currentTime.getDate()).padStart(2, '0')}`;
  const currentKey = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
  
  let todayMealsObj = meals[todayStr];
  if (!todayMealsObj && (meals as any).lunch) todayMealsObj = meals as any;
  if (!todayMealsObj) todayMealsObj = { lunch: ['오늘의 급식 정보가 없습니다.'], dinner: ['오늘의 급식 정보가 없습니다.'] };

  const currentDayNum = currentTime.getDay();
  // 주말(0: 일요일, 6: 토요일)일 경우 테스트 및 기본 표시를 위해 월요일(1) 기준 표시
  const realDayOfWeekStr = (currentDayNum >= 1 && currentDayNum <= 5) ? String(currentDayNum) : '1';
  const currentDayOfWeekStr = schoolConfig.displayDayOverride || realDayOfWeekStr;
  let todayTimetableObj = classTimetables[currentKey]?.[currentDayOfWeekStr];
  if (!todayTimetableObj || Object.values(todayTimetableObj).every(v => v === '-')) {
    todayTimetableObj = classTimetables[currentKey]?.['1'] || todayTimetableObj;
  }
  if (!todayTimetableObj) todayTimetableObj = { 1: '-', 2: '-', 3: '-', 4: '-', 5: '-', 6: '-', 7: '-' };

  const currentStudents = classRosters[currentKey] || [];

  const editKey = `${editTargetGrade}-${editTargetClass}`;
  const editTargetStudents = tempClassRosters[editKey] || [];
  const currentAdminTimetable = tempClassTimetables[editKey]?.[adminTimetableDay] || { 1: '-', 2: '-', 3: '-', 4: '-', 5: '-', 6: '-', 7: '-' };
  const currentAdminMeals = tempMeals[adminDateKey] || { lunch: [], dinner: [] };

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const lastActiveDateRef = useRef<string>(localStorage.getItem('last_active_date') || getTodayDateKey());

  // 💡 [매일 자동 초기화] 자정(00시/24:00)이 지나거나 새 날짜가 되었을 때 각 반 메모장 및 과거 데이터 자동 청소
  useEffect(() => {
    const today = getTodayDateKey(currentTime);
    try {
      if (!localStorage.getItem('last_active_date')) {
        localStorage.setItem('last_active_date', today);
      }
    } catch(e) {}

    if (lastActiveDateRef.current !== today) {
      console.log(`[매일 자동 초기화] 날짜가 ${lastActiveDateRef.current}에서 ${today}로 변경되어 모든 학급 시간표 메모 및 이전 호출 내역을 초기화합니다.`);
      lastActiveDateRef.current = today;
      try { localStorage.setItem('last_active_date', today); } catch(e) {}

      // 1. 어제 보낸 호출/전달사항 및 알림 대기열 초기화
      lastSyncTimeRef.current = 0;
      setAnnouncement('');
      setCurrentAnnouncementMedia(null);
      setIsPopupOpen(false);
      setPendingAnnouncements([]);
      try { localStorage.removeItem('pending_announcements_queue'); } catch(e) {}

      // 2. 각 반 시간표 이동수업 장소 및 알림 메모(timetableDetails) 전체 초기화
      setTimetableDetails({});
      try { localStorage.removeItem('timetable_details'); } catch(e) {}
      syncGlobalData({ timetableDetails: {} });
    }
  }, [currentTime, db]);

  // 💡 [매일 급식 자동 연동] 오늘 날짜의 급식 데이터가 비어있고 NEIS API 키가 설정되어 있으면 이번 달 급식을 자동으로 가져옵니다.
  const autoMealFetchedRef = useRef<string>('');
  useEffect(() => {
    const todayMeal = meals[todayStr];
    const isEmptyMeal = !todayMeal || (
      (!todayMeal.lunch || todayMeal.lunch.length === 0 || todayMeal.lunch[0] === '오늘의 급식 정보가 없습니다.') &&
      (!todayMeal.dinner || todayMeal.dinner.length === 0 || todayMeal.dinner[0] === '오늘의 급식 정보가 없습니다.')
    );
    if (!isEmptyMeal) return;
    if (autoMealFetchedRef.current === todayStr) return;

    if (schoolConfig.neisApiKey && schoolConfig.eduCode && schoolConfig.schoolCode) {
      autoMealFetchedRef.current = todayStr;
      const yearMonth = todayStr.substring(0, 6);
      const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?KEY=${schoolConfig.neisApiKey}&Type=json&pSize=100&ATPT_OFCDC_SC_CODE=${schoolConfig.eduCode}&SD_SCHUL_CODE=${schoolConfig.schoolCode}&MLSV_FROM_YMD=${yearMonth}01&MLSV_TO_YMD=${yearMonth}31`;
      fetch(url)
        .then(r => r.json())
        .then(data => {
          if (data?.mealServiceDietInfo?.[1]?.row) {
            const rows = data.mealServiceDietInfo[1].row;
            const fetchedMeals: Record<string, { lunch: string[]; dinner: string[] }> = {};
            rows.forEach((row: any) => {
              const ymd = row.MLSV_YMD;
              if (!ymd) return;
              if (!fetchedMeals[ymd]) {
                fetchedMeals[ymd] = { lunch: ['급식 없음'], dinner: ['급식 없음'] };
              }
              const cleanedMenu = String(row.DDISH_NM || '')
                .split('<br/>')
                .map((item: string) => item.replace(/\s*\([\d\.,\s]+\)/g, '').replace(/[\d\.]+\*?$/g, '').trim())
                .filter(Boolean);
              if (row.MMEAL_SC_CODE === '2') fetchedMeals[ymd].lunch = cleanedMenu;
              else if (row.MMEAL_SC_CODE === '3') fetchedMeals[ymd].dinner = cleanedMenu;
            });
            if (Object.keys(fetchedMeals).length > 0) {
              setMeals(prev => {
                const merged = { ...prev, ...fetchedMeals };
                try { localStorage.setItem('meal_data', JSON.stringify(merged)); } catch (e) {}
                return merged;
              });
              setTempMeals(prev => ({ ...prev, ...fetchedMeals }));
            }
          }
        })
        .catch(() => {});
    }
  }, [todayStr, meals, schoolConfig.neisApiKey, schoolConfig.eduCode, schoolConfig.schoolCode]);


  useEffect(() => {
    if ((window as any).electron && (window as any).electron.ipcRenderer) {
      (window as any).electron.ipcRenderer.on('timetable-auto-updated', (newData: any) => {
        console.log("[자동 동기화] 압핀 시간표 데이터 수신 완료", newData);
        setClassTimetables(newData);
        setTempClassTimetables(newData);
        try {
          localStorage.setItem('class_timetables_map', JSON.stringify(newData));
        } catch(e) {}
        
        syncGlobalData({ classTimetables: newData });
      });
    }
  }, [db]);

  const applyIncomingGlobalData = (data: any) => {
    console.log("Classroom received sync data:", JSON.stringify(data));
    if (!data || typeof data !== 'object') return;
    if (data.forceReloadAt && Number(data.forceReloadAt) > mountTimeRef.current) {
      if (viewModeRef.current !== 'remote' && viewModeRef.current !== 'admin') {
        mountTimeRef.current = Number(data.forceReloadAt);
        window.location.reload();
        return;
      }
    }
    if (data.schoolConfig) {
      setSchoolConfig(prev => {
        const isProtectedMode = viewModeRef.current === 'remote' || viewModeRef.current === 'admin' || viewModeRef.current === 'classroom';
        const pickKey = (incoming?: string, fallback?: string, dedicatedKey?: string) => {
          if (incoming && typeof incoming === 'string' && incoming.trim().length > 0) return incoming.trim();
          if (fallback && typeof fallback === 'string' && fallback.trim().length > 0) return fallback.trim();
          if (dedicatedKey) {
            try {
              const local = localStorage.getItem(dedicatedKey);
              if (local && local.trim().length > 0) return local.trim();
            } catch (e) {}
          }
          return '';
        };

        const merged = { 
          ...prev, 
          ...data.schoolConfig, 
          // 💡 원격/교실 모드에서는 외부 데이터에 의해 반이 변경되지 않도록 현재 값 유지
          currentGrade: (isProtectedMode && prev.currentGrade) ? prev.currentGrade : (data.schoolConfig.currentGrade || prev.currentGrade || 1), 
          currentClass: (isProtectedMode && prev.currentClass) ? prev.currentClass : (data.schoolConfig.currentClass || prev.currentClass || 1),
          // 🔒 개인 API 키 보호: 외부 동기화 데이터가 빈값('')이더라도 사용자가 설정한 로컬 API 키가 지워지지 않도록 철저히 보존
          geminiApiKey: pickKey(data.schoolConfig.geminiApiKey, prev.geminiApiKey, 'school_ai_gemini_api_key'),
          openrouterApiKey: pickKey(data.schoolConfig.openrouterApiKey, (prev as any).openrouterApiKey, 'school_ai_openrouter_api_key'),
          chatgptApiKey: pickKey(data.schoolConfig.chatgptApiKey, (prev as any).chatgptApiKey, 'school_ai_chatgpt_api_key'),
          claudeApiKey: pickKey(data.schoolConfig.claudeApiKey, (prev as any).claudeApiKey, 'school_ai_claude_api_key'),
          groqApiKey: pickKey(data.schoolConfig.groqApiKey, (prev as any).groqApiKey, 'school_ai_groq_api_key'),
          neisApiKey: pickKey(data.schoolConfig.neisApiKey, prev.neisApiKey, 'school_neis_api_key')
        };
        try { localStorage.setItem('school_config', JSON.stringify(merged)); } catch(e) {}
        return merged;
      });
      if (data.schoolConfig.forcePopupDuringClass !== undefined) {
        setAdminForcePopupDuringClass(Boolean(data.schoolConfig.forcePopupDuringClass));
      }
    }
    if (data.classRosters) {
      setClassRosters(prev => ({ ...prev, ...data.classRosters }));
      try { 
        const current = JSON.parse(localStorage.getItem('class_rosters_map') || '{}');
        localStorage.setItem('class_rosters_map', JSON.stringify({ ...current, ...data.classRosters })); 
      } catch(e) {}
    }
    if (data.dailySchedule) {
      setDailySchedule((prev: any) => {
        if (JSON.stringify(prev) === JSON.stringify(data.dailySchedule)) return prev;
        try { localStorage.setItem('daily_schedule', JSON.stringify(data.dailySchedule)); } catch(e) {}
        return data.dailySchedule;
      });
    }
    if (data.classTimetables) {
      setClassTimetables(prev => ({ ...prev, ...data.classTimetables }));
      setTempClassTimetables(prev => ({ ...prev, ...data.classTimetables }));
      try { 
        const current = JSON.parse(localStorage.getItem('class_timetables_map') || '{}');
        localStorage.setItem('class_timetables_map', JSON.stringify({ ...current, ...data.classTimetables })); 
      } catch(e) {}
    }
    if (data.classPopupTimeouts) {
      setClassPopupTimeouts(prev => {
        const merged = { ...prev, ...data.classPopupTimeouts };
        if (JSON.stringify(prev) === JSON.stringify(merged)) return prev;
        try { localStorage.setItem('class_popup_timeouts', JSON.stringify(merged)); } catch(e) {}
        return merged;
      });
    }
    if (data.timetableDetails) {
      const todayKeyStr = getTodayDateKey();
      const valid: Record<string, { location: string; memo: string; date?: string }> = {};
      let hasExpiredInSync = false;
      Object.entries(data.timetableDetails).forEach(([k, v]: [string, any]) => {
        if (k === '_updatedAt') return;
        if (v && typeof v === 'object' && (v.location || v.memo)) {
          if (v.date === todayKeyStr) {
            valid[k] = v;
          } else {
            hasExpiredInSync = true;
          }
        }
      });
      setTimetableDetails(valid);
      try { localStorage.setItem('timetable_details', JSON.stringify(valid)); } catch(e) {}

      // 💡 서버나 Firebase에 지난 날짜(또는 날짜 미기재)의 잔여 메모가 남아있다면 즉시 정리하여 재부활 방지
      if (hasExpiredInSync) {
        const cleanedPayload = { timetableDetails: { ...valid, _updatedAt: Date.now() } };
        fetch('/api/sync/data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify(cleanedPayload)
        }).catch(() => {});
        if (db) {
          import("firebase/database").then(({ ref: dbRef, update: dbUpdate }) => {
            dbUpdate(dbRef(db, 'globalData'), cleanedPayload).catch(() => {});
          }).catch(() => {});
        }
      }
    }
    if (data.meals) {
      setMeals(data.meals);
      try { localStorage.setItem('meal_data', JSON.stringify(data.meals)); } catch(e) {}
    }
    if (data.customCallPresets) {
      setCustomCallPresets(data.customCallPresets);
      try { localStorage.setItem('custom_call_presets', JSON.stringify(data.customCallPresets)); } catch(e) {}
    }
  };

  const syncGlobalData = (payload: any) => {
    const safePayload = payload?.timetableDetails
      ? { ...payload, timetableDetails: { ...payload.timetableDetails, _updatedAt: Date.now() } }
      : payload;

    applyIncomingGlobalData(safePayload);

    try {
      const bc = new BroadcastChannel('school_call_sync_channel');
      bc.postMessage({ type: 'globalData', data: safePayload });
      bc.close();
    } catch(e) {}

    fetch('/api/sync/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(safePayload)
    }).catch(e => console.warn("Server globalData sync warning:", e));

    if (db) {
      import("firebase/database").then(({ ref: dbRef, update: dbUpdate }) => {
        dbUpdate(dbRef(db, 'globalData'), safePayload).catch((err) => {
          console.warn("Firebase globalData backup warning:", err?.message);
        });
      }).catch(err => console.warn("Firebase import warning:", err?.message));
    }
  };

  const syncAnnouncement = (targetPath: string, payload: any) => {
    // Firebase RTDB는 undefined 필드가 포함되면 쓰기 전체를 거부하므로 안전하게 제거
    const safePayload = JSON.parse(JSON.stringify(payload));
    try {
      const bc = new BroadcastChannel('school_call_sync_channel');
      bc.postMessage({ type: 'announcement', payload: { target: targetPath, announcement: safePayload } });
      bc.close();
    } catch(e) {}

    fetch('/api/sync/announce', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: targetPath, announcement: safePayload })
    }).catch(e => console.warn("Server announcement sync warning:", e));

    if (db) {
      import("firebase/database").then(({ ref: dbRef, set: dbSet }) => {
        const cleanPath = targetPath.startsWith('announcements/') ? targetPath : `announcements/${targetPath}`;
        dbSet(dbRef(db, cleanPath), safePayload).catch((err) => {
          console.warn("Firebase announcement backup warning:", err?.message);
        });
      }).catch(err => console.warn("Firebase import warning:", err?.message));
    }
  };

  useEffect(() => {
    // 1. Initial snapshot from Server
    fetch('/api/sync/data')
      .then(res => res.json())
      .then(res => {
        if (res && res.success && res.globalData && Object.keys(res.globalData).length > 0) {
          applyIncomingGlobalData(res.globalData);
        }
      })
      .catch(e => console.warn("Server initial sync warning:", e));

    // 2. Real-time Server-Sent Events (SSE) stream
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/sync/stream');
      eventSource.addEventListener('globalData', (e) => {
        try {
          const data = JSON.parse(e.data);
          applyIncomingGlobalData(data);
        } catch(err) {}
      });
      eventSource.onmessage = (e) => {
        console.log("SSE raw message:", e.data);
      };
    } catch(e) {
      console.warn("EventSource init warning:", e);
    }

    // 3. BroadcastChannel for instant local tab-to-tab sync
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('school_call_sync_channel');
      bc.onmessage = (e) => {
        if (e.data?.type === 'globalData') {
          applyIncomingGlobalData(e.data.data);
        }
      };
    } catch(e) {}

    // 4. Fallback periodic sync with server every 4 seconds
    const periodicSync = setInterval(() => {
      fetch('/api/sync/data')
        .then(res => res.json())
        .then(res => {
          console.log("Periodic sync received:", JSON.stringify(res));
          if (res && res.success && res.globalData) {
            applyIncomingGlobalData(res.globalData);
          }
        })
        .catch(() => {});
    }, 1500);

    // 5. Firebase onValue as optional fallback
    let firebaseUnsub: (() => void) | null = null;
    if (db) {
      try {
        const globalRef = ref(db, 'globalData');
        firebaseUnsub = onValue(
          globalRef, 
          (snapshot) => {
            const data = snapshot.val();
            if (data) {
              applyIncomingGlobalData(data);
            }
          },
          (error) => {
            console.warn("Firebase globalData subscription warning:", error?.message);
          }
        );
      } catch(e) {
        console.warn("Firebase globalRef init warning:", e);
      }
    }

    return () => {
      if (eventSource) eventSource.close();
      if (bc) bc.close();
      clearInterval(periodicSync);
      if (firebaseUnsub) {
        try { firebaseUnsub(); } catch(e) {}
      }
    };
  }, [db]);

  const getScheduleForPeriod = (p: number) => {
    if (!dailySchedule) return null;
    if (Array.isArray(dailySchedule)) {
      if (dailySchedule.length >= 8) return dailySchedule[p];
      if (dailySchedule.length === 7) return dailySchedule[p - 1];
      return dailySchedule[p] || dailySchedule[p - 1];
    }
    return dailySchedule[p] || dailySchedule[String(p)] || dailySchedule[p - 1];
  };

  const isClassTime = () => {
    const day = currentTime.getDay();
    if (day === 0 || day === 6) return false;

    const currentH = currentTime.getHours();
    const currentM = currentTime.getMinutes();
    const currentTotalM = currentH * 60 + currentM;

    for (let p = 1; p <= 7; p++) {
      const sch = getScheduleForPeriod(p);
      if (sch && sch.startH && sch.startM && sch.endH && sch.endM) {
        const startTotalM = Number(sch.startH) * 60 + Number(sch.startM);
        const endTotalM = Number(sch.endH) * 60 + Number(sch.endM);

        if (currentTotalM >= startTotalM && currentTotalM <= endTotalM) {
          return true;
        }
      }
    }
    return false;
  };

  const wakeLockRef = useRef<any>(null);
  const wakeLockRequestPending = useRef(false);

  useEffect(() => {
    if (viewMode !== 'classroom') return;

    const requestWakeLock = async () => {
      if (wakeLockRequestPending.current) return;
      try {
        if ('wakeLock' in navigator) {
          wakeLockRequestPending.current = true;
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
          console.log("🌞 화면 켜짐 유지(Wake Lock) 활성화: 쉬는 시간입니다.");
        }
      } catch (err) {
      } finally {
        wakeLockRequestPending.current = false;
      }
    };

    const releaseWakeLock = async () => {
      if (wakeLockRef.current && !wakeLockRef.current.released) {
        try {
          await wakeLockRef.current.release();
          wakeLockRef.current = null;
          console.log("🌙 화면 절전 허용(Wake Lock 해제): 수업 시간입니다.");
        } catch (err) {}
      }
    };

    if (!isClassTime()) {
      if (!wakeLockRef.current || wakeLockRef.current.released) {
        requestWakeLock();
      }
    } else {
      releaseWakeLock();
    }
  }, [currentTime, viewMode]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !isClassTime() && viewMode === 'classroom') {
        if (!wakeLockRequestPending.current && 'wakeLock' in navigator) {
           wakeLockRequestPending.current = true;
           (navigator as any).wakeLock.request('screen')
             .then((lock: any) => {
               wakeLockRef.current = lock;
               console.log("🌞 화면 켜짐 유지 재활성화 (탭 복귀)");
             })
             .catch(() => {})
             .finally(() => { wakeLockRequestPending.current = false; });
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [viewMode]);

  const prevIsClassTimeRef = useRef<boolean | null>(null);

  // 💡 [수업시간 ↔ 쉬는 시간 자동 창 제어 시스템]
  // 수업이 종료되면 자동으로 전체화면으로 깨어나 다음 교시 정보/메모를 보여주고, 수업이 시작되면 자동으로 백그라운드로 숨깁니다.
  useEffect(() => {
    if (viewMode !== 'classroom') return;

    const currentClassState = isClassTime();

    if (prevIsClassTimeRef.current === null) {
      prevIsClassTimeRef.current = currentClassState;
      return;
    }

    const day = currentTime.getDay();
    const isWeekday = day >= 1 && day <= 5;

    if (isWeekday) {
      // 1. 수업 종료 -> 쉬는 시간 시작 (true -> false)
      if (prevIsClassTimeRef.current === true && currentClassState === false) {
        console.log("🔔 [수업 종료 감지] 쉬는 시간이 시작되었습니다! 전자칠판 화면을 자동으로 최상위 전체화면으로 복귀합니다.");
        if ((window as any).electron && (window as any).electron.ipcRenderer) {
          (window as any).electron.ipcRenderer.send('trigger-my-call', { 
            timeout: 600, // 10분 동안 유지 (안전망)
            isClassTime: false 
          });
        }
      }
      
      // 2. 쉬는 시간 종료 -> 수업 시작 (false -> true)
      if (prevIsClassTimeRef.current === false && currentClassState === true) {
        console.log("🌙 [수업 시작 감지] 수업이 시작되었습니다! 수업과 판서 방해 방지를 위해 자동으로 바탕화면(백그라운드)으로 숨깁니다.");
        if ((window as any).electron && (window as any).electron.ipcRenderer) {
          (window as any).electron.ipcRenderer.send('hide-window');
        }
      }
    }

    prevIsClassTimeRef.current = currentClassState;
  }, [currentTime, viewMode]);

  const getCurrentPeriodText = () => {
    const day = currentTime.getDay();
    if (day === 0 || day === 6) return "주말 (일과 없음)";

    const currentH = currentTime.getHours();
    const currentM = currentTime.getMinutes();
    const currentTotalM = currentH * 60 + currentM;

    for (let p = 1; p <= 7; p++) {
      const sch = getScheduleForPeriod(p);
      if (sch && sch.startH && sch.startM && sch.endH && sch.endM) {
        const startTotalM = Number(sch.startH) * 60 + Number(sch.startM);
        const endTotalM = Number(sch.endH) * 60 + Number(sch.endM);

        // 일과 전
        if (p === 1 && currentTotalM < startTotalM) {
          return `수업 전 (${sch.startH}:${sch.startM} 시작)`;
        }

        // 현재 수업 중
        if (currentTotalM >= startTotalM && currentTotalM <= endTotalM) {
          return `${p}교시 수업 중 (${sch.startH}:${sch.startM} - ${sch.endH}:${sch.endM})`;
        }
        
        // 쉬는 시간 (다음 교시 시작 전까지)
        const nextSch = getScheduleForPeriod(p + 1);
        if (nextSch && nextSch.startH && nextSch.startM) {
          const nextStartTotalM = Number(nextSch.startH) * 60 + Number(nextSch.startM);
          if (currentTotalM > endTotalM && currentTotalM < nextStartTotalM) {
            return `쉬는 시간 (${nextSch.startH}:${nextSch.startM}에 ${p + 1}교시 시작)`;
          }
        } else if (p === 7 && currentTotalM > endTotalM) {
          return "모든 일과 종료";
        }
      }
    }
    
    // Fallback if loop ends and no condition met, check if past last period
    const lastSch = getScheduleForPeriod(7);
    if (lastSch && lastSch.endH && lastSch.endM) {
      const endTotalM = Number(lastSch.endH) * 60 + Number(lastSch.endM);
      if (currentTotalM > endTotalM) {
        return "모든 일과 종료";
      }
    }

    return "일과 시간 외";
  };

  const getScheduleProgress = () => {
    const day = currentTime.getDay();
    if (day === 0 || day === 6) {
      return { 
        type: 'weekend' as const, 
        period: 0,
        text: '주말 (휴일)', 
        startTime: '00:00', 
        endTime: '24:00', 
        percent: 100, 
        remaining: '주말 휴일',
        nextText: '즐거운 주말 보내세요!'
      };
    }

    const currentH = currentTime.getHours();
    const currentM = currentTime.getMinutes();
    const currentS = currentTime.getSeconds();
    const currentTotalSec = currentH * 3600 + currentM * 60 + currentS;

    for (let p = 1; p <= 7; p++) {
      const sch = getScheduleForPeriod(p);
      if (sch && sch.startH && sch.startM && sch.endH && sch.endM) {
        const startSec = Number(sch.startH) * 3600 + Number(sch.startM) * 60;
        const endSec = Number(sch.endH) * 3600 + Number(sch.endM) * 60;
        const startTimeStr = `${sch.startH}:${sch.startM}`;
        const endTimeStr = `${sch.endH}:${sch.endM}`;

        if (p === 1 && currentTotalSec < startSec) {
          const diff = startSec - currentTotalSec;
          const mins = Math.floor(diff / 60);
          const secs = diff % 60;
          return {
            type: 'before' as const,
            period: 1,
            text: '1교시 시작 전',
            startTime: '08:00',
            endTime: startTimeStr,
            percent: 0,
            remaining: `${mins}분 ${String(secs).padStart(2, '0')}초 남음`,
            nextText: `1교시 시작까지 ${mins}분 ${String(secs).padStart(2, '0')}초 (${startTimeStr} 시작)`
          };
        }

        if (currentTotalSec >= startSec && currentTotalSec <= endSec) {
          const totalDuration = Math.max(1, endSec - startSec);
          const elapsed = currentTotalSec - startSec;
          const percent = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
          const diff = endSec - currentTotalSec;
          const mins = Math.floor(diff / 60);
          const secs = diff % 60;
          const nextSch = getScheduleForPeriod(p + 1);
          const nextInfo = nextSch ? `다음: ${p + 1}교시 (${nextSch.startH}:${nextSch.startM})` : '다음: 정규 일과 종료';
          return {
            type: 'class' as const,
            period: p,
            text: `${p}교시 수업 중`,
            startTime: startTimeStr,
            endTime: endTimeStr,
            percent,
            remaining: `${mins}분 ${String(secs).padStart(2, '0')}초 남음`,
            nextText: nextInfo
          };
        }

        const nextSch = getScheduleForPeriod(p + 1);
        if (nextSch && nextSch.startH && nextSch.startM) {
          const nextStartSec = Number(nextSch.startH) * 3600 + Number(nextSch.startM) * 60;
          if (currentTotalSec > endSec && currentTotalSec < nextStartSec) {
            const totalDuration = Math.max(1, nextStartSec - endSec);
            const elapsed = currentTotalSec - endSec;
            const percent = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
            const diff = nextStartSec - currentTotalSec;
            const mins = Math.floor(diff / 60);
            const secs = diff % 60;
            return {
              type: 'break' as const,
              period: p,
              nextPeriod: p + 1,
              text: `${p}교시 쉬는 시간`,
              startTime: endTimeStr,
              endTime: `${nextSch.startH}:${nextSch.startM}`,
              percent,
              remaining: `${mins}분 ${String(secs).padStart(2, '0')}초 남음`,
              nextText: `다음 ${p + 1}교시 시작까지 ${mins}분 ${String(secs).padStart(2, '0')}초 (${nextSch.startH}:${nextSch.startM})`
            };
          }
        }
      }
    }

    const lastSch = getScheduleForPeriod(7);
    if (lastSch && lastSch.endH && lastSch.endM) {
      const endSec = Number(lastSch.endH) * 3600 + Number(lastSch.endM) * 60;
      if (currentTotalSec > endSec) {
        return {
          type: 'after' as const,
          period: 7,
          text: '방과 후 / 하교',
          startTime: `${lastSch.endH}:${lastSch.endM}`,
          endTime: '17:00',
          percent: 100,
          remaining: '정규 일과 종료',
          nextText: '오늘 정규 수업이 모두 끝났습니다'
        };
      }
    }

    return { 
      type: 'none' as const, 
      period: 0,
      text: '일과 시간 외', 
      startTime: '00:00', 
      endTime: '24:00', 
      percent: 0, 
      remaining: '',
      nextText: '일과 시간 외'
    };
  };

  const renderScheduleProgressBar = () => {
    const prog = getScheduleProgress();
    const isClass = prog.type === 'class';
    const isBreak = prog.type === 'break';
    const isBefore = prog.type === 'before';

    let badgeBg = 'schedule-status-idle bg-slate-800/90 text-slate-300 border-slate-700 shadow-sm';
    let barColor = 'schedule-progress-fill-idle bg-slate-600';
    let icon = '⚪';
    let statusText = prog.text;
    let glowShadow = '';

    if (isClass) {
      badgeBg = 'bg-rose-950/90 text-rose-300 border-rose-500/60 shadow-[0_0_12px_rgba(244,63,94,0.3)]';
      barColor = 'bg-gradient-to-r from-rose-600 via-rose-500 to-rose-400';
      glowShadow = 'shadow-[0_0_12px_rgba(244,63,94,0.5)]';
      icon = '🔴';
    } else if (isBreak) {
      badgeBg = 'bg-emerald-950/90 text-emerald-300 border-emerald-500/60 shadow-[0_0_12px_rgba(16,185,129,0.3)]';
      barColor = 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-400';
      glowShadow = 'shadow-[0_0_12px_rgba(16,185,129,0.5)]';
      icon = '🟢';
    } else {
      badgeBg = 'schedule-status-idle bg-slate-800/90 text-slate-400 border-slate-700';
      barColor = 'schedule-progress-fill-idle bg-slate-600';
      icon = '⚪';
    }

    return (
      <div className="schedule-progress-bar w-full px-6 py-2 bg-[#0d1511]/90 border-b border-white/10 flex flex-col gap-1.5 shrink-0 shadow-lg backdrop-blur-sm" style={{ WebkitAppRegion: 'no-drag' } as any}>
        <div className="flex items-center justify-between flex-wrap gap-2">
          {/* 좌측: 현재 상태 배지 및 다음 교시 안내 */}
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1.5 rounded-xl text-xs font-black border flex items-center gap-2 ${badgeBg}`}>
              <span className={isClass || isBreak ? "animate-pulse" : ""}>{icon}</span>
              <span>{statusText}</span>
            </span>
            {prog.nextText && (
              <span className="text-xs font-bold text-slate-300 bg-white/5 border border-white/10 px-3 py-1 rounded-lg flex items-center gap-1.5">
                <span className="text-amber-400">➡️</span>
                <span>{prog.nextText}</span>
              </span>
            )}
          </div>

          {/* 우측: 실시간 카운트다운 타이머 & 0~100% 진행률 표시 */}
          <div className="flex items-center gap-2">
            {prog.remaining && (
              <div className={`text-xs font-mono font-black flex items-center gap-1.5 px-3 py-1.5 rounded-xl border tabular-nums ${
                isClass 
                  ? 'bg-rose-950/70 border-rose-500/40 text-rose-300' 
                  : isBreak 
                  ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300' 
                  : 'bg-black/50 border-white/10 text-slate-300'
              }`}>
                <span className="animate-spin" style={{ animationDuration: '4s' }}>⏳</span>
                <span>남은 시간: {prog.remaining}</span>
              </div>
            )}
            <div className="text-xs font-mono font-black bg-white/10 text-white px-2.5 py-1.5 rounded-xl border border-white/10 flex items-center gap-1">
              <span className="text-slate-400">진행률</span>
              <span className="text-amber-300 tabular-nums">{prog.percent.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        {/* 진행 바 (시작 시각 - 바 & 포인터 - 종료 시각) */}
        <div className="flex items-center gap-3 w-full mt-0.5">
          <span className="text-[11px] font-mono font-bold text-slate-400 min-w-[50px] text-right shrink-0">{prog.startTime}</span>
          
          <div className="schedule-progress-track flex-1 relative h-4 bg-black/60 rounded-full overflow-visible p-0.5 border border-white/15 shadow-inner">
            {/* 0% ~ 100% 동적 색상 진행 바 */}
            <div 
              className={`h-full rounded-full transition-all duration-300 ${barColor} ${glowShadow}`}
              style={{ width: `${Math.max(2, Math.min(100, prog.percent))}%` }}
            ></div>

            {/* 현재 시각 실시간 포인터 마커 */}
            <div 
              className="schedule-progress-thumb absolute -top-1 bottom--1 w-4 h-6 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.8)] border-2 border-slate-900 transition-all duration-300 transform -translate-x-1/2 flex items-center justify-center cursor-pointer group z-10"
              style={{ left: `${Math.max(2, Math.min(98, prog.percent))}%` }}
              title={`현재 시각 진행률: ${prog.percent.toFixed(1)}%`}
            >
              <div className="w-1.5 h-1.5 bg-slate-900 rounded-full"></div>
              {/* 포인터 위 퍼센트 배지 (마우스 오버 시 표시하여 상단 진행률 배지와 겹침 방지) */}
              <div className="schedule-progress-tooltip absolute -top-7 left-1/2 -translate-x-1/2 bg-black/90 text-[10px] font-mono font-black text-amber-300 px-1.5 py-0.5 rounded border border-white/20 whitespace-nowrap shadow opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                {prog.percent.toFixed(0)}%
              </div>
            </div>
          </div>

          <span className="text-[11px] font-mono font-bold text-slate-400 min-w-[50px] shrink-0">{prog.endTime}</span>
        </div>
      </div>
    );
  };

  const playNeonAlertSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();

      const playTone = (freq: number, startTime: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + startTime);
        
        gain.gain.setValueAtTime(0, ctx.currentTime + startTime);
        gain.gain.linearRampToValueAtTime(0.6, ctx.currentTime + startTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + startTime + duration);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(ctx.currentTime + startTime);
        osc.stop(ctx.currentTime + startTime + duration);
      };
      playTone(659.25, 0, 0.8);
      playTone(523.25, 0.25, 1.2);
    } catch (e) {
      console.error("오디오 재생 실패:", e);
    }
  };

  const speakAnnouncementText = (rawText: string) => {
    try {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      
      let textToSpeak = rawText;
      if (rawText.includes('[대상:')) {
        const lines = rawText.split('\n');
        if (lines.length >= 2) {
          const target = lines[0].replace(/\[대상:\s*/, '').replace(']', '').trim();
          const message = lines[1].replace('호출 내용: ', '').trim();
          
          const targetText = target === '학급 전체' ? '안내 말씀 드립니다.' : `${target} 학생,`;
          textToSpeak = `${targetText} ${message}`;
        }
      }

      // TTS가 '23번'을 '스물세번'이 아닌 '이십삼번'으로 정확히 읽도록 변환
      textToSpeak = textToSpeak.replace(/(\d+)번/g, (match, p1) => {
        const num = parseInt(p1, 10);
        const units = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
        const tens = ['', '십', '이십', '삼십', '사십', '오십', '육십', '칠십', '팔십', '구십'];
        
        if (num === 0) return '영번';
        if (num > 99) return match; 
        
        const ten = Math.floor(num / 10);
        const unit = num % 10;
        
        let koNum = '';
        if (ten > 0) koNum += tens[ten];
        if (unit > 0) koNum += units[unit];
        
        return koNum + '번';
      });

      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = 'ko-KR';
      utterance.rate = schoolConfig.ttsRate !== undefined ? schoolConfig.ttsRate : 0.75;
      
      // 긴급, 주의 등의 알림 키워드가 있으면 경고조로 피치를 높임
      if (textToSpeak.includes('긴급') || textToSpeak.includes('주의')) {
        utterance.pitch = 1.15;
      } else {
        utterance.pitch = 0.95; // 약간 차분한 톤으로 피치 조절
      }

      if (schoolConfig.ttsVoiceURI) {
        const voicesList = window.speechSynthesis.getVoices();
        const selectedVoice = voicesList.find(v => v.voiceURI === schoolConfig.ttsVoiceURI);
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }
      }
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error("TTS 재생 실패:", e);
    }
  };

  // 🎯 [다중 학급 학생 동시 호출 필터] 해당 교실(학년-반) 소속 학생의 이름만 추출하고, 다른 반 학생만 호출된 경우 알림에서 제외
  const extractClassFilteredStudents = (
    rawTargetStr: string,
    targetGrade: number,
    targetClass: number,
    rostersMap: Record<string, string[]>
  ): string[] | 'ALL_CLASS' | null => {
    const trimmed = (rawTargetStr || '').trim();
    if (!trimmed) return null;
    if (trimmed === '학급 전체' || trimmed === '전체') return 'ALL_CLASS';

    const classKey = `${targetGrade}-${targetClass}`;
    const tokens = trimmed.split(',').map(s => s.trim()).filter(Boolean);
    if (tokens.length === 0) return null;

    // 1. 토큰에 "2-1 홍길동", "[2-1반] 1번 홍길동", "2학년 1반 홍길동" 등 학년-반 접두사가 포함된 경우
    const classPrefixRegex = /^[\[\(]?\s*(\d+)\s*(?:학년|-)\s*(\d+)\s*반?\s*[\]\)]?\s*[:\-]?\s*(.+)$/;
    const hasAnyClassPrefix = tokens.some(t => classPrefixRegex.test(t));
    if (hasAnyClassPrefix) {
      const matchedForThisClass: string[] = [];
      for (const tok of tokens) {
        const m = tok.match(classPrefixRegex);
        if (m) {
          const g = Number(m[1]);
          const c = Number(m[2]);
          const stuName = m[3].trim();
          if (g === Number(targetGrade) && c === Number(targetClass) && stuName) {
            matchedForThisClass.push(stuName);
          }
        }
      }
      return matchedForThisClass.length > 0 ? matchedForThisClass : null;
    }

    // 2. 학년-반 접두사가 없는 경우: 학급별 명렬표(classRosters)와 대조하여 타 학급 학생 이름을 제외하고 우리 반 학생만 남김
    const myRoster = rostersMap[classKey] || [];
    const stripNumberPrefix = (s: string) => s.replace(/^\d+\s*번?\s*/, '').trim();
    const isInRoster = (stuToken: string, rosterList: string[]) => {
      const cleanToken = stripNumberPrefix(stuToken);
      return rosterList.some(r => {
        const rTrim = r.trim();
        return rTrim === stuToken || (cleanToken.length >= 2 && stripNumberPrefix(rTrim) === cleanToken);
      });
    };

    const filteredTokens = tokens.filter(tok => {
      if (myRoster.length > 0 && isInRoster(tok, myRoster)) {
        return true;
      }
      // 다른 학급 명렬표에 등록된 학생인지 확인 (우리 반에는 없고 다른 반에만 있는 학생이면 제외)
      const isInOtherClassRoster = Object.entries(rostersMap).some(([otherKey, otherList]) => {
        if (otherKey === classKey || !Array.isArray(otherList)) return false;
        return isInRoster(tok, otherList);
      });
      return !isInOtherClassRoster;
    });

    return filteredTokens.length > 0 ? filteredTokens : null;
  };

  const filterAnnouncementForClassroom = (
    data: any,
    targetGrade: number,
    targetClass: number,
    rostersMap: Record<string, string[]>
  ): string | null => {
    if (!data) return null;
    const rawText = data.text ? String(data.text).trim() : '';
    if (!rawText) return '';

    const classKey = `${targetGrade}-${targetClass}`;

    // 1. 특정 반 전용 타겟 키가 지정되어 있는데 우리 반이 아니면 무시
    if (data.targetClassKey && String(data.targetClassKey) !== classKey) {
      return null;
    }

    // 2. 다중 학급 동시 호출 매핑(perClassStudents)이 포함된 경우: 우리 반 학생 이름만 표시
    if (data.perClassStudents && typeof data.perClassStudents === 'object') {
      const myClassList = data.perClassStudents[classKey];
      if (!Array.isArray(myClassList) || myClassList.length === 0) {
        return null; // 우리 반은 호출 대상 학생이 없으므로 팝업 띄우지 않음
      }
      const myTargetStr = myClassList.join(', ');
      if (rawText.includes('[대상:')) {
        return rawText.replace(/\[대상:\s*.*?\]/, `[대상: ${myTargetStr}]`);
      }
      return `[대상: ${myTargetStr}]\n${rawText}`;
    }

    // 3. 텍스트 내 [대상: ...] 구문에서 우리 반 학생만 자동 필터링
    if (rawText.includes('[대상:')) {
      const targetMatch = rawText.match(/\[대상:\s*(.*?)\]/);
      if (targetMatch) {
        const filtered = extractClassFilteredStudents(targetMatch[1], targetGrade, targetClass, rostersMap);
        if (filtered === null) {
          return null; // 다른 반 학생만 호출한 알림이므로 우리 반에서는 무시
        }
        if (filtered !== 'ALL_CLASS') {
          return rawText.replace(/\[대상:\s*.*?\]/, `[대상: ${filtered.join(', ')}]`);
        }
      }
    }

    return rawText;
  };

  useEffect(() => {
    if (viewMode !== 'classroom') return;

    // 학급 전환 또는 진입 시 이전 학급/과거 전달사항 잔상이 남지 않도록 즉시 초기화
    lastSyncTimeRef.current = 0;
    setAnnouncement('');
    setCurrentAnnouncementMedia(null);
    setIsPopupOpen(false);

    const classKey = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
    const announceRef = db ? ref(db, `announcements/${classKey}`) : null;
    const globalAnnounceRef = db ? ref(db, 'announcements/global') : null;

    let isPollLocalInitial = true;
    let isPollGlobalInitial = true;
    let isFbLocalInitial = true;
    let isFbGlobalInitial = true;

    const createHandler = (
      getIsInitial: () => boolean,
      setNotInitial: () => void,
      sourcePath?: string
    ) => (snapshot: any) => {
      const data = snapshot.val();
      
      if (data) {
        const rawIncomingText = data.text ? String(data.text).trim() : '';
        const now = Date.now();
        const msgTime = Number(data.time || 0);
        const msgDateStr = msgTime ? getTodayDateKey(new Date(msgTime)) : '';
        const isExpired =
          !msgTime ||
          (now - msgTime > 12 * 60 * 60 * 1000) ||
          (msgDateStr !== getTodayDateKey());

        // 💡 [핵심 수정] 어제(또는 이전 날짜) 보낸 전달사항이거나 12시간이 지난 만료 메시지는
        // 초기 로드뿐만 아니라 폴링/SSE/Firebase 실시간 콜백에서도 무조건 무시하고 DB에서 자동 청소합니다.
        if (isExpired) {
          if (sourcePath) {
            fetch('/api/sync/announce', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ target: sourcePath, announcement: { text: '', time: 0, expired: true } })
            }).catch(() => {});
            if (db) {
              import("firebase/database").then(({ ref: dbRef, remove: dbRemove }) => {
                const cleanPath = sourcePath.startsWith('announcements/') ? sourcePath : `announcements/${sourcePath}`;
                dbRemove(dbRef(db, cleanPath)).catch(() => {});
              }).catch(() => {});
            }
          }
          setNotInitial();
          return;
        }

        // ⏰ 예약 송출 중복 방지: 이미 교실 타이머 또는 다른 경로로 실행한 예약 작업이면 무시
        if (data.scheduledJobId && firedScheduledIdsRef.current.has(String(data.scheduledJobId))) {
          setNotInitial();
          return;
        }

        // 학년별 전송 필터링 로직 추가
        if (data.targetGrades && Array.isArray(data.targetGrades)) {
          if (!data.targetGrades.includes(schoolConfig.currentGrade)) {
            setNotInitial();
            return;
          }
        }

        // 🎯 다중 학급 호출 시 현재 교실(학년-반)의 학생 이름만 필터링 (타 학급 전용 호출이면 무시)
        const filteredText = rawIncomingText
          ? filterAnnouncementForClassroom(data, schoolConfig.currentGrade, schoolConfig.currentClass, classRosters)
          : '';
        if (rawIncomingText && filteredText === null) {
          setNotInitial();
          return;
        }
        const incomingText = (filteredText || '').trim();
        const incomingMedia: MediaSharePayload | null =
          data.media && (data.media.type === 'link' || data.media.type === 'qr' || data.media.type === 'file')
            ? data.media
            : null;
        
        const hasExplicitDuration = data.duration !== undefined && data.duration !== null;
        const msgDuration = hasExplicitDuration ? Number(data.duration) : 60;
        const isRecent = msgDuration === 0
          ? (now - msgTime) < (30 * 60 * 1000)
          : (now - msgTime) < (msgDuration * 1000);

        // 명시적 초기화(빈 문자열 전송) 처리
        if ((!incomingText || incomingText === DEFAULT_EMPTY_ANNOUNCEMENT) && !incomingMedia) {
          if (msgTime >= (lastSyncTimeRef.current || 0)) {
            lastSyncTimeRef.current = msgTime;
            setAnnouncement('');
            setCurrentAnnouncementMedia(null);
            setIsPopupOpen(false);
            setPendingAnnouncements([]);
            try { localStorage.removeItem('pending_announcements_queue'); } catch(e) {}
          }
          setNotInitial();
          return;
        }

        if (getIsInitial()) {
          // 여러 초기 동기화 중 오늘 날짜의 가장 최신 메시지만 표시되도록 시간 비교
          if (msgTime >= (lastSyncTimeRef.current || 0)) {
            setAnnouncement(incomingText);
            setCurrentAnnouncementMedia(incomingMedia);
            lastSyncTimeRef.current = msgTime;

            // 유효 시간 내의 최근 메시지인 경우 팝업 활성화
            if (isRecent) {
              if (data.color) setCurrentAnnouncementColor(data.color);
              setCurrentAnnouncementDuration(msgDuration);
              setIsPopupOpen(true);
              setIsExited(false);
              playNeonAlertSound();
            }
          }
        } else if (msgTime > (lastSyncTimeRef.current || 0) || (!isPopupOpen && (incomingText || incomingMedia) && isRecent && msgTime > (lastSyncTimeRef.current || 0))) {
          lastSyncTimeRef.current = msgTime;

          if (hasExplicitDuration) {
            setCurrentAnnouncementDuration(Number(data.duration));
          } else {
            setCurrentAnnouncementDuration(null);
          }
          
          if (data.color) {
            setCurrentAnnouncementColor(data.color);
          } else {
            setCurrentAnnouncementColor('rose');
          }
          
          // 리모컨 전송 메시지는 즉시 팝업을 우선 표시
          const isForced = data.forcePopup !== false;

          if (isClassTime() && !isForced && !schoolConfig.forcePopupDuringClass) {
            console.log("현재 수업 시간이므로 알림이 예약 대기열에 저장되었습니다. 쉬는 시간에 자동 표시됩니다.");
            setPendingAnnouncements(prev => {
              if (!prev.some(a => a.id === msgTime.toString())) {
                const updated = [...prev, { id: msgTime.toString(), text: incomingText, time: msgTime, duration: hasExplicitDuration ? Number(data.duration) : undefined, color: data.color || 'rose', media: incomingMedia }];
                try { localStorage.setItem('pending_announcements_queue', JSON.stringify(updated)); } catch(e) {}
                return updated;
              }
              return prev;
            });
            setNotInitial();
            return;
          }

          const targetClassKey = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
          const currentTimeout = hasExplicitDuration
            ? Number(data.duration)
            : (classPopupTimeouts[targetClassKey] !== undefined ? classPopupTimeouts[targetClassKey] : (schoolConfig.popupTimeout || 60));
          
          if (data.scheduledJobId) {
            firedScheduledIdsRef.current.add(String(data.scheduledJobId));
          }
          setAnnouncement(incomingText);
          setCurrentAnnouncementMedia(incomingMedia);
          setIsPopupOpen(true);
          setIsExited(false);
          playNeonAlertSound(); 
          if (incomingMedia) {
            speakAnnouncementText(
              incomingMedia.type === 'file'
                ? '전자칠판에 수업 파일이 도착했습니다.'
                : incomingMedia.type === 'qr'
                ? '전자칠판에 QR 코드가 도착했습니다.'
                : '전자칠판에 링크가 도착했습니다.'
            );
          } else {
            speakAnnouncementText(incomingText);
          }
          
          if ((window as any).electron && (window as any).electron.ipcRenderer) {
            (window as any).electron.ipcRenderer.send('trigger-my-call', { timeout: currentTimeout, isClassTime: false });
          }
        }
      }
      setNotInitial();
    };

    // 1. Server SSE stream for announcements
    let sse: EventSource | null = null;
    try {
      sse = new EventSource('/api/sync/stream');
      sse.addEventListener('announcement', (e) => {
        try {
          const { target, announcement: ann } = JSON.parse(e.data);
          if (target === 'announcements/global' || target === 'global') {
            createHandler(() => false, () => {}, 'announcements/global')({ val: () => ann });
          } else if (target === `announcements/${classKey}` || target === classKey) {
            createHandler(() => false, () => {}, `announcements/${classKey}`)({ val: () => ann });
          }
        } catch(err) {}
      });
    } catch(err) {
      console.warn("Classroom SSE error:", err);
    }

    // 2. BroadcastChannel for instant local tab sync
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('school_call_sync_channel');
      bc.onmessage = (e) => {
        if (e.data?.type === 'announcement') {
          const { target, announcement: ann } = e.data.payload || {};
          if (target === 'announcements/global' || target === 'global') {
            createHandler(() => false, () => {}, 'announcements/global')({ val: () => ann });
          } else if (target === `announcements/${classKey}` || target === classKey) {
            createHandler(() => false, () => {}, `announcements/${classKey}`)({ val: () => ann });
          }
        }
      };
    } catch(err) {}

    // 3. Fallback polling for announcements every 3 seconds
    const pollAnnounce = () => {
      fetch('/api/sync/announce')
        .then(res => res.json())
        .then(res => {
          if (res && res.success && res.announcements) {
            const globalAnn = res.announcements['announcements/global'] || res.announcements['global'];
            const classAnn = res.announcements[`announcements/${classKey}`] || res.announcements[classKey];
            if (globalAnn) {
              createHandler(() => isPollGlobalInitial, () => { isPollGlobalInitial = false; }, 'announcements/global')({ val: () => globalAnn });
            } else {
              isPollGlobalInitial = false;
            }
            if (classAnn) {
              createHandler(() => isPollLocalInitial, () => { isPollLocalInitial = false; }, `announcements/${classKey}`)({ val: () => classAnn });
            } else {
              isPollLocalInitial = false;
            }
          }
        })
        .catch(() => {});
    };
    pollAnnounce();
    const announceTimer = setInterval(pollAnnounce, 3000);

    // 4. Optional Firebase listeners with safe catch
    let unsubscribeLocal: (() => void) | null = null;
    if (announceRef) {
      try {
        unsubscribeLocal = onValue(
          announceRef, 
          createHandler(() => isFbLocalInitial, () => { isFbLocalInitial = false; }, `announcements/${classKey}`),
          (err) => {
            console.warn("Firebase local announce listener warning:", err?.message);
          }
        );
      } catch(e) {
        console.warn("Firebase announceRef init warning:", e);
      }
    }

    let unsubscribeGlobal: (() => void) | null = null;
    if (globalAnnounceRef) {
      try {
        unsubscribeGlobal = onValue(
          globalAnnounceRef, 
          createHandler(() => isFbGlobalInitial, () => { isFbGlobalInitial = false; }, 'announcements/global'),
          (err) => {
            console.warn("Firebase global announce listener warning:", err?.message);
          }
        );
      } catch(e) {
        console.warn("Firebase globalAnnounceRef init warning:", e);
      }
    }

    return () => {
      if (sse) sse.close();
      if (bc) bc.close();
      clearInterval(announceTimer);
      if (unsubscribeLocal) { try { unsubscribeLocal(); } catch(e) {} }
      if (unsubscribeGlobal) { try { unsubscribeGlobal(); } catch(e) {} }
    };
  }, [viewMode, schoolConfig.currentGrade, schoolConfig.currentClass, dailySchedule, classPopupTimeouts, schoolConfig.popupTimeout, schoolConfig.forcePopupDuringClass]);

  // ⏰ 예약 송출(scheduledBroadcasts) 실시간 동기화 (교실 전자칠판 + 교사용 리모컨 공통)
  useEffect(() => {
    if (viewMode !== 'classroom' && viewMode !== 'remote') return;

    const applyScheduledMap = (rawObj: Record<string, any> | null | undefined) => {
      const now = Date.now();
      const todayKey = getTodayDateKey();
      const activeList: ScheduledBroadcastItem[] = [];
      const expiredIds: string[] = [];

      Object.entries(rawObj || {}).forEach(([id, item]: [string, any]) => {
        if (!item || !item.scheduledAt) {
          expiredIds.push(id);
          return;
        }
        const schTime = Number(item.scheduledAt);
        const schDate = getTodayDateKey(new Date(schTime));
        // 예약 시각이 5분 이상 지났거나 어제 날짜면 만료 처리 (PC 시계 오차 1~2분 여유 확보)
        if (schDate !== todayKey || now - schTime > 5 * 60 * 1000) {
          expiredIds.push(id);
          return;
        }
        // 이미 이 기기에서 실행 완료한 예약 항목은 대기 목록에서 숨김
        if (firedScheduledIdsRef.current.has(id)) {
          return;
        }
        activeList.push({ ...item, id });
      });

      activeList.sort((a, b) => a.scheduledAt - b.scheduledAt);
      setScheduledBroadcasts(activeList);

      if (expiredIds.length > 0 && db) {
        import('firebase/database')
          .then(({ ref: dbRef, remove: dbRemove }) => {
            expiredIds.forEach((eid) => {
              dbRemove(dbRef(db, `scheduledBroadcasts/${eid}`)).catch(() => {});
            });
          })
          .catch(() => {});
      }
    };

    let unsubScheduled: (() => void) | null = null;
    if (db) {
      try {
        const schRef = ref(db, 'scheduledBroadcasts');
        unsubScheduled = onValue(
          schRef,
          (snapshot) => {
            applyScheduledMap(snapshot.val());
          },
          (err) => {
            console.warn('Firebase scheduledBroadcasts listener warning:', err?.message);
          }
        );
      } catch (e) {}
    }

    let bcSch: BroadcastChannel | null = null;
    try {
      bcSch = new BroadcastChannel('school_call_scheduled_channel');
      bcSch.onmessage = (e) => {
        if (e.data?.type === 'add' && e.data.item) {
          setScheduledBroadcasts((prev) => {
            const filtered = prev.filter((x) => x.id !== e.data.item.id);
            return [...filtered, e.data.item].sort((a, b) => a.scheduledAt - b.scheduledAt);
          });
        } else if (e.data?.type === 'remove' && e.data.id) {
          setScheduledBroadcasts((prev) => prev.filter((x) => x.id !== e.data.id));
        }
      };
    } catch (e) {}

    return () => {
      if (unsubScheduled) {
        try { unsubScheduled(); } catch (e) {}
      }
      if (bcSch) bcSch.close();
    };
  }, [viewMode]);

  // ⏰ 예약 시각 도달 시 자동 송출 실행 (이중 엔진: 리모컨이 켜져 있으면 즉시 announcements로 송출 + 리모컨이 꺼져 있어도 교실 전자칠판이 직접 실행)
  useEffect(() => {
    if (scheduledBroadcasts.length === 0) return;
    const myGrade = Number(schoolConfig.currentGrade || 0);
    const myClass = Number(schoolConfig.currentClass || 0);
    const myClassKey = `${myGrade}-${myClass}`;

    const scheduleCleanupInFirebase = (jobId: string, delayMs = 120000) => {
      // 모든 교실(시계 오차 포함)이 안전하게 수신할 수 있도록 2분 뒤 Firebase에서 정리
      setTimeout(() => {
        if (db) {
          import('firebase/database')
            .then(({ ref: dbRef, remove: dbRemove }) => {
              dbRemove(dbRef(db, `scheduledBroadcasts/${jobId}`)).catch(() => {});
            })
            .catch(() => {});
        }
      }, delayMs);
    };

    const executeScheduledItem = (item: ScheduledBroadcastItem) => {
      if (firedScheduledIdsRef.current.has(item.id)) return;
      const now = Date.now();
      if (now < item.scheduledAt) return;

      if (viewMode === 'remote') {
        // 🎯 리모컨이 열려 있으면 예약 시각 도달 즉시 announcements 경로로 실제 송출
        // (교실 전자칠판이 트레이에 숨겨져 있거나 시계가 약간 느려도 실시간 WebSocket으로 즉시 팝업 실행!)
        firedScheduledIdsRef.current.add(item.id);
        setScheduledBroadcasts((prev) => prev.filter((x) => x.id !== item.id));
        const livePayload = {
          ...(item.payload || {}),
          time: now,
          scheduledJobId: item.id,
        };
        syncAnnouncement(item.targetPath, livePayload);
        setSendSuccessMessage(`⏰ 예약 시각(${item.scheduledTimeLabel}) 도달! [${item.targetLabel}]으로 자동 송출했습니다.`);
        setSendSuccessToast(true);
        setTimeout(() => setSendSuccessToast(false), 4500);
        scheduleCleanupInFirebase(item.id, 120000);
      } else if (viewMode === 'classroom') {
        const targetGradesNum = Array.isArray(item.targetGrades)
          ? item.targetGrades.map(Number).filter((n) => !Number.isNaN(n))
          : [];
        const matchesMe = item.isGlobal
          ? targetGradesNum.length === 0 || targetGradesNum.includes(myGrade)
          : String(item.targetClassKey || '') === myClassKey;

        if (!matchesMe) return;

        firedScheduledIdsRef.current.add(item.id);
        setScheduledBroadcasts((prev) => prev.filter((x) => x.id !== item.id));
        const p = item.payload || {};
        const incomingMedia: MediaSharePayload | null =
          p.media && (p.media.type === 'link' || p.media.type === 'qr' || p.media.type === 'file') ? p.media : null;
        const dur = p.duration !== undefined && p.duration !== null ? Number(p.duration) : 0;
        const isForced = p.forcePopup !== false;

        if (isClassTime() && !isForced && !schoolConfig.forcePopupDuringClass) {
          setPendingAnnouncements((prev) => {
            if (!prev.some((a) => a.id === item.id)) {
              const updated = [
                ...prev,
                {
                  id: item.id,
                  text: p.text || '',
                  time: now,
                  duration: dur,
                  color: p.color || (incomingMedia?.type === 'qr' ? 'purple' : incomingMedia?.type === 'file' ? 'emerald' : 'rose'),
                  media: incomingMedia,
                },
              ];
              try { localStorage.setItem('pending_announcements_queue', JSON.stringify(updated)); } catch (e) {}
              return updated;
            }
            return prev;
          });
          scheduleCleanupInFirebase(item.id, 120000);
          return;
        }

        lastSyncTimeRef.current = now;
        setAnnouncement(p.text || '');
        setCurrentAnnouncementMedia(incomingMedia);
        setCurrentAnnouncementColor(p.color || (incomingMedia?.type === 'qr' ? 'purple' : incomingMedia?.type === 'file' ? 'emerald' : 'rose'));
        setCurrentAnnouncementDuration(dur);
        setIsPopupOpen(true);
        setIsExited(false);
        playNeonAlertSound();
        if (incomingMedia) {
          speakAnnouncementText(
            incomingMedia.type === 'file'
              ? '예약된 수업 파일이 도착했습니다.'
              : incomingMedia.type === 'qr'
              ? '예약된 QR 코드가 화면에 도착했습니다.'
              : '예약된 유튜브 링크가 도착했습니다.'
          );
        } else if (p.text) {
          speakAnnouncementText(p.text);
        }

        if ((window as any).electron?.ipcRenderer) {
          (window as any).electron.ipcRenderer.send('trigger-my-call', {
            timeout: dur,
            isClassTime: false,
          });
        }

        scheduleCleanupInFirebase(item.id, 120000);
      }
    };

    // 1) 이미 도달한 예약 항목 즉시 실행 + 정확한 시각에 깨어나는 개별 타이머 등록
    const now = Date.now();
    const pendingTimers: ReturnType<typeof setTimeout>[] = [];
    scheduledBroadcasts.forEach((item) => {
      if (firedScheduledIdsRef.current.has(item.id)) return;
      const delay = item.scheduledAt - now;
      if (delay <= 0) {
        executeScheduledItem(item);
      } else if (delay < 24 * 60 * 60 * 1000) {
        const t = setTimeout(() => executeScheduledItem(item), delay + 50);
        pendingTimers.push(t);
      }
    });

    // 2) 1초 주기 백업 체크 + 백그라운드 탭/창이 다시 활성화될 때 놓친 예약 항목 즉시 복구 실행
    const handleWakeCheck = () => {
      const checkNow = Date.now();
      scheduledBroadcasts.forEach((item) => {
        if (!firedScheduledIdsRef.current.has(item.id) && checkNow >= item.scheduledAt) {
          executeScheduledItem(item);
        }
      });
    };
    const backupInterval = setInterval(handleWakeCheck, 1000);
    window.addEventListener('focus', handleWakeCheck);
    document.addEventListener('visibilitychange', handleWakeCheck);

    return () => {
      pendingTimers.forEach((t) => clearTimeout(t));
      clearInterval(backupInterval);
      window.removeEventListener('focus', handleWakeCheck);
      document.removeEventListener('visibilitychange', handleWakeCheck);
    };
  }, [scheduledBroadcasts, viewMode, schoolConfig.currentGrade, schoolConfig.currentClass, schoolConfig.forcePopupDuringClass, dailySchedule]);

  useEffect(() => {
    const canPopupNow = !isClassTime() || schoolConfig.forcePopupDuringClass;
    if (pendingAnnouncements.length > 0 && viewMode === 'classroom' && canPopupNow && !isPopupOpen) {
      console.log("알림 표시 조건 충족 (쉬는 시간 또는 수업 중 강제 팝업 허용). 대기열의 알림을 표시합니다.");
      const nextAnnouncement = pendingAnnouncements[0];
      setPendingAnnouncements(prev => {
        const remaining = prev.slice(1);
        try { localStorage.setItem('pending_announcements_queue', JSON.stringify(remaining)); } catch(e) {}
        return remaining;
      });
      
      if (nextAnnouncement.duration !== undefined && nextAnnouncement.duration !== null) {
        setCurrentAnnouncementDuration(Number(nextAnnouncement.duration));
      } else {
        setCurrentAnnouncementDuration(null);
      }
      
      if ((nextAnnouncement as any).color) {
        setCurrentAnnouncementColor((nextAnnouncement as any).color);
      } else {
        setCurrentAnnouncementColor('rose');
      }

      const nextMedia = (nextAnnouncement as any).media || null;
      const targetClassKey = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
      const currentTimeout = (nextAnnouncement.duration !== undefined && nextAnnouncement.duration !== null)
        ? Number(nextAnnouncement.duration)
        : (classPopupTimeouts[targetClassKey] !== undefined ? classPopupTimeouts[targetClassKey] : (schoolConfig.popupTimeout || 60));

      setAnnouncement(nextAnnouncement.text);
      setCurrentAnnouncementMedia(nextMedia);
      setIsPopupOpen(true);
      setIsExited(false);
      playNeonAlertSound();
      if (nextMedia) {
        speakAnnouncementText(
          nextMedia.type === 'qr'
            ? '전자칠판에 QR 코드가 도착했습니다.'
            : '전자칠판에 링크가 도착했습니다.'
        );
      } else {
        speakAnnouncementText(nextAnnouncement.text);
      }
      
      if ((window as any).electron && (window as any).electron.ipcRenderer) {
        (window as any).electron.ipcRenderer.send('trigger-my-call', { timeout: currentTimeout, isClassTime: nextMedia ? false : isClassTime() });
      }
    }
  }, [currentTime, pendingAnnouncements, viewMode, isPopupOpen, classPopupTimeouts, schoolConfig.currentGrade, schoolConfig.currentClass, schoolConfig.popupTimeout, schoolConfig.forcePopupDuringClass]);

  const handleExitApp = () => {
    if ((window as any).electron && (window as any).electron.ipcRenderer) {
      (window as any).electron.ipcRenderer.send('hide-window');
      setIsExited(false); // 일렉트론 환경에서는 검은 대기 화면 대신 OS 창이 즉시 바탕화면으로 숨겨집니다.
    } else {
      try { window.close(); } catch(e) {}
      setIsExited(true);  
    }
  };

  const handleClosePopupAndHide = () => {
    setIsPopupOpen(false);
    handleExitApp();
  };

  useEffect(() => {
    if (isPopupOpen && viewMode === 'classroom') {
      const classKey = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
      const effectiveTimeout = currentAnnouncementDuration !== null
        ? currentAnnouncementDuration
        : (classPopupTimeouts[classKey] !== undefined ? classPopupTimeouts[classKey] : (schoolConfig.popupTimeout || 60));

      if ((window as any).electron && (window as any).electron.ipcRenderer) {
        (window as any).electron.ipcRenderer.send('trigger-my-call', {
          timeout: effectiveTimeout,
          isClassTime: currentAnnouncementMedia ? false : isClassTime()
        });
      }

      // duration === 0 은 선생님이 직접 닫을 때까지 화면 유지 (QR / 유튜브 링크 공유용)
      if (effectiveTimeout === 0) {
        setPopupCountdown(null);
        return;
      }

      setPopupCountdown(effectiveTimeout);

      const timeoutMs = effectiveTimeout * 1000;
      const timer = setTimeout(() => {
        handleClosePopupAndHide();
      }, timeoutMs);

      const interval = setInterval(() => {
        setPopupCountdown(prev => (prev !== null && prev > 0 ? prev - 1 : 0));
      }, 1000);

      return () => {
        clearTimeout(timer);
        clearInterval(interval);
      };
    } else {
      setPopupCountdown(null);
    }
  }, [isPopupOpen, viewMode, schoolConfig.popupTimeout, schoolConfig.currentGrade, schoolConfig.currentClass, classPopupTimeouts, currentAnnouncementDuration, currentAnnouncementMedia]);

  const dateString = `${currentTime.getMonth() + 1}월 ${currentTime.getDate()}일 ${['일', '월', '화', '수', '목', '금', '토'][currentTime.getDay()]}요일`;
  const timeString = currentTime.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

  const formatScheduleString = (sch: { startH: string, startM: string, endH: string, endM: string }) => {
    if (!sch) return '';
    return `${sch.startH || '09'}:${sch.startM || '00'} - ${sch.endH || '10'}:${sch.endM || '00'}`;
  };

  const getSubjectIconInfo = (subject: string): { key: string; emoji: string } => {
    if (!subject || subject === '-') return { key: 'memo', emoji: '📝' };
    const s = subject.replace(/\s+/g, '');
    if (s.includes('국어') || s.includes('문학') || s.includes('화법') || s.includes('언어')) return { key: 'korean', emoji: '📜' };
    if (s.includes('수학') || s.includes('미적분') || s.includes('기하') || s.includes('확률') || s.includes('통계')) return { key: 'math', emoji: '📐' };
    if (s.includes('영어') || s.includes('English') || s.includes('독해')) return { key: 'english', emoji: '🔤' };
    if (s.includes('프랑스어')) return { key: 'french', emoji: '🗼' };
    if (s.includes('일본어')) return { key: 'japanese', emoji: '🌸' };
    if (s.includes('중국어')) return { key: 'chinese', emoji: '🐼' };
    if (s.includes('외국어') || s.includes('회화')) return { key: 'language', emoji: '🗣️' };
    if (s.includes('물리') || s.includes('역학')) return { key: 'physics', emoji: '⚛️' };
    if (s.includes('화학') || s.includes('물질대사') || s.includes('물질')) return { key: 'chemistry', emoji: '🧪' };
    if (s.includes('생명') || s.includes('생물') || s.includes('세포와') || s.includes('세모와')) return { key: 'biology', emoji: '🧬' };
    if (s.includes('지구과학') || s.includes('지구') || s.includes('우주') || s.includes('환경')) return { key: 'earth', emoji: '🌍' };
    if (s.includes('과학')) return { key: 'science', emoji: '🔬' };
    if (s.includes('역사') || s.includes('한국사') || s.includes('세계사') || s.includes('동아시아')) return { key: 'history', emoji: '🏛️' };
    if (s.includes('사회') || s.includes('지리') || s.includes('경제') || s.includes('윤리') || s.includes('정치') || s.includes('법')) return { key: 'social', emoji: '⚖️' };
    if (s.includes('미술') || s.includes('드로잉') || s.includes('디자인') || s.includes('감상') || s.includes('매체')) return { key: 'art', emoji: '🎨' };
    if (s.includes('음악') || s.includes('합창') || s.includes('미디어')) return { key: 'music', emoji: '🎵' };
    if (s.includes('체육') || s.includes('스포츠') || s.includes('운동')) return { key: 'pe', emoji: '⚽' };
    if (s.includes('정보') || s.includes('컴퓨터') || s.includes('코딩') || s.includes('프로그래밍')) return { key: 'cs', emoji: '💻' };
    if (s.includes('기술') || s.includes('가정')) return { key: 'home', emoji: '🏠' };
    if (s.includes('진로') || s.includes('직업') || s.includes('창체') || s.includes('자율')) return { key: 'career', emoji: '🧭' };
    return { key: 'books', emoji: '📚' };
  };

  const renderSubject3DIcon = (subject: string, compact: boolean) => {
    const info = getSubjectIconInfo(subject);
    const sizeCls = compact ? 'w-14 h-14' : 'w-[84px] h-[84px]';
    return (
      <img
        src={`./icons/subjects-3d/${info.key}.png`}
        alt={subject || '과목 아이콘'}
        draggable={false}
        className={`${sizeCls} object-contain select-none drop-shadow-[0_8px_10px_rgba(15,23,42,0.22)] transition-transform duration-300`}
        onError={(e) => {
          const target = e.currentTarget;
          target.style.display = 'none';
          const fallback = target.nextElementSibling as HTMLElement | null;
          if (fallback) fallback.style.display = 'inline-block';
        }}
      />
    );
  };

  const handleModeSelect = (mode: 'classroom' | 'remote' | 'admin') => {
    if (mode === 'classroom' && (!schoolConfig.currentGrade || !schoolConfig.currentClass)) {
      if (schoolConfig) {
        const newConfig = { ...schoolConfig, currentGrade: schoolConfig.currentGrade || 1, currentClass: schoolConfig.currentClass || 1 };
        setSchoolConfig(newConfig);
        localStorage.setItem('school_config', JSON.stringify(newConfig));
      } else {
        alert('학년과 반을 먼저 선택해주세요.');
        return;
      }
    }
    if (rememberChoice) {
      localStorage.setItem('default_view_mode', mode);
    }
    setViewMode(mode);
  };

  const handleGoHome = () => {
    localStorage.removeItem('default_view_mode');
    setViewMode('select');
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinModal.input === schoolConfig.adminPin) {
      setTempClassRosters(classRosters);
      setTempDailySchedule(dailySchedule);
      setTempClassTimetables(classTimetables);
      setTempMeals(meals);
      setAdminSchoolName(schoolConfig.schoolName);
      setAdminSchoolLevel(schoolConfig.schoolLevel || 'high');
      setAdminGradeCounts(schoolConfig.gradeCounts);
      setAdminNeisApiKey(schoolConfig.neisApiKey);
      setAdminClassroomTheme(schoolConfig.classroomTheme || 'default');
      setAdminAppinServerUrl(schoolConfig.appinServerUrl || '');
      setAdminRiroUrl((schoolConfig as any).riroUrl || '');
      setAdminRiroId((schoolConfig as any).riroId || '');
      setAdminRiroPw((schoolConfig as any).riroPw || '');
      setAdminGeminiApiKey(schoolConfig.geminiApiKey || '');
      setAdminGeminiThinkingLevel((schoolConfig as any).geminiThinkingLevel || 'HIGH');
      setAdminGeminiModel((schoolConfig as any).geminiModel || 'gemini-3.8-flash');
      setAdminAiProvider((schoolConfig as any).aiProvider || 'gemini');
      setAdminOpenrouterApiKey((schoolConfig as any).openrouterApiKey || '');
      setAdminOpenrouterModel((schoolConfig as any).openrouterModel || 'openai/o3');
      setAdminChatgptApiKey((schoolConfig as any).chatgptApiKey || '');
      setAdminChatgptModel((schoolConfig as any).chatgptModel || 'o3');
      setAdminClaudeApiKey((schoolConfig as any).claudeApiKey || '');
      setAdminClaudeModel((schoolConfig as any).claudeModel || 'claude-opus-4-6');
      setAdminGroqApiKey((schoolConfig as any).groqApiKey || '');
      setAdminGroqModel((schoolConfig as any).groqModel || 'deepseek-r1-distill-llama-70b');
      setAdminDisplayDayOverride((schoolConfig as any).displayDayOverride || '');
      setAdminEduCode(schoolConfig.eduCode);
      setAdminSchoolCode(schoolConfig.schoolCode);
      setAdminPinInput(schoolConfig.adminPin);
      setAdminTtsVoiceURI(schoolConfig.ttsVoiceURI || '');
      setAdminTtsRate(schoolConfig.ttsRate !== undefined ? schoolConfig.ttsRate : 0.75);
      setAdminPopupTimeout(schoolConfig.popupTimeout !== undefined ? schoolConfig.popupTimeout : 60);
      setTempClassPopupTimeouts(classPopupTimeouts);
      setTempCustomCallPresets(customCallPresets);
      setEditTargetGrade(schoolConfig.currentGrade);
      setEditTargetClass(schoolConfig.currentClass);
      
      setPinModal({ isOpen: false, input: '', error: '' });
      handleModeSelect('admin');
    } else {
      setPinModal(prev => ({ ...prev, error: '비밀번호가 일치하지 않습니다.' }));
    }
  };

  const handleStudentCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (!text) return;
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const parsedMap: Record<string, string[]> = {};
      let totalCount = 0;
      lines.forEach((line, index) => {
        if (index === 0 || line.includes('학년') || line.includes('성명') || line.includes('번호')) return;
        const cols = line.split(',').map(c => c.trim().replace(/['"]+/g, ''));
        if (cols.length >= 4) {
          const grade = cols[0];
          const cls = cols[1];
          const num = cols[2];
          const name = cols[3];
          if (grade && cls && name) {
            const key = `${grade}-${cls}`;
            if (!parsedMap[key]) parsedMap[key] = [];
            const studentEntry = `${num}번 ${name}`;
            if (!parsedMap[key].includes(studentEntry)) {
              parsedMap[key].push(studentEntry);
              totalCount++;
            }
          }
        }
      });
      if (totalCount > 0) {
        setTempClassRosters(prev => ({ ...prev, ...parsedMap }));
        alert(`✅ CSV 파일에서 총 ${totalCount}명의 학생 명단을 덮어쓰기 완료했습니다!`);
      } else {
        alert('❌ 올바른 [학년, 반, 번호, 성명] 형식의 CSV 데이터가 아닙니다.');
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleNeisFetch = async (type: 'timetable' | 'meal') => {
    if (!schoolConfig.neisApiKey) {
      alert("❌ [오류] 관리자 모드의 [나이스(NEIS) 인증키 연동]에 API 키를 입력해주세요.");
      return;
    }
    setIsNeisLoading(true);
    try {
      if (type === 'timetable') {
        const url = `https://open.neis.go.kr/hub/hisTimetable?KEY=${schoolConfig.neisApiKey}&Type=json&ATPT_OFCDC_SC_CODE=${schoolConfig.eduCode}&SD_SCHUL_CODE=${schoolConfig.schoolCode}&GRADE=${editTargetGrade}&CLASS_NM=${editTargetClass}&ALL_TI_YMD=${adminDateKey}`;
        const res = await fetch(url);
        const data = await res.json();

        if (data.hisTimetable) {
          const rows = data.hisTimetable[1].row;
          const newTimetable: Record<number, string> = {};
          rows.forEach((row: any) => {
            let subject = row.ITRT_CNTNT || '';
            subject = subject.replace(/\*/g, '');
            subject = subject.replace(/\([^)]*\)/g, ''); // 괄호와 괄호 안 내용 모두 제거
            subject = subject.trim();
            newTimetable[row.PERIO] = subject;
          });
          const key = `${editTargetGrade}-${editTargetClass}`;
          
          setTempClassTimetables(prev => ({
            ...prev,
            [key]: {
              ...(prev[key] || {}),
              [adminTimetableDay]: newTimetable
            }
          }));
          alert(`📡 [NEIS 연동 완료] 선택하신 요일의 학기 고정 시간표를 덮어썼습니다!`);
        } else {
          alert(`⚠ 해당 날짜의 시간표 데이터가 NEIS에 없습니다.`);
        }

      } else if (type === 'meal') {
        const yearMonth = adminDateKey.substring(0, 6);
        const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?KEY=${schoolConfig.neisApiKey}&Type=json&pSize=100&ATPT_OFCDC_SC_CODE=${schoolConfig.eduCode}&SD_SCHUL_CODE=${schoolConfig.schoolCode}&MLSV_FROM_YMD=${yearMonth}01&MLSV_TO_YMD=${yearMonth}31`;
        const res = await fetch(url);
        const data = await res.json();

        if (data.mealServiceDietInfo) {
          const rows = data.mealServiceDietInfo[1].row;
          const monthMeals: Record<string, { lunch: string[]; dinner: string[] }> = {};
          
          rows.forEach((row: any) => {
            const ymd = row.MLSV_YMD;
            if (!ymd) return;
            if (!monthMeals[ymd]) {
              monthMeals[ymd] = { lunch: ['급식 없음'], dinner: ['급식 없음'] };
            }
            const cleanedMenu = String(row.DDISH_NM || '').split('<br/>')
              .map((item: string) => item.replace(/\s*\([\d\.,\s]+\)/g, '').replace(/[\d\.]+\*?$/g, '').trim())
              .filter(Boolean);
            
            if (row.MMEAL_SC_CODE === '2') monthMeals[ymd].lunch = cleanedMenu;     
            else if (row.MMEAL_SC_CODE === '3') monthMeals[ymd].dinner = cleanedMenu; 
          });
          
          setTempMeals(prev => {
            const merged = { ...prev, ...monthMeals };
            setMeals(merged);
            try { localStorage.setItem('meal_data', JSON.stringify(merged)); } catch (e) {}
            syncGlobalData({ meals: merged });
            return merged;
          });
          setRiroStatus({
            type: 'success',
            message: `📡 [NEIS 연동 완료] ${yearMonth.substring(0, 4)}년 ${Number(yearMonth.substring(4, 6))}월 한 달 치(${Object.keys(monthMeals).length}일) 급식을 일괄 추출 및 저장했습니다!`
          });
        } else {
          setRiroStatus({
            type: 'warning',
            message: `⚠️ 해당 월의 급식 데이터가 NEIS 공공데이터에 등록되어 있지 않습니다.`
          });
        }
      }
    } catch (err: any) {
      console.log("Fetch error:", err.message);
      setRiroStatus({ type: 'error', message: `❌ NEIS 연동 오류 발생: ${err?.message || ''}` });
    } finally {
      setIsNeisLoading(false);
    }
  };

  // 💡 URL에서 연도(year), 월(month), 식단구분(meal_code: 중식/석식) 자동 추출 헬퍼
  const getRiroUrlMeta = (rawUrl: string) => {
    let targetYear = adminDate.split('-')[0];
    let targetMonth = adminDate.split('-')[1];
    let defaultMealType: 'lunch' | 'dinner' | 'both' = 'both';
    try {
      let u = rawUrl.trim();
      if (u && !u.startsWith('http://') && !u.startsWith('https://')) u = 'https://' + u;
      if (u) {
        const parsed = new URL(u);
        const yParam = parsed.searchParams.get('year');
        const mParam = parsed.searchParams.get('month');
        const codeParam = parsed.searchParams.get('meal_code') || '';
        if (yParam && /^\d{4}$/.test(yParam)) targetYear = yParam;
        if (mParam && /^\d{1,2}$/.test(mParam)) targetMonth = mParam.padStart(2, '0');
        const decodedCode = decodeURIComponent(codeParam);
        if (decodedCode.includes('석식') || decodedCode.includes('저녁') || rawUrl.includes('%EC%84%9D%EC%8B%9D')) {
          defaultMealType = 'dinner';
        } else if (decodedCode.includes('중식') || decodedCode.includes('점심') || rawUrl.includes('%EC%A4%91%EC%8B%9D')) {
          defaultMealType = 'lunch';
        }
      }
    } catch (e) {}
    return { targetYear, targetMonth, defaultMealType };
  };

  // 💡 [API 키 불필요] 리로스쿨 월간 식단표(meal_schedule.php HTML 또는 Ctrl+A 복사 텍스트) 자체 정밀 파서
  const parseRiroMealDeterministic = (
    rawInput: string,
    targetYear: string,
    targetMonth: string,
    defaultMealType: 'lunch' | 'dinner' | 'both',
    fallbackDateKey: string
  ): Record<string, { lunch?: string[]; dinner?: string[] }> => {
    const result: Record<string, { lunch?: string[]; dinner?: string[] }> = {};
    if (!rawInput || !rawInput.trim()) return result;

    let text = rawInput
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '\n')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '\n')
      .replace(/<(br|p|div|li|tr|td|th)\b[^>]*>/gi, '\n')
      .replace(/<\/(p|div|li|tr|td|th)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>');

    // 복사한 텍스트 내부에 "2026년 11월" 등이 명시되어 있으면 해당 연/월을 우선 반영
    const ymMatch =
      text.match(/(20\d{2})\s*년\s*(1[0-2]|0?[1-9])\s*월/) ||
      text.match(/(20\d{2})\s*[.\-/]\s*(1[0-2]|0?[1-9])(?!\d)/);
    const effectiveYear = ymMatch ? ymMatch[1] : targetYear;
    const effectiveMonth = ymMatch ? ymMatch[2].padStart(2, '0') : targetMonth.padStart(2, '0');

    // 크롬에서 표(table)를 Ctrl+A, Ctrl+C 복사할 때 셀(td) 사이가 탭(\t)으로 이어지므로 \r, \n, \t 모두 분리
    const rawLines = text.split(/[\r\n\t]+/).map(l => l.trim()).filter(Boolean);

    const ignoreKeywords = [
      '리로스쿨', '로그아웃', '마이페이지', '급식일정', '오늘의 식단', '월간', '주간', '일간',
      '이전달', '다음달', '목록', '인쇄', '글쓰기', '등록', '수정', '삭제', '검색', 'Copyright',
      '개인정보', '이용약관', '고객센터', '원산지', '알레르기', '영양량', '칼로리', '탄수화물', '단백질', '지방'
    ];

    const cleanFoodItem = (line: string): string => {
      let s = line
        .replace(/\([0-9.,\s]+\)/g, '')
        .replace(/[①-⑳]/g, '')
        .replace(/\d+(\.\d+)?\s*(kcal|Kcal|KCAL)/gi, '')
        .replace(/^[-•·*▪▫]\s*/, '')
        .trim();
      if (!s || s.length < 2 || s.length > 28) return '';
      if (/^\d+$/.test(s)) return '';
      if (/^\d{4}년|\d{1,2}월/.test(s)) return '';
      if (/^(일|월|화|수|목|금|토)(\s+(일|월|화|수|목|금|토))*$/.test(s)) return '';
      if (/^\[?(조식|중식|석식|점심|저녁|아침)\]?$/.test(s)) return '';
      if (ignoreKeywords.some(k => s.includes(k))) return '';
      if (!/[가-힣]/.test(s)) return '';
      return s;
    };

    // 달력 요일 헤더("일 월 화 수 목 금 토" 또는 연속 요일) 이후부터 탐색 시작
    let startIdx = 0;
    for (let i = 0; i < rawLines.length; i++) {
      if (/^일\s+월\s+화|^월\s+화\s+수/.test(rawLines[i])) {
        startIdx = i + 1;
        break;
      }
      if (rawLines[i] === '금' && rawLines[i + 1] === '토') {
        startIdx = i + 2;
        break;
      }
    }

    let currentDay = 0;
    let isOutsideCurrentMonth = false;
    let hasReachedMonthEnd = false;
    const lockedSubType: 'lunch' | 'dinner' | null =
      defaultMealType === 'lunch' ? 'lunch' : defaultMealType === 'dinner' ? 'dinner' : null;
    let activeSubType: 'lunch' | 'dinner' = lockedSubType || 'lunch';

    for (let i = startIdx; i < rawLines.length; i++) {
      const line = rawLines[i];

      // 월/일이 함께 적힌 셀 감지 (예: "11/30", "12월 1일")
      const mdMatch = line.match(/^(1[0-2]|0?[1-9])\s*[월./-]\s*(3[01]|[12][0-9]|0?[1-9])(?:\s*일)?(?:\s*\([월화수목금토일]\))?$/);
      if (mdMatch) {
        const mStr = mdMatch[1].padStart(2, '0');
        const dNum = parseInt(mdMatch[2], 10);
        if (mStr !== effectiveMonth) {
          isOutsideCurrentMonth = true;
          if (currentDay >= 25) hasReachedMonthEnd = true;
          continue;
        }
        if (!hasReachedMonthEnd && dNum >= 1 && dNum <= 31) {
          currentDay = dNum;
          isOutsideCurrentMonth = false;
          activeSubType = lockedSubType || 'lunch';
          continue;
        }
      }

      // 날짜 숫자 감지 (예: "1", "2", "03", "15일", "2 (월)")
      const dayMatch = line.match(/^(3[01]|[12][0-9]|0?[1-9])(?:\s*일)?(?:\s*\([월화수목금토일]\))?$/);
      if (dayMatch) {
        const dNum = parseInt(dayMatch[1], 10);
        if (hasReachedMonthEnd) continue;
        if (currentDay === 0) {
          // 달력 첫 줄의 전달 말일(20~31일)은 건너뛰고, 이번 달 1~7일이 나올 때 시작
          if (dNum >= 20 && dNum <= 31) {
            isOutsideCurrentMonth = true;
            continue;
          }
          if (dNum >= 1 && dNum <= 7) {
            currentDay = dNum;
            isOutsideCurrentMonth = false;
            activeSubType = lockedSubType || 'lunch';
            continue;
          }
        } else {
          if (dNum > currentDay && dNum <= 31 && (dNum - currentDay <= 7)) {
            currentDay = dNum;
            isOutsideCurrentMonth = false;
            activeSubType = lockedSubType || 'lunch';
            continue;
          }
          // 달력 마지막 줄의 다음 달 초일(1~7일)은 무시
          if (currentDay >= 25 && dNum >= 1 && dNum <= 7) {
            isOutsideCurrentMonth = true;
            hasReachedMonthEnd = true;
            continue;
          }
        }
      }

      // 상단/하단 탭 메뉴('조식 | 중식 | 석식') 때문에 식단 종류가 석식으로 잘못 바뀌는 현상 방지:
      // lockedSubType('lunch' 또는 'dinner')이 지정된 경우에는 절대 탭 글자로 바뀌지 않도록 고정
      if (/^\[?중식\]?$|^점심(\s*식단)?$/.test(line)) {
        if (!lockedSubType) activeSubType = 'lunch';
        continue;
      }
      if (/^\[?석식\]?$|^저녁(\s*식단)?$/.test(line)) {
        if (!lockedSubType) activeSubType = 'dinner';
        continue;
      }
      if (/^\[?조식\]?$|^아침(\s*식단)?$/.test(line)) {
        continue;
      }

      if (currentDay >= 1 && currentDay <= 31 && !isOutsideCurrentMonth) {
        const dateKey = `${effectiveYear}${effectiveMonth}${String(currentDay).padStart(2, '0')}`;
        const food = cleanFoodItem(line);
        if (food) {
          if (!result[dateKey]) result[dateKey] = {};
          const targetSlot = lockedSubType || activeSubType;
          const list = result[dateKey][targetSlot] || [];
          if (!list.includes(food)) {
            result[dateKey][targetSlot] = [...list, food];
          }
        }
      }
    }

    // 만약 월간 달력 형태가 아니라 특정 하루 식단만 복사한 경우
    if (Object.keys(result).length === 0) {
      let singleType: 'lunch' | 'dinner' = lockedSubType || 'lunch';
      for (const line of rawLines) {
        if (/^\[?중식\]?$|^점심/.test(line)) { if (!lockedSubType) singleType = 'lunch'; continue; }
        if (/^\[?석식\]?$|^저녁/.test(line)) { if (!lockedSubType) singleType = 'dinner'; continue; }
        const food = cleanFoodItem(line);
        if (food) {
          if (!result[fallbackDateKey]) result[fallbackDateKey] = {};
          const list = result[fallbackDateKey][singleType] || [];
          if (!list.includes(food)) {
            result[fallbackDateKey][singleType] = [...list, food];
          }
        }
      }
    }

    return result;
  };

  // 💡 추출된 식단 데이터를 기존 중식/석식을 보존하면서 병합 및 즉시 동기화
  const applyExtractedRiroMeals = (
    extractedMap: Record<string, { lunch?: string[]; dinner?: string[] }>,
    defaultMealType: 'lunch' | 'dinner' | 'both',
    sourceLabel: string
  ) => {
    const dateKeys = Object.keys(extractedMap);
    if (dateKeys.length === 0) return false;

    const newMeals: Record<string, { lunch: string[]; dinner: string[] }> = { ...tempMeals };
    let count = 0;

    for (const dKey of dateKeys) {
      const existing = newMeals[dKey] || { lunch: ['급식 없음'], dinner: ['급식 없음'] };
      const extLunch = extractedMap[dKey]?.lunch?.filter(Boolean) || [];
      const extDinner = extractedMap[dKey]?.dinner?.filter(Boolean) || [];

      if (extLunch.length === 0 && extDinner.length === 0) continue;

      newMeals[dKey] = {
        lunch: extLunch.length > 0
          ? extLunch
          : (defaultMealType === 'dinner' ? existing.lunch : ['급식 없음']),
        dinner: extDinner.length > 0
          ? extDinner
          : (defaultMealType === 'lunch' ? existing.dinner : ['급식 없음'])
      };
      count++;
    }

    if (count === 0) return false;

    setTempMeals(newMeals);
    setMeals(newMeals);
    try { localStorage.setItem('meal_data', JSON.stringify(newMeals)); } catch (e) {}
    syncGlobalData({ meals: newMeals });

    const sortedKeys = dateKeys.sort();
    const firstKey = sortedKeys[0];
    let jumpedDateStr = adminDate;
    if (firstKey && firstKey.length === 8 && !extractedMap[adminDateKey]) {
      jumpedDateStr = `${firstKey.substring(0, 4)}-${firstKey.substring(4, 6)}-${firstKey.substring(6, 8)}`;
      setAdminDate(jumpedDateStr);
    }

    const typeDesc = defaultMealType === 'dinner' ? '🌙 석식(저녁)' : defaultMealType === 'lunch' ? '☀️ 중식(점심)' : '중식·석식';
    setRiroStatus({
      type: 'success',
      message: `✅ [${sourceLabel} 완료] 총 ${count}일 치 ${typeDesc} 메뉴가 달력에 일괄 저장·동기화되었습니다! (아래 ${jumpedDateStr} 식단 칸에서 확인 가능 · 만약 중식/석식이 반대로 들어갔다면 우측 [중식↔석식 맞바꾸기] 버튼을 눌러주세요!)`
    });
    return true;
  };

  // 💡 실수로 중식을 석식 칸에(또는 석식을 중식 칸에) 넣었을 때 1초 만에 해당 월의 중식↔석식을 맞바꾸는 함수
  const handleSwapMonthMeals = () => {
    const adminYm = adminDateKey.substring(0, 6);
    const { targetYear, targetMonth } = getRiroUrlMeta(adminRiroUrl);
    const riroYm = `${targetYear}${targetMonth.padStart(2, '0')}`;

    const allKeys = Object.keys(tempMeals);
    // 현재 선택된 달(adminYm) 또는 리로스쿨 URL 달(riroYm)에 해당하는 날짜 키 찾기
    let targetKeys = allKeys.filter(k => k.startsWith(adminYm));
    if (targetKeys.length === 0 && riroYm !== adminYm) {
      targetKeys = allKeys.filter(k => k.startsWith(riroYm));
    }

    if (targetKeys.length === 0) {
      setRiroStatus({
        type: 'warning',
        message: `⚠️ 현재 선택된 달(${adminDate.substring(0, 7)})에 저장된 급식 데이터가 없습니다.`
      });
      return;
    }

    const newMeals: Record<string, { lunch: string[]; dinner: string[] }> = { ...tempMeals };
    let swappedCount = 0;

    for (const dKey of targetKeys) {
      const item = newMeals[dKey];
      if (!item) continue;
      const oldLunch = item.lunch && item.lunch.length > 0 ? item.lunch : ['급식 없음'];
      const oldDinner = item.dinner && item.dinner.length > 0 ? item.dinner : ['급식 없음'];
      newMeals[dKey] = {
        lunch: oldDinner,
        dinner: oldLunch
      };
      swappedCount++;
    }

    setTempMeals(newMeals);
    setMeals(newMeals);
    try { localStorage.setItem('meal_data', JSON.stringify(newMeals)); } catch (e) {}
    syncGlobalData({ meals: newMeals });

    const ymStr = `${targetKeys[0].substring(0, 4)}년 ${Number(targetKeys[0].substring(4, 6))}월`;
    setRiroStatus({
      type: 'success',
      message: `🔄 [${ymStr} 중식 ↔ 석식 맞바꾸기 완료] 총 ${swappedCount}일 치의 석식과 중식 위치를 즉시 맞바꾸어 저장했습니다! (방금 석식에 들어갔던 식단이 ☀️ 중식으로 모두 이동되었습니다.)`
    });
  };

  const handleFetchRiroMeal = async () => {
    if (!adminRiroUrl.trim()) {
      setRiroStatus({ type: 'warning', message: '⚠️ 리로스쿨 주소(예: sajikg.riroschool.kr 또는 식단 페이지 URL)를 입력해주세요.' });
      return;
    }

    setIsNeisLoading(true);
    setRiroStatus({ type: 'info', message: '⏳ 리로스쿨 페이지에 접속하여 식단 데이터를 확인하는 중입니다...' });

    try {
      const { targetYear, targetMonth } = getRiroUrlMeta(adminRiroUrl);
      const effectiveMealType: 'lunch' | 'dinner' = riroTargetMealType;
      let htmlContent = '';
      let isGeoBlocked = false;

      // 1. Electron(.exe) 환경이면 PC 국내 IP로 직접 접속 (구버전 .exe의 fetch-local-url 자동 호환 포함)
      if ((window as any).electron?.ipcRenderer) {
        let normalizedUrl = adminRiroUrl.trim();
        if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
          normalizedUrl = 'https://' + normalizedUrl;
        }
        try {
          const res = await (window as any).electron.ipcRenderer.invoke('fetch-riro-meal', {
            url: normalizedUrl,
            riroId: adminRiroId.trim(),
            riroPw: adminRiroPw.trim(),
            year: targetYear,
            month: targetMonth
          });
          if (res?.success && res?.data) {
            htmlContent = res.data;
          }
        } catch (ipcErr: any) {
          // 구버전 .exe(v1.3.6 등)에는 fetch-riro-meal 대신 fetch-local-url 핸들러가 내장되어 있으므로 자동 폴백
          try {
            const fallbackRes = await (window as any).electron.ipcRenderer.invoke('fetch-local-url', {
              url: normalizedUrl
            });
            if (fallbackRes?.success && fallbackRes?.data) {
              htmlContent = fallbackRes.data;
            }
          } catch (e2) {}
        }
      } else {
        // 2. 웹 서버(/api/riro-meal) 호출
        try {
          const res = await fetch('/api/riro-meal', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              url: adminRiroUrl.trim(),
              riroId: adminRiroId.trim(),
              riroPw: adminRiroPw.trim(),
              year: targetYear,
              month: targetMonth
            })
          });
          const json = await res.json();
          if (json?.isGeoBlocked || res.status === 403) {
            isGeoBlocked = true;
          } else if (json?.success && json?.data) {
            htmlContent = json.data;
          }
        } catch (e) {}
      }

      if (isGeoBlocked || htmlContent.includes('해외 IP') || htmlContent.includes('접속이 제한되었습니다')) {
        setShowRiroPasteBox(true);
        setRiroStatus({
          type: 'warning',
          message: '🔒 리로스쿨 보안 정책(CloudFront)상 해외 클라우드 서버 IP를 통한 직접 접속이 차단(403)되어 있습니다. (PC용 .exe 앱에서는 국내 IP로 작동하며, 웹에서는 아래 [1단계: 식단 페이지 열기] → 전체복사(Ctrl+A, Ctrl+C) → 붙여넣기를 하시면 API 키 없이도 1초 만에 한 달 치가 등록됩니다!)'
        });
        return;
      }

      if (!htmlContent || htmlContent.length < 50) {
        setShowRiroPasteBox(true);
        setRiroStatus({
          type: 'warning',
          message: '⚠️ 리로스쿨 페이지가 로그인 전용이거나 데이터를 바로 가져오지 못했습니다. 아래 [1단계: 식단 페이지 열기] 후 화면을 복사(Ctrl+A → Ctrl+C)하여 붙여넣어 주세요!'
        });
        return;
      }

      // 1차: API 키 없이도 동작하는 자체 달력/식단 파서 실행
      const detResult = parseRiroMealDeterministic(htmlContent, targetYear, targetMonth, effectiveMealType, adminDateKey);
      if (applyExtractedRiroMeals(detResult, effectiveMealType, '리로스쿨 식단 연동')) {
        return;
      }

      // 2차: AI 파서 폴백
      const promptText = `
너는 대한민국 학교 리로스쿨(RiroSchool) 급식 식단 추출 AI야.
기준 연월은 ${targetYear}년 ${targetMonth}월이고, 기본 식단 구분은 "${effectiveMealType === 'dinner' ? '석식(dinner)' : '중식(lunch)'}" 이야.
아래 데이터에서 날짜별 식단 메뉴를 찾아서 JSON으로 추출해줘.
날짜 키는 반드시 "${targetYear}${targetMonth}DD" 8자리(예: "${targetYear}${targetMonth}02") 형식으로 만들고, 값은 { "lunch": [...], "dinner": [...] } 형태로 반환해.
마찬가지로 알레르기 숫자나 kcal는 제거해줘.

데이터:
${htmlContent.substring(0, 28000)}
`;
      const rawText = await callUnifiedAi(promptText, undefined, undefined, true);
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (applyExtractedRiroMeals(parsed, effectiveMealType, '리로스쿨 AI 식단 연동')) {
          return;
        }
      }

      setShowRiroPasteBox(true);
      setRiroStatus({
        type: 'warning',
        message: '⚠️ 리로스쿨 로그인이 필요한 페이지입니다. 아래 [1단계: 리로스쿨 식단 페이지 열기]를 눌러 화면 전체 선택(Ctrl+A) 후 복사(Ctrl+C)하여 아래 칸에 붙여넣어 주세요!'
      });
    } catch (err: any) {
      setShowRiroPasteBox(true);
      setRiroStatus({
        type: 'error',
        message: `❌ 리로스쿨 직접 접속 안내: ${err?.message || '오류가 발생했습니다.'} (아래 복사·붙여넣기 기능을 이용하시면 즉시 등록됩니다.)`
      });
    } finally {
      setIsNeisLoading(false);
    }
  };

  const handleParseRiroText = async (overrideText?: string, forcedMealType?: 'lunch' | 'dinner') => {
    const textToParse = (overrideText !== undefined ? overrideText : riroPasteText).trim();
    if (!textToParse) {
      setRiroStatus({ type: 'warning', message: '⚠️ 리로스쿨 식단 페이지에서 복사한 텍스트를 아래 칸에 붙여넣어 주세요.' });
      return;
    }

    const effectiveMealType: 'lunch' | 'dinner' = forcedMealType || riroTargetMealType || 'lunch';
    if (forcedMealType) {
      setRiroTargetMealType(forcedMealType);
    }

    setIsNeisLoading(true);
    setRiroStatus({
      type: 'info',
      message: `⏳ 붙여넣은 리로스쿨 식단을 [${effectiveMealType === 'lunch' ? '☀️ 중식(점심)' : '🌙 석식(저녁)'}] 메뉴로 자동 분석 중입니다...`
    });

    try {
      const { targetYear, targetMonth } = getRiroUrlMeta(adminRiroUrl);

      // 1차: API 키 없이 즉시 작동하는 자체 달력 파서로 추출 (URL의 기존 meal_code에 끌려가지 않고 사용자가 선택한 중식/석식 기준 적용)
      const detResult = parseRiroMealDeterministic(textToParse, targetYear, targetMonth, effectiveMealType, adminDateKey);
      if (applyExtractedRiroMeals(detResult, effectiveMealType, '리로스쿨 식단 자동 등록')) {
        setRiroPasteText('');
        return;
      }

      // 2차: 자체 파서로 날짜 매칭이 안 된 특수 형식일 경우 AI 파서 호출
      const promptText = `
너는 학교 리로스쿨 급식 식단 분석기야.
사용자가 리로스쿨 화면에서 복사해 붙여넣은 아래 텍스트에서 급식 메뉴를 추출해줘.
기준 연월은 ${targetYear}년 ${targetMonth}월이고, 선택 기준일은 "${adminDateKey}", 식단 구분은 "${effectiveMealType}" 이야.

[규칙]
1. 텍스트에 여러 날짜(예: 1, 2, 3... 또는 1일, 2일)가 있으면 각각 "${targetYear}${targetMonth}DD" 형태의 8자리 "YYYYMMDD" 키로 만들어줘.
2. 식단 구분이 "dinner"(석식)이면 메뉴들을 "dinner" 배열에 넣고 "lunch"는 빈 배열 [] 로 둬.
3. 식단 구분이 "lunch"(중식)이면 메뉴들을 "lunch" 배열에 넣고 "dinner"는 빈 배열 [] 로 둬.
4. 알레르기 번호, 칼로리(kcal), 영양 정보는 모두 제거하고 순수 음식 이름만 배열로 넣어줘.
5. 마크다운 없이 순수 JSON으로만 응답해.

복사한 텍스트:
${textToParse}
`;
      const rawText = await callUnifiedAi(promptText, undefined, undefined, true);
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('식단 텍스트에서 메뉴를 찾지 못했습니다.');

      const parsed = JSON.parse(jsonMatch[0]);
      if (applyExtractedRiroMeals(parsed, effectiveMealType, '리로스쿨 AI 식단 분석')) {
        setRiroPasteText('');
      } else {
        throw new Error('추출된 식단 메뉴가 없습니다. 리로스쿨 식단표 화면에서 전체 선택(Ctrl+A) 후 복사(Ctrl+C)했는지 확인해주세요.');
      }
    } catch (err: any) {
      setRiroStatus({ type: 'error', message: `❌ 식단 텍스트 분석 실패: ${err?.message || '오류가 발생했습니다.'}` });
    } finally {
      setIsNeisLoading(false);
    }
  };

  
  const handleFetchAppinServer = async () => {
    if (!adminAppinServerUrl) {
      alert("압핀 서버 주소(IP 등)를 입력해주세요.");
      return;
    }
    const isGemini = (schoolConfig as any).aiProvider !== 'groq';
    if (!isGemini && !(schoolConfig as any).groqApiKey) {
      alert(`❌ [API 키 필요] 관리자 모드에 Groq API 키를 입력해주세요. (서버 HTML 분석용)`);
      return;
    }
    setIsNeisLoading(true);
    try {
      let htmlText = "";
      // 자동 교정: 슬래시(/)를 콜론(:)으로 잘못 입력한 경우 포트 번호로 교정
      let formattedUrl = adminAppinServerUrl.trim();
      formattedUrl = formattedUrl.replace(/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/, '$1:$2');
      if (!formattedUrl.startsWith('http')) {
        formattedUrl = 'http://' + formattedUrl;
      }

      if ((window as any).electron?.ipcRenderer) {
        const res = await (window as any).electron.ipcRenderer.invoke('fetch-local-url', { url: formattedUrl });
        if (!res.success) throw new Error(res.error);
        htmlText = res.data;
      } else {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000); // 8초 타임아웃
        const res = await fetch(formattedUrl, { signal: controller.signal });
        clearTimeout(timeoutId);
        htmlText = await res.text();
      }

      if (!htmlText || htmlText.length < 100) {
        throw new Error("서버에서 유효한 데이터를 받지 못했습니다.");
      }

      // Send HTML to AI
      const promptText = `
너는 학교 시간표 분석 AI야. 다음은 학교 내부망 시간표 서버에서 가져온 HTML 소스코드야.
여기서 ${editTargetGrade}학년 ${editTargetClass}반의 이번 주(월~금요일), 1교시부터 7교시까지의 수업 과목을 전부 추출해줘.
[엄격한 추출 규칙]
1. 월요일은 "1", 화요일은 "2", 수요일은 "3", 목요일은 "4", 금요일은 "5" 를 최상위 키(key)로 사용해.
2. [가장 중요] 시간표 텍스트에 교사 이름(2~3글자 한글)이나 장소명(미술실, 강당 등)이 섞여있다면 100% 제거하고 오직 '순수 과목명'만 남겨.
3. 슬래시(/), 괄호(), 하이픈(-), 쉼표(,), 줄바꿈 등으로 구분된 텍스트는 교사/장소일 확률이 높으므로 완벽히 삭제해. (예: "진로활동/구민" -> "진로활동", "체육(박지성)" -> "체육")
4. 과목명과 교사명이 기호 없이 붙어있는 경우에도 의미를 유추해 사람 이름을 제거해. (예: "미적분I김교사" -> "미적분I")
5. 과목명 앞의 A, B, C, D 등 이동수업 알파벳을 완벽하게 제거해. (예: "C세포와물질대사" -> "세포와 물질대사")
6. 띄어쓰기를 예쁘게 교정해 (예: 독서와작문 -> 독서와 작문)
7. 빈칸은 "-" 로 표시해.
8. 반드시 마크다운 백틱 없이 순수 JSON 포맷으로만 응답해.

응답 예시:
{
  "1": { "1": "진로활동", "2": "독서와 작문", "3": "역학과 에너지", "4": "프랑스어 회화", "5": "세포와 물질대사", "6": "미술과 매체", "7": "미적분I" },
  "2": { "1": "독서와 작문", "2": "자율활동", "3": "스포츠 과학", "4": "미술과 매체", "5": "미적분I", "6": "영어II", "7": "미술 감상과 비평" },
  "3": { "1": "독서와 작문", "2": "프랑스어 회화", "3": "영어II", "4": "스포츠 과학", "5": "역학과 에너지", "6": "-", "7": "창체" },
  "4": { "1": "...", ... },
  "5": { "1": "...", ... }
}

HTML 소스코드:
${htmlText.substring(0, 30000)}
      `;

      const responseText = await callUnifiedAi(promptText, undefined, undefined, true);
      const parsedObj = JSON.parse(responseText.replace(/```json/g, '').replace(/```/g, '').trim());
      const classKey = `${editTargetGrade}-${editTargetClass}`;
      setTempClassTimetables(prev => ({
        ...prev,
        [classKey]: parsedObj
      }));

      alert(`✅ 서버 접속 성공! ${editTargetGrade}학년 ${editTargetClass}반의 이번 주 시간표를 인공지능이 추출했습니다.`);
    } catch (err: any) {
      console.log("Fetch error:", err.message);
      if (err.name === 'AbortError' || err.message?.includes('aborted')) {
        if ((window as any).electron?.ipcRenderer) {
          alert('❌ 서버 연동 실패 (시간 초과)\n압핀 서버(IP: ' + adminAppinServerUrl + ')가 응답하지 않습니다.\n\n1. 입력하신 IP가 올바른지 확인해주세요. (예: 10.123.45.67:1053)\n2. 해당 컴퓨터(서버)가 켜져 있고 압핀 프로그램이 실행 중인지 확인해주세요.');
        } else {
          alert('❌ 서버 연동 실패 (웹 브라우저 보안 및 시간 초과)\n입력하신 내부망 IP 주소로 접근할 수 없습니다.\n웹 브라우저에서는 내부망 IP 접근이 보안상 차단되므로 제공된 Electron PC 전용 앱을 설치하여 사용하셔야 합니다.');
        }
      } else if (err.message === 'Failed to fetch' || err.message.includes('fetch')) {
         if ((window as any).electron?.ipcRenderer) {
           alert('❌ 서버 연동 실패\n입력하신 압핀 서버(서랍장) 주소로 접속할 수 없거나, 구글 AI 서버 접속에 실패했습니다.\n1. 압핀 서버 IP 주소와 포트 번호가 올바른지 확인해주세요.\n2. 컴퓨터가 인터넷에 정상적으로 연결되어 있는지 확인해주세요.');
         } else {
           alert('❌ 서버 연동 실패 (Failed to fetch)\n웹 브라우저 보안 정책(CORS/Mixed Content)으로 인해 웹 환경에서는 로컬 내부망 IP 주소로 직접 접근할 수 없습니다.\n제공된 Electron PC 전용 앱을 설치하여 사용하시면 정상적으로 내부망 서버 연동이 가능합니다.');
         }
      } else {
         alert('❌ 서버 연동 실패: ' + (err.message || '입력하신 압핀 서버(IP) 주소가 잘못되었거나 서버가 꺼져있을 수 있습니다.'));
      }
    } finally {
      setIsNeisLoading(false);
    }
  };


  const processAppinDatBuffer = async (arrayBuffer: ArrayBuffer, fileName: string, isAutoWatch = false): Promise<boolean> => {
    const bytes = new Uint8Array(arrayBuffer);

    const headerHex = Array.from(bytes.slice(0, 64))
      .map(b => b.toString(16).padStart(2, '0').toUpperCase())
      .join(' ');

    const APPIN_XOR_KEY = [0x37, 0x6E, 0x31, 0x62, 0x6D, 0x75]; // "7n1bmu"
    const isAppinEncrypted =
      bytes.length >= 4 &&
      bytes[0] === 0x23 && // '#'
      bytes[1] === 0x68 && // 'h'
      bytes[2] === 0x5F && // '_' ('n' ^ 0x31)
      bytes[3] === 0x64;   // 'd'

    const decodeEucKr = (buf: Uint8Array) => {
      const cleaned = new Uint8Array(buf.length);
      for (let i = 0; i < buf.length; i++) {
        const b = buf[i];
        if (b === 0x00) cleaned[i] = 0x0A;
        else if (b < 0x20 && b !== 0x09 && b !== 0x0A && b !== 0x0D) cleaned[i] = 0x20;
        else cleaned[i] = b;
      }
      try {
        return new TextDecoder('euc-kr').decode(cleaned);
      } catch {
        return new TextDecoder('utf-8', { fatal: false }).decode(cleaned);
      }
    };

    let decodedText = '';
    let bestXorKey = 0;
    const countKorean = (str: string) => (str.match(/[가-힣]/g) || []).length;

    if (isAppinEncrypted) {
      const decryptedBytes = new Uint8Array(bytes.length);
      let colIdx = 0;
      for (let i = 0; i < bytes.length; i++) {
        const b = bytes[i];
        if (b === 0x0A || b === 0x0D) {
          decryptedBytes[i] = b;
          colIdx = 0;
        } else {
          if (b > 0x20) {
            const x = b ^ APPIN_XOR_KEY[colIdx % 6];
            decryptedBytes[i] = x > 0x20 ? x : b;
          } else {
            decryptedBytes[i] = b;
          }
          colIdx++;
        }
      }
      decodedText = decodeEucKr(decryptedBytes);
    } else {
      decodedText = decodeEucKr(bytes);
      let maxKoreanCount = countKorean(decodedText);
      if (maxKoreanCount < 10 && bytes.length > 32) {
        const sampleLen = Math.min(bytes.length, 16384);
        const sample = bytes.slice(0, sampleLen);
        for (let k = 1; k < 256; k++) {
          const xored = new Uint8Array(sampleLen);
          for (let i = 0; i < sampleLen; i++) xored[i] = sample[i] ^ k;
          const kCount = countKorean(decodeEucKr(xored));
          if (kCount > maxKoreanCount + 20) {
            maxKoreanCount = kCount;
            bestXorKey = k;
          }
        }
        if (bestXorKey > 0) {
          const fullXored = new Uint8Array(bytes.length);
          for (let i = 0; i < bytes.length; i++) fullXored[i] = bytes[i] ^ bestXorKey;
          decodedText = decodeEucKr(fullXored);
        }
      }
    }

    const rawLines = decodedText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    const ipMatch = decodedText.match(/\b(?:10|172|192)\.\d{1,3}\.\d{1,3}\.\d{1,3}(?::\d{2,5})?\b/);
    if (ipMatch && !adminAppinServerUrl) {
      setAdminAppinServerUrl(ipMatch[0]);
    }

    const sbjLine = rawLines.find(l => l.startsWith('#sbjnames '));
    const tcrLine = rawLines.find(l => l.startsWith('#tcrnames '));
    const clsLine = rawLines.find(l => l.startsWith('#clsnames '));
    const hndLine = rawLines.find(l => l.startsWith('#hnd '));
    const sjpIndex = rawLines.findIndex(l => l.startsWith('#sjp'));

    if (sbjLine && sjpIndex !== -1) {
      const subjectMap: Record<number, string> = {};
      const sbjEntries = sbjLine.replace(/^#sbjnames\s+/, '').split(',');
      sbjEntries.forEach((entry, idx) => {
        const name = entry.split('^')[0]?.trim();
        if (name) subjectMap[idx + 1] = name;
      });

      const teacherMap: Record<number, string> = {};
      if (tcrLine) {
        const tcrEntries = tcrLine.replace(/^#tcrnames\s+/, '').split(',');
        tcrEntries.forEach((entry, idx) => {
          const name = entry.split('^')[0]?.trim();
          if (name) teacherMap[idx + 1] = name;
        });
      }

      const classIndexMap: Record<number, string> = {};
      if (clsLine) {
        const cleanClsLine = clsLine.replace(/^#clsnames\s+/, '');
        const clsMatches = Array.from(cleanClsLine.matchAll(/(?:^|,)\s*\d+\^(\d+-\d+)@/g));
        clsMatches.forEach((m, idx) => {
          classIndexMap[idx + 1] = m[1];
        });
      }
      if (Object.keys(classIndexMap).length < 24) {
        for (let g = 1; g <= 3; g++) {
          for (let c = 1; c <= 8; c++) {
            const idx = (g - 1) * 8 + c;
            if (!classIndexMap[idx]) {
              classIndexMap[idx] = `${g}-${c}`;
            }
          }
        }
      }

      const schoolYearMatch = hndLine?.match(/#hnd\s+(\d{4})/);
      const baseYear = schoolYearMatch ? parseInt(schoolYearMatch[1], 10) : new Date().getFullYear();
      const march1Utc = Date.UTC(baseYear, 2, 1);

      const sjpRowsByDay: Record<number, string> = {};
      const activeDayNums: number[] = [];
      for (let i = sjpIndex + 1; i < rawLines.length; i++) {
        const line = rawLines[i];
        const m = line.match(/^(\d+),\d+,\d+,\d+,\{/);
        if (m) {
          const dNum = parseInt(m[1], 10);
          sjpRowsByDay[dNum] = line;
          const hasLessons = /\d+\(\d+/.test(line);
          if (hasLessons) activeDayNums.push(dNum);
        }
      }

      const selParts = (adminDate || '').split('-').map(Number);
      const refUtc = selParts.length === 3 && !isNaN(selParts[0])
        ? Date.UTC(selParts[0], selParts[1] - 1, selParts[2])
        : Date.now();
      const refDate = new Date(refUtc);
      const dayOfWeek = refDate.getUTCDay();
      const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const mondayUtc = refUtc + diffToMon * 86400000;
      let targetMondayNum = Math.floor((mondayUtc - march1Utc) / 86400000) + 1;

      const hasWeekData = (monNum: number) =>
        [0, 1, 2, 3, 4].some(offset => activeDayNums.includes(monNum + offset));

      if (!hasWeekData(targetMondayNum) && activeDayNums.length > 0) {
        let closestDay = activeDayNums[activeDayNums.length - 1];
        let minDiff = Infinity;
        for (const d of activeDayNums) {
          const diff = Math.abs(d - targetMondayNum);
          if (diff < minDiff) {
            minDiff = diff;
            closestDay = d;
          }
        }
        const closestUtc = march1Utc + (closestDay - 1) * 86400000;
        const closestDow = new Date(closestUtc).getUTCDay();
        const closestDiffToMon = closestDow === 0 ? -6 : 1 - closestDow;
        targetMondayNum = closestDay + closestDiffToMon;
      }

      const isIgnoredSubj = (name?: string) =>
        !name || name === '대강' || name === '공강' || name === '복도감독';

      const formatCellSubject = (rawCell: string): string => {
        if (!rawCell) return '-';
        const activePart = rawCell.split('#')[0].trim();
        if (!activePart) return '-';
        const beforeParen = activePart.split('(')[0].trim();
        if (!beforeParen) return '-';

        const electMatch = beforeParen.match(/^(\d+)>(.+)$/);
        if (electMatch) {
          const groupCode = String.fromCharCode(64 + parseInt(electMatch[1], 10));
          const subjIds = electMatch[2]
            .split('+')
            .map(s => parseInt(s.replace(/\D/g, ''), 10))
            .filter(n => !isNaN(n) && n > 0);
          const validNames = subjIds
            .map(id => subjectMap[id])
            .filter(name => !isIgnoredSubj(name));
          if (validNames.length > 0) {
            return Array.from(new Set(validNames)).join('/');
          }
          return `${groupCode}선택`;
        }

        const subjIds = beforeParen
          .split('+')
          .map(s => parseInt(s.replace(/\D/g, ''), 10))
          .filter(n => !isNaN(n) && n > 0);
        const validNames = subjIds
          .map(id => subjectMap[id])
          .filter(name => !isIgnoredSubj(name));
        if (validNames.length > 0) {
          return Array.from(new Set(validNames)).join('/');
        }
        return '-';
      };

      const newTimetables: Record<string, Record<string, Record<number, string>>> = { ...tempClassTimetables };
      const updatedClassSet = new Set<string>();

      for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
        const dNum = targetMondayNum + dayOffset;
        const rowStr = sjpRowsByDay[dNum];
        const dayKey = String(dayOffset + 1);
        if (!rowStr) continue;

        const classBlocks = rowStr.split('{').slice(1);
        for (const block of classBlocks) {
          const cols = block.split(',');
          const clsIdx = parseInt(cols[0], 10);
          const classKey = classIndexMap[clsIdx];
          if (!classKey) continue;

          if (!newTimetables[classKey]) newTimetables[classKey] = {};
          if (!newTimetables[classKey][dayKey]) newTimetables[classKey][dayKey] = {};

          for (let period = 1; period <= 7; period++) {
            const cellStr = cols[1 + period] || '';
            const subjName = formatCellSubject(cellStr);
            newTimetables[classKey][dayKey][period] = subjName;
          }
          updatedClassSet.add(classKey);
        }
      }

      if (updatedClassSet.size > 0) {
        setTempClassTimetables(newTimetables);
        setClassTimetables(newTimetables);
        try {
          localStorage.setItem('class_timetables_map', JSON.stringify(newTimetables));
          localStorage.setItem('school_class_timetables', JSON.stringify(newTimetables));
        } catch (e) {}
        // 💡 전 학급 전자칠판으로 즉시 실시간 동기화
        syncGlobalData({ classTimetables: newTimetables });

        const curClassKey = `${editTargetGrade}-${editTargetClass}`;
        const curSchedule = newTimetables[curClassKey] || {};
        const weekStartStr = new Date(march1Utc + (targetMondayNum - 1) * 86400000).toISOString().slice(0, 10);
        const sbjPreviewList = Object.entries(subjectMap)
          .map(([id, name]) => `${id}.${name}`)
          .join(', ');
        const tcrPreviewList = Object.entries(teacherMap)
          .map(([id, name]) => `${id}.${name}`)
          .join(', ');

        const curClassLines = ['1', '2', '3', '4', '5'].map((dKey, idx) => {
          const dayNames = ['월', '화', '수', '목', '금'];
          const pList = [1, 2, 3, 4, 5, 6, 7].map(p => `${p}교시:${curSchedule[dKey]?.[p] || '-'}`).join(' | ');
          return `  [${dayNames[idx]}] ${pList}`;
        });

        const allClassListStr = Array.from(updatedClassSet).join(', ');
        const decodedReport = [
          `[파일명]: ${fileName} (${bytes.length.toLocaleString()} bytes) [압핀 6바이트 XOR("7n1bmu") 완벽 복호화 완료]`,
          `[학년도/기준주간]: ${baseYear}학년도 / 적용 주간 월요일: ${weekStartStr} (${targetMondayNum}일차~${targetMondayNum + 4}일차)`,
          `[추출된 학급 수]: 총 ${updatedClassSet.size}개 학급 (${allClassListStr} — 전체 학급 자동 반영 및 칠판 동기화 완료)`,
          `[개설 과목(${Object.keys(subjectMap).length}개)]: ${sbjPreviewList}`,
          `[교사 명단(${Object.keys(teacherMap).length}명)]: ${tcrPreviewList}`,
          `----------------------------------------`,
          `📌 현재 선택 학급 [${curClassKey}반] 주간 시간표 추출 결과:`,
          ...curClassLines,
          `----------------------------------------`,
          `[복호화된 원본 데이터 샘플 (상위 30줄)]:`,
          ...rawLines.slice(0, 30).map(l => l.slice(0, 180))
        ].join('\n');

        setAppinDatPreview(decodedReport);
        const timeStr = new Date().toLocaleTimeString('ko-KR');
        setAppinDatStatus({
          type: 'success',
          message: isAutoWatch
            ? `⚡ [실시간 자동 감지 완료 - ${timeStr}] 압핀 파일(${fileName}) 변경이 감지되어 전교 ${updatedClassSet.size}개 학급 시간표가 자동 갱신·전송되었습니다!`
            : `🎉 [${fileName}] 압핀 암호("7n1bmu") 복호화 성공! 전체 ${updatedClassSet.size}개 학급(1~3학년 전 학급)의 시간표가 즉시 자동 등록 및 칠판에 동기화되었습니다!`
        });
        return true;
      }
    }
    return false;
  };

  // ⚡ [실시간 파일 변경 감시] 브라우저/PC앱에서 C:\Program Files (x86)\압핀시간표\amc42.dat 파일을 한 번 지정하면 10초마다 변경 여부를 자동 감지하여 업로드 없이 즉시 동기화
  const handleConnectAppinAutoWatch = async () => {
    try {
      if (!(window as any).showOpenFilePicker) {
        alert('현재 브라우저는 실시간 파일 감시(File System Access API)를 지원하지 않습니다. 크롬(Chrome), 엣지(Edge), 또는 PC용 앱에서 실행하거나 우측의 [무인 자동 동기화기(.bat) 다운로드]를 이용해 주세요.');
        return;
      }
      const [fileHandle] = await (window as any).showOpenFilePicker({
        types: [
          {
            description: '압핀시간표 데이터 파일 (amc42.dat)',
            accept: { 'application/octet-stream': ['.dat', '.cfg', '.afn', '.arm'] }
          }
        ],
        multiple: false
      });
      if (!fileHandle) return;

      appinFileHandleRef.current = fileHandle;
      const file = await fileHandle.getFile();
      appinLastModifiedRef.current = file.lastModified;
      setTimetableFileName(file.name);
      setAppinAutoWatchActive(true);
      const timeStr = new Date().toLocaleTimeString('ko-KR');
      setAppinAutoWatchInfo(`실시간 감시 중: ${file.name} (최근 동기화: ${timeStr})`);

      const buf = await file.arrayBuffer();
      await processAppinDatBuffer(buf, file.name, false);
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setAppinDatStatus({ type: 'error', message: `❌ 실시간 감시 연결 실패: ${err?.message || '파일 선택이 취소되었습니다.'}` });
      }
    }
  };

  useEffect(() => {
    if (!appinAutoWatchActive || !appinFileHandleRef.current) return;
    const watchTimer = setInterval(async () => {
      try {
        const handle = appinFileHandleRef.current;
        if (!handle) return;
        const file = await handle.getFile();
        if (file.lastModified !== appinLastModifiedRef.current) {
          appinLastModifiedRef.current = file.lastModified;
          const buf = await file.arrayBuffer();
          await processAppinDatBuffer(buf, file.name, true);
          const timeStr = new Date().toLocaleTimeString('ko-KR');
          setAppinAutoWatchInfo(`실시간 감시 중: ${file.name} (자동 갱신됨: ${timeStr})`);
        }
      } catch (e) {
        console.warn('Appin auto-watch poll warning:', e);
      }
    }, 10000); // 10초마다 파일 수정 시각 확인
    return () => clearInterval(watchTimer);
  }, [appinAutoWatchActive, adminDate]);

  // 🤖 [윈도우 무인 자동 동기화기(.bat) 다운로드] 브라우저를 켜두지 않아도 PC가 켜져 있으면 C:\Program Files (x86)\압핀시간표\amc42.dat 변경 시 서버로 자동 업로드
  const handleDownloadAppinWatcherBat = () => {
    const serverOrigin = window.location.origin;
    const batContent = [
      '@echo off',
      'chcp 65001 > nul',
      'title 압핀시간표(amc42.dat) 실시간 무인 자동 동기화기',
      'echo ========================================================',
      'echo   [사직여고 전자칠판] 압핀시간표(amc42.dat) 자동 동기화기',
      'echo   - 감시 경로: C:\\Program Files (x86)\\압핀시간표\\amc42.dat',
      `echo   - 연동 서버: ${serverOrigin}/api/sync/appin-dat`,
      'echo   - 압핀에서 시간표를 수정/저장하면 자동으로 칠판에 반영됩니다.',
      'echo ========================================================',
      'echo.',
      'powershell -NoProfile -ExecutionPolicy Bypass -Command ^',
      '  "$path = \'C:\\Program Files (x86)\\압핀시간표\\amc42.dat\'; ^',
      '   if (-not (Test-Path $path)) { $path = Join-Path $PSScriptRoot \'amc42.dat\' }; ^',
      `   $url = '${serverOrigin}/api/sync/appin-dat'; ^`,
      '   $lastWrite = [datetime]::MinValue; ^',
      '   while ($true) { ^',
      '     if (Test-Path $path) { ^',
      '       $curWrite = (Get-Item $path).LastWriteTime; ^',
      '       if ($curWrite -ne $lastWrite) { ^',
      '         Write-Host (\'[\' + (Get-Date -Format \'HH:mm:ss\') + \'] amc42.dat 변경 감지! 서버로 자동 업로드 중...\') -ForegroundColor Cyan; ^',
      '         try { ^',
      '           $bytes = [System.IO.File]::ReadAllBytes($path); ^',
      '           $res = Invoke-RestMethod -Uri $url -Method Post -Body $bytes -ContentType \'application/octet-stream\'; ^',
      '           Write-Host (\'✅ 전교 시간표 자동 동기화 완료! (\' + $res.updatedClasses + \'개 학급)\') -ForegroundColor Green; ^',
      '           $lastWrite = $curWrite; ^',
      '         } catch { ^',
      '           Write-Host (\'❌ 전송 오류: \' + $_.Exception.Message) -ForegroundColor Red; ^',
      '         } ^',
      '       } ^',
      '     } else { ^',
      '       Write-Host \'⚠️ amc42.dat 파일을 찾을 수 없습니다. 압핀시간표 폴더에 이 파일을 넣거나 경로를 확인해주세요.\' -ForegroundColor Yellow; ^',
      '     } ^',
      '     Start-Sleep -Seconds 15; ^',
      '   }"',
      'pause'
    ].join('\r\n');

    const blob = new Blob([batContent], { type: 'application/bat;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '압핀시간표_무인자동동기화.bat';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleTimetableImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();

    // 💡 유원테크 압핀시간표 로컬 데이터 파일 (amc42.dat, amc42.cfg, amc42.afn, amc42.arm) 직접 해독기
    if (lowerName.endsWith('.dat') || lowerName.endsWith('.cfg') || lowerName.endsWith('.afn') || lowerName.endsWith('.arm')) {
      setIsNeisLoading(true);
      setTimetableFileName(file.name);
      setAppinDatStatus({ type: 'info', message: `⏳ 압핀시간표 내부 파일(${file.name}, ${(file.size / 1024).toFixed(1)}KB)의 바이너리/EUC-KR 구조를 해독 중입니다...` });
      try {
        const arrayBuffer = await file.arrayBuffer();
        const handled = await processAppinDatBuffer(arrayBuffer, file.name, false);
        if (handled) {
          setIsNeisLoading(false);
          e.target.value = '';
          return;
        }
        const bytes = new Uint8Array(arrayBuffer);
        const headerHex = Array.from(bytes.slice(0, 64))
          .map(b => b.toString(16).padStart(2, '0').toUpperCase())
          .join(' ');
        const isAppinEncrypted = false;
        const bestXorKey = 0;
        const decodedText = new TextDecoder('euc-kr').decode(bytes);
        const maxKoreanCount = (decodedText.match(/[가-힣]/g) || []).length;
        const rawLines = decodedText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

        // 의미 있는 한글/영문/숫자 라인만 정제 (일반 dat/cfg 파일용)
        const extractedLines = rawLines
          .map(l => l.replace(/[^\x20-\x7E가-힣ㄱ-ㅎㅏ-ㅣ\t]/g, ' ').replace(/\s+/g, ' ').trim())
          .filter(l => l.length >= 2 && /[가-힣a-zA-Z0-9]/.test(l));

        const previewReport = [
          `[파일명]: ${file.name} (${bytes.length.toLocaleString()} bytes)${isAppinEncrypted ? ' [압핀 XOR("7n1bmu") 복호화됨]' : (bestXorKey as number) ? ` [XOR 키 0x${(bestXorKey as number).toString(16).toUpperCase()} 복호화됨]` : ''}`,
          `[바이너리 헤더(64B)]: ${headerHex}`,
          `[감지된 한글 글자 수]: ${maxKoreanCount.toLocaleString()}자 / 유효 라인 수: ${extractedLines.length.toLocaleString()}줄`,
          `----------------------------------------`,
          ...extractedLines.slice(0, 300)
        ].join('\n');

        setAppinDatPreview(previewReport);

        if (maxKoreanCount < 5 && lowerName.endsWith('.dat')) {
          setAppinDatStatus({
            type: 'warning',
            message: `🔍 [${file.name}] 바이너리 헤더 및 데이터 추출 완료! 아래 분석창에서 파일 내부 데이터를 확인하실 수 있습니다.`
          });
          setIsNeisLoading(false);
          e.target.value = '';
          return;
        }

        // 추출된 텍스트에서 현재 학급(editTargetGrade-editTargetClass) 시간표 AI 분석 시도
        const joinedStrings = extractedLines.slice(0, 1500).join('\n').substring(0, 28000);
        const promptText = `
너는 대한민국 학교 압핀시간표(amc42.dat / amc42.cfg) 데이터 해독 AI야.
다음은 압핀시간표 파일(${file.name})에서 추출한 내부 텍스트 데이터야.
여기서 ${editTargetGrade}학년 ${editTargetClass}반의 월요일("1")~금요일("5") 1~7교시 수업 과목을 찾아 JSON으로 추출해줘.
만약 특정 학급 구분이 명확하지 않다면 데이터에 등장하는 시간표 과목 배열을 바탕으로 월~금 1~7교시를 구성해줘.
교사 이름(2~3글자 인명)은 제거하고 순수 과목명만 남겨. 빈칸은 "-" 로 표시해.

추출된 데이터:
${joinedStrings}
`;
        try {
          const responseText = await callUnifiedAi(promptText, undefined, undefined, true);
          const jsonMatch = responseText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsedObj = JSON.parse(jsonMatch[0]);
            if (parsedObj['1'] || parsedObj['2']) {
              const classKey = `${editTargetGrade}-${editTargetClass}`;
              setTempClassTimetables(prev => ({
                ...prev,
                [classKey]: parsedObj
              }));
              setAppinDatStatus({
                type: 'success',
                message: `✅ [${file.name}] 압핀 내부 데이터 해독 및 ${editTargetGrade}학년 ${editTargetClass}반 시간표 추출 완료! (아래에서 해독된 원본 데이터도 확인 가능합니다)`
              });
              return;
            }
          }
        } catch (aiErr) {
          console.warn("Appin dat AI parse warning:", aiErr);
        }

        setAppinDatStatus({
          type: 'success',
          message: `✅ [${file.name}] 파일 내부 문자열(${extractedLines.length}줄) 추출 완료! 아래 해독 결과창에서 내용을 확인하실 수 있습니다.`
        });
      } catch (err: any) {
        setAppinDatStatus({
          type: 'error',
          message: `❌ [${file.name}] 파일 분석 중 오류: ${err?.message || '알 수 없는 오류'}`
        });
      } finally {
        setIsNeisLoading(false);
        e.target.value = '';
      }
      return;
    }

    if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
      setIsNeisLoading(true);
      setTimetableFileName(file.name);
      try {
        const arrayBuffer = await file.arrayBuffer();
        const wb = XLSX.read(arrayBuffer);
        const newTimetables = { ...tempClassTimetables };
        let updatedClasses = 0;

        wb.SheetNames.forEach(sheetName => {
          const ws = wb.Sheets[sheetName];
          const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
          
          let defaultGrade = String(editTargetGrade);
          if (sheetName.includes('1')) defaultGrade = '1';
          if (sheetName.includes('2')) defaultGrade = '2';
          if (sheetName.includes('3')) defaultGrade = '3';

          for (let r = 0; r < data.length; r++) {
            const row = data[r];
            if (!row) continue;
            for (let c = 0; c < row.length; c++) {
              if (row[c] === '월' && row[c+1] === '화' && row[c+2] === '수' && row[c+3] === '목' && row[c+4] === '금') {
                let className = '';
                for (let searchRow = Math.max(0, r - 4); searchRow < r; searchRow++) {
                  for (let searchCol = Math.max(0, c - 2); searchCol <= c + 4; searchCol++) {
                    const val = String(data[searchRow]?.[searchCol] || '').trim();
                    if (val.match(/^[0-9]+반$/) || val.match(/^[0-9]+-[0-9]+$/) || val.match(/^[0-9]+학년\s*[0-9]+반$/)) {
                      className = val;
                    }
                  }
                }
                
                let gradeStr = defaultGrade;
                let classStr = "";
                const m1 = className.match(/([0-9]+)학년\s*([0-9]+)반/);
                const m2 = className.match(/([0-9]+)-([0-9]+)/);
                const m3 = className.match(/([0-9]+)반/);
                if (m1) { gradeStr = m1[1]; classStr = m1[2]; }
                else if (m2) { gradeStr = m2[1]; classStr = m2[2]; }
                else if (m3) { classStr = m3[1]; }
                else {
                  const m4 = className.match(/^([0-9]+)$/);
                  if (m4) classStr = m4[1];
                  else classStr = String(editTargetClass); // fallback
                }

                const cleanSubj = (val: string) => {
                  if (!val) return "-";
                  let s = String(val).trim();
                  s = s.split('/')[0].split('(')[0];
                  s = s.replace(/^[A-Z](?=[가-힣])/, '');
                  s = s.trim();
                  return s || "-";
                };

                const classKey = `${gradeStr}-${classStr}`;
                if (!newTimetables[classKey]) newTimetables[classKey] = {};
                
                // Read 7 periods (r+1 to r+7)
                for (let period = 1; period <= 7; period++) {
                  const targetRow = data[r + period];
                  if (!targetRow) continue;
                  
                  // Days: 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri
                  for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
                    const dayKey = String(dayOffset + 1); // 1 to 5
                    if (!newTimetables[classKey][dayKey]) newTimetables[classKey][dayKey] = {};
                    newTimetables[classKey][dayKey][period] = cleanSubj(targetRow[c + dayOffset]);
                  }
                }
                updatedClasses++;
              }
            }
          }
        });

        setTempClassTimetables(newTimetables);
        alert(`✅ 컴시간/압핀 엑셀 분석 완료! 총 ${updatedClasses}개 학급의 시간표가 일괄 업데이트되었습니다.`);
      } catch (err) {
        console.log("Fetch error:", err.message);
        alert('❌ 엑셀 파싱 중 오류가 발생했습니다.');
      } finally {
        setIsNeisLoading(false);
      }
      return;
    }

    const isGemini = (schoolConfig as any).aiProvider !== 'groq';
    if (!isGemini && !(schoolConfig as any).groqApiKey) {
      alert(`❌ [API 키 필요] 관리자 모드에 Groq API 키를 입력해주세요.`);
      e.target.value = '';
      return;
    }

    setTimetableFileName(file.name);
    setIsNeisLoading(true);

    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const mimeType = file.type || (file.name.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
      
      const month = currentTime.getMonth() + 1;
      const date = currentTime.getDate();
      const dayStr = ['일', '월', '화', '수', '목', '금', '토'][currentTime.getDay()];

      const promptText = `
너는 대한민국 학교 시간표 전문 OCR 분석기야.
첨부된 시간표 이미지에서 **월요일부터 금요일까지**의 1교시부터 7교시까지의 수업 과목을 전부 추출해.

[엄격한 추출 규칙]
1. 월요일은 "1", 화요일은 "2", 수요일은 "3", 목요일은 "4", 금요일은 "5" 를 최상위 키(key)로 사용해.
2. [가장 중요] 시간표 텍스트에 교사 이름(2~3글자 한글)이나 장소명(미술실, 강당 등)이 섞여있다면 100% 제거하고 오직 '순수 과목명'만 남겨.
3. 슬래시(/), 괄호(), 하이픈(-), 쉼표(,), 줄바꿈 등으로 구분된 텍스트는 교사/장소일 확률이 높으므로 완벽히 삭제해. (예: "진로활동/구민" -> "진로활동", "체육(박지성)" -> "체육")
4. 과목명과 교사명이 기호 없이 붙어있는 경우에도 의미를 유추해 사람 이름을 제거해. (예: "미적분I김교사" -> "미적분I")
5. 과목명 앞의 A, B, C, D 등 이동수업 알파벳을 완벽하게 제거해. (예: "C세포와물질대사" -> "세포와 물질대사")
6. 띄어쓰기를 예쁘게 교정해 (예: 독서와작문 -> 독서와 작문)
7. 빈칸은 "-" 로 표시해.
8. 반드시 마크다운 백틱 없이 순수 JSON 포맷으로만 응답해.

응답 예시:
{
  "1": { "1": "진로활동", "2": "독서와 작문", "3": "역학과 에너지", "4": "프랑스어 회화", "5": "세포와 물질대사", "6": "미술과 매체", "7": "미적분I" },
  "2": { "1": "독서와 작문", "2": "자율활동", "3": "스포츠 과학", "4": "미술과 매체", "5": "미적분I", "6": "영어II", "7": "미술 감상과 비평" },
  "3": { "1": "독서와 작문", "2": "프랑스어 회화", "3": "영어II", "4": "스포츠 과학", "5": "역학과 에너지", "6": "-", "7": "창체" }
}
`;

      const rawText = await callUnifiedAi(promptText, base64Data, mimeType, true);
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('JSON 변환 실패');

      const parsed = JSON.parse(jsonMatch[0]);
      const key = `${editTargetGrade}-${editTargetClass}`;
      
      const newTimetables = { ...tempClassTimetables };
      if (!newTimetables[key]) newTimetables[key] = {};
      
      let count = 0;
      for (const dateKey in parsed) {
        const cleanedDay: Record<number, string> = {};
        for(let i = 1; i <= 7; i++) {
          cleanedDay[i] = parsed[dateKey][i] || '-';
        }
        newTimetables[key][dateKey] = cleanedDay;
        count++;
      }

      setTempClassTimetables(newTimetables);
      alert(`✅ [${file.name}] 자동화 인식 성공!\n총 ${count}일 치 시간표 데이터가 달력에 자동 등록되었습니다.`);

    } catch (err: any) {
      console.log("Fetch error:", err.message);
      alert(`❌ 시간표 인식 실패: ${err.message}`);
    } finally {
      setIsNeisLoading(false);
      e.target.value = '';
    }
  };

  const handleMealFileupload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isGemini = (schoolConfig as any).aiProvider !== 'groq';
    if (!isGemini && !(schoolConfig as any).groqApiKey) {
      setRiroStatus({ type: 'error', message: '❌ [API 키 필요] 관리자 설정에서 Groq API 키를 입력해주세요.' });
      e.target.value = '';
      return;
    }

    const targetYear = (adminDateKey && adminDateKey.length >= 6) ? adminDateKey.substring(0, 4) : String(currentTime.getFullYear());
    const targetMonth = (adminDateKey && adminDateKey.length >= 6) ? adminDateKey.substring(4, 6) : String(currentTime.getMonth() + 1).padStart(2, '0');
    const fallbackSlotLabel = riroTargetMealType === 'dinner' ? '석식(dinner)' : '중식(lunch)';

    setMealFileName(file.name);
    setIsNeisLoading(true);
    setRiroStatus({ type: 'info', message: `⏳ [${file.name}] 식단표 이미지/PDF를 AI로 분석 중입니다... (기준월: ${targetYear}년 ${Number(targetMonth)}월)` });

    try {
      let uploadMimeType = file.type || 'image/png';
      let base64Data = '';
      if (uploadMimeType.startsWith('image/') && file.size > 300 * 1024) {
        try {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = dataUrl;
          });
          const maxDim = 1600;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            base64Data = canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
            uploadMimeType = 'image/jpeg';
          }
        } catch (_) {}
      }
      if (!base64Data) {
        base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }

      const promptText = `
너는 대한민국 학교 급식 식단표(리로스쿨 달력 스크린샷 포함) 전문 OCR 분석기야.
첨부된 이미지/문서에서 해당 월의 모든 날짜 급식 메뉴를 빠짐없이 추출해줘.
문서에 연도/월이 안 보이면 기준 연월은 ${targetYear}년 ${Number(targetMonth)}월로 간주해.

[엄격한 추출 규칙]
1. 날짜 키는 반드시 "YYYYMMDD" 8자리(예: "${targetYear}${targetMonth}01")로 작성할 것.
2. 달력 맨 윗줄의 전달 회색 날짜(예: 29, 30)와 맨 아랫줄의 다음달 회색 날짜(예: 1, 2)는 절대 포함하지 말 것.
3. 칸이 좁아 두 줄로 나뉜 메뉴명(예: "화덕고르곤졸라갈릭피" + "자", "굽네 고추바사삭 돈카" + "츠")은 반드시 하나의 메뉴명으로 이어붙일 것.
4. 상단에 선택된 탭(예: 파란색으로 강조된 "중식" 또는 "석식")을 확인해 해당 슬롯에 넣을 것. 구분 표기가 전혀 없으면 기본 슬롯은 ${fallbackSlotLabel}에 넣을 것.
5. (1.5.6) 같은 알레르기 번호, 원문자, kcal/영양정보, "크리스마스" 같은 공휴일 표기는 제외하고 음식 이름만 배열로 추출할 것.
6. 이미지에 없는 식단 종류는 빈 배열 []로 둘 것.
7. 마크다운 코드블록 없이 순수 JSON 객체만 응답할 것.
형식 예시:
{
  "${targetYear}${targetMonth}01": { "lunch": ["녹차밥", "부대찌개"], "dinner": [] },
  "${targetYear}${targetMonth}02": { "lunch": ["백미밥", "짜장면"], "dinner": [] }
}
`;

      const rawText = await callUnifiedAi(promptText, base64Data, uploadMimeType, true);
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('AI 응답에서 JSON 데이터를 찾지 못했습니다.');

      const parsed = JSON.parse(jsonMatch[0]);
      const cleanedMap: Record<string, { lunch?: string[]; dinner?: string[] }> = {};
      const cleanList = (arr: any): string[] => {
        if (!Array.isArray(arr)) return [];
        return arr
          .map((item: any) => String(item || "")
            .replace(/\s*\([\d.,\s]+\)/g, '')
            .replace(/[①-⑳]/g, '')
            .replace(/\d+(\.\d+)?\s*(kcal|Kcal|KCAL)/gi, '')
            .trim())
          .filter(Boolean);
      };

      let hasAnyLunch = false;
      let hasAnyDinner = false;

      for (const rawKey of Object.keys(parsed || {})) {
        const digits = rawKey.replace(/\D/g, '');
        let normalizedKey = '';
        if (digits.length === 8) {
          normalizedKey = digits;
        } else if (digits.length === 1 || digits.length === 2) {
          normalizedKey = `${targetYear}${targetMonth}${digits.padStart(2, '0')}`;
        } else {
          continue;
        }
        const entry = parsed[rawKey] || {};
        const lunchArr = cleanList(entry.lunch);
        const dinnerArr = cleanList(entry.dinner);
        if (lunchArr.length === 0 && dinnerArr.length === 0) continue;
        if (lunchArr.length > 0) hasAnyLunch = true;
        if (dinnerArr.length > 0) hasAnyDinner = true;
        cleanedMap[normalizedKey] = { lunch: lunchArr, dinner: dinnerArr };
      }

      const detectedMode: 'lunch' | 'dinner' | 'both' =
        hasAnyLunch && !hasAnyDinner ? 'lunch' : (!hasAnyLunch && hasAnyDinner ? 'dinner' : 'both');

      if (!applyExtractedRiroMeals(cleanedMap, detectedMode, `파일 OCR(${file.name})`)) {
        throw new Error('이미지에서 유효한 급식 메뉴를 추출하지 못했습니다.');
      }
    } catch (err: any) {
      console.error("Meal file OCR error:", err);
      setRiroStatus({ type: 'error', message: `❌ 식단표 이미지 인식 실패: ${err?.message || 'AI 응답 오류'}` });
    } finally {
      setIsNeisLoading(false);
      e.target.value = '';
    }
  };

  const sendFirebaseMessage = (
    msg: string,
    isGlobal = false,
    customDuration?: number,
    forcePopupOverride?: boolean,
    colorOverride?: string,
    overrideClassKey?: string,
    perClassStudentsMap?: Record<string, string[]>,
    customToastText?: string
  ) => {
    const grade = schoolConfig.currentGrade || 1;
    const cls = schoolConfig.currentClass || 1;
    const classKey = overrideClassKey || `${grade}-${cls}`;
    const effectiveTimeout = customDuration 
      || (classPopupTimeouts[classKey] !== undefined ? classPopupTimeouts[classKey] : (schoolConfig.popupTimeout || 60));
    const shouldForce = forcePopupOverride !== undefined ? forcePopupOverride : isForcePopupSend;
    const finalColor = colorOverride !== undefined ? colorOverride : selectedPopupColor;

    const payload = {
      text: msg,
      time: Date.now(),
      duration: effectiveTimeout,
      forcePopup: shouldForce,
      color: finalColor,
      targetClassKey: isGlobal ? null : classKey,
      perClassStudents: perClassStudentsMap || null,
      targetGrades: isGlobal && globalTargetGrades.length > 0 ? globalTargetGrades : null
    };

    // 💡 철저한 경로 검증 및 강제: 전체 전송이 아닐 경우 반드시 지정된 학년-반 경로로 지정
    const targetPath = isGlobal ? 'announcements/global' : `announcements/${classKey}`;
    console.log("Strictly targeted announcement path:", targetPath);

    if (classKey === `${grade}-${cls}` || isGlobal) {
      localStorage.setItem('class_announcement', msg);
      setAnnouncement(msg);
      setCurrentAnnouncementMedia(null);
      setCurrentAnnouncementDuration(effectiveTimeout);
      setCurrentAnnouncementColor(finalColor);
    }

    setSendSuccessMessage(customToastText || '전송 완료! 교실 알림판에 팝업이 표시됩니다.');
    setSendSuccessToast(true);
    setTimeout(() => setSendSuccessToast(false), 3500);

    syncAnnouncement(targetPath, payload);
    setIsGlobalSend(false);
    setIsForcePopupSend(false);
  };

  const handleCancelScheduledBroadcast = (id: string) => {
    setScheduledBroadcasts((prev) => prev.filter((item) => item.id !== id));
    try {
      const bc = new BroadcastChannel('school_call_scheduled_channel');
      bc.postMessage({ type: 'remove', id });
      bc.close();
    } catch (e) {}
    if (db) {
      import('firebase/database')
        .then(({ ref: dbRef, remove: dbRemove }) => {
          dbRemove(dbRef(db, `scheduledBroadcasts/${id}`)).catch(() => {});
        })
        .catch(() => {});
    }
  };

  const handleFireScheduledNow = (item: ScheduledBroadcastItem) => {
    firedScheduledIdsRef.current.add(item.id);
    handleCancelScheduledBroadcast(item.id);
    const livePayload = { ...item.payload, time: Date.now(), scheduledJobId: item.id };
    syncAnnouncement(item.targetPath, livePayload);
    setSendSuccessMessage(`⚡ 예약 항목을 지금 바로 [${item.targetLabel}]으로 송출했습니다!`);
    setSendSuccessToast(true);
    setTimeout(() => setSendSuccessToast(false), 3500);
  };

  const handleSendMediaShare = ({
    media,
    duration,
    forcePopup,
    isGlobal,
    targetGrades,
    color,
    scheduledAt,
    scheduledTimeLabel,
  }: {
    media: MediaSharePayload;
    duration: number;
    forcePopup: boolean;
    isGlobal: boolean;
    targetGrades: number[];
    color: 'rose' | 'blue' | 'emerald' | 'amber' | 'purple';
    scheduledAt?: number | null;
    scheduledTimeLabel?: string;
  }) => {
    const grade = schoolConfig.currentGrade || 1;
    const cls = schoolConfig.currentClass || 1;
    const classKey = `${grade}-${cls}`;
    const targetPath = isGlobal ? 'announcements/global' : `announcements/${classKey}`;
    const nowTime = Date.now();
    const summaryText =
      media.type === 'file'
        ? `[파일 공유] ${media.title || media.fileName || ''}`.trim()
        : media.type === 'qr'
        ? `[QR 코드] ${media.title || media.qrValue || ''}`.trim()
        : `[링크 공유] ${media.title || media.url || ''}`.trim();

    const payload = {
      text: summaryText,
      time: nowTime,
      duration,
      forcePopup,
      color,
      targetClassKey: isGlobal ? null : classKey,
      perClassStudents: null,
      targetGrades: isGlobal && targetGrades.length > 0 ? targetGrades : null,
      media,
    };

    // ⏰ 예약 송출 타이머가 설정된 경우: Firebase scheduledBroadcasts에 등록
    if (scheduledAt && scheduledAt > nowTime) {
      const targetLabel = isGlobal
        ? targetGrades.length > 0
          ? `${targetGrades.map((g) => `${g}학년`).join(', ')} 전체`
          : '학교 전체 교실'
        : `${grade}학년 ${cls}반`;
      const jobId = `sch_${nowTime}_${Math.random().toString(36).slice(2, 7)}`;
      const item: ScheduledBroadcastItem = JSON.parse(
        JSON.stringify({
          id: jobId,
          scheduledAt,
          scheduledTimeLabel: scheduledTimeLabel || new Date(scheduledAt).toTimeString().slice(0, 5),
          targetPath,
          targetClassKey: isGlobal ? null : classKey,
          targetGrades: isGlobal && targetGrades.length > 0 ? targetGrades : null,
          isGlobal,
          targetLabel,
          payload: { ...payload, scheduledJobId: jobId },
          createdAt: nowTime,
        })
      );

      setScheduledBroadcasts((prev) => [...prev, item].sort((a, b) => a.scheduledAt - b.scheduledAt));
      try {
        const bc = new BroadcastChannel('school_call_scheduled_channel');
        bc.postMessage({ type: 'add', item });
        bc.close();
      } catch (e) {}
      if (db) {
        import('firebase/database')
          .then(({ ref: dbRef, set: dbSet }) => {
            dbSet(dbRef(db, `scheduledBroadcasts/${jobId}`), item).catch((err) => {
              console.warn('Firebase scheduledBroadcasts save warning:', err?.message);
              setSendSuccessMessage(`⚠️ 예약 저장 오류: ${err?.message || 'Firebase 연결을 확인해 주세요.'}`);
              setSendSuccessToast(true);
              setTimeout(() => setSendSuccessToast(false), 5000);
            });
          })
          .catch(() => {});
      }

      setSendSuccessMessage(`⏰ ${item.scheduledTimeLabel}에 [${targetLabel}] 자동 송출이 예약되었습니다!`);
      setSendSuccessToast(true);
      setTimeout(() => setSendSuccessToast(false), 4000);
      return;
    }

    if (viewMode === 'classroom') {
      const matchesThisClass =
        !isGlobal ||
        targetGrades.length === 0 ||
        targetGrades.includes(grade);
      if (matchesThisClass) {
        lastSyncTimeRef.current = nowTime;
        setAnnouncement(summaryText);
        setCurrentAnnouncementMedia(media);
        setCurrentAnnouncementDuration(duration);
        setCurrentAnnouncementColor(color);
        setIsPopupOpen(true);
        setIsExited(false);
      }
    }

    const toastLabel =
      media.type === 'file'
        ? isGlobal
          ? `📁 파일(${media.fileName})을 전체 교실 전자칠판으로 전송했습니다!`
          : `📁 ${grade}학년 ${cls}반 전자칠판으로 파일(${media.fileName})을 전송했습니다!`
        : media.type === 'qr'
        ? isGlobal
          ? '📱 QR 코드 화면을 전체 교실 전자칠판으로 전송했습니다!'
          : `📱 ${grade}학년 ${cls}반 전자칠판에 QR 코드 화면을 띄웠습니다!`
        : media.followUpQr
        ? isGlobal
          ? '⏭️ 영상 → QR 연속(Queue)을 전체 교실 전자칠판으로 전송했습니다!'
          : `⏭️ ${grade}학년 ${cls}반으로 영상 → QR 연속(Queue)을 전송했습니다!`
        : isGlobal
        ? '🔗 링크를 전체 교실 전자칠판으로 전송했습니다! 클릭하면 브라우저로 실행됩니다.'
        : `🔗 ${grade}학년 ${cls}반 전자칠판으로 링크를 전송했습니다! 클릭하면 브라우저로 실행됩니다.`;

    setSendSuccessMessage(toastLabel);
    setSendSuccessToast(true);
    setTimeout(() => setSendSuccessToast(false), 3500);

    syncAnnouncement(targetPath, payload);
  };

  const renderGlobalGradeSelector = () => {
    if (!isGlobalSend) return null;
    const maxGrade = schoolConfig.schoolLevel === 'elementary' ? 6 : 3;
    const gradeArray = Array.from({ length: maxGrade }, (_, i) => i + 1);

    return (
      <div className="w-full flex items-center justify-end gap-1 mb-3">
        <span className="text-[11px] font-bold text-slate-400 mr-2">대상 학년:</span>
        <label className={`flex items-center gap-1 cursor-pointer px-2.5 py-1 rounded-md border text-[11px] font-bold transition-colors ${globalTargetGrades.length === 0 ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' : 'bg-[#1a1a1a] text-slate-400 border-white/10 hover:bg-[#2a2a2a]'}`}>
          <input type="checkbox" className="hidden" checked={globalTargetGrades.length === 0} onChange={() => setGlobalTargetGrades([])} />
          전체
        </label>
        {gradeArray.map(grade => {
          const isSelected = globalTargetGrades.includes(grade);
          return (
            <label key={grade} className={`flex items-center gap-1 cursor-pointer px-2 py-1 rounded-md border text-[11px] font-bold transition-colors ${isSelected ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' : 'bg-[#1a1a1a] text-slate-400 border-white/10 hover:bg-[#2a2a2a]'}`}>
              <input type="checkbox" className="hidden" checked={isSelected} onChange={() => {
                if (isSelected) {
                  const next = globalTargetGrades.filter(g => g !== grade);
                  setGlobalTargetGrades(next);
                } else {
                  const next = [...globalTargetGrades, grade].sort();
                  if (next.length === maxGrade) {
                    setGlobalTargetGrades([]);
                  } else {
                    setGlobalTargetGrades(next);
                  }
                }
              }} />
              {grade}학년
            </label>
          )
        })}
      </div>
    );
  };

  const handleSendSmartCall = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCustom = customAnnouncement.trim();
    const actualMessage = trimmedCustom || (selectedCallMessage !== '직접 입력' ? selectedCallMessage.trim() : '');
    if (!actualMessage) return;

    if (isForcePopupSend) {
      const isConfirmed = window.confirm(
        "⚠️ [수업 중 즉시 강제 팝업 확인]\n\n'수업 중 즉시 강제 팝업'이 켜져 있습니다.\n수업 진행 중인 교실의 전자칠판 화면을 즉시 가리고 팝업이 뜨게 됩니다.\n\n정말로 지금 바로 강제 팝업으로 전송하시겠습니까?"
      );
      if (!isConfirmed) return;
    }

    const cleanLocation = locationName.trim();
    const teacherStr = teacherName.trim() ? `\n(${teacherName.trim()} 선생님 호출)` : '';

    // 🎯 다중 학급(또는 특정 학급) 학생 선택 여부 확인
    const curClassKey = `${schoolConfig.currentGrade || 1}-${schoolConfig.currentClass || 1}`;
    const mergedClassMap: Record<string, string[]> = { ...selectedStudentsByClass };
    if ((!mergedClassMap[curClassKey] || mergedClassMap[curClassKey].length === 0) && selectedStudent.length > 0) {
      mergedClassMap[curClassKey] = selectedStudent;
    }

    const activeClassEntries = (Object.entries(mergedClassMap) as [string, string[]][])
      .filter(([_, list]) => Array.isArray(list) && list.length > 0);

    if (activeClassEntries.length > 0) {
      // 💡 여러 반(또는 단일 반)의 학생을 호출할 때 각 반 전자칠판에는 오직 해당 반 소속 학생의 이름만 개별 전송
      const cleanPerClassMap: Record<string, string[]> = Object.fromEntries(activeClassEntries);
      const classSummaryLabels = activeClassEntries.map(([k, list]) => `${k}반(${list.length}명)`).join(', ');
      const toastMsg = activeClassEntries.length > 1
        ? `✅ 다중 학급 동시 호출 완료! [${classSummaryLabels}] 각 반 전자칠판에 해당 반 학생 이름만 개별 알림으로 표시됩니다.`
        : `✅ 전송 완료! [${classSummaryLabels}] 전자칠판에 호출 알림이 표시됩니다.`;

      activeClassEntries.forEach(([targetClassKey, stuList]) => {
        const classSpecificTargetStr = stuList.join(', ');
        const classSpecificMsg = `[대상: ${classSpecificTargetStr}]\n호출 내용: ${actualMessage}\n장소: ${cleanLocation || '교무실'}${teacherStr}`;
        sendFirebaseMessage(
          classSpecificMsg,
          false, // 학생 지정 호출 시 전체 교실에 다른 반 학생 이름이 뜨지 않도록 반드시 해당 반으로만 개별 전송
          undefined,
          isForcePopupSend,
          selectedPopupColor,
          targetClassKey,
          cleanPerClassMap,
          toastMsg
        );
      });
      return;
    }

    // 선택된 학생이 없는 경우: 장소가 있으면 학급 전체 호출 형식, 장소가 비어 있으면 자유 공지 형식으로 전송
    if (cleanLocation) {
      const finalMsg = `[대상: 학급 전체]\n호출 내용: ${actualMessage}\n장소: ${cleanLocation}${teacherStr}`;
      sendFirebaseMessage(finalMsg, isGlobalSend);
    } else {
      const freeNotice = teacherName.trim() ? `${actualMessage}\n(${teacherName.trim()} 선생님)` : actualMessage;
      sendFirebaseMessage(freeNotice, isGlobalSend);
    }
  };

  const handleSendClassAnnouncement = () => {
    if (!customAnnouncement.trim()) return;

    if (isForcePopupSend) {
      const isConfirmed = window.confirm(
        "⚠️ [수업 중 즉시 강제 팝업 확인]\n\n'수업 중 즉시 강제 팝업'이 켜져 있습니다.\n수업 진행 중인 교실의 전자칠판 화면을 즉시 가리고 팝업이 뜨게 됩니다.\n\n정말로 지금 바로 강제 팝업으로 전송하시겠습니까?"
      );
      if (!isConfirmed) return;
    }

    sendFirebaseMessage(customAnnouncement.trim(), isGlobalSend);
  };

  const handleResetClassAnnouncement = () => {
    setCustomAnnouncement('');
    sendFirebaseMessage('', isGlobalSend);
  };

  const handleToggleForcePopupDuringClass = (val: boolean) => {
    setAdminForcePopupDuringClass(val);
    const updated = { ...schoolConfig, forcePopupDuringClass: val };
    setSchoolConfig(updated);
    try { localStorage.setItem('school_config', JSON.stringify(updated)); } catch(e) {}
    syncGlobalData({ schoolConfig: updated });
  };

  // 💡 [핵심 수정] Quota Exceeded (용량 초과) 방지 및 자동 복구 로직 추가
  const handleSaveAdminSettings = () => {
    const newConfig = { 
      schoolName: adminSchoolName.trim() || '학교명', 
      schoolLevel: adminSchoolLevel,
      gradeCounts: adminGradeCounts,
      currentGrade: schoolConfig.currentGrade,
      currentClass: schoolConfig.currentClass,
      neisApiKey: adminNeisApiKey.trim(),
      geminiApiKey: adminGeminiApiKey.trim(),
      aiProvider: adminAiProvider,
      geminiThinkingLevel: adminGeminiThinkingLevel,
      geminiModel: adminGeminiModel,
      openrouterApiKey: adminOpenrouterApiKey.trim(),
      openrouterModel: adminOpenrouterModel,
      chatgptApiKey: adminChatgptApiKey.trim(),
      chatgptModel: adminChatgptModel,
      claudeApiKey: adminClaudeApiKey.trim(),
      claudeModel: adminClaudeModel,
      groqApiKey: adminGroqApiKey.trim(),
      groqModel: adminGroqModel,
      displayDayOverride: adminDisplayDayOverride,
      eduCode: adminEduCode.trim(),
      schoolCode: adminSchoolCode.trim(),
      adminPin: adminPinInput.trim() || '0000',
      ttsVoiceURI: adminTtsVoiceURI,
      ttsRate: adminTtsRate,
      popupTimeout: adminPopupTimeout,
      forcePopupDuringClass: adminForcePopupDuringClass,
      classroomTheme: adminClassroomTheme,
      appinServerUrl: adminAppinServerUrl,
      riroUrl: adminRiroUrl.trim(),
      riroId: adminRiroId.trim(),
      riroPw: adminRiroPw.trim()
    };
    
    setSchoolConfig(newConfig);
    setClassRosters(tempClassRosters);
    setDailySchedule(tempDailySchedule);
    setClassTimetables(tempClassTimetables);
    setMeals(tempMeals);
    setClassPopupTimeouts(tempClassPopupTimeouts);
    setCustomCallPresets(tempCustomCallPresets);
    try { localStorage.setItem('custom_call_presets', JSON.stringify(tempCustomCallPresets)); } catch(e) {}
    try {
      localStorage.setItem('school_ai_gemini_api_key', adminGeminiApiKey.trim());
      localStorage.setItem('school_ai_provider', adminAiProvider);
      localStorage.setItem('school_ai_openrouter_api_key', adminOpenrouterApiKey.trim());
      localStorage.setItem('school_ai_chatgpt_api_key', adminChatgptApiKey.trim());
      localStorage.setItem('school_ai_claude_api_key', adminClaudeApiKey.trim());
      localStorage.setItem('school_ai_groq_api_key', adminGroqApiKey.trim());
      localStorage.setItem('school_neis_api_key', adminNeisApiKey.trim());
    } catch(e) {}

    const cleanData = JSON.parse(JSON.stringify({
      schoolConfig: newConfig,
      classRosters: tempClassRosters,
      dailySchedule: tempDailySchedule,
      classTimetables: tempClassTimetables,
      classPopupTimeouts: tempClassPopupTimeouts,
      timetableDetails: timetableDetails,
      meals: tempMeals,
      customCallPresets: tempCustomCallPresets
    }));

    syncGlobalData(cleanData);

    const safeSave = (key: string, value: any) => {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (err: any) {
        if (err?.name === 'QuotaExceededError' || err?.message?.includes('quota') || err?.message?.includes('Storage')) {
          console.warn(`저장소 용량 초과로 인해 ${key} 데이터를 무시하고 계속 진행합니다.`);
          localStorage.removeItem(key);
        } else {
          throw err;
        }
      }
    };

    try {
      safeSave('school_config', newConfig);
      safeSave('class_rosters_map', tempClassRosters);
      safeSave('daily_schedule', tempDailySchedule);
      safeSave('class_timetables_map', tempClassTimetables);
      safeSave('meal_data', tempMeals);
      safeSave('class_popup_timeouts', tempClassPopupTimeouts);
      
      setSaveSuccessToast(true);
      setTimeout(() => setSaveSuccessToast(false), 3000);
    } catch (err: any) {
      console.error("저장 에러:", err);
      alert('❌ 로컬 저장 중 알 수 없는 오류가 발생했습니다.');
    }
  };

  const hoursList = Array.from({ length: 13 }, (_, i) => String(i + 8).padStart(2, '0'));
  const minutesList = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

  const renderColorPickerWithPreview = () => {
    const popupStyles = getPopupTheme(selectedPopupColor);
    const activeEntries = (Object.entries(selectedStudentsByClass) as [string, string[]][])
      .filter(([_, list]) => Array.isArray(list) && list.length > 0);
    const curClassKey = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
    const curClassSelected = selectedStudentsByClass[curClassKey] || selectedStudent;

    return (
      <div className="flex flex-col gap-2 mb-4 w-full">
        <label className="text-xs font-bold text-slate-400 tracking-wider">팝업 테마 색상 및 칠판 미리보기</label>
        <div className="flex gap-2">
          {[
            { id: 'rose', label: '긴급 (레드)', hex: 'bg-rose-500' },
            { id: 'blue', label: '공지 (블루)', hex: 'bg-blue-500' },
            { id: 'emerald', label: '안내 (그린)', hex: 'bg-emerald-500' },
            { id: 'amber', label: '주의 (노랑)', hex: 'bg-amber-500' },
            { id: 'purple', label: '일반 (보라)', hex: 'bg-purple-500' }
          ].map(c => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedPopupColor(c.id as any)}
              className={`flex-1 py-2 rounded-xl text-[10px] sm:text-xs font-bold transition-all border-2 ${selectedPopupColor === c.id ? `border-white ${c.hex} text-white` : 'border-transparent bg-[#111] text-slate-400 hover:bg-[#222]'}`}
            >
              {c.label}
            </button>
          ))}
        </div>
        
        <div 
          className="mt-2 w-full rounded-2xl border-4 p-5 flex flex-col items-center justify-center text-center transition-colors duration-300 relative overflow-hidden"
          style={{ backgroundColor: popupStyles.bgDark, borderColor: popupStyles.hex, boxShadow: `0 10px 30px ${popupStyles.shadow}, inset 0 2px 10px #ffffff, inset 0 -4px 15px ${popupStyles.shadow}` }}
        >
          <div className="flex items-center gap-2 mb-3" style={{ color: popupStyles.icon }}>
            <ShieldAlert size={20} />
            <h4 className="text-base font-black tracking-widest">메시지</h4>
            <ShieldAlert size={20} />
          </div>
          {activeEntries.length > 1 ? (
            <div className="flex flex-col items-center gap-1.5 mb-3 w-full">
              <div className="flex flex-wrap justify-center gap-1.5">
                {activeEntries.map(([cKey, stuList]) => (
                  <div
                    key={cKey}
                    className="px-3 py-1 border-2 rounded-full text-[11px] font-black shadow-sm"
                    style={{ backgroundColor: popupStyles.bgBadge, borderColor: `${popupStyles.hex}40`, color: popupStyles.textBadge }}
                  >
                    [{cKey}반 칠판] 대상: {stuList.join(', ')}
                  </div>
                ))}
              </div>
              <span className="text-[10px] font-bold" style={{ color: popupStyles.textBadge }}>
                ※ 각 반 전자칠판에는 해당 반 학생의 이름만 개별 표시됩니다.
              </span>
            </div>
          ) : (
            <div className="inline-block px-4 py-1.5 border-2 rounded-full text-[11px] font-black mb-4 shadow-sm" style={{ backgroundColor: popupStyles.bgBadge, borderColor: `${popupStyles.hex}40`, color: popupStyles.textBadge }}>
              대상: {curClassSelected.length > 0 ? curClassSelected.join(', ') : (activeEntries.length === 1 ? activeEntries[0][1].join(', ') : '학급 전체')}
            </div>
          )}
          <div className="text-sm font-black break-keep whitespace-pre-wrap w-full line-clamp-3" style={{ color: popupStyles.textMain, textShadow: `0 2px 10px ${popupStyles.shadow}` }}>
            {customAnnouncement.trim() || (selectedCallMessage !== '직접 입력' ? selectedCallMessage : '') || '전자칠판 화면 중앙에 이렇게 팝업됩니다.'}
          </div>
          {(locationName.trim() || teacherName.trim()) && (
            <div className="flex items-center justify-center gap-3 mt-3 pt-2.5 border-t border-dashed w-full text-[11px] font-bold" style={{ borderColor: `${popupStyles.hex}35`, color: popupStyles.textBadge }}>
              {locationName.trim() && <span>📍 장소: {locationName.trim()}</span>}
              {teacherName.trim() && <span>👤 {teacherName.trim()} 선생님</span>}
            </div>
          )}
        </div>
      </div>
    );
  };

  if (viewMode === 'select') {
    return (
      <div 
        className="h-screen w-full bg-[#162d22] text-white flex flex-col items-center justify-start p-6 select-none overflow-y-auto relative"
        style={{ WebkitAppRegion: 'drag' } as any}
      >
        <button 
          onClick={() => window.close()} 
          className="absolute top-6 right-6 text-white/50 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors z-50 cursor-pointer"
          style={{ WebkitAppRegion: 'no-drag' } as any}
          title="종료"
        >
          <X size={24} />
        </button>

        <div className="max-w-4xl w-full text-center space-y-8 my-auto pt-8 pb-12 relative z-10" style={{ WebkitAppRegion: 'no-drag' } as any}>
          <div className="space-y-4">
            <div className="inline-flex items-center flex-wrap justify-center gap-1.5 px-5 py-2 rounded-full bg-emerald-900/80 text-emerald-300 text-xs font-bold border border-emerald-600/60 shadow-md">
              <span>{schoolConfig.schoolName}</span>
              <span className="text-[11px] font-mono text-emerald-400/90 font-bold">({APP_VERSION})</span>
              {schoolFirebaseBoot.isCustom && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[10px] font-black">
                  전용 DB: {schoolFirebaseBoot.customProfile?.config.projectId}
                </span>
              )}
              {renderUpdateBadge()}
            </div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white drop-shadow-lg">
              {appEnvMode === 'office' ? '교무실 스마트 제어 시스템' : '학급 알림판 & 스마트 제어 시스템'}
            </h1>
            <p className="text-emerald-300/80 text-sm">사용하실 모드를 선택해 주세요.</p>
          </div>
          <div className="max-w-2xl mx-auto space-y-6 pt-4">
            <div className={`grid grid-cols-1 ${appEnvMode === 'all' ? 'md:grid-cols-2 max-w-none' : 'max-w-sm'} gap-6 mx-auto`}>
              {(appEnvMode === 'all' || appEnvMode === 'class') && (
              <div className="bg-[#1e382b] border-2 border-emerald-700/60 rounded-3xl p-8 flex flex-col items-center text-center shadow-xl relative group hover:-translate-y-1 transition-transform h-full">
                <div className="w-16 h-16 rounded-2xl bg-emerald-900/80 flex items-center justify-center text-emerald-300 mb-6 shadow-inner">
                  <Monitor size={36} />
                </div>
                <h2 className="text-xl font-bold text-white mb-2 break-keep">교실 화면 (알림판)</h2>
                <p className="text-xs text-emerald-300/70 leading-relaxed mb-8 break-keep">
                  아이들을 위해 전자칠판에 띄워둘 실시간<br/>시간표 및 급식 대시보드입니다.
                </p>
                
                <div className="mt-auto w-full space-y-3">
                  <div className="flex gap-2 w-full">
                    <select 
                      value={schoolConfig.currentGrade}
                      onChange={(e) => {
                        const newVal = Number(e.target.value);
                        const newConfig = { ...schoolConfig, currentGrade: newVal };
                        setSchoolConfig(newConfig);
                        localStorage.setItem('school_config', JSON.stringify(newConfig));
                        syncGlobalData({ schoolConfig: newConfig });
                      }}
                      className="flex-1 bg-[#111a15] text-white text-xs px-2 py-2.5 rounded-xl border border-emerald-700/50 outline-none focus:border-emerald-400 cursor-pointer text-center"
                    >
                      <option value={0} disabled>학년</option>
                      {Array.from({ length: schoolConfig.schoolLevel === 'elementary' ? 6 : 3 }, (_, i) => i + 1).map(g => <option key={g} value={g}>{g}학년</option>)}
                    </select>
                    <select 
                      value={schoolConfig.currentClass}
                      onChange={(e) => {
                        const newVal = Number(e.target.value);
                        const newConfig = { ...schoolConfig, currentClass: newVal };
                        setSchoolConfig(newConfig);
                        localStorage.setItem('school_config', JSON.stringify(newConfig));
                        syncGlobalData({ schoolConfig: newConfig });
                      }}
                      className="flex-1 bg-[#111a15] text-white text-xs px-2 py-2.5 rounded-xl border border-emerald-700/50 outline-none focus:border-emerald-400 cursor-pointer text-center"
                    >
                      <option value={0} disabled>반</option>
                      {Array.from({ length: schoolConfig.gradeCounts[schoolConfig.currentGrade as any] || 8 }, (_, i) => i + 1).map(c => <option key={c} value={c}>{c}반</option>)}
                    </select>
                  </div>
                  <button 
                    onClick={() => handleModeSelect('classroom')}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-md transition-colors text-sm flex items-center justify-center gap-2"
                  >
                    <Monitor size={16} /> 화면 띄우기
                  </button>
                </div>
              </div>
              )}
              
              {(appEnvMode === 'all' || appEnvMode === 'office') && (
              <button 
                onClick={() => handleModeSelect('remote')}
                className="group bg-[#1e382b] hover:bg-[#254636] border-2 border-emerald-700/60 hover:border-emerald-400 rounded-3xl p-8 flex flex-col items-center text-center transition-all shadow-xl cursor-pointer hover:-translate-y-1 h-full"
              >
                <div className="w-16 h-16 rounded-2xl bg-amber-900/80 flex items-center justify-center text-amber-300 mb-6 group-hover:scale-110 transition-transform shadow-inner">
                  <Smartphone size={36} />
                </div>
                <h2 className="text-xl font-bold text-white mb-2 break-keep">교사용 리모컨 모드</h2>
                <p className="text-xs text-amber-200/70 leading-relaxed mt-1 mb-auto break-keep">
                  학생들을 호출하고 공지사항을<br/>전자칠판으로 즉시 전송하는 조종 패널입니다.
                </p>
              </button>
              )}


            </div>

            <div className="flex flex-wrap justify-center gap-3 mt-6">
              {(appEnvMode === 'all' || appEnvMode === 'office') && (
              <button 
                onClick={() => setPinModal({ isOpen: true, input: '', error: '' })}
                className="group bg-[#1e382b]/80 hover:bg-[#254636] border border-emerald-700/40 hover:border-emerald-400/80 rounded-2xl px-6 py-4 flex items-center gap-4 transition-all shadow-md cursor-pointer hover:-translate-y-0.5"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-900/60 flex items-center justify-center text-indigo-300 group-hover:scale-110 transition-transform shadow-inner">
                  <Wrench size={20} />
                </div>
                <div className="text-left">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    관리자 모드 <Lock size={12} className="text-emerald-500/50" />
                  </h2>
                  <p className="text-[10px] text-indigo-200/60 mt-0.5">명단 업로드, NEIS 연동 및 보안 설정</p>
                </div>
              </button>
              )}

              <button
                type="button"
                onClick={() => setShowFirebaseSetupModal(true)}
                className="group bg-[#1e382b]/80 hover:bg-[#254636] border border-emerald-700/40 hover:border-amber-400/70 rounded-2xl px-6 py-4 flex items-center gap-4 transition-all shadow-md cursor-pointer hover:-translate-y-0.5"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-900/70 flex items-center justify-center text-emerald-300 group-hover:scale-110 transition-transform shadow-inner">
                  <Database size={20} />
                </div>
                <div className="text-left">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>학교 전용 서버 연결</span>
                    <span className={`w-2 h-2 rounded-full ${schoolFirebaseBoot.isCustom ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                  </h2>
                  <p className="text-[10px] text-emerald-200/70 mt-0.5">
                    {schoolFirebaseBoot.isCustom
                      ? `전용 DB 연결됨 (${schoolFirebaseBoot.customProfile?.config.projectId})`
                      : '다른 학교용 Firebase 연결 · 배포 설정'}
                  </p>
                </div>
              </button>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3 pt-4 border-t border-emerald-900/40">
            <input 
              type="checkbox" 
              id="remember" 
              checked={rememberChoice} 
              onChange={e => setRememberChoice(e.target.checked)} 
              className="w-4 h-4 cursor-pointer accent-emerald-500" 
            />
            <label htmlFor="remember" className="text-sm font-bold text-emerald-300 cursor-pointer select-none">
              다음부터 이 기기에서는 선택한 모드로 바로 시작하기 (전자칠판/스마트폰 고정용)
            </label>
          </div>

          {/* 🏫 타 학교 무료 도입 · 그림 설치 가이드 카드 */}
          <div className="pt-2">
            <HomeOtherSchoolGuideCard
              isCustomSchool={schoolFirebaseBoot.isCustom}
              customProjectId={schoolFirebaseBoot.customProfile?.config.projectId}
              onOpenGuide={(stepIdx = 0) => setOtherSchoolGuideState({ isOpen: true, stepIdx })}
              onOpenServerSetup={() => setShowFirebaseSetupModal(true)}
            />
          </div>
        </div>

        

        {pinModal.isOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-[#1a1a1a] border-2 border-indigo-500/50 p-8 rounded-3xl w-full max-w-sm text-center shadow-2xl animate-fade-in">
              <div className="mx-auto w-12 h-12 bg-indigo-900/80 rounded-full flex items-center justify-center text-indigo-300 mb-4">
                <Lock size={24} />
              </div>
              <h3 className="text-xl font-black text-white mb-2">관리자 인증</h3>
              <p className="text-xs text-slate-400 mb-6">시스템 설정을 위해 관리자 비밀번호를 입력해주세요.</p>
              
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <input 
                  type="password" 
                  autoFocus
                  maxLength={4}
                  value={pinModal.input}
                  onChange={(e) => setPinModal({ ...pinModal, input: e.target.value.replace(/\D/g, ''), error: '' })}
                  placeholder="PIN 번호 4자리"
                  className="w-full text-center tracking-[1em] font-mono text-2xl px-4 py-4 bg-[#111] text-white rounded-xl border border-indigo-900 outline-none focus:border-indigo-400"
                />
                {pinModal.error && <p className="text-xs text-rose-500 font-bold">{pinModal.error}</p>}
                
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setPinModal({ isOpen: false, input: '', error: '' })} className="flex-1 py-3 bg-[#222] hover:bg-[#333] text-white rounded-xl text-sm font-bold transition-colors">취소</button>
                  <button type="submit" className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-colors shadow-lg">확인</button>
                </div>
              </form>
            </div>
          </div>
        )}
        <SchoolFirebaseSetupModal
          isOpen={showFirebaseSetupModal}
          onClose={() => setShowFirebaseSetupModal(false)}
          currentProfile={schoolFirebaseBoot.customProfile}
          currentSchoolName={schoolConfig.schoolName}
        />

        <OtherSchoolGuideModal
          isOpen={otherSchoolGuideState.isOpen}
          initialStep={otherSchoolGuideState.stepIdx}
          onClose={() => setOtherSchoolGuideState((prev) => ({ ...prev, isOpen: false }))}
          onOpenServerSetup={() => setShowFirebaseSetupModal(true)}
        />

        {firebaseNoticeToast && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 px-6 py-3.5 rounded-2xl bg-emerald-600 text-white text-sm font-black shadow-2xl border border-emerald-300/50 z-50 flex items-center gap-2.5">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>{firebaseNoticeToast}</span>
          </div>
        )}
      </div>
    );
  }

  if (viewMode === 'remote') {
    return (
      <div className={`h-screen w-full bg-[#111111] text-white flex flex-col select-none overflow-y-auto transition-colors duration-200 ${remoteTheme === 'light' ? 'remote-light' : ''}`} style={{ WebkitAppRegion: "drag" } as any}>
        <header className="h-16 px-6 lg:px-10 bg-[#161616] border-b border-white/10 flex items-center justify-between shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button onClick={handleGoHome} style={{ WebkitAppRegion: "no-drag" } as any} className="p-2 px-3 rounded-xl bg-white/10 text-emerald-300 hover:bg-white/20 cursor-pointer flex items-center gap-1.5 text-xs font-bold border border-white/10" title="홈 화면으로 이동 및 고정 해제">
              <ArrowLeft size={16} /> 홈으로 (고정 해제)
            </button>
            <h1 className="text-lg font-bold text-amber-400 flex items-center gap-2">
              📱 {schoolConfig.currentGrade}학년 {schoolConfig.currentClass}반 스마트 리모컨 <span className="text-xs font-mono bg-black/50 text-amber-400/80 px-2 py-0.5 rounded border border-white/10 font-normal">{APP_VERSION}</span>{renderUpdateBadge()}
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            {/* ⏱️ 리모컨 실시간 카운트다운 타이머 */}
            {(() => {
              const prog = getScheduleProgress();
              if (prog.type === 'none' || prog.type === 'weekend' || prog.type === 'after') return null;
              const isClass = prog.type === 'class';
              return (
                <div className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
                  isClass ? 'bg-rose-950/60 border-rose-500/40 text-rose-300' : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                }`}>
                  <span>⏱️</span>
                  <span>{prog.remaining}</span>
                  <span className="text-[10px] bg-white/10 px-1 rounded">{prog.percent.toFixed(0)}%</span>
                </div>
              );
            })()}
            <button
              type="button"
              onClick={toggleRemoteTheme}
              style={{ WebkitAppRegion: "no-drag" } as any}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors border border-white/15 shadow-sm"
              title={remoteTheme === 'light' ? '다크 모드로 전환' : '라이트 모드로 전환'}
            >
              {remoteTheme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              <span>{remoteTheme === 'light' ? '다크 모드' : '라이트 모드'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                syncGlobalData({ forceReloadAt: Date.now() });
                setReloadSentToast(true);
                setTimeout(() => setReloadSentToast(false), 3000);
              }}
              style={{ WebkitAppRegion: "no-drag" } as any}
              className="px-3 py-1.5 rounded-xl bg-indigo-600/80 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors border border-indigo-400/30 shadow-sm"
              title="모든 교실의 전자칠판(.exe/웹) 화면을 원격으로 즉시 새로고침합니다"
            >
              <RefreshCw size={13} className={reloadSentToast ? "animate-spin" : ""} />
              {reloadSentToast ? "전체 새로고침 전송됨!" : "모든 교실 새로고침"}
            </button>
            <div className="text-xs text-emerald-400 font-mono">{timeString}</div>
          </div>
        </header>
        {renderScheduleProgressBar()}

        <main className="flex-1 w-full max-w-[1760px] mx-auto px-6 lg:px-10 py-6 pb-16 space-y-6" style={{ WebkitAppRegion: "no-drag" } as any}>
          
          {/* 상단 통합 제어 바: 학년/반 선택 + 팝업 표시 유지 시간 */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5 grid grid-cols-2 gap-3 bg-[#1a1a1a] border border-white/10 rounded-2xl p-3.5">
              <div className="flex items-center gap-2.5">
                <label className="text-xs font-bold text-slate-400 whitespace-nowrap pl-1">대상 학년</label>
                <select 
                  value={schoolConfig.currentGrade}
                  onChange={(e) => {
                    const newVal = Number(e.target.value);
                    const newConfig = { ...schoolConfig, currentGrade: newVal };
                    setSchoolConfig(newConfig);
                    setSelectedStudent(selectedStudentsByClass[`${newVal}-${schoolConfig.currentClass}`] || []);
                    try { localStorage.setItem('school_config', JSON.stringify(newConfig)); } catch(err) {}
                  }}
                  className="flex-1 bg-[#111] border border-white/20 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none focus:border-amber-400 cursor-pointer"
                >
                  {Array.from({ length: schoolConfig.schoolLevel === 'elementary' ? 6 : 3 }, (_, i) => i + 1).map(g => <option key={g} value={g}>{g}학년</option>)}
                </select>
              </div>

              <div className="flex items-center gap-2.5">
                <label className="text-xs font-bold text-slate-400 whitespace-nowrap">대상 반</label>
                <select 
                  value={schoolConfig.currentClass}
                  onChange={(e) => {
                    const newVal = Number(e.target.value);
                    const newConfig = { ...schoolConfig, currentClass: newVal };
                    setSchoolConfig(newConfig);
                    setSelectedStudent(selectedStudentsByClass[`${schoolConfig.currentGrade}-${newVal}`] || []);
                    try { localStorage.setItem('school_config', JSON.stringify(newConfig)); } catch(err) {}
                  }}
                  className="flex-1 bg-[#111] border border-white/20 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none focus:border-amber-400 cursor-pointer"
                >
                  {Array.from({ length: schoolConfig.gradeCounts[schoolConfig.currentGrade as any] || 8 }, (_, i) => i + 1).map(c => <option key={c} value={c}>{c}반</option>)}
                </select>
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#1a1a1a] border border-white/10 rounded-2xl p-3.5 px-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-amber-400 shrink-0" />
                <span className="text-xs font-bold text-slate-300">
                  {schoolConfig.currentGrade}학년 {schoolConfig.currentClass}반 팝업 유지 시간:
                </span>
                <span className="text-xs font-mono font-black text-amber-400 bg-amber-950/60 border border-amber-800/60 px-2.5 py-0.5 rounded-lg">
                  {classPopupTimeouts[`${schoolConfig.currentGrade}-${schoolConfig.currentClass}`] !== undefined 
                    ? `${classPopupTimeouts[`${schoolConfig.currentGrade}-${schoolConfig.currentClass}`]}초` 
                    : `${schoolConfig.popupTimeout || 60}초 (기본)`}
                </span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[15, 30, 60, 90, 120].map(sec => {
                  const curVal = classPopupTimeouts[`${schoolConfig.currentGrade}-${schoolConfig.currentClass}`] !== undefined
                    ? classPopupTimeouts[`${schoolConfig.currentGrade}-${schoolConfig.currentClass}`]
                    : (schoolConfig.popupTimeout || 60);
                  const isSelected = curVal === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        const key = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
                        const newTimeouts = { ...classPopupTimeouts, [key]: sec };
                        setClassPopupTimeouts(newTimeouts);
                        try { localStorage.setItem('class_popup_timeouts', JSON.stringify(newTimeouts)); } catch(e) {}
                        syncGlobalData({ classPopupTimeouts: newTimeouts });
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${isSelected ? 'bg-amber-500 text-black shadow-md font-black' : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'}`}
                    >
                      {sec}초
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 메인 2단 대시보드 그리드 */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            
            {/* ================= 좌측 컬럼: 학생 선택 + 스마트 리모컨 호출 전송 ================= */}
            <div className="xl:col-span-6 space-y-6">
              
              <section className="bg-[#1a1a1a] border border-white/10 rounded-3xl p-6 space-y-4">
                {(() => {
                  const curClassKey = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
                  const curClassSelectedList = selectedStudentsByClass[curClassKey] || [];
                  const activeEntries = (Object.entries(selectedStudentsByClass) as [string, string[]][])
                    .filter(([_, list]) => Array.isArray(list) && list.length > 0);
                  const totalSelectedStudents = activeEntries.reduce((acc, [_, list]) => acc + list.length, 0);
                  const maxGrade = schoolConfig.schoolLevel === 'elementary' ? 6 : 3;
                  const classCountForGrade = schoolConfig.gradeCounts[schoolConfig.currentGrade as any] || 8;

                  const toggleStudentInCurrentClass = (stu: string) => {
                    setSelectedStudentsByClass(prev => {
                      const existing = prev[curClassKey] || [];
                      const nextList = existing.includes(stu)
                        ? existing.filter(s => s !== stu)
                        : [...existing, stu];
                      const nextMap = { ...prev, [curClassKey]: nextList };
                      if (nextList.length === 0) delete nextMap[curClassKey];
                      setSelectedStudent(nextList);
                      return nextMap;
                    });
                  };

                  return (
                    <>
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <label className="text-xs font-bold text-slate-300 tracking-wider flex items-center gap-2">
                          👥 학생 선택 ({schoolConfig.currentGrade}학년 {schoolConfig.currentClass}반 명렬 - 총 {currentStudents.length}명)
                        </label>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs text-amber-400 font-bold">
                            {totalSelectedStudents > 0
                              ? `${activeEntries.length}개 반 · 총 ${totalSelectedStudents}명 선택됨`
                              : '학급 전체 대상'}
                          </span>
                          {curClassSelectedList.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedStudentsByClass(prev => {
                                  const next = { ...prev };
                                  delete next[curClassKey];
                                  return next;
                                });
                                setSelectedStudent([]);
                              }}
                              className="text-[11px] px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-white/15 font-bold cursor-pointer"
                            >
                              현재 반 해제
                            </button>
                          )}
                          {totalSelectedStudents > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedStudentsByClass({});
                                setSelectedStudent([]);
                              }}
                              className="text-[11px] px-2.5 py-0.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-700/60 font-bold cursor-pointer"
                            >
                              전체 선택 해제
                            </button>
                          )}
                        </div>
                      </div>

                      {/* ⚡ 다중 학급 빠른 전환 바 (여러 반의 학생을 동시에 고를 때 1클릭 전환) */}
                      <div className="bg-[#111] border border-white/10 rounded-2xl p-2.5 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1">
                            {Array.from({ length: maxGrade }, (_, i) => i + 1).map(g => {
                              const isGradeActive = Number(schoolConfig.currentGrade) === g;
                              const gradeSelectedCount = activeEntries
                                .filter(([k]) => k.startsWith(`${g}-`))
                                .reduce((acc, [_, list]) => acc + list.length, 0);
                              return (
                                <button
                                  key={g}
                                  type="button"
                                  onClick={() => {
                                    const newConfig = { ...schoolConfig, currentGrade: g };
                                    setSchoolConfig(newConfig);
                                    const nextKey = `${g}-${schoolConfig.currentClass}`;
                                    setSelectedStudent(selectedStudentsByClass[nextKey] || []);
                                    try { localStorage.setItem('school_config', JSON.stringify(newConfig)); } catch(err) {}
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                    isGradeActive
                                      ? 'bg-amber-500 text-black font-black shadow'
                                      : 'bg-white/5 text-slate-400 hover:text-white'
                                  }`}
                                >
                                  <span>{g}학년</span>
                                  {gradeSelectedCount > 0 && (
                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${isGradeActive ? 'bg-black text-amber-400' : 'bg-rose-600 text-white'}`}>
                                      {gradeSelectedCount}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          <span className="text-[11px] text-emerald-400 font-bold">
                            💡 다른 반 탭을 눌러 여러 반 학생을 동시에 선택할 수 있습니다
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-white/5">
                          {Array.from({ length: classCountForGrade }, (_, i) => i + 1).map(c => {
                            const key = `${schoolConfig.currentGrade}-${c}`;
                            const isClassActive = Number(schoolConfig.currentClass) === c;
                            const countInClass = (selectedStudentsByClass[key] || []).length;
                            return (
                              <button
                                key={c}
                                type="button"
                                onClick={() => {
                                  const newConfig = { ...schoolConfig, currentClass: c };
                                  setSchoolConfig(newConfig);
                                  setSelectedStudent(selectedStudentsByClass[key] || []);
                                  try { localStorage.setItem('school_config', JSON.stringify(newConfig)); } catch(err) {}
                                }}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 border ${
                                  isClassActive
                                    ? 'bg-emerald-600 text-white border-emerald-400 font-black shadow'
                                    : countInClass > 0
                                    ? 'bg-rose-950/70 text-rose-200 border-rose-500/60 hover:bg-rose-900/70'
                                    : 'bg-[#1a1a1a] text-slate-400 border-white/10 hover:bg-white/10 hover:text-white'
                                }`}
                              >
                                <span>{c}반</span>
                                {countInClass > 0 && (
                                  <span className="px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
                                    {countInClass}명
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 📌 선택된 학생 다중 학급 요약 배지 (여러 반 동시 호출 시 반별 분리 안내) */}
                      {activeEntries.length > 0 && (
                        <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-2xl p-3 space-y-2 animate-fade-in">
                          <div className="flex items-center justify-between flex-wrap gap-1">
                            <span className="text-[11px] font-black text-emerald-300 flex items-center gap-1.5">
                              🎯 반별 개별 알림 대상 ({activeEntries.length}개 학급 · 총 {totalSelectedStudents}명)
                            </span>
                            <span className="text-[10px] font-bold text-amber-300">
                              ※ 호출 전송 시 각 반 전자칠판에는 해당 반 학생의 이름만 알림으로 뜹니다!
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {activeEntries.map(([cKey, stuList]) => {
                              const [gStr, cStr] = cKey.split('-');
                              return (
                                <div
                                  key={cKey}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/50 border border-rose-500/40 text-xs"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const newConfig = { ...schoolConfig, currentGrade: Number(gStr), currentClass: Number(cStr) };
                                      setSchoolConfig(newConfig);
                                      setSelectedStudent(selectedStudentsByClass[cKey] || []);
                                    }}
                                    className="font-black text-amber-400 hover:underline cursor-pointer"
                                  >
                                    {gStr}학년 {cStr}반:
                                  </button>
                                  <span className="font-bold text-white">{stuList.join(', ')}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedStudentsByClass(prev => {
                                        const next = { ...prev };
                                        delete next[cKey];
                                        return next;
                                      });
                                      if (cKey === curClassKey) setSelectedStudent([]);
                                    }}
                                    className="ml-1 text-rose-400 hover:text-rose-200 cursor-pointer"
                                    title={`${gStr}학년 ${cStr}반 선택 해제`}
                                  >
                                    <X size={13} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {currentStudents.length > 0 ? (
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 overflow-y-visible">
                          {currentStudents.map((stu, i) => {
                            const isSelected = curClassSelectedList.includes(stu);
                            return (
                              <button
                                type="button"
                                key={i}
                                onClick={() => toggleStudentInCurrentClass(stu)}
                                className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all border cursor-pointer truncate ${isSelected ? 'bg-rose-600 text-white border-rose-500 shadow-lg scale-[1.03]' : 'bg-[#222] text-slate-300 border-white/10 hover:bg-[#2a2a2a]'}`}
                              >
                                {stu}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-sm text-slate-500 bg-[#111] rounded-2xl border border-white/5">등록된 학생이 없습니다. 관리자 모드에서 설정해주세요.</div>
                      )}
                    </>
                  );
                })()}
              </section>

              <section className="bg-[#1a1a1a] border border-white/10 rounded-3xl p-6 space-y-5">
                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-300 tracking-wider block">📢 호출 · 공지 메시지 선택 또는 직접 입력</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {customCallPresets.map((msg) => {
                      const isSelected = !customAnnouncement.trim() && selectedCallMessage === msg;
                      return (
                        <div
                          key={msg}
                          onClick={() => {
                            setSelectedCallMessage(msg);
                            setCustomAnnouncement('');
                          }}
                          className={`w-full p-3.5 rounded-2xl text-xs sm:text-sm font-bold border transition-all cursor-pointer flex items-center justify-between gap-2 ${isSelected ? 'bg-[#251515] border-rose-500 text-rose-400 shadow-md' : 'bg-[#161616] border-white/10 text-slate-300 hover:bg-[#222]'}`}
                        >
                          <span className="truncate">{msg}</span>
                          {isSelected && <CheckCircle2 size={16} className="text-rose-400 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-400 tracking-wider flex items-center gap-1.5">
                        <Edit3 size={13} className="text-amber-400" />
                        직접 입력 메시지 <span className="text-[11px] font-normal text-slate-500">(입력 시 아래 칠판 미리보기에 즉시 반영)</span>
                      </label>
                      {customAnnouncement.trim() && (
                        <button
                          type="button"
                          onClick={() => setCustomAnnouncement('')}
                          className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                        >
                          입력 지우기
                        </button>
                      )}
                    </div>
                    <textarea
                      value={customAnnouncement}
                      onChange={e => setCustomAnnouncement(e.target.value)}
                      placeholder="직접 전달할 공지·호출 메시지를 자유롭게 입력하세요... (줄바꿈 지원)"
                      className="w-full h-24 bg-[#111] border border-white/20 rounded-xl p-3.5 text-sm font-bold text-white outline-none focus:border-amber-400 resize-none leading-relaxed"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-400 tracking-wider">호출 장소 <span className="text-slate-500 font-normal">(선택 · 비우면 자유 공지)</span></label>
                    <input 
                      type="text" 
                      value={locationName}
                      onChange={e => setLocationName(e.target.value)}
                      placeholder="예: 본교무실"
                      className="w-full bg-[#111] border border-white/20 rounded-xl px-4 py-3 text-sm font-bold text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-400 tracking-wider">호출 교사 <span className="text-slate-500 font-normal">(선택)</span></label>
                    <input 
                      type="text" 
                      value={teacherName}
                      onChange={e => setTeacherName(e.target.value)}
                      placeholder="예: 홍길동"
                      className="w-full bg-[#111] border border-white/20 rounded-xl px-4 py-3 text-sm font-bold text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <form onSubmit={handleSendSmartCall} className="pt-2 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <label className="flex items-center gap-2 cursor-pointer text-amber-400 bg-amber-950/40 px-3 py-1.5 rounded-xl border border-amber-500/30 hover:bg-amber-900/40 transition-colors">
                      <input type="checkbox" checked={isForcePopupSend} onChange={e => setIsForcePopupSend(e.target.checked)} className="w-4 h-4 accent-amber-500 cursor-pointer" />
                      <span className="text-xs font-bold flex items-center gap-1">⚡ 수업 중 즉시 강제 팝업 (대기열 무시)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-rose-400 bg-rose-950/40 px-3 py-1.5 rounded-xl border border-rose-500/30 hover:bg-rose-900/40 transition-colors">
                      <input type="checkbox" checked={isGlobalSend} onChange={e => setIsGlobalSend(e.target.checked)} className="w-4 h-4 accent-rose-500 cursor-pointer" />
                      <span className="text-xs font-bold">전체 교실로 전송</span>
                    </label>
                  </div>
                  
                  {renderGlobalGradeSelector()}

                  {renderColorPickerWithPreview()}

                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={handleResetClassAnnouncement}
                      className="px-5 py-4 bg-[#222] hover:bg-[#333] text-slate-300 font-bold rounded-2xl transition-colors text-xs sm:text-sm cursor-pointer shrink-0 border border-white/10"
                      title="입력 초기화 및 전자칠판 현재 알림 지우기"
                    >
                      초기화
                    </button>
                    <button 
                      type="submit"
                      disabled={!customAnnouncement.trim() && (!selectedCallMessage || selectedCallMessage === '직접 입력')}
                      className={`flex-1 py-4 text-white font-black rounded-2xl transition-all text-base flex items-center justify-center gap-2.5 active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        {
                          rose: 'bg-rose-600 hover:bg-rose-500 shadow-[0_0_20px_rgba(225,29,72,0.4)]',
                          blue: 'bg-blue-600 hover:bg-blue-500 shadow-[0_0_20px_rgba(37,99,235,0.4)]',
                          emerald: 'bg-emerald-600 hover:bg-emerald-500 shadow-[0_0_20px_rgba(5,150,105,0.4)]',
                          amber: 'bg-amber-600 hover:bg-amber-500 shadow-[0_0_20px_rgba(217,119,6,0.4)]',
                          purple: 'bg-purple-600 hover:bg-purple-500 shadow-[0_0_20px_rgba(147,51,234,0.4)]'
                        }[selectedPopupColor]
                      }`}
                    >
                      <Send size={20} />
                      {(() => {
                        const activeEntries = (Object.entries(selectedStudentsByClass) as [string, string[]][])
                          .filter(([_, list]) => Array.isArray(list) && list.length > 0);
                        if (activeEntries.length > 1) {
                          const totalCnt = activeEntries.reduce((acc, [_, list]) => acc + list.length, 0);
                          return `스마트 리모컨 동시 호출 전송 (${activeEntries.length}개 반 · 총 ${totalCnt}명)`;
                        }
                        return '스마트 리모컨 메시지 전송';
                      })()}
                    </button>
                  </div>
                </form>
              </section>
            </div>

            {/* ================= 우측 컬럼: 유튜브·링크/QR 전송 + 시간표 알림장/이동수업 장소 메모 + 교시별 일과시간 설정 ================= */}
            <div className="xl:col-span-6 space-y-6">

              <section className="bg-[#1a1a1a] border border-purple-900/50 rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 text-rose-400">
                    <Youtube size={20} />
                    <h2 className="font-black text-sm text-white">
                      유튜브 · 링크 / QR / 영상→QR(Queue) / 파일 전송
                    </h2>
                  </div>
                  <span className="text-[11px] font-bold text-purple-300 bg-purple-950/60 border border-purple-500/30 px-2.5 py-1 rounded-lg">
                    PPT · XLS · PDF · HWP 바로 실행 + 예약 송출
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed break-keep">
                  유튜브(10초 뒤 전체화면 재생) · PDF/이미지 QR 추출 · 영상→QR 연속(Queue) · 수업 파일(PPT·엑셀·PDF·한글)을
                  <br className="hidden sm:inline" /> 즉시 또는 원하는 시간에 예약 송출할 수 있습니다.
                </p>
                <MediaSharePanel
                  mode="remote"
                  currentGrade={schoolConfig.currentGrade || 1}
                  currentClass={schoolConfig.currentClass || 1}
                  schoolLevel={schoolConfig.schoolLevel}
                  firebaseDb={db}
                  onSendMedia={handleSendMediaShare}
                  scheduledItems={scheduledBroadcasts}
                  onCancelScheduled={handleCancelScheduledBroadcast}
                  onFireScheduledNow={handleFireScheduledNow}
                  onPreviewLocal={(media) => setRemoteLocalMediaPreview(media)}
                />
              </section>
              
              <section className="bg-[#1a1a1a] border border-amber-900/40 rounded-3xl p-6 space-y-4 relative z-0">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Calendar size={18} />
                    <h2 className="font-bold text-sm">
                      {schoolConfig.currentGrade}학년 {schoolConfig.currentClass}반 시간표 알림장 / 이동수업 메모
                    </h2>
                  </div>
                  <div className="flex items-center gap-1 bg-[#111] p-1 rounded-xl border border-white/10">
                    {[
                      { day: '1', label: '월' },
                      { day: '2', label: '화' },
                      { day: '3', label: '수' },
                      { day: '4', label: '목' },
                      { day: '5', label: '금' },
                    ].map(({ day, label }) => {
                      const isSelected = remoteDayOfWeek === day;
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => setRemoteDayOfWeek(day)}
                          className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${isSelected ? 'bg-amber-500 text-black shadow font-black' : 'text-slate-400 hover:text-white'}`}
                        >
                          {label}요일
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="text-xs text-slate-400 break-keep">
                  교시별 이동수업 장소와 준비물/알림 메모를 입력하면 교실 전자칠판 시간표 카드에 실시간 표시됩니다. (매일 자정 24:00 자동 초기화)
                </p>
                
                <div className="space-y-2.5">
                  {[1, 2, 3, 4, 5, 6, 7].map(period => {
                    const todayKey = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
                    const subjectVal = classTimetables[todayKey]?.[remoteDayOfWeek]?.[period]
                      || classTimetables[todayKey]?.['1']?.[period];
                    const displaySubject = (subjectVal && subjectVal !== '-') ? subjectVal : '과목 미지정';
                    
                    const detailKey = `${todayKey}-${remoteDayOfWeek}-${period}`;
                    const rawDetail = timetableDetails[detailKey] || timetableDetails[`${todayKey}-${period}`];
                    const detail = rawDetail || { location: '', memo: '' };
                    
                    const handleUpdate = (newLoc: string, newMemo: string) => {
                      const todayKey = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
                      const detailKey = `${todayKey}-${remoteDayOfWeek}-${period}`;
                      
                      const newDetails = { 
                        ...timetableDetails, 
                        [detailKey]: { location: newLoc, memo: newMemo, date: getTodayDateKey() }
                      };
                      setTimetableDetails(newDetails);
                      try { localStorage.setItem('timetable_details', JSON.stringify(newDetails)); } catch(e) {}
                      syncGlobalData({ timetableDetails: newDetails });
                    };

                    return (
                      <div key={period} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-[#111] p-2.5 px-3 rounded-xl border border-white/5 relative z-0">
                        <div className="flex items-center gap-2 w-full sm:w-44 shrink-0">
                          <span className="text-amber-500 font-black text-xs w-9 shrink-0">{period}교시</span>
                          <span className={`text-xs font-bold break-keep leading-tight ${displaySubject === '과목 미지정' ? 'text-slate-500' : 'text-white'}`} title={displaySubject}>{displaySubject}</span>
                        </div>
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2 relative z-0">
                          <TimetableInputItem
                            initialValue={detail.location || ''}
                            onSave={(loc) => handleUpdate(loc, detail.memo || '')}
                            placeholder="장소 (예: 과학실, 체육관)"
                            icon={MapPin}
                          />
                          <TimetableInputItem
                            initialValue={detail.memo || ''}
                            onSave={(memo) => handleUpdate(detail.location || '', memo)}
                            placeholder="공지/메모 (예: 준비물 지참)"
                            icon={FileText}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="pt-2 flex justify-end gap-3">
                  <button 
                    onClick={() => {
                      const newDetails = { ...timetableDetails };
                      const todayKey = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
                      [1, 2, 3, 4, 5, 6, 7].forEach(period => {
                        const detailKey = `${todayKey}-${remoteDayOfWeek}-${period}`;
                        delete newDetails[detailKey];
                        delete newDetails[`${todayKey}-${period}`];
                      });
                      setTimetableDetails(newDetails);
                      try { localStorage.setItem('timetable_details', JSON.stringify(newDetails)); } catch(e) {}
                      syncGlobalData({ timetableDetails: newDetails });
                    }}
                    className="bg-[#2a2a2a] hover:bg-[#333] text-slate-300 px-5 py-3 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Trash2 size={16} />
                    내용 초기화
                  </button>
                  <button 
                    onClick={() => {
                      try { localStorage.setItem('timetable_details', JSON.stringify(timetableDetails)); } catch(e) {}
                      syncGlobalData({ timetableDetails });
                      setMemoSuccessToast(true);
                      setTimeout(() => setMemoSuccessToast(false), 3000);
                    }}
                    className="bg-amber-600 hover:bg-amber-500 text-white px-6 py-3 rounded-xl text-xs font-bold shadow-[0_0_15px_rgba(217,119,6,0.4)] flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
                  >
                    <Send size={16} />
                    전자칠판으로 일괄 전송 (저장)
                  </button>
                </div>
              </section>

            </div>
          </div>

          {/* 하단 전체 폭: 교시별 일과시간 설정 (좌우 균형 배치) */}
          <section className="bg-[#1a1a1a] border border-blue-900/40 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-blue-400">
                <Clock size={18} />
                <h2 className="font-bold text-sm">교시별 일과시간 설정 (전체 공통 적용)</h2>
              </div>
              <button 
                onClick={() => {
                  try { localStorage.setItem('daily_schedule', JSON.stringify(dailySchedule)); } catch(e) {}
                  syncGlobalData({ dailySchedule });
                  setMemoSuccessToast(true);
                  setTimeout(() => setMemoSuccessToast(false), 3000);
                }}
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-[0_0_15px_rgba(37,99,235,0.4)] flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <Send size={14} />
                일과시간 전체 반영 (저장)
              </button>
            </div>
            <p className="text-xs text-slate-400 break-keep">
              단축수업 등 오늘 하루 특별한 일과가 있다면 여기서 시간을 변경할 수 있습니다. 변경 시 즉시 모든 전자칠판에 반영됩니다.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {[1, 2, 3, 4, 5, 6, 7].map((p) => {
                const sch = dailySchedule?.[p] || { startH: '09', startM: '00', endH: '10', endM: '00' };
                return (
                  <div key={p} className="bg-[#111] px-4 py-3 rounded-xl border border-white/10 flex items-center justify-between gap-2 overflow-hidden">
                    <span className="text-xs font-bold text-blue-400 shrink-0 w-12">{p}교시</span>
                    <div className="flex items-center gap-1.5 text-xs">
                      <select 
                        value={sch.startH}
                        onChange={(e) => {
                          const newSchedule = {...dailySchedule, [p]: {...sch, startH: e.target.value}};
                          setDailySchedule(newSchedule);
                        }}
                        className="bg-[#1a1a1a] text-white border border-blue-900/50 rounded-lg px-1.5 py-1 outline-none cursor-pointer"
                      >
                        {hoursList.map(h => <option key={h} value={h} className="bg-[#111]">{h}</option>)}
                      </select>
                      <span className="text-slate-400 font-bold">:</span>
                      <select 
                        value={sch.startM}
                        onChange={(e) => {
                          const newSchedule = {...dailySchedule, [p]: {...sch, startM: e.target.value}};
                          setDailySchedule(newSchedule);
                        }}
                        className="bg-[#1a1a1a] text-white border border-blue-900/50 rounded-lg px-1.5 py-1 outline-none cursor-pointer"
                      >
                        {minutesList.map(m => <option key={m} value={m} className="bg-[#111]">{m}</option>)}
                      </select>
                      <span className="text-blue-500 font-bold mx-1">~</span>
                      <select 
                        value={sch.endH}
                        onChange={(e) => {
                          const newSchedule = {...dailySchedule, [p]: {...sch, endH: e.target.value}};
                          setDailySchedule(newSchedule);
                        }}
                        className="bg-[#1a1a1a] text-white border border-blue-900/50 rounded-lg px-1.5 py-1 outline-none cursor-pointer"
                      >
                        {hoursList.map(h => <option key={h} value={h} className="bg-[#111]">{h}</option>)}
                      </select>
                      <span className="text-slate-400 font-bold">:</span>
                      <select 
                        value={sch.endM}
                        onChange={(e) => {
                          const newSchedule = {...dailySchedule, [p]: {...sch, endM: e.target.value}};
                          setDailySchedule(newSchedule);
                        }}
                        className="bg-[#1a1a1a] text-white border border-blue-900/50 rounded-lg px-1.5 py-1 outline-none cursor-pointer"
                      >
                        {minutesList.map(m => <option key={m} value={m} className="bg-[#111]">{m}</option>)}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

        </main>

        {sendSuccessToast && (
          <div className="fixed bottom-10 left-1/2 -translate-x-1/2 p-4 px-6 bg-emerald-500 text-white rounded-2xl text-sm font-bold flex items-center gap-3 animate-fade-in shadow-2xl z-50 max-w-2xl text-center">
            <CheckCircle2 size={20} className="shrink-0" />
            <span>{sendSuccessMessage}</span>
          </div>
        )}
        
        {memoSuccessToast && (
          <div className="fixed bottom-10 left-1/2 -translate-x-1/2 p-4 px-6 bg-amber-500 text-white rounded-2xl text-sm font-bold flex items-center gap-3 animate-fade-in shadow-2xl z-50">
            <CheckCircle2 size={20} />
            알림장/메모가 전자칠판으로 성공적으로 전송되었습니다!
          </div>
        )}

        {firebaseNoticeToast && (
          <div className="fixed bottom-10 left-1/2 -translate-x-1/2 p-4 px-6 bg-emerald-600 text-white rounded-2xl text-sm font-black flex items-center gap-2.5 animate-fade-in shadow-2xl z-50 border border-emerald-300/50">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>{firebaseNoticeToast}</span>
          </div>
        )}

        <LocalMediaPreviewModal
          media={remoteLocalMediaPreview}
          onClose={() => setRemoteLocalMediaPreview(null)}
        />
      </div>
    );
  }

  if (viewMode === 'admin') {
    // === [입력 유효성 검사 로직 추가] ===
    const isSchoolNameValid = adminSchoolName.trim().length > 0;
    const isPinValid = /^\d{4}$/.test(adminPinInput.trim());
    const isNeisApiKeyValid = !adminNeisApiKey.trim() || /^[a-fA-F0-9]{32}$/.test(adminNeisApiKey.trim());
    const isEduCodeValid = !adminEduCode.trim() || /^[A-Za-z]\d{2}$/.test(adminEduCode.trim());
    const isSchoolCodeValid = !adminSchoolCode.trim() || /^\d{7,8}$/.test(adminSchoolCode.trim());
    const isAppinUrlValid = !adminAppinServerUrl.trim() || /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}(?:\:[0-9]{1,5})?(?:\/.*)?$/.test(adminAppinServerUrl.trim()) || /^https?:\/\//.test(adminAppinServerUrl.trim());

    // 시간표 입력 검증: 1교시가 비어있는 요일이 있으면 경고 표시 (선택적)
    // 여기서는 형식적 오류 방지를 위해 입력칸들에 대한 주요 검증만 진행
    
    const warningMessages = [];
    if (!isSchoolNameValid) warningMessages.push("학교명을 입력해주세요.");
    if (!isPinValid) warningMessages.push("관리자 비밀번호는 4자리 숫자로 입력해야 합니다.");
    if (!isNeisApiKeyValid) warningMessages.push("나이스 API 키가 32자리 올바른 형식(영문/숫자)이 아닙니다.");
    if (!isEduCodeValid) warningMessages.push("시도교육청 코드가 올바르지 않습니다 (예: J10).");
    if (!isSchoolCodeValid) warningMessages.push("표준학교코드가 올바르지 않습니다 (7~8자리 숫자).");
    if (!isAppinUrlValid) warningMessages.push("압핀 서버 주소가 올바르지 않습니다 (IP:포트 또는 URL 형식).");

    const isConfigValid = warningMessages.length === 0;

    const handleSaveClick = () => {
      if (!isConfigValid) {
        alert("입력값이 올바르지 않습니다. 경고 문구를 확인해주세요.\n\n" + warningMessages.join("\n"));
        return;
      }
      handleSaveAdminSettings();
    };

    return (
      <div className="h-screen w-full bg-[#111a15] text-white flex flex-col select-none overflow-y-auto" style={{ WebkitAppRegion: "drag" } as any}>
        <header className="h-16 px-6 lg:px-10 bg-[#162d22] border-b border-emerald-900/60 flex items-center justify-between shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button onClick={handleGoHome} style={{ WebkitAppRegion: "no-drag" } as any} className="p-2 px-3 rounded-xl bg-emerald-950 text-emerald-300 hover:bg-emerald-900 cursor-pointer flex items-center gap-1.5 text-xs font-bold border border-emerald-800/60">
              <ArrowLeft size={16} /> 홈으로
            </button>
            <h1 className="text-lg font-bold text-indigo-300 flex items-center gap-2">
              ⚙️ 관리자 환경설정 패널 <span className="text-xs font-mono bg-indigo-950 text-indigo-300 px-2 py-0.5 rounded border border-indigo-700/50 font-bold">{APP_VERSION}</span>{renderUpdateBadge()}
            </h1>
          </div>
          <button onClick={handleSaveClick} style={{ WebkitAppRegion: "no-drag" } as any} 
            disabled={!isConfigValid}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition-colors ${isConfigValid ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer' : 'bg-slate-700 text-slate-400 cursor-not-allowed'}`}
          >
            저장 후 달력 동기화
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1760px] mx-auto px-6 lg:px-10 py-6 pb-16" style={{ WebkitAppRegion: "no-drag" } as any}>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            
            {/* ================= 좌측 컬럼 (학교 기본/API/보안, 알림/TTS/팝업 제어, 학생 명렬, 호출 프리셋) ================= */}
            <div className="xl:col-span-6 space-y-6">
              
              {/* 1. 기본 학교 정보 & 외부 API 설정 */}
              <section className="bg-[#1c2e25] border border-indigo-500/40 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-base font-bold text-indigo-300 flex items-center gap-2">🏫 기본 학교 정보 & 외부 API · 보안 설정</h2>
                  <div className="flex items-center gap-2 bg-[#111a15] px-3 py-1.5 rounded-xl border border-rose-900/70">
                    <label className="text-xs text-rose-300 font-bold flex items-center gap-1 whitespace-nowrap"><Lock size={13}/> 관리자 PIN (4자리)</label>
                    <input
                      type="text"
                      maxLength={4}
                      value={adminPinInput}
                      onChange={(e) => setAdminPinInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="0000"
                      className="w-24 px-2 py-1 bg-[#162d22] text-center tracking-[0.35em] font-mono text-white rounded-lg border border-rose-800 text-xs focus:border-rose-500 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-400">교실 화면 테마 (색감)</label>
                    <select 
                      value={adminClassroomTheme}
                      onChange={e => setAdminClassroomTheme(e.target.value)}
                      className="w-full px-4 py-2.5 bg-[#111a15] text-white rounded-xl border border-emerald-900 text-sm focus:border-emerald-500 outline-none"
                    >
                      <option value="default">기본 (그린/에메랄드)</option>
                      <option value="dark">다크 모드 (어두운 회색/블랙)</option>
                      <option value="light">라이트 모드 (화이트/밝은 파랑)</option>
                      <option value="auto">자동 스케줄러 (오후 6시~오전 6시 다크모드)</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-400">학교명 및 학교급</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={adminSchoolName}
                        onChange={e => setAdminSchoolName(e.target.value)}
                        className={`flex-1 px-4 py-2.5 bg-[#111a15] text-white rounded-xl border text-sm outline-none transition-colors ${!isSchoolNameValid ? 'border-rose-500 focus:border-rose-400' : 'border-emerald-900 focus:border-emerald-500'}`}
                        placeholder="예: 사직여자고등학교"
                      />
                      <select
                        value={adminSchoolLevel}
                        onChange={e => setAdminSchoolLevel(e.target.value as any)}
                        className="w-32 px-3 py-2.5 bg-[#111a15] text-white rounded-xl border border-emerald-900 text-sm focus:border-emerald-500 outline-none"
                      >
                        <option value="elementary">초등학교</option>
                        <option value="middle">중학교</option>
                        <option value="high">고등학교</option>
                      </select>
                    </div>
                    {!isSchoolNameValid && <p className="text-[10px] text-rose-400 mt-1">학교명을 입력해주세요.</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-400">NEIS 학교코드 (schoolCode)</label>
                    <input 
                      type="text" 
                      value={adminSchoolCode}
                      onChange={e => setAdminSchoolCode(e.target.value)}
                      className="w-full px-4 py-2.5 bg-[#111a15] text-white rounded-xl border border-emerald-900 text-sm focus:border-emerald-500 outline-none"
                      placeholder="예: 7150144"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-400">NEIS 시도교육청코드 (eduCode)</label>
                    <input 
                      type="text" 
                      value={adminEduCode}
                      onChange={e => setAdminEduCode(e.target.value)}
                      className="w-full px-4 py-2.5 bg-[#111a15] text-white rounded-xl border border-emerald-900 text-sm focus:border-emerald-500 outline-none"
                      placeholder="예: C10"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-400">NEIS API KEY (급식/시간표 연동)</label>
                    <input 
                      type="password" 
                      value={adminNeisApiKey}
                      onChange={e => {
                        const val = e.target.value;
                        setAdminNeisApiKey(val);
                        try {
                          localStorage.setItem('school_neis_api_key', val.trim());
                          const saved = JSON.parse(localStorage.getItem('school_config') || '{}');
                          saved.neisApiKey = val.trim();
                          localStorage.setItem('school_config', JSON.stringify(saved));
                          setSchoolConfig(saved);
                        } catch(err) {}
                      }}
                      className={`w-full px-4 py-2.5 bg-[#111a15] text-white rounded-xl border text-sm outline-none transition-colors ${!isNeisApiKeyValid ? 'border-rose-500 focus:border-rose-400' : 'border-emerald-900 focus:border-emerald-500'}`}
                      placeholder="발급받은 NEIS API KEY"
                    />
                    {!isNeisApiKeyValid && <p className="text-[10px] text-rose-400 mt-1">32자리 영문/숫자 형식이어야 합니다.</p>}
                  </div>
                </div>

                <div className="pt-3 border-t border-emerald-900/60 space-y-3.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      🤖 인공지능(AI) 서비스 제공업체 선택 <span className="text-[10px] text-emerald-400 font-normal">(새 API 키 입력 시 최신 사고 모델로 자동 업데이트)</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const keyMap: Record<string, string> = {
                          gemini: adminGeminiApiKey,
                          openrouter: adminOpenrouterApiKey,
                          chatgpt: adminChatgptApiKey,
                          claude: adminClaudeApiKey,
                          groq: adminGroqApiKey
                        };
                        autoUpgradeToLatestReasoningModel(adminAiProvider, keyMap[adminAiProvider] || '', false);
                      }}
                      className="px-2.5 py-1 bg-emerald-800/70 hover:bg-emerald-700 text-emerald-200 border border-emerald-600/60 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <RefreshCw size={12} className={isDiscoveringModels ? 'animate-spin' : ''} />
                      최신 사고 모델 자동 업데이트
                    </button>
                  </div>

                  {/* 5대 AI 제공업체 선택 탭 */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {[
                      { id: 'gemini', label: 'Google Gemini', sub: '서버 기본 / Argon·3.8' },
                      { id: 'openrouter', label: 'OpenRouter', sub: '통합 최신 추론 라우터' },
                      { id: 'chatgpt', label: 'ChatGPT (OpenAI)', sub: 'o3 / o4-mini / GPT-5' },
                      { id: 'claude', label: 'Claude (Anthropic)', sub: 'Opus 4.6 / Extended' },
                      { id: 'groq', label: 'Groq Cloud', sub: 'DeepSeek R1 / QwQ' }
                    ].map((prov) => {
                      const isSelected = adminAiProvider === prov.id;
                      return (
                        <button
                          key={prov.id}
                          type="button"
                          onClick={() => {
                            const nextProv = prov.id as 'gemini' | 'openrouter' | 'chatgpt' | 'claude' | 'groq';
                            setAdminAiProvider(nextProv);
                            const keyMap: Record<string, string> = {
                              gemini: adminGeminiApiKey,
                              openrouter: adminOpenrouterApiKey,
                              chatgpt: adminChatgptApiKey,
                              claude: adminClaudeApiKey,
                              groq: adminGroqApiKey
                            };
                            autoUpgradeToLatestReasoningModel(nextProv, keyMap[nextProv] || '', false);
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                            isSelected
                              ? 'bg-emerald-700/40 border-emerald-400 text-white shadow-md'
                              : 'bg-[#111a15] border-emerald-900/60 text-slate-400 hover:text-white hover:border-emerald-700'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2.5 h-2.5 rounded-full ${isSelected ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-slate-600'}`} />
                            <span className="text-xs font-black tracking-tight truncate">{prov.label}</span>
                          </div>
                          <span className="text-[10px] text-emerald-300/80 mt-1 truncate pl-4">{prov.sub}</span>
                        </button>
                      );
                    })}
                  </div>

                  {aiModelAutoNotice && (
                    <div className="px-3.5 py-2 bg-emerald-950/70 border border-emerald-500/50 rounded-xl text-[11px] font-bold text-emerald-200 flex items-center justify-between gap-2">
                      <span>{aiModelAutoNotice}</span>
                      <button type="button" onClick={() => setAiModelAutoNotice('')} className="text-emerald-400 hover:text-white cursor-pointer">
                        <X size={13} />
                      </button>
                    </div>
                  )}

                  {/* 선택된 제공업체별 API 키 입력 및 최신 사고 모델 설정 */}
                  {(() => {
                    const providerMeta: Record<
                      'gemini' | 'openrouter' | 'chatgpt' | 'claude' | 'groq',
                      {
                        title: string;
                        keyPlaceholder: string;
                        keyUrl: string;
                        keyValue: string;
                        setKey: (v: string) => void;
                        modelValue: string;
                        setModel: (v: string) => void;
                      }
                    > = {
                      gemini: {
                        title: 'Google Gemini API KEY (미입력 시 서버 기본 내장 키 자동 사용 · 새 키 입력 시 최신 사고 모델 자동 전환)',
                        keyPlaceholder: '선택사항: 새 Gemini API KEY (AIza...) 입력 시 최신 Gemini 4 Argon / 3.8 Flash 사고 모델로 자동 업데이트',
                        keyUrl: 'https://aistudio.google.com/app/apikey',
                        keyValue: adminGeminiApiKey,
                        setKey: setAdminGeminiApiKey,
                        modelValue: adminGeminiModel,
                        setModel: setAdminGeminiModel
                      },
                      openrouter: {
                        title: 'OpenRouter API KEY (입력 즉시 최신 o3 / Claude 4.6 / R1 사고 모델로 자동 업데이트)',
                        keyPlaceholder: '발급받은 OpenRouter API KEY (sk-or-v1-...) 입력',
                        keyUrl: 'https://openrouter.ai/keys',
                        keyValue: adminOpenrouterApiKey,
                        setKey: setAdminOpenrouterApiKey,
                        modelValue: adminOpenrouterModel,
                        setModel: setAdminOpenrouterModel
                      },
                      chatgpt: {
                        title: 'OpenAI (ChatGPT) API KEY (입력 즉시 최신 o3 / o4-mini / GPT-5 사고 모델로 자동 업데이트)',
                        keyPlaceholder: '발급받은 OpenAI API KEY (sk-proj-...) 입력',
                        keyUrl: 'https://platform.openai.com/api-keys',
                        keyValue: adminChatgptApiKey,
                        setKey: setAdminChatgptApiKey,
                        modelValue: adminChatgptModel,
                        setModel: setAdminChatgptModel
                      },
                      claude: {
                        title: 'Anthropic Claude API KEY (입력 즉시 최신 Claude Opus 4.6 / Sonnet 4.5 Extended Thinking 모델로 자동 업데이트)',
                        keyPlaceholder: '발급받은 Anthropic API KEY (sk-ant-...) 입력',
                        keyUrl: 'https://console.anthropic.com/settings/keys',
                        keyValue: adminClaudeApiKey,
                        setKey: setAdminClaudeApiKey,
                        modelValue: adminClaudeModel,
                        setModel: setAdminClaudeModel
                      },
                      groq: {
                        title: 'Groq Cloud API KEY (입력 즉시 최신 DeepSeek R1 / Qwen QwQ / Llama 4 사고 모델로 자동 업데이트)',
                        keyPlaceholder: '발급받은 Groq API KEY (gsk_...) 입력',
                        keyUrl: 'https://console.groq.com/keys',
                        keyValue: adminGroqApiKey,
                        setKey: setAdminGroqApiKey,
                        modelValue: adminGroqModel,
                        setModel: setAdminGroqModel
                      }
                    };

                    const cur = providerMeta[adminAiProvider];
                    const modelList = discoveredModelsMap[adminAiProvider] || DEFAULT_REASONING_MODELS[adminAiProvider];

                    return (
                      <div className="space-y-3 bg-[#0d1612] p-3.5 rounded-2xl border border-emerald-900/50">
                        <div>
                          <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
                            <label className="text-xs font-bold text-emerald-300">{cur.title}</label>
                            {cur.keyValue.trim() ? (
                              <span className="text-[11px] font-bold text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded-md border border-emerald-600/50 flex items-center gap-1">
                                <CheckCircle2 size={12} className="text-emerald-400" /> 저장됨 (새로고침 유지)
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                ℹ️ 미입력 시 서버 기본 내장 키 자동 사용
                              </span>
                            )}
                          </div>
                          
                          <div className="flex gap-2">
                            <div className="relative flex-1 flex items-center">
                              <input
                                type={showAiApiKey ? "text" : "password"}
                                value={cur.keyValue}
                                onChange={e => {
                                  const val = e.target.value;
                                  cur.setKey(val);
                                  // 키 접두사로 타사 키 붙여넣기까지 스마트 감지
                                  let detectedProv = adminAiProvider;
                                  const trimmed = val.trim();
                                  if (trimmed.startsWith('sk-or-')) {
                                    detectedProv = 'openrouter';
                                    setAdminAiProvider('openrouter');
                                    setAdminOpenrouterApiKey(val);
                                  } else if (trimmed.startsWith('sk-ant-')) {
                                    detectedProv = 'claude';
                                    setAdminAiProvider('claude');
                                    setAdminClaudeApiKey(val);
                                  } else if (trimmed.startsWith('gsk_')) {
                                    detectedProv = 'groq';
                                    setAdminAiProvider('groq');
                                    setAdminGroqApiKey(val);
                                  } else if (trimmed.startsWith('AIza')) {
                                    detectedProv = 'gemini';
                                    setAdminAiProvider('gemini');
                                    setAdminGeminiApiKey(val);
                                  } else if (trimmed.startsWith('sk-') && adminAiProvider !== 'openrouter') {
                                    detectedProv = 'chatgpt';
                                    setAdminAiProvider('chatgpt');
                                    setAdminChatgptApiKey(val);
                                  }

                                  // 💡 [핵심] 타이핑/붙여넣기 즉시 localStorage에 보존 (새로고침 시 소실 완벽 차단)
                                  try {
                                    localStorage.setItem(`school_ai_${detectedProv}_api_key`, trimmed);
                                    localStorage.setItem('school_ai_provider', detectedProv);
                                    const cfg = JSON.parse(localStorage.getItem('school_config') || '{}');
                                    cfg.aiProvider = detectedProv;
                                    if (detectedProv === 'gemini') cfg.geminiApiKey = trimmed;
                                    if (detectedProv === 'openrouter') cfg.openrouterApiKey = trimmed;
                                    if (detectedProv === 'chatgpt') cfg.chatgptApiKey = trimmed;
                                    if (detectedProv === 'claude') cfg.claudeApiKey = trimmed;
                                    if (detectedProv === 'groq') cfg.groqApiKey = trimmed;
                                    localStorage.setItem('school_config', JSON.stringify(cfg));
                                    setSchoolConfig(cfg);
                                  } catch (err) {}

                                  if (trimmed.length >= 8 || trimmed.length === 0) {
                                    autoUpgradeToLatestReasoningModel(detectedProv, trimmed, true);
                                  }
                                }}
                                className="w-full pl-4 pr-10 py-2.5 bg-[#111a15] text-white rounded-xl border text-xs outline-none transition-colors border-emerald-800 focus:border-emerald-400 font-mono tracking-wider"
                                placeholder={cur.keyPlaceholder}
                              />
                              <button
                                type="button"
                                onClick={() => setShowAiApiKey(!showAiApiKey)}
                                className="absolute right-3 text-slate-400 hover:text-white transition-colors cursor-pointer p-1"
                                title={showAiApiKey ? "API 키 숨기기" : "API 키 보기"}
                              >
                                {showAiApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                const trimmed = cur.keyValue.trim();
                                autoUpgradeToLatestReasoningModel(adminAiProvider, trimmed, true);
                                try {
                                  localStorage.setItem(`school_ai_${adminAiProvider}_api_key`, trimmed);
                                  localStorage.setItem('school_ai_provider', adminAiProvider);
                                  const cfg = JSON.parse(localStorage.getItem('school_config') || '{}');
                                  cfg.aiProvider = adminAiProvider;
                                  if (adminAiProvider === 'gemini') cfg.geminiApiKey = trimmed;
                                  if (adminAiProvider === 'openrouter') cfg.openrouterApiKey = trimmed;
                                  if (adminAiProvider === 'chatgpt') cfg.chatgptApiKey = trimmed;
                                  if (adminAiProvider === 'claude') cfg.claudeApiKey = trimmed;
                                  if (adminAiProvider === 'groq') cfg.groqApiKey = trimmed;
                                  localStorage.setItem('school_config', JSON.stringify(cfg));
                                  setSchoolConfig(cfg);
                                } catch (e) {}
                                setAiModelAutoNotice(`✅ [${adminAiProvider.toUpperCase()}] API 키가 브라우저에 안전하게 저장되었습니다! 새로고침해도 영구 유지됩니다.`);
                              }}
                              className="px-3 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 shadow-md cursor-pointer shrink-0 transition-all active:scale-95 border border-emerald-500/50"
                              title="새로고침해도 유지되도록 브라우저에 즉시 저장"
                            >
                              <Save size={14} />
                              <span>즉시 저장</span>
                            </button>

                            {cur.keyValue && (
                              <button
                                type="button"
                                onClick={() => {
                                  cur.setKey('');
                                  try {
                                    localStorage.removeItem(`school_ai_${adminAiProvider}_api_key`);
                                    const cfg = JSON.parse(localStorage.getItem('school_config') || '{}');
                                    if (adminAiProvider === 'gemini') cfg.geminiApiKey = '';
                                    if (adminAiProvider === 'openrouter') cfg.openrouterApiKey = '';
                                    if (adminAiProvider === 'chatgpt') cfg.chatgptApiKey = '';
                                    if (adminAiProvider === 'claude') cfg.claudeApiKey = '';
                                    if (adminAiProvider === 'groq') cfg.groqApiKey = '';
                                    localStorage.setItem('school_config', JSON.stringify(cfg));
                                    setSchoolConfig(cfg);
                                  } catch (e) {}
                                  setAiModelAutoNotice(`🗑️ [${adminAiProvider.toUpperCase()}] API 키가 초기화되었습니다. (서버 기본 내장 키로 전환)`);
                                }}
                                className="px-2.5 py-2.5 bg-rose-950/60 hover:bg-rose-900 text-rose-300 rounded-xl text-xs font-bold flex items-center justify-center border border-rose-800 shrink-0 cursor-pointer transition-colors"
                                title="등록된 API 키 삭제"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}

                            <a
                              href={cur.keyUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3.5 py-2.5 bg-amber-950/50 hover:bg-amber-900/70 text-amber-300 rounded-xl text-xs font-bold flex items-center justify-center border border-amber-700/50 shrink-0"
                            >
                              <Key size={14} className="mr-1" /> 키 발급
                            </a>
                          </div>

                          <div className="flex items-center justify-between mt-2 flex-wrap gap-2">
                            {cur.keyValue.trim() ? (
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                                <span>
                                  현재 브라우저에 저장됨: <code className="font-mono text-amber-300 bg-black/40 px-1.5 py-0.5 rounded border border-white/10">{cur.keyValue.slice(0, 4)}••••••••{cur.keyValue.slice(-4)}</code>
                                </span>
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-400">
                                💡 API 키를 입력하면 브라우저에 자동 저장되며 새로고침해도 영구 유지됩니다.
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-300">
                              활용할 {adminAiProvider.toUpperCase()} 최신 사고(Reasoning) 모델
                            </label>
                            <select
                              value={cur.modelValue}
                              onChange={e => cur.setModel(e.target.value)}
                              className="w-full px-3 py-2.5 bg-[#111a15] text-white rounded-xl border border-emerald-900 text-xs focus:border-emerald-500 outline-none cursor-pointer font-bold"
                            >
                              {modelList.map(m => (
                                <option key={m.id} value={m.id}>
                                  {m.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-300">
                              사고 수준 (Thinking / Reasoning Effort) 설정
                            </label>
                            <select
                              value={adminGeminiThinkingLevel}
                              onChange={e => setAdminGeminiThinkingLevel(e.target.value)}
                              className="w-full px-3 py-2.5 bg-[#111a15] text-white rounded-xl border border-emerald-900 text-xs focus:border-emerald-500 outline-none cursor-pointer font-bold"
                            >
                              <option value="HIGH">HIGH (최고 수준 심층 사고 · 새 API 키 입력 시 기본 자동 적용)</option>
                              <option value="DEFAULT">DEFAULT (표준 자동 사고 조정)</option>
                              <option value="MEDIUM">MEDIUM (균형 잡힌 중간 추론)</option>
                              <option value="LOW">LOW (저지연 빠른 추론)</option>
                              <option value="MINIMAL">MINIMAL (최소 사고 · 즉답 모드)</option>
                            </select>
                          </div>
                        </div>

                        <p className="text-[10px] text-slate-400">
                          * 새로운 API 키를 입력하면 해당 제공업체의 모델 서버를 즉시 조회하여 <b>가장 최신 버전의 사고(Reasoning) 모델</b>과 <b>HIGH(최고 수준 추론)</b>로 자동 업데이트됩니다.
                        </p>
                      </div>
                    );
                  })()}
                </div>
              </section>

              {/* 1-2. 타 학교 배포용: 학교 전용 Firebase 서버 연결 및 배포 도구 */}
              <section className="bg-[#1c2e25] border border-emerald-500/40 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-base font-bold text-emerald-300 flex items-center gap-2">
                    <Database size={18} />
                    🏫 학교 전용 Firebase 서버 연결 · 타 학교 배포 설정
                  </h2>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-950/70 text-emerald-200 border border-emerald-600/40">
                    설치파일 공용 · DB 완전 독립
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed break-keep">
                  다른 학교에서 이 프로그램을 도입할 때 각 학교 담당자의 무료 Firebase를 연결하면 <strong className="text-white">학생 명렬·알림·파일이 학교별로 100% 독립 저장</strong>됩니다.
                </p>
                <SchoolFirebaseSetupPanel
                  currentProfile={schoolFirebaseBoot.customProfile}
                  currentSchoolName={adminSchoolName || schoolConfig.schoolName}
                />
              </section>

              {/* 2. 접근성(TTS) · 알림 팝업 시간 · 수업시간 보호 설정 */}
              <section className="bg-[#1c2e25] border border-indigo-500/40 rounded-3xl p-6 shadow-xl space-y-5">
                <h2 className="text-base font-bold text-indigo-300 flex items-center gap-2">🔔 알림 팝업 · 음성(TTS) · 수업 보호 설정</h2>

                {/* TTS 설정 */}
                <div className="space-y-2.5">
                  <label className="text-xs text-blue-300 font-bold flex items-center gap-1.5"><Volume2 size={14}/> 접근성: 팝업 알림 음성(TTS) 설정</label>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-7 flex items-center gap-2">
                      <select
                        value={adminTtsVoiceURI}
                        onChange={(e) => setAdminTtsVoiceURI(e.target.value)}
                        className="flex-1 bg-[#111a15] text-white px-3 py-2.5 rounded-xl border border-blue-900 text-xs focus:border-blue-500 outline-none min-w-0"
                      >
                        <option value="">기본 시스템 음성</option>
                        {availableVoices.map((voice) => (
                          <option key={voice.voiceURI} value={voice.voiceURI}>
                            {voice.name} ({voice.lang})
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => {
                          const utterance = new SpeechSynthesisUtterance("안내 말씀 드립니다. 교무실로 와주세요.");
                          utterance.lang = "ko-KR";
                          utterance.rate = adminTtsRate;
                          utterance.pitch = 0.95;
                          if (adminTtsVoiceURI) {
                            const voice = availableVoices.find(v => v.voiceURI === adminTtsVoiceURI);
                            if (voice) utterance.voice = voice;
                          }
                          window.speechSynthesis.speak(utterance);
                        }}
                        className="px-3.5 py-2.5 bg-blue-900/50 hover:bg-blue-800 text-blue-200 rounded-xl text-xs font-bold border border-blue-700/50 transition-colors shrink-0 cursor-pointer"
                      >
                        테스트 재생
                      </button>
                    </div>

                    <div className="md:col-span-5 flex items-center gap-3 bg-[#111a15] px-3 py-2 rounded-xl border border-blue-900/50">
                      <label className="text-xs text-blue-200 font-bold whitespace-nowrap">속도</label>
                      <input
                        type="range"
                        min="0.1"
                        max="2.0"
                        step="0.05"
                        value={adminTtsRate}
                        onChange={(e) => setAdminTtsRate(parseFloat(e.target.value))}
                        className="flex-1 accent-blue-500 h-1.5 bg-blue-900/40 rounded-lg appearance-none cursor-pointer"
                      />
                      <span className="text-xs font-mono text-blue-300 w-9 text-right">{adminTtsRate.toFixed(2)}x</span>
                    </div>
                  </div>
                </div>

                {/* 팝업 자동 닫힘 시간 설정 */}
                <div className="pt-4 border-t border-emerald-900/60 space-y-2.5">
                  <label className="text-xs text-amber-300 font-bold flex items-center gap-1.5"><Clock size={14}/> 알림 팝업 자동 닫힘 시간 설정</label>
                  
                  <div className="bg-[#111a15] p-3.5 rounded-2xl border border-amber-900/50 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center gap-3 flex-1 min-w-[220px]">
                        <label className="text-xs text-amber-200 font-bold whitespace-nowrap">전체 기본 유지 시간</label>
                        <input
                          type="range"
                          min="10"
                          max="300"
                          step="5"
                          value={adminPopupTimeout}
                          onChange={(e) => setAdminPopupTimeout(parseInt(e.target.value))}
                          className="flex-1 accent-amber-500 h-1.5 bg-amber-900/40 rounded-lg appearance-none cursor-pointer"
                        />
                        <span className="text-xs font-mono text-amber-300 w-11 text-right">{adminPopupTimeout}초</span>
                      </div>
                      <div className="flex items-center gap-1 flex-wrap">
                        {[15, 30, 60, 90, 120, 180].map(sec => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => setAdminPopupTimeout(sec)}
                            className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${adminPopupTimeout === sec ? 'bg-amber-500 text-black font-black' : 'bg-white/5 text-slate-400 hover:text-white'}`}
                          >
                            {sec}초
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-amber-900/40 space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-emerald-300 font-bold">학급별 개별 설정:</span>
                          <select
                            value={editTargetGrade}
                            onChange={e => setEditTargetGrade(Number(e.target.value))}
                            className="bg-[#16221c] text-emerald-300 border border-emerald-700/60 rounded-lg px-2 py-1 text-xs font-bold outline-none"
                          >
                            {Array.from({ length: schoolConfig.schoolLevel === 'elementary' ? 6 : 3 }, (_, i) => i + 1).map(g => <option key={g} value={g}>{g}학년</option>)}
                          </select>
                          <select
                            value={editTargetClass}
                            onChange={e => setEditTargetClass(Number(e.target.value))}
                            className="bg-[#16221c] text-emerald-300 border border-emerald-700/60 rounded-lg px-2 py-1 text-xs font-bold outline-none"
                          >
                            {Array.from({ length: adminGradeCounts[editTargetGrade as any] || 8 }, (_, i) => i + 1).map(c => <option key={c} value={c}>{c}반</option>)}
                          </select>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setClassPopupTimeouts(tempClassPopupTimeouts);
                            try { localStorage.setItem('class_popup_timeouts', JSON.stringify(tempClassPopupTimeouts)); } catch(e) {}
                            syncGlobalData({ classPopupTimeouts: tempClassPopupTimeouts });
                            setSaveSuccessToast(true);
                            setTimeout(() => setSaveSuccessToast(false), 3000);
                          }}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow cursor-pointer active:scale-95 transition-all"
                        >
                          <Save size={13} /> 개별 시간 즉시 동기화
                        </button>
                      </div>

                      <div className="flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-3 flex-1 min-w-[220px]">
                          <label className="text-xs text-emerald-300 font-bold whitespace-nowrap">
                            {editTargetGrade}-{editTargetClass}반 유지 시간
                          </label>
                          <input
                            type="range"
                            min="10"
                            max="300"
                            step="5"
                            value={tempClassPopupTimeouts[editTargetGrade + '-' + editTargetClass] !== undefined ? tempClassPopupTimeouts[editTargetGrade + '-' + editTargetClass] : adminPopupTimeout}
                            onChange={(e) => {
                              const val = parseInt(e.target.value);
                              const key = editTargetGrade + '-' + editTargetClass;
                              setTempClassPopupTimeouts(prev => ({ ...prev, [key]: val }));
                            }}
                            className="flex-1 accent-emerald-500 h-1.5 bg-emerald-900/40 rounded-lg appearance-none cursor-pointer"
                          />
                          <span className="text-xs font-mono text-emerald-300 w-11 text-right">
                            {(tempClassPopupTimeouts[editTargetGrade + '-' + editTargetClass] !== undefined ? tempClassPopupTimeouts[editTargetGrade + '-' + editTargetClass] : adminPopupTimeout)}초
                          </span>
                          {tempClassPopupTimeouts[editTargetGrade + '-' + editTargetClass] !== undefined && (
                            <button
                              type="button"
                              onClick={() => {
                                const key = editTargetGrade + '-' + editTargetClass;
                                const newMap = { ...tempClassPopupTimeouts };
                                delete newMap[key];
                                setTempClassPopupTimeouts(newMap);
                                setClassPopupTimeouts(newMap);
                                try { localStorage.setItem('class_popup_timeouts', JSON.stringify(newMap)); } catch(e) {}
                                syncGlobalData({ classPopupTimeouts: newMap });
                              }}
                              className="text-[10px] bg-rose-900/60 hover:bg-rose-800 text-rose-200 px-2 py-0.5 rounded border border-rose-700 whitespace-nowrap cursor-pointer"
                            >
                              복원
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1 flex-wrap">
                          {[15, 30, 60, 90, 120, 180].map(sec => {
                            const key = editTargetGrade + '-' + editTargetClass;
                            const curVal = tempClassPopupTimeouts[key] !== undefined ? tempClassPopupTimeouts[key] : adminPopupTimeout;
                            return (
                              <button
                                key={sec}
                                type="button"
                                onClick={() => {
                                  const newMap = { ...tempClassPopupTimeouts, [key]: sec };
                                  setTempClassPopupTimeouts(newMap);
                                }}
                                className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${curVal === sec ? 'bg-emerald-500 text-black font-black' : 'bg-white/5 text-slate-400 hover:text-white'}`}
                              >
                                {sec}초
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {Object.keys(tempClassPopupTimeouts).length > 0 && (
                        <div className="pt-2 border-t border-emerald-900/30 flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] text-slate-400 font-bold">개별 설정된 학급:</span>
                          {Object.entries(tempClassPopupTimeouts).map(([key, sec]) => {
                            const [g, c] = key.split('-');
                            return (
                              <div key={key} className="bg-emerald-950/70 border border-emerald-700/60 text-emerald-200 px-2 py-0.5 rounded-lg text-xs font-bold flex items-center gap-1.5">
                                <span>{g}-{c}반: <strong className="text-amber-400">{sec}초</strong></span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newMap = { ...tempClassPopupTimeouts };
                                    delete newMap[key];
                                    setTempClassPopupTimeouts(newMap);
                                    setClassPopupTimeouts(newMap);
                                    try { localStorage.setItem('class_popup_timeouts', JSON.stringify(newMap)); } catch(e) {}
                                    syncGlobalData({ classPopupTimeouts: newMap });
                                  }}
                                  className="text-rose-400 hover:text-rose-200 text-[10px] font-black cursor-pointer"
                                  title="삭제 (기본값으로 복원)"
                                >
                                  ✕
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 수업 시간 중 팝업 동작 설정 */}
                <div className="pt-4 border-t border-emerald-900/60 space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <label className="text-xs text-indigo-300 font-bold flex items-center gap-1.5">
                      <Bell size={14} className="text-amber-400" /> 수업 시간 중 알림 팝업 동작 제어 (대기열 관리)
                    </label>
                    <button
                      type="button"
                      onClick={() => handleToggleForcePopupDuringClass(!adminForcePopupDuringClass)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer active:scale-95 ${adminForcePopupDuringClass ? 'bg-amber-600 hover:bg-amber-500 text-white' : 'bg-emerald-700 hover:bg-emerald-600 text-white'}`}
                    >
                      <RefreshCw size={12} />
                      {adminForcePopupDuringClass ? '⚡ 강제 팝업 모드 켜짐 (대기열로 전환)' : '🛡️ 수업 보호 모드 켜짐 (강제로 전환)'}
                    </button>
                  </div>

                  <div className={`p-3.5 rounded-2xl border transition-all ${adminForcePopupDuringClass ? 'bg-amber-950/30 border-amber-500/50' : 'bg-[#111a15] border-emerald-900/60'}`}>
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        id="adminForcePopupToggle"
                        checked={adminForcePopupDuringClass}
                        onChange={(e) => handleToggleForcePopupDuringClass(e.target.checked)}
                        className="w-4 h-4 accent-amber-500 rounded cursor-pointer mt-0.5"
                      />
                      <div className="flex-1">
                        <label htmlFor="adminForcePopupToggle" className="text-xs font-bold text-white cursor-pointer flex items-center gap-2 flex-wrap">
                          수업 중에도 즉시 강제 팝업 허용
                          {adminForcePopupDuringClass ? (
                            <span className="text-[10px] bg-amber-500 text-black px-2 py-0.5 rounded-full font-black">⚡ 강제 팝업 활성화됨</span>
                          ) : (
                            <span className="text-[10px] bg-emerald-800 text-emerald-200 px-2 py-0.5 rounded-full font-bold">🛡️ 수업 보호: 대기열 보관 (기본값)</span>
                          )}
                        </label>
                        <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                          {adminForcePopupDuringClass ? (
                            <span className="text-amber-300 font-medium">
                              ⚠️ 1~7교시 수업 진행 중이라도 공지나 호출 전송 시 대기열에 들어가지 않고 <strong>즉시 소리와 함께 전체 팝업</strong>이 뜹니다.
                            </span>
                          ) : (
                            <span className="text-emerald-300/90 font-medium">
                              ✅ 1~7교시 수업 중에는 알림이 <strong>좌측 하단 예약 대기열에 보관</strong>되며, <strong>쉬는 시간이 되는 즉시 자동 팝업</strong>됩니다.
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 3. 학급별 학생 명렬 관리 */}
              <section className="bg-[#1c2e25] border border-indigo-500/40 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <h2 className="text-base font-bold text-indigo-300 flex items-center gap-2">👥 학급별 학생 명렬 관리</h2>
                  
                  <div className="relative">
                    <input 
                      type="file" 
                      accept=".csv, .txt" 
                      onChange={handleStudentCsvUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      title="전교생 통합 CSV 파일 업로드"
                    />
                    <div className="px-3.5 py-2 bg-emerald-800 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer">
                      <Upload size={14} /> 전교생 통합 CSV 업로드 (자동 분류 & 덮어쓰기)
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                  <div className="md:col-span-5 flex gap-2 p-2 bg-[#111a15] rounded-xl border border-emerald-900">
                    <select 
                      value={editTargetGrade}
                      onChange={e => setEditTargetGrade(Number(e.target.value))}
                      className="flex-1 bg-transparent text-white px-2 py-1 outline-none font-bold text-sm"
                    >
                      {Array.from({ length: schoolConfig.schoolLevel === 'elementary' ? 6 : 3 }, (_, i) => i + 1).map(g => <option key={g} value={g} className="bg-[#111a15]">{g}학년</option>)}
                    </select>
                    <select 
                      value={editTargetClass}
                      onChange={e => setEditTargetClass(Number(e.target.value))}
                      className="flex-1 bg-transparent text-white px-2 py-1 outline-none font-bold text-sm"
                    >
                      {Array.from({ length: adminGradeCounts[editTargetGrade as any] || 8 }, (_, i) => i + 1).map(c => <option key={c} value={c} className="bg-[#111a15]">{c}반</option>)}
                    </select>
                  </div>

                  <div className="md:col-span-7 flex gap-2">
                    <input 
                      type="text" 
                      value={newStudentNum}
                      onChange={e => setNewStudentNum(e.target.value)}
                      placeholder="번호"
                      className="w-16 px-3 py-2 bg-[#111a15] rounded-xl border border-emerald-900 text-sm text-white text-center outline-none"
                    />
                    <input 
                      type="text" 
                      value={newStudentNameOnly}
                      onChange={e => setNewStudentNameOnly(e.target.value)}
                      placeholder="학생 이름 입력 후 Enter (예: 홍길동)"
                      className="flex-1 px-3 py-2 bg-[#111a15] rounded-xl border border-emerald-900 text-sm text-white outline-none"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newStudentNameOnly.trim() && newStudentNum.trim()) {
                          const key = `${editTargetGrade}-${editTargetClass}`;
                          const newList = [...(tempClassRosters[key] || [])];
                          const numStr = newStudentNum.padStart(2, '0');
                          newList.push(`${numStr} ${newStudentNameOnly.trim()}`);
                          newList.sort();
                          setTempClassRosters({...tempClassRosters, [key]: newList});
                          setNewStudentNameOnly('');
                          setNewStudentNum(String(Number(newStudentNum) + 1));
                        }
                      }}
                    />
                    <button 
                      onClick={() => {
                        if(newStudentNameOnly.trim() && newStudentNum.trim()) {
                          const key = `${editTargetGrade}-${editTargetClass}`;
                          const newList = [...(tempClassRosters[key] || [])];
                          const numStr = newStudentNum.padStart(2, '0');
                          newList.push(`${numStr} ${newStudentNameOnly.trim()}`);
                          newList.sort();
                          setTempClassRosters({...tempClassRosters, [key]: newList});
                          setNewStudentNameOnly('');
                          setNewStudentNum(String(Number(newStudentNum) + 1));
                        }
                      }}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                    >
                      추가
                    </button>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-1.5 max-h-52 overflow-y-auto p-3 bg-[#111a15] rounded-2xl border border-emerald-900/60">
                  {(tempClassRosters[`${editTargetGrade}-${editTargetClass}`] || []).length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">등록된 학생 명렬이 없습니다. 위에서 학생을 추가하거나 CSV를 업로드해주세요.</p>
                  ) : (
                    (tempClassRosters[`${editTargetGrade}-${editTargetClass}`] || []).map((stu, i) => (
                      <div key={i} className="flex items-center bg-[#1a2e24] px-2.5 py-1 rounded-lg border border-emerald-800 text-xs font-medium">
                        <span>{stu}</span>
                        <button 
                          onClick={() => {
                            const newList = [...(tempClassRosters[`${editTargetGrade}-${editTargetClass}`] || [])];
                            newList.splice(i, 1);
                            setTempClassRosters({...tempClassRosters, [`${editTargetGrade}-${editTargetClass}`]: newList});
                          }}
                          className="ml-1.5 text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* 4. 리모컨 호출 메시지 프리셋 관리 */}
              <section className="bg-[#1e382b] border border-indigo-900 rounded-3xl p-6 shadow-xl relative z-10 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-base font-bold text-indigo-300 flex items-center gap-2">
                    <Edit3 size={16} /> 리모컨 호출 메시지 프리셋 관리
                  </h2>
                  <button 
                    onClick={() => setTempCustomCallPresets([...tempCustomCallPresets, '새 호출 메시지'])}
                    className="px-3 py-1.5 bg-indigo-900/50 hover:bg-indigo-800 border border-indigo-700/60 text-indigo-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    + 새 프리셋 추가
                  </button>
                </div>
                <div className="bg-[#111a15] border border-emerald-900 rounded-2xl p-4 space-y-3">
                  <p className="text-xs text-slate-400">
                    선생님들이 리모컨 모드에서 자주 사용하는 호출 메시지 목록을 수정하거나 추가할 수 있습니다.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {tempCustomCallPresets.map((preset, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-indigo-400 w-5 text-right">{idx + 1}.</span>
                        <input 
                          type="text"
                          value={preset}
                          onChange={(e) => {
                            const newPresets = [...tempCustomCallPresets];
                            newPresets[idx] = e.target.value;
                            setTempCustomCallPresets(newPresets);
                          }}
                          className="flex-1 min-w-0 bg-[#162d22] border border-emerald-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-indigo-400"
                          placeholder="메시지 입력 (예: 교무실로 오세요)"
                        />
                        <button 
                          onClick={() => {
                            const newPresets = tempCustomCallPresets.filter((_, i) => i !== idx);
                            setTempCustomCallPresets(newPresets);
                          }}
                          className="p-2 bg-rose-900/40 hover:bg-rose-900 text-rose-400 rounded-xl transition-colors shrink-0 cursor-pointer"
                          title="삭제"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>

            {/* ================= 우측 컬럼 (달력 선택, 일과시간 및 학급 시간표, 급식 식단 관리) ================= */}
            <div className="xl:col-span-6 space-y-6">
              
              {/* 1. 달력 데이터 선택 */}
              <section className="bg-[#1c2e25] border border-indigo-500/40 rounded-3xl p-6 shadow-xl flex items-center justify-between gap-6">
                <div className="flex-1 min-w-0 pr-4">
                  <h2 className="text-base font-bold text-indigo-300 flex items-center gap-2">🗓️ 달력 데이터 선택</h2>
                  <p className="text-xs text-slate-300 mt-1">
                    아래에서 요일을 선택하면 해당 요일의 <b>학기 고정 시간표</b>를 수정할 수 있습니다.
                  </p>
                  <p className="text-[11px] text-amber-300/80 mt-1 font-medium">
                    ※ (급식은 해당 특정 날짜로 저장됩니다.)
                  </p>
                </div>
                <AdminCalendarPicker 
                  value={adminDate}
                  onChange={setAdminDate}
                />
              </section>

              {/* 2. 일과 시간 및 학급 시간표 */}
              <section className="bg-[#1c2e25] border border-indigo-500/40 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-base font-bold text-indigo-300 flex items-center gap-2">⏰ 일과 시간 및 학급 시간표</h2>
                  <div className="flex items-center gap-2 bg-[#111a15] px-3 py-1.5 rounded-xl border border-emerald-900">
                    <span className="text-xs text-emerald-300 font-bold">편집 학급:</span>
                    <select 
                      value={editTargetGrade}
                      onChange={e => setEditTargetGrade(Number(e.target.value))}
                      className="bg-transparent text-white outline-none font-bold text-xs cursor-pointer"
                    >
                      {Array.from({ length: schoolConfig.schoolLevel === 'elementary' ? 6 : 3 }, (_, i) => i + 1).map(g => <option key={g} value={g} className="bg-[#111a15]">{g}학년</option>)}
                    </select>
                    <select 
                      value={editTargetClass}
                      onChange={e => setEditTargetClass(Number(e.target.value))}
                      className="bg-transparent text-white outline-none font-bold text-xs cursor-pointer"
                    >
                      {Array.from({ length: adminGradeCounts[editTargetGrade as any] || 8 }, (_, i) => i + 1).map(c => <option key={c} value={c} className="bg-[#111a15]">{c}반</option>)}
                    </select>
                  </div>
                </div>
                
                <div className="space-y-2.5">
                  <label className="text-xs text-amber-300 font-bold block">교시별 일과시간 설정 (학교 전체 공통)</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[1, 2, 3, 4, 5, 6, 7].map((p) => {
                      const sch = tempDailySchedule[p] || { startH: '09', startM: '00', endH: '10', endM: '00' };
                      return (
                        <div key={p} className="bg-[#111a15] px-4 py-3 rounded-xl border border-emerald-900 flex items-center justify-between gap-2 overflow-hidden">
                          <span className="text-xs font-bold text-emerald-400 shrink-0 w-12">{p}교시</span>
                          <div className="flex items-center gap-1.5 text-xs">
                            <select 
                              value={sch.startH}
                              onChange={(e) => setTempDailySchedule({...tempDailySchedule, [p]: {...sch, startH: e.target.value}})}
                              className="bg-[#162d22] text-white border border-emerald-800 rounded-lg px-1.5 py-1 outline-none cursor-pointer"
                            >
                              {hoursList.map(h => <option key={h} value={h} className="bg-[#111]">{h}</option>)}
                            </select>
                            <span className="text-slate-400 font-bold">:</span>
                            <select 
                              value={sch.startM}
                              onChange={(e) => setTempDailySchedule({...tempDailySchedule, [p]: {...sch, startM: e.target.value}})}
                              className="bg-[#162d22] text-white border border-emerald-800 rounded-lg px-1.5 py-1 outline-none cursor-pointer"
                            >
                              {minutesList.map(m => <option key={m} value={m} className="bg-[#111]">{m}</option>)}
                            </select>
                            <span className="text-emerald-500 font-bold mx-1">~</span>
                            <select 
                              value={sch.endH}
                              onChange={(e) => setTempDailySchedule({...tempDailySchedule, [p]: {...sch, endH: e.target.value}})}
                              className="bg-[#162d22] text-white border border-emerald-800 rounded-lg px-1.5 py-1 outline-none cursor-pointer"
                            >
                              {hoursList.map(h => <option key={h} value={h} className="bg-[#111]">{h}</option>)}
                            </select>
                            <span className="text-slate-400 font-bold">:</span>
                            <select 
                              value={sch.endM}
                              onChange={(e) => setTempDailySchedule({...tempDailySchedule, [p]: {...sch, endM: e.target.value}})}
                              className="bg-[#162d22] text-white border border-emerald-800 rounded-lg px-1.5 py-1 outline-none cursor-pointer"
                            >
                              {minutesList.map(m => <option key={m} value={m} className="bg-[#111]">{m}</option>)}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-emerald-900/40 space-y-4">
                  {/* 오늘 표시 요일 강제 변경 (특수 시간표 운영) */}
                  <div className="flex flex-col gap-2.5 p-3.5 bg-[#111a15] border border-amber-900/60 rounded-2xl">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <label className="text-xs text-amber-300 font-bold flex items-center gap-1.5 break-keep">
                        <Calendar size={14} className="shrink-0" /> 특수 시간표 운영 (오늘 다른 요일 시간표로 전자칠판 표시)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setAdminDisplayDayOverride('');
                          const realDay = String(new Date().getDay());
                          const defaultDay = (realDay >= '1' && realDay <= '5') ? realDay : '1';
                          setAdminTimetableDay(defaultDay);
                          const updated = { ...schoolConfig, displayDayOverride: '' };
                          setSchoolConfig(updated);
                          try { localStorage.setItem('school_config', JSON.stringify(updated)); } catch(e) {}
                          syncGlobalData({ schoolConfig: updated });
                        }}
                        className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap ${!adminDisplayDayOverride ? 'bg-emerald-600 text-white shadow' : 'bg-[#162d22] text-slate-400 hover:text-white border border-emerald-900/60'}`}
                      >
                        실제 오늘 요일 따름 (기본)
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {['1', '2', '3', '4', '5'].map((d) => {
                        const label = ['월', '화', '수', '목', '금'][Number(d) - 1];
                        const isSelected = adminDisplayDayOverride === d;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => {
                              setAdminDisplayDayOverride(d);
                              setAdminTimetableDay(d);
                              const updated = { ...schoolConfig, displayDayOverride: d };
                              setSchoolConfig(updated);
                              try { localStorage.setItem('school_config', JSON.stringify(updated)); } catch(e) {}
                              syncGlobalData({ schoolConfig: updated });
                            }}
                            className={`py-2 px-2 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap text-center ${isSelected ? 'bg-amber-600 text-white shadow' : 'bg-[#162d22] text-slate-400 hover:text-white'}`}
                          >
                            오늘 {label}요일로 고정
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs text-amber-300 font-bold block">학급 고정 시간표 요일 선택 ({editTargetGrade}학년 {editTargetClass}반)</label>
                    <div className="flex gap-1.5 p-1 bg-[#0b1410] rounded-xl border border-emerald-900/60">
                      {['1', '2', '3', '4', '5'].map((d) => {
                        const label = ['월요일', '화요일', '수요일', '목요일', '금요일'][Number(d) - 1];
                        const isSelected = adminTimetableDay === d;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setAdminTimetableDay(d)}
                            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${isSelected ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-emerald-900/40'}`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  
                  <div className="bg-[#111a15] border border-emerald-900 rounded-2xl p-4 flex flex-col gap-3.5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <span className="text-xs font-bold text-emerald-200">엑셀/이미지/압핀 파일 자동 인식 (amc42.dat · 엑셀)</span>
                        <div className="relative">
                          <input 
                            type="file" 
                            accept="image/*, .csv, .txt, .pdf, .xls, .xlsx, .dat, .cfg, .afn, .arm" 
                            onChange={handleTimetableImageUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            title="시간표 파일 또는 압핀 폴더 파일(amc42.dat, amc42.cfg) 선택"
                          />
                          <div className="px-3 py-2.5 bg-emerald-800 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-colors w-full border border-emerald-600">
                            {isNeisLoading ? <Loader2 size={15} className="animate-spin" /> : <ImageIcon size={15} />}
                            <span className="truncate">{timetableFileName || '압핀(amc42.dat/.cfg) · 엑셀(.xls) · 이미지 업로드'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <span className="text-xs font-bold text-amber-300">나이스(NEIS) 공공데이터 연동</span>
                        <button
                          onClick={() => handleNeisFetch('timetable')}
                          disabled={isNeisLoading || !adminNeisApiKey || !adminSchoolCode || !adminEduCode}
                          className="w-full px-3 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {isNeisLoading ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
                          NEIS 서버에서 현재 학급 시간표 추출
                        </button>
                      </div>
                    </div>

                    {/* ⚡ 압핀(amc42.dat) 무인 자동 동기화 패널 (매일 수동 업로드 불필요) */}
                    <div className="p-3.5 bg-[#0c1812] border border-emerald-700/60 rounded-2xl flex flex-col gap-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-emerald-300">
                            ⚡ 압핀(amc42.dat) 실시간 자동 동기화 (매일 수동 업로드 불필요!)
                          </span>
                          {appinAutoWatchActive && (
                            <span className="px-2 py-0.5 bg-emerald-500/20 border border-emerald-400 text-emerald-300 rounded-md text-[10px] font-black animate-pulse">
                              ● 실시간 감시 작동 중
                            </span>
                          )}
                        </div>
                        {appinAutoWatchInfo && (
                          <span className="text-[11px] text-amber-300 font-bold">{appinAutoWatchInfo}</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        압핀이 설치된 PC에서 아래 <b>[1. 실시간 파일 감시 켜기]</b>로 <code className="text-amber-300">C:\Program Files (x86)\압핀시간표\amc42.dat</code> 파일을 한 번만 연결해 두면, 압핀에서 시간표를 수정·저장할 때마다 <b>10초 이내에 자동으로 감지하여 전교 칠판에 즉시 반영</b>합니다. (브라우저를 켜두지 않으려면 <b>[2. 윈도우 무인 자동 동기화기(.bat)]</b>를 다운로드해 실행해 두세요.)
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={handleConnectAppinAutoWatch}
                          className={`px-3 py-2.5 rounded-xl font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                            appinAutoWatchActive
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-300'
                              : 'bg-teal-700 hover:bg-teal-600 text-white border-teal-500'
                          }`}
                        >
                          <RefreshCw size={14} className={appinAutoWatchActive ? 'animate-spin' : ''} />
                          {appinAutoWatchActive ? '실시간 자동 감시 중 (다른 파일로 변경)' : '1. 압핀 파일(amc42.dat) 실시간 자동 감시 켜기'}
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadAppinWatcherBat}
                          className="px-3 py-2.5 bg-indigo-700 hover:bg-indigo-600 text-white border border-indigo-500 rounded-xl font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <FileText size={14} />
                          2. 윈도우 무인 자동 동기화기(.bat) 다운로드
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 pt-3 border-t border-emerald-900/40">
                      <span className="text-xs font-bold text-emerald-200">내부망 서버 직접 연동 (URL/IP)</span>
                      <div className="flex gap-2">
                        <div className="flex-1 flex flex-col gap-1">
                          <input
                            type="text"
                            value={adminAppinServerUrl}
                            onChange={e => setAdminAppinServerUrl(e.target.value)}
                            placeholder="예: 192.168.1.100/1053"
                            className={`w-full px-3 py-2 bg-black/40 text-white rounded-xl border text-xs outline-none transition-colors ${!isAppinUrlValid ? 'border-rose-500 focus:border-rose-400' : 'border-emerald-800 focus:border-emerald-500'}`}
                          />
                          {!isAppinUrlValid && <p className="text-[10px] text-rose-400">올바른 IP/포트 또는 URL 형식이 아닙니다.</p>}
                        </div>
                        <button
                          onClick={handleFetchAppinServer}
                          disabled={isNeisLoading || !adminAppinServerUrl}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {isNeisLoading ? "접속 중..." : "서버에서 추출"}
                        </button>
                      </div>
                    </div>

                    {/* 압핀 amc42.dat / amc42.cfg 해독 결과 및 프리뷰 창 */}
                    {(appinDatStatus || appinDatPreview) && (
                      <div className="p-3.5 bg-[#0b1410] border border-amber-500/50 rounded-2xl space-y-2.5 animate-fade-in">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-black text-amber-300">
                            {appinDatStatus?.message || '📂 압핀 파일 해독 결과'}
                          </span>
                          <div className="flex items-center gap-2">
                            {appinDatPreview && (
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(appinDatPreview);
                                  setAppinDatStatus({ type: 'success', message: '📋 해독된 텍스트와 헤더 정보가 클립보드에 복사되었습니다! 채팅창에 붙여넣어 주시면 완벽한 전용 파서를 만들어 드립니다.' });
                                }}
                                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-black rounded-lg text-[11px] font-black cursor-pointer"
                              >
                                📋 해독 데이터 복사하기
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => { setAppinDatStatus(null); setAppinDatPreview(''); }}
                              className="text-slate-400 hover:text-white cursor-pointer"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                        {appinDatPreview && (
                          <textarea
                            readOnly
                            value={appinDatPreview}
                            className="w-full h-36 p-2.5 bg-black/60 border border-emerald-900 rounded-xl text-[11px] font-mono text-emerald-200 resize-y outline-none"
                          />
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-emerald-900/40">
                      {[1, 2, 3, 4, 5, 6, 7].map((p) => {
                        const currentMap = tempClassTimetables[`${editTargetGrade}-${editTargetClass}`] || {};
                        const currentDayObj = currentMap[adminTimetableDay] || {};
                        return (
                          <div key={p} className="flex flex-col gap-1">
                            <span className="text-[11px] text-center text-emerald-400 font-bold">{p}교시</span>
                            <input 
                              type="text" 
                              value={currentDayObj[p] || ''}
                              title={currentDayObj[p] || ''}
                              onChange={(e) => {
                                const newMap = { ...currentMap };
                                newMap[adminTimetableDay] = { ...currentDayObj, [p]: e.target.value };
                                setTempClassTimetables({ ...tempClassTimetables, [`${editTargetGrade}-${editTargetClass}`]: newMap });
                              }}
                              className="w-full text-center px-2.5 py-2.5 bg-[#162d22] border border-emerald-800 rounded-xl text-xs font-bold text-white focus:border-amber-400 outline-none"
                              placeholder="과목 입력"
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* [현재 학급 적용 확인] 및 [전체 반 일괄 변경 복사] 버튼 그룹 */}
                    <div className="flex gap-2.5 pt-2 border-t border-emerald-900/40">
                      <button
                        type="button"
                        onClick={() => {
                          const dayLabel = ['월요일', '화요일', '수요일', '목요일', '금요일'][Number(adminTimetableDay) - 1];
                          const currentMap = tempClassTimetables[`${editTargetGrade}-${editTargetClass}`] || {};
                          const currentDayObj = currentMap[adminTimetableDay] || {};
                          
                          const subjects = [1,2,3,4,5,6,7].map(p => currentDayObj[p] || '-').join(', ');
                          
                          alert(`✅ [설정 확인]\n\n현재 학급(${editTargetGrade}학년 ${editTargetClass}반)의 ${dayLabel} 시간표가 임시 등록되었습니다.\n[과목 목록]: ${subjects}\n\n최종 저장을 원하시면 화면 하단에 있는 [설정 저장하기] 버튼을 꼭 눌러주세요.`);
                        }}
                        className="flex-1 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 border border-emerald-500 cursor-pointer"
                      >
                        <CheckCircle2 size={14} /> 현재 학급 시간표 확인
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => {
                          const dayLabel = ['월요일', '화요일', '수요일', '목요일', '금요일'][Number(adminTimetableDay) - 1];
                          const currentMap = tempClassTimetables[`${editTargetGrade}-${editTargetClass}`] || {};
                          const currentDayObj = currentMap[adminTimetableDay] || {};
                          
                          const subjects = [1,2,3,4,5,6,7].map(p => currentDayObj[p] || '-').join(', ');
                          
                          const isConfirmed = window.confirm(
                            `⚠️ [경고: 전체 학급 시간표 일괄 덮어쓰기]\n\n정말로 현재 학급(${editTargetGrade}-${editTargetClass}반)의 ${dayLabel} 시간표\n[ ${subjects} ]\n를 전교 모든 학년의 모든 반 시간표로 일괄 복사해 적용하시겠습니까?\n\n※ 이 작업은 임시 일괄 대입이며, 하단의 [설정 저장하기] 버튼을 눌러야 최종 저장됩니다.`
                          );
                          
                          if (isConfirmed) {
                            const newTimetables = { ...tempClassTimetables };
                            const maxGrade = schoolConfig.schoolLevel === 'elementary' ? 6 : 3;
                            
                            for (let g = 1; g <= maxGrade; g++) {
                              const classCount = schoolConfig.gradeCounts[g] || 8;
                              for (let c = 1; c <= classCount; c++) {
                                const targetKey = `${g}-${c}`;
                                if (!newTimetables[targetKey]) {
                                  newTimetables[targetKey] = {};
                                }
                                newTimetables[targetKey][adminTimetableDay] = { ...currentDayObj };
                              }
                            }
                            
                            setTempClassTimetables(newTimetables);
                            alert(`📡 전교 모든 학급의 ${dayLabel} 시간표가 현재 과목으로 임시 덮어씌워졌습니다!\n\n최종 반영을 위해 하단의 [설정 저장하기] 버튼을 클릭해 주세요.`);
                          }
                        }}
                        className="flex-1 px-4 py-2.5 bg-indigo-700 hover:bg-indigo-600 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 border border-indigo-500 cursor-pointer"
                      >
                        <Layers size={14} /> 전체 학급 시간표에 동일 적용
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* 3. 급식 식단 관리 */}
              <section className="bg-[#1c2e25] border border-indigo-500/40 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-base font-bold text-indigo-300 flex items-center gap-2">🍽️ 급식 식단 관리 ({adminDate})</h2>
                  <button
                    type="button"
                    onClick={() => setShowRiroPasteBox(prev => !prev)}
                    className="px-3 py-1.5 bg-indigo-900/60 hover:bg-indigo-800 text-indigo-200 border border-indigo-600/50 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5"
                  >
                    <FileText size={13} /> {showRiroPasteBox ? '텍스트 붙여넣기 닫기' : '📋 리로스쿨 식단 텍스트 복사·붙여넣기'}
                  </button>
                </div>
                
                <div className="bg-[#111a15] border border-emerald-900 rounded-2xl p-4 flex flex-col gap-3.5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="relative">
                      <input 
                        type="file" 
                        accept="image/*, .pdf" 
                        onChange={handleMealFileupload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        title="급식표 파일 선택"
                      />
                      <div className="px-3 py-2.5 bg-emerald-800 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-colors w-full border border-emerald-600">
                        {isNeisLoading ? <Loader2 size={15} className="animate-spin" /> : <Utensils size={15} />}
                        <span className="truncate">{mealFileName || '월간 급식표 이미지/PDF 업로드 (한달 자동 채우기)'}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleNeisFetch('meal')}
                      disabled={isNeisLoading || !adminNeisApiKey || !adminSchoolCode || !adminEduCode}
                      className="w-full px-3 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isNeisLoading ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
                      나이스(NEIS)에서 이번 달 급식 전체 추출
                    </button>
                  </div>

                  {/* 리로스쿨(RiroSchool) 식단 직접 연동 */}
                  <div className="pt-3 border-t border-emerald-900/40 space-y-2.5">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                        🌐 리로스쿨(RiroSchool) 월간 식단 연동
                      </span>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] text-amber-300 font-bold px-2.5 py-1 rounded-lg bg-black/40 border border-amber-500/30">
                          {(() => {
                            const meta = getRiroUrlMeta(adminRiroUrl);
                            const modeLabel = riroTargetMealType === 'lunch' ? '☀️ 현재 저장 대상: 중식(점심)' : '🌙 현재 저장 대상: 석식(저녁)';
                            return `🎯 기준월: ${meta.targetYear}년 ${Number(meta.targetMonth)}월 · ${modeLabel}`;
                          })()}
                        </span>
                        <button
                          type="button"
                          onClick={handleSwapMonthMeals}
                          className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[11px] font-black shadow transition-colors cursor-pointer flex items-center gap-1"
                          title="방금 붙여넣은 중식이 석식 칸에 들어갔을 때 클릭하면 이번 달 중식과 석식 위치를 1초 만에 맞바꿉니다"
                        >
                          🔄 이번 달 중식 ↔ 석식 위치 맞바꾸기
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={adminRiroUrl}
                        onChange={e => setAdminRiroUrl(e.target.value)}
                        placeholder="리로스쿨 식단 URL (예: https://sajikg.riroschool.kr/meal_schedule.php?db=2303&action=month...)"
                        className="md:col-span-5 px-3 py-2 bg-black/40 text-white rounded-xl border border-emerald-800 focus:border-emerald-500 text-xs outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleFetchRiroMeal}
                        disabled={isNeisLoading}
                        className="md:col-span-3 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        {isNeisLoading ? '⏳ 불러오는 중...' : '⚡ 링크 바로 불러오기'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          let base = adminRiroUrl.trim() || 'https://sajikg.riroschool.kr/meal_schedule.php?db=2303&action=month';
                          if (!base.startsWith('http')) base = 'https://' + base;
                          if (base.includes('meal_code=')) {
                            base = base.replace(/meal_code=[^&]+/, 'meal_code=%EC%A4%91%EC%8B%9D');
                          } else {
                            base += (base.includes('?') ? '&' : '?') + 'meal_code=%EC%A4%91%EC%8B%9D';
                          }
                          setAdminRiroUrl(base);
                          setRiroTargetMealType('lunch');
                          setShowRiroPasteBox(true);
                          window.open(base, '_blank', 'noopener,noreferrer');
                        }}
                        className="md:col-span-2 px-2 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        ☀️ 중식 열기
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          let base = adminRiroUrl.trim() || 'https://sajikg.riroschool.kr/meal_schedule.php?db=2303&action=month';
                          if (!base.startsWith('http')) base = 'https://' + base;
                          if (base.includes('meal_code=')) {
                            base = base.replace(/meal_code=[^&]+/, 'meal_code=%EC%84%9D%EC%8B%9D');
                          } else {
                            base += (base.includes('?') ? '&' : '?') + 'meal_code=%EC%84%9D%EC%8B%9D';
                          }
                          setAdminRiroUrl(base);
                          setRiroTargetMealType('dinner');
                          setShowRiroPasteBox(true);
                          window.open(base, '_blank', 'noopener,noreferrer');
                        }}
                        className="md:col-span-2 px-2 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        🌙 석식 열기
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      💡 주소창에 <code>meal_code=석식</code>이 적혀 있어도 걱정하지 마세요! 아래에서 <strong>[☀️ 중식(점심)으로 등록]</strong> 또는 <strong>[🌙 석식(저녁)으로 등록]</strong>을 직접 선택해 정확히 넣을 수 있습니다.
                    </p>
                  </div>

                  {/* 상태 알림 배너 (iframe alert 차단 완벽 대응) */}
                  {riroStatus && (
                    <div className={`p-3.5 rounded-2xl border text-xs font-bold leading-relaxed flex items-center justify-between gap-3 flex-wrap animate-fade-in ${
                      riroStatus.type === 'success' ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-200' :
                      riroStatus.type === 'warning' ? 'bg-amber-950/80 border-amber-500/60 text-amber-200' :
                      riroStatus.type === 'error' ? 'bg-rose-950/80 border-rose-500/60 text-rose-200' :
                      'bg-indigo-950/80 border-indigo-500/60 text-indigo-200'
                    }`}>
                      <span className="break-keep flex-1">{riroStatus.message}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleSwapMonthMeals}
                          className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-black rounded-lg text-[11px] font-black shadow cursor-pointer whitespace-nowrap"
                        >
                          🔄 중식↔석식 맞바꾸기
                        </button>
                        <button
                          type="button"
                          onClick={() => setRiroStatus(null)}
                          className="text-white/60 hover:text-white shrink-0 cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 리로스쿨 식단 텍스트 복사 붙여넣기 박스 */}
                  {(showRiroPasteBox || adminRiroUrl.trim()) && (
                    <div className="p-4 bg-[#162d22]/90 border-2 border-indigo-500/60 rounded-2xl space-y-3 animate-fade-in">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="space-y-1">
                          <span className="text-xs font-black text-indigo-200 block">
                            ⚡ 2단계: 복사한 리로스쿨 식단표 붙여넣기 (중식 / 석식 선택 가능!)
                          </span>
                          <div className="flex items-center gap-2 flex-wrap pt-0.5">
                            <span className="text-[11px] text-slate-300 font-bold">붙여넣기(Ctrl+V) 시 자동 저장할 위치:</span>
                            <button
                              type="button"
                              onClick={() => setRiroTargetMealType('lunch')}
                              className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                riroTargetMealType === 'lunch'
                                  ? 'bg-amber-500 text-black ring-2 ring-amber-300 shadow-md'
                                  : 'bg-black/40 text-slate-400 hover:text-white border border-white/10'
                              }`}
                            >
                              ☀️ 중식(점심) 모드 {riroTargetMealType === 'lunch' ? '✓' : ''}
                            </button>
                            <button
                              type="button"
                              onClick={() => setRiroTargetMealType('dinner')}
                              className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                riroTargetMealType === 'dinner'
                                  ? 'bg-indigo-500 text-white ring-2 ring-indigo-300 shadow-md'
                                  : 'bg-black/40 text-slate-400 hover:text-white border border-white/10'
                              }`}
                            >
                              🌙 석식(저녁) 모드 {riroTargetMealType === 'dinner' ? '✓' : ''}
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleParseRiroText(undefined, 'lunch')}
                            disabled={isNeisLoading || !riroPasteText.trim()}
                            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-xl text-xs font-black shadow cursor-pointer flex items-center gap-1.5"
                          >
                            {isNeisLoading ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                            ☀️ 붙여넣은 식단 [중식]으로 등록
                          </button>
                          <button
                            type="button"
                            onClick={() => handleParseRiroText(undefined, 'dinner')}
                            disabled={isNeisLoading || !riroPasteText.trim()}
                            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-black shadow cursor-pointer flex items-center gap-1.5"
                          >
                            {isNeisLoading ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                            🌙 붙여넣은 식단 [석식]으로 등록
                          </button>
                        </div>
                      </div>
                      <textarea
                        value={riroPasteText}
                        onChange={e => setRiroPasteText(e.target.value)}
                        onPaste={e => {
                          const pasted = e.clipboardData?.getData('text');
                          if (pasted && pasted.trim().length > 20) {
                            e.preventDefault();
                            setRiroPasteText(pasted);
                            setTimeout(() => handleParseRiroText(pasted, riroTargetMealType), 50);
                          }
                        }}
                        placeholder={`여기를 클릭하고 Ctrl + V (붙여넣기) 하세요! 현재 선택된 [${riroTargetMealType === 'lunch' ? '☀️ 중식(점심)' : '🌙 석식(저녁)'}] 칸으로 1일~말일 식단이 즉시 자동 입력됩니다.`}
                        className="w-full h-24 p-3 bg-[#0d1813] border border-emerald-700 rounded-xl text-xs text-white resize-none outline-none focus:border-amber-400"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-emerald-900/40">
                    <span className="text-xs font-bold text-slate-300">
                      📅 선택된 날짜({adminDate}) 식단 확인 및 직접 수정
                    </span>
                    <button
                      type="button"
                      onClick={handleSwapMonthMeals}
                      className="px-3 py-1 bg-emerald-800/80 hover:bg-emerald-700 text-amber-200 border border-amber-500/40 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      🔄 방금 석식으로 들어간 이번 달 식단 ➔ 중식으로 일괄 이동 (중식↔석식 맞바꾸기)
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs text-amber-300 font-bold block">{adminDate} 중식 (점심)</label>
                      <textarea 
                        value={Array.isArray((tempMeals[adminDateKey] || {}).lunch) ? (tempMeals[adminDateKey] || {}).lunch.join('\n') : ((tempMeals[adminDateKey] || {}).lunch || '')}
                        onChange={(e) => {
                          const dayMeals = tempMeals[adminDateKey] || { lunch: [], dinner: [] };
                          setTempMeals({ ...tempMeals, [adminDateKey]: { ...dayMeals, lunch: e.target.value.split('\n') } });
                        }}
                        className="w-full h-28 p-3 bg-[#162d22] border border-emerald-800 rounded-xl text-xs text-white resize-none outline-none focus:border-amber-400"
                        placeholder="예: 기장밥&#10;미역국&#10;불고기&#10;배추김치"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-amber-300 font-bold block">{adminDate} 석식 (저녁)</label>
                      <textarea 
                        value={Array.isArray((tempMeals[adminDateKey] || {}).dinner) ? (tempMeals[adminDateKey] || {}).dinner.join('\n') : ((tempMeals[adminDateKey] || {}).dinner || '')}
                        onChange={(e) => {
                          const dayMeals = tempMeals[adminDateKey] || { lunch: [], dinner: [] };
                          setTempMeals({ ...tempMeals, [adminDateKey]: { ...dayMeals, dinner: e.target.value.split('\n') } });
                        }}
                        className="w-full h-28 p-3 bg-[#162d22] border border-emerald-800 rounded-xl text-xs text-white resize-none outline-none focus:border-amber-400"
                        placeholder="해당 없음"
                      />
                    </div>
                  </div>
                </div>
              </section>

            </div>
          </div>

          {/* 하단 전체 저장 및 초기화 액션 바 */}
          <div className="flex items-center justify-between flex-wrap gap-4 pt-6 mt-6 border-t border-emerald-900/50">
            <button 
              onClick={() => {
                if (window.confirm('정말 모든 데이터를 초기화하시겠습니까? (복구 불가)')) {
                  localStorage.clear();
                  window.location.reload();
                }
              }} 
              className="px-6 py-3.5 bg-rose-900/60 hover:bg-rose-800 text-rose-300 rounded-2xl text-xs font-bold cursor-pointer transition-colors border border-rose-800"
            >
              🧹 용량 초과 오류 해결 (초기화)
            </button>
            <div className="flex items-center gap-4 flex-wrap">
              {!isConfigValid && (
                <div className="text-rose-400 text-xs font-bold bg-rose-900/30 px-3 py-2 rounded-lg border border-rose-800 text-right">
                  {warningMessages.map((msg, i) => <div key={i}>• {msg}</div>)}
                </div>
              )}
              <button onClick={handleSaveClick} style={{ WebkitAppRegion: "no-drag" } as any} 
                disabled={!isConfigValid}
                className={`px-8 py-3.5 rounded-2xl text-sm font-bold shadow-lg transition-colors ${isConfigValid ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer' : 'bg-slate-700 text-slate-400 cursor-not-allowed'}`}
              >
                설정 저장 및 달력 동기화
              </button>
            </div>
          </div>

        </main>
        
        {saveSuccessToast && (
          <div className="fixed bottom-10 left-1/2 -translate-x-1/2 p-4 px-6 bg-emerald-900/95 border border-emerald-500 text-emerald-100 rounded-2xl text-sm font-bold flex items-center gap-3 animate-fade-in shadow-2xl z-50">
            <CheckCircle2 size={20} className="text-emerald-400 shrink-0" />
            <span>설정이 성공적으로 저장되었습니다!</span>
          </div>
        )}
      </div>
    );
  }
  if (isExited) {
    return (
      <div className="h-screen w-full bg-gradient-to-br from-[#0c1824] via-[#102a45] to-[#0a192f] text-slate-200 flex flex-col justify-between p-8 select-none relative overflow-hidden">
        {/* Desktop simulation background with subtle grid and icons */}
        <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none"></div>

        {/* Top bar */}
        <div className="flex items-center justify-between z-10">
          <div className="flex items-center gap-3 bg-black/40 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10">
            <span className="h-3 w-3 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-xs font-bold text-slate-300">
              {schoolConfig.schoolName} {schoolConfig.currentGrade}학년 {schoolConfig.currentClass}반
            </span>
            <span className="text-xs text-slate-400">|</span>
            <span className="text-xs font-mono text-emerald-400 font-bold">{timeString}</span>
          </div>

          <div className="flex items-center gap-2">
            {pendingAnnouncements.length > 0 && (
              <button 
                onClick={() => setIsExited(false)}
                className="px-3.5 py-2 bg-rose-600/90 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow-md animate-bounce flex items-center gap-1.5 cursor-pointer"
                title="쉬는 시간 예약 알림 확인하기"
              >
                <Bell size={13} />
                예약 대기열 ({pendingAnnouncements.length}건 대기중)
              </button>
            )}
            <button
              onClick={() => {
                // Trigger test popup in desktop mode
                setAnnouncement("🔔 [테스트] 교무실에서 전달사항이 도착했습니다.\n바탕화면 모드에서 자동으로 팝업이 호출되었습니다!");
                setIsPopupOpen(true);
                setIsExited(false);
                playNeonAlertSound();
                speakAnnouncementText("안내 말씀 드립니다. 바탕화면 모드에서 자동으로 팝업이 호출되었습니다.");
              }}
              className="px-4 py-2 bg-amber-600/80 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow cursor-pointer flex items-center gap-1.5"
            >
              <Bell size={14} />
              테스트 알림 호출
            </button>
            <button 
              onClick={() => setIsExited(false)}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] cursor-pointer flex items-center gap-2"
            >
              <Maximize size={15} />
              알림판 전체화면 복원
            </button>
          </div>
        </div>

        {/* Center message */}
        <div className="flex flex-col items-center justify-center text-center space-y-4 z-10 my-auto">
          <div className="w-20 h-20 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md flex items-center justify-center text-4xl shadow-2xl">
            🖥️
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">교실 바탕화면 / 판서 모드 실행 중</h2>
          <p className="text-sm text-slate-400 max-w-md leading-relaxed break-keep">
            현재 알림판이 바탕화면 모드로 전환되었습니다. 선생님들의 수업 및 판서 작업을 방해하지 않으며, <strong className="text-emerald-400">새로운 공지나 호출이 오면 소리와 함께 화면이 즉시 자동으로 팝업</strong>됩니다.
          </p>
          <div className="text-xs text-slate-500 font-mono bg-black/30 px-4 py-2 rounded-xl border border-white/5 mt-2">
            ※ .exe 교실 앱 실행 시에는 이 화면 대신 윈도우 실제 바탕화면으로 즉시 최소화/숨김 처리됩니다.
          </div>
        </div>

        {/* Bottom bar simulation */}
        <div className="flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-4 z-10">
          <div className="flex items-center gap-2 font-mono">
            <span className="text-slate-500">상태:</span>
            <span className="text-emerald-400 font-bold">백그라운드 알림 대기중</span>
          </div>
          <button 
            onClick={() => setIsExited(false)}
            className="text-slate-400 hover:text-white underline cursor-pointer text-xs"
          >
            전자칠판 알림판 화면으로 돌아가기 →
          </button>
        </div>
      </div>
    );
  }

  const renderMealList = (mealData: any) => {
    if (!mealData) return null;
    if (Array.isArray(mealData)) {
      return mealData.map((item, i) => <div key={i}>{item}</div>);
    }
    if (typeof mealData === 'string') {
      return mealData.split('\n').map((item, i) => <div key={i}>{item}</div>);
    }
    return String(mealData);
  };

  const parsedCall = (() => {
    if (!announcement || !announcement.includes('[대상:')) return null;
    
    const targetMatch = announcement.match(/\[대상:\s*(.*?)\]/);
    const locationMatch = announcement.match(/\n장소:\s*(.*?)(?=\n\(|$)/);
    const teacherMatch = announcement.match(/\n\((.*?)\s*선생님 호출\)$/);
    
    if (targetMatch && locationMatch) {
      const rawTarget = targetMatch[1];
      const filteredList = extractClassFilteredStudents(
        rawTarget,
        schoolConfig.currentGrade,
        schoolConfig.currentClass,
        classRosters
      );
      const target =
        filteredList === 'ALL_CLASS'
          ? '학급 전체'
          : Array.isArray(filteredList) && filteredList.length > 0
          ? filteredList.join(', ')
          : rawTarget;

      const location = locationMatch[1];
      const teacher = teacherMatch ? teacherMatch[1] : '';
      
      const msgMatch = announcement.match(/호출 내용:\s*([\s\S]*?)\n장소:/);
      const message = msgMatch ? msgMatch[1] : '';
      
      return { target, message, location, teacher };
    }
    
    return null;
  })();


  const th = (() => {
    let t = schoolConfig.classroomTheme || 'default';
    if (t === 'auto') {
      const currentH = currentTime.getHours();
      t = (currentH >= 18 || currentH < 6) ? 'dark' : 'default';
    }

    if (t === 'light') {
      return {
        mainBg: 'bg-slate-50', mainBorder: 'border-slate-300', textMain: 'text-slate-800',
        headerBg: 'bg-white', headerBorder: 'border-slate-200', 
        homeBtn: 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300',
        schoolName: 'text-blue-600',
        title: 'text-slate-800',
        timeText: 'text-slate-800', dateText: 'text-blue-600',
        sectionBg: 'bg-white', sectionBorder: 'border-slate-200 shadow-md',
        sectionIcon: 'text-blue-500', sectionTitle: 'text-blue-700',
        tableHeader: 'bg-slate-100 border-slate-200 text-slate-700',
        tableRow: 'border-slate-200 text-slate-800',
        tableRowHover: 'hover:bg-slate-50',
        periodText: 'text-slate-500', subjectText: 'text-slate-900',
        mealBoxBg: 'bg-slate-50', mealBoxBorder: 'border-slate-200',
        mealTitle: 'text-slate-700', mealText: 'text-slate-600',
      };
    } else if (t === 'dark') {
      return {
        mainBg: 'bg-[#0a0a0a]', mainBorder: 'border-[#1a1a1a]', textMain: 'text-white',
        headerBg: 'bg-[#111]', headerBorder: 'border-[#222]', 
        homeBtn: 'bg-[#222] hover:bg-[#333] text-slate-300 border-[#333]',
        schoolName: 'text-slate-400',
        title: 'text-white',
        timeText: 'text-slate-100', dateText: 'text-slate-400',
        sectionBg: 'bg-[#111]', sectionBorder: 'border-[#222]',
        sectionIcon: 'text-slate-300', sectionTitle: 'text-slate-300',
        tableHeader: 'bg-[#1a1a1a] border-[#222] text-slate-300',
        tableRow: 'border-[#222] text-slate-300',
        tableRowHover: 'hover:bg-[#1a1a1a]',
        periodText: 'text-slate-500', subjectText: 'text-slate-100',
        mealBoxBg: 'bg-[#151515]', mealBoxBorder: 'border-[#222]',
        mealTitle: 'text-slate-400', mealText: 'text-slate-300',
      };
    } else {
      return {
        mainBg: 'bg-[#1e382b]', mainBorder: 'border-[#2b4c3b]', textMain: 'text-white',
        headerBg: 'bg-[#162d22]/60', headerBorder: 'border-emerald-900/60', 
        homeBtn: 'bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border-emerald-800',
        schoolName: 'text-emerald-400',
        title: 'text-white',
        timeText: 'text-emerald-50', dateText: 'text-emerald-400',
        sectionBg: 'bg-[#162d22]/40', sectionBorder: 'border-emerald-900/40 shadow-sm',
        sectionIcon: 'text-emerald-400', sectionTitle: 'text-emerald-300',
        tableHeader: 'bg-[#112017] border-emerald-900 text-emerald-200',
        tableRow: 'border-emerald-900/50 text-emerald-100',
        tableRowHover: 'hover:bg-[#112017]/50',
        periodText: 'text-emerald-600', subjectText: 'text-white',
        mealBoxBg: 'bg-[#162d22]/80', mealBoxBorder: 'border-emerald-900/60',
        mealTitle: 'text-emerald-400', mealText: 'text-emerald-200',
      };
    }
  })();

  return (
    <div 
      className={`font-sans flex flex-col select-none overflow-hidden relative shadow-2xl border-4 box-border transition-colors duration-1000 ${th.mainBg} ${th.textMain} ${th.mainBorder}`}
      style={{ 
        WebkitAppRegion: 'drag',
        width: `${100 / calculatedZoom}%`,
        height: `${100 / calculatedZoom}%`,
        transform: `scale(${calculatedZoom})`,
        transformOrigin: 'top left',
      } as any}
    >
      
      <header className={`h-16 px-6 flex items-center justify-between border-b shrink-0 transition-colors duration-1000 ${th.headerBg} ${th.headerBorder}`}>
        <div className="flex items-center gap-4">
          {appEnvMode !== 'class' && (
          <button 
            onClick={handleGoHome} 
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${th.homeBtn}`} 
            title="홈 화면으로 이동 및 고정 설정 해제"
            style={{ WebkitAppRegion: 'no-drag' } as any}
          >
            🏠 홈 (고정 해제)
          </button>
          )}
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-medium tracking-wider ${th.schoolName}`}>{schoolConfig.schoolName}</span>
              <span className="text-[10px] font-mono text-emerald-400/80 bg-black/40 px-1.5 py-0.2 rounded border border-white/10 font-bold">{APP_VERSION}</span>{renderUpdateBadge()}
            </div>
            <div className="flex items-center gap-3">
              <h1 className={`text-2xl font-black tracking-tight drop-shadow-md ${th.title}`}>
                {schoolConfig.currentGrade}학년 {schoolConfig.currentClass}반 알림판
              </h1>
              <span className="text-[11px] font-bold text-emerald-300 bg-black/30 px-2.5 py-0.5 rounded-md border border-white/10">
                {getCurrentPeriodText()}
              </span>
              {schoolConfig.forcePopupDuringClass && (
                <span className="text-[10px] font-bold text-amber-300 bg-amber-950/60 border border-amber-500/40 px-2 py-0.5 rounded-md" title="관리자 설정: 수업 중에도 즉시 강제 팝업이 활성화되어 있습니다">
                  ⚡ 수업 중 팝업 허용됨
                </span>
              )}
              <button
                onClick={() => {
                  setViewMode('select');
                }}
                className="px-2 py-1 bg-white/20 hover:bg-white/30 rounded-lg text-xs font-bold transition-colors shadow-sm cursor-pointer"
                title="학년/반 변경하기"
                style={{ WebkitAppRegion: 'no-drag' } as any}
              >
                🔄 반 변경
              </button>

              <div 
                className="flex items-center gap-1.5 bg-black/40 backdrop-blur px-2.5 py-1 rounded-xl border border-white/10 shrink-0 select-none shadow-inner" 
                style={{ WebkitAppRegion: 'no-drag' } as any}
              >
                <span className="text-[10px] font-bold text-slate-400">🔍 배율:</span>
                <select
                  value={classroomZoom}
                  onChange={(e) => {
                    const val = e.target.value === 'auto' ? 'auto' : parseFloat(e.target.value);
                    setClassroomZoom(val);
                    try { localStorage.setItem('classroom_zoom', String(val)); } catch(err) {}
                  }}
                  className="bg-transparent text-xs font-black text-amber-300 outline-none cursor-pointer border-none py-0.5"
                  title="전자칠판 해상도에 맞춰 화면 비율 축소/확대"
                >
                  <option value="auto" className="bg-[#111] text-emerald-400 font-bold">자동 맞춤 (추천)</option>
                  <option value="0.75" className="bg-[#111] text-white">75% (축소)</option>
                  <option value="0.8" className="bg-[#111] text-white">80%</option>
                  <option value="0.85" className="bg-[#111] text-white">85%</option>
                  <option value="0.9" className="bg-[#111] text-white">90%</option>
                  <option value="0.95" className="bg-[#111] text-white">95%</option>
                  <option value="1" className="bg-[#111] text-white">100% (기본)</option>
                  <option value="1.05" className="bg-[#111] text-white">105%</option>
                  <option value="1.1" className="bg-[#111] text-white">110%</option>
                  <option value="1.15" className="bg-[#111] text-white">115%</option>
                  <option value="1.2" className="bg-[#111] text-white">120% (확대)</option>
                </select>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-5">
          {/* ⏱️ 헤더 실시간 카운트다운 타이머 (수업 종료 / 쉬는 시간 실시간 초 단위 카운트다운) */}
          {(() => {
            const prog = getScheduleProgress();
            if (prog.type === 'none' || prog.type === 'weekend' || prog.type === 'after') return null;
            const isClass = prog.type === 'class';
            const badgeTheme = isClass 
              ? 'bg-rose-950/80 border-rose-500/60 text-rose-200 shadow-[0_0_15px_rgba(244,63,94,0.35)]'
              : 'bg-emerald-950/80 border-emerald-500/60 text-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.35)]';
            const statusLabel = isClass ? `${prog.period}교시 종료까지` : `다음 교시 시작까지`;
            return (
              <div 
                className={`hidden md:flex items-center gap-3 px-3.5 py-1.5 rounded-2xl border backdrop-blur-md ${badgeTheme}`} 
                style={{ WebkitAppRegion: 'no-drag' } as any}
                title={`현재 상태: ${prog.text} | 남은 시간: ${prog.remaining}`}
              >
                <div className="flex flex-col text-right">
                  <span className="text-[10px] font-bold opacity-80 flex items-center gap-1 justify-end">
                    <span className="h-2 w-2 rounded-full animate-ping inline-block" style={{ backgroundColor: isClass ? '#f43f5e' : '#10b981' }}></span>
                    {statusLabel}
                  </span>
                  <span className="text-xs font-mono font-black text-amber-300 truncate max-w-[150px]">{prog.nextText.split('(')[0]}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-black/60 px-3 py-1.5 rounded-xl border border-white/10 font-mono text-base font-black tracking-wider text-white tabular-nums shadow-inner">
                  <span className="text-sm">⏱️</span>
                  <span className={isClass ? "text-rose-400 font-black" : "text-emerald-400 font-black"}>{prog.remaining}</span>
                </div>
                <div className="text-[10px] font-mono font-bold bg-white/10 px-2 py-1 rounded-lg text-white/90">
                  {prog.percent.toFixed(0)}%
                </div>
              </div>
            );
          })()}

          <div className="text-right relative">
            {pendingAnnouncements.length > 0 && (
              <div className="absolute -top-6 right-0 bg-rose-600/90 backdrop-blur border border-rose-400 text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-lg animate-bounce flex items-center gap-1">
                <Bell size={10} /> 새 알림 대기중 ({pendingAnnouncements.length})
              </div>
            )}
            <div className={`text-3xl font-black tracking-widest font-mono mb-0.5 drop-shadow-sm ${th.timeText}`}>{timeString}</div>
            <div className={`text-xs font-semibold tracking-wide ${th.dateText}`}>{dateString}</div>
          </div>
          <div className="flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' } as any}>
            <button 
              onClick={toggleFullScreen}
              className="px-3 py-2.5 rounded-xl bg-blue-950/80 hover:bg-blue-900 text-blue-200 text-xs font-bold border border-blue-700/60 shadow-inner cursor-pointer flex items-center gap-1 transition-colors"
              title="전체화면 전환"
            >
              {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />} 
              {isFullscreen ? '원래화면' : '전체화면'}
            </button>
            {(hasActiveAnnouncement(announcement) || currentAnnouncementMedia) && (
              <div className="flex items-center gap-1 animate-fade-in">
                <button 
                  onClick={() => setIsPopupOpen(true)}
                  className="px-3 py-2.5 rounded-l-xl bg-amber-950/80 hover:bg-amber-900 text-amber-200 text-xs font-bold border border-amber-700/60 shadow-inner cursor-pointer flex items-center gap-1"
                  title="현재 전달사항 다시 보기"
                >
                  {currentAnnouncementMedia?.type === 'file' ? (
                    <><FileText size={16} /> 파일 보기</>
                  ) : currentAnnouncementMedia?.type === 'qr' ? (
                    <><QrCode size={16} /> QR 보기</>
                  ) : currentAnnouncementMedia?.type === 'link' ? (
                    <><ExternalLink size={16} /> 링크 보기</>
                  ) : (
                    <><Bell size={16} /> 전달사항 보기</>
                  )}
                </button>
                <button
                  onClick={() => {
                    setAnnouncement('');
                    setCurrentAnnouncementMedia(null);
                    setIsPopupOpen(false);
                    const classKey = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
                    syncAnnouncement(classKey, { text: '', time: Date.now() });
                  }}
                  className="px-2 py-2.5 rounded-r-xl bg-amber-950/80 hover:bg-rose-900 text-amber-300 hover:text-white text-xs font-bold border border-l-0 border-amber-700/60 shadow-inner cursor-pointer flex items-center"
                  title="현재 전달사항 지우기"
                >
                  <X size={14} />
                </button>
              </div>
            )}
            <button 
              onClick={handleExitApp}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 text-rose-200 hover:text-white transition-colors border border-rose-800/60 shadow-inner text-xs font-bold cursor-pointer"
              title="바탕화면으로 나가기 (숨기기)"
            >
              <LogOut size={18} />
              숨기기 (바탕화면)
            </button>
          </div>
        </div>
      </header>
      {renderScheduleProgressBar()}

      <main className="flex-1 min-h-0 p-5 grid grid-cols-12 grid-rows-1 gap-6 overflow-hidden" style={{ WebkitAppRegion: 'no-drag' } as any}>
        
        <section className={`col-span-7 flex flex-col rounded-3xl p-5 border h-full min-h-0 overflow-hidden transition-colors duration-1000 ${th.sectionBg} ${th.sectionBorder}`}>
          <div className="flex items-center justify-between mb-3 shrink-0">
            <div className="flex items-center gap-2">
              <BookOpen size={20} className={th.sectionIcon} />
              <h2 className={`text-base font-bold ${th.sectionTitle}`}>오늘의 시간표</h2>
            </div>
            <span className={`text-xs font-mono font-bold ${th.schoolName}`}>{getCurrentPeriodText()}</span>
          </div>
          
          <div className="grid grid-cols-4 grid-rows-2 gap-3.5 flex-1 min-h-0 pt-1">
            {[
              { period: '1교시', time: formatScheduleString(getScheduleForPeriod(1)), subject: todayTimetableObj[1] },
              { period: '2교시', time: formatScheduleString(getScheduleForPeriod(2)), subject: todayTimetableObj[2] },
              { period: '3교시', time: formatScheduleString(getScheduleForPeriod(3)), subject: todayTimetableObj[3] },
              { period: '4교시', time: formatScheduleString(getScheduleForPeriod(4)), subject: todayTimetableObj[4] },
              { period: '5교시', time: formatScheduleString(getScheduleForPeriod(5)), subject: todayTimetableObj[5] },
              { period: '6교시', time: formatScheduleString(getScheduleForPeriod(6)), subject: todayTimetableObj[6] },
              { period: '7교시', time: formatScheduleString(getScheduleForPeriod(7)), subject: todayTimetableObj[7] },
            ].map((item, idx) => {
              if (!item.subject) return null;
              
              const isCurrent = (() => {
                const now = new Date();
                const nowTotal = now.getHours() * 60 + now.getMinutes();
                const [sh, sm] = item.time.split(' - ')[0].split(':').map(Number);
                const [eh, em] = item.time.split(' - ')[1].split(':').map(Number);
                const startTotal = sh * 60 + sm;
                const endTotal = eh * 60 + em;
                return nowTotal >= startTotal && nowTotal < endTotal;
              })();

              const postItThemes = [
                {
                  card: 'bg-[#fffbeb] border-[#fde68a] text-slate-800 rotate-[0.7deg]',
                  dotColor: 'rgba(217,119,6,0.12)',
                  tapeBg: 'repeating-linear-gradient(-45deg, rgba(251,146,60,0.48), rgba(251,146,60,0.48) 6px, rgba(254,215,170,0.72) 6px, rgba(254,215,170,0.72) 12px)',
                  tapeRotate: '-rotate-2',
                  badge: 'bg-amber-200/80 text-amber-900 border-amber-300/80',
                  halo: 'bg-amber-100/70 ring-amber-200/70',
                  foldColor: '#fcd34d',
                  doodle: '✦',
                  doodleColor: 'text-amber-300',
                },
                {
                  card: 'bg-[#fff1f2] border-[#fecdd3] text-slate-800 rotate-[-0.9deg]',
                  dotColor: 'rgba(225,29,72,0.10)',
                  tapeBg: 'radial-gradient(circle, rgba(255,255,255,0.75) 2px, transparent 2.5px), linear-gradient(90deg, rgba(251,113,133,0.52), rgba(244,114,182,0.52))',
                  tapeSize: '10px 10px, 100% 100%',
                  tapeRotate: 'rotate-2',
                  badge: 'bg-rose-200/80 text-rose-900 border-rose-300/80',
                  halo: 'bg-rose-100/70 ring-rose-200/70',
                  foldColor: '#fda4af',
                  doodle: '♥',
                  doodleColor: 'text-rose-300',
                },
                {
                  card: 'bg-[#ecfdf5] border-[#a7f3d0] text-slate-800 rotate-[1.0deg]',
                  dotColor: 'rgba(5,150,105,0.11)',
                  tapeBg: 'repeating-linear-gradient(45deg, rgba(52,211,153,0.46), rgba(52,211,153,0.46) 6px, rgba(209,250,229,0.78) 6px, rgba(209,250,229,0.78) 12px)',
                  tapeRotate: '-rotate-1',
                  badge: 'bg-emerald-200/80 text-emerald-900 border-emerald-300/80',
                  halo: 'bg-emerald-100/70 ring-emerald-200/70',
                  foldColor: '#6ee7b7',
                  doodle: '✿',
                  doodleColor: 'text-emerald-300',
                },
                {
                  card: 'bg-[#f0f9ff] border-[#bae6fd] text-slate-800 rotate-[-0.6deg]',
                  dotColor: 'rgba(2,132,199,0.10)',
                  tapeBg: 'radial-gradient(circle, rgba(255,255,255,0.8) 2px, transparent 2.5px), linear-gradient(90deg, rgba(56,189,248,0.5), rgba(129,140,248,0.5))',
                  tapeSize: '10px 10px, 100% 100%',
                  tapeRotate: 'rotate-1',
                  badge: 'bg-sky-200/80 text-sky-900 border-sky-300/80',
                  halo: 'bg-sky-100/70 ring-sky-200/70',
                  foldColor: '#7dd3fc',
                  doodle: '★',
                  doodleColor: 'text-sky-300',
                },
                {
                  card: 'bg-[#faf5ff] border-[#e9d5ff] text-slate-800 rotate-[0.8deg]',
                  dotColor: 'rgba(147,51,234,0.10)',
                  tapeBg: 'repeating-linear-gradient(-45deg, rgba(192,132,252,0.5), rgba(192,132,252,0.5) 6px, rgba(243,232,255,0.8) 6px, rgba(243,232,255,0.8) 12px)',
                  tapeRotate: '-rotate-2',
                  badge: 'bg-purple-200/80 text-purple-900 border-purple-300/80',
                  halo: 'bg-purple-100/70 ring-purple-200/70',
                  foldColor: '#d8b4fe',
                  doodle: '✧',
                  doodleColor: 'text-purple-300',
                },
                {
                  card: 'bg-[#fff7ed] border-[#fed7aa] text-slate-800 rotate-[-0.5deg]',
                  dotColor: 'rgba(234,88,12,0.10)',
                  tapeBg: 'radial-gradient(circle, rgba(255,255,255,0.8) 2px, transparent 2.5px), linear-gradient(90deg, rgba(251,146,60,0.48), rgba(250,204,21,0.48))',
                  tapeSize: '10px 10px, 100% 100%',
                  tapeRotate: 'rotate-2',
                  badge: 'bg-orange-200/80 text-orange-900 border-orange-300/80',
                  halo: 'bg-orange-100/70 ring-orange-200/70',
                  foldColor: '#fdba74',
                  doodle: '❀',
                  doodleColor: 'text-orange-300',
                },
              ];
              const pt = postItThemes[idx % postItThemes.length];
              const iconInfo = getSubjectIconInfo(item.subject);
              const effectiveDay = (currentDayOfWeekStr >= '1' && currentDayOfWeekStr <= '5') ? currentDayOfWeekStr : '1';
              const detailKey = `${currentKey}-${effectiveDay}-${idx + 1}`;
              const rawDetail = timetableDetails[detailKey] 
                || timetableDetails[`${currentKey}-${currentDayOfWeekStr}-${idx + 1}`]
                || timetableDetails[`${currentKey}-${idx + 1}`];
              const detail = rawDetail || { location: '', memo: '' };
              const hasDetail = Boolean(detail.location || detail.memo);
              const hasMemo = Boolean(detail.memo);
              const subjLen = item.subject.trim().length;
              const subjectSizeClass = subjLen <= 5
                ? 'text-[34px] whitespace-nowrap'
                : subjLen <= 7
                ? 'text-[29px] whitespace-nowrap'
                : subjLen <= 8
                ? 'text-[26px] whitespace-nowrap'
                : 'text-[25px] break-keep [text-wrap:balance] line-clamp-2';

              return (
                <div 
                  key={idx} 
                  className={`${pt.card} rounded-[26px] rounded-br-[6px] px-3.5 py-3.5 flex flex-col justify-between shadow-[0_12px_26px_rgba(0,0,0,0.22)] font-handwriting relative border-2 h-full min-h-0 select-none transition-transform duration-300 ${
                    isCurrent ? 'ring-[4px] ring-rose-400/90 shadow-[0_0_28px_rgba(244,63,94,0.38)] scale-[1.015] z-10' : ''
                  }`}
                  style={{
                    backgroundImage: `radial-gradient(${pt.dotColor} 1.4px, transparent 1.4px)`,
                    backgroundSize: '16px 16px',
                  }}
                >
                  {/* 귀여운 파스텔 패턴 마스킹 테이프 (와시테이프) */}
                  <div
                    className={`absolute -top-3 left-1/2 -translate-x-1/2 w-[74px] h-[22px] ${pt.tapeRotate} rounded-[4px] shadow-sm border border-white/50 backdrop-blur-[1px] z-20`}
                    style={{
                      backgroundImage: pt.tapeBg,
                      backgroundSize: pt.tapeSize || 'auto',
                    }}
                  />

                  {/* 귀여운 배경 장식 스티커 */}
                  <span className={`absolute top-9 right-3.5 text-lg leading-none opacity-65 pointer-events-none select-none ${pt.doodleColor}`}>
                    {pt.doodle}
                  </span>

                  {/* 포스트잇 오른쪽 아래 접힌 귀퉁이 */}
                  <div
                    className="absolute bottom-0 right-0 w-0 h-0 pointer-events-none z-10"
                    style={{
                      borderTop: `18px solid ${pt.foldColor}`,
                      borderRight: '18px solid transparent',
                      filter: 'drop-shadow(-2px -2px 2px rgba(0,0,0,0.08))',
                      borderTopLeftRadius: '5px',
                    }}
                  />
                  
                  <div className="flex justify-between items-center font-sans px-0.5 relative z-10 shrink-0">
                    <span className={`text-sm font-black px-3 py-0.5 rounded-full border shadow-xs tracking-tight ${pt.badge}`}>
                      {item.period}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {hasDetail && <FileText size={17} className="text-amber-700 opacity-90" />}
                      {isCurrent && (
                        <span className="flex items-center gap-1.5 bg-gradient-to-r from-rose-500 to-pink-500 text-white text-xs font-black px-2.5 py-1 rounded-full shadow-md">
                          <span className="h-2 w-2 rounded-full bg-white animate-ping"></span>
                          수업중
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex-1 min-h-0 flex flex-col items-center justify-center py-1 px-1 relative z-10 overflow-hidden">
                    <div className={`${hasMemo ? 'p-2 mb-1.5' : 'p-3 mb-3'} rounded-full ring-2 shadow-[inset_0_2px_6px_rgba(255,255,255,0.95),0_6px_14px_rgba(15,23,42,0.08)] flex items-center justify-center shrink-0 ${pt.halo}`}>
                      {renderSubject3DIcon(item.subject, hasMemo)}
                      <span style={{ display: 'none' }} className={hasMemo ? 'text-5xl leading-none' : 'text-[68px] leading-none'}>
                        {iconInfo.emoji}
                      </span>
                    </div>
                    <div className={`${subjectSizeClass} font-black tracking-tight leading-tight text-center w-full px-0.5 text-slate-800`}>
                      {item.subject}
                    </div>
                    {detail?.location && (
                      <div className="mt-2 text-sm font-sans font-black text-emerald-950 bg-emerald-100/95 border border-emerald-400/70 px-3 py-1 rounded-xl flex items-center gap-1.5 shadow-sm shrink-0">
                        <MapPin size={15} className="text-emerald-700 shrink-0"/>
                        <span className="break-keep">{detail.location}</span>
                      </div>
                    )}
                    {detail?.memo && (
                      <div className="mt-1.5 w-full animate-fade-in relative z-20 shrink-0">
                        <div className="text-xs font-sans font-bold text-rose-950 bg-white/90 border border-rose-300 p-2 rounded-xl leading-snug w-full break-keep shadow-sm">
                          <div className="flex items-center gap-1 mb-0.5 text-rose-600 font-black text-[11px]">
                            <Bell size={12} className="animate-pulse shrink-0" />
                            <span>공지사항</span>
                          </div>
                          <div className="text-slate-800 text-xs leading-snug font-bold line-clamp-2">
                            {detail.memo}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="text-sm text-center font-sans font-extrabold text-slate-700 bg-white/80 border border-black/[0.06] rounded-full py-1.5 px-3 mt-1 w-full relative z-10 shrink-0 tracking-wide shadow-xs">
                    {item.time}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="col-span-5 flex flex-col h-full min-h-0 overflow-hidden">
          <div className="flex items-center gap-2 mb-3 shrink-0 px-2">
            <Utensils size={20} className={th.sectionIcon} />
            <h2 className={`text-base font-bold ${th.sectionTitle}`}>오늘의 급식</h2>
          </div>
          
          <div className="flex-1 grid grid-cols-2 grid-rows-1 gap-5 min-h-0">
            {/* Lunch Card */}
            <div className={`rounded-3xl p-5 border shadow-xl flex flex-col h-full min-h-0 relative overflow-hidden group transition-colors duration-1000 ${th.tableHeader}`}>
              <div className="flex justify-center mb-2 shrink-0">
                <div className="bg-amber-900/40 border border-amber-800/50 text-amber-500 px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm">
                  <Utensils size={14} /> 점심 식단
                </div>
              </div>
              <AutoFitMealList
                mealData={todayMealsObj?.lunch}
                emptyText="급식 정보가 없습니다."
                textClassName={th.textMain}
              />
              <div className="mt-2 text-center shrink-0">
                <span className={`text-[10px] font-bold tracking-[0.2em] transition-colors duration-1000 ${th.periodText}`}>LUNCH MENU</span>
              </div>
            </div>

            {/* Dinner Card */}
            <div className={`rounded-3xl p-5 border shadow-xl flex flex-col h-full min-h-0 relative overflow-hidden group transition-colors duration-1000 ${th.tableHeader}`}>
              <div className="flex justify-center mb-2 shrink-0">
                <div className="bg-indigo-900/30 border border-indigo-800/50 text-indigo-400 px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm">
                  <Moon size={14} /> 저녁 식단
                </div>
              </div>
              <AutoFitMealList
                mealData={todayMealsObj?.dinner}
                emptyText="해당 없음"
                textClassName={th.textMain}
              />
              <div className="mt-2 text-center shrink-0">
                <span className={`text-[10px] font-bold tracking-[0.2em] transition-colors duration-1000 ${th.periodText}`}>DINNER MENU</span>
              </div>
            </div>
          </div>
        </section>
      </main>


      {viewMode === 'classroom' && pendingAnnouncements.length > 0 && (
        <div 
          className="absolute bottom-6 left-6 w-84 bg-[#162d22]/95 backdrop-blur-md border border-emerald-500/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col z-40 animate-fade-in"
          style={{ WebkitAppRegion: 'no-drag' } as any}
        >
          <div className="bg-emerald-900/80 px-4 py-2.5 border-b border-emerald-500/30 flex items-center justify-between">
            <h3 className="text-xs font-bold text-emerald-100 flex items-center gap-1.5 drop-shadow">
              <Clock size={15} className="text-amber-300" /> 예약된 알림 대기열
            </h3>
            <span className="text-[10px] bg-rose-500 text-white px-2 py-0.5 rounded-full font-black animate-pulse shadow">{pendingAnnouncements.length}건</span>
          </div>

          <div className="px-3 pt-2">
            {isClassTime() && !schoolConfig.forcePopupDuringClass ? (
              <div className="text-[10px] text-amber-200 bg-amber-950/70 border border-amber-500/40 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                <span>현재 수업 진행 중 (쉬는 시간에 자동 팝업)</span>
              </div>
            ) : (
              <div className="text-[10px] text-emerald-200 bg-emerald-950/70 border border-emerald-500/40 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span>{schoolConfig.forcePopupDuringClass ? "⚡ 즉시 강제 팝업 모드 활성" : "🔔 쉬는 시간 자동 팝업 대기"}</span>
              </div>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto p-3 space-y-2 custom-scrollbar">
            {pendingAnnouncements.map((ann) => (
              <div key={ann.id} className="bg-black/30 rounded-xl p-3 border border-emerald-900/60 flex flex-col gap-2 relative">
                <p className="text-xs text-emerald-100 line-clamp-2 font-medium leading-relaxed">{ann.text}</p>
                <div className="flex justify-between items-center mt-1">
                  <span className="text-[10px] text-emerald-400/80 font-mono">
                    {new Date(ann.time).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} 예약됨
                  </span>
                  <button 
                    onClick={() => {
                      setPendingAnnouncements(prev => {
                        const updated = prev.filter(a => a.id !== ann.id);
                        try { localStorage.setItem('pending_announcements_queue', JSON.stringify(updated)); } catch(e) {}
                        return updated;
                      });
                    }}
                    className="text-[10px] bg-rose-900/50 hover:bg-rose-800 text-rose-200 px-2.5 py-1 rounded-md border border-rose-800/60 transition-colors font-bold shadow-inner cursor-pointer"
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="p-3 bg-black/40 border-t border-emerald-900/60 flex gap-2">
            <button 
              onClick={() => {
                if (window.confirm("예약된 알림 대기열을 모두 삭제하시겠습니까?")) {
                  setPendingAnnouncements([]);
                  try { localStorage.removeItem('pending_announcements_queue'); } catch(e) {}
                }
              }}
              className="px-2.5 py-2 bg-rose-950/80 hover:bg-rose-900 text-rose-300 text-[11px] font-bold rounded-lg transition-colors border border-rose-800/60 cursor-pointer whitespace-nowrap"
              title="대기열 전체 비우기"
            >
              전체 비우기
            </button>
            <button 
              onClick={() => {
                const next = pendingAnnouncements[0];
                setPendingAnnouncements(prev => {
                  const remaining = prev.slice(1);
                  try { localStorage.setItem('pending_announcements_queue', JSON.stringify(remaining)); } catch(e) {}
                  return remaining;
                });
                
                if (next.duration !== undefined && next.duration !== null) {
                  setCurrentAnnouncementDuration(Number(next.duration));
                } else {
                  setCurrentAnnouncementDuration(null);
                }

                const nextMedia = (next as any).media || null;
                const targetClassKey = `${schoolConfig.currentGrade}-${schoolConfig.currentClass}`;
                const currentTimeout = (next.duration !== undefined && next.duration !== null)
                  ? Number(next.duration)
                  : (classPopupTimeouts[targetClassKey] !== undefined ? classPopupTimeouts[targetClassKey] : (schoolConfig.popupTimeout || 60));

                setAnnouncement(next.text);
                setCurrentAnnouncementMedia(nextMedia);
                setIsPopupOpen(true);
                setIsExited(false);
                playNeonAlertSound();
                if (nextMedia) {
                  speakAnnouncementText(
                    nextMedia.type === 'qr'
                      ? '전자칠판에 QR 코드가 도착했습니다.'
                      : '전자칠판에 링크가 도착했습니다.'
                  );
                } else {
                  speakAnnouncementText(next.text);
                }
                
                if ((window as any).electron && (window as any).electron.ipcRenderer) {
                  (window as any).electron.ipcRenderer.send('trigger-my-call', { timeout: currentTimeout, isClassTime: nextMedia ? false : isClassTime() });
                }
              }}
              className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors shadow-md border border-emerald-500 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Bell size={12} /> 지금 바로 띄우기
            </button>
          </div>
        </div>
      )}

      <AnimatePresence>
        {isPopupOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => currentAnnouncementMedia ? setIsPopupOpen(false) : handleClosePopupAndHide()} 
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-6 cursor-pointer"
            title="클릭하거나 터치하면 팝업이 닫힙니다."
          >
            {(() => {
              const pColor = currentAnnouncementColor || 'rose';
              const popupStyles = getPopupTheme(pColor);
              const isMediaPopup = Boolean(currentAnnouncementMedia);

              return (
            <motion.div 
              initial={{ opacity: 0, scale: 0.8, y: -60 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 60 }}
              transition={{ type: "spring", damping: 15, stiffness: 200 }}
              className="relative w-full max-w-4xl p-8 md:p-12 border-[6px] rounded-[2rem] flex flex-col items-center text-center overflow-hidden"
              style={{ backgroundColor: popupStyles.bgDark, borderColor: popupStyles.hex, boxShadow: `0 20px 80px ${popupStyles.shadow}, inset 0 4px 20px #ffffff, inset 0 -8px 30px ${popupStyles.shadow}` }}
              onClick={(e: any) => e.stopPropagation()}
            >
            
            {!isMediaPopup && (
              <div className="flex items-center gap-4 animate-bounce-slow mb-6" style={{ color: popupStyles.icon }}>
                <ShieldAlert size={48} strokeWidth={2.5} />
                <h2 className="text-4xl font-black tracking-widest">메시지</h2>
                <ShieldAlert size={48} strokeWidth={2.5} />
              </div>
            )}

            {currentAnnouncementMedia ? (
              <MediaSharePopupContent
                key={`${lastSyncTimeRef.current}-${currentAnnouncementMedia.type}-${currentAnnouncementMedia.url || currentAnnouncementMedia.qrValue || currentAnnouncementMedia.fileId || ''}`}
                media={currentAnnouncementMedia}
                popupStyles={popupStyles}
                firebaseDb={db}
                autoPlayYouTubeSeconds={10}
                onVideoPlayStart={() => setCurrentAnnouncementDuration(0)}
                onClosePopup={() => setIsPopupOpen(false)}
                onSwitchToMedia={(nextMedia) => {
                  setCurrentAnnouncementMedia(nextMedia);
                  setCurrentAnnouncementColor('purple');
                  setCurrentAnnouncementDuration(0);
                  setAnnouncement(`[QR 코드] ${nextMedia.title || nextMedia.qrValue || ''}`.trim());
                  setIsPopupOpen(true);
                  playNeonAlertSound();
                }}
              />
            ) : parsedCall ? (
              <div className="w-full space-y-8 relative z-10 py-4">
                {(() => {
                  const targets = parsedCall.target.split(',').map((s: string) => s.trim());
                  if (parsedCall.target === '학급 전체') {
                    return (
                      <div className="inline-block px-10 py-4 border-[3px] rounded-full text-3xl font-black shadow-md" style={{ backgroundColor: popupStyles.bgBadge, borderColor: `${popupStyles.hex}40`, color: popupStyles.textBadge }}>
                        대상: 학급 전체
                      </div>
                    );
                  } else if (targets.length === 1) {
                    return (
                      <div className="inline-block px-10 py-4 border-[3px] rounded-full text-3xl font-black shadow-md" style={{ backgroundColor: popupStyles.bgBadge, borderColor: `${popupStyles.hex}40`, color: popupStyles.textBadge }}>
                        대상: {targets[0]}
                      </div>
                    );
                  } else {
                    return (
                      <div className="flex flex-col items-center gap-3 w-full">
                        <div className="flex flex-wrap justify-center gap-3">
                          {targets.map((t: string) => (
                            <div key={t} className="px-6 py-4 border-[3px] rounded-2xl text-2xl font-black flex items-center gap-2 shadow-sm" style={{ backgroundColor: popupStyles.bgBadge, borderColor: `${popupStyles.hex}40`, color: popupStyles.textBadge }}>
                              <User size={24} style={{ color: popupStyles.icon }} />
                              {t}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }
                })()}
                
                <div className="border-[3px] rounded-3xl p-8 shadow-sm my-6 w-full text-center" style={{ backgroundColor: '#ffffff90', borderColor: `${popupStyles.hex}20` }}>
                  <div className="text-4xl md:text-5xl font-black leading-[1.4] break-keep whitespace-pre-wrap break-words mx-auto" style={{ color: popupStyles.textMain }}>
                    {parsedCall.message}
                  </div>
                </div>
                
                <div className="flex items-center justify-center gap-12 text-2xl font-bold pt-8" style={{ borderTop: `2px dashed ${popupStyles.hex}40` }}>
                  <div className="flex items-center gap-3 px-6 py-4 rounded-2xl border-[2px] shadow-sm" style={{ backgroundColor: popupStyles.bgBadge, borderColor: `${popupStyles.hex}30` }}>
                    <MapPin size={28} style={{ color: popupStyles.icon }} />
                    <span style={{ color: popupStyles.textBadge }}>장소: <span className="font-black ml-2" style={{ color: popupStyles.textMain }}>{parsedCall.location}</span></span>
                  </div>
                  {parsedCall.teacher && parsedCall.teacher.trim() !== '' && (
                    <div className="flex items-center gap-3 px-6 py-4 rounded-2xl border-[2px] shadow-sm" style={{ backgroundColor: popupStyles.bgBadge, borderColor: `${popupStyles.hex}30` }}>
                      <User size={28} style={{ color: popupStyles.icon }} />
                      <span style={{ color: popupStyles.textBadge }}>호출 교사: <span className="font-black ml-2" style={{ color: popupStyles.textMain }}>{parsedCall.teacher} 선생님</span></span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="w-full border-[3px] rounded-3xl p-10 shadow-sm z-10 relative my-8 max-w-4xl mx-auto" style={{ backgroundColor: '#ffffff90', borderColor: `${popupStyles.hex}20` }}>
                <div className="text-4xl md:text-5xl font-black leading-[1.4] break-keep whitespace-pre-wrap text-center break-words mx-auto" style={{ color: popupStyles.textMain }}>
                  {announcement}
                </div>
              </div>
            )}

            <div className="flex flex-col items-center gap-4 w-full mt-6">
              {popupCountdown !== null ? (
                <div className="flex items-center gap-2 px-5 py-2.5 rounded-full border-[2px] text-sm font-bold font-mono shadow-sm" style={{ backgroundColor: popupStyles.bgBadge, borderColor: `${popupStyles.hex}40`, color: popupStyles.textBadge }}>
                  <Clock size={16} className="animate-pulse" style={{ color: popupStyles.icon }} />
                  <span>자동 닫힘까지 <strong className="text-base font-black" style={{ color: popupStyles.textMain }}>{popupCountdown}</strong>초 남음</span>
                </div>
              ) : currentAnnouncementDuration === 0 && (
                <div className="flex items-center gap-2 px-5 py-2 rounded-full border-[2px] text-sm font-bold shadow-sm" style={{ backgroundColor: popupStyles.bgBadge, borderColor: `${popupStyles.hex}40`, color: popupStyles.textBadge }}>
                  <Clock size={16} style={{ color: popupStyles.icon }} />
                  <span>닫기 버튼을 누를 때까지 화면이 유지됩니다</span>
                </div>
              )}
              <div className="flex items-center gap-3 flex-wrap justify-center">
                <button 
                  onClick={() => currentAnnouncementMedia ? setIsPopupOpen(false) : handleClosePopupAndHide()}
                  className="px-12 py-4 text-white font-black rounded-2xl transition-all text-xl flex items-center gap-3 cursor-pointer active:scale-95 hover:brightness-110 shadow-lg"
                  style={{ backgroundColor: popupStyles.hex }}
                >
                  <X size={26} strokeWidth={3} />
                  확인 (닫기)
                </button>
                {currentAnnouncementMedia && (
                  <button
                    onClick={handleClosePopupAndHide}
                    className="px-6 py-4 bg-slate-900/15 hover:bg-slate-900/25 font-bold rounded-2xl transition-all text-base flex items-center gap-2 cursor-pointer"
                    style={{ color: popupStyles.textMain }}
                  >
                    <LogOut size={18} />
                    바탕화면으로 숨기기
                  </button>
                )}
              </div>
            </div>
            
            </motion.div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

