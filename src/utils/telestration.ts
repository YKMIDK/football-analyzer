import { DrawShape } from '../types';

export const DRAW_VIEWBOX_W = 1000;
export const DRAW_VIEWBOX_H = 562.5;

export interface ContainRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Calcola il rettangolo esatto occupato da un contenuto (es. video 16:9 o 4:3)
 * dentro un contenitore con strategia object-contain (nessuno stiramento o offset).
 */
export function computeContainRect(
  containerW: number,
  containerH: number,
  contentW: number,
  contentH: number,
): ContainRect {
  if (containerW <= 0 || containerH <= 0 || contentW <= 0 || contentH <= 0) {
    return { x: 0, y: 0, w: Math.max(0, containerW), h: Math.max(0, containerH) };
  }
  const scale = Math.min(containerW / contentW, containerH / contentH);
  const w = contentW * scale;
  const h = contentH * scale;
  return {
    x: (containerW - w) / 2,
    y: (containerH - h) / 2,
    w,
    h,
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean,
    16,
  );
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Calcola il punto di controllo quadratico per frecce curve eleganti.
 */
export function getCurvedArrowControlPoint(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): { cx: number; cy: number } {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.min(110, len * 0.28);
  return {
    cx: mx - (dy / len) * bend,
    cy: my + (dx / len) * bend,
  };
}

/**
 * Disegna una shape su Canvas2D in coordinate scalate (targetW x targetH).
 * Usato per esportare screenshot PNG nitidi e nel generatore video riepilogativo.
 */
export function drawShapeOnCanvas(
  ctx: CanvasRenderingContext2D,
  shape: DrawShape,
  targetW: number,
  targetH: number,
): void {
  const sx = targetW / DRAW_VIEWBOX_W;
  const sy = targetH / DRAW_VIEWBOX_H;
  const scale = (sx + sy) / 2;
  const lw = Math.max(2, shape.strokeWidth * scale);

  const x1 = shape.x1 * sx;
  const y1 = shape.y1 * sy;
  const x2 = shape.x2 * sx;
  const y2 = shape.y2 * sy;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (shape.tool === 'spotlight') {
    const cx = x2;
    const cy = y2;
    const rx = Math.max(36 * scale, Math.min(140 * scale, Math.abs(x2 - x1) * 0.9 || 54 * scale));
    const ry = rx * 0.36;
    const topHalfW = rx * 0.42;

    // Fascio di luce dall'alto (faro broadcast)
    const beamGrad = ctx.createLinearGradient(cx, 0, cx, cy);
    beamGrad.addColorStop(0, hexToRgba(shape.color, 0.04));
    beamGrad.addColorStop(0.5, hexToRgba(shape.color, 0.22));
    beamGrad.addColorStop(1, hexToRgba(shape.color, 0.42));

    ctx.beginPath();
    ctx.moveTo(cx - topHalfW, 0);
    ctx.lineTo(cx + topHalfW, 0);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
    ctx.fillStyle = beamGrad;
    ctx.fill();

    // Bordi luce sottili
    ctx.strokeStyle = hexToRgba(shape.color, 0.28);
    ctx.lineWidth = Math.max(1.5, 2 * scale);
    ctx.beginPath();
    ctx.moveTo(cx - topHalfW, 0);
    ctx.lineTo(cx - rx, cy);
    ctx.moveTo(cx + topHalfW, 0);
    ctx.lineTo(cx + rx, cy);
    ctx.stroke();

    // Alone ellittico sotto i piedi del giocatore
    const floorGrad = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx * 1.1);
    floorGrad.addColorStop(0, hexToRgba(shape.color, 0.42));
    floorGrad.addColorStop(1, hexToRgba(shape.color, 0.0));
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 1.12, ry * 1.18, 0, 0, Math.PI * 2);
    ctx.fillStyle = floorGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = Math.max(2.5, 3.5 * scale);
    ctx.stroke();
  } else if (shape.tool === 'ring') {
    const r = Math.max(28 * scale, Math.hypot(x2 - x1, y2 - y1));
    const ry = r * 0.4;
    ctx.beginPath();
    ctx.ellipse(x1, y1, r, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(shape.color, 0.2);
    ctx.fill();
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = lw;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(x1, y1, r * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.strokeStyle = hexToRgba('#FFFFFF', 0.65);
    ctx.lineWidth = Math.max(1.5, lw * 0.45);
    ctx.stroke();
  } else if (shape.tool === 'line' || shape.tool === 'dashedLine') {
    if (shape.tool === 'dashedLine') ctx.setLineDash([12 * scale, 8 * scale]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = lw;
    ctx.stroke();
  } else if (shape.tool === 'connector') {
    ctx.setLineDash([8 * scale, 6 * scale]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.setLineDash([]);
    const dotR = Math.max(5 * scale, lw * 1.4);
    [
      [x1, y1],
      [x2, y2],
    ].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
      ctx.fillStyle = shape.color;
      ctx.fill();
      ctx.strokeStyle = '#0B1120';
      ctx.lineWidth = Math.max(1.5, 2 * scale);
      ctx.stroke();
    });
  } else if (shape.tool === 'arrow' || shape.tool === 'dashedArrow') {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const head = Math.max(16 * scale, lw * 3.6);
    const px = -uy * (head * 0.52);
    const py = ux * (head * 0.52);

    if (shape.tool === 'dashedArrow') ctx.setLineDash([12 * scale, 8 * scale]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * head * 0.5, y2 - uy * head * 0.5);
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * head + px, y2 - uy * head + py);
    ctx.lineTo(x2 - ux * head - px, y2 - uy * head - py);
    ctx.closePath();
    ctx.fillStyle = shape.color;
    ctx.fill();
  } else if (shape.tool === 'curvedArrow') {
    const { cx, cy } = getCurvedArrowControlPoint(x1, y1, x2, y2);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = lw;
    ctx.stroke();

    const dx = x2 - cx;
    const dy = y2 - cy;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const head = Math.max(16 * scale, lw * 3.6);
    const px = -uy * (head * 0.52);
    const py = ux * (head * 0.52);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * head + px, y2 - uy * head + py);
    ctx.lineTo(x2 - ux * head - px, y2 - uy * head - py);
    ctx.closePath();
    ctx.fillStyle = shape.color;
    ctx.fill();
  } else if (shape.tool === 'rect') {
    const rx = Math.min(x1, x2);
    const ry = Math.min(y1, y2);
    const rw = Math.abs(x2 - x1);
    const rh = Math.abs(y2 - y1);
    ctx.fillStyle = hexToRgba(shape.color, 0.18);
    ctx.fillRect(rx, ry, rw, rh);
    ctx.setLineDash([10 * scale, 6 * scale]);
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = lw;
    ctx.strokeRect(rx, ry, rw, rh);
  } else if (shape.tool === 'freehand' && shape.points && shape.points.length > 1) {
    ctx.beginPath();
    shape.points.forEach((pt, idx) => {
      const px = pt.x * sx;
      const py = pt.y * sy;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Disegna una shape dentro un rettangolo specifico del canvas (es. il rettangolo
 * esatto del frame video senza barre nere di letterboxing).
 */
export function drawShapeOnCanvasInRect(
  ctx: CanvasRenderingContext2D,
  shape: DrawShape,
  rect: ContainRect,
): void {
  ctx.save();
  ctx.translate(rect.x, rect.y);
  drawShapeOnCanvas(ctx, shape, rect.w, rect.h);
  ctx.restore();
}

/**
 * Disegna un campo tattico regolamentare su Canvas2D (usato per screenshot/reel quando non c'è MP4 aperto).
 */
export function drawPitchBackgroundOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
): void {
  ctx.fillStyle = '#0F3B26';
  ctx.fillRect(0, 0, w, h);

  const padX = w * 0.04;
  const padY = h * 0.05;
  const fw = w - padX * 2;
  const fh = h - padY * 2;

  for (let i = 0; i < 10; i += 1) {
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect(padX + (fw / 10) * i, padY, fw / 10, fh);
    }
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.58)';
  ctx.lineWidth = Math.max(2, w * 0.0022);
  ctx.strokeRect(padX, padY, fw, fh);

  // Linea di centrocampo e cerchio
  ctx.beginPath();
  ctx.moveTo(w / 2, padY);
  ctx.lineTo(w / 2, padY + fh);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, fh * 0.145, 0, Math.PI * 2);
  ctx.stroke();

  // Aree di rigore
  const boxW = fw * 0.155;
  const boxH = fh * 0.62;
  ctx.strokeRect(padX, h / 2 - boxH / 2, boxW, boxH);
  ctx.strokeRect(padX + fw - boxW, h / 2 - boxH / 2, boxW, boxH);
  const sixW = fw * 0.055;
  const sixH = fh * 0.3;
  ctx.strokeRect(padX, h / 2 - sixH / 2, sixW, sixH);
  ctx.strokeRect(padX + fw - sixW, h / 2 - sixH / 2, sixW, sixH);
}

/**
 * Cattura uno screenshot composito PNG (frame video corrente oppure lavagna campo + tutti i disegni).
 */
export function captureAnnotatedScreenshot(options: {
  videoEl: HTMLVideoElement | null;
  hasVideo: boolean;
  shapes: DrawShape[];
  badgeText?: string;
}): string {
  const targetW = 1280;
  const targetH = 720;
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#060A12';
  ctx.fillRect(0, 0, targetW, targetH);

  let drawRect: ContainRect = { x: 0, y: 0, w: targetW, h: targetH };

  if (options.hasVideo && options.videoEl && options.videoEl.readyState >= 2) {
    const v = options.videoEl;
    const vw = v.videoWidth || targetW;
    const vh = v.videoHeight || targetH;
    drawRect = computeContainRect(targetW, targetH, vw, vh);
    ctx.drawImage(v, drawRect.x, drawRect.y, drawRect.w, drawRect.h);
  } else {
    drawPitchBackgroundOnCanvas(ctx, targetW, targetH);
  }

  options.shapes.forEach((s) => drawShapeOnCanvasInRect(ctx, s, drawRect));

  if (options.badgeText) {
    ctx.save();
    ctx.font = '600 15px "IBM Plex Mono", monospace';
    const textW = ctx.measureText(options.badgeText).width;
    const boxW = Math.min(targetW - 40, textW + 32);
    ctx.fillStyle = 'rgba(11, 17, 32, 0.86)';
    ctx.fillRect(20, 20, boxW, 34);
    ctx.fillStyle = '#2DD4BF';
    ctx.fillRect(20, 20, 4, 34);
    ctx.fillStyle = '#F8FAFC';
    ctx.textBaseline = 'middle';
    ctx.fillText(options.badgeText, 34, 37);
    ctx.restore();
  }

  try {
    return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return '';
  }
}
