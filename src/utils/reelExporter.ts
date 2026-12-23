import { EventTag, OUTCOME_LABELS, TimelineSnapshot } from '../types';
import {
  computeContainRect,
  drawPitchBackgroundOnCanvas,
  drawShapeOnCanvasInRect,
} from './telestration';

export interface ReelExportOptions {
  videoUrl: string | null;
  ownTeam: string;
  opponentTeam: string;
  competition: string;
  matchDate: string;
  events: EventTag[];
  snapshots: TimelineSnapshot[];
  includeTitleCard: boolean;
  onProgress: (info: { percent: number; label: string }) => void;
  signal?: AbortSignal;
}

function formatClock(sec: number, showTenths = false): string {
  const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const base = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  if (!showTenths) return base;
  const d = Math.floor((safe - Math.floor(safe)) * 10);
  return `${base}.${d}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLowerThird(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ev: EventTag,
  teamLabel: string,
  progress01: number,
): void {
  const barH = 92;
  const y = h - barH - 24;
  const x = 32;
  const boxW = w - 64;
  const accent = ev.color || (ev.outcome === 'NEGATIVO' ? '#DC2626' : '#0D9488');

  ctx.save();
  drawRoundedRect(ctx, x, y, boxW, barH, 10);
  ctx.fillStyle = 'rgba(11, 17, 32, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Banda colore tag
  ctx.fillStyle = accent;
  ctx.fillRect(x, y + 12, 8, barH - 24);

  // Riga meta
  ctx.fillStyle = accent;
  ctx.font = '700 16px "IBM Plex Mono", monospace';
  ctx.fillText(ev.id, x + 26, y + 30);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 15px "IBM Plex Mono", monospace';
  const metaText = `${teamLabel}  ·  ${ev.phase}  ·  ${formatClock(ev.startSec)}–${formatClock(ev.endSec)}  ·  ${OUTCOME_LABELS[ev.outcome]}`;
  ctx.fillText(metaText, x + 115, y + 30);

  // Titolo clip
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(ev.label.slice(0, 74), x + 26, y + 60);

  // Nota sintetica
  if (ev.note) {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '400 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(ev.note.slice(0, 96), x + 26, y + 81);
  }

  // Barra avanzamento clip
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x + 26, y + barH - 6, boxW - 52, 3);
  ctx.fillStyle = accent;
  ctx.fillRect(x + 26, y + barH - 6, (boxW - 52) * Math.max(0, Math.min(1, progress01)), 3);

  ctx.restore();
}

function drawTitleCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: ReelExportOptions,
): void {
  ctx.fillStyle = '#0B1120';
  ctx.fillRect(0, 0, w, h);

  // Accent subtle top stripe
  ctx.fillStyle = '#0D9488';
  ctx.fillRect(0, 0, w, 8);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#2DD4BF';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('VIDEO RIEPILOGATIVO · MATCH ANALYSIS PRO', w / 2, h * 0.34);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 50px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${opts.ownTeam}  vs  ${opts.opponentTeam}`.slice(0, 48), w / 2, h * 0.46);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${opts.competition}  ·  ${opts.matchDate}`, w / 2, h * 0.55);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 20px "IBM Plex Mono", monospace';
  ctx.fillText(
    `${opts.events.length} clip taggate   ·   ${opts.snapshots.length} screenshot annotati`,
    w / 2,
    h * 0.67,
  );
  ctx.textAlign = 'left';
}

function waitMs(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

function waitNextPresentedFrame(v: HTMLVideoElement): Promise<void> {
  return new Promise((resolve) => {
    const withRvfc = v as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: () => void) => number;
    };
    if (typeof withRvfc.requestVideoFrameCallback === 'function') {
      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };
      withRvfc.requestVideoFrameCallback(done);
      window.setTimeout(done, 80);
    } else {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    }
  });
}

function seekVideo(v: HTMLVideoElement, targetSec: number): Promise<void> {
  return new Promise((resolve) => {
    const safeSec = Math.max(0, Math.min(Number.isFinite(v.duration) ? v.duration : targetSec, targetSec));
    if (Math.abs(v.currentTime - safeSec) < 0.015 && v.readyState >= 2) {
      resolve();
      return;
    }
    const onSeeked = () => {
      v.removeEventListener('seeked', onSeeked);
      waitNextPresentedFrame(v).then(resolve);
    };
    v.addEventListener('seeked', onSeeked, { once: true });
    v.currentTime = safeSec;
  });
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function pickSupportedMimeType(): string {
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

/**
 * Genera lato browser un file video riepilogativo .webm scaricabile con:
 * - Title Card iniziale
 * - Tutte le clip taggate (video reale se MP4 caricato, oppure storyboard tattico)
 * - Tutti gli screenshot annotati fermi per `holdSec` secondi
 */
export async function generateSummaryReelWebm(
  opts: ReelExportOptions,
): Promise<{ blob: Blob; filename: string; mimeType: string }> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Questo browser non supporta MediaRecorder per generare video.');
  }

  const W = 1280;
  const H = 720;
  const FPS = 24;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Impossibile inizializzare il canvas di rendering.');

  const mimeType = pickSupportedMimeType();
  const stream = canvas.captureStream(FPS);
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_500_000 })
    : new MediaRecorder(stream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
    };
  });

  // Video nascosto dedicato al rendering per non disturbare il player attivo
  let renderVideo: HTMLVideoElement | null = null;
  if (opts.videoUrl) {
    renderVideo = document.createElement('video');
    renderVideo.src = opts.videoUrl;
    renderVideo.muted = true;
    renderVideo.playsInline = true;
    renderVideo.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      if (!renderVideo) return resolve();
      renderVideo.onloadedmetadata = () => resolve();
      renderVideo.onerror = () => reject(new Error('Impossibile leggere il video per il riepilogo.'));
    });
  }

  const sortedEvents = [...opts.events].sort((a, b) => a.startSec - b.startSec);
  const sortedSnapshots = [...opts.snapshots].sort((a, b) => a.timeSec - b.timeSec);
  const totalSteps =
    (opts.includeTitleCard ? 1 : 0) + sortedEvents.length + sortedSnapshots.length;
  let completedSteps = 0;

  const report = (label: string) => {
    const pct = totalSteps > 0 ? Math.min(99, Math.round((completedSteps / totalSteps) * 100)) : 0;
    opts.onProgress({ percent: pct, label });
  };

  const drawFrameVideoOrPitch = (v: HTMLVideoElement | null) => {
    ctx.fillStyle = '#060A12';
    ctx.fillRect(0, 0, W, H);
    if (v && v.readyState >= 2) {
      const vw = v.videoWidth || W;
      const vh = v.videoHeight || H;
      const rect = computeContainRect(W, H, vw, vh);
      ctx.drawImage(v, rect.x, rect.y, rect.w, rect.h);
    } else {
      drawPitchBackgroundOnCanvas(ctx, W, H);
    }
  };

  const renderHoldFrames = async (
    drawFn: (t01: number) => void,
    durationSec: number,
  ): Promise<void> => {
    const start = performance.now();
    const totalMs = Math.max(400, durationSec * 1000);
    while (performance.now() - start < totalMs) {
      if (opts.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const t01 = (performance.now() - start) / totalMs;
      drawFn(t01);
      await waitMs(1000 / FPS, opts.signal);
    }
  };

  const playVideoSegment = async (
    ev: EventTag,
    teamLabel: string,
    segStart: number,
    segEnd: number,
    clipDur: number,
  ): Promise<void> => {
    const segDur = segEnd - segStart;
    if (segDur < 0.08) return;

    if (renderVideo) {
      await seekVideo(renderVideo, segStart);
      try {
        await renderVideo.play();
      } catch {
        // Fallback: resta fermo al frame cercato
      }
      const loopStart = performance.now();
      while (
        renderVideo.currentTime < segEnd &&
        performance.now() - loopStart < (segDur + 1.5) * 1000
      ) {
        if (opts.signal?.aborted) {
          renderVideo.pause();
          throw new DOMException('Aborted', 'AbortError');
        }
        drawFrameVideoOrPitch(renderVideo);
        const prog = (renderVideo.currentTime - ev.startSec) / clipDur;
        drawLowerThird(ctx, W, H, ev, teamLabel, prog);
        await waitMs(1000 / FPS, opts.signal);
      }
      renderVideo.pause();
    } else {
      const virtualDur = Math.min(2.5, Math.max(0.6, segDur));
      await renderHoldFrames((t01) => {
        drawPitchBackgroundOnCanvas(ctx, W, H);
        const prog = ((segStart - ev.startSec) + segDur * t01) / clipDur;
        drawLowerThird(ctx, W, H, ev, teamLabel, prog);
      }, virtualDur);
    }
  };

  const renderSnapshotFreeze = async (
    snap: TimelineSnapshot,
    badgePrefix: string,
  ): Promise<void> => {
    report(`${badgePrefix} ${snap.id} · ${formatClock(snap.timeSec, true)} · ${snap.label}`);
    const img = await loadImage(snap.imageDataUrl);
    // Se abbiamo il video caricato e la shape list, renderizziamo live al frame esatto
    // per garantire zero sfasamento anche con vecchi screenshot
    let liveRect = { x: 0, y: 0, w: W, h: H };
    if (renderVideo && !img) {
      await seekVideo(renderVideo, snap.timeSec);
      const vw = renderVideo.videoWidth || W;
      const vh = renderVideo.videoHeight || H;
      liveRect = computeContainRect(W, H, vw, vh);
    }
    await renderHoldFrames((t01) => {
      ctx.fillStyle = '#060A12';
      ctx.fillRect(0, 0, W, H);
      if (img) {
        const r = computeContainRect(W, H, img.naturalWidth || W, img.naturalHeight || H);
        ctx.drawImage(img, r.x, r.y, r.w, r.h);
      } else if (renderVideo && renderVideo.readyState >= 2) {
        ctx.drawImage(renderVideo, liveRect.x, liveRect.y, liveRect.w, liveRect.h);
        snap.shapes.forEach((sh) => drawShapeOnCanvasInRect(ctx, sh, liveRect));
      } else {
        drawPitchBackgroundOnCanvas(ctx, W, H);
        snap.shapes.forEach((sh) => drawShapeOnCanvasInRect(ctx, sh, { x: 0, y: 0, w: W, h: H }));
      }
      ctx.save();
      drawRoundedRect(ctx, 28, H - 68, W - 56, 46, 8);
      ctx.fillStyle = 'rgba(11, 17, 32, 0.90)';
      ctx.fill();
      ctx.fillStyle = snap.color || '#FACC15';
      ctx.fillRect(28, H - 68, 7, 46);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        `${badgePrefix} · ${formatClock(snap.timeSec, true)} · ${snap.label}`,
        48,
        H - 39,
      );
      ctx.fillStyle = snap.color || '#FACC15';
      ctx.fillRect(28, H - 25, (W - 56) * t01, 3);
      ctx.restore();
    }, Math.max(1.5, snap.holdSec));
  };

  recorder.start(200);

  try {
    // 1. Title Card
    if (opts.includeTitleCard) {
      report('Titolo iniziale...');
      await renderHoldFrames(() => drawTitleCard(ctx, W, H, opts), 2.0);
      completedSteps += 1;
    }

    // 2. Costruisci scaletta cronologica unendo clip e screenshot fuori clip
    const assignedSnapIds = new Set<string>();
    const clipSnapsMap = new Map<string, TimelineSnapshot[]>();

    for (const ev of sortedEvents) {
      const inner = sortedSnapshots.filter(
        (s) =>
          !assignedSnapIds.has(s.id) &&
          s.timeSec >= ev.startSec - 0.05 &&
          s.timeSec <= ev.endSec + 0.05,
      );
      inner.forEach((s) => assignedSnapIds.add(s.id));
      clipSnapsMap.set(ev.id, inner);
    }

    type QueueItem =
      | { kind: 'clip'; sortSec: number; ev: EventTag; snaps: TimelineSnapshot[] }
      | { kind: 'snap'; sortSec: number; snap: TimelineSnapshot };

    const queue: QueueItem[] = [
      ...sortedEvents.map((ev) => ({
        kind: 'clip' as const,
        sortSec: ev.startSec,
        ev,
        snaps: clipSnapsMap.get(ev.id) ?? [],
      })),
      ...sortedSnapshots
        .filter((s) => !assignedSnapIds.has(s.id))
        .map((snap) => ({
          kind: 'snap' as const,
          sortSec: snap.timeSec,
          snap,
        })),
    ].sort((a, b) => a.sortSec - b.sortSec);

    // 3. Rendering in ordine cronologico esatto:
    //    azione fino allo screen -> PAUSA sullo screenshot annotato -> riprende l'azione!
    for (const item of queue) {
      if (opts.signal?.aborted) throw new DOMException('Aborted', 'AbortError');

      if (item.kind === 'snap') {
        await renderSnapshotFreeze(item.snap, 'SCREENSHOT ANNOTATO');
        completedSteps += 1;
        continue;
      }

      const { ev, snaps } = item;
      const teamLabel = ev.team === 'PROPRIA' ? opts.ownTeam : opts.opponentTeam;
      const clipDur = Math.max(0.5, ev.endSec - ev.startSec);

      report(`Clip ${ev.id} · ${ev.phase} (${formatClock(ev.startSec)}–${formatClock(ev.endSec)})`);

      if (snaps.length === 0) {
        await playVideoSegment(ev, teamLabel, ev.startSec, ev.endSec, clipDur);
      } else {
        let cursor = ev.startSec;
        for (const snap of snaps) {
          const freezeAt = Math.max(ev.startSec, Math.min(ev.endSec, snap.timeSec));
          if (freezeAt > cursor + 0.08) {
            await playVideoSegment(ev, teamLabel, cursor, freezeAt, clipDur);
          }
          await renderSnapshotFreeze(snap, 'FERMO IMMAGINE');
          completedSteps += 1;
          cursor = freezeAt;
        }
        if (ev.endSec > cursor + 0.08) {
          report(`Ripresa clip ${ev.id} · ${ev.phase}`);
          await playVideoSegment(ev, teamLabel, cursor, ev.endSec, clipDur);
        }
      }

      completedSteps += 1;
    }

    opts.onProgress({ percent: 100, label: 'Finalizzazione file video...' });
  } finally {
    if (renderVideo) {
      renderVideo.pause();
      renderVideo.src = '';
    }
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    stream.getTracks().forEach((t) => t.stop());
  }

  const blob = await stopPromise;
  const slug = `${opts.ownTeam}-vs-${opts.opponentTeam}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return {
    blob,
    filename: `riepilogo-${slug || 'partita'}.webm`,
    mimeType: mimeType || 'video/webm',
  };
}
