import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  ExternalLink,
  Link2,
  QrCode,
  Send,
  Youtube,
  Globe,
  Maximize2,
  X,
  Clock,
  Copy,
  Check,
  Sparkles,
  Play,
  ListVideo,
  ArrowRight,
  FileUp,
  Loader2,
  AlarmClock,
  Trash2,
  FolderUp,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import { extractQrFromFile, ExtractedQrResult } from '../lib/qrExtractor';
import {
  uploadSharedFileToFirebase,
  downloadSharedFileFromFirebase,
  base64ToBlob,
  triggerBrowserDownload,
  formatFileSize,
  getFileExtension,
  getFileDisplayMeta,
  MAX_SHARE_FILE_BYTES,
} from '../lib/fileTransfer';

export interface ScheduledBroadcastItem {
  id: string;
  scheduledAt: number;
  scheduledTimeLabel: string;
  targetPath: string;
  targetClassKey: string | null;
  targetGrades: number[] | null;
  isGlobal: boolean;
  targetLabel: string;
  payload: any;
  createdAt: number;
}

export interface QueuedQrPayload {
  qrValue: string;
  url?: string;
  title?: string;
}

export interface MediaSharePayload {
  type: 'link' | 'qr' | 'file';
  url?: string;
  qrValue?: string;
  title?: string;
  includeQr?: boolean;
  followUpQr?: QueuedQrPayload;
  fileId?: string;
  fileName?: string;
  fileExt?: string;
  fileSize?: number;
  mimeType?: string;
}

export function normalizeShareUrl(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function isValidHttpUrl(raw: string): boolean {
  const trimmed = String(raw || '').trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  try {
    const parsed = new URL(normalizeShareUrl(trimmed));
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    return parsed.hostname.includes('.') || parsed.hostname === 'localhost';
  } catch {
    return false;
  }
}

export function extractYouTubeVideoId(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(normalizeShareUrl(rawUrl));
    const host = parsed.hostname.replace(/^www\./i, '').replace(/^m\./i, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && id.length >= 6 ? id : null;
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v');
      if (v) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(parts[0])) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function extractYouTubeStartSeconds(rawUrl?: string): number {
  if (!rawUrl) return 0;
  try {
    const parsed = new URL(normalizeShareUrl(rawUrl));
    const raw = parsed.searchParams.get('t') || parsed.searchParams.get('start') || '';
    if (!raw) return 0;
    if (/^\d+$/.test(raw)) return parseInt(raw, 10);
    let total = 0;
    const h = raw.match(/(\d+)h/i);
    const m = raw.match(/(\d+)m/i);
    const s = raw.match(/(\d+)s/i);
    if (h) total += parseInt(h[1], 10) * 3600;
    if (m) total += parseInt(m[1], 10) * 60;
    if (s) total += parseInt(s[1], 10);
    return total;
  } catch {
    return 0;
  }
}

export function buildYouTubeEmbedUrl(rawUrl: string): string | null {
  const videoId = extractYouTubeVideoId(rawUrl);
  if (!videoId) return null;
  const params = new URLSearchParams({
    autoplay: '1',
    rel: '0',
    fs: '1',
    modestbranding: '1',
    iv_load_policy: '3',
    cc_load_policy: '0',
    enablejsapi: '1',
    playsinline: '1',
  });
  if (typeof window !== 'undefined' && window.location?.origin && window.location.origin.startsWith('http')) {
    params.set('origin', window.location.origin);
  }
  const startSec = extractYouTubeStartSeconds(rawUrl);
  if (startSec > 0) params.set('start', String(startSec));
  try {
    const parsed = new URL(normalizeShareUrl(rawUrl));
    const listId = parsed.searchParams.get('list');
    if (listId) params.set('list', listId);
  } catch {}
  return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

let ytApiPromise: Promise<any> | null = null;
function loadYouTubeIframeApi(): Promise<any> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if ((window as any).YT?.Player) return Promise.resolve((window as any).YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    let settled = false;
    const finish = (val: any) => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };

    const prevReady = (window as any).onYouTubeIframeAPIReady;
    (window as any).onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') {
        try { prevReady(); } catch {}
      }
      finish((window as any).YT || null);
    };

    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => finish(null);
      document.head.appendChild(tag);
    }

    // 6초 내 API 로드 실패 시 일반 iframe 폴백
    setTimeout(() => {
      finish((window as any).YT?.Player ? (window as any).YT : null);
    }, 6000);
  });

  return ytApiPromise;
}

export const FullscreenYouTubeOverlay: React.FC<{
  embedUrl: string;
  originalUrl: string;
  title?: string;
  hasFollowUpQr?: boolean;
  onCloseToMain: () => void;
  onVideoEnded: () => void;
  onJumpToQr?: () => void;
}> = ({
  embedUrl,
  originalUrl,
  title,
  hasFollowUpQr,
  onCloseToMain,
  onVideoEnded,
  onJumpToQr,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerHostRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [useFallbackIframe, setUseFallbackIframe] = useState(false);

  const onCloseToMainRef = useRef(onCloseToMain);
  onCloseToMainRef.current = onCloseToMain;
  const onVideoEndedRef = useRef(onVideoEnded);
  onVideoEndedRef.current = onVideoEnded;
  const onJumpToQrRef = useRef(onJumpToQr);
  onJumpToQrRef.current = onJumpToQr;
  const hasEndedRef = useRef(false);

  const videoId = extractYouTubeVideoId(originalUrl);
  const startSeconds = extractYouTubeStartSeconds(originalUrl);
  const listId = (() => {
    try {
      return new URL(normalizeShareUrl(originalUrl)).searchParams.get('list') || '';
    } catch {
      return '';
    }
  })();

  const triggerEndedOnce = () => {
    if (hasEndedRef.current) return;
    hasEndedRef.current = true;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    onVideoEndedRef.current();
  };

  useEffect(() => {
    const el = containerRef.current;
    if (el && !document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
        onCloseToMainRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    let active = true;
    let ytPlayer: any = null;
    let endWatchInterval: any = null;

    if (videoId) {
      loadYouTubeIframeApi().then((YT) => {
        if (!active) return;
        if (!YT?.Player || !playerHostRef.current) {
          setUseFallbackIframe(true);
          return;
        }
        try {
          const disableCaptions = (target: any) => {
            try { target?.unloadModule?.('captions'); } catch {}
            try { target?.unloadModule?.('cc'); } catch {}
            try { target?.setOption?.('captions', 'track', {}); } catch {}
          };

          const playerVars: Record<string, any> = {
            autoplay: 1,
            rel: 0,
            fs: 1,
            modestbranding: 1,
            iv_load_policy: 3,
            cc_load_policy: 0,
            playsinline: 1,
            enablejsapi: 1,
          };
          if (window.location?.origin?.startsWith('http')) {
            playerVars.origin = window.location.origin;
          }
          if (startSeconds > 0) playerVars.start = startSeconds;
          if (listId) playerVars.list = listId;

          ytPlayer = new YT.Player(playerHostRef.current, {
            width: '100%',
            height: '100%',
            videoId,
            playerVars,
            events: {
              onReady: (ev: any) => {
                if (!active) return;
                try {
                  const iframeEl = ev.target?.getIframe?.();
                  if (iframeEl) {
                    iframeEl.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
                  }
                } catch {}
                disableCaptions(ev.target);
                try { ev.target.playVideo?.(); } catch {}
                setTimeout(() => disableCaptions(ev.target), 800);
                setTimeout(() => disableCaptions(ev.target), 2000);
              },
              onStateChange: (ev: any) => {
                if (!active) return;
                if (ev.data === 1) {
                  // PLAYING: 자막 강제 해제
                  disableCaptions(ev.target);
                } else if (ev.data === 0) {
                  // ENDED: 영상 종료 시 즉시 QR 전환 또는 메인 복귀
                  triggerEndedOnce();
                }
              },
            },
          });

          // 보조 안전망: 일부 환경에서 종료 직전 상태 누락 방지
          endWatchInterval = setInterval(() => {
            if (!active || !ytPlayer || hasEndedRef.current) return;
            try {
              const st = ytPlayer.getPlayerState?.();
              if (st === 0) {
                triggerEndedOnce();
              }
            } catch {}
          }, 500);
        } catch {
          setUseFallbackIframe(true);
        }
      });
    } else {
      setUseFallbackIframe(true);
    }

    return () => {
      active = false;
      if (endWatchInterval) clearInterval(endWatchInterval);
      window.removeEventListener('keydown', handleKeyDown);
      try { ytPlayer?.destroy?.(); } catch {}
      if (document.fullscreenElement === el) {
        document.exitFullscreen?.().catch(() => {});
      }
    };
  }, [videoId, startSeconds, listId]);

  const handleCloseClick = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    onCloseToMainRef.current();
  };

  const handleJumpQrClick = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    if (onJumpToQrRef.current) onJumpToQrRef.current();
  };

  return createPortal(
    <div
      ref={containerRef}
      className="fixed inset-0 z-[9999] bg-black flex flex-col select-none"
      style={{ WebkitAppRegion: 'no-drag' } as any}
    >
      {/* 상단 중앙 최소형 플로팅 컨트롤 (유튜브 우측 상단/하단 버튼과 겹치지 않음) */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 opacity-70 hover:opacity-100 transition-opacity">
        {hasFollowUpQr && onJumpToQr && (
          <button
            type="button"
            onClick={handleJumpQrClick}
            className="px-3.5 py-2 rounded-xl bg-purple-600/90 hover:bg-purple-500 text-white text-xs font-black border border-purple-300/50 backdrop-blur-md flex items-center gap-1.5 shadow-lg cursor-pointer"
            title="영상을 건너뛰고 예약된 QR 코드를 바로 띄웁니다"
          >
            <QrCode size={15} />
            <span>예약 QR 바로 띄우기</span>
          </button>
        )}
        <a
          href={originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            handleExternalLinkClick(e, originalUrl);
            handleCloseClick();
          }}
          className="px-3.5 py-2 rounded-xl bg-black/75 hover:bg-black/95 text-slate-200 hover:text-white text-xs font-bold border border-white/20 backdrop-blur-md flex items-center gap-1.5 shadow-lg no-underline cursor-pointer"
          title="영상이 재생되지 않을 경우 크롬/엣지 브라우저로 열기"
        >
          <ExternalLink size={14} />
          <span>크롬/엣지로 열기</span>
        </a>
        <button
          type="button"
          onClick={handleCloseClick}
          className="px-4 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-black border border-rose-400/50 backdrop-blur-md flex items-center gap-1.5 shadow-lg cursor-pointer"
        >
          <X size={16} strokeWidth={3} />
          <span>영상 닫기 (메인으로)</span>
        </button>
      </div>

      {useFallbackIframe ? (
        <iframe
          ref={iframeRef}
          src={embedUrl}
          title={title || 'YouTube Fullscreen Player'}
          className="w-full h-full border-0 flex-1"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <div
          ref={playerHostRef}
          className="w-full h-full flex-1 [&_iframe]:w-full [&_iframe]:h-full [&_iframe]:border-0"
        />
      )}
    </div>,
    document.body
  );
};

export function getDisplayDomain(rawUrl?: string): string {
  if (!rawUrl) return '';
  try {
    return new URL(normalizeShareUrl(rawUrl)).hostname.replace(/^www\./i, '');
  } catch {
    return rawUrl;
  }
}

export function handleExternalLinkClick(
  e: React.MouseEvent<HTMLAnchorElement>,
  rawUrl: string,
  onAfterOpen?: () => void
): void {
  const target = normalizeShareUrl(rawUrl);
  if (!target) {
    e.preventDefault();
    return;
  }

  const ipc = (window as any).electron?.ipcRenderer;
  if (ipc?.invoke) {
    e.preventDefault();
    ipc
      .invoke('open-external-url', target)
      .then((res: any) => {
        if (!res?.success) {
          window.open(target, '_blank', 'noopener,noreferrer');
        }
        if (onAfterOpen) onAfterOpen();
      })
      .catch(() => {
        window.open(target, '_blank', 'noopener,noreferrer');
        if (onAfterOpen) onAfterOpen();
      });
    return;
  }

  // 웹 브라우저 환경에서는 <a href target="_blank"> 기본 동작을 그대로 사용하여 팝업 차단 없이 바로 실행
  if (onAfterOpen) onAfterOpen();
}

export const QrCodeImage: React.FC<{
  value: string;
  size?: number;
  className?: string;
}> = ({ value, size = 280, className = '' }) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let active = true;
    const trimmed = String(value || '').trim();
    if (!trimmed) {
      setDataUrl('');
      setError('');
      return;
    }

    QRCode.toDataURL(trimmed, {
      width: Math.max(size, 320),
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setDataUrl('');
          setError(err?.message || 'QR 생성 실패');
        }
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  if (error) {
    return (
      <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/40 text-rose-200 text-xs font-bold">
        QR 생성 오류: {error}
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        className={`rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-slate-400 text-xs font-bold ${className}`}
        style={{ width: size, height: size }}
      >
        QR 생성 중...
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt="QR Code"
      width={size}
      height={size}
      className={`rounded-2xl bg-white p-2 shadow-xl select-none ${className}`}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
    />
  );
};

export const FullscreenPdfOverlay: React.FC<{
  blobUrl: string;
  fileName: string;
  onCloseToMain: () => void;
  onDownload: () => void;
  onOpenNative?: () => void;
}> = ({ blobUrl, fileName, onCloseToMain, onDownload, onOpenNative }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onCloseToMain);
  onCloseRef.current = onCloseToMain;

  useEffect(() => {
    const el = containerRef.current;
    if (el && !document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      if (document.fullscreenElement === el) {
        document.exitFullscreen?.().catch(() => {});
      }
    };
  }, []);

  const handleClose = () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    onCloseRef.current();
  };

  return createPortal(
    <div
      ref={containerRef}
      className="fixed inset-0 z-[9999] bg-slate-950 flex flex-col select-none"
      style={{ WebkitAppRegion: 'no-drag' } as any}
    >
      <div className="h-12 px-4 bg-[#111] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-base">📄</span>
          <span className="text-sm font-black text-white truncate">{fileName}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onOpenNative && (
            <button
              type="button"
              onClick={onOpenNative}
              className="px-3 py-1.5 rounded-lg bg-blue-600/80 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink size={14} />
              <span>기본 앱으로 열기</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDownload}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} />
            <span>다운로드</span>
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <X size={15} strokeWidth={3} />
            <span>닫기 (메인으로)</span>
          </button>
        </div>
      </div>
      <iframe
        src={blobUrl}
        title={fileName}
        className="w-full h-full border-0 flex-1 bg-white"
      />
    </div>,
    document.body
  );
};

export interface MediaSharePanelProps {
  mode: 'classroom' | 'remote';
  initialTab?: 'link' | 'qr' | 'queue' | 'file';
  currentGrade: number;
  currentClass: number;
  schoolLevel: 'elementary' | 'middle' | 'high';
  firebaseDb?: any;
  onSendMedia: (params: {
    media: MediaSharePayload;
    duration: number;
    forcePopup: boolean;
    isGlobal: boolean;
    targetGrades: number[];
    color: 'rose' | 'blue' | 'emerald' | 'amber' | 'purple';
    scheduledAt?: number | null;
    scheduledTimeLabel?: string;
  }) => void;
  scheduledItems?: ScheduledBroadcastItem[];
  onCancelScheduled?: (id: string) => void;
  onFireScheduledNow?: (item: ScheduledBroadcastItem) => void;
  onPreviewLocal?: (media: MediaSharePayload, duration: number) => void;
  onClose?: () => void;
}

function getDefaultScheduleTimeStr(addMinutes = 5): string {
  // 초 단위 경계(:50~59초)에서 +1분 버튼 클릭 시 수 초 만에 만료되는 현상을 막기 위해 25초 여유 반영
  const d = new Date(Date.now() + addMinutes * 60 * 1000 + 25 * 1000);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function resolveScheduledTimestamp(timeStr: string): number | null {
  const match = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  const target = new Date();
  target.setHours(h, m, 0, 0);
  if (target.getTime() <= Date.now()) {
    // 이미 지난 시각이면 10초 이내 오차만 허용, 아니면 null 반환해서 사용자에게 안내
    return null;
  }
  return target.getTime();
}

export const MediaSharePanel: React.FC<MediaSharePanelProps> = ({
  mode,
  initialTab = 'link',
  currentGrade,
  currentClass,
  schoolLevel,
  firebaseDb,
  onSendMedia,
  scheduledItems = [],
  onCancelScheduled,
  onFireScheduledNow,
  onPreviewLocal,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'link' | 'qr' | 'queue' | 'file'>(initialTab);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkIncludeQr, setLinkIncludeQr] = useState(true);

  const [qrValue, setQrValue] = useState('');
  const [qrTitle, setQrTitle] = useState('');

  // Queue 모드 상태: 1단계 유튜브 영상 -> 종료 후 2단계 QR 코드 자동 띄우기
  const [queueVideoUrl, setQueueVideoUrl] = useState('');
  const [queueVideoTitle, setQueueVideoTitle] = useState('');
  const [queueQrValue, setQueueQrValue] = useState('');
  const [queueQrTitle, setQueueQrTitle] = useState('');

  // 📁 파일 전송 탭 상태 (PPT, XLS, XLSX, PDF, HWP 등)
  const [selectedShareFile, setSelectedShareFile] = useState<File | null>(null);
  const [shareFileTitle, setShareFileTitle] = useState('');
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [fileUploadProgress, setFileUploadProgress] = useState(0);
  const [isDragOverFile, setIsDragOverFile] = useState(false);
  const shareFileInputRef = useRef<HTMLInputElement>(null);

  const [duration, setDuration] = useState<number>(0); // 0 = 직접 닫을 때까지 유지
  const [forcePopup, setForcePopup] = useState<boolean>(true);
  const [isGlobal, setIsGlobal] = useState<boolean>(false);
  const [targetGrades, setTargetGrades] = useState<number[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>('');

  // ⏰ 예약 송출 타이머 상태
  const [isScheduled, setIsScheduled] = useState<boolean>(false);
  const [scheduledTime, setScheduledTime] = useState<string>(() => getDefaultScheduleTimeStr(5));
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  useEffect(() => {
    if (scheduledItems.length === 0) return;
    const t = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [scheduledItems.length]);

  const applyQuickScheduleMinutes = (mins: number) => {
    setIsScheduled(true);
    setScheduledTime(getDefaultScheduleTimeStr(mins));
    setStatusMsg('');
  };

  const getValidatedSchedule = (): { scheduledAt: number | null; scheduledTimeLabel?: string } | null => {
    if (!isScheduled) return { scheduledAt: null };
    const ts = resolveScheduledTimestamp(scheduledTime);
    if (!ts) {
      setStatusMsg('예약 시각은 현재 시각보다 이후(오늘 남은 시간)로 설정해 주세요.');
      return null;
    }
    return { scheduledAt: ts, scheduledTimeLabel: scheduledTime };
  };

  // PDF / 이미지에서 QR 자동 추출 상태
  const [isExtractingQr, setIsExtractingQr] = useState(false);
  const [extractProgressMsg, setExtractProgressMsg] = useState('');
  const [extractInfoMsg, setExtractInfoMsg] = useState('');
  const [extractedCandidates, setExtractedCandidates] = useState<ExtractedQrResult[]>([]);
  const [isDragOverQr, setIsDragOverQr] = useState(false);
  const [isDragOverQueueQr, setIsDragOverQueueQr] = useState(false);
  const qrFileInputRef = useRef<HTMLInputElement>(null);
  const queueQrFileInputRef = useRef<HTMLInputElement>(null);

  const handleExtractQrFile = async (file: File, target: 'qr' | 'queue') => {
    setIsExtractingQr(true);
    setStatusMsg('');
    setExtractInfoMsg('');
    setExtractProgressMsg('파일 분석 준비 중...');
    try {
      const results = await extractQrFromFile(file, (msg) => setExtractProgressMsg(msg));
      if (!results || results.length === 0) {
        setExtractedCandidates([]);
        setStatusMsg(
          `[${file.name}]에서 QR 코드나 링크를 찾지 못했습니다. QR 부분이 선명한 PDF/이미지를 올려주세요.`
        );
        return;
      }

      setExtractedCandidates(results);
      const first = results[0];
      if (target === 'queue') {
        setQueueQrValue(first.value);
      } else {
        setQrValue(first.value);
      }

      const qrOnlyCount = results.filter((r) => r.source === 'qr').length;
      if (qrOnlyCount > 0) {
        setExtractInfoMsg(
          qrOnlyCount > 1
            ? `✅ ${file.name}에서 QR 코드 ${qrOnlyCount}건을 추출했습니다! 아래에서 원하는 QR을 선택하세요.`
            : `✅ ${file.name}에서 QR 코드를 자동 추출했습니다!`
        );
      } else {
        setExtractInfoMsg(
          `✅ QR 이미지는 없지만 ${file.name} 본문에서 링크 ${results.length}건을 추출해 QR로 변환했습니다!`
        );
      }
    } catch (err: any) {
      setStatusMsg(err?.message || 'PDF/이미지에서 QR 추출 중 오류가 발생했습니다.');
    } finally {
      setIsExtractingQr(false);
      setExtractProgressMsg('');
    }
  };

  const handlePasteQrImage = (
    e: React.ClipboardEvent<HTMLTextAreaElement | HTMLInputElement>,
    target: 'qr' | 'queue'
  ) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
          e.preventDefault();
          handleExtractQrFile(file, target);
          return;
        }
      }
    }
  };

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const maxGrade = schoolLevel === 'elementary' ? 6 : 3;
  const gradeArray = Array.from({ length: maxGrade }, (_, i) => i + 1);

  const normalizedLink = normalizeShareUrl(linkUrl);
  const isLinkValid = isValidHttpUrl(linkUrl);
  const youtubeId = isLinkValid ? extractYouTubeVideoId(normalizedLink) : null;

  const trimmedQr = qrValue.trim();
  const isQrUrl = isValidHttpUrl(trimmedQr);

  const normalizedQueueVideo = normalizeShareUrl(queueVideoUrl);
  const queueYoutubeId = isValidHttpUrl(queueVideoUrl)
    ? extractYouTubeVideoId(normalizedQueueVideo)
    : null;
  const trimmedQueueQr = queueQrValue.trim();
  const isQueueQrUrl = isValidHttpUrl(trimmedQueueQr);

  const handleSubmitLink = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isLinkValid) {
      setStatusMsg('유효한 링크 주소(예: youtube.com/..., https://...)를 입력해 주세요.');
      return;
    }
    const sch = getValidatedSchedule();
    if (!sch) return;
    setStatusMsg('');
    const media: MediaSharePayload = {
      type: 'link',
      url: normalizedLink,
      title: linkTitle.trim() || (youtubeId ? '유튜브 영상 바로 열기' : `${getDisplayDomain(normalizedLink)} 링크`),
      includeQr: linkIncludeQr,
      ...(linkIncludeQr ? { qrValue: normalizedLink } : {}),
    };

    onSendMedia({
      media,
      duration,
      forcePopup,
      isGlobal,
      targetGrades: isGlobal ? targetGrades : [],
      color: youtubeId ? 'rose' : 'blue',
      scheduledAt: sch.scheduledAt,
      scheduledTimeLabel: sch.scheduledTimeLabel,
    });

    if (sch.scheduledAt) setIsScheduled(false);
    if (onClose) onClose();
  };

  const handleSubmitQr = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!trimmedQr) {
      setStatusMsg('QR 코드로 만들 링크 주소나 안내 문구를 입력해 주세요.');
      return;
    }
    const sch = getValidatedSchedule();
    if (!sch) return;
    setStatusMsg('');
    const qrUrl = isQrUrl ? normalizeShareUrl(trimmedQr) : '';
    const media: MediaSharePayload = {
      type: 'qr',
      qrValue: qrUrl || trimmedQr,
      title: qrTitle.trim() || 'QR 코드를 스캔해 주세요',
      ...(qrUrl ? { url: qrUrl } : {}),
    };

    onSendMedia({
      media,
      duration,
      forcePopup,
      isGlobal,
      targetGrades: isGlobal ? targetGrades : [],
      color: 'purple',
      scheduledAt: sch.scheduledAt,
      scheduledTimeLabel: sch.scheduledTimeLabel,
    });

    if (sch.scheduledAt) setIsScheduled(false);
    if (onClose) onClose();
  };

  const handlePreviewQrHere = () => {
    if (!trimmedQr || !onPreviewLocal) return;
    const qrUrl = isQrUrl ? normalizeShareUrl(trimmedQr) : '';
    onPreviewLocal(
      {
        type: 'qr',
        qrValue: qrUrl || trimmedQr,
        title: qrTitle.trim() || 'QR 코드를 스캔해 주세요',
        ...(qrUrl ? { url: qrUrl } : {}),
      },
      duration
    );
    if (onClose) onClose();
  };

  const handleSubmitQueue = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!queueYoutubeId) {
      setStatusMsg('1단계에 유효한 유튜브 영상 링크(youtube.com / youtu.be)를 입력해 주세요.');
      return;
    }
    if (!trimmedQueueQr) {
      setStatusMsg('2단계에 영상 종료 후 띄울 QR 코드 링크(또는 내용)를 입력해 주세요.');
      return;
    }
    const sch = getValidatedSchedule();
    if (!sch) return;
    setStatusMsg('');
    const queueQrUrl = isQueueQrUrl ? normalizeShareUrl(trimmedQueueQr) : '';
    const media: MediaSharePayload = {
      type: 'link',
      url: normalizedQueueVideo,
      title: queueVideoTitle.trim() || '유튜브 영상 시청 후 QR 참여',
      includeQr: false,
      followUpQr: {
        qrValue: queueQrUrl || trimmedQueueQr,
        title: queueQrTitle.trim() || '영상 시청 완료! QR 코드를 스캔해 참여해 주세요',
        ...(queueQrUrl ? { url: queueQrUrl } : {}),
      },
    };

    onSendMedia({
      media,
      duration,
      forcePopup,
      isGlobal,
      targetGrades: isGlobal ? targetGrades : [],
      color: 'rose',
      scheduledAt: sch.scheduledAt,
      scheduledTimeLabel: sch.scheduledTimeLabel,
    });

    if (sch.scheduledAt) setIsScheduled(false);
    if (onClose) onClose();
  };

  const handleSubmitFileShare = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedShareFile) {
      setStatusMsg('전송할 파일(PPT, XLS/XLSX, PDF, HWP 등)을 선택해 주세요.');
      return;
    }
    if (selectedShareFile.size > MAX_SHARE_FILE_BYTES) {
      setStatusMsg(
        `파일 용량이 10MB를 초과합니다 (현재 ${formatFileSize(selectedShareFile.size)}). 10MB 이하 파일만 전송 가능합니다.`
      );
      return;
    }
    const sch = getValidatedSchedule();
    if (!sch) return;

    setStatusMsg('');
    setIsUploadingFile(true);
    setFileUploadProgress(5);
    try {
      const uploaded = await uploadSharedFileToFirebase(firebaseDb, selectedShareFile, (pct) => {
        setFileUploadProgress(pct);
      });
      const ext = uploaded.fileExt;
      const fileColor: 'rose' | 'blue' | 'emerald' | 'amber' | 'purple' =
        ext === 'pdf'
          ? 'rose'
          : ext === 'xls' || ext === 'xlsx' || ext === 'csv'
          ? 'emerald'
          : ext === 'ppt' || ext === 'pptx'
          ? 'amber'
          : 'blue';

      const media: MediaSharePayload = {
        type: 'file',
        fileId: uploaded.fileId,
        fileName: uploaded.fileName,
        fileExt: uploaded.fileExt,
        fileSize: uploaded.fileSize,
        mimeType: uploaded.mimeType,
        title: shareFileTitle.trim() || uploaded.fileName,
      };

      onSendMedia({
        media,
        duration,
        forcePopup,
        isGlobal,
        targetGrades: isGlobal ? targetGrades : [],
        color: fileColor,
        scheduledAt: sch.scheduledAt,
        scheduledTimeLabel: sch.scheduledTimeLabel,
      });

      setSelectedShareFile(null);
      setShareFileTitle('');
      if (sch.scheduledAt) setIsScheduled(false);
      if (onClose) onClose();
    } catch (err: any) {
      setStatusMsg(err?.message || '파일 업로드 중 오류가 발생했습니다.');
    } finally {
      setIsUploadingFile(false);
      setFileUploadProgress(0);
    }
  };

  const renderScheduleTimerBox = () => (
    <div className={`rounded-2xl border p-3 space-y-2.5 transition-colors ${isScheduled ? 'bg-cyan-950/40 border-cyan-400/50' : 'bg-[#111] border-white/10'}`}>
      <div className="flex items-center justify-between flex-wrap gap-2">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={isScheduled}
            onChange={(e) => {
              setIsScheduled(e.target.checked);
              if (e.target.checked) {
                setScheduledTime(getDefaultScheduleTimeStr(5));
              }
              setStatusMsg('');
            }}
            className="w-4 h-4 accent-cyan-400 cursor-pointer"
          />
          <AlarmClock size={15} className={isScheduled ? 'text-cyan-300' : 'text-slate-400'} />
          <span className={`text-xs font-black ${isScheduled ? 'text-cyan-200' : 'text-slate-300'}`}>
            ⏰ 원하는 시간에 예약 송출 (타이머)
          </span>
        </label>
        <div className="flex items-center gap-1 flex-wrap">
          {[1, 3, 5, 10].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => applyQuickScheduleMinutes(m)}
              className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-cyan-500/20 text-cyan-200 border border-white/10 hover:border-cyan-400/40 text-[10px] font-bold cursor-pointer transition-colors"
            >
              +{m}분
            </button>
          ))}
        </div>
      </div>

      {isScheduled && (
        <div className="flex items-center justify-between flex-wrap gap-3 pt-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-cyan-300">송출 시각:</span>
            <input
              type="time"
              value={scheduledTime}
              onChange={(e) => {
                setScheduledTime(e.target.value);
                setStatusMsg('');
              }}
              className="bg-[#0d1821] border border-cyan-400/50 rounded-xl px-3 py-1.5 text-sm font-mono font-black text-white outline-none focus:border-cyan-300 cursor-pointer"
            />
          </div>
          <span className="text-[11px] text-cyan-200/80 font-bold">
            ※ 리모컨을 닫아도 예약 시각에 전자칠판이 자동으로 실행합니다
          </span>
        </div>
      )}
    </div>
  );

  const targetClassLabel = isGlobal
    ? targetGrades.length > 0
      ? `${targetGrades.map((g) => `${g}학년`).join(', ')} 전체 교실`
      : '학교 전체 교실'
    : `${currentGrade}학년 ${currentClass}반`;

  return (
    <div className="space-y-4">
      {/* 4탭 전환: 링크 / QR / 영상→QR 연속(Queue) / 파일 전송 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#111] p-1.5 rounded-2xl border border-white/10">
        <button
          type="button"
          onClick={() => {
            setActiveTab('link');
            setStatusMsg('');
          }}
          className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'link'
              ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Youtube size={15} className="shrink-0" />
          <span className="truncate">유튜브·링크</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('qr');
            setStatusMsg('');
          }}
          className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'qr'
              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <QrCode size={15} className="shrink-0" />
          <span className="truncate">QR 화면</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('queue');
            setStatusMsg('');
          }}
          className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'queue'
              ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-purple-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <ListVideo size={15} className="shrink-0" />
          <span className="truncate">영상→QR</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('file');
            setStatusMsg('');
          }}
          className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'file'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <FolderUp size={15} className="shrink-0" />
          <span className="truncate">파일 전송</span>
        </button>
      </div>

      {activeTab === 'file' ? (
        <form onSubmit={handleSubmitFileShare} className="space-y-4">
          <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-2xl p-3.5 text-xs text-emerald-200 font-bold flex items-start gap-2.5 leading-relaxed break-keep">
            <FileSpreadsheet size={16} className="text-emerald-400 shrink-0 mt-0.5" />
            <span>
              PPT · PPTX · XLS · XLSX · PDF · HWP · HWPX 파일(최대 10MB)을 전자칠판으로 전송하고,
              <br className="hidden sm:inline" /> 클릭 한 번으로 파워포인트·엑셀·PDF·한글을 바로 실행합니다!
            </span>
          </div>

          <input
            ref={shareFileInputRef}
            type="file"
            accept=".ppt,.pptx,.xls,.xlsx,.pdf,.hwp,.hwpx,.doc,.docx,.txt,.csv,.png,.jpg,.jpeg,.webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setSelectedShareFile(f);
                setStatusMsg('');
              }
              e.target.value = '';
            }}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOverFile(true);
            }}
            onDragLeave={() => setIsDragOverFile(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOverFile(false);
              const f = e.dataTransfer?.files?.[0];
              if (f) {
                setSelectedShareFile(f);
                setStatusMsg('');
              }
            }}
            onClick={() => !selectedShareFile && shareFileInputRef.current?.click()}
            className={`rounded-2xl border-2 border-dashed p-5 transition-all ${
              isDragOverFile
                ? 'border-emerald-400 bg-emerald-950/40'
                : selectedShareFile
                ? 'border-emerald-500/40 bg-[#111]'
                : 'border-white/20 bg-[#111] hover:border-emerald-400/60 hover:bg-emerald-950/20 cursor-pointer'
            }`}
          >
            {selectedShareFile ? (
              (() => {
                const ext = getFileExtension(selectedShareFile.name);
                const meta = getFileDisplayMeta(ext);
                const isOverLimit = selectedShareFile.size > MAX_SHARE_FILE_BYTES;
                return (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-12 h-12 rounded-2xl ${meta.badgeColor} text-white flex items-center justify-center text-2xl shadow shrink-0`}>
                        {meta.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-black text-white truncate">{selectedShareFile.name}</div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className="text-[11px] font-bold text-emerald-300">{meta.label}</span>
                          <span className={`text-[11px] font-mono font-bold ${isOverLimit ? 'text-rose-400' : 'text-slate-400'}`}>
                            {formatFileSize(selectedShareFile.size)} {isOverLimit && '(10MB 초과!)'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => shareFileInputRef.current?.click()}
                        className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200 cursor-pointer"
                      >
                        변경
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedShareFile(null)}
                        className="p-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-800 text-rose-300 cursor-pointer"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="flex flex-col items-center justify-center text-center py-3 gap-2">
                <FolderUp size={34} className="text-emerald-400" />
                <div className="text-sm font-black text-white">
                  여기에 파일을 끌어다 놓거나 클릭해서 선택하세요
                </div>
                <div className="text-[11px] text-slate-400 font-bold">
                  지원 형식: PPT, PPTX, XLS, XLSX, PDF, HWP, HWPX, DOC, DOCX, 이미지 (최대 10MB)
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400">
              전자칠판 안내 제목 <span className="text-slate-500">(선택 · 비워두면 파일명 표시)</span>
            </label>
            <input
              type="text"
              value={shareFileTitle}
              onChange={(e) => setShareFileTitle(e.target.value)}
              placeholder="예: 3교시 수업 자료 PPT (클릭해서 파워포인트 실행)"
              className="w-full bg-[#111] border border-white/15 rounded-xl px-4 py-2.5 text-sm font-bold text-white outline-none focus:border-emerald-400"
            />
          </div>

          {/* 공통 전송 옵션 */}
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                <Clock size={13} className="text-amber-400" /> 화면 유지 시간
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { val: 0, label: '닫을 때까지 유지' },
                  { val: 60, label: '1분' },
                  { val: 180, label: '3분' },
                  { val: 300, label: '5분' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setDuration(opt.val)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      duration === opt.val
                        ? 'bg-amber-500 text-black font-black shadow'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="flex items-center gap-1.5 cursor-pointer text-amber-400 bg-amber-950/40 px-2.5 py-1.5 rounded-xl border border-amber-500/30">
                <input
                  type="checkbox"
                  checked={forcePopup}
                  onChange={(e) => setForcePopup(e.target.checked)}
                  className="w-3.5 h-3.5 accent-amber-500 cursor-pointer"
                />
                <span className="text-[11px] font-bold">⚡ 수업 중에도 즉시 띄우기</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer text-emerald-400 bg-emerald-950/40 px-2.5 py-1.5 rounded-xl border border-emerald-500/30">
                <input
                  type="checkbox"
                  checked={isGlobal}
                  onChange={(e) => setIsGlobal(e.target.checked)}
                  className="w-3.5 h-3.5 accent-emerald-500 cursor-pointer"
                />
                <span className="text-[11px] font-bold">전체 교실로 전송</span>
              </label>
            </div>

            {isGlobal && (
              <div className="flex items-center justify-end gap-1 flex-wrap">
                <span className="text-[11px] font-bold text-slate-400 mr-1">대상 학년:</span>
                <button
                  type="button"
                  onClick={() => setTargetGrades([])}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                    targetGrades.length === 0
                      ? 'bg-indigo-600 text-white border-indigo-400'
                      : 'bg-[#1a1a1a] text-slate-400 border-white/10'
                  }`}
                >
                  전체
                </button>
                {gradeArray.map((grade) => {
                  const selected = targetGrades.includes(grade);
                  return (
                    <button
                      key={grade}
                      type="button"
                      onClick={() => {
                        if (selected) {
                          setTargetGrades(targetGrades.filter((g) => g !== grade));
                        } else {
                          const next = [...targetGrades, grade].sort();
                          setTargetGrades(next.length === maxGrade ? [] : next);
                        }
                      }}
                      className={`px-2 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                        selected
                          ? 'bg-indigo-600 text-white border-indigo-400'
                          : 'bg-[#1a1a1a] text-slate-400 border-white/10'
                      }`}
                    >
                      {grade}학년
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {renderScheduleTimerBox()}

          {isUploadingFile && (
            <div className="bg-emerald-950/50 border border-emerald-500/40 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                <span className="flex items-center gap-1.5">
                  <Loader2 size={14} className="animate-spin" />
                  파일 업로드 중...
                </span>
                <span className="font-mono">{fileUploadProgress}%</span>
              </div>
              <div className="w-full h-2 bg-black/50 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all duration-200"
                  style={{ width: `${fileUploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {statusMsg && (
            <div className="text-xs font-bold text-rose-300 bg-rose-950/60 border border-rose-500/40 px-3 py-2 rounded-xl">
              ⚠️ {statusMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={!selectedShareFile || isUploadingFile || (selectedShareFile?.size || 0) > MAX_SHARE_FILE_BYTES}
            className="w-full py-4 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 disabled:opacity-40 text-white font-black rounded-xl text-sm flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.35)] active:scale-95 cursor-pointer disabled:cursor-not-allowed transition-all"
          >
            {isUploadingFile ? (
              <Loader2 size={18} className="animate-spin" />
            ) : isScheduled ? (
              <AlarmClock size={18} />
            ) : (
              <FolderUp size={18} />
            )}
            <span>
              {isUploadingFile
                ? `업로드 중 (${fileUploadProgress}%)...`
                : isScheduled
                ? `${scheduledTime}에 ${targetClassLabel} 파일 예약 송출`
                : `${targetClassLabel} 파일 전송`}
            </span>
          </button>
        </form>
      ) : activeTab === 'queue' ? (
        <form onSubmit={handleSubmitQueue} className="space-y-4">
          <div className="bg-gradient-to-r from-amber-950/40 via-rose-950/30 to-purple-950/40 border border-amber-500/30 rounded-2xl p-3.5 text-xs text-amber-200 font-bold flex items-start gap-2.5 leading-relaxed break-keep">
            <ListVideo size={16} className="text-amber-400 shrink-0 mt-0.5" />
            <span>
              유튜브 영상 10초 뒤 전체화면 재생 <ArrowRight size={12} className="inline mx-0.5" /> 영상 종료 즉시 예약된 QR 코드로 자동 전환됩니다!
            </span>
          </div>

          {/* STEP 1: 유튜브 영상 */}
          <div className="bg-[#111] border border-rose-500/30 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-rose-300 flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px]">STEP 1</span>
                먼저 재생할 유튜브 영상
              </span>
              {queueYoutubeId && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-600/30 text-emerald-300 border border-emerald-500/40">
                  유튜브 감지됨 ✓
                </span>
              )}
            </div>
            <input
              type="text"
              value={queueVideoUrl}
              onChange={(e) => {
                setQueueVideoUrl(e.target.value);
                if (statusMsg) setStatusMsg('');
              }}
              placeholder="유튜브 영상 링크 붙여넣기 (예: https://youtu.be/...)"
              className="w-full bg-[#1a1a1a] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-rose-400"
            />
            <div className="flex items-center gap-3">
              {queueYoutubeId && (
                <img
                  src={`https://img.youtube.com/vi/${queueYoutubeId}/hqdefault.jpg`}
                  alt="Queue YouTube thumbnail"
                  className="w-24 h-14 object-cover rounded-xl border border-rose-500/40 shrink-0"
                />
              )}
              <input
                type="text"
                value={queueVideoTitle}
                onChange={(e) => setQueueVideoTitle(e.target.value)}
                placeholder="영상 제목 / 안내 (선택, 예: 디지털 윤리 교육 영상)"
                className="flex-1 bg-[#1a1a1a] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-rose-400"
              />
            </div>
          </div>

          {/* STEP 2: 영상 종료 후 자동 표시할 QR */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOverQueueQr(true);
            }}
            onDragLeave={() => setIsDragOverQueueQr(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOverQueueQr(false);
              const file = e.dataTransfer?.files?.[0];
              if (file) handleExtractQrFile(file, 'queue');
            }}
            className={`bg-[#111] border rounded-2xl p-4 space-y-3 transition-colors ${
              isDragOverQueueQr
                ? 'border-purple-400 bg-purple-950/30 ring-2 ring-purple-500/40'
                : 'border-purple-500/30'
            }`}
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-black text-purple-300 flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-purple-600 text-white text-[10px]">STEP 2</span>
                영상 종료 직후 자동 띄울 QR 코드
              </span>
              <div className="flex items-center gap-2">
                <input
                  ref={queueQrFileInputRef}
                  type="file"
                  accept=".pdf,application/pdf,image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleExtractQrFile(file, 'queue');
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={isExtractingQr}
                  onClick={() => queueQrFileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-400/40 text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  title="PDF 공문이나 QR 캡처 이미지를 올리면 QR 코드를 자동으로 추출합니다"
                >
                  {isExtractingQr ? <Loader2 size={12} className="animate-spin" /> : <FileUp size={12} />}
                  <span>PDF·이미지 QR 추출</span>
                </button>
                {trimmedQueueQr && (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-purple-600/30 text-purple-200 border border-purple-400/40">
                    QR 준비됨 ✓
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  value={queueQrValue}
                  onChange={(e) => {
                    setQueueQrValue(e.target.value);
                    if (statusMsg) setStatusMsg('');
                  }}
                  onPaste={(e) => handlePasteQrImage(e, 'queue')}
                  placeholder="QR 링크 입력, 또는 PDF/이미지 드래그·드롭 / Ctrl+V"
                  className="w-full bg-[#1a1a1a] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-purple-400"
                />
                <input
                  type="text"
                  value={queueQrTitle}
                  onChange={(e) => setQueueQrTitle(e.target.value)}
                  placeholder="QR 상단 안내 문구 (선택, 예: 영상 시청 후 설문에 참여하세요!)"
                  className="w-full bg-[#1a1a1a] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-purple-400"
                />
              </div>
              {trimmedQueueQr && (
                <div className="shrink-0 flex justify-center">
                  <QrCodeImage
                    value={isQueueQrUrl ? normalizeShareUrl(trimmedQueueQr) : trimmedQueueQr}
                    size={96}
                    className="!p-1.5 !rounded-xl"
                  />
                </div>
              )}
            </div>
            {isExtractingQr && extractProgressMsg && (
              <div className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                <Loader2 size={14} className="animate-spin shrink-0" />
                <span>{extractProgressMsg}</span>
              </div>
            )}
            {!isExtractingQr && extractInfoMsg && (
              <div className="text-xs font-bold text-emerald-300 bg-emerald-950/50 border border-emerald-500/30 px-3 py-2 rounded-xl space-y-1.5">
                <div>{extractInfoMsg}</div>
                {extractedCandidates.length > 1 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {extractedCandidates.map((cand, idx) => (
                      <button
                        key={`${cand.value}-${idx}`}
                        type="button"
                        onClick={() => setQueueQrValue(cand.value)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer truncate max-w-[240px] ${
                          queueQrValue === cand.value
                            ? 'bg-purple-600 text-white border-purple-300'
                            : 'bg-black/40 text-slate-300 border-white/15 hover:bg-white/10'
                        }`}
                        title={cand.value}
                      >
                        #{idx + 1} {cand.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 공통 전송 옵션 */}
          <div className="space-y-2.5 pt-1 border-t border-white/10">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="flex items-center gap-1.5 cursor-pointer text-amber-400 bg-amber-950/40 px-2.5 py-1.5 rounded-xl border border-amber-500/30">
                <input
                  type="checkbox"
                  checked={forcePopup}
                  onChange={(e) => setForcePopup(e.target.checked)}
                  className="w-3.5 h-3.5 accent-amber-500 cursor-pointer"
                />
                <span className="text-[11px] font-bold">⚡ 수업 중에도 즉시 띄우기</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer text-emerald-400 bg-emerald-950/40 px-2.5 py-1.5 rounded-xl border border-emerald-500/30">
                <input
                  type="checkbox"
                  checked={isGlobal}
                  onChange={(e) => setIsGlobal(e.target.checked)}
                  className="w-3.5 h-3.5 accent-emerald-500 cursor-pointer"
                />
                <span className="text-[11px] font-bold">전체 교실로 전송</span>
              </label>
            </div>

            {isGlobal && (
              <div className="flex items-center justify-end gap-1 flex-wrap">
                <span className="text-[11px] font-bold text-slate-400 mr-1">대상 학년:</span>
                <button
                  type="button"
                  onClick={() => setTargetGrades([])}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                    targetGrades.length === 0
                      ? 'bg-indigo-600 text-white border-indigo-400'
                      : 'bg-[#1a1a1a] text-slate-400 border-white/10'
                  }`}
                >
                  전체
                </button>
                {gradeArray.map((grade) => {
                  const selected = targetGrades.includes(grade);
                  return (
                    <button
                      key={grade}
                      type="button"
                      onClick={() => {
                        if (selected) {
                          setTargetGrades(targetGrades.filter((g) => g !== grade));
                        } else {
                          const next = [...targetGrades, grade].sort();
                          setTargetGrades(next.length === maxGrade ? [] : next);
                        }
                      }}
                      className={`px-2 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                        selected
                          ? 'bg-indigo-600 text-white border-indigo-400'
                          : 'bg-[#1a1a1a] text-slate-400 border-white/10'
                      }`}
                    >
                      {grade}학년
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {renderScheduleTimerBox()}

          {statusMsg && (
            <div className="text-xs font-bold text-rose-300 bg-rose-950/60 border border-rose-500/40 px-3 py-2 rounded-xl">
              ⚠️ {statusMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={!queueYoutubeId || !trimmedQueueQr}
            className="w-full py-4 px-4 bg-gradient-to-r from-amber-500 via-rose-600 to-purple-600 hover:brightness-110 disabled:opacity-40 text-white font-black rounded-xl text-sm flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(225,29,72,0.35)] active:scale-95 cursor-pointer disabled:cursor-not-allowed transition-all"
          >
            {isScheduled ? <AlarmClock size={18} /> : <ListVideo size={18} />}
            <span>
              {isScheduled
                ? `${scheduledTime}에 ${targetClassLabel} 영상 → QR 예약 송출`
                : `${targetClassLabel} 영상 → QR 연속(Queue) 전송`}
            </span>
          </button>
        </form>
      ) : activeTab === 'link' ? (
        <form onSubmit={handleSubmitLink} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Link2 size={14} className="text-rose-400" />
              유튜브 또는 웹 링크 주소
            </label>
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => {
                setLinkUrl(e.target.value);
                if (statusMsg) setStatusMsg('');
              }}
              placeholder="예: https://www.youtube.com/watch?v=... 또는 패들렛/설문 링크"
              className="w-full bg-[#111] border border-white/20 rounded-xl px-4 py-3 text-sm font-bold text-white outline-none focus:border-rose-400"
            />
          </div>

          {/* 링크 실시간 미리보기 */}
          {isLinkValid && (
            <div className="bg-[#111] border border-white/10 rounded-2xl p-3 flex items-center gap-3">
              {youtubeId ? (
                <img
                  src={`https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`}
                  alt="YouTube thumbnail"
                  className="w-28 h-16 object-cover rounded-xl border border-rose-500/40 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-blue-950/70 border border-blue-500/40 flex items-center justify-center text-blue-300 shrink-0">
                  <Globe size={22} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      youtubeId
                        ? 'bg-rose-600/30 text-rose-300 border border-rose-500/40'
                        : 'bg-blue-600/30 text-blue-300 border border-blue-500/40'
                    }`}
                  >
                    {youtubeId ? 'YouTube 감지됨' : getDisplayDomain(normalizedLink)}
                  </span>
                </div>
                <p className="text-xs text-slate-300 truncate font-mono">{normalizedLink}</p>
              </div>
              {linkIncludeQr && (
                <div className="shrink-0 hidden sm:block">
                  <QrCodeImage value={normalizedLink} size={64} className="!p-1 !rounded-lg" />
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400">
              화면에 표시할 제목 / 안내 문구 <span className="text-slate-500">(선택)</span>
            </label>
            <input
              type="text"
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              placeholder="예: 2교시 과학 실험 참고 영상 (클릭해서 재생)"
              className="w-full bg-[#111] border border-white/15 rounded-xl px-4 py-2.5 text-sm font-bold text-white outline-none focus:border-rose-400"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-300 bg-[#111] px-3.5 py-2.5 rounded-xl border border-white/10 hover:border-white/20">
            <input
              type="checkbox"
              checked={linkIncludeQr}
              onChange={(e) => setLinkIncludeQr(e.target.checked)}
              className="w-4 h-4 accent-purple-500 cursor-pointer"
            />
            <span>📱 전자칠판 링크 팝업에 학생 스캔용 QR 코드도 함께 표시</span>
          </label>

          {/* 공통 전송 옵션 */}
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                <Clock size={13} className="text-amber-400" /> 화면 유지 시간
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { val: 0, label: '닫을 때까지 유지' },
                  { val: 60, label: '1분' },
                  { val: 180, label: '3분' },
                  { val: 300, label: '5분' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setDuration(opt.val)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      duration === opt.val
                        ? 'bg-amber-500 text-black font-black shadow'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="flex items-center gap-1.5 cursor-pointer text-amber-400 bg-amber-950/40 px-2.5 py-1.5 rounded-xl border border-amber-500/30">
                <input
                  type="checkbox"
                  checked={forcePopup}
                  onChange={(e) => setForcePopup(e.target.checked)}
                  className="w-3.5 h-3.5 accent-amber-500 cursor-pointer"
                />
                <span className="text-[11px] font-bold">⚡ 수업 중에도 즉시 띄우기</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer text-emerald-400 bg-emerald-950/40 px-2.5 py-1.5 rounded-xl border border-emerald-500/30">
                <input
                  type="checkbox"
                  checked={isGlobal}
                  onChange={(e) => setIsGlobal(e.target.checked)}
                  className="w-3.5 h-3.5 accent-emerald-500 cursor-pointer"
                />
                <span className="text-[11px] font-bold">전체 교실로 전송</span>
              </label>
            </div>

            {isGlobal && (
              <div className="flex items-center justify-end gap-1 flex-wrap">
                <span className="text-[11px] font-bold text-slate-400 mr-1">대상 학년:</span>
                <button
                  type="button"
                  onClick={() => setTargetGrades([])}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                    targetGrades.length === 0
                      ? 'bg-indigo-600 text-white border-indigo-400'
                      : 'bg-[#1a1a1a] text-slate-400 border-white/10'
                  }`}
                >
                  전체
                </button>
                {gradeArray.map((grade) => {
                  const selected = targetGrades.includes(grade);
                  return (
                    <button
                      key={grade}
                      type="button"
                      onClick={() => {
                        if (selected) {
                          setTargetGrades(targetGrades.filter((g) => g !== grade));
                        } else {
                          const next = [...targetGrades, grade].sort();
                          setTargetGrades(next.length === maxGrade ? [] : next);
                        }
                      }}
                      className={`px-2 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                        selected
                          ? 'bg-indigo-600 text-white border-indigo-400'
                          : 'bg-[#1a1a1a] text-slate-400 border-white/10'
                      }`}
                    >
                      {grade}학년
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {renderScheduleTimerBox()}

          {statusMsg && (
            <div className="text-xs font-bold text-rose-300 bg-rose-950/60 border border-rose-500/40 px-3 py-2 rounded-xl">
              ⚠️ {statusMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {isLinkValid ? (
              <a
                href={normalizedLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => handleExternalLinkClick(e, normalizedLink)}
                className="py-3.5 px-4 bg-[#222] hover:bg-[#2d2d2d] text-white font-bold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 border border-white/15 cursor-pointer transition-colors no-underline"
              >
                <ExternalLink size={16} className="text-emerald-400 shrink-0" />
                <span>크롬/엣지에서 바로 열기</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="py-3.5 px-4 bg-[#222] opacity-40 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 border border-white/15 cursor-not-allowed"
              >
                <ExternalLink size={16} className="text-emerald-400 shrink-0" />
                <span>크롬/엣지에서 바로 열기</span>
              </button>
            )}

            <button
              type="submit"
              disabled={!isLinkValid}
              className="py-3.5 px-4 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 disabled:opacity-40 text-white font-black rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_0_18px_rgba(225,29,72,0.35)] active:scale-95 cursor-pointer disabled:cursor-not-allowed transition-all"
            >
              {isScheduled ? <AlarmClock size={16} className="shrink-0" /> : <Send size={16} className="shrink-0" />}
              <span>
                {isScheduled
                  ? `${scheduledTime} ${targetClassLabel} 예약 송출`
                  : `${targetClassLabel} 링크 전송`}
              </span>
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSubmitQr} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-7 space-y-3">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOverQr(true);
                }}
                onDragLeave={() => setIsDragOverQr(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOverQr(false);
                  const file = e.dataTransfer?.files?.[0];
                  if (file) handleExtractQrFile(file, 'qr');
                }}
                className="space-y-1.5"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <QrCode size={14} className="text-purple-400" />
                    QR 코드로 변환할 링크(URL) 또는 내용
                  </label>
                  <input
                    ref={qrFileInputRef}
                    type="file"
                    accept=".pdf,application/pdf,image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleExtractQrFile(file, 'qr');
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    disabled={isExtractingQr}
                    onClick={() => qrFileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-400/40 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                    title="공문 PDF나 QR 이미지를 올리면 QR 코드를 자동으로 추출합니다"
                  >
                    {isExtractingQr ? <Loader2 size={13} className="animate-spin" /> : <FileUp size={13} />}
                    <span>PDF · 이미지에서 QR 추출</span>
                  </button>
                </div>
                <textarea
                  value={qrValue}
                  onChange={(e) => {
                    setQrValue(e.target.value);
                    if (statusMsg) setStatusMsg('');
                  }}
                  onPaste={(e) => handlePasteQrImage(e, 'qr')}
                  placeholder={
                    isDragOverQr
                      ? '여기에 PDF 또는 이미지를 놓으면 QR을 자동 추출합니다!'
                      : '예: https://forms.gle/... 또는 PDF/이미지 드래그·드롭, 캡처 이미지 Ctrl+V 붙여넣기'
                  }
                  className={`w-full h-24 bg-[#111] border rounded-xl p-3.5 text-sm font-bold text-white outline-none resize-none leading-relaxed transition-colors ${
                    isDragOverQr
                      ? 'border-purple-400 bg-purple-950/30 ring-2 ring-purple-500/40'
                      : 'border-white/20 focus:border-purple-400'
                  }`}
                />
                {isExtractingQr && extractProgressMsg && (
                  <div className="text-xs font-bold text-purple-300 flex items-center gap-1.5 px-1">
                    <Loader2 size={14} className="animate-spin shrink-0" />
                    <span>{extractProgressMsg}</span>
                  </div>
                )}
                {!isExtractingQr && extractInfoMsg && (
                  <div className="text-xs font-bold text-emerald-300 bg-emerald-950/50 border border-emerald-500/30 px-3 py-2 rounded-xl space-y-1.5">
                    <div>{extractInfoMsg}</div>
                    {extractedCandidates.length > 1 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {extractedCandidates.map((cand, idx) => (
                          <button
                            key={`${cand.value}-${idx}`}
                            type="button"
                            onClick={() => setQrValue(cand.value)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer truncate max-w-[240px] ${
                              qrValue === cand.value
                                ? 'bg-purple-600 text-white border-purple-300'
                                : 'bg-black/40 text-slate-300 border-white/15 hover:bg-white/10'
                            }`}
                            title={cand.value}
                          >
                            #{idx + 1} {cand.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400">
                  전자칠판 상단 안내 제목 <span className="text-slate-500">(선택)</span>
                </label>
                <input
                  type="text"
                  value={qrTitle}
                  onChange={(e) => setQrTitle(e.target.value)}
                  placeholder="예: 스마트폰으로 QR을 스캔해 설문에 참여하세요!"
                  className="w-full bg-[#111] border border-white/15 rounded-xl px-4 py-2.5 text-sm font-bold text-white outline-none focus:border-purple-400"
                />
              </div>
            </div>

            {/* 실시간 QR 미리보기 */}
            <div className="md:col-span-5 bg-[#111] border border-purple-500/30 rounded-2xl p-4 flex flex-col items-center justify-center text-center min-h-[210px]">
              {trimmedQr ? (
                <>
                  <QrCodeImage
                    value={isQrUrl ? normalizeShareUrl(trimmedQr) : trimmedQr}
                    size={164}
                  />
                  <span className="text-[11px] font-bold text-purple-300 mt-2.5 truncate max-w-full">
                    {qrTitle.trim() || '실시간 QR 미리보기'}
                  </span>
                </>
              ) : (
                <div className="flex flex-col items-center gap-2 text-slate-500">
                  <QrCode size={42} className="opacity-40" />
                  <span className="text-xs font-bold">주소를 입력하면<br />QR이 즉시 생성됩니다</span>
                </div>
              )}
            </div>
          </div>

          {/* 공통 전송 옵션 */}
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                <Clock size={13} className="text-amber-400" /> 화면 유지 시간
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { val: 0, label: '닫을 때까지 유지' },
                  { val: 60, label: '1분' },
                  { val: 180, label: '3분' },
                  { val: 300, label: '5분' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setDuration(opt.val)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      duration === opt.val
                        ? 'bg-amber-500 text-black font-black shadow'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="flex items-center gap-1.5 cursor-pointer text-amber-400 bg-amber-950/40 px-2.5 py-1.5 rounded-xl border border-amber-500/30">
                <input
                  type="checkbox"
                  checked={forcePopup}
                  onChange={(e) => setForcePopup(e.target.checked)}
                  className="w-3.5 h-3.5 accent-amber-500 cursor-pointer"
                />
                <span className="text-[11px] font-bold">⚡ 수업 중에도 즉시 띄우기</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer text-emerald-400 bg-emerald-950/40 px-2.5 py-1.5 rounded-xl border border-emerald-500/30">
                <input
                  type="checkbox"
                  checked={isGlobal}
                  onChange={(e) => setIsGlobal(e.target.checked)}
                  className="w-3.5 h-3.5 accent-emerald-500 cursor-pointer"
                />
                <span className="text-[11px] font-bold">전체 교실로 전송</span>
              </label>
            </div>

            {isGlobal && (
              <div className="flex items-center justify-end gap-1 flex-wrap">
                <span className="text-[11px] font-bold text-slate-400 mr-1">대상 학년:</span>
                <button
                  type="button"
                  onClick={() => setTargetGrades([])}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                    targetGrades.length === 0
                      ? 'bg-indigo-600 text-white border-indigo-400'
                      : 'bg-[#1a1a1a] text-slate-400 border-white/10'
                  }`}
                >
                  전체
                </button>
                {gradeArray.map((grade) => {
                  const selected = targetGrades.includes(grade);
                  return (
                    <button
                      key={grade}
                      type="button"
                      onClick={() => {
                        if (selected) {
                          setTargetGrades(targetGrades.filter((g) => g !== grade));
                        } else {
                          const next = [...targetGrades, grade].sort();
                          setTargetGrades(next.length === maxGrade ? [] : next);
                        }
                      }}
                      className={`px-2 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                        selected
                          ? 'bg-indigo-600 text-white border-indigo-400'
                          : 'bg-[#1a1a1a] text-slate-400 border-white/10'
                      }`}
                    >
                      {grade}학년
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {renderScheduleTimerBox()}

          {statusMsg && (
            <div className="text-xs font-bold text-rose-300 bg-rose-950/60 border border-rose-500/40 px-3 py-2 rounded-xl">
              ⚠️ {statusMsg}
            </div>
          )}

          <div className={`grid grid-cols-1 ${onPreviewLocal ? 'sm:grid-cols-2' : ''} gap-2.5 pt-1`}>
            {onPreviewLocal && (
              <button
                type="button"
                onClick={handlePreviewQrHere}
                disabled={!trimmedQr}
                className="py-3.5 px-4 bg-[#222] hover:bg-[#2d2d2d] disabled:opacity-40 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 border border-white/15 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <Maximize2 size={16} className="text-purple-400 shrink-0" />
                <span>이 화면에 크게 띄우기</span>
              </button>
            )}

            <button
              type="submit"
              disabled={!trimmedQr}
              className="py-3.5 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-40 text-white font-black rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_0_18px_rgba(147,51,234,0.35)] active:scale-95 cursor-pointer disabled:cursor-not-allowed transition-all"
            >
              {isScheduled ? <AlarmClock size={16} className="shrink-0" /> : <QrCode size={16} className="shrink-0" />}
              <span>
                {isScheduled
                  ? `${scheduledTime} ${targetClassLabel} QR 예약 송출`
                  : `${targetClassLabel} QR 화면 전송`}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* ⏰ 예약된 송출 목록 */}
      {scheduledItems.length > 0 && (
        <div className="mt-4 pt-4 border-t border-white/10 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
              <AlarmClock size={15} />
              예약된 송출 목록 ({scheduledItems.length}건)
            </span>
            <span className="text-[10px] text-slate-400 font-bold">
              지정 시각에 자동 송출됩니다
            </span>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {scheduledItems.map((item) => {
              const remainSec = Math.max(0, Math.ceil((item.scheduledAt - nowTick) / 1000));
              const remMin = Math.floor(remainSec / 60);
              const remS = remainSec % 60;
              const remText =
                remainSec <= 0
                  ? '송출 중...'
                  : remMin > 0
                  ? `${remMin}분 ${remS}초 후`
                  : `${remS}초 후`;
              const m = item.payload?.media as MediaSharePayload | undefined;
              const badge = m?.type === 'file'
                ? `📁 ${(m.fileExt || '파일').toUpperCase()}`
                : m?.followUpQr
                ? '영상→QR Queue'
                : m?.type === 'qr'
                ? 'QR 코드'
                : '유튜브·링크';
              return (
                <div
                  key={item.id}
                  className="bg-[#111] border border-cyan-500/30 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                      <span className="text-xs font-mono font-black text-cyan-300 bg-cyan-950/70 px-2 py-0.5 rounded border border-cyan-500/30">
                        {item.scheduledTimeLabel}
                      </span>
                      <span className="text-[10px] font-bold text-amber-300">{remText}</span>
                      <span className="text-[10px] font-bold text-slate-300 bg-white/10 px-1.5 py-0.5 rounded">
                        {item.targetLabel}
                      </span>
                      <span className="text-[10px] font-bold text-purple-300 bg-purple-950/60 px-1.5 py-0.5 rounded border border-purple-500/30">
                        {badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-200 font-bold truncate">
                      {m?.title || item.payload?.text || m?.url || m?.qrValue}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onFireScheduledNow && (
                      <button
                        type="button"
                        onClick={() => onFireScheduledNow(item)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                        title="예약을 기다리지 않고 지금 바로 송출"
                      >
                        바로 송출
                      </button>
                    )}
                    {onCancelScheduled && (
                      <button
                        type="button"
                        onClick={() => onCancelScheduled(item.id)}
                        className="p-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-800 text-rose-300 hover:text-white border border-rose-700/50 cursor-pointer"
                        title="예약 취소"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const MediaSharePopupContent: React.FC<{
  media: MediaSharePayload;
  popupStyles: {
    hex: string;
    bgDark: string;
    bgBadge: string;
    textBadge: string;
    textMain: string;
    shadow: string;
    icon: string;
  };
  firebaseDb?: any;
  onAfterOpenBrowser?: () => void;
  onVideoPlayStart?: () => void;
  onClosePopup?: () => void;
  onSwitchToMedia?: (nextMedia: MediaSharePayload) => void;
  autoPlayYouTubeSeconds?: number;
}> = ({
  media,
  popupStyles,
  firebaseDb,
  onAfterOpenBrowser,
  onVideoPlayStart,
  onClosePopup,
  onSwitchToMedia,
  autoPlayYouTubeSeconds,
}) => {
  const [copied, setCopied] = useState(false);
  const [isYouTubePlaying, setIsYouTubePlaying] = useState(false);
  const [autoPlayCancelled, setAutoPlayCancelled] = useState(false);
  const [isFileLoading, setIsFileLoading] = useState(false);
  const [fileLoadProgress, setFileLoadProgress] = useState(0);
  const [fileActionNotice, setFileActionNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pdfOverlayData, setPdfOverlayData] = useState<{ blobUrl: string; fileName: string; base64Data: string; mimeType: string } | null>(null);
  const onVideoPlayStartRef = useRef(onVideoPlayStart);
  onVideoPlayStartRef.current = onVideoPlayStart;
  const onClosePopupRef = useRef(onClosePopup);
  onClosePopupRef.current = onClosePopup;
  const onSwitchToMediaRef = useRef(onSwitchToMedia);
  onSwitchToMediaRef.current = onSwitchToMedia;

  useEffect(() => {
    return () => {
      if (pdfOverlayData?.blobUrl) {
        URL.revokeObjectURL(pdfOverlayData.blobUrl);
      }
    };
  }, [pdfOverlayData]);

  const linkTarget = media.url ? normalizeShareUrl(media.url) : '';
  const youtubeId = linkTarget ? extractYouTubeVideoId(linkTarget) : null;
  const youtubeEmbedUrl = linkTarget ? buildYouTubeEmbedUrl(linkTarget) : null;
  const qrContent = media.qrValue || linkTarget;
  const followUpQr = media.followUpQr;

  const handleCloseVideoToMain = () => {
    setIsYouTubePlaying(false);
    if (onClosePopupRef.current) {
      onClosePopupRef.current();
    }
  };

  const handleJumpToFollowUpQr = () => {
    setIsYouTubePlaying(false);
    if (followUpQr && onSwitchToMediaRef.current) {
      onSwitchToMediaRef.current({
        type: 'qr',
        qrValue: followUpQr.qrValue,
        title: followUpQr.title || 'QR 코드를 스캔해 주세요',
        ...(followUpQr.url ? { url: followUpQr.url } : {}),
      });
    } else if (onClosePopupRef.current) {
      onClosePopupRef.current();
    }
  };

  const handleYouTubeEnded = () => {
    if (followUpQr && onSwitchToMediaRef.current) {
      handleJumpToFollowUpQr();
    } else {
      handleCloseVideoToMain();
    }
  };

  const shouldAutoPlay =
    media.type === 'link' &&
    Boolean(youtubeEmbedUrl) &&
    Boolean(autoPlayYouTubeSeconds && autoPlayYouTubeSeconds > 0);

  const [autoPlayCountdown, setAutoPlayCountdown] = useState<number | null>(
    shouldAutoPlay ? (autoPlayYouTubeSeconds || 10) : null
  );

  // 새 유튜브 링크가 도착할 때만 상태 초기화
  useEffect(() => {
    setIsYouTubePlaying(false);
    setAutoPlayCancelled(false);
    if (shouldAutoPlay) {
      setAutoPlayCountdown(autoPlayYouTubeSeconds || 10);
    } else {
      setAutoPlayCountdown(null);
    }
  }, [linkTarget, media.type, shouldAutoPlay, autoPlayYouTubeSeconds]);

  // 실제 시각(Date.now) 기반 정밀 카운트다운 (부모 리렌더링 영향 없이 정확히 10초)
  useEffect(() => {
    if (!shouldAutoPlay || autoPlayCancelled || isYouTubePlaying) {
      return;
    }
    const totalSec = autoPlayYouTubeSeconds || 10;
    const deadline = Date.now() + totalSec * 1000;
    setAutoPlayCountdown(totalSec);

    const interval = setInterval(() => {
      const remainingMs = deadline - Date.now();
      if (remainingMs <= 0) {
        clearInterval(interval);
        setAutoPlayCancelled(true);
        setAutoPlayCountdown(null);
        if (onVideoPlayStartRef.current) onVideoPlayStartRef.current();
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        }
        setIsYouTubePlaying(true);
      } else {
        const nextSec = Math.ceil(remainingMs / 1000);
        setAutoPlayCountdown((prev) => (prev !== nextSec ? nextSec : prev));
      }
    }, 200);

    return () => clearInterval(interval);
  }, [linkTarget, shouldAutoPlay, autoPlayCancelled, isYouTubePlaying, autoPlayYouTubeSeconds]);

  const handleStartFullscreenYouTube = () => {
    if (!youtubeEmbedUrl) return;
    setAutoPlayCancelled(true);
    setAutoPlayCountdown(null);
    if (onVideoPlayStartRef.current) onVideoPlayStartRef.current();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
    setIsYouTubePlaying(true);
  };

  const handleCopy = async () => {
    const textToCopy = linkTarget || qrContent;
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors on non-https environments
    }
  };

  if (media.type === 'file') {
    const fileExt = (media.fileExt || getFileExtension(media.fileName || '')).toLowerCase();
    const fileName = media.fileName || '수업자료';
    const fileMeta = getFileDisplayMeta(fileExt);
    const isPdf = fileExt === 'pdf';

    const fetchFilePayload = async () => {
      if (!media.fileId) {
        throw new Error('파일 ID가 누락되었습니다.');
      }
      setIsFileLoading(true);
      setFileLoadProgress(10);
      setFileActionNotice(null);
      try {
        const res = await downloadSharedFileFromFirebase(
          firebaseDb,
          media.fileId,
          fileName,
          media.mimeType || 'application/octet-stream',
          (pct) => setFileLoadProgress(pct)
        );
        return res;
      } finally {
        setIsFileLoading(false);
        setFileLoadProgress(0);
      }
    };

    const handleOpenNativeOrDownload = async (forceDownloadOnly = false) => {
      try {
        const loaded = await fetchFilePayload();
        if (!forceDownloadOnly) {
          const ipc = (window as any).electron?.ipcRenderer;
          if (ipc?.invoke) {
            try {
              const res = await ipc.invoke('save-and-open-file', {
                fileName: loaded.fileName,
                base64Data: loaded.base64Data,
              });
              if (res?.success) {
                setFileActionNotice({
                  type: 'ok',
                  text: `✅ ${fileMeta.openButtonLabel} 완료! (다운로드\\SchoolCall 폴더에 저장됨)`,
                });
                return;
              }
            } catch {
              // 구버전 .exe에는 save-and-open-file 핸들러가 없으므로 브라우저 다운로드로 자동 폴백
            }
          }
        }
        triggerBrowserDownload(loaded.fileName, loaded.base64Data, loaded.mimeType);
        setFileActionNotice({
          type: 'ok',
          text: forceDownloadOnly
            ? '📥 다운로드 폴더에 저장했습니다!'
            : '📥 다운로드 폴더에 저장했습니다! 브라우저 다운로드 목록에서 클릭해 실행하세요.',
        });
      } catch (err: any) {
        setFileActionNotice({ type: 'err', text: err?.message || '파일 열기에 실패했습니다.' });
      }
    };

    const handleOpenPdfFullscreen = async () => {
      try {
        const loaded = await fetchFilePayload();
        if (onVideoPlayStartRef.current) onVideoPlayStartRef.current();
        const blob = base64ToBlob(loaded.base64Data, 'application/pdf');
        const blobUrl = URL.createObjectURL(blob);
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        }
        setPdfOverlayData({
          blobUrl,
          fileName: loaded.fileName,
          base64Data: loaded.base64Data,
          mimeType: 'application/pdf',
        });
      } catch (err: any) {
        setFileActionNotice({ type: 'err', text: err?.message || 'PDF 불러오기에 실패했습니다.' });
      }
    };

    return (
      <div className="w-full flex flex-col items-center gap-6 relative z-10 py-2">
        <div
          className="inline-flex items-center gap-2 px-6 py-2 rounded-full border-2 text-lg font-black shadow-sm"
          style={{
            backgroundColor: popupStyles.bgBadge,
            borderColor: `${popupStyles.hex}45`,
            color: popupStyles.textBadge,
          }}
        >
          <span>{fileMeta.emoji}</span>
          <span>수업 파일이 도착했습니다 ({fileMeta.label})</span>
        </div>

        {media.title && media.title !== fileName && (
          <h3
            className="text-3xl md:text-4xl font-black tracking-tight break-keep text-center max-w-3xl"
            style={{ color: popupStyles.textMain }}
          >
            {media.title}
          </h3>
        )}

        <button
          type="button"
          disabled={isFileLoading}
          onClick={() => (isPdf ? handleOpenPdfFullscreen() : handleOpenNativeOrDownload(false))}
          className="w-full max-w-2xl bg-white rounded-3xl border-[3px] p-7 shadow-xl hover:shadow-2xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60 flex flex-col sm:flex-row items-center gap-5 text-left"
          style={{ borderColor: `${popupStyles.hex}45` }}
        >
          <div className={`w-20 h-20 rounded-3xl ${fileMeta.badgeColor} text-white flex items-center justify-center text-4xl shadow-lg shrink-0`}>
            {fileMeta.emoji}
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="text-2xl font-black text-slate-900 break-all leading-snug">
              {fileName}
            </div>
            <div className="flex items-center justify-center sm:justify-start gap-2.5 mt-2 flex-wrap">
              <span className={`px-3 py-1 rounded-full text-xs font-black text-white ${fileMeta.badgeColor}`}>
                {fileExt.toUpperCase()}
              </span>
              <span className="text-sm font-mono font-bold text-slate-500">
                {formatFileSize(media.fileSize)}
              </span>
              <span className="text-xs font-bold text-slate-500">
                · 클릭하면 {isPdf ? '전체화면 PDF 뷰어로 바로 열립니다' : '해당 프로그램으로 바로 실행됩니다'}
              </span>
            </div>
          </div>
        </button>

        {isFileLoading && (
          <div className="w-full max-w-md bg-white/90 rounded-2xl p-3 border border-slate-200 shadow space-y-1.5">
            <div className="flex items-center justify-between text-xs font-black text-slate-700">
              <span className="flex items-center gap-1.5">
                <Loader2 size={15} className="animate-spin text-emerald-600" />
                파일을 불러오는 중...
              </span>
              <span className="font-mono">{fileLoadProgress}%</span>
            </div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-200"
                style={{ width: `${fileLoadProgress}%` }}
              />
            </div>
          </div>
        )}

        {fileActionNotice && (
          <div
            className={`px-5 py-2.5 rounded-2xl text-sm font-black border ${
              fileActionNotice.type === 'ok'
                ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                : 'bg-rose-100 text-rose-900 border-rose-400'
            }`}
          >
            {fileActionNotice.text}
          </div>
        )}

        <div className="flex items-center justify-center gap-3 flex-wrap w-full">
          {isPdf ? (
            <>
              <button
                type="button"
                disabled={isFileLoading}
                onClick={handleOpenPdfFullscreen}
                className="px-10 py-5 bg-gradient-to-r from-rose-600 to-red-600 hover:brightness-110 disabled:opacity-50 text-white font-black rounded-2xl text-2xl flex items-center gap-3 shadow-2xl active:scale-95 cursor-pointer transition-all"
              >
                <Maximize2 size={26} />
                <span>PDF 전체화면 바로 보기</span>
              </button>
              <button
                type="button"
                disabled={isFileLoading}
                onClick={() => handleOpenNativeOrDownload(false)}
                className="px-6 py-5 bg-slate-900/15 hover:bg-slate-900/25 font-bold rounded-2xl text-base flex items-center gap-2 cursor-pointer transition-colors"
                style={{ color: popupStyles.textMain }}
              >
                <ExternalLink size={20} />
                <span>기본 앱으로 열기</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={isFileLoading}
              onClick={() => handleOpenNativeOrDownload(false)}
              className="px-10 py-5 bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 hover:brightness-110 disabled:opacity-50 text-white font-black rounded-2xl text-2xl flex items-center gap-3 shadow-2xl active:scale-95 cursor-pointer transition-all"
            >
              <ExternalLink size={26} strokeWidth={2.75} />
              <span>{fileMeta.openButtonLabel}</span>
            </button>
          )}
          <button
            type="button"
            disabled={isFileLoading}
            onClick={() => handleOpenNativeOrDownload(true)}
            className="px-6 py-5 bg-slate-900/10 hover:bg-slate-900/20 font-bold rounded-2xl text-base flex items-center gap-2 cursor-pointer transition-colors"
            style={{ color: popupStyles.textMain }}
          >
            <Download size={20} />
            <span>다운로드 저장</span>
          </button>
        </div>

        {pdfOverlayData && (
          <FullscreenPdfOverlay
            blobUrl={pdfOverlayData.blobUrl}
            fileName={pdfOverlayData.fileName}
            onCloseToMain={() => {
              URL.revokeObjectURL(pdfOverlayData.blobUrl);
              setPdfOverlayData(null);
              if (onClosePopupRef.current) onClosePopupRef.current();
            }}
            onDownload={() =>
              triggerBrowserDownload(
                pdfOverlayData.fileName,
                pdfOverlayData.base64Data,
                pdfOverlayData.mimeType
              )
            }
            onOpenNative={
              (window as any).electron?.ipcRenderer?.invoke
                ? async () => {
                    try {
                      await (window as any).electron.ipcRenderer.invoke('save-and-open-file', {
                        fileName: pdfOverlayData.fileName,
                        base64Data: pdfOverlayData.base64Data,
                      });
                    } catch {}
                  }
                : undefined
            }
          />
        )}
      </div>
    );
  }

  if (media.type === 'qr') {
    return (
      <div className="w-full flex flex-col items-center gap-5 relative z-10 py-2">
        <div
          className="inline-flex items-center gap-2 px-6 py-2 rounded-full border-2 text-lg font-black shadow-sm"
          style={{
            backgroundColor: popupStyles.bgBadge,
            borderColor: `${popupStyles.hex}45`,
            color: popupStyles.textBadge,
          }}
        >
          <QrCode size={22} />
          <span>스마트폰 카메라로 QR 코드를 스캔하세요</span>
        </div>

        {media.title && (
          <h3
            className="text-3xl md:text-4xl font-black tracking-tight break-keep text-center max-w-3xl"
            style={{ color: popupStyles.textMain }}
          >
            {media.title}
          </h3>
        )}

        <div className="bg-white p-5 rounded-[2rem] shadow-2xl border-4 border-slate-900/10 flex flex-col items-center">
          <QrCodeImage value={qrContent} size={340} className="!p-1 !shadow-none" />
        </div>

        <div className="flex flex-col items-center gap-3 w-full max-w-2xl">
          <div
            className="w-full px-5 py-2.5 rounded-2xl border text-sm md:text-base font-mono font-bold truncate text-center"
            style={{
              backgroundColor: '#ffffffc8',
              borderColor: `${popupStyles.hex}30`,
              color: popupStyles.textMain,
            }}
            title={qrContent}
          >
            {qrContent}
          </div>

          <div className="flex items-center justify-center gap-3 flex-wrap">
            {youtubeEmbedUrl && (
              <button
                type="button"
                onClick={handleStartFullscreenYouTube}
                className="px-7 py-3.5 bg-gradient-to-r from-red-600 to-rose-600 hover:brightness-110 text-white font-black rounded-2xl text-lg flex items-center gap-2.5 shadow-xl active:scale-95 cursor-pointer transition-all"
              >
                <Play size={22} fill="currentColor" />
                <span>유튜브 전체화면 바로 재생</span>
              </button>
            )}
            {linkTarget && (
              <a
                href={linkTarget}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => handleExternalLinkClick(e, linkTarget, onAfterOpenBrowser)}
                className="px-7 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black rounded-2xl text-lg flex items-center gap-2.5 shadow-xl active:scale-95 cursor-pointer transition-all no-underline"
              >
                <ExternalLink size={22} />
                <span>크롬/엣지에서 바로 열기</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="px-5 py-3.5 bg-slate-900/10 hover:bg-slate-900/20 font-bold rounded-2xl text-sm flex items-center gap-2 cursor-pointer transition-colors"
              style={{ color: popupStyles.textMain }}
            >
              {copied ? <Check size={18} className="text-emerald-600" /> : <Copy size={18} />}
              <span>{copied ? '복사됨!' : '주소 복사'}</span>
            </button>
          </div>
        </div>
        {isYouTubePlaying && youtubeEmbedUrl && (
          <FullscreenYouTubeOverlay
            embedUrl={youtubeEmbedUrl}
            originalUrl={linkTarget}
            title={media.title}
            hasFollowUpQr={Boolean(followUpQr)}
            onCloseToMain={handleCloseVideoToMain}
            onVideoEnded={handleYouTubeEnded}
            onJumpToQr={followUpQr ? handleJumpToFollowUpQr : undefined}
          />
        )}
      </div>
    );
  }

  // type === 'link'
  return (
    <div className="w-full flex flex-col items-center gap-6 relative z-10 py-2">
      <div
        className="inline-flex items-center gap-2 px-6 py-2 rounded-full border-2 text-lg font-black shadow-sm"
        style={{
          backgroundColor: popupStyles.bgBadge,
          borderColor: `${popupStyles.hex}45`,
          color: popupStyles.textBadge,
        }}
      >
        {youtubeId ? <Youtube size={24} /> : <Globe size={22} />}
        <span>{youtubeId ? '유튜브 영상 링크가 도착했습니다' : '웹 링크가 도착했습니다'}</span>
      </div>

      {media.title && (
        <h3
          className="text-3xl md:text-4xl font-black tracking-tight break-keep text-center max-w-3xl"
          style={{ color: popupStyles.textMain }}
        >
          {media.title}
        </h3>
      )}

      {/* 유튜브 도착 시 10초 자동 전체화면 재생 안내 배너 */}
      {youtubeEmbedUrl && autoPlayCountdown !== null && !autoPlayCancelled && !isYouTubePlaying && (
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center justify-center gap-3 flex-wrap px-6 py-3 rounded-2xl bg-red-600 text-white shadow-xl animate-pulse">
            <Clock size={20} />
            <span className="text-lg font-black">
              {autoPlayCountdown}초 후 전체화면으로 자동 재생됩니다!
            </span>
            <button
              type="button"
              onClick={() => {
                setAutoPlayCancelled(true);
                setAutoPlayCountdown(null);
              }}
              className="ml-1 px-3 py-1 rounded-xl bg-black/30 hover:bg-black/50 text-white text-xs font-bold border border-white/30 cursor-pointer transition-colors"
            >
              자동 재생 취소
            </button>
          </div>
          {followUpQr && (
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-100 border border-purple-300 text-purple-800 text-xs font-black">
              <ListVideo size={14} />
              <span>Queue 예약됨: 영상 종료 시 QR 코드 화면으로 자동 전환됩니다</span>
            </div>
          )}
        </div>
      )}

      <div className="w-full max-w-3xl flex flex-col md:flex-row items-center justify-center gap-6">
        {/* 클릭 가능한 링크 카드 (유튜브는 클릭 즉시 전체화면 재생!) */}
        {youtubeEmbedUrl ? (
          <button
            type="button"
            onClick={handleStartFullscreenYouTube}
            className="group flex-1 w-full bg-white rounded-3xl border-[3px] p-4 shadow-xl hover:shadow-2xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer text-left flex flex-col gap-3"
            style={{ borderColor: `${popupStyles.hex}45` }}
            title="클릭하면 즉시 전체화면으로 유튜브 영상이 재생됩니다"
          >
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-900">
              <img
                src={`https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`}
                alt="YouTube Preview"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-black/30 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                <div className="w-24 h-16 rounded-2xl bg-red-600/95 text-white flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                  <Play size={36} fill="currentColor" />
                </div>
              </div>
              <div className="absolute bottom-3 right-3 px-3.5 py-1.5 rounded-full bg-red-600/95 text-white text-xs font-black flex items-center gap-1.5 shadow-lg">
                <Sparkles size={13} className="text-amber-200" />
                클릭 시 즉시 전체화면 재생
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-sm font-mono font-bold text-slate-600 truncate flex-1">
                {linkTarget}
              </span>
              <span className="text-xs font-black text-red-600 shrink-0 flex items-center gap-1">
                전체화면 재생 <Play size={13} fill="currentColor" />
              </span>
            </div>
          </button>
        ) : (
          <a
            href={linkTarget}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => handleExternalLinkClick(e, linkTarget, onAfterOpenBrowser)}
            className="group flex-1 w-full bg-white rounded-3xl border-[3px] p-4 shadow-xl hover:shadow-2xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer text-left flex flex-col gap-3 no-underline"
            style={{ borderColor: `${popupStyles.hex}45` }}
            title="클릭하면 전자칠판의 크롬/엣지 브라우저에서 바로 실행됩니다"
          >
            <div className="w-full py-10 px-6 rounded-2xl bg-slate-100 border border-slate-200 flex flex-col items-center justify-center gap-3 text-center">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg"
                style={{ backgroundColor: popupStyles.hex }}
              >
                <Globe size={34} />
              </div>
              <div className="text-xl font-black text-slate-800">{getDisplayDomain(linkTarget)}</div>
              <div className="text-xs font-bold text-slate-500">터치하거나 클릭하면 크롬/엣지에서 열립니다</div>
            </div>

            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-sm font-mono font-bold text-slate-600 truncate flex-1">
                {linkTarget}
              </span>
              <span className="text-xs font-black text-blue-600 shrink-0 flex items-center gap-1">
                바로 열기 <ExternalLink size={14} />
              </span>
            </div>
          </a>
        )}

        {/* 함께 표시하는 QR 코드 */}
        {media.includeQr && qrContent && (
          <div className="bg-white p-4 rounded-3xl shadow-xl border-2 border-slate-200 flex flex-col items-center gap-2 shrink-0">
            <QrCodeImage value={qrContent} size={200} className="!p-1 !shadow-none" />
            <span className="text-xs font-black text-slate-700 flex items-center gap-1">
              <QrCode size={14} className="text-purple-600" />
              모바일 스캔용 QR
            </span>
          </div>
        )}
      </div>

      {/* 초대형 실행 버튼 */}
      <div className="flex items-center justify-center gap-3 flex-wrap w-full">
        {youtubeEmbedUrl ? (
          <>
            <button
              type="button"
              onClick={handleStartFullscreenYouTube}
              className="px-10 py-5 bg-gradient-to-r from-red-600 via-rose-600 to-orange-500 hover:brightness-110 text-white font-black rounded-2xl text-2xl flex items-center gap-3 shadow-2xl active:scale-95 cursor-pointer transition-all"
            >
              <Play size={28} fill="currentColor" />
              <span>유튜브 전체화면 바로 재생</span>
            </button>
            <a
              href={linkTarget}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => handleExternalLinkClick(e, linkTarget, onAfterOpenBrowser)}
              className="px-6 py-5 bg-slate-900/15 hover:bg-slate-900/25 font-bold rounded-2xl text-base flex items-center gap-2 cursor-pointer transition-colors no-underline"
              style={{ color: popupStyles.textMain }}
            >
              <ExternalLink size={20} />
              <span>크롬/엣지로 열기</span>
            </a>
          </>
        ) : (
          <a
            href={linkTarget}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => handleExternalLinkClick(e, linkTarget, onAfterOpenBrowser)}
            className="px-10 py-5 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:brightness-110 text-white font-black rounded-2xl text-2xl flex items-center gap-3 shadow-2xl active:scale-95 cursor-pointer transition-all no-underline"
          >
            <ExternalLink size={28} strokeWidth={2.75} />
            <span>크롬 / 엣지 브라우저로 바로 실행</span>
          </a>
        )}
        <button
          type="button"
          onClick={handleCopy}
          className="px-5 py-5 bg-slate-900/10 hover:bg-slate-900/20 font-bold rounded-2xl text-base flex items-center gap-2 cursor-pointer transition-colors"
          style={{ color: popupStyles.textMain }}
        >
          {copied ? <Check size={20} className="text-emerald-600" /> : <Copy size={20} />}
          <span>{copied ? '복사됨!' : '링크 복사'}</span>
        </button>
      </div>

      {isYouTubePlaying && youtubeEmbedUrl && (
        <FullscreenYouTubeOverlay
          embedUrl={youtubeEmbedUrl}
          originalUrl={linkTarget}
          title={media.title}
          hasFollowUpQr={Boolean(followUpQr)}
          onCloseToMain={handleCloseVideoToMain}
          onVideoEnded={handleYouTubeEnded}
          onJumpToQr={followUpQr ? handleJumpToFollowUpQr : undefined}
        />
      )}
    </div>
  );
};

export const LocalMediaPreviewModal: React.FC<{
  media: MediaSharePayload | null;
  onClose: () => void;
}> = ({ media, onClose }) => {
  if (!media) return null;
  const popupStyles = {
    hex: media.type === 'qr' ? '#7e22ce' : '#e11d48',
    bgDark: media.type === 'qr' ? '#faf5ff' : '#fff1f2',
    bgBadge: media.type === 'qr' ? '#f3e8ff' : '#ffe4e6',
    textBadge: media.type === 'qr' ? '#7e22ce' : '#e11d48',
    textMain: media.type === 'qr' ? '#4c1d95' : '#881337',
    shadow: media.type === 'qr' ? 'rgba(126,34,206,0.3)' : 'rgba(225,29,72,0.3)',
    icon: media.type === 'qr' ? '#7e22ce' : '#e11d48',
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-6 cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl p-8 md:p-10 border-[6px] rounded-[2rem] flex flex-col items-center text-center overflow-hidden cursor-default"
        style={{
          backgroundColor: popupStyles.bgDark,
          borderColor: popupStyles.hex,
          boxShadow: `0 20px 80px ${popupStyles.shadow}`,
        }}
      >
        <MediaSharePopupContent media={media} popupStyles={popupStyles} />
        <button
          type="button"
          onClick={onClose}
          className="mt-6 px-10 py-4 text-white font-black rounded-2xl text-lg flex items-center gap-2 cursor-pointer active:scale-95 hover:brightness-110 shadow-lg"
          style={{ backgroundColor: popupStyles.hex }}
        >
          <X size={22} strokeWidth={3} />
          닫기
        </button>
      </div>
    </div>
  );
};
