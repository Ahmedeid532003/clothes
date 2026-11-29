import { useCallback, useEffect, useState } from 'react'
import { Check, Download } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { cn } from '@/lib/utils'
import { showPremiumToast } from '@/components/ui/premium-toast'
import {
  clearDeferredInstallPrompt,
  getDeferredInstallPrompt,
  isAppInstalled,
  resolveInstallState,
  subscribeInstallPrompt,
  type BeforeInstallPromptEvent,
  type PwaInstallState,
} from '@/lib/pwa/install'

export function HeaderInstallPin({ className }: { className?: string }) {
  const { t, isRtl } = useLanguage()
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(() => getDeferredInstallPrompt())
  const [installed, setInstalled] = useState(() => isAppInstalled())
  const [busy, setBusy] = useState(false)
  const [state, setState] = useState<PwaInstallState>(() => (isAppInstalled() ? 'installed' : 'pending'))

  const label = installed
    ? (isRtl ? 'مثبّت' : 'Installed')
    : t('shell.pin')
  const title = installed
    ? (isRtl ? 'التطبيق مثبت بالفعل' : 'App already installed')
    : deferred
      ? (isRtl ? 'تثبيت التطبيق على سطح المكتب' : 'Install app to desktop')
      : (isRtl ? 'تثبيت Kipu' : 'Install Kipu')

  useEffect(() => {
    setInstalled(isAppInstalled())
    void resolveInstallState().then(setState)
    return subscribeInstallPrompt((event) => {
      setDeferred(event)
      if (event) setState('ready')
      else if (isAppInstalled()) {
        setInstalled(true)
        setState('installed')
      }
    })
  }, [])

  useEffect(() => {
    const onChange = () => {
      const next = isAppInstalled()
      setInstalled(next)
      if (next) setState('installed')
      else void resolveInstallState().then(setState)
    }
    const media = window.matchMedia('(display-mode: standalone)')
    media.addEventListener?.('change', onChange)
    window.addEventListener('appinstalled', onChange)
    // Re-check after SW takes control (Chrome may fire beforeinstallprompt then)
    navigator.serviceWorker?.ready.then(() => {
      if (getDeferredInstallPrompt()) {
        setDeferred(getDeferredInstallPrompt())
        setState('ready')
      } else {
        void resolveInstallState().then(setState)
      }
    }).catch(() => {})
    const t = window.setTimeout(() => {
      void resolveInstallState().then(setState)
    }, 2500)
    return () => {
      media.removeEventListener?.('change', onChange)
      window.removeEventListener('appinstalled', onChange)
      window.clearTimeout(t)
    }
  }, [])

  const onClick = useCallback(async () => {
    if (busy) return

    if (installed || isAppInstalled()) {
      setInstalled(true)
      setState('installed')
      showPremiumToast({
        tone: 'success',
        title: isRtl ? 'التطبيق مثبت بالفعل' : 'Already installed',
        description: isRtl
          ? 'يمكنك فتح Kipu من اختصار سطح المكتب أو قائمة التطبيقات.'
          : 'Open Kipu from your desktop shortcut or app list.',
      })
      return
    }

    const promptEvent = deferred ?? getDeferredInstallPrompt()
    if (promptEvent) {
      setBusy(true)
      try {
        await promptEvent.prompt()
        const choice = await promptEvent.userChoice
        clearDeferredInstallPrompt()
        setDeferred(null)
        if (choice.outcome === 'accepted') {
          setInstalled(true)
          setState('installed')
          showPremiumToast({
            tone: 'success',
            title: isRtl ? 'تم التثبيت بنجاح' : 'Installed successfully',
            description: isRtl ? 'سيظهر التطبيق في قائمة التطبيقات.' : 'The app will appear in your app list.',
          })
        } else {
          setState('pending')
        }
      } catch {
        showPremiumToast({
          tone: 'warning',
          title: isRtl ? 'تعذّر فتح نافذة التثبيت' : 'Install prompt failed',
          description: isRtl
            ? 'من قائمة Chrome (⋮) اختر «تثبيت التطبيق» أو Install Kipu.'
            : 'Use the browser menu (⋮) → Install app / Install Kipu.',
        })
      } finally {
        setBusy(false)
      }
      return
    }

    const latest = await resolveInstallState()
    setState(latest)

    if (latest === 'installed') {
      setInstalled(true)
      showPremiumToast({
        tone: 'success',
        title: isRtl ? 'التطبيق مثبت بالفعل' : 'Already installed',
        description: isRtl
          ? 'افتح Kipu من اختصار سطح المكتب أو قائمة التطبيقات.'
          : 'Open Kipu from your desktop shortcut or app list.',
      })
      return
    }

    if (latest === 'ios') {
      showPremiumToast({
        tone: 'info',
        title: isRtl ? 'تثبيت على iPhone / iPad' : 'Install on iPhone / iPad',
        description: isRtl
          ? 'اضغط مشاركة (□↑) ثم «إضافة إلى الشاشة الرئيسية».'
          : 'Tap Share (□↑) then Add to Home Screen.',
      })
      return
    }

    if (latest === 'unsupported') {
      showPremiumToast({
        tone: 'info',
        title: isRtl ? 'استخدم Chrome أو Edge' : 'Use Chrome or Edge',
        description: isRtl
          ? 'للتثبيت كتطبيق، افتح الموقع في Chrome أو Edge على الكمبيوتر، ثم من القائمة اختر «تثبيت التطبيق».'
          : 'Open this site in Chrome or Edge on desktop, then choose Install app from the menu.',
      })
      return
    }

    // pending / ready-without-event / unavailable — Chrome menu still often works
    showPremiumToast({
      tone: 'info',
      title: isRtl ? 'ثبّت من قائمة المتصفح' : 'Install from browser menu',
      description: isRtl
        ? 'إن لم تظهر نافذة التثبيت تلقائياً: افتح قائمة Chrome/Edge (⋮) ← «تثبيت التطبيق» أو Install Kipu. تأكد أنك على HTTPS ولست داخل نافذة التطبيق مسبقاً.'
        : 'If no install dialog appears: open Chrome/Edge menu (⋮) → Install app. Use HTTPS and make sure you are not already inside the installed app window.',
    })
  }, [busy, deferred, installed, isRtl])

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'app-topbar-chip app-topbar-chip--install',
        installed && 'app-topbar-chip--installed',
        className,
      )}
      aria-label={label}
      title={title}
      aria-busy={busy || undefined}
      data-installed={installed ? 'true' : undefined}
      data-install-state={state}
      disabled={busy}
    >
      {installed ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
      <span>{label}</span>
    </button>
  )
}
