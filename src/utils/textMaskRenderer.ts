import type React from "react";
import {
  getActiveTextMaskRegions,
  type TextMaskConfig,
  type TextMaskRegion,
} from "./textMaskHelpers";

let maskMidCanvas: HTMLCanvasElement | null = null;
let maskMidCtx: CanvasRenderingContext2D | null = null;
let maskTinyCanvas: HTMLCanvasElement | null = null;
let maskTinyCtx: CanvasRenderingContext2D | null = null;
let maskWorkCanvas: HTMLCanvasElement | null = null;
let maskWorkCtx: CanvasRenderingContext2D | null = null;
const maskFeatherCache = new Map<string, HTMLCanvasElement>();

export function buildTextMaskEdgeCss(featherPct: number): React.CSSProperties {
  const f = Math.min(48, Math.max(5, featherPct));
  const hGrad = `linear-gradient(to right, transparent 0%, black ${f}%, black ${100 - f}%, transparent 100%)`;
  const vGrad = `linear-gradient(to bottom, transparent 0%, black ${f}%, black ${100 - f}%, transparent 100%)`;
  return {
    maskImage: `${hGrad}, ${vGrad}`,
    WebkitMaskImage: `${hGrad}, ${vGrad}`,
    maskComposite: "intersect",
    WebkitMaskComposite: "source-in",
  };
}

function getOrCreateFeatherCanvas(
  boxW: number,
  boxH: number,
  fRatio: number
): HTMLCanvasElement {
  const fKey = `${boxW}x${boxH}x${fRatio.toFixed(3)}`;
  const cached = maskFeatherCache.get(fKey);
  if (cached) return cached;

  if (maskFeatherCache.size >= 24) {
    const oldestKey = maskFeatherCache.keys().next().value;
    if (oldestKey !== undefined) {
      const oldCanvas = maskFeatherCache.get(oldestKey);
      if (oldCanvas) {
        oldCanvas.width = 0;
        oldCanvas.height = 0;
      }
      maskFeatherCache.delete(oldestKey);
    }
  }

  const featherCanvas = document.createElement("canvas");
  featherCanvas.width = boxW;
  featherCanvas.height = boxH;
  const fCtx = featherCanvas.getContext("2d", { alpha: true });
  if (fCtx) {
    fCtx.clearRect(0, 0, boxW, boxH);
    const gradH = fCtx.createLinearGradient(0, 0, boxW, 0);
    gradH.addColorStop(0, "rgba(0,0,0,0)");
    gradH.addColorStop(fRatio, "rgba(0,0,0,1)");
    gradH.addColorStop(1 - fRatio, "rgba(0,0,0,1)");
    gradH.addColorStop(1, "rgba(0,0,0,0)");
    fCtx.fillStyle = gradH;
    fCtx.fillRect(0, 0, boxW, boxH);

    fCtx.globalCompositeOperation = "destination-in";
    const gradV = fCtx.createLinearGradient(0, 0, 0, boxH);
    gradV.addColorStop(0, "rgba(0,0,0,0)");
    gradV.addColorStop(fRatio, "rgba(0,0,0,1)");
    gradV.addColorStop(1 - fRatio, "rgba(0,0,0,1)");
    gradV.addColorStop(1, "rgba(0,0,0,0)");
    fCtx.fillStyle = gradV;
    fCtx.fillRect(0, 0, boxW, boxH);
    fCtx.globalCompositeOperation = "source-over";
  }

  maskFeatherCache.set(fKey, featherCanvas);
  return featherCanvas;
}

function drawSingleTextMaskRegion(
  ctx: CanvasRenderingContext2D,
  sourceCanvas: HTMLCanvasElement,
  canvasW: number,
  canvasH: number,
  region: TextMaskRegion
): void {
  if (!region.enabled) return;

  const rawW = (region.widthPct / 100) * canvasW;
  const rawH = (region.heightPct / 100) * canvasH;
  const rawX = (region.xPct / 100) * canvasW - rawW / 2;
  const rawY = (region.yPct / 100) * canvasH - rawH / 2;

  const boxX = Math.max(0, Math.round(rawX));
  const boxY = Math.max(0, Math.round(rawY));
  const boxW = Math.min(canvasW - boxX, Math.round(rawW));
  const boxH = Math.min(canvasH - boxY, Math.round(rawH));
  if (boxW < 8 || boxH < 8) return;

  if (!maskMidCanvas) {
    maskMidCanvas = document.createElement("canvas");
    maskMidCtx = maskMidCanvas.getContext("2d", { alpha: false });
  }
  if (!maskTinyCanvas) {
    maskTinyCanvas = document.createElement("canvas");
    maskTinyCtx = maskTinyCanvas.getContext("2d", { alpha: false });
  }
  if (!maskWorkCanvas) {
    maskWorkCanvas = document.createElement("canvas");
    maskWorkCtx = maskWorkCanvas.getContext("2d", { alpha: true });
  }

  if (!maskMidCtx || !maskTinyCtx || !maskWorkCtx) return;

  const strength = Math.min(36, Math.max(4, region.blurStrength));
  const divisor = 2 + strength * 0.8;
  const tinyW = Math.max(14, Math.round(boxW / divisor));
  const tinyH = Math.max(4, Math.round(boxH / divisor));
  const midW = Math.max(tinyW * 2, Math.min(boxW, tinyW * 3));
  const midH = Math.max(tinyH * 2, Math.min(boxH, tinyH * 3));

  if (maskMidCanvas.width !== midW || maskMidCanvas.height !== midH) {
    maskMidCanvas.width = midW;
    maskMidCanvas.height = midH;
  }
  if (maskTinyCanvas.width !== tinyW || maskTinyCanvas.height !== tinyH) {
    maskTinyCanvas.width = tinyW;
    maskTinyCanvas.height = tinyH;
  }
  if (maskWorkCanvas.width !== boxW || maskWorkCanvas.height !== boxH) {
    maskWorkCanvas.width = boxW;
    maskWorkCanvas.height = boxH;
  }

  const fRatio = Math.min(0.48, Math.max(0.05, region.featherPct / 100));
  const featherCanvas = getOrCreateFeatherCanvas(boxW, boxH, fRatio);

  // Two-step bilinear downscale smoothly erases original text while preserving local scene palette (<0.2ms)
  maskMidCtx.imageSmoothingEnabled = true;
  maskMidCtx.drawImage(sourceCanvas, boxX, boxY, boxW, boxH, 0, 0, midW, midH);

  maskTinyCtx.imageSmoothingEnabled = true;
  maskTinyCtx.drawImage(maskMidCanvas, 0, 0, midW, midH, 0, 0, tinyW, tinyH);

  maskWorkCtx.globalCompositeOperation = "source-over";
  maskWorkCtx.clearRect(0, 0, boxW, boxH);
  maskWorkCtx.imageSmoothingEnabled = true;
  maskWorkCtx.drawImage(maskTinyCanvas, 0, 0, tinyW, tinyH, 0, 0, boxW, boxH);

  maskWorkCtx.globalCompositeOperation = "destination-in";
  maskWorkCtx.drawImage(featherCanvas, 0, 0, boxW, boxH);
  maskWorkCtx.globalCompositeOperation = "source-over";

  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0.1, region.opacity));
  ctx.drawImage(maskWorkCanvas, boxX, boxY, boxW, boxH);
  ctx.restore();
}

export function drawTextMaskOnCanvas(
  ctx: CanvasRenderingContext2D,
  sourceCanvas: HTMLCanvasElement,
  canvasW: number,
  canvasH: number,
  config?: TextMaskConfig | null
): void {
  const activeRegions = getActiveTextMaskRegions(config);
  if (activeRegions.length === 0) return;

  for (let i = 0; i < activeRegions.length; i++) {
    drawSingleTextMaskRegion(ctx, sourceCanvas, canvasW, canvasH, activeRegions[i]);
  }
}

export function disposeTextMaskCanvases(): void {
  if (maskMidCanvas) {
    maskMidCanvas.width = 0;
    maskMidCanvas.height = 0;
    maskMidCanvas = null;
    maskMidCtx = null;
  }
  if (maskTinyCanvas) {
    maskTinyCanvas.width = 0;
    maskTinyCanvas.height = 0;
    maskTinyCanvas = null;
    maskTinyCtx = null;
  }
  if (maskWorkCanvas) {
    maskWorkCanvas.width = 0;
    maskWorkCanvas.height = 0;
    maskWorkCanvas = null;
    maskWorkCtx = null;
  }
  maskFeatherCache.forEach((canvas) => {
    canvas.width = 0;
    canvas.height = 0;
  });
  maskFeatherCache.clear();
}
