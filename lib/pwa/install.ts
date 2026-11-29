export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export type PwaInstallState =
  | 'installed'
  | 'ready'
  | 'pending'
  | 'unsupported'
  | 'ios'
  | 'unavailable'

type InstallListener = (event: BeforeInstallPromptEvent | null) => void

let deferredPrompt: BeforeInstallPromptEvent | null = null
let captureInitialized = false
const listeners = new Set<InstallListener>()

function notify() {
  for (const listener of listeners) listener(deferredPrompt)
}

export function getDeferredInstallPrompt() {
  return deferredPrompt
}

export function clearDeferredInstallPrompt() {
  deferredPrompt = null
  notify()
}

export function subscribeInstallPrompt(listener: InstallListener) {
  listeners.add(listener)
  listener(deferredPrompt)
  return () => {
    listeners.delete(listener)
  }
}

export function isAppInstalled() {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  if (nav.standalone) return true
  if (window.matchMedia('(display-mode: standalone)').matches) return true
  if (window.matchMedia('(display-mode: window-controls-overlay)').matches) return true
  if (window.matchMedia('(display-mode: minimal-ui)').matches) return true
  return false
}

export function isIosSafari() {
  if (typeof window === 'undefined') return false
  const ua = window.navigator.userAgent
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const webkit = /WebKit/.test(ua)
  const notCriOS = !/CriOS|FxiOS|EdgiOS/.test(ua)
  return iOS && webkit && notCriOS
}

export function isChromiumInstallBrowser() {
  if (typeof window === 'undefined') return false
  const ua = window.navigator.userAgent
  // Chrome / Edge / Samsung Internet — exclude Opera & Firefox
  if (/Firefox|OPR|Opera/i.test(ua)) return false
  return /Chrome|Edg|CriOS|EdgiOS|SamsungBrowser/i.test(ua)
}

/** Capture beforeinstallprompt as early as possible (before React mounts). */
export function initPwaInstallCapture() {
  if (typeof window === 'undefined' || captureInitialized) return
  captureInitialized = true

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event as BeforeInstallPromptEvent
    notify()
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    notify()
  })
}

export async function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null
  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    })
    // Ensure controlling ASAP so Chrome installability can clear
    if (registration.waiting) {
      registration.waiting.postMessage?.({ type: 'SKIP_WAITING' })
    }
    await navigator.serviceWorker.ready
    return registration
  } catch (error) {
    console.warn('[pwa] service worker registration failed', error)
    return null
  }
}

export async function ensureServiceWorkerReady(timeoutMs = 8000) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return false
  try {
    const ready = await Promise.race([
      navigator.serviceWorker.ready.then(() => true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), timeoutMs)),
    ])
    return ready
  } catch {
    return false
  }
}

export async function resolveInstallState(): Promise<PwaInstallState> {
  if (typeof window === 'undefined') return 'unsupported'
  if (isAppInstalled()) return 'installed'
  if (isIosSafari()) return 'ios'
  if (!('serviceWorker' in navigator)) return 'unsupported'
  if (!window.isSecureContext) return 'unavailable'

  if (deferredPrompt) return 'ready'

  // Give SW a moment; Chrome often fires beforeinstallprompt after control
  const swReady = await ensureServiceWorkerReady(4000)
  if (deferredPrompt) return 'ready'
  if (!swReady) return 'pending'

  if (!isChromiumInstallBrowser()) return 'unsupported'
  // Criteria may be met but event not yet fired (engagement) — browser menu still works
  return 'pending'
}
