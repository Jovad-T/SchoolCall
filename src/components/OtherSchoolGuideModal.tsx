import React, { useState } from 'react';
import {
  X,
  BookOpen,
  ExternalLink,
  Copy,
  Check,
  Database,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Zap,
  Monitor,
  Smartphone,
  FolderDown,
  Link2,
  Key,
} from 'lucide-react';

const RULES_JSON_TEXT = `{
  "rules": {
    ".read": true,
    ".write": true
  }
}`;

/* =========================================================
 * 첫 화면용 한눈에 보는 4단계 그림 요약 다이어그램 (SVG)
 * ========================================================= */
export const HomeDistributionFlowSvg: React.FC<{ onSelectStep?: (stepIdx: number) => void }> = ({
  onSelectStep,
}) => {
  return (
    <svg
      viewBox="0 0 880 185"
      className="w-full h-auto select-none"
      role="img"
      aria-label="타 학교 무료 도입 4단계 흐름도"
    >
      <defs>
        <linearGradient id="cardBg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3a5f" />
          <stop offset="100%" stopColor="#13253d" />
        </linearGradient>
        <linearGradient id="cardBg2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b2667" />
          <stop offset="100%" stopColor="#1f1538" />
        </linearGradient>
        <linearGradient id="cardBg3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#14532d" />
          <stop offset="100%" stopColor="#0c2e1a" />
        </linearGradient>
        <linearGradient id="cardBg4" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#3d1b08" />
        </linearGradient>
        <filter id="softShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.35" />
        </filter>
      </defs>

      {/* STEP 1 */}
      <g
        transform="translate(10, 14)"
        filter="url(#softShadow)"
        className={onSelectStep ? 'cursor-pointer' : ''}
        onClick={() => onSelectStep?.(0)}
      >
        <rect x="0" y="0" width="192" height="156" rx="18" fill="url(#cardBg1)" stroke="#38bdf8" strokeWidth="1.6" strokeOpacity="0.65" />
        <rect x="14" y="12" width="54" height="22" rx="11" fill="#0284c7" />
        <text x="41" y="27" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800">STEP 1</text>
        <text x="178" y="27" textAnchor="end" fill="#7dd3fc" fontSize="10" fontWeight="700">무료 ₩0</text>

        {/* Firebase Flame + DB Icon */}
        <g transform="translate(66, 42)">
          <rect x="0" y="0" width="60" height="44" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.5" />
          <path d="M22 33 L26 11 L33 21 L38 14 L42 33 L30 38 Z" fill="#fbbf24" />
          <path d="M22 33 L33 21 L42 33 L30 38 Z" fill="#f59e0b" />
          <circle cx="48" cy="10" r="7" fill="#10b981" />
          <text x="48" y="13.5" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="900">+</text>
        </g>

        <text x="96" y="109" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="800">무료 Firebase 생성</text>
        <text x="96" y="128" textAnchor="middle" fill="#bae6fd" fontSize="10.5">구글 로그인 → 프로젝트 &amp;</text>
        <text x="96" y="143" textAnchor="middle" fill="#bae6fd" fontSize="10.5">Realtime DB 만들기</text>
      </g>

      {/* Arrow 1->2 */}
      <g transform="translate(206, 82)">
        <path d="M2 10 L18 10 M13 4 L19 10 L13 16" stroke="#34d399" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>

      {/* STEP 2 */}
      <g
        transform="translate(232, 14)"
        filter="url(#softShadow)"
        className={onSelectStep ? 'cursor-pointer' : ''}
        onClick={() => onSelectStep?.(2)}
      >
        <rect x="0" y="0" width="192" height="156" rx="18" fill="url(#cardBg2)" stroke="#a855f7" strokeWidth="1.6" strokeOpacity="0.65" />
        <rect x="14" y="12" width="54" height="22" rx="11" fill="#9333ea" />
        <text x="41" y="27" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800">STEP 2</text>
        <text x="178" y="27" textAnchor="end" fill="#e9d5ff" fontSize="10" fontWeight="700">복사·붙여넣기</text>

        {/* Code Copy Illustration */}
        <g transform="translate(52, 42)">
          <rect x="0" y="0" width="88" height="44" rx="10" fill="#0f172a" stroke="#c084fc" strokeWidth="1.2" strokeOpacity="0.6" />
          <text x="10" y="16" fill="#c084fc" fontSize="8.5" fontFamily="monospace" fontWeight="700">firebaseConfig</text>
          <rect x="10" y="22" width="52" height="4" rx="2" fill="#38bdf8" opacity="0.8" />
          <rect x="10" y="30" width="66" height="4" rx="2" fill="#34d399" opacity="0.8" />
          <rect x="64" y="6" width="18" height="14" rx="4" fill="#9333ea" />
          <text x="73" y="16" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="800">복사</text>
        </g>

        <text x="96" y="109" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="800">설정 코드 붙여넣기</text>
        <text x="96" y="128" textAnchor="middle" fill="#e9d5ff" fontSize="10.5">웹 앱(&lt;/&gt;) 코드 통째로 복사</text>
        <text x="96" y="143" textAnchor="middle" fill="#e9d5ff" fontSize="10.5">→ SchoolCall에 붙여넣기</text>
      </g>

      {/* Arrow 2->3 */}
      <g transform="translate(428, 82)">
        <path d="M2 10 L18 10 M13 4 L19 10 L13 16" stroke="#34d399" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>

      {/* STEP 3 */}
      <g
        transform="translate(454, 14)"
        filter="url(#softShadow)"
        className={onSelectStep ? 'cursor-pointer' : ''}
        onClick={() => onSelectStep?.(3)}
      >
        <rect x="0" y="0" width="192" height="156" rx="18" fill="url(#cardBg3)" stroke="#34d399" strokeWidth="1.6" strokeOpacity="0.65" />
        <rect x="14" y="12" width="54" height="22" rx="11" fill="#059669" />
        <text x="41" y="27" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800">STEP 3</text>
        <text x="178" y="27" textAnchor="end" fill="#a7f3d0" fontSize="10" fontWeight="700">1클릭 확인</text>

        {/* Connection Test Check Illustration */}
        <g transform="translate(52, 42)">
          <rect x="0" y="0" width="88" height="44" rx="10" fill="#052e16" stroke="#34d399" strokeWidth="1.3" />
          <circle cx="24" cy="22" r="12" fill="#10b981" />
          <path d="M18 22 L22.5 26.5 L30.5 18" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <text x="42" y="19" fill="#6ee7b7" fontSize="9.5" fontWeight="800">연결 성공!</text>
          <rect x="42" y="24" width="38" height="12" rx="4" fill="#10b981" />
          <text x="61" y="33" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="800">적용</text>
        </g>

        <text x="96" y="109" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="800">연결 테스트 · 적용</text>
        <text x="96" y="128" textAnchor="middle" fill="#a7f3d0" fontSize="10.5">전용 DB 정상 접속 확인 후</text>
        <text x="96" y="143" textAnchor="middle" fill="#a7f3d0" fontSize="10.5">관리자 모드에서 학교 세팅</text>
      </g>

      {/* Arrow 3->4 */}
      <g transform="translate(650, 82)">
        <path d="M2 10 L18 10 M13 4 L19 10 L13 16" stroke="#fbbf24" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>

      {/* STEP 4 */}
      <g
        transform="translate(676, 14)"
        filter="url(#softShadow)"
        className={onSelectStep ? 'cursor-pointer' : ''}
        onClick={() => onSelectStep?.(4)}
      >
        <rect x="0" y="0" width="194" height="156" rx="18" fill="url(#cardBg4)" stroke="#fbbf24" strokeWidth="1.6" strokeOpacity="0.7" />
        <rect x="14" y="12" width="54" height="22" rx="11" fill="#d97706" />
        <text x="41" y="27" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800">STEP 4</text>
        <text x="180" y="27" textAnchor="end" fill="#fde68a" fontSize="10" fontWeight="700">전 교실 배포</text>

        {/* Smartboard + Phone + JSON Illustration */}
        <g transform="translate(38, 42)">
          {/* Smartboard */}
          <rect x="0" y="4" width="54" height="34" rx="6" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.3" />
          <rect x="5" y="9" width="22" height="10" rx="2" fill="#34d399" opacity="0.85" />
          <rect x="30" y="9" width="19" height="22" rx="2" fill="#f59e0b" opacity="0.8" />
          <rect x="5" y="22" width="22" height="9" rx="2" fill="#38bdf8" opacity="0.8" />
          <rect x="18" y="38" width="18" height="4" rx="2" fill="#94a3b8" />
          {/* Phone */}
          <rect x="64" y="6" width="22" height="36" rx="5" fill="#0f172a" stroke="#fde68a" strokeWidth="1.3" />
          <rect x="68" y="11" width="14" height="22" rx="2" fill="#a855f7" opacity="0.85" />
          {/* JSON pill */}
          <rect x="92" y="10" width="28" height="28" rx="6" fill="#10b981" />
          <text x="106" y="23" textAnchor="middle" fill="#ffffff" fontSize="7.5" fontWeight="900">QR</text>
          <text x="106" y="33" textAnchor="middle" fill="#ecfdf5" fontSize="7" fontWeight="700">JSON</text>
        </g>

        <text x="97" y="109" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="800">전 교실 · 선생님 배포</text>
        <text x="97" y="128" textAnchor="middle" fill="#fde68a" fontSize="10.5">전용 링크 · QR · 연결 코드</text>
        <text x="97" y="143" textAnchor="middle" fill="#fde68a" fontSize="10.5">1번 적용으로 영구 연결!</text>
      </g>
    </svg>
  );
};

/* =========================================================
 * 단계별 상세 화면 목업 그림 (5개 SVG 일러스트)
 * ========================================================= */

const Step1Illustration: React.FC = () => (
  <svg viewBox="0 0 640 270" className="w-full h-auto rounded-2xl border border-sky-500/30 bg-[#0b1220]">
    {/* Browser Chrome */}
    <rect x="0" y="0" width="640" height="34" fill="#1e293b" />
    <circle cx="18" cy="17" r="5" fill="#f43f5e" />
    <circle cx="34" cy="17" r="5" fill="#f59e0b" />
    <circle cx="50" cy="17" r="5" fill="#10b981" />
    <rect x="74" y="7" width="380" height="20" rx="10" fill="#0f172a" stroke="#334155" />
    <text x="88" y="21" fill="#7dd3fc" fontSize="11" fontFamily="monospace">https://console.firebase.google.com</text>
    <rect x="470" y="8" width="154" height="18" rx="9" fill="#065f46" />
    <text x="547" y="20.5" textAnchor="middle" fill="#a7f3d0" fontSize="10" fontWeight="700">학교 담당자 구글 로그인</text>

    {/* Left: Firebase Welcome Card */}
    <g transform="translate(22, 50)">
      <rect x="0" y="0" width="275" height="200" rx="16" fill="#111c2d" stroke="#334155" />
      <text x="18" y="28" fill="#fbbf24" fontSize="14" fontWeight="800">🔥 Firebase 콘솔</text>
      <text x="18" y="47" fill="#94a3b8" fontSize="10.5">내 Firebase 프로젝트</text>

      {/* Add Project Highlighted Button */}
      <rect x="18" y="64" width="239" height="84" rx="14" fill="#1e3a5f" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="6 3" />
      <circle cx="137" cy="94" r="16" fill="#0284c7" />
      <text x="137" y="100" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="800">+</text>
      <text x="137" y="132" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="800">프로젝트 만들기 (추가)</text>

      {/* Callout ① */}
      <circle cx="24" cy="70" r="12" fill="#f43f5e" />
      <text x="24" y="74" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900">1</text>

      {/* Free Plan Pill */}
      <rect x="18" y="160" width="239" height="26" rx="8" fill="#064e3b" stroke="#10b981" strokeOpacity="0.6" />
      <text x="137" y="177" textAnchor="middle" fill="#a7f3d0" fontSize="10.5" fontWeight="700">✓ 무료 Spark 요금제 (카드 등록 불필요)</text>
    </g>

    {/* Arrow */}
    <path d="M306 150 L334 150 M327 143 L335 150 L327 157" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />

    {/* Right: Create Project Dialog */}
    <g transform="translate(344, 50)">
      <rect x="0" y="0" width="274" height="200" rx="16" fill="#111c2d" stroke="#38bdf8" strokeOpacity="0.5" />
      <text x="18" y="28" fill="#ffffff" fontSize="13" fontWeight="800">새 프로젝트 이름 지정</text>

      {/* Input */}
      <text x="18" y="52" fill="#94a3b8" fontSize="10">프로젝트 이름 (영문·숫자 추천)</text>
      <rect x="18" y="59" width="238" height="32" rx="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.8" />
      <text x="30" y="79" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="700">busan-high-call</text>
      <circle cx="246" cy="59" r="11" fill="#f43f5e" />
      <text x="246" y="63" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">2</text>

      {/* Analytics Toggle Off */}
      <rect x="18" y="104" width="238" height="36" rx="10" fill="#1e293b" />
      <text x="30" y="121" fill="#cbd5e1" fontSize="10.5" fontWeight="700">Google 애널리틱스 사용</text>
      <text x="30" y="134" fill="#94a3b8" fontSize="9.5">꺼두시면 더 빠르게 생성됩니다</text>
      <rect x="210" y="114" width="34" height="16" rx="8" fill="#475569" />
      <circle cx="218" cy="122" r="6" fill="#cbd5e1" />

      {/* Submit Button */}
      <rect x="118" y="154" width="138" height="32" rx="10" fill="#2563eb" />
      <text x="187" y="174" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="800">프로젝트 만들기 →</text>
      <circle cx="252" cy="156" r="11" fill="#f43f5e" />
      <text x="252" y="160" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">3</text>
    </g>
  </svg>
);

const Step2Illustration: React.FC = () => (
  <svg viewBox="0 0 640 280" className="w-full h-auto rounded-2xl border border-emerald-500/30 bg-[#0b1220]">
    {/* Sidebar */}
    <rect x="0" y="0" width="170" height="280" fill="#111827" />
    <text x="16" y="28" fill="#fbbf24" fontSize="13" fontWeight="800">🔥 Firebase</text>
    <text x="16" y="56" fill="#64748b" fontSize="10" fontWeight="700">빌드 (Build)</text>
    <rect x="10" y="64" width="150" height="26" rx="8" fill="#1f2937" />
    <text x="22" y="81" fill="#94a3b8" fontSize="10.5">Authentication</text>
    <rect x="10" y="96" width="150" height="32" rx="8" fill="#065f46" stroke="#34d399" strokeWidth="2" />
    <text x="22" y="116" fill="#ffffff" fontSize="11" fontWeight="800">Realtime Database</text>
    <circle cx="155" cy="98" r="11" fill="#f43f5e" />
    <text x="155" y="102" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">1</text>

    <rect x="14" y="148" width="142" height="58" rx="10" fill="#1e293b" stroke="#38bdf8" strokeOpacity="0.4" />
    <text x="24" y="166" fill="#7dd3fc" fontSize="9.5" fontWeight="800">위치 선택 팁</text>
    <text x="24" y="182" fill="#e2e8f0" fontSize="10">싱가포르</text>
    <text x="24" y="196" fill="#94a3b8" fontSize="9">(asia-southeast1)</text>
    <circle cx="148" cy="152" r="10" fill="#f59e0b" />
    <text x="148" y="156" textAnchor="middle" fill="#000" fontSize="10" fontWeight="900">2</text>

    {/* Main Panel */}
    <g transform="translate(184, 14)">
      <text x="6" y="18" fill="#ffffff" fontSize="14" fontWeight="800">Realtime Database</text>

      {/* Tabs */}
      <text x="10" y="42" fill="#94a3b8" fontSize="11" fontWeight="700">데이터</text>
      <text x="66" y="42" fill="#34d399" fontSize="11.5" fontWeight="900">규칙 (Rules)</text>
      <rect x="60" y="48" width="76" height="3" rx="1.5" fill="#34d399" />
      <circle cx="138" cy="36" r="10" fill="#f43f5e" />
      <text x="138" y="40" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="900">3</text>

      {/* DB URL Bar */}
      <rect x="4" y="60" width="432" height="30" rx="8" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.5" />
      <text x="14" y="79" fill="#fde68a" fontSize="10" fontFamily="monospace">🔗 https://busan-high-call-default-rtdb.asia-southeast1.firebasedatabase.app</text>
      <circle cx="430" cy="62" r="10" fill="#f59e0b" />
      <text x="430" y="66" textAnchor="middle" fill="#000" fontSize="10" fontWeight="900">4</text>

      {/* Rules Editor Box */}
      <rect x="4" y="102" width="432" height="148" rx="12" fill="#0f172a" stroke="#334155" />
      <text x="20" y="126" fill="#94a3b8" fontSize="12" fontFamily="monospace">&#123;</text>
      <text x="36" y="146" fill="#7dd3fc" fontSize="12" fontFamily="monospace">&quot;rules&quot;: &#123;</text>
      <text x="54" y="168" fill="#34d399" fontSize="12.5" fontFamily="monospace" fontWeight="700">&quot;.read&quot;: true,</text>
      <text x="54" y="190" fill="#34d399" fontSize="12.5" fontFamily="monospace" fontWeight="700">&quot;.write&quot;: true</text>
      <text x="36" y="210" fill="#7dd3fc" fontSize="12" fontFamily="monospace">&#125;</text>
      <text x="20" y="230" fill="#94a3b8" fontSize="12" fontFamily="monospace">&#125;</text>

      {/* Publish Button */}
      <rect x="336" y="204" width="88" height="34" rx="10" fill="#10b981" />
      <text x="380" y="225" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontWeight="900">게시 ✓</text>
    </g>
  </svg>
);

const Step3Illustration: React.FC = () => (
  <svg viewBox="0 0 640 270" className="w-full h-auto rounded-2xl border border-purple-500/30 bg-[#0b1220]">
    {/* Top Bar */}
    <rect x="0" y="0" width="640" height="44" fill="#111827" />
    <text x="20" y="27" fill="#ffffff" fontSize="13" fontWeight="800">⚙️ 프로젝트 설정 → 일반 → 내 앱</text>
    <circle cx="24" cy="14" r="9" fill="#f43f5e" />
    <text x="24" y="18" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="900">1</text>

    {/* Left: Add Web App Icon */}
    <g transform="translate(22, 62)">
      <rect x="0" y="0" width="180" height="186" rx="16" fill="#151b2e" stroke="#475569" />
      <text x="90" y="30" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="800">웹 앱 추가하기</text>

      {/* iOS / Android / Web icons */}
      <circle cx="42" cy="82" r="18" fill="#1e293b" />
      <text x="42" y="86" textAnchor="middle" fill="#64748b" fontSize="10">iOS</text>
      <circle cx="90" cy="82" r="24" fill="#7e22ce" stroke="#e9d5ff" strokeWidth="2.5" />
      <text x="90" y="88" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="900">&lt;/&gt;</text>
      <circle cx="138" cy="82" r="18" fill="#1e293b" />
      <text x="138" y="86" textAnchor="middle" fill="#64748b" fontSize="10">앱</text>

      <circle cx="110" cy="60" r="11" fill="#f43f5e" />
      <text x="110" y="64" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">2</text>

      <text x="90" y="132" textAnchor="middle" fill="#d8b4fe" fontSize="11" fontWeight="800">웹(&lt;/&gt;) 버튼 클릭!</text>
      <text x="90" y="152" textAnchor="middle" fill="#94a3b8" fontSize="10">닉네임: SchoolCall 입력</text>
      <text x="90" y="168" textAnchor="middle" fill="#94a3b8" fontSize="10">→ [앱 등록] 클릭</text>
    </g>

    {/* Arrow */}
    <path d="M210 155 L238 155 M231 148 L239 155 L231 162" stroke="#c084fc" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />

    {/* Right: Code Snippet to Copy */}
    <g transform="translate(248, 62)">
      <rect x="0" y="0" width="370" height="186" rx="16" fill="#0f172a" stroke="#a855f7" strokeWidth="2" />
      <rect x="0" y="0" width="370" height="32" rx="16" fill="#1e1b4b" />
      <text x="16" y="21" fill="#e9d5ff" fontSize="11" fontWeight="800">SDK 설정 및 구성 (이 코드 전체를 복사!)</text>
      <rect x="292" y="5" width="66" height="22" rx="8" fill="#9333ea" />
      <text x="325" y="19.5" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="800">📋 복사</text>
      <circle cx="358" cy="6" r="11" fill="#f43f5e" />
      <text x="358" y="10" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">3</text>

      <text x="16" y="56" fill="#c084fc" fontSize="11" fontFamily="monospace">const firebaseConfig = &#123;</text>
      <text x="28" y="76" fill="#7dd3fc" fontSize="10.5" fontFamily="monospace">apiKey: <tspan fill="#fde68a">&quot;AIzaSyD...&quot;</tspan>,</text>
      <text x="28" y="96" fill="#7dd3fc" fontSize="10.5" fontFamily="monospace">authDomain: <tspan fill="#fde68a">&quot;busan-high.firebaseapp.com&quot;</tspan>,</text>
      <rect x="22" y="103" width="334" height="20" rx="5" fill="#064e3b" stroke="#34d399" strokeOpacity="0.6" />
      <text x="28" y="117" fill="#6ee7b7" fontSize="10.5" fontFamily="monospace" fontWeight="700">databaseURL: &quot;https://...-rtdb...app&quot;,</text>
      <text x="28" y="138" fill="#7dd3fc" fontSize="10.5" fontFamily="monospace">projectId: <tspan fill="#fde68a">&quot;busan-high-call&quot;</tspan>,</text>
      <text x="28" y="156" fill="#94a3b8" fontSize="10.5" fontFamily="monospace">appId: &quot;1:123456:web:...&quot;</text>
      <text x="16" y="174" fill="#c084fc" fontSize="11" fontFamily="monospace">&#125;;</text>
    </g>
  </svg>
);

const Step4Illustration: React.FC = () => (
  <svg viewBox="0 0 640 270" className="w-full h-auto rounded-2xl border border-emerald-500/30 bg-[#0b1220]">
    <rect x="24" y="16" width="592" height="238" rx="18" fill="#13261d" stroke="#34d399" strokeWidth="1.8" />
    <text x="44" y="44" fill="#ffffff" fontSize="14" fontWeight="900">🏫 SchoolCall — 학교 전용 Firebase 서버 연결</text>

    {/* School Name Input */}
    <rect x="44" y="58" width="256" height="32" rx="9" fill="#0b130f" stroke="#10b981" strokeOpacity="0.6" />
    <text x="56" y="78" fill="#a7f3d0" fontSize="11" fontWeight="700">부산OO고등학교</text>
    <circle cx="48" cy="58" r="10" fill="#f43f5e" />
    <text x="48" y="62" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="900">1</text>

    {/* Optional DB URL */}
    <rect x="312" y="58" width="284" height="32" rx="9" fill="#0b130f" stroke="#334155" />
    <text x="324" y="78" fill="#64748b" fontSize="10">databaseURL 보충 입력 (코드에 빠졌을 때만)</text>

    {/* Paste Textarea */}
    <rect x="44" y="102" width="552" height="62" rx="10" fill="#0b130f" stroke="#38bdf8" strokeWidth="1.8" />
    <text x="58" y="122" fill="#7dd3fc" fontSize="10.5" fontFamily="monospace">const firebaseConfig = &#123; apiKey: &quot;AIzaSy...&quot;,</text>
    <text x="58" y="140" fill="#6ee7b7" fontSize="10.5" fontFamily="monospace">  databaseURL: &quot;https://busan-high-call...&quot;, projectId: &quot;busan-high-call&quot; &#125;;</text>
    <text x="58" y="156" fill="#94a3b8" fontSize="9.5">✓ 복사한 코드 그대로 붙여넣으면 자동 인식됩니다!</text>
    <circle cx="48" cy="102" r="10" fill="#f43f5e" />
    <text x="48" y="106" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="900">2</text>

    {/* Success Banner */}
    <rect x="44" y="174" width="552" height="28" rx="8" fill="#064e3b" stroke="#34d399" />
    <text x="58" y="192" fill="#a7f3d0" fontSize="11" fontWeight="800">✅ 연결 성공! 새 학교 전용 Firebase 서버로 바로 사용할 수 있습니다.</text>

    {/* Action Buttons */}
    <rect x="44" y="212" width="180" height="32" rx="10" fill="#4f46e5" />
    <text x="134" y="232" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="800">🔍 연결 테스트</text>
    <circle cx="220" cy="214" r="10" fill="#f43f5e" />
    <text x="220" y="218" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="900">3</text>

    <rect x="238" y="212" width="358" height="32" rx="10" fill="#059669" />
    <text x="417" y="232" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900">🚀 이 학교 전용 Firebase 서버로 적용 (자동 새로고침)</text>
    <circle cx="592" cy="214" r="10" fill="#f43f5e" />
    <text x="592" y="218" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="900">4</text>
  </svg>
);

const Step5Illustration: React.FC = () => (
  <svg viewBox="0 0 640 275" className="w-full h-auto rounded-2xl border border-amber-500/30 bg-[#0b1220]">
    {/* Top Admin Box */}
    <rect x="170" y="14" width="300" height="46" rx="14" fill="#1e293b" stroke="#fbbf24" strokeWidth="1.8" />
    <text x="320" y="34" textAnchor="middle" fill="#fde68a" fontSize="12.5" fontWeight="900">🏫 관리자 PC에서 배포 도구 자동 생성</text>
    <text x="320" y="51" textAnchor="middle" fill="#cbd5e1" fontSize="10">아래 3가지 중 편한 방법으로 전 교실·선생님께 전달</text>

    {/* Connecting lines */}
    <path d="M320 60 L320 82 M110 82 L530 82 M110 82 L110 100 M320 82 L320 100 M530 82 L530 100" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" fill="none" />

    {/* Method A: Link / QR */}
    <g transform="translate(18, 102)">
      <rect x="0" y="0" width="190" height="156" rx="16" fill="#1c1917" stroke="#f59e0b" strokeWidth="1.6" />
      <rect x="12" y="12" width="166" height="24" rx="8" fill="#d97706" />
      <text x="95" y="28" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">A. 🔗 전용 링크 · 📱 QR</text>
      <text x="95" y="56" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="800">웹 · 스마트폰 리모컨용</text>
      <rect x="14" y="68" width="162" height="24" rx="6" fill="#0f172a" stroke="#78350f" />
      <text x="95" y="83" textAnchor="middle" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">schoolcall.pages.dev/?fb=...</text>
      <text x="95" y="114" textAnchor="middle" fill="#e2e8f0" fontSize="10.5">링크 클릭 또는 QR 스캔</text>
      <text x="95" y="131" textAnchor="middle" fill="#34d399" fontSize="11" fontWeight="800">딱 1번으로 자동 영구 저장!</text>
    </g>

    {/* Method B: Connection Code */}
    <g transform="translate(225, 102)">
      <rect x="0" y="0" width="190" height="156" rx="16" fill="#17172b" stroke="#818cf8" strokeWidth="1.6" />
      <rect x="12" y="12" width="166" height="24" rx="8" fill="#4f46e5" />
      <text x="95" y="28" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">B. 🔑 연결 코드 복사</text>
      <text x="95" y="56" textAnchor="middle" fill="#c7d2fe" fontSize="11" fontWeight="800">전자칠판·교무실 .exe용</text>
      <rect x="14" y="68" width="162" height="24" rx="6" fill="#0f172a" stroke="#4338ca" />
      <text x="95" y="83" textAnchor="middle" fill="#a5b4fc" fontSize="9.5" fontFamily="monospace" fontWeight="700">SCFB1:eyJrIjoi...</text>
      <text x="95" y="114" textAnchor="middle" fill="#e2e8f0" fontSize="10.5">첫 화면 [학교 전용 서버 연결]</text>
      <text x="95" y="131" textAnchor="middle" fill="#34d399" fontSize="11" fontWeight="800">붙여넣기 1번으로 완료!</text>
    </g>

    {/* Method C: JSON File */}
    <g transform="translate(432, 102)">
      <rect x="0" y="0" width="190" height="156" rx="16" fill="#0e221b" stroke="#34d399" strokeWidth="1.6" />
      <rect x="12" y="12" width="166" height="24" rx="8" fill="#059669" />
      <text x="95" y="28" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">C. 📥 설정 파일 (.json)</text>
      <text x="95" y="56" textAnchor="middle" fill="#a7f3d0" fontSize="11" fontWeight="800">USB · 공유폴더 일괄 배포</text>
      <rect x="14" y="68" width="162" height="24" rx="6" fill="#0f172a" stroke="#065f46" />
      <text x="95" y="83" textAnchor="middle" fill="#6ee7b7" fontSize="8.5" fontFamily="monospace">SchoolCall_서버설정.json</text>
      <text x="95" y="114" textAnchor="middle" fill="#e2e8f0" fontSize="10.5">전자칠판에서 [파일 불러오기]</text>
      <text x="95" y="131" textAnchor="middle" fill="#34d399" fontSize="11" fontWeight="800">오타 없이 클릭 2번 끝!</text>
    </g>
  </svg>
);

interface GuideStepDef {
  num: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  illustration: React.ReactNode;
  bullets: string[];
  extra?: 'firebaseLink' | 'rulesCopy' | 'deployBadges';
}

const GUIDE_STEPS: GuideStepDef[] = [
  {
    num: 1,
    shortTitle: '무료 Firebase 생성',
    title: '1단계. 학교 담당자 구글 계정으로 무료 Firebase 프로젝트 만들기',
    subtitle: '카드 등록 없이 무료 Spark 요금제(동시접속 100명)로 학교 1곳 전 교실을 평생 무료 운영할 수 있습니다.',
    illustration: <Step1Illustration />,
    bullets: [
      'Firebase 콘솔(console.firebase.google.com)에 학교 담당자 구글 계정으로 로그인합니다.',
      '[프로젝트 만들기(추가)]를 누르고 영문 프로젝트 이름(예: busan-high-call)을 입력합니다.',
      'Google 애널리틱스는 꺼두셔도 되며, [프로젝트 만들기]를 누르면 20초 내 생성됩니다.',
    ],
    extra: 'firebaseLink',
  },
  {
    num: 2,
    shortTitle: 'DB 생성 & 규칙',
    title: '2단계. Realtime Database 생성 및 읽기/쓰기 규칙 게시',
    subtitle: '실시간 알림·시간표·파일 전송이 저장될 우리 학교 전용 DB를 만드는 단계입니다.',
    illustration: <Step2Illustration />,
    bullets: [
      '왼쪽 메뉴 [빌드] → [Realtime Database] → [데이터베이스 만들기]를 클릭합니다.',
      '위치는 싱가포르(asia-southeast1) 선택 → [테스트 모드에서 시작]으로 생성합니다.',
      '상단 [규칙] 탭에서 아래 규칙 JSON을 붙여넣고 [게시]를 누릅니다. (30일 만료 방지)',
      '상단 [데이터] 탭 맨 위에 보이는 DB 주소(https://...firebasedatabase.app)를 확인해 둡니다.',
    ],
    extra: 'rulesCopy',
  },
  {
    num: 3,
    shortTitle: '코드 복사',
    title: '3단계. 웹 앱(</>) 등록 후 firebaseConfig 코드 통째로 복사',
    subtitle: '코딩 지식 없이 화면에 나오는 설정 코드만 그대로 복사하면 됩니다.',
    illustration: <Step3Illustration />,
    bullets: [
      '왼쪽 상단 톱니바퀴(⚙️ 프로젝트 설정) → 하단 [내 앱]에서 웹(</>) 아이콘을 클릭합니다.',
      '앱 닉네임(예: SchoolCall)을 입력하고 [앱 등록]을 누릅니다.',
      '화면에 표시되는 const firebaseConfig = { ... }; 코드 전체를 복사합니다.',
    ],
  },
  {
    num: 4,
    shortTitle: '연결 테스트·적용',
    title: '4단계. SchoolCall에 붙여넣고 연결 테스트 → 적용!',
    subtitle: '복사한 코드를 그대로 붙여넣으면 자동 인식되며, 기존 학교와 데이터가 100% 분리됩니다.',
    illustration: <Step4Illustration />,
    bullets: [
      '첫 화면 하단의 [🏫 학교 전용 서버 연결] 버튼을 누릅니다.',
      '학교명을 적고, 큰 입력칸에 복사한 firebaseConfig 코드를 그대로 붙여넣습니다. (databaseURL이 빠진 경우 보충 입력칸에 붙여넣기)',
      '[🔍 연결 테스트]로 "연결 성공!"을 확인한 뒤 [적용(자동 새로고침)]을 누릅니다.',
      '적용 후 [관리자 모드](초기 PIN: 0000)에서 학교명·NEIS 코드·명렬을 저장하고 PIN을 변경하세요.',
    ],
  },
  {
    num: 5,
    shortTitle: '전 교실·교사 배포',
    title: '5단계. 우리 학교 전 교실 전자칠판 & 선생님 PC에 1분 배포',
    subtitle: '적용이 끝난 PC에서 전용 링크 · 연결 코드 · 설정 파일(.json)이 자동 생성됩니다.',
    illustration: <Step5Illustration />,
    bullets: [
      '웹/스마트폰 선생님: [🔗 학교 전용 링크] 또는 [📱 모바일 QR]을 1번만 열면 자동 영구 저장!',
      '교실 전자칠판 / 교무실 .exe: 첫 화면 [학교 전용 서버 연결]에서 [🔑 연결 코드(SCFB1:...)] 붙여넣기 또는 [📥 .json 파일 불러오기] 1번이면 끝!',
      '교실 전자칠판은 학년·반 선택 후 "다음부터 이 기기에서는 선택한 모드로 바로 시작하기"를 체크해 두세요.',
    ],
    extra: 'deployBadges',
  },
];

export const OtherSchoolGuideModal: React.FC<{
  isOpen: boolean;
  initialStep?: number;
  onClose: () => void;
  onOpenServerSetup: () => void;
}> = ({ isOpen, initialStep = 0, onClose, onOpenServerSetup }) => {
  const [stepIdx, setStepIdx] = useState<number>(initialStep);
  const [viewAll, setViewAll] = useState<boolean>(false);
  const [copiedRules, setCopiedRules] = useState<boolean>(false);

  React.useEffect(() => {
    if (isOpen) {
      setStepIdx(Math.max(0, Math.min(GUIDE_STEPS.length - 1, initialStep)));
    }
  }, [isOpen, initialStep]);

  if (!isOpen) return null;

  const copyRules = async () => {
    try {
      await navigator.clipboard.writeText(RULES_JSON_TEXT);
      setCopiedRules(true);
      setTimeout(() => setCopiedRules(false), 2000);
    } catch {}
  };

  const renderStepCard = (step: GuideStepDef) => (
    <div key={step.num} className="space-y-4">
      <div className="space-y-1">
        <h3 className="text-base sm:text-lg font-black text-white break-keep">{step.title}</h3>
        <p className="text-xs text-emerald-200/80 break-keep">{step.subtitle}</p>
      </div>

      {/* 그림 목업 */}
      <div className="w-full overflow-hidden rounded-2xl shadow-lg">{step.illustration}</div>

      {/* 단계별 설명 */}
      <ul className="space-y-2 bg-[#0f1d16] border border-emerald-800/50 rounded-2xl p-4 text-xs sm:text-sm text-slate-200">
        {step.bullets.map((b, i) => (
          <li key={i} className="flex items-start gap-2.5 leading-relaxed break-keep">
            <span className="w-5 h-5 rounded-full bg-emerald-600/80 text-white text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">
              {i + 1}
            </span>
            <span>{b}</span>
          </li>
        ))}
      </ul>

      {step.extra === 'firebaseLink' && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-sky-950/40 border border-sky-500/40 rounded-2xl px-4 py-3">
          <span className="text-xs font-bold text-sky-200">
            🔥 지금 바로 새 창에서 Firebase 콘솔을 열어 시작해 보세요.
          </span>
          <a
            href="https://console.firebase.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black flex items-center gap-1.5 no-underline transition-colors"
          >
            <ExternalLink size={14} />
            <span>Firebase 콘솔 열기</span>
          </a>
        </div>
      )}

      {step.extra === 'rulesCopy' && (
        <div className="bg-[#0b1220] border border-emerald-500/40 rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-300">
              📋 [규칙] 탭에 그대로 붙여넣을 JSON 코드
            </span>
            <button
              type="button"
              onClick={copyRules}
              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {copiedRules ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedRules ? '복사 완료!' : '규칙 코드 복사'}</span>
            </button>
          </div>
          <pre className="text-xs font-mono text-emerald-200 bg-black/50 p-3 rounded-xl overflow-x-auto m-0">
            {RULES_JSON_TEXT}
          </pre>
        </div>
      )}

      {step.extra === 'deployBadges' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="bg-amber-950/40 border border-amber-500/40 rounded-xl p-3 space-y-1">
            <div className="font-black text-amber-300 flex items-center gap-1.5">
              <Link2 size={14} /> 전용 링크 · QR
            </div>
            <p className="text-[11px] text-slate-300 break-keep">
              선생님 스마트폰/웹 브라우저에서 1회 클릭·스캔으로 즉시 저장
            </p>
          </div>
          <div className="bg-indigo-950/40 border border-indigo-500/40 rounded-xl p-3 space-y-1">
            <div className="font-black text-indigo-300 flex items-center gap-1.5">
              <Key size={14} /> 연결 코드 (SCFB1)
            </div>
            <p className="text-[11px] text-slate-300 break-keep">
              교실·교무실 .exe 앱 첫 화면에서 코드 1줄 붙여넣기
            </p>
          </div>
          <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-xl p-3 space-y-1">
            <div className="font-black text-emerald-300 flex items-center gap-1.5">
              <FolderDown size={14} /> 설정 파일 (.json)
            </div>
            <p className="text-[11px] text-slate-300 break-keep">
              USB·공유폴더로 담아 교실 전자칠판에서 파일 불러오기
            </p>
          </div>
        </div>
      )}
    </div>
  );

  const curStep = GUIDE_STEPS[stepIdx];

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
      style={{ WebkitAppRegion: 'no-drag' } as any}
      onClick={onClose}
    >
      <div
        className="bg-[#14241c] border-2 border-emerald-500/50 rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl my-auto text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="px-6 py-4 bg-[#101e17] border-b border-emerald-800/60 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <BookOpen size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black text-white truncate">
                🏫 타 학교 무료 도입 · 그림 설치 가이드
              </h2>
              <p className="text-[11px] text-emerald-300/80 truncate">
                공용 설치파일 1개 + 학교별 무료 Firebase DB 완전 독립 운영 (약 5분 완성)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setViewAll((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-200 text-xs font-bold cursor-pointer transition-colors"
            >
              {viewAll ? '단계별 보기' : '전체 한눈에 보기'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white cursor-pointer"
              title="닫기"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* 단계 네비게이션 탭 (단계별 보기일 때) */}
        {!viewAll && (
          <div className="px-6 py-3 bg-[#101e17]/70 border-b border-emerald-900/50 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {GUIDE_STEPS.map((s, idx) => {
              const active = idx === stepIdx;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-emerald-600 text-white shadow-md font-black'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center ${
                      active ? 'bg-white text-emerald-700' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {s.num}
                  </span>
                  <span>{s.shortTitle}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* 본문 */}
        <div className="p-6 overflow-y-auto flex-1 space-y-8">
          {viewAll ? (
            GUIDE_STEPS.map((step) => (
              <div key={step.num} className="pb-6 border-b border-emerald-800/40 last:border-b-0 last:pb-0">
                {renderStepCard(step)}
              </div>
            ))
          ) : (
            renderStepCard(curStep)
          )}
        </div>

        {/* 하단 푸터 */}
        <div className="px-6 py-4 bg-[#101e17] border-t border-emerald-800/60 flex items-center justify-between flex-wrap gap-3 shrink-0">
          {!viewAll ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft size={15} />
                이전
              </button>
              <button
                type="button"
                disabled={stepIdx === GUIDE_STEPS.length - 1}
                onClick={() => setStepIdx((i) => Math.min(GUIDE_STEPS.length - 1, i + 1))}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
              >
                다음
                <ChevronRight size={15} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-[11px] text-emerald-300/80 font-bold">
              <span className="flex items-center gap-1"><ShieldCheck size={14} /> 개인정보 학교별 독립</span>
              <span className="flex items-center gap-1"><Zap size={14} /> 자동 업데이트 지원</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenServerSetup();
              }}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white text-xs font-black flex items-center gap-1.5 shadow-lg cursor-pointer transition-all active:scale-95"
            >
              <Database size={14} />
              <span>지금 바로 학교 전용 서버 연결하기</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* =========================================================
 * 첫 화면 하단에 표시되는 컴팩트 안내 카드 (그림 포함)
 * ========================================================= */
export const HomeOtherSchoolGuideCard: React.FC<{
  isCustomSchool: boolean;
  customProjectId?: string;
  onOpenGuide: (stepIdx?: number) => void;
  onOpenServerSetup: () => void;
}> = ({ isCustomSchool, customProjectId, onOpenGuide, onOpenServerSetup }) => {
  return (
    <div className="w-full max-w-4xl mx-auto bg-[#152a20]/90 border border-emerald-600/40 rounded-3xl p-5 sm:p-6 shadow-xl text-left space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[11px] font-black">
              <Sparkles size={12} />
              타 학교 무료 도입 · 배포 안내
            </span>
            {isCustomSchool && customProjectId && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[11px] font-bold font-mono">
                ✓ 현재 전용 서버: {customProjectId}
              </span>
            )}
          </div>
          <h3 className="text-sm sm:text-base font-black text-white break-keep">
            다른 학교에서도 공용 설치파일 그대로, 학교 전용 무료 Firebase만 연결해 바로 쓰세요!
          </h3>
          <p className="text-[11px] sm:text-xs text-emerald-200/75 break-keep">
            학생 명렬·알림·파일은 각 학교의 무료 Firebase DB에 100% 독립 저장되며, 기능 업데이트는 자동으로 반영됩니다.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => onOpenGuide(0)}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-95"
          >
            <BookOpen size={15} />
            <span>단계별 그림 가이드</span>
          </button>
          <button
            type="button"
            onClick={onOpenServerSetup}
            className="px-4 py-2.5 rounded-xl bg-emerald-700/80 hover:bg-emerald-600 text-white text-xs font-bold border border-emerald-400/40 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Database size={14} />
            <span>서버 연결 · 배포</span>
          </button>
        </div>
      </div>

      {/* 한눈에 보는 4단계 그림 흐름도 (각 카드를 클릭하면 해당 단계 상세 그림 가이드 열림) */}
      <div className="bg-[#0e1d16] rounded-2xl p-2 sm:p-3 border border-emerald-800/50">
        <HomeDistributionFlowSvg onSelectStep={(idx) => onOpenGuide(idx)} />
        <div className="flex items-center justify-between flex-wrap gap-2 px-2 pt-1 text-[10.5px] text-emerald-300/75">
          <span className="flex items-center gap-3 flex-wrap">
            <span className="flex items-center gap-1"><Monitor size={12} /> 전자칠판(.exe): 연결 코드·JSON 1회 적용</span>
            <span className="flex items-center gap-1"><Smartphone size={12} /> 선생님 웹/폰: 전용 링크·QR 1회 클릭</span>
          </span>
          <span className="text-amber-300/90 font-bold">👆 위 그림의 각 단계를 클릭하면 상세 화면 가이드가 열립니다</span>
        </div>
      </div>
    </div>
  );
};
