const { app, BrowserWindow, Tray, Menu, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const dotenv = require('dotenv');

dotenv.config({ path: require('path').join(__dirname, '.env') });

let mainWindow;
let tray = null;
let hideTimeout = null;
let scheduledShowTimeout = null;
let startupHideTimeout = null;

const classSchedule = [
  { start: "08:30", end: "09:20" },
  { start: "09:30", end: "10:20" },
  { start: "10:30", end: "11:20" },
  { start: "11:30", end: "12:20" },
  { start: "13:20", end: "14:10" },
  { start: "14:20", end: "15:10" },
  { start: "15:20", end: "16:10" },
  { start: "16:30", end: "17:20" },
];

function getTimeInMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

function getDelayUntilClassEnds() {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  
  for (const period of classSchedule) {
    const startMins = getTimeInMinutes(period.start);
    const endMins = getTimeInMinutes(period.end);
    
    if (currentMinutes >= startMins && currentMinutes < endMins) {
      // Calculate delay in milliseconds until the class ends
      const endHour = Math.floor(endMins / 60);
      const endMinute = endMins % 60;
      const targetTime = new Date(now);
      targetTime.setHours(endHour, endMinute, 0, 0);
      return targetTime.getTime() - now.getTime();
    }
  }
  return 0; // Not in class
}

function createWindow() {
  mainWindow = new BrowserWindow({
    icon: path.join(__dirname, 'public', 'icon.ico'),
    width: 1280,
    height: 720,
    show: false,
    frame: false,
    fullscreenable: true,
    backgroundColor: '#111a15', // Prevents white screen
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false
    }
  });

  const isDev = !app.isPackaged;
  const REMOTE_APP_URL = 'https://schoolcall.pages.dev/#tv-setup';

  if (isDev) {
    mainWindow.loadURL('http://localhost:3000/#tv-setup');
  } else {
    // 새로 실행될 때마다 캐시를 비우고 최신 웹 배포 버전을 우선 로드
    mainWindow.webContents.session.clearCache().catch(() => {});
    mainWindow.loadURL(REMOTE_APP_URL).catch(() => {
      console.log('원격 서버 로드 실패: 로컬 내장 파일로 로드합니다.');
      mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'), { hash: 'tv-setup' });
    });

    mainWindow.webContents.on('did-fail-load', (event, errorCode) => {
      if (errorCode !== -3) {
        console.log(`원격 로드 실패 (코드: ${errorCode}): 로컬 내장 파일로 전환합니다.`);
        mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'), { hash: 'tv-setup' });
      }
    });
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch((err) => console.error('openExternal error:', err));
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.setAlwaysOnTop(false);
        if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
        mainWindow.minimize();
      }
    }
    return { action: 'deny' };
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function showPopup(timeoutSec, isClassTime) {
  if (!mainWindow) return;
  
  if (hideTimeout) {
    clearTimeout(hideTimeout);
    hideTimeout = null;
  }
  
  if (mainWindow.isMinimized()) mainWindow.restore();
  
  mainWindow.show();
  mainWindow.setAlwaysOnTop(true, 'screen-saver');

  if (isClassTime) {
    // 수업 시간에는 화면 우측 하단에 조그만 팝업 창으로 띄우기
    mainWindow.setFullScreen(false);
    const { screen } = require('electron');
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.workAreaSize;
    const popupWidth = 640;
    const popupHeight = 400;
    mainWindow.setBounds({
      x: width - popupWidth - 20,
      y: height - popupHeight - 20,
      width: popupWidth,
      height: popupHeight
    });
  } else {
    // 쉬는 시간에는 전체 화면
    mainWindow.setFullScreen(true);
  }

  mainWindow.focus();
  
  setTimeout(() => {
    if (mainWindow) mainWindow.setAlwaysOnTop(false);
  }, 2000);
  
  // React의 카운트다운 타이머가 'hide-window'를 전송하여 화면을 닫습니다.
  // timeoutSec === 0(직접 닫을 때까지 유지)일 때는 자동 숨김 타이머를 걸지 않습니다.
  // 예외 상황(렌더링 중단 등)을 대비한 안전망 타이머 (지정 시간 + 10초, 기본 300초)
  if (timeoutSec !== 0) {
    const fallbackSec = timeoutSec ? (Number(timeoutSec) + 10) : 300;
    hideTimeout = setTimeout(() => {
      if (mainWindow) {
        mainWindow.setFullScreen(false);
        mainWindow.hide();
      }
    }, fallbackSec * 1000);
  }
}


app.whenReady().then(() => {
  if (app.isPackaged) {
    app.setLoginItemSettings({
      openAtLogin: true,
      openAsHidden: false, // Start normally, hide after 1 min
      args: []
    });
  }

  createWindow();

  tray = new Tray(path.join(__dirname, 'public', 'icon.ico'));
  const contextMenu = Menu.buildFromTemplate([
    { label: '화면 열기/숨기기', click: () => { 
        if (mainWindow) {
            if (mainWindow.isVisible()) {
              mainWindow.setFullScreen(false);
              mainWindow.hide();
            } else {
              mainWindow.show();
            }
        }
    }},
    { label: '종료', click: () => app.quit() }
  ]);
  tray.setContextMenu(contextMenu);
  tray.setToolTip('학생 호출 도우미');

  tray.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.setFullScreen(false);
        mainWindow.hide();
      } else {
        mainWindow.show();
      }
    }
  });

  // 1분 후 백그라운드(트레이)로 자동 숨김 (업데이트 진행 중에는 숨기지 않음)
  startupHideTimeout = setTimeout(() => {
    if (!isAutoUpdating && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setFullScreen(false);
      mainWindow.hide();
    }
  }, 60000);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// React에서 창 숨기기 명령 수신 (바탕화면 나가기 또는 팝업 시간 종료)
ipcMain.on('hide-window', () => {
  if (hideTimeout) {
    clearTimeout(hideTimeout);
    hideTimeout = null;
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setAlwaysOnTop(false);
    mainWindow.setFullScreen(false);
    mainWindow.minimize();
    mainWindow.hide();
  }
});

ipcMain.on('trigger-my-call', (event, data) => {
  if (scheduledShowTimeout) {
    clearTimeout(scheduledShowTimeout);
    scheduledShowTimeout = null;
  }

  const timeoutSec = (data && data.timeout !== undefined && data.timeout !== null) ? Number(data.timeout) : null;
  const isClassTime = (data && data.isClassTime) ? Boolean(data.isClassTime) : false;
  showPopup(timeoutSec, isClassTime);
});

ipcMain.handle('open-external-url', async (event, rawUrl) => {
  try {
    let targetUrl = String(rawUrl || '').trim();
    if (!targetUrl) return { success: false, error: 'URL이 비어 있습니다.' };
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = 'https://' + targetUrl;
    }
    const parsed = new URL(targetUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { success: false, error: '허용되지 않는 URL 프로토콜입니다.' };
    }
    await shell.openExternal(parsed.toString());
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setAlwaysOnTop(false);
      if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
      mainWindow.minimize();
    }
    return { success: true };
  } catch (err) {
    console.error('open-external-url error:', err);
    return { success: false, error: err.message };
  }
});

// Reuse existing IPC handlers if needed, though class view might only receive notifications.
// I'll keep the file lean and focused on just the notification popup.


// --- [Appin (압핀) 엑셀 자동 동기화 엔진] ---
const fs_appin = require('fs');
const chokidar_appin = require('chokidar');
const xlsx_appin = require('xlsx');

const APPIN_WATCH_DIR = path.join('C:', 'AppinData'); 
const TARGET_FILE_NAME = 'timetable.xlsx';
const FULL_FILE_PATH = path.join(APPIN_WATCH_DIR, TARGET_FILE_NAME);

function cleanSubjectName(rawText) {
  if (!rawText) return '-';
  let s = String(rawText).trim();
  s = s.split('/')[0].split('(')[0];
  s = s.replace(/^[A-Z](?=[가-힣])/, '');
  s = s.trim();
  return s || '-';
}

function parseAppinExcel(filePath) {
  try {
    const workbook = xlsx_appin.readFile(filePath);
    const newTimetables = {};
    let updatedClasses = 0;

    workbook.SheetNames.forEach(sheetName => {
      const ws = workbook.Sheets[sheetName];
      const data = xlsx_appin.utils.sheet_to_json(ws, { header: 1 });
      
      let defaultGrade = "1";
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
            let classStr = "1";
            const m1 = className.match(/([0-9]+)학년\s*([0-9]+)반/);
            const m2 = className.match(/([0-9]+)-([0-9]+)/);
            const m3 = className.match(/([0-9]+)반/);
            if (m1) { gradeStr = m1[1]; classStr = m1[2]; }
            else if (m2) { gradeStr = m2[1]; classStr = m2[2]; }
            else if (m3) { classStr = m3[1]; }
            else {
              const m4 = className.match(/^([0-9]+)$/);
              if (m4) classStr = m4[1];
            }

            const classKey = `${gradeStr}-${classStr}`;
            if (!newTimetables[classKey]) newTimetables[classKey] = {};
            
            for (let period = 1; period <= 7; period++) {
              const targetRow = data[r + period];
              if (!targetRow) continue;
              
              for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
                const dayKey = String(dayOffset + 1); 
                if (!newTimetables[classKey][dayKey]) newTimetables[classKey][dayKey] = {};
                newTimetables[classKey][dayKey][period] = cleanSubjectName(targetRow[c + dayOffset]);
              }
            }
            updatedClasses++;
          }
        }
      }
    });

    console.log('[자동 갱신] 압핀 시간표 파싱 성공:', FULL_FILE_PATH, `(업데이트: ${updatedClasses}학급)`);
    return { success: true, data: newTimetables, count: updatedClasses };
  } catch (error) {
    console.error('[자동 갱신 오류] 엑셀 파싱 실패:', error);
    return { success: false, error: error.message };
  }
}

function initAppinAutoSync() {
  try {
    if (!fs_appin.existsSync(APPIN_WATCH_DIR)) {
      try {
        fs_appin.mkdirSync(APPIN_WATCH_DIR, { recursive: true });
      } catch (e) {
        console.log("Could not create C:\\AppinData", e.message);
      }
    }

    const watcher = chokidar_appin.watch(FULL_FILE_PATH, {
      persistent: true,
      ignoreInitial: false, 
      awaitWriteFinish: {   
        stabilityThreshold: 2000,
        pollInterval: 100
      }
    });

    const triggerUpdate = (filePath) => {
      console.log(`[감지됨] 압핀 엑셀 파일 변경: ${filePath}`);
      const result = parseAppinExcel(filePath);
      if (result.success && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('timetable-auto-updated', result.data);
      }
    };

    watcher.on('change', triggerUpdate);
    watcher.on('add', triggerUpdate);
    console.log("Appin Watcher Started at", FULL_FILE_PATH);
  } catch (e) {
    console.log("Appin watcher init failed", e.message);
  }
}

// --- [실행 시 GitHub Release 기반 자동 업데이트 엔진] ---
const VERSION_CHECK_URL = 'https://schoolcall.pages.dev/version.json';
let isAutoUpdating = false;

function isNewerSemver(latest, current) {
  const l = String(latest || '').replace(/^v/i, '').split('.').map(Number);
  const c = String(current || '').replace(/^v/i, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const lv = l[i] || 0;
    const cv = c[i] || 0;
    if (lv > cv) return true;
    if (lv < cv) return false;
  }
  return false;
}

function sendAutoUpdateStatus(payload) {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('auto-update-status', payload);
    }
  } catch (e) {}
}

async function checkAndAutoUpdateExe(forceCheck = false) {
  if (!app.isPackaged || isAutoUpdating) return { updated: false, reason: 'skipped' };
  isAutoUpdating = true;
  try {
    const netFetch = require('electron').net.fetch || global.fetch;
    const res = await netFetch(`${VERSION_CHECK_URL}?t=${Date.now()}`, {
      headers: { 'Cache-Control': 'no-cache', 'User-Agent': 'SchoolCallApp-Class-Updater' }
    });
    if (!res.ok) return { updated: false, reason: `http_${res.status}` };
    const data = await res.json();
    const latestVersion = String(data.latestVersion || '').trim();
    const currentVersion = app.getVersion();

    if (!latestVersion || !isNewerSemver(latestVersion, currentVersion)) {
      return { updated: false, reason: 'up_to_date', currentVersion, latestVersion };
    }

    const downloadUrl = data.downloadUrlClass || data.downloadUrl;
    if (!downloadUrl || !downloadUrl.toLowerCase().endsWith('.exe')) {
      return { updated: false, reason: 'no_exe_url' };
    }

    // 무한 재설치 루프 방지 (동일 버전 최근 10분 이내 시도 기록 확인)
    const stateFile = path.join(app.getPath('userData'), 'auto_update_state.json');
    if (!forceCheck && fs.existsSync(stateFile)) {
      try {
        const prev = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        if (prev.version === latestVersion && Date.now() - Number(prev.attemptedAt || 0) < 10 * 60 * 1000) {
          return { updated: false, reason: 'recently_attempted' };
        }
      } catch (e) {}
    }

    if (startupHideTimeout) {
      clearTimeout(startupHideTimeout);
      startupHideTimeout = null;
    }

    sendAutoUpdateStatus({ status: 'downloading', version: latestVersion, message: `새 버전(${latestVersion}) 자동 업데이트 다운로드 중...` });
    console.log(`[자동 업데이트] 새 버전 감지: ${currentVersion} -> ${latestVersion}, 다운로드 시작: ${downloadUrl}`);

    const dlRes = await netFetch(downloadUrl, {
      redirect: 'follow',
      headers: { 'User-Agent': 'SchoolCallApp-Class-Updater' }
    });
    if (!dlRes.ok) {
      throw new Error(`설치 파일 다운로드 실패 (HTTP ${dlRes.status})`);
    }

    const buf = Buffer.from(await dlRes.arrayBuffer());
    // 유효한 Windows PE 실행 파일('MZ' 헤더 & 최소 1MB) 검증
    if (buf.length < 1024 * 1024 || buf[0] !== 0x4d || buf[1] !== 0x5a) {
      throw new Error('다운로드된 파일이 유효한 설치 파일(.exe)이 아닙니다.');
    }

    const safeVer = latestVersion.replace(/[^a-zA-Z0-9._-]/g, '');
    const installerPath = path.join(app.getPath('temp'), `SchoolCallApp_Class_Update_${safeVer}.exe`);
    const tmpPath = `${installerPath}.tmp`;
    fs.writeFileSync(tmpPath, buf);
    fs.renameSync(tmpPath, installerPath);

    try {
      fs.writeFileSync(stateFile, JSON.stringify({ version: latestVersion, attemptedAt: Date.now() }), 'utf8');
    } catch (e) {}

    sendAutoUpdateStatus({ status: 'installing', version: latestVersion, message: `새 버전(${latestVersion}) 자동 설치 및 재실행 중...` });
    console.log(`[자동 업데이트] 다운로드 완료 (${buf.length} bytes). 무인 설치 후 자동 재실행합니다.`);

    const escapePs = (s) => String(s).replace(/'/g, "''");
    const exeFileName = path.basename(process.execPath);
    const exeNameNoExt = path.basename(process.execPath, '.exe');
    const installDir = path.dirname(process.execPath);
    const logPath = path.join(app.getPath('userData'), 'auto_update.log');
    const psExe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

    const psScript = [
      `$log = '${escapePs(logPath)}'`,
      `$exeFile = '${escapePs(exeFileName)}'`,
      `$exeName = '${escapePs(exeNameNoExt)}'`,
      `$installDir = '${escapePs(installDir)}'`,
      `Add-Content -LiteralPath $log -Value ("[" + (Get-Date -Format 's') + "] Start auto-update to ${escapePs(latestVersion)}")`,
      'Start-Sleep -Seconds 1',
      'for ($i = 0; $i -lt 20; $i++) {',
      '  & taskkill.exe /F /T /IM $exeFile 2>$null | Out-Null',
      '  Get-Process -Name $exeName -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue',
      '  Get-CimInstance -ClassName Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($installDir, [System.StringComparison]::OrdinalIgnoreCase) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }',
      '  $stillRunning = Get-Process -Name $exeName -ErrorAction SilentlyContinue',
      '  if (-not $stillRunning) { break }',
      '  Start-Sleep -Milliseconds 500',
      '}',
      'Start-Sleep -Seconds 1',
      `Add-Content -LiteralPath $log -Value ("[" + (Get-Date -Format 's') + "] Running silent installer: ${escapePs(installerPath)}")`,
      `$proc = Start-Process -FilePath '${escapePs(installerPath)}' -ArgumentList '--updated', '/S' -Wait -PassThru`,
      `Add-Content -LiteralPath $log -Value ("[" + (Get-Date -Format 's') + "] Installer exited with code: " + $proc.ExitCode)`,
      'Start-Sleep -Seconds 2',
      `if ((Test-Path -LiteralPath '${escapePs(process.execPath)}') -and (-not (Get-Process -Name $exeName -ErrorAction SilentlyContinue))) {`,
      `  Add-Content -LiteralPath $log -Value ("[" + (Get-Date -Format 's') + "] Relaunching app")`,
      `  Start-Process -FilePath '${escapePs(process.execPath)}'`,
      '}',
      `Remove-Item -LiteralPath '${escapePs(installerPath)}' -Force -ErrorAction SilentlyContinue`,
      'Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue'
    ].join('\r\n');

    const ps1Path = path.join(app.getPath('temp'), `schoolcall_class_update_${Date.now()}.ps1`);
    fs.writeFileSync(ps1Path, '\uFEFF' + psScript, 'utf8');

    // Windows 11에서 직접 spawn(powershell, detached)가 무음 실패하는 문제를 회피하기 위해 cmd start /min 경유 실행
    const child = spawn('cmd.exe', [
      '/c', 'start', '', '/min',
      psExe,
      '-NoProfile',
      '-NonInteractive',
      '-WindowStyle', 'Hidden',
      '-ExecutionPolicy', 'Bypass',
      '-File', ps1Path
    ], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true
    });
    child.unref();

    setTimeout(() => {
      try { if (tray) tray.destroy(); } catch (e) {}
      try { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.destroy(); } catch (e) {}
      app.exit(0);
    }, 500);

    return { updated: true, version: latestVersion };
  } catch (err) {
    console.error('[자동 업데이트 오류]:', err);
    sendAutoUpdateStatus({ status: 'error', message: err.message });
    return { updated: false, error: err.message };
  } finally {
    isAutoUpdating = false;
  }
}

app.whenReady().then(() => {
  setTimeout(initAppinAutoSync, 2000);
  // 전자칠판 앱 실행 시 최신 버전 자동 확인 및 무인 업데이트 실행
  setTimeout(() => {
    checkAndAutoUpdateExe(false);
  }, 3000);
});


ipcMain.handle('fetch-local-url', async (event, { url }) => {
  try {
    const res = await require('electron').net.fetch((url.startsWith('http') ? url : 'http://' + url).replace(/\/(\d{2,5})$/, ':$1'), {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
    });
    const text = await res.text();
    return { success: true, data: text };
  } catch (err) {
    console.error('Local fetch error:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('fetch-riro-meal', async (event, { url, riroId, riroPw, year, month }) => {
  try {
    let targetUrl = String(url || '').trim();
    if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
      targetUrl = 'https://' + targetUrl;
    }
    const parsedUrl = new URL(targetUrl);
    const origin = parsedUrl.origin;
    const netFetch = require('electron').net.fetch || global.fetch;
    const userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
    let cookieHeader = '';

    if (riroId && riroPw) {
      try {
        const loginParams = new URLSearchParams();
        loginParams.append('app', 'user');
        loginParams.append('mode', 'login');
        loginParams.append('userType', '1');
        loginParams.append('id', String(riroId).trim());
        loginParams.append('pw', String(riroPw).trim());

        const loginRes = await netFetch(`${origin}/ajax.php`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'User-Agent': userAgent,
            'Referer': `${origin}/user.php`,
            'X-Requested-With': 'XMLHttpRequest'
          },
          body: loginParams.toString(),
          redirect: 'manual'
        });
        const rawCookies = loginRes.headers.getSetCookie
          ? loginRes.headers.getSetCookie()
          : [loginRes.headers.get('set-cookie')].filter(Boolean);
        if (rawCookies && rawCookies.length > 0) {
          cookieHeader = rawCookies.map((c) => c.split(';')[0]).join('; ');
        }
      } catch (e) {}
    }

    const urlsToTry = [];
    if (parsedUrl.pathname === '/' || parsedUrl.pathname === '') {
      const ymQuery = year && month ? `?year=${year}&month=${String(month).padStart(2, '0')}` : '';
      urlsToTry.push(`${origin}/meal.php${ymQuery}`);
      urlsToTry.push(`${origin}/`);
    } else {
      urlsToTry.push(targetUrl);
    }

    let combinedHtml = '';
    for (const u of urlsToTry) {
      try {
        const pageRes = await netFetch(u, {
          headers: {
            'User-Agent': userAgent,
            'Referer': origin,
            ...(cookieHeader ? { 'Cookie': cookieHeader } : {})
          }
        });
        const html = await pageRes.text();
        if (html && html.length > 100) {
          const cleaned = html
            .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
            .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
            .replace(/<!--[\s\S]*?-->/g, ' ')
            .replace(/\s+/g, ' ');
          combinedHtml += `\n[SOURCE: ${u}]\n` + cleaned.substring(0, 25000);
        }
      } catch (e) {}
    }

    if (!combinedHtml) {
      return { success: false, error: '리로스쿨에서 데이터를 가져오지 못했습니다.' };
    }
    return { success: true, data: combinedHtml };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('save-and-open-file', async (event, { fileName, base64Data }) => {
  try {
    const rawName = path.basename(String(fileName || '').trim()).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
    if (!rawName || !base64Data) {
      return { success: false, error: '파일 이름 또는 데이터가 비어 있습니다.' };
    }
    const ext = path.extname(rawName).toLowerCase();
    const allowedExts = new Set([
      '.pdf', '.ppt', '.pptx', '.xls', '.xlsx', '.hwp', '.hwpx',
      '.doc', '.docx', '.txt', '.csv', '.png', '.jpg', '.jpeg', '.webp'
    ]);
    if (!allowedExts.has(ext)) {
      return { success: false, error: `허용되지 않는 파일 형식입니다 (${ext || '확장자 없음'}).` };
    }

    const buf = Buffer.from(String(base64Data), 'base64');
    if (buf.length === 0 || buf.length > 15 * 1024 * 1024) {
      return { success: false, error: '파일 크기가 허용 범위(최대 15MB)를 벗어났습니다.' };
    }

    const saveDir = path.join(app.getPath('downloads'), 'SchoolCall');
    if (!fs.existsSync(saveDir)) {
      fs.mkdirSync(saveDir, { recursive: true });
    }

    let targetPath = path.join(saveDir, rawName);
    try {
      fs.writeFileSync(targetPath, buf);
    } catch (writeErr) {
      // 동일 파일이 이미 파워포인트/한글 등에서 열려 잠겨 있으면 타임스탬프를 붙여 저장
      const base = path.basename(rawName, ext);
      const stamp = new Date().toTimeString().slice(0, 8).replace(/:/g, '');
      targetPath = path.join(saveDir, `${base}_${stamp}${ext}`);
      fs.writeFileSync(targetPath, buf);
    }

    const openErr = await shell.openPath(targetPath);
    if (openErr) {
      return { success: false, error: `파일 실행 실패: ${openErr}`, savedPath: targetPath };
    }

    // 파워포인트·엑셀·한글·PDF 뷰어가 가려지지 않고 바로 앞면에 뜨도록 창 정리
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setAlwaysOnTop(false);
      if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
      mainWindow.minimize();
    }

    return { success: true, savedPath: targetPath };
  } catch (err) {
    console.error('save-and-open-file error:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('get-app-version', () => app.getVersion());
ipcMain.handle('trigger-auto-update', async () => checkAndAutoUpdateExe(true));
ipcMain.handle('get-app-mode', () => 'class');
