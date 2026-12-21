import React, { useMemo, useRef, useState } from 'react';
import {
  Database,
  Link2,
  Copy,
  Check,
  Download,
  Upload,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  X,
  RotateCcw,
  Key,
  QrCode,
  Loader2,
  ChevronDown,
  ChevronUp,
  Server,
} from 'lucide-react';
import {
  CustomSchoolFirebaseProfile,
  DEFAULT_FIREBASE_CONFIG,
  parseSchoolFirebaseInput,
  encodeSchoolProfile,
  buildSchoolShareUrl,
  downloadSchoolConfigFile,
  saveCustomSchoolFirebaseProfile,
  resetToDefaultSchoolFirebase,
  testFirebaseConnection,
  FirebaseConnectionTestResult,
} from '../lib/schoolFirebase';
import { QrCodeImage } from './MediaShareTools';

export interface SchoolFirebaseSetupPanelProps {
  currentProfile: CustomSchoolFirebaseProfile | null;
  currentSchoolName?: string;
  compact?: boolean;
  onClose?: () => void;
}

export const SchoolFirebaseSetupPanel: React.FC<SchoolFirebaseSetupPanelProps> = ({
  currentProfile,
  currentSchoolName,
  compact = false,
  onClose,
}) => {
  const [schoolLabelInput, setSchoolLabelInput] = useState<string>(
    currentProfile?.schoolLabel || ''
  );
  const [rawInput, setRawInput] = useState<string>('');
  const [databaseUrlOverride, setDatabaseUrlOverride] = useState<string>('');
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [showShareQr, setShowShareQr] = useState<boolean>(false);

  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<FirebaseConnectionTestResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [fileError, setFileError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsedResult = useMemo(() => {
    const trimmed = rawInput.trim();
    if (!trimmed) return null;

    // 사용자가 databaseURL을 별도 칸에 채워 넣은 경우 자동으로 합쳐서 파싱
    let combined = trimmed;
    if (databaseUrlOverride.trim() && !/databaseURL/i.test(trimmed) && !trimmed.startsWith('SCFB1:') && !trimmed.includes('fb=')) {
      combined = `${trimmed}\ndatabaseURL: "${databaseUrlOverride.trim()}"`;
    }
    return parseSchoolFirebaseInput(combined, schoolLabelInput.trim() || undefined);
  }, [rawInput, databaseUrlOverride, schoolLabelInput]);

  // 배포용 공유 도구에 사용할 프로필: 현재 저장된 커스텀 프로필 우선, 없으면 방금 파싱 성공한 프로필
  const shareableProfile: CustomSchoolFirebaseProfile | null = useMemo(() => {
    if (currentProfile) {
      return {
        ...currentProfile,
        schoolLabel: currentProfile.schoolLabel || currentSchoolName || '',
      };
    }
    if (parsedResult?.ok && parsedResult.profile) {
      return {
        ...parsedResult.profile,
        schoolLabel:
          schoolLabelInput.trim() ||
          parsedResult.profile.schoolLabel ||
          '',
      };
    }
    return null;
  }, [currentProfile, currentSchoolName, parsedResult, schoolLabelInput]);

  const shareUrl = useMemo(() => {
    if (!shareableProfile) return '';
    return buildSchoolShareUrl(shareableProfile);
  }, [shareableProfile]);

  const shareCode = useMemo(() => {
    if (!shareableProfile) return '';
    return encodeSchoolProfile(shareableProfile);
  }, [shareableProfile]);

  const handleCopy = async (text: string, key: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(''), 2000);
      } catch {}
      document.body.removeChild(ta);
    }
  };

  const handleLoadJsonFile = async (file: File) => {
    setFileError('');
    setTestResult(null);
    try {
      const text = await file.text();
      const parsed = parseSchoolFirebaseInput(text);
      if (!parsed.ok || !parsed.profile) {
        setFileError(parsed.error || '올바른 SchoolCall Firebase 설정 파일(.json)이 아닙니다.');
        return;
      }
      setRawInput(JSON.stringify(parsed.profile.config, null, 2));
      if (parsed.profile.schoolLabel) {
        setSchoolLabelInput(parsed.profile.schoolLabel);
      }
      setDatabaseUrlOverride('');
    } catch (err: any) {
      setFileError(err?.message || '파일을 읽는 중 오류가 발생했습니다.');
    }
  };

  const handleTestConnection = async () => {
    if (!parsedResult?.ok || !parsedResult.profile) return;
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await testFirebaseConnection(parsedResult.profile.config);
      setTestResult(res);
      if (res.success && res.detectedSchoolName && !schoolLabelInput.trim()) {
        setSchoolLabelInput(res.detectedSchoolName);
      }
    } finally {
      setIsTesting(false);
    }
  };

  const handleApplyProfile = () => {
    if (!parsedResult?.ok || !parsedResult.profile) return;
    const finalProfile: CustomSchoolFirebaseProfile = {
      ...parsedResult.profile,
      schoolLabel: schoolLabelInput.trim() || parsedResult.profile.schoolLabel || '',
      updatedAt: Date.now(),
    };
    const confirmMsg =
      `[${finalProfile.schoolLabel || finalProfile.config.projectId}] 전용 Firebase 서버로 연결할까요?\n\n` +
      `• 프로젝트 ID: ${finalProfile.config.projectId}\n` +
      `• DB 주소: ${finalProfile.config.databaseURL}\n\n` +
      `적용 시 이 기기의 기존 캐시가 정리되고 새 학교 서버로 자동 새로고침됩니다.`;
    if (!window.confirm(confirmMsg)) return;

    saveCustomSchoolFirebaseProfile(finalProfile);
    window.location.reload();
  };

  const handleResetDefault = () => {
    if (
      !window.confirm(
        '학교 전용 Firebase 연결을 해제하고 기본 서버로 되돌릴까요?\n(적용 시 화면이 새로고침됩니다.)'
      )
    ) {
      return;
    }
    resetToDefaultSchoolFirebase();
    window.location.reload();
  };

  const needsDatabaseUrlHint =
    Boolean(parsedResult && !parsedResult.ok && parsedResult.error?.includes('databaseURL'));

  return (
    <div className="space-y-4">
      {/* 현재 연결 상태 배너 */}
      <div
        className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          currentProfile
            ? 'bg-emerald-950/50 border-emerald-500/50'
            : 'bg-[#111a15] border-emerald-800/50'
        }`}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                currentProfile
                  ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                  : 'bg-sky-400 shadow-[0_0_8px_#38bdf8]'
              }`}
            />
            <span className="text-xs font-black text-white">
              {currentProfile
                ? `🏫 학교 전용 Firebase 연결 중${currentProfile.schoolLabel ? ` (${currentProfile.schoolLabel})` : ''}`
                : '🌐 기본 공용 Firebase 서버 연결 중'}
            </span>
          </div>
          <div className="text-[11px] font-mono text-slate-300 truncate">
            프로젝트: <strong className="text-emerald-300">{currentProfile ? currentProfile.config.projectId : DEFAULT_FIREBASE_CONFIG.projectId}</strong>
          </div>
          <div className="text-[10px] font-mono text-slate-400 truncate">
            DB: {currentProfile ? currentProfile.config.databaseURL : DEFAULT_FIREBASE_CONFIG.databaseURL}
          </div>
        </div>

        {currentProfile && (
          <button
            type="button"
            onClick={handleResetDefault}
            className="px-3 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-200 border border-rose-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <RotateCcw size={13} />
            기본 서버로 복원
          </button>
        )}
      </div>

      {/* 다른 학교 담당자용 3분 Firebase 개설 가이드 (접기/펼치기) */}
      <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/25 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between text-left text-xs font-bold text-indigo-200 hover:bg-indigo-950/40 cursor-pointer transition-colors"
        >
          <span className="flex items-center gap-2">
            <HelpCircle size={15} className="text-indigo-400 shrink-0" />
            <span>📖 다른 학교 배포용 무료 Firebase 만드는 방법 (3분 가이드)</span>
          </span>
          {showGuide ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
        {showGuide && (
          <div className="px-4 pb-4 pt-1 text-[11px] text-slate-300 space-y-2 border-t border-indigo-500/20 leading-relaxed break-keep">
            <p>
              <strong className="text-amber-300">1단계.</strong>{' '}
              <a
                href="https://console.firebase.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300 underline font-bold"
              >
                Firebase 콘솔(console.firebase.google.com)
              </a>
              에 학교 담당자 구글 계정으로 로그인해 새 프로젝트를 만듭니다. (무료 Spark 요금제로 충분합니다)
            </p>
            <p>
              <strong className="text-amber-300">2단계.</strong> 왼쪽 메뉴{' '}
              <strong className="text-white">[빌드] → [Realtime Database] → [데이터베이스 만들기]</strong>
              (위치: 싱가포르 추천) 후, 상단 <strong className="text-white">[규칙]</strong> 탭에서 읽기/쓰기를{' '}
              <code className="px-1.5 py-0.5 bg-black/50 rounded text-emerald-300">true</code>로 게시합니다.
            </p>
            <p>
              <strong className="text-amber-300">3단계.</strong> 프로젝트 설정(⚙️) → 하단{' '}
              <strong className="text-white">웹 앱(&lt;/&gt;) 추가</strong> → 화면에 나오는{' '}
              <code className="px-1.5 py-0.5 bg-black/50 rounded text-amber-300">const firebaseConfig = &#123; ... &#125;</code>{' '}
              코드를 통째로 복사해 아래 입력칸에 그대로 붙여넣고 <strong>[연결 테스트 → 적용]</strong>을 누르면 끝!
            </p>
            <p className="text-emerald-300 font-bold">
              💡 설정이 완료되면 아래 [학교 전용 링크 / 연결 코드 / 설정 파일]을 복사해 교실 전자칠판과 다른 선생님 PC에 1번만 적용하면 모든 기기가 우리 학교 전용 DB로 연결됩니다.
            </p>
          </div>
        )}
      </div>

      {/* 새 Firebase / 연결 코드 / 설정 파일 입력 영역 */}
      <div className="bg-[#111a15] border border-emerald-900/70 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <label className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
            <Database size={14} />
            학교 전용 Firebase 코드 · 연결 코드 · 설정 파일 불러오기
          </label>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json,text/plain"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleLoadJsonFile(f);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-xl bg-emerald-800/70 hover:bg-emerald-700 text-emerald-100 border border-emerald-500/40 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Upload size={13} />
              설정 파일(.json) 불러오기
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-400">
              학교명 표기 <span className="text-slate-500 font-normal">(선택 · 비우면 DB에서 자동 로드)</span>
            </label>
            <input
              type="text"
              value={schoolLabelInput}
              onChange={(e) => setSchoolLabelInput(e.target.value)}
              placeholder="예: 부산OO고등학교"
              className="w-full px-3.5 py-2 bg-[#0b130f] text-white rounded-xl border border-emerald-900 text-xs font-bold outline-none focus:border-emerald-400"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-400">
              databaseURL 보충 입력 <span className="text-slate-500 font-normal">(코드에 빠진 경우만)</span>
            </label>
            <input
              type="text"
              value={databaseUrlOverride}
              onChange={(e) => {
                setDatabaseUrlOverride(e.target.value);
                setTestResult(null);
              }}
              placeholder="https://프로젝트-default-rtdb.asia-southeast1.firebasedatabase.app"
              className={`w-full px-3.5 py-2 bg-[#0b130f] text-white rounded-xl border text-xs font-mono outline-none ${
                needsDatabaseUrlHint
                  ? 'border-amber-400 ring-2 ring-amber-400/30'
                  : 'border-emerald-900 focus:border-emerald-400'
              }`}
            />
          </div>
        </div>

        <textarea
          value={rawInput}
          onChange={(e) => {
            setRawInput(e.target.value);
            setTestResult(null);
            setFileError('');
          }}
          rows={compact ? 4 : 5}
          placeholder={`아래 중 아무 형식이나 그대로 붙여넣으세요:\n1) Firebase 콘솔 코드 (const firebaseConfig = { apiKey: "...", databaseURL: "...", projectId: "..." };)\n2) 학교 연결 코드 (SCFB1:...)\n3) 학교 전용 접속 링크 (https://schoolcall.pages.dev/?fb=...)`}
          className="w-full px-3.5 py-2.5 bg-[#0b130f] text-white rounded-xl border border-emerald-900 text-xs font-mono leading-relaxed outline-none focus:border-emerald-400 resize-y"
        />

        {fileError && (
          <div className="text-xs font-bold text-rose-300 bg-rose-950/60 border border-rose-500/40 px-3 py-2 rounded-xl flex items-start gap-2">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>{fileError}</span>
          </div>
        )}

        {/* 실시간 파싱 결과 피드백 */}
        {parsedResult && (
          parsedResult.ok && parsedResult.profile ? (
            <div className="text-xs bg-emerald-950/40 border border-emerald-500/40 px-3.5 py-2.5 rounded-xl space-y-1">
              <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 size={14} className="shrink-0" />
                <span>설정 형식 인식 완료! 연결 테스트 후 적용해 주세요.</span>
              </div>
              <div className="text-[11px] font-mono text-slate-300 break-all">
                • projectId: <span className="text-white font-bold">{parsedResult.profile.config.projectId}</span>
                <br />
                • databaseURL: <span className="text-emerald-200">{parsedResult.profile.config.databaseURL}</span>
              </div>
            </div>
          ) : (
            <div className="text-xs font-bold text-amber-200 bg-amber-950/50 border border-amber-500/40 px-3.5 py-2.5 rounded-xl flex items-start gap-2 break-keep">
              <AlertTriangle size={15} className="text-amber-400 shrink-0 mt-0.5" />
              <span>{parsedResult.error}</span>
            </div>
          )
        )}

        {/* 연결 테스트 결과 */}
        {testResult && (
          <div
            className={`text-xs font-bold px-3.5 py-2.5 rounded-xl border flex items-start gap-2 break-keep ${
              testResult.success
                ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200'
                : 'bg-rose-950/60 border-rose-500/50 text-rose-200'
            }`}
          >
            {testResult.success ? (
              <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle size={15} className="text-rose-400 shrink-0 mt-0.5" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}

        {/* 테스트 & 적용 버튼 */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            disabled={!parsedResult?.ok || isTesting}
            onClick={handleTestConnection}
            className="sm:w-44 py-2.5 px-4 rounded-xl bg-indigo-600/80 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            {isTesting ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            <span>{isTesting ? '연결 확인 중...' : '연결 테스트'}</span>
          </button>
          <button
            type="button"
            disabled={!parsedResult?.ok}
            onClick={handleApplyProfile}
            className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95"
          >
            <Server size={14} />
            <span>이 학교 전용 Firebase 서버로 적용 (자동 새로고침)</span>
          </button>
        </div>
      </div>

      {/* 다른 교실 · 선생님 PC 배포용 공유 도구 (커스텀 설정이 있거나 파싱되었을 때 표시) */}
      {shareableProfile && (
        <div className="bg-[#111a15] border border-amber-500/40 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-xs font-black text-amber-300 flex items-center gap-1.5">
              <Link2 size={14} />
              🚀 우리 학교 교실 · 선생님 PC 배포 도구 ({shareableProfile.schoolLabel || shareableProfile.config.projectId})
            </h3>
            <span className="text-[10px] font-bold text-slate-400">
              {currentProfile ? '현재 연결된 학교 설정 기준' : '입력한 새 학교 설정 미리보기'}
            </span>
          </div>

          <p className="text-[11px] text-slate-300 leading-relaxed break-keep">
            아래 3가지 중 편한 방법으로 전달하면, 다른 선생님 PC나 교실 전자칠판에서 <strong className="text-white">딱 1번만 적용</strong>해도 영구적으로 우리 학교 서버에 연결됩니다.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleCopy(shareUrl, 'url')}
              className="py-2.5 px-3 rounded-xl bg-amber-600/80 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              title="웹 브라우저에서 1번만 열면 우리 학교 서버가 자동 저장되는 링크"
            >
              {copiedKey === 'url' ? <Check size={14} /> : <Link2 size={14} />}
              <span>{copiedKey === 'url' ? '전용 링크 복사됨!' : '학교 전용 링크 복사'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleCopy(shareCode, 'code')}
              className="py-2.5 px-3 rounded-xl bg-indigo-600/80 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              title="전자칠판(.exe) 앱에 붙여넣기용 짧은 학교 연결 코드"
            >
              {copiedKey === 'code' ? <Check size={14} /> : <Key size={14} />}
              <span>{copiedKey === 'code' ? '연결 코드 복사됨!' : '연결 코드 복사'}</span>
            </button>

            <button
              type="button"
              onClick={() => downloadSchoolConfigFile(shareableProfile)}
              className="py-2.5 px-3 rounded-xl bg-emerald-700/80 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              title="메신저·USB로 배포할 수 있는 JSON 설정 파일 다운로드"
            >
              <Download size={14} />
              <span>설정 파일(.json) 저장</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex-1 min-w-0 bg-black/40 border border-white/10 rounded-xl px-3 py-1.5 text-[10px] font-mono text-slate-300 truncate">
              {shareUrl}
            </div>
            <button
              type="button"
              onClick={() => setShowShareQr((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-purple-700/60 hover:bg-purple-600 text-purple-100 border border-purple-400/40 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
            >
              <QrCode size={13} />
              <span>{showShareQr ? 'QR 닫기' : '모바일 QR'}</span>
            </button>
          </div>

          {showShareQr && shareUrl && (
            <div className="pt-2 flex flex-col items-center gap-2 bg-black/30 rounded-2xl p-4 border border-purple-500/30">
              <QrCodeImage value={shareUrl} size={172} />
              <p className="text-[11px] text-purple-200 font-bold text-center break-keep">
                📱 선생님 스마트폰으로 스캔하면 우리 학교 전용 리모컨 서버로 자동 연결됩니다!
              </p>
            </div>
          )}
        </div>
      )}

      {onClose && (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            닫기
          </button>
        </div>
      )}
    </div>
  );
};

export const SchoolFirebaseSetupModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  currentProfile: CustomSchoolFirebaseProfile | null;
  currentSchoolName?: string;
}> = ({ isOpen, onClose, currentProfile, currentSchoolName }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
      style={{ WebkitAppRegion: 'no-drag' } as any}
      onClick={onClose}
    >
      <div
        className="bg-[#16261e] border-2 border-emerald-500/50 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4 my-auto text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-emerald-800/60">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-900/80 border border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0">
              <Database size={20} />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                🏫 학교 전용 Firebase 서버 연결 · 배포 설정
              </h2>
              <p className="text-[11px] text-emerald-300/80">
                각 학교 담당자의 무료 Firebase DB를 연결해 학생 명렬·알림을 완전히 독립 운영합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white cursor-pointer"
            title="닫기"
          >
            <X size={18} />
          </button>
        </div>

        <SchoolFirebaseSetupPanel
          currentProfile={currentProfile}
          currentSchoolName={currentSchoolName}
          compact
          onClose={onClose}
        />
      </div>
    </div>
  );
};
