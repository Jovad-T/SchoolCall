import jsQR from 'jsqr';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

export interface ExtractedQrResult {
  value: string;
  source: 'qr' | 'pdf-link';
  page?: number;
  label: string;
}

async function detectWithNativeBarcodeDetector(canvas: HTMLCanvasElement): Promise<string[]> {
  const results: string[] = [];
  const BarcodeDetectorCtor = (window as any).BarcodeDetector;
  if (!BarcodeDetectorCtor) return results;
  try {
    const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
    const barcodes = await detector.detect(canvas);
    for (const b of barcodes || []) {
      const val = String(b?.rawValue || '').trim();
      if (val && !results.includes(val)) {
        results.push(val);
      }
    }
  } catch {
    // BarcodeDetector not supported for this format/environment; fallback to jsQR
  }
  return results;
}

function scanRegionWithJsQr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): string | null {
  const rx = Math.max(0, Math.floor(x));
  const ry = Math.max(0, Math.floor(y));
  const rw = Math.floor(w);
  const rh = Math.floor(h);
  if (rw < 24 || rh < 24) return null;
  try {
    const imageData = ctx.getImageData(rx, ry, rw, rh);
    const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'attemptBoth',
    });
    const val = decoded?.data ? decoded.data.trim() : '';
    return val || null;
  } catch {
    return null;
  }
}

async function scanCanvasForQrs(canvas: HTMLCanvasElement): Promise<string[]> {
  const found: string[] = [];
  const addUnique = (val: string | null) => {
    if (val && !found.includes(val)) {
      found.push(val);
    }
  };

  // 1. 브라우저 내장 BarcodeDetector (Chrome/Edge/Electron에서 빠르고 다중 QR 감지 우수)
  const nativeHits = await detectWithNativeBarcodeDetector(canvas);
  nativeHits.forEach(addUnique);

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return found;

  const W = canvas.width;
  const H = canvas.height;

  // 2. 전체 화면 jsQR 스캔
  addUnique(scanRegionWithJsQr(ctx, 0, 0, W, H));

  // 3. 겹치는 2x2 사분면 스캔 (중간 크기 QR 감지)
  const qW = W * 0.6;
  const qH = H * 0.6;
  const qPositions = [
    [0, 0],
    [W - qW, 0],
    [0, H - qH],
    [W - qW, H - qH],
    [(W - qW) / 2, (H - qH) / 2],
  ];
  for (const [qx, qy] of qPositions) {
    addUnique(scanRegionWithJsQr(ctx, qx, qy, qW, qH));
  }

  // 4. 겹치는 3x3 타일 스캔 (A4 공문 PDF 구석의 작은 QR 코드까지 정밀 추출)
  const tW = W * 0.42;
  const tH = H * 0.42;
  const xSteps = [0, (W - tW) / 2, W - tW];
  const ySteps = [0, (H - tH) / 2, H - tH];
  for (const ty of ySteps) {
    for (const tx of xSteps) {
      addUnique(scanRegionWithJsQr(ctx, tx, ty, tW, tH));
    }
  }

  return found;
}

async function extractQrFromImage(
  file: File,
  onProgress?: (msg: string) => void
): Promise<ExtractedQrResult[]> {
  if (onProgress) onProgress('이미지에서 QR 코드를 분석 중입니다...');
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('이미지를 읽을 수 없습니다.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('이미지 디코딩에 실패했습니다.'));
    el.src = dataUrl;
  });

  const maxDim = 2400;
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (width > maxDim || height > maxDim) {
    const scale = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const values = await scanCanvasForQrs(canvas);
  return values.map((value, idx) => ({
    value,
    source: 'qr',
    label: values.length > 1 ? `이미지 QR #${idx + 1}` : '이미지 QR 추출',
  }));
}

async function extractQrFromPdf(
  file: File,
  onProgress?: (msg: string) => void
): Promise<ExtractedQrResult[]> {
  if (onProgress) onProgress('PDF 문서를 불러오는 중입니다...');
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const maxPages = Math.min(pdf.numPages, 10);
  const qrResults: ExtractedQrResult[] = [];
  const linkResults: ExtractedQrResult[] = [];
  const seenQr = new Set<string>();
  const seenLink = new Set<string>();

  for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
    if (onProgress) onProgress(`PDF ${pageNum}/${maxPages}페이지에서 QR 코드 스캔 중...`);
    const page = await pdf.getPage(pageNum);

    // 1. 고해상도(2.5x) 렌더링 후 QR 스캔
    const viewport = page.getViewport({ scale: 2.5 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
      const pageQrs = await scanCanvasForQrs(canvas);
      pageQrs.forEach((val) => {
        if (!seenQr.has(val)) {
          seenQr.add(val);
          qrResults.push({
            value: val,
            source: 'qr',
            page: pageNum,
            label: `${pageNum}페이지 QR`,
          });
        }
      });

      // QR을 못 찾은 페이지는 3.5x 초고해상도로 한 번 더 정밀 스캔 (작은 공문 QR 대응)
      if (pageQrs.length === 0) {
        const hiViewport = page.getViewport({ scale: 3.5 });
        if (hiViewport.width <= 3600 && hiViewport.height <= 4800) {
          canvas.width = Math.floor(hiViewport.width);
          canvas.height = Math.floor(hiViewport.height);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: hiViewport, canvas } as any).promise;
          const hiQrs = await scanCanvasForQrs(canvas);
          hiQrs.forEach((val) => {
            if (!seenQr.has(val)) {
              seenQr.add(val);
              qrResults.push({
                value: val,
                source: 'qr',
                page: pageNum,
                label: `${pageNum}페이지 QR`,
              });
            }
          });
        }
      }
    }

    // 2. 보조: PDF 내 하이퍼링크 어노테이션 및 본문 URL 추출 (QR 이미지가 없을 때 대체용)
    try {
      const annotations = await page.getAnnotations();
      for (const ann of annotations || []) {
        const u = String(ann?.url || '').trim();
        if (/^https?:\/\//i.test(u) && !seenLink.has(u)) {
          seenLink.add(u);
          linkResults.push({
            value: u,
            source: 'pdf-link',
            page: pageNum,
            label: `${pageNum}페이지 링크`,
          });
        }
      }
    } catch {}

    try {
      const textContent = await page.getTextContent();
      const fullText = (textContent.items || [])
        .map((item: any) => (item && 'str' in item ? String(item.str) : ''))
        .join(' ');
      const matches = fullText.match(/https?:\/\/[^\s"'<>)\]]+/gi) || [];
      for (const raw of matches) {
        const cleaned = raw.replace(/[.,;!?]+$/, '').trim();
        if (cleaned.length > 10 && !seenLink.has(cleaned)) {
          seenLink.add(cleaned);
          linkResults.push({
            value: cleaned,
            source: 'pdf-link',
            page: pageNum,
            label: `${pageNum}페이지 본문 URL`,
          });
        }
      }
    } catch {}
  }

  try {
    await loadingTask.destroy();
  } catch {}

  // QR 코드 그래픽이 하나라도 발견되면 QR 결과를 우선 반환, 없으면 PDF 링크 반환
  return qrResults.length > 0 ? qrResults : linkResults;
}

export async function extractQrFromFile(
  file: File,
  onProgress?: (msg: string) => void
): Promise<ExtractedQrResult[]> {
  const name = (file.name || '').toLowerCase();
  const type = (file.type || '').toLowerCase();

  if (type === 'application/pdf' || name.endsWith('.pdf')) {
    return extractQrFromPdf(file, onProgress);
  }
  if (type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(name)) {
    return extractQrFromImage(file, onProgress);
  }
  throw new Error('PDF 파일 또는 이미지 파일(PNG, JPG 등)만 QR 추출을 지원합니다.');
}
