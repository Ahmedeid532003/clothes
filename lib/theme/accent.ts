/** System accent — replaces every Ma7aly/Tailwind orange from login → sidebar → canvases. */

export const ACCENT_STORAGE_KEY = 'mahaly_accent_color';
/** Ma7aly brand orange used across V13 UIs (#f06424). */
export const DEFAULT_ACCENT = '#f06424';
export const ACCENT_MESSAGE_TYPE = 'mahaly-accent';

/** Exact Tailwind orange scale — original UI shade before accent remapping. */
export const ORIGINAL_ORANGE_SCALE: Record<string, string> = {
  '50': '#fff7ed',
  '100': '#ffedd5',
  '200': '#fed7aa',
  '300': '#fdba74',
  '400': '#fb923c',
  '500': '#f97316',
  '600': '#ea580c',
  '700': '#c2410c',
  '800': '#9a3412',
  '900': '#7c2d12',
  '950': '#431407',
};

const ORIGINAL_SHELL_BRAND = {
  brand: '#f06424',
  hover: '#ea580c',
  soft: '#fff7ed',
};

export const ACCENT_PRESETS: { id: string; hex: string; labelAr: string; labelEn: string }[] = [
  { id: 'orange', hex: DEFAULT_ACCENT, labelAr: 'برتقالي (افتراضي)', labelEn: 'Orange (default)' },
];

/**
 * Curated swatches from the brand color card (ignore labels).
 * Original Ma7aly orange is always first.
 */
const PALETTE_FROM_CARD = [
  '#aaba4f', '#9cb037', '#a2a113', '#ecd54b', '#f6d321', '#f7d229', '#677101', '#aab809', '#618f2c', '#98ae7d',
  '#273b22', '#83ba77', '#c2ab41', '#f1ba08', '#f8bf0d', '#eeac0d', '#deb13e', '#2a470f', '#206e3a', '#3ba02a',
  '#246068', '#226463', '#9d5c3c', '#b47353', '#e3937c', '#d66102', '#d96e0c', '#181d17', '#03411c', '#046f45',
  '#7b97ac', '#296d9e', '#173d7e', '#1b3f7d', '#80589e', '#a50a70', '#ac1073', '#e60a61', '#c70e1c', '#d94032',
  '#212d47', '#2c3852', '#1b1c30', '#786376', '#bc95b0', '#490b54', '#8b0983', '#f90962', '#98091b', '#820934',
] as const;

export const ACCENT_COLOR_GRID: string[] = [
  DEFAULT_ACCENT.toLowerCase(),
  ...PALETTE_FROM_CARD.filter((c) => c.toLowerCase() !== DEFAULT_ACCENT.toLowerCase()),
];

type Rgb = { r: number; g: number; b: number };

function clamp(n: number, min = 0, max = 255) {
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`.toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return `#${raw.toLowerCase()}`;
  }
  return null;
}

/** Treat Ma7aly orange + Tailwind orange-500 as the default (no remapping). */
export function isDefaultAccent(hex: string): boolean {
  const n = normalizeHex(hex);
  return n === DEFAULT_ACCENT || n === ORIGINAL_ORANGE_SCALE['500'] || n === '#ff6900';
}

function hexToRgb(hex: string): Rgb {
  const h = normalizeHex(hex) ?? DEFAULT_ACCENT;
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16),
  };
}

function rgbToHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b].map((v) => clamp(v).toString(16).padStart(2, '0')).join('')}`;
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

function shade(base: Rgb, amount: number): Rgb {
  if (amount < 0) return mix(base, { r: 255, g: 255, b: 255 }, Math.abs(amount));
  return mix(base, { r: 0, g: 0, b: 0 }, amount);
}

/** Tailwind-like scale generated from a custom brand hex. */
export function buildAccentScale(hex: string): Record<string, string> {
  const base = hexToRgb(hex);
  return {
    '50': rgbToHex(shade(base, -0.92)),
    '100': rgbToHex(shade(base, -0.82)),
    '200': rgbToHex(shade(base, -0.65)),
    '300': rgbToHex(shade(base, -0.4)),
    '400': rgbToHex(shade(base, -0.18)),
    '500': rgbToHex(base),
    '600': rgbToHex(shade(base, 0.12)),
    '700': rgbToHex(shade(base, 0.28)),
    '800': rgbToHex(shade(base, 0.42)),
    '900': rgbToHex(shade(base, 0.55)),
    '950': rgbToHex(shade(base, 0.7)),
  };
}

const HEX_BRIDGE_STYLE_ID = 'mahaly-accent-hex-bridge';

function clearHexBridgeStyle(doc: Document) {
  doc.getElementById(HEX_BRIDGE_STYLE_ID)?.remove();
}

function setShellAccentVars(
  root: HTMLElement,
  scale: Record<string, string>,
) {
  const accent500 = scale['500'];
  const accent600 = scale['600'];
  const accentSoft = scale['50'];
  const accent700 = scale['700'];
  root.style.setProperty('--mahaly-accent', accent500);
  root.style.setProperty('--mahaly-accent-hover', accent600);
  root.style.setProperty('--mahaly-accent-soft', accentSoft);
  for (const [step, value] of Object.entries(scale)) {
    root.style.setProperty(`--mahaly-accent-${step}`, value);
    root.style.setProperty(`--color-orange-${step}`, value);
  }
  root.style.setProperty('--theme-brand', accent500);
  root.style.setProperty('--theme-brand-hover', accent600);
  root.style.setProperty('--theme-brand-soft', accentSoft);
  root.style.setProperty('--primary', accent500);
  root.style.setProperty('--accent', accentSoft);
  root.style.setProperty('--accent-foreground', accent700);
  root.style.setProperty('--ring', accent500);
  root.style.setProperty('--sidebar-primary', accent500);
  root.style.setProperty('--sidebar-ring', accent500);
  root.style.setProperty('--sidebar-accent', `color-mix(in srgb, ${accent500} 12%, transparent)`);
  root.style.setProperty('--color-sidebar-primary', accent500);
  root.style.setProperty('--color-sidebar-ring', accent500);
  root.style.setProperty('--color-brand', accent500);
  root.style.setProperty('--color-brand-hover', accent600);
  root.style.setProperty('--color-brand-soft', accentSoft);
  root.style.setProperty('--color-primary', accent500);
  root.style.setProperty('--departments-blue', accent500);
  root.style.setProperty('--million-blue', accent500);
  root.style.setProperty('--ds-brand-600', accent500);
  root.style.setProperty('--ui-brand', accent500);
  root.style.setProperty('--ui-brand-hover', accent600);
  root.style.setProperty('--ui-brand-soft', accentSoft);
  root.style.setProperty('--erp-sidebar-active', `color-mix(in srgb, ${accent500} 24%, transparent)`);
  root.style.setProperty('--theme-focus-ring', `color-mix(in srgb, ${accent500} 22%, transparent)`);
  root.dataset.accent = accent500;
}

function ensureHexBridgeStyle(
  doc: Document,
  accent500: string,
  accent600: string,
  accentSoft: string,
  scale: Record<string, string>,
) {
  let el = doc.getElementById(HEX_BRIDGE_STYLE_ID) as HTMLStyleElement | null;
  if (!el) {
    el = doc.createElement('style');
    el.id = HEX_BRIDGE_STYLE_ID;
    doc.head.appendChild(el);
  }
  // Remap every leftover orange class / login / sidebar chrome to the chosen accent.
  el.textContent = `
    :root, html, body, #root {
      --mahaly-accent: ${accent500} !important;
      --mahaly-accent-hover: ${accent600} !important;
      --mahaly-accent-soft: ${accentSoft} !important;
      --theme-brand: ${accent500} !important;
      --theme-brand-hover: ${accent600} !important;
      --theme-brand-soft: ${accentSoft} !important;
      --primary: ${accent500} !important;
      --ring: ${accent500} !important;
      --sidebar-primary: ${accent500} !important;
      --sidebar-ring: ${accent500} !important;
      --sidebar-accent: color-mix(in srgb, ${accent500} 12%, transparent) !important;
      --color-sidebar-primary: ${accent500} !important;
      --color-sidebar-ring: ${accent500} !important;
      --color-orange-50: ${scale['50']} !important;
      --color-orange-100: ${scale['100']} !important;
      --color-orange-200: ${scale['200']} !important;
      --color-orange-300: ${scale['300']} !important;
      --color-orange-400: ${scale['400']} !important;
      --color-orange-500: ${scale['500']} !important;
      --color-orange-600: ${scale['600']} !important;
      --color-orange-700: ${scale['700']} !important;
      --color-orange-800: ${scale['800']} !important;
      --color-orange-900: ${scale['900']} !important;
      --color-orange-950: ${scale['950']} !important;
      --departments-blue: ${accent500} !important;
      --million-blue: ${accent500} !important;
      --ds-brand-600: ${accent500} !important;
      --ui-brand: ${accent500} !important;
      --ui-brand-hover: ${accent600} !important;
      --ui-brand-soft: ${accentSoft} !important;
    }

    /* Tailwind arbitrary + named orange utilities */
    [class*="bg-[#f06424]"], [class*="bg-[#F06424]"],
    [class*="bg-[#ff6900]"], [class*="bg-[#FF6900]"],
    [class*="bg-[#f97316]"], [class*="bg-[#F97316]"],
    [class*="bg-[#ea580c]"], [class*="bg-[#EA580C]"],
    [class*="bg-[#fb923c]"], [class*="bg-[#c2410c]"],
    [class*="bg-orange-400"], [class*="bg-orange-500"], [class*="bg-orange-600"], [class*="bg-orange-700"] {
      background-color: ${accent500} !important;
    }
    [class*="hover:bg-[#f06424]"]:hover, [class*="hover:bg-[#FF6900]"]:hover,
    [class*="hover:bg-[#f97316]"]:hover, [class*="hover:bg-[#ea580c]"]:hover,
    [class*="hover:bg-orange-500"]:hover, [class*="hover:bg-orange-600"]:hover {
      background-color: ${accent600} !important;
    }
    [class*="text-[#f06424]"], [class*="text-[#F06424]"],
    [class*="text-[#ff6900]"], [class*="text-[#FF6900]"],
    [class*="text-[#f97316]"], [class*="text-[#ea580c]"],
    [class*="text-orange-400"], [class*="text-orange-500"], [class*="text-orange-600"], [class*="text-orange-700"] {
      color: ${accent500} !important;
    }
    [class*="border-[#f06424]"], [class*="border-[#F06424]"],
    [class*="border-[#ff6900]"], [class*="border-[#FF6900]"],
    [class*="border-[#f97316]"], [class*="border-[#ea580c]"],
    [class*="border-orange-400"], [class*="border-orange-500"], [class*="border-orange-600"], [class*="border-orange-700"] {
      border-color: ${accent500} !important;
    }
    [class*="ring-orange-"], [class*="ring-[#FF6900]"], [class*="ring-[#f06424]"], [class*="ring-[#f97316]"] {
      --tw-ring-color: ${accent500} !important;
    }
    [class*="from-[#f06424]"], [class*="from-[#FF6900]"], [class*="from-[#f97316]"], [class*="from-[#ea580c]"],
    [class*="from-orange-500"], [class*="from-orange-600"], [class*="from-orange-400"] {
      --tw-gradient-from: ${accent500} !important;
      --tw-gradient-to: ${accent600} !important;
    }
    [class*="to-[#f06424]"], [class*="to-[#FF6900]"], [class*="to-[#f97316]"], [class*="to-[#ea580c]"],
    [class*="to-orange-500"], [class*="to-orange-600"], [class*="via-orange-500"] {
      --tw-gradient-to: ${accent500} !important;
    }
    [class*="accent-[#FF6900]"], [class*="accent-[#f06424]"], [class*="accent-orange-500"] {
      accent-color: ${accent500} !important;
    }
    [class*="fill-[#f06424]"], [class*="fill-[#FF6900]"], [class*="fill-orange-500"],
    [class*="stroke-[#f06424]"], [class*="stroke-[#FF6900]"], [class*="stroke-orange-500"] {
      fill: ${accent500} !important;
      stroke: ${accent500} !important;
    }
    /* Soft washes ONLY — never match bg-orange-500 (substring trap made solid buttons look transparent). */
    [class*="bg-orange-50"]:not([class*="bg-orange-500"]):not([class*="bg-orange-600"]):not([class*="bg-orange-400"]),
    [class*="bg-orange-100"]:not([class*="bg-orange-500"]) {
      background-color: ${accentSoft} !important;
    }
    [class*="hover:text-orange-500"]:hover, [class*="hover:text-orange-600"]:hover {
      color: ${accent500} !important;
    }
    [class*="border-orange-100"], [class*="border-orange-200"], [class*="border-orange-300"] {
      border-color: ${scale['200']} !important;
    }
    /* Re-assert solid fills AFTER soft rules so primary orange buttons stay opaque */
    [class*="bg-orange-500"], [class*="bg-orange-600"], [class*="bg-orange-400"], [class*="bg-orange-700"],
    [class*="bg-[#f06424]"], [class*="bg-[#FF6900]"], [class*="bg-[#f97316]"], [class*="bg-[#ea580c]"] {
      background-color: ${accent500} !important;
      background-image: none !important;
      opacity: 1 !important;
      color: #ffffff !important;
    }
    [class*="hover:bg-orange-500"]:hover, [class*="hover:bg-orange-600"]:hover {
      background-color: ${accent600} !important;
      opacity: 1 !important;
    }

    /* Sidebar active chrome + ALL nav icons */
    [data-sidebar="menu-button"][data-active="true"],
    [data-sidebar="menu-sub-button"][data-active="true"],
    [data-slot="sidebar"] [data-active="true"] {
      border-color: ${accent500} !important;
      --tw-border-opacity: 1;
    }
    [data-sidebar="menu-button"][data-active="true"],
    [data-side="left"] [data-sidebar="menu-button"][data-active="true"],
    [data-side="right"] [data-sidebar="menu-button"][data-active="true"] {
      box-shadow: inset 4px 0 0 ${accent500} !important;
    }
    [data-side="right"] [data-sidebar="menu-button"][data-active="true"] {
      box-shadow: inset -4px 0 0 ${accent500} !important;
    }
    .sidebar-collapsed-flyout-list a[data-active="true"],
    .sidebar-collapsed-flyout-single button[data-active="true"] {
      background: color-mix(in srgb, ${accent500} 18%, transparent) !important;
      color: ${accent500} !important;
    }
    .app-sidebar-aistudio .kipu-nav-row[data-active],
    .app-sidebar-aistudio .kipu-nav-row[data-active="true"],
    .app-sidebar-aistudio .kipu-nav-row[data-state="open"],
    .app-sidebar-aistudio [data-sidebar="menu-button"][data-active="true"],
    .app-sidebar-aistudio [data-sidebar="menu-button"][data-state="open"] {
      color: ${scale['400']} !important;
      border-color: ${accent500} !important;
    }
    .app-sidebar-aistudio .kipu-nav-icon svg,
    .app-sidebar-aistudio .kipu-nav-row[data-active] .kipu-nav-icon svg,
    .app-sidebar-aistudio .kipu-nav-row[data-active="true"] .kipu-nav-icon svg,
    .app-sidebar-aistudio .kipu-nav-row[data-state="open"] .kipu-nav-icon svg,
    .app-sidebar-aistudio .kipu-nav-row[data-active] .kipu-nav-label,
    .app-sidebar-aistudio .kipu-nav-row[data-active="true"] .kipu-nav-label,
    .app-sidebar-aistudio .kipu-nav-row[data-state="open"] .kipu-nav-label,
    .app-sidebar-aistudio .kipu-nav-row[data-active] .kipu-nav-chevron,
    .app-sidebar-aistudio .kipu-nav-row[data-active="true"] .kipu-nav-chevron,
    .app-sidebar-aistudio .kipu-nav-row[data-state="open"] .kipu-nav-chevron,
    .app-sidebar-aistudio [data-sidebar="menu-button"][data-state="open"] svg,
    .app-sidebar-aistudio [data-sidebar="menu-button"][data-active="true"] svg,
    .app-sidebar-aistudio .app-sidebar-user-avatar {
      color: ${scale['400']} !important;
    }
    .app-sidebar-aistudio .kipu-nav-row[data-active] .kipu-nav-icon svg,
    .app-sidebar-aistudio .kipu-nav-row[data-active="true"] .kipu-nav-icon svg,
    .app-sidebar-aistudio .kipu-nav-row[data-state="open"] .kipu-nav-icon svg {
      color: ${accent500} !important;
      stroke: ${accent500} !important;
    }
    .app-sidebar-aistudio i.kipu-sub-dot.is-active,
    .app-sidebar-aistudio .app-sidebar-sub-dot.is-active {
      background: ${accent500} !important;
      background-color: ${accent500} !important;
    }
    .app-sidebar-aistudio .app-sidebar-brand-mark {
      background: ${accent500} !important;
    }

    table thead[class*="bg-[#FF6900]"] th,
    table thead[class*="bg-[#ff6900]"] th,
    table thead[class*="bg-[#f06424]"] th,
    table thead[class*="bg-orange-500"] th,
    table th[class*="bg-[#FF6900]"],
    table th[class*="bg-[#f06424]"],
    table th[class*="bg-orange-500"] {
      background-color: ${accent500} !important;
      color: #fff !important;
    }

    /* Login page brand surfaces */
    .login-submit {
      background: linear-gradient(135deg, #0f172a, ${accent600}) !important;
      box-shadow: 0 18px 42px color-mix(in srgb, ${accent500} 25%, transparent) !important;
    }
    .login-submit:hover {
      box-shadow: 0 22px 54px color-mix(in srgb, ${accent500} 32%, transparent) !important;
    }
    .login-ambient-orb-b {
      background: color-mix(in srgb, ${accent500} 22%, transparent) !important;
    }
    .login-form-panel-glow {
      background:
        radial-gradient(circle at 70% 0%, color-mix(in srgb, ${accent500} 12%, transparent), transparent 42%),
        linear-gradient(180deg, rgb(255 255 255 / 72%), rgb(248 250 252 / 38%)) !important;
    }
    .login-brand-mark,
    .login-eyebrow,
    .login-card-header h1 span,
    .login-support-head-title,
    .login-support-row-text {
      color: ${accent500} !important;
    }
    .login-support-row.is-whatsapp,
    .login-lang-pill[aria-pressed="true"],
    .login-dot.is-active {
      background: ${accent500} !important;
      border-color: ${accent500} !important;
    }
    .accent-original-btn {
      background: ${accent500} !important;
      background-color: ${accent500} !important;
    }

    /* Generic focus / selection tint */
    ::selection {
      background: color-mix(in srgb, ${accent500} 28%, transparent);
    }
    input:focus, textarea:focus, select:focus {
      border-color: ${accent500} !important;
      outline-color: ${accent500};
    }
  `;
}

function clearInlineAccent(root: HTMLElement) {
  const keys = [
    '--mahaly-accent',
    '--mahaly-accent-hover',
    '--mahaly-accent-soft',
    '--theme-brand',
    '--theme-brand-hover',
    '--theme-brand-soft',
    '--primary',
    '--accent',
    '--accent-foreground',
    '--ring',
    '--sidebar-primary',
    '--sidebar-ring',
    '--sidebar-accent',
    '--color-sidebar-primary',
    '--color-sidebar-ring',
    '--color-brand',
    '--color-brand-hover',
    '--color-brand-soft',
    '--color-primary',
    '--departments-blue',
    '--million-blue',
    '--ds-brand-600',
    '--ui-brand',
    '--ui-brand-hover',
    '--ui-brand-soft',
    '--erp-sidebar-active',
    '--theme-focus-ring',
  ];
  for (const step of Object.keys(ORIGINAL_ORANGE_SCALE)) {
    keys.push(`--color-orange-${step}`, `--mahaly-accent-${step}`);
  }
  keys.forEach((k) => root.style.removeProperty(k));
}

/** Restore exact original orange + shell brand (no custom remapping). */
function applyDefaultAccent(doc: Document) {
  const root = doc.documentElement;
  clearInlineAccent(root);
  clearHexBridgeStyle(doc);

  for (const [step, value] of Object.entries(ORIGINAL_ORANGE_SCALE)) {
    root.style.setProperty(`--color-orange-${step}`, value);
    root.style.setProperty(`--mahaly-accent-${step}`, value);
  }

  setShellAccentVars(root, {
    ...ORIGINAL_ORANGE_SCALE,
    '500': DEFAULT_ACCENT,
  });

  return DEFAULT_ACCENT;
}

export function applyAccentColor(hex: string, doc: Document = document) {
  const normalized = normalizeHex(hex) ?? DEFAULT_ACCENT;

  if (isDefaultAccent(normalized)) {
    return applyDefaultAccent(doc);
  }

  const scale = buildAccentScale(normalized);
  const root = doc.documentElement;
  setShellAccentVars(root, scale);
  ensureHexBridgeStyle(doc, scale['500'], scale['600'], scale['50'], scale);
  return scale['500'];
}

export function getStoredAccent(): string {
  try {
    const stored = localStorage.getItem(ACCENT_STORAGE_KEY);
    return normalizeHex(stored || '') ?? DEFAULT_ACCENT;
  } catch {
    return DEFAULT_ACCENT;
  }
}

export function saveAndApplyAccent(hex: string): string {
  const applied = applyAccentColor(hex);
  try {
    localStorage.setItem(ACCENT_STORAGE_KEY, applied);
  } catch {
    /* ignore quota */
  }
  try {
    window.dispatchEvent(new CustomEvent('mahaly-accent-change', { detail: { color: applied } }));
  } catch {
    /* ignore */
  }
  return applied;
}

/** Boot: apply saved accent across the whole app (login included). */
export function initAccentFromStorage(doc: Document = document) {
  return applyAccentColor(getStoredAccent(), doc);
}

export function listenForAccentMessages(doc: Document = document) {
  const onMessage = (event: MessageEvent) => {
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === ACCENT_MESSAGE_TYPE && typeof data.color === 'string') {
      applyAccentColor(data.color, doc);
    }
  };
  window.addEventListener('message', onMessage);
  return () => window.removeEventListener('message', onMessage);
}

export function broadcastAccentToIframes(color: string) {
  const frames = document.querySelectorAll('iframe');
  frames.forEach((frame) => {
    try {
      frame.contentWindow?.postMessage({ type: ACCENT_MESSAGE_TYPE, color }, '*');
    } catch {
      /* cross-origin ignore */
    }
  });
}
