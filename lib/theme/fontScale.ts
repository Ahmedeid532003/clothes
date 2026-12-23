/** System-wide font size only — 5 stages (±2). Layout chrome stays in px. */

export const FONT_SCALE_STORAGE_KEY = 'mahaly_font_scale';
export const FONT_SCALE_MESSAGE_TYPE = 'mahaly-font-scale';
const FONT_SCALE_STYLE_ID = 'mahaly-font-scale-live';

export const DEFAULT_FONT_SCALE = 100;
/** @deprecated */
export const LARGE_FONT_SCALE = 120;

export const ORIGINAL_FONT_PX = 16;

/** Two steps down + original + two steps up — wide enough to see clearly. */
export const FONT_SCALE_STAGES = [80, 90, 100, 120, 145] as const;
export type FontScaleStage = (typeof FONT_SCALE_STAGES)[number];

export const FONT_SCALE_MIN = FONT_SCALE_STAGES[0];
export const FONT_SCALE_MAX = FONT_SCALE_STAGES[FONT_SCALE_STAGES.length - 1];
export const FONT_SCALE_STEP = 10;

export function clampFontScale(n: number): FontScaleStage {
  const num = Number(n);
  if (!Number.isFinite(num)) return DEFAULT_FONT_SCALE;
  let best: FontScaleStage = DEFAULT_FONT_SCALE;
  let bestDist = Infinity;
  for (const stage of FONT_SCALE_STAGES) {
    const d = Math.abs(stage - num);
    if (d < bestDist) {
      bestDist = d;
      best = stage;
    }
  }
  return best;
}

export function fontScaleStageIndex(scalePercent: number): number {
  return FONT_SCALE_STAGES.indexOf(clampFontScale(scalePercent));
}

export function stepFontScale(scalePercent: number, delta: -1 | 1): FontScaleStage {
  const idx = fontScaleStageIndex(scalePercent);
  const next = Math.max(0, Math.min(FONT_SCALE_STAGES.length - 1, idx + delta));
  return FONT_SCALE_STAGES[next];
}

export function scaleToPx(scalePercent: number): number {
  return Math.round((ORIGINAL_FONT_PX * clampFontScale(scalePercent)) / 100);
}

export function formatFontSizeLabel(scalePercent: number, isAr: boolean): string {
  const scale = clampFontScale(scalePercent);
  const px = scaleToPx(scale);
  const idx = fontScaleStageIndex(scale);
  const labelsAr = ['أصغر جداً', 'أصغر', 'الحجم الأصلي', 'أكبر', 'أكبر جداً'] as const;
  const labelsEn = ['Much smaller', 'Smaller', 'Original size', 'Larger', 'Much larger'] as const;
  return `${px}px — ${isAr ? labelsAr[idx] : labelsEn[idx]}`;
}

export function getStoredFontScale(): FontScaleStage {
  try {
    const raw = localStorage.getItem(FONT_SCALE_STORAGE_KEY);
    if (raw == null || raw === '') return DEFAULT_FONT_SCALE;
    const n = Number(raw);
    if (!Number.isFinite(n)) return DEFAULT_FONT_SCALE;
    return clampFontScale(n);
  } catch {
    return DEFAULT_FONT_SCALE;
  }
}

/**
 * Drive ALL rem-based text via html font-size (system-wide).
 * Multiply Tailwind px text utilities separately (they ignore rem).
 * Keep chrome widths/heights in px so the shell doesn't "zoom".
 */
function ensureFontScaleStyle(doc: Document, factor: number) {
  let el = doc.getElementById(FONT_SCALE_STYLE_ID) as HTMLStyleElement | null;
  if (!el) {
    el = doc.createElement('style');
    el.id = FONT_SCALE_STYLE_ID;
    doc.head.appendChild(el);
  }

  const px = (n: number) => `${Math.round(n * factor * 100) / 100}px`;

  el.textContent = `
    :root, html {
      --mahaly-font-scale: ${factor} !important;
      --mahaly-font-px: ${px(16)} !important;
      --mahaly-text-xs: ${px(11.52)} !important;
      --mahaly-text-sm: ${px(13.44)} !important;
      --mahaly-text-md: ${px(15.68)} !important;
      --mahaly-text-lg: ${px(18.4)} !important;
      --mahaly-add-btn-font: ${px(11)} !important;
    }

    /* px text utilities — rem root does not affect these */
    .text-\\[9px\\], [class*="text-[9px]"] { font-size: ${px(9)} !important; }
    .text-\\[10px\\], [class*="text-[10px]"] { font-size: ${px(10)} !important; }
    .text-\\[11px\\], [class*="text-[11px]"] { font-size: ${px(11)} !important; }
    .text-\\[12px\\], [class*="text-[12px]"] { font-size: ${px(12)} !important; }
    .text-\\[13px\\], [class*="text-[13px]"] { font-size: ${px(13)} !important; }
    .text-\\[14px\\], [class*="text-[14px]"] { font-size: ${px(14)} !important; }
    .text-\\[15px\\], [class*="text-[15px]"] { font-size: ${px(15)} !important; }
    .text-\\[16px\\], [class*="text-[16px]"] { font-size: ${px(16)} !important; }
    .text-\\[17px\\], [class*="text-[17px]"] { font-size: ${px(17)} !important; }
    .text-\\[18px\\], [class*="text-[18px]"] { font-size: ${px(18)} !important; }
    .text-\\[20px\\], [class*="text-[20px]"] { font-size: ${px(20)} !important; }
    .text-\\[22px\\], [class*="text-[22px]"] { font-size: ${px(22)} !important; }
    .text-\\[24px\\], [class*="text-[24px]"] { font-size: ${px(24)} !important; }

    /* Common locked px fonts across shell / studio / login */
    .kipu-nav-label,
    .app-sidebar-item-label,
    .app-sidebar-aistudio .kipu-nav-label { font-size: ${px(13)} !important; }
    .app-sidebar-aistudio .kipu-sub-row,
    .app-sidebar-aistudio .app-sidebar-sub-button { font-size: ${px(12)} !important; }
    .app-shell-header .app-icon-button,
    .app-shell-header .app-topbar-chip,
    .app-shell-header .app-language-pill,
    .app-shell-header .app-topbar-branch-trigger { font-size: ${px(11)} !important; }
    .studio-home, .studio-dashboard,
    [data-slot="sidebar-inset"] .studio-home,
    [data-slot="sidebar-inset"] .studio-dashboard { font-size: ${px(14)} !important; }
    .login-card-header h1 { font-size: ${px(28)} !important; }
    .login-card-header p, .login-eyebrow { font-size: ${px(12)} !important; }
    .login-submit, .login-submit-btn { font-size: ${px(14)} !important; }
    .accent-settings-page h2 { font-size: ${px(18)} !important; }
    .accent-settings-page h3 { font-size: ${px(14)} !important; }
    .font-scale-preview-sample { font-size: ${px(28)} !important; line-height: 1.1 !important; }

    /* Keep shell geometry from "zooming" with rem */
    [data-slot="sidebar"],
    [data-slot="sidebar-container"],
    .app-sidebar-aistudio,
    .app-shell-header {
      /* widths/heights already px in sizing-spec — do not set font on container */
    }
  `;
}

export function applyFontScale(scalePercent: number, doc: Document = document): FontScaleStage {
  const scale = clampFontScale(scalePercent);
  const factor = scale / 100;
  const px = scaleToPx(scale);
  const root = doc.documentElement;
  const body = doc.body;

  root.style.setProperty('--mahaly-font-scale', String(factor));
  root.style.setProperty('--mahaly-font-px', `${px}px`);
  root.dataset.fontScale = String(scale);
  root.dataset.fontScaleEffective = String(scale);

  // System-wide rem text (text-xs/sm/base/lg… and most UI copy)
  root.style.fontSize = `${ORIGINAL_FONT_PX * factor}px`;
  root.style.removeProperty('zoom');
  if (body) {
    body.style.removeProperty('transform');
    body.style.removeProperty('transform-origin');
    body.style.removeProperty('width');
    body.style.removeProperty('zoom');
  }

  ensureFontScaleStyle(doc, factor);

  try {
    window.dispatchEvent(
      new CustomEvent('mahaly-font-scale-change', { detail: { scale, effectiveScale: scale, px } }),
    );
  } catch {
    /* ignore */
  }
  return scale;
}

export function saveAndApplyFontScale(scalePercent: number, doc: Document = document): FontScaleStage {
  const scale = applyFontScale(scalePercent, doc);
  try {
    localStorage.setItem(FONT_SCALE_STORAGE_KEY, String(scale));
  } catch {
    /* ignore */
  }
  return scale;
}

export function initFontScaleFromStorage(doc: Document = document) {
  return applyFontScale(getStoredFontScale(), doc);
}

export function listenForFontScaleMessages(doc: Document = document) {
  const onMessage = (event: MessageEvent) => {
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === FONT_SCALE_MESSAGE_TYPE && typeof data.scale === 'number') {
      applyFontScale(data.scale, doc);
    }
  };
  window.addEventListener('message', onMessage);
  return () => window.removeEventListener('message', onMessage);
}

/** PostMessage + direct same-origin apply so every canvas gets the scale. */
export function broadcastFontScaleToIframes(scale: number) {
  document.querySelectorAll('iframe').forEach((frame) => {
    try {
      frame.contentWindow?.postMessage({ type: FONT_SCALE_MESSAGE_TYPE, scale }, '*');
    } catch {
      /* ignore */
    }
    try {
      const doc = frame.contentDocument;
      if (doc) applyFontScale(scale, doc);
    } catch {
      /* cross-origin */
    }
  });
}
