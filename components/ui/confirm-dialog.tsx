import { useEffect, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

export type ConfirmTone = 'danger' | 'warning' | 'info';

export type ConfirmRequest = {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
  isAr?: boolean;
};

type ConfirmState = ConfirmRequest & {
  id: string;
  resolve: (value: boolean) => void;
};

declare global {
  interface WindowEventMap {
    'mahaly:confirm': CustomEvent<ConfirmRequest & { resolve: (value: boolean) => void }>;
  }
}

function detectArabic(text: string) {
  return /[\u0600-\u06FF]/.test(text);
}

/** Promise-based confirm dialog (styled). Prefer this over window.confirm. */
export function confirmAction(request: ConfirmRequest): Promise<boolean> {
  return new Promise((resolve) => {
    window.dispatchEvent(
      new CustomEvent('mahaly:confirm', {
        detail: { ...request, resolve },
      }),
    );
  });
}

/** Delete-focused confirm with Kipu styling. */
export function confirmDelete(
  message?: string,
  options?: Omit<ConfirmRequest, 'message'>,
): Promise<boolean> {
  const isAr = options?.isAr ?? detectArabic(message || '');
  return confirmAction({
    tone: 'danger',
    isAr,
    title: options?.title ?? (isAr ? 'تأكيد الحذف' : 'Confirm delete'),
    message:
      message ||
      (isAr
        ? 'هل أنت متأكد من حذف هذه البيانات؟ لا يمكن التراجع عن هذا الإجراء.'
        : 'Are you sure you want to delete this data? This action cannot be undone.'),
    confirmLabel: options?.confirmLabel ?? (isAr ? 'نعم، حذف' : 'Yes, delete'),
    cancelLabel: options?.cancelLabel ?? (isAr ? 'لا، إلغاء' : 'No, cancel'),
    ...options,
  });
}

const STYLE_ID = 'mahaly-confirm-dialog-styles';

function ensureConfirmStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
.mahaly-confirm-overlay{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:1rem;background:rgba(15,23,42,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.mahaly-confirm-dialog{position:relative;width:min(100%,26rem);border-radius:1.25rem;background:#fff;border:1px solid #e2e8f0;box-shadow:0 24px 60px rgba(15,23,42,.22);padding:1.5rem 1.35rem 1.25rem;text-align:center;font-family:Cairo,Tajawal,"Segoe UI",sans-serif}
.mahaly-confirm-close{position:absolute;top:.75rem;inset-inline-end:.75rem;display:inline-flex;align-items:center;justify-content:center;width:2rem;height:2rem;border-radius:.65rem;border:1px solid #e2e8f0;background:#f8fafc;color:#64748b;cursor:pointer}
.mahaly-confirm-icon{width:3.25rem;height:3.25rem;margin:0 auto .85rem;border-radius:1rem;display:flex;align-items:center;justify-content:center}
.mahaly-confirm-danger .mahaly-confirm-icon{background:linear-gradient(145deg,#fff1f2,#ffe4e6);color:#e11d48}
.mahaly-confirm-warning .mahaly-confirm-icon{background:linear-gradient(145deg,#fff7ed,#ffedd5);color:#ea580c}
.mahaly-confirm-info .mahaly-confirm-icon{background:linear-gradient(145deg,#eff6ff,#dbeafe);color:#2563eb}
.mahaly-confirm-title{margin:0 0 .4rem;font-size:1.05rem;font-weight:800;color:#0f172a}
.mahaly-confirm-message{margin:0 auto 1.25rem;max-width:22rem;font-size:.9rem;line-height:1.55;color:#475569;font-weight:600}
.mahaly-confirm-actions{display:flex;gap:.65rem}
.mahaly-confirm-btn{flex:1;min-height:2.65rem;border-radius:.85rem;font-size:.9rem;font-weight:800;cursor:pointer;font-family:inherit}
.mahaly-confirm-btn-cancel{border:1px solid #e2e8f0;background:#fff;color:#334155}
.mahaly-confirm-btn-confirm{border:0;color:#fff;background:linear-gradient(135deg,#f06424 0%,#e11d48 100%);box-shadow:0 10px 22px rgba(234,88,12,.28)}
`;
  document.head.appendChild(style);
}

export function ConfirmDialogHost() {
  const [active, setActive] = useState<ConfirmState | null>(null);

  useEffect(() => {
    ensureConfirmStyles();
    const onConfirm = (event: WindowEventMap['mahaly:confirm']) => {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      setActive({
        id,
        title: event.detail.title,
        message: event.detail.message,
        confirmLabel: event.detail.confirmLabel,
        cancelLabel: event.detail.cancelLabel,
        tone: event.detail.tone ?? 'danger',
        isAr: event.detail.isAr ?? detectArabic(event.detail.message),
        resolve: event.detail.resolve,
      });
    };
    window.addEventListener('mahaly:confirm', onConfirm);
    return () => window.removeEventListener('mahaly:confirm', onConfirm);
  }, []);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        active.resolve(false);
        setActive(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  if (!active) return null;

  const isAr = active.isAr ?? true;
  const tone = active.tone ?? 'danger';
  const title =
    active.title ||
    (tone === 'danger'
      ? isAr
        ? 'تأكيد الحذف'
        : 'Confirm delete'
      : isAr
        ? 'تأكيد العملية'
        : 'Confirm action');
  const confirmLabel =
    active.confirmLabel || (tone === 'danger' ? (isAr ? 'نعم، حذف' : 'Yes, delete') : isAr ? 'نعم' : 'Yes');
  const cancelLabel = active.cancelLabel || (isAr ? 'لا، إلغاء' : 'No, cancel');

  const close = (value: boolean) => {
    active.resolve(value);
    setActive(null);
  };

  return (
    <div
      className="mahaly-confirm-overlay"
      role="presentation"
      onClick={() => close(false)}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div
        className={`mahaly-confirm-dialog mahaly-confirm-${tone}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="mahaly-confirm-title"
        aria-describedby="mahaly-confirm-desc"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="mahaly-confirm-close"
          aria-label={isAr ? 'إغلاق' : 'Close'}
          onClick={() => close(false)}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mahaly-confirm-icon" aria-hidden>
          {tone === 'danger' ? <Trash2 className="h-6 w-6" /> : <AlertTriangle className="h-6 w-6" />}
        </div>

        <h2 id="mahaly-confirm-title" className="mahaly-confirm-title">
          {title}
        </h2>
        <p id="mahaly-confirm-desc" className="mahaly-confirm-message">
          {active.message}
        </p>

        <div className="mahaly-confirm-actions">
          <button type="button" className="mahaly-confirm-btn mahaly-confirm-btn-cancel" onClick={() => close(false)}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className="mahaly-confirm-btn mahaly-confirm-btn-confirm"
            autoFocus
            onClick={() => close(true)}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
