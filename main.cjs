const { app, BrowserWindow, ipcMain, Tray, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { GoogleGenAI, Type } = require('@google/genai');

let mainWindow;
let tray = null;
let hideTimeout = null;

function getIconPath() {
  const possibleIcons = [
    path.join(__dirname, 'public', 'icon.ico'),
    path.join(__dirname, 'public', 'icon.ico'),
    path.join(__dirname, 'public', 'icon.jpg'),
    path.join(__dirname, 'icon.ico'),
    path.join(__dirname, 'icon.png')
  ];
  return possibleIcons.find(p => fs.existsSync(p)) || possibleIcons[1];
}

function createWindow() {
  const iconPath = getIconPath();

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    fullscreen: true,
    fullscreenable: true,
    resizable: true,
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: true,
      contextIsolation: false,
      backgroundThrottling: false
    }
  });

  const REMOTE_APP_URL = 'https://schoolcall.pages.dev/#/office';
  const distIndexPath = path.join(__dirname, 'dist', 'index.html');

  if (process.env.NODE_ENV === 'development') {
    const startUrl = process.env.ELECTRON_START_URL || 'http://localhost:3000';
    mainWindow.loadURL(`${startUrl}/#/office`);
  } else {
    mainWindow.webContents.session.clearCache().catch(() => {});
    mainWindow.loadURL(REMOTE_APP_URL).catch(() => {
      if (fs.existsSync(distIndexPath)) {
        mainWindow.loadFile(distIndexPath, { hash: '/office' });
      }
    });

    mainWindow.webContents.on('did-fail-load', (event, errorCode) => {
      if (errorCode !== -3 && fs.existsSync(distIndexPath)) {
        mainWindow.loadFile(distIndexPath, { hash: '/office' });
      }
    });
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch((err) => console.error('openExternal error:', err));
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'Escape') {
      if (mainWindow.isFullScreen()) {
        mainWindow.setFullScreen(false);
      }
      mainWindow.hide();
      event.preventDefault();
    }
  });
}

app.whenReady().then(() => {
  createWindow();

  tray = new Tray(path.join(__dirname, 'public', 'icon.ico'));
  tray.setToolTip('학교 호출 앱');

  const contextMenu = Menu.buildFromTemplate([
    { 
      label: '열기', 
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.focus();
        } else {
          createWindow();
        }
      } 
    },
    { 
      label: '종료', 
      click: () => {
        app.quit();
      } 
    }
  ]);
  
  tray.setContextMenu(contextMenu);
  
  tray.on('click', () => {
    if (mainWindow) {
      mainWindow.show();
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    } else {
      createWindow();
    }
  });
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

// 호출 및 전달사항 이벤트 수신 시 윈도우 강제 최상단 팝업 처리
ipcMain.on('trigger-my-call', (event, data) => {
  if (mainWindow) {
    if (hideTimeout) {
      clearTimeout(hideTimeout);
      hideTimeout = null;
    }

    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }
    mainWindow.show();
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    
    const isClassTime = (data && data.isClassTime) ? Boolean(data.isClassTime) : false;
    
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

    // 2초 뒤 최상단 강제 고정 해제 (사용성 고려: 다른 작업으로 전환 가능하도록)
    setTimeout(() => {
      if (mainWindow) {
        mainWindow.setAlwaysOnTop(false);
      }
    }, 2000);

    // React의 카운트다운 타이머가 'hide-window'를 보내어 닫습니다.
    // 안전망 백업 타이머 (지정 시간 + 10초, 기본 300초)
    const timeoutSec = (data && data.timeout) ? Number(data.timeout) : null;
    const fallbackSec = timeoutSec ? (timeoutSec + 10) : 300;
    hideTimeout = setTimeout(() => {
      if (mainWindow) {
        mainWindow.setFullScreen(false);
        mainWindow.hide();
      }
    }, fallbackSec * 1000);
  }
});

// AI 자동 추출 IPC 핸들러 (Gemini API 호출)
ipcMain.handle('extract-meal', async (event, { base64, mimeType }) => {
  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' }
      }
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: [
        { inlineData: { data: base64, mimeType } },
        { text: "Extract the lunch and dinner menu from this image or document. Return a JSON object with 'lunch' and 'dinner' arrays containing strings of food items. Ignore times, dates, or nutritional info. Just the food names." }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            lunch: { type: Type.ARRAY, items: { type: Type.STRING } },
            dinner: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["lunch", "dinner"]
        }
      }
    });
    
    return JSON.parse(response.text);
  } catch (err) {
    console.error('AI Extraction Error:', err);
    throw err;
  }
});

// AI 시간표 추출 IPC 핸들러
ipcMain.handle('extract-timetable', async (event, { base64, mimeType }) => {
  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' }
      }
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: [
        { inlineData: { data: base64, mimeType } },
        { text: "Extract the weekly school timetable from this image/document. Return a JSON object with keys '1', '2', '3', '4', '5' representing Monday to Friday. Each key should have an array of exactly 7 strings representing the subjects for periods 1 to 7. If a period is empty, use an empty string. Ignore times and teachers, just the subject names." }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            "1": { type: Type.ARRAY, items: { type: Type.STRING } },
            "2": { type: Type.ARRAY, items: { type: Type.STRING } },
            "3": { type: Type.ARRAY, items: { type: Type.STRING } },
            "4": { type: Type.ARRAY, items: { type: Type.STRING } },
            "5": { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["1", "2", "3", "4", "5"]
        }
      }
    });
    
    return JSON.parse(response.text);
  } catch (err) {
    console.error('AI Timetable Extraction Error:', err);
    throw err;
  }
});

// AI URL 급식 추출 IPC 핸들러
ipcMain.handle('extract-meal-url', async (event, { url, date }) => {
  try {
    const fetchRes = await require('electron').net.fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    const html = await fetchRes.text();

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' }
      }
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `Extract the lunch and dinner menu for the date ${date} (Format: YYYYMMDD) from the following school webpage HTML. 
Return a JSON object with 'lunch' and 'dinner' arrays containing strings of food items. Ignore times, dates, or nutritional info. Just the food names.
If the menu for the specific date is not found in the HTML, return empty arrays.
HTML Content:
${html.substring(0, 100000)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            lunch: { type: Type.ARRAY, items: { type: Type.STRING } },
            dinner: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["lunch", "dinner"]
        }
      }
    });
    
    return JSON.parse(response.text);
  } catch (err) {
    console.error('AI URL Extraction Error:', err);
    throw err;
  }
});

// AI OCR 텍스트 기반 급식 정제 IPC 핸들러
ipcMain.handle('refine-meal-text', async (event, { text, date }) => {
  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' }
      }
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `Here is raw OCR text extracted from a school meal schedule. Extract the lunch and dinner menu for the date ${date} (Format: YYYYMMDD). 
Return a JSON object with 'lunch' and 'dinner' arrays containing strings of food items. Ignore times, dates, or nutritional info. Just the food names.
If the menu for the specific date is not found in the text, return empty arrays.
Raw OCR Text:
${text.substring(0, 50000)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            lunch: { type: Type.ARRAY, items: { type: Type.STRING } },
            dinner: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["lunch", "dinner"]
        }
      }
    });
    
    return JSON.parse(response.text);
  } catch (err) {
    console.error('AI OCR Refine Error:', err);
    throw err;
  }
});

// AI OCR 텍스트 기반 시간표 정제 IPC 핸들러
ipcMain.handle('refine-timetable-text', async (event, { text }) => {
  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' }
      }
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `Here is raw OCR text extracted from a class timetable. Extract the schedule. Return a JSON object where keys are "1", "2", "3", "4", "5" representing Monday to Friday. The values should be arrays of strings representing the subjects from period 1 to 7. Ignore times, teacher names, etc.
If a period is empty, use an empty string "".
Raw OCR Text:
${text.substring(0, 50000)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            "1": { type: Type.ARRAY, items: { type: Type.STRING } },
            "2": { type: Type.ARRAY, items: { type: Type.STRING } },
            "3": { type: Type.ARRAY, items: { type: Type.STRING } },
            "4": { type: Type.ARRAY, items: { type: Type.STRING } },
            "5": { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["1", "2", "3", "4", "5"]
        }
      }
    });
    
    return JSON.parse(response.text);
  } catch (err) {
    console.error('AI Timetable Refine Error:', err);
    throw err;
  }
});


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

// --- [실행 시 GitHub Release 기반 자동 업데이트 엔진 (교무실용)] ---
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
      headers: { 'Cache-Control': 'no-cache', 'User-Agent': 'SchoolCallApp-Office-Updater' }
    });
    if (!res.ok) return { updated: false, reason: `http_${res.status}` };
    const data = await res.json();
    const latestVersion = String(data.latestVersion || '').trim();
    const currentVersion = app.getVersion();

    if (!latestVersion || !isNewerSemver(latestVersion, currentVersion)) {
      return { updated: false, reason: 'up_to_date', currentVersion, latestVersion };
    }

    const downloadUrl = data.downloadUrlOffice || data.downloadUrl;
    if (!downloadUrl || !downloadUrl.toLowerCase().endsWith('.exe')) {
      return { updated: false, reason: 'no_exe_url' };
    }

    const stateFile = path.join(app.getPath('userData'), 'auto_update_state.json');
    if (!forceCheck && fs.existsSync(stateFile)) {
      try {
        const prev = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        if (prev.version === latestVersion && Date.now() - Number(prev.attemptedAt || 0) < 10 * 60 * 1000) {
          return { updated: false, reason: 'recently_attempted' };
        }
      } catch (e) {}
    }

    sendAutoUpdateStatus({ status: 'downloading', version: latestVersion, message: `새 버전(${latestVersion}) 자동 업데이트 다운로드 중...` });
    const dlRes = await netFetch(downloadUrl, {
      redirect: 'follow',
      headers: { 'User-Agent': 'SchoolCallApp-Office-Updater' }
    });
    if (!dlRes.ok) throw new Error(`설치 파일 다운로드 실패 (HTTP ${dlRes.status})`);

    const buf = Buffer.from(await dlRes.arrayBuffer());
    if (buf.length < 1024 * 1024 || buf[0] !== 0x4d || buf[1] !== 0x5a) {
      throw new Error('다운로드된 파일이 유효한 설치 파일(.exe)이 아닙니다.');
    }

    const safeVer = latestVersion.replace(/[^a-zA-Z0-9._-]/g, '');
    const installerPath = path.join(app.getPath('temp'), `SchoolCallApp_Office_Update_${safeVer}.exe`);
    const tmpPath = `${installerPath}.tmp`;
    fs.writeFileSync(tmpPath, buf);
    fs.renameSync(tmpPath, installerPath);

    try {
      fs.writeFileSync(stateFile, JSON.stringify({ version: latestVersion, attemptedAt: Date.now() }), 'utf8');
    } catch (e) {}

    sendAutoUpdateStatus({ status: 'installing', version: latestVersion, message: `새 버전(${latestVersion}) 자동 설치 및 재실행 중...` });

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

    const ps1Path = path.join(app.getPath('temp'), `schoolcall_office_update_${Date.now()}.ps1`);
    fs.writeFileSync(ps1Path, '\uFEFF' + psScript, 'utf8');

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
    return { success: true };
  } catch (err) {
    console.error('open-external-url error:', err);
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
      const base = path.basename(rawName, ext);
      const stamp = new Date().toTimeString().slice(0, 8).replace(/:/g, '');
      targetPath = path.join(saveDir, `${base}_${stamp}${ext}`);
      fs.writeFileSync(targetPath, buf);
    }

    const openErr = await shell.openPath(targetPath);
    if (openErr) {
      return { success: false, error: `파일 실행 실패: ${openErr}`, savedPath: targetPath };
    }
    return { success: true, savedPath: targetPath };
  } catch (err) {
    console.error('save-and-open-file error:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('get-app-version', () => app.getVersion());
ipcMain.handle('trigger-auto-update', async () => checkAndAutoUpdateExe(true));
ipcMain.handle('get-app-mode', () => 'office');
