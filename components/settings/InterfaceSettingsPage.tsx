import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Languages, Minus, Pipette, Plus, Settings, Type } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import {
  ACCENT_COLOR_GRID,
  DEFAULT_ACCENT,
  broadcastAccentToIframes,
  getStoredAccent,
  normalizeHex,
  saveAndApplyAccent,
} from '@/lib/theme/accent';
import {
  DEFAULT_FONT_SCALE,
  FONT_SCALE_STAGES,
  broadcastFontScaleToIframes,
  fontScaleStageIndex,
  formatFontSizeLabel,
  getStoredFontScale,
  saveAndApplyFontScale,
  scaleToPx,
  stepFontScale,
} from '@/lib/theme/fontScale';

type Panel = 'home' | 'color' | 'font';

type Rgb = { r: number; g: number; b: number };
type Hsl = { h: number; s: number; l: number };

const LIGHT_MIN = 10;
const LIGHT_MAX = 90;

function hexToRgb(hex: string): Rgb {
  const h = normalizeHex(hex) || DEFAULT_ACCENT;
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16),
  };
}

function rgbToHex({ r, g, b }: Rgb): string {
  const to = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    switch (max) {
      case R:
        h = ((G - B) / d) % 6;
        break;
      case G:
        h = (B - R) / d + 2;
        break;
      default:
        h = (R - G) / d + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: s * 100, l: l * 100 };
}

function hslToRgb({ h, s, l }: Hsl): Rgb {
  const S = s / 100;
  const L = l / 100;
  const C = (1 - Math.abs(2 * L - 1)) * S;
  const X = C * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = L - C / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [C, X, 0];
  else if (h < 120) [r, g, b] = [X, C, 0];
  else if (h < 180) [r, g, b] = [0, C, X];
  else if (h < 240) [r, g, b] = [0, X, C];
  else if (h < 300) [r, g, b] = [X, 0, C];
  else [r, g, b] = [C, 0, X];
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
}

function withLightness(hex: string, lightness: number): string {
  const hsl = rgbToHsl(hexToRgb(hex));
  return rgbToHex(hslToRgb({ ...hsl, l: Math.max(LIGHT_MIN, Math.min(LIGHT_MAX, lightness)) }));
}

/** Drag on the gradient itself to lighten / darken. */
function LightnessBar({
  baseHex,
  lightness,
  onChange,
  isAr,
}: {
  baseHex: string;
  lightness: number;
  onChange: (l: number) => void;
  isAr: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const setFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    let t = (clientX - rect.left) / rect.width;
    t = Math.max(0, Math.min(1, t));
    onChange(LIGHT_MIN + t * (LIGHT_MAX - LIGHT_MIN));
  };

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current) return;
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      let t = (e.clientX - rect.left) / rect.width;
      t = Math.max(0, Math.min(1, t));
      onChangeRef.current(LIGHT_MIN + t * (LIGHT_MAX - LIGHT_MIN));
    };
    const onUp = () => {
      dragging.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const pct = ((lightness - LIGHT_MIN) / (LIGHT_MAX - LIGHT_MIN)) * 100;
  const dark = withLightness(baseHex, LIGHT_MIN);
  const mid = withLightness(baseHex, 50);
  const light = withLightness(baseHex, LIGHT_MAX);
  const current = withLightness(baseHex, lightness);

  return (
    <div className="mt-4 space-y-2">
      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
        <span>{isAr ? 'أغمق' : 'Darker'}</span>
        <span className="font-mono text-slate-700">{current}</span>
        <span>{isAr ? 'أفتح' : 'Lighter'}</span>
      </div>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-valuemin={LIGHT_MIN}
        aria-valuemax={LIGHT_MAX}
        aria-valuenow={Math.round(lightness)}
        aria-label={isAr ? 'فتح أو تغميق اللون' : 'Lighten or darken color'}
        onPointerDown={(e) => {
          dragging.current = true;
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          setFromClientX(e.clientX);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onChange(Math.max(LIGHT_MIN, lightness - 2));
          }
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onChange(Math.min(LIGHT_MAX, lightness + 2));
          }
        }}
        className="relative h-11 w-full cursor-ew-resize touch-none select-none rounded-full border border-black/10 shadow-inner outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-slate-400"
        style={{
          background: `linear-gradient(to right, ${dark}, ${mid}, ${light})`,
        }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
          style={{
            left: `${pct}%`,
            backgroundColor: current,
            background: current,
          }}
        />
      </div>
    </div>
  );
}

/** Color chip that never uses <button className="border"> (ERP CSS forces white bg). */
function ColorSwatch({
  hex,
  selected,
  isOriginal,
  label,
  onSelect,
}: {
  hex: string;
  selected: boolean;
  isOriginal?: boolean;
  label: string;
  onSelect: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      title={label}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        'accent-color-swatch relative aspect-square w-full min-h-[40px] cursor-pointer rounded-lg outline-none transition-transform active:scale-95',
        selected ? 'z-[1] scale-105 ring-2 ring-slate-900 ring-offset-1' : 'hover:scale-105',
        isOriginal && !selected && 'ring-2 ring-orange-500 ring-offset-1',
      )}
    >
      <span
        aria-hidden
        className="absolute inset-0 rounded-lg border border-black/15 shadow-sm"
        style={{ backgroundColor: hex, background: hex }}
      />
      {selected && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Check className="h-4 w-4 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" strokeWidth={3.5} />
        </span>
      )}
      {isOriginal && (
        <span className="absolute -top-1 -end-1 z-[2] flex h-4 min-w-4 items-center justify-center rounded-full border border-orange-300 bg-white px-0.5 text-[9px] font-black text-orange-600 shadow">
          1
        </span>
      )}
    </div>
  );
}

export function InterfaceSettingsPage() {
  const { locale, setLocale } = useLanguage();
  const isAr = locale === 'ar';
  const [panel, setPanel] = useState<Panel>('home');
  const [baseHex, setBaseHex] = useState(() => getStoredAccent());
  const [lightness, setLightness] = useState(() => rgbToHsl(hexToRgb(getStoredAccent())).l);
  const [applied, setApplied] = useState(() => getStoredAccent());
  const [appliedFont, setAppliedFont] = useState(() => getStoredFontScale());
  const [draftFont, setDraftFont] = useState(() => getStoredFontScale());
  const [toast, setToast] = useState<string | null>(null);
  const [sliderOpen, setSliderOpen] = useState(false);

  useEffect(() => {
    const onStorage = () => {
      const next = getStoredAccent();
      setApplied(next);
      setBaseHex(next);
      setLightness(rgbToHsl(hexToRgb(next)).l);
    };
    const onFont = () => {
      const next = getStoredFontScale();
      setAppliedFont(next);
      setDraftFont(next);
    };
    window.addEventListener('mahaly-accent-change', onStorage as EventListener);
    window.addEventListener('mahaly-font-scale-change', onFont as EventListener);
    return () => {
      window.removeEventListener('mahaly-accent-change', onStorage as EventListener);
      window.removeEventListener('mahaly-font-scale-change', onFont as EventListener);
    };
  }, []);

  const draftNorm = useMemo(
    () => withLightness(normalizeHex(baseHex) || DEFAULT_ACCENT, lightness),
    [baseHex, lightness],
  );

  const dirty = draftNorm.toLowerCase() !== applied.toLowerCase();

  const applyAccentEverywhere = (hex: string) => {
    const next = saveAndApplyAccent(hex);
    setApplied(next);
    setBaseHex(next);
    setLightness(rgbToHsl(hexToRgb(next)).l);
    broadcastAccentToIframes(next);
    setToast(isAr ? 'تم تطبيق اللون على النظام بالكامل' : 'Accent applied across the whole system');
    setTimeout(() => setToast(null), 2200);
    return next;
  };

  const pickBase = (hex: string) => {
    const n = normalizeHex(hex) || DEFAULT_ACCENT;
    setBaseHex(n);
    setLightness(rgbToHsl(hexToRgb(n)).l);
    setSliderOpen(true);
    // Apply immediately so login/sidebar/icons update while picking
    applyAccentEverywhere(n);
  };

  const confirm = () => {
    applyAccentEverywhere(draftNorm);
  };

  const applyFontLive = (nextRaw: number) => {
    const scale = saveAndApplyFontScale(nextRaw);
    setAppliedFont(scale);
    setDraftFont(scale);
    broadcastFontScaleToIframes(scale);
    setToast(isAr ? 'تم تطبيق حجم الخط' : 'Font size applied');
    setTimeout(() => setToast(null), 1800);
  };

  if (panel === 'font') {
    const previewPx = scaleToPx(draftFont);
    const stageIdx = fontScaleStageIndex(draftFont);
    const stageLabelsAr = ['أصغر جداً', 'أصغر', 'أصلي', 'أكبر', 'أكبر جداً'] as const;
    const stageLabelsEn = ['Much smaller', 'Smaller', 'Original', 'Larger', 'Much larger'] as const;
    const canShrink = stageIdx > 0;
    const canGrow = stageIdx < FONT_SCALE_STAGES.length - 1;
    return (
      <div className={cn('space-y-5 accent-settings-page', isAr && 'rtl font-[Cairo]')} dir={isAr ? 'rtl' : 'ltr'}>
        <div className="bg-white border border-gray-300 rounded-2xl p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eaeff2] pb-4">
            <div>
              <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
                <Type className="w-5 h-5 text-orange-500" />
                {isAr ? 'تغيير الخط' : 'Change font size'}
              </h2>
              <p className="mt-1 text-[11px] font-semibold text-slate-500">
                {isAr
                  ? 'مرحلتان للتصغير ومرحلتان للتكبير — خط النظام كله (كل الشاشات)، مش تكبير الواجهة.'
                  : 'Two steps smaller and two larger — all system text, not UI chrome zoom.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPanel('home')}
              className="h-9 px-3 text-xs font-bold rounded-lg text-slate-600 hover:text-orange-600"
            >
              {isAr ? 'رجوع' : 'Back'}
            </button>
          </div>

          <div className="mt-5 flex flex-col items-center justify-center gap-2 rounded-2xl border border-orange-200 bg-orange-50/50 px-4 py-8 font-scale-preview">
            <p className="font-black text-slate-500" style={{ fontSize: '11px' }}>
              {isAr ? 'معاينة الخط (النص فقط)' : 'Font preview (text only)'}
            </p>
            <p
              className="font-scale-preview-sample font-black text-slate-900 leading-none"
              style={{ fontSize: `${Math.round(previewPx * 1.75)}px` }}
            >
              محلى Erp
            </p>
            <p className="mt-2 font-bold text-slate-600 tabular-nums" style={{ fontSize: `${previewPx}px` }}>
              {formatFontSizeLabel(draftFont, isAr)}
            </p>
            <p className="text-slate-500 font-semibold" style={{ fontSize: `${Math.max(12, Math.round(previewPx * 0.85))}px` }}>
              {isAr
                ? 'يتطبق على السايدبار والجداول وكل شاشات النظام فوراً'
                : 'Applies instantly to sidebar, tables, and every system screen'}
            </p>
          </div>

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={!canShrink}
              onClick={() => applyFontLive(stepFontScale(draftFont, -1))}
              className={cn(
                'flex h-14 min-w-[7.5rem] items-center justify-center gap-2 rounded-2xl border-2 text-sm font-black transition',
                !canShrink && 'cursor-not-allowed opacity-45',
              )}
              style={
                canShrink
                  ? {
                      backgroundColor: '#ffffff',
                      borderColor: 'var(--mahaly-accent)',
                      color: 'var(--mahaly-accent)',
                    }
                  : { backgroundColor: '#f1f5f9', borderColor: '#e2e8f0', color: '#94a3b8' }
              }
              aria-label={isAr ? 'تصغير الخط' : 'Shrink font'}
            >
              <Minus className="h-4 w-4" />
              <span className="text-base font-black">A</span>
              <span className="text-[10px] font-bold">{isAr ? 'أصغر' : 'Smaller'}</span>
            </button>

            <div className="flex items-center gap-1.5 px-1">
              {FONT_SCALE_STAGES.map((stage, i) => (
                <button
                  key={stage}
                  type="button"
                  title={isAr ? stageLabelsAr[i] : stageLabelsEn[i]}
                  onClick={() => applyFontLive(stage)}
                  className={cn('h-3 rounded-full transition', i === stageIdx ? 'w-7' : 'w-3')}
                  style={{
                    backgroundColor: i === stageIdx ? 'var(--mahaly-accent)' : '#cbd5e1',
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              disabled={!canGrow}
              onClick={() => applyFontLive(stepFontScale(draftFont, 1))}
              className={cn(
                'flex h-14 min-w-[7.5rem] items-center justify-center gap-2 rounded-2xl border-2 text-sm font-black transition',
                !canGrow && 'cursor-not-allowed opacity-45',
              )}
              style={
                canGrow
                  ? {
                      backgroundColor: 'var(--mahaly-accent)',
                      borderColor: 'var(--mahaly-accent)',
                      color: '#ffffff',
                    }
                  : { backgroundColor: '#f1f5f9', borderColor: '#e2e8f0', color: '#94a3b8' }
              }
              aria-label={isAr ? 'تكبير الخط' : 'Enlarge font'}
            >
              <span className="text-xl font-black leading-none">A</span>
              <Plus className="h-4 w-4" />
              <span className="text-[10px] font-bold">{isAr ? 'أكبر' : 'Larger'}</span>
            </button>
          </div>

          <div className="mt-5 grid grid-cols-5 gap-2">
            {FONT_SCALE_STAGES.map((stage, i) => {
              const selected = draftFont === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => applyFontLive(stage)}
                  className="rounded-xl border-2 px-1 py-3 text-center transition"
                  style={
                    selected
                      ? {
                          borderColor: 'var(--mahaly-accent)',
                          backgroundColor: 'var(--mahaly-accent-soft)',
                          boxShadow: '0 0 0 2px color-mix(in srgb, var(--mahaly-accent) 25%, transparent)',
                        }
                      : { borderColor: '#e2e8f0', backgroundColor: '#ffffff' }
                  }
                >
                  <span
                    className="block font-black text-slate-900 leading-none"
                    style={{ fontSize: `${scaleToPx(stage)}px` }}
                  >
                    أ
                  </span>
                  <span className="mt-2 block text-[9px] font-bold text-slate-600">
                    {isAr ? stageLabelsAr[i] : stageLabelsEn[i]}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => applyFontLive(DEFAULT_FONT_SCALE)}
            className="mt-4 h-10 w-full rounded-xl border-2 text-xs font-bold transition"
            style={{
              backgroundColor: '#ffffff',
              borderColor: 'var(--mahaly-accent)',
              color: 'var(--mahaly-accent)',
            }}
          >
            {isAr ? 'إعادة للحجم الأصلي' : 'Reset to original size'}
          </button>
        </div>

        {toast && (
          <div className="fixed bottom-6 left-1/2 z-[200] flex -translate-x-1/2 items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-2xl">
            <Check className="h-4 w-4 text-emerald-400" />
            {toast}
          </div>
        )}
      </div>
    );
  }

  if (panel === 'color') {
    return (
      <div className={cn('space-y-5 accent-settings-page', isAr && 'rtl font-[Cairo]')} dir={isAr ? 'rtl' : 'ltr'}>
        <div className="bg-white border border-gray-300 rounded-2xl p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eaeff2] pb-4">
            <div>
              <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
                <Pipette className="w-5 h-5 text-orange-500" />
                {isAr ? 'تغيير اللون' : 'Change color'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setPanel('home')}
              className="h-9 px-3 text-xs font-bold rounded-lg text-slate-600 hover:text-orange-600"
            >
              {isAr ? 'رجوع' : 'Back'}
            </button>
          </div>

          {/* Preview + original + confirm — live color while sliding */}
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-slate-50 p-3">
            <div
              className="accent-live-fill relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border shadow-md"
              style={{ ['--accent-live' as string]: draftNorm }}
              title={draftNorm}
            >
              <span
                aria-hidden
                className="absolute inset-0"
                style={{ background: draftNorm, backgroundColor: draftNorm }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-black text-slate-500">{isAr ? 'اللون المختار' : 'Selected color'}</p>
              <p className="text-sm font-mono font-black text-slate-800">{draftNorm}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                pickBase(DEFAULT_ACCENT);
                setSliderOpen(true);
              }}
              className="accent-original-btn h-12 min-w-[140px] shrink-0 rounded-xl px-4 text-sm font-black text-white transition active:scale-[0.98]"
            >
              {isAr ? 'اللون الأصلي' : 'Original color'}
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={!dirty}
              className={cn(
                'accent-live-fill h-12 min-w-[150px] shrink-0 rounded-xl px-5 text-sm font-black text-white transition active:scale-[0.98]',
                !dirty && 'cursor-not-allowed opacity-50',
              )}
              style={{
                ['--accent-live' as string]: dirty ? draftNorm : '#94a3b8',
              }}
            >
              {isAr ? 'تأكيد اللون' : 'Confirm color'}
            </button>
          </div>

          {/* Drag on the gradient bar itself */}
          {sliderOpen && (
            <LightnessBar
              baseHex={baseHex}
              lightness={lightness}
              onChange={setLightness}
              isAr={isAr}
            />
          )}

          {/* Color card grid — original orange first swatch */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[11px] font-black text-slate-500 uppercase tracking-wide">
                {isAr ? `الألوان (${ACCENT_COLOR_GRID.length})` : `Colors (${ACCENT_COLOR_GRID.length})`}
              </p>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-slate-50/80 p-3">
              <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2.5">
                {ACCENT_COLOR_GRID.map((hex, index) => {
                  const isBase = (normalizeHex(baseHex) || '').toLowerCase() === hex.toLowerCase();
                  return (
                    <ColorSwatch
                      key={`${hex}-${index}`}
                      hex={hex}
                      selected={isBase}
                      isOriginal={index === 0}
                      label={index === 0 ? (isAr ? 'برتقالي أصلي' : 'Original orange') : hex}
                      onSelect={() => pickBase(hex)}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-semibold text-slate-400">
              {isAr ? `المطبّق الآن: ${applied}` : `Applied now: ${applied}`}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  pickBase(DEFAULT_ACCENT);
                  setSliderOpen(true);
                }}
                className="accent-original-btn h-11 min-w-[130px] rounded-xl px-4 text-xs font-black text-white"
              >
                {isAr ? 'اللون الأصلي' : 'Original color'}
              </button>
              <button
                type="button"
                onClick={confirm}
                disabled={!dirty}
                className={cn(
                  'accent-live-fill h-11 min-w-[140px] rounded-xl px-4 text-xs font-black text-white',
                  !dirty && 'cursor-not-allowed opacity-50',
                )}
                style={{
                  ['--accent-live' as string]: dirty ? draftNorm : '#94a3b8',
                }}
              >
                {isAr ? 'تأكيد اللون' : 'Confirm color'}
              </button>
            </div>
          </div>
        </div>

        {toast && (
          <div className="fixed bottom-6 left-1/2 z-[200] flex -translate-x-1/2 items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-2xl">
            <Check className="h-4 w-4 text-emerald-400" />
            {toast}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn('space-y-5', isAr && 'rtl font-[Cairo]')} dir={isAr ? 'rtl' : 'ltr'}>
      <div className="bg-white border border-gray-300 rounded-2xl p-6 shadow-sm">
        <div className="flex items-start gap-3 border-b border-[#eaeff2] pb-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-orange-100 bg-orange-50">
            <Settings className="h-5 w-5 text-orange-500" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-800">{isAr ? 'الضبط' : 'Control'}</h2>
            <p className="mt-1 text-xs text-slate-500">
              {isAr ? 'ضبط واجهة النظام والمظهر العام.' : 'System interface and appearance controls.'}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <button
            type="button"
            onClick={() => setPanel('color')}
            className="group cursor-pointer rounded-2xl border border-gray-200 bg-slate-50/60 p-5 text-start transition hover:border-orange-400 hover:bg-orange-50/40"
          >
            <div className="mb-3 grid h-10 w-10 grid-cols-3 gap-0.5 overflow-hidden rounded-xl border border-gray-200 bg-white p-1">
              {['#f06424', '#3b82f6', '#22c55e', '#ef4444', '#8b5cf6', '#0ea5e9', '#eab308', '#14b8a6', '#0a1945'].map(
                (c) => (
                  <span key={c} className="rounded-[2px]" style={{ backgroundColor: c, background: c }} />
                ),
              )}
            </div>
            <h3 className="text-sm font-black text-slate-800">{isAr ? 'تغيير اللون' : 'Change color'}</h3>
            <div className="mt-3 flex items-center gap-2">
              <span
                className="h-4 w-4 rounded-full border border-white shadow"
                style={{ backgroundColor: applied, background: applied }}
              />
              <span className="font-mono text-[10px] font-bold text-slate-400">{applied}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPanel('font')}
            className="group cursor-pointer rounded-2xl border border-gray-200 bg-slate-50/60 p-5 text-start transition hover:border-orange-400 hover:bg-orange-50/40"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-orange-100 bg-orange-50">
              <Type className="h-5 w-5 text-orange-500" />
            </div>
            <h3 className="text-sm font-black text-slate-800">{isAr ? 'تغيير الخط' : 'Change font size'}</h3>
            <div className="mt-3 flex items-center gap-2">
              <span className="text-sm font-black text-slate-700 tabular-nums">{scaleToPx(appliedFont)}px</span>
              <span className="text-[10px] font-bold text-slate-400">
                {formatFontSizeLabel(appliedFont, isAr)}
              </span>
            </div>
          </button>

          <div className="rounded-2xl border border-gray-200 bg-slate-50/60 p-5 text-start">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-orange-100 bg-orange-50">
              <Languages className="h-5 w-5 text-orange-500" />
            </div>
            <h3 className="text-sm font-black text-slate-800">{isAr ? 'اللغة' : 'Language'}</h3>
            <p className="mt-1 text-[11px] font-bold text-slate-400">
              {isAr ? 'تبديل لغة واجهة النظام' : 'Switch system interface language'}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLocale('ar')}
                className={cn(
                  'h-10 rounded-xl border text-xs font-black transition',
                  locale === 'ar'
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : 'border-gray-200 bg-white text-slate-600 hover:border-orange-300',
                )}
              >
                العربية
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={cn(
                  'h-10 rounded-xl border text-xs font-black transition',
                  locale === 'en'
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : 'border-gray-200 bg-white text-slate-600 hover:border-orange-300',
                )}
              >
                English
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
