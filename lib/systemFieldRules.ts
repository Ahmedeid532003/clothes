/** System-wide input rules: editable auto codes, 14-digit IDs, 11-digit phones, faint zeros. */

const STYLE_ID = 'mahaly-system-field-rules';

const ID_LABEL = /رقم الهوية|الرقم القومي|رقم قومى|national\s*id|id number|بطاقة شخصية|بطاقه شخصيه/i;
const PHONE_LABEL = /هاتف|تليفون|تلفون|جوال|موبايل|واتس|phone|mobile|whatsapp/i;
const SEARCH_HINT = /بحث|search|فلتر|filter/i;
const AUTO_CODE = /سيتم التوليد|Auto-generated|يتولد تلقائياً/i;

function nearbyText(el: HTMLElement): string {
  const bits: string[] = [];
  const id = el.getAttribute('id');
  if (id) {
    const lab = document.querySelector(`label[for="${CSS.escape(id)}"]`);
    if (lab?.textContent) bits.push(lab.textContent);
  }
  const wrap = el.closest('label, .space-y-1\\.5, .space-y-1, .emp-reg-field, div');
  const label = wrap?.querySelector('label, span');
  if (label?.textContent) bits.push(label.textContent);
  bits.push(el.getAttribute('placeholder') || '');
  bits.push(el.getAttribute('name') || '');
  bits.push(el.getAttribute('aria-label') || '');
  return bits.join(' ');
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, '');
}

function isSearchField(el: HTMLInputElement) {
  return SEARCH_HINT.test(nearbyText(el)) || el.type === 'search';
}

function classify(el: HTMLInputElement): 'id' | 'phone' | null {
  if (el.disabled && !AUTO_CODE.test(el.placeholder || '')) return null;
  if (isSearchField(el)) return null;
  const text = nearbyText(el);
  if (ID_LABEL.test(text)) {
    const scope = el.closest('form, .fixed, [role="dialog"]') || document;
    const typeText = Array.from(scope.querySelectorAll('select'))
      .map((sel) => (sel as HTMLSelectElement).selectedOptions?.[0]?.textContent || (sel as HTMLSelectElement).value || '')
      .join(' ');
    if (/جواز|passport/i.test(typeText)) return null;
    return 'id';
  }
  if (PHONE_LABEL.test(text)) return 'phone';
  return null;
}

function setNativeValue(el: HTMLInputElement, value: string) {
  const proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  proto?.set?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    input.mahaly-blank-zero,
    input.mahaly-blank-zero:read-only {
      color: #d1d5db !important;
      -webkit-text-fill-color: #d1d5db !important;
    }
    input.mahaly-blank-zero:focus {
      color: inherit !important;
      -webkit-text-fill-color: currentColor !important;
    }
    input::placeholder { color: #d1d5db; opacity: 1; }
    .mahaly-entry-view-lock input,
    .mahaly-entry-view-lock textarea,
    .mahaly-entry-view-lock select,
    .mahaly-entry-view-lock button,
    .mahaly-entry-view-lock [role="button"],
    .mahaly-entry-view-lock a {
      pointer-events: none !important;
    }
    .mahaly-entry-view-actions,
    .mahaly-entry-view-actions button {
      pointer-events: auto !important;
    }
  `;
  document.head.appendChild(style);
}

const CODE_HINT = /كود|باركود|barcode|sku|code/i;
const ZERO_HINT = /سعر|كمية|راتب|مرتب|مبلغ|خصم|عمولة|هامش|ضريبة|price|qty|quantity|amount|salary|rate|cost|margin|total|قيمة/i;

function unlockAutoCode(el: HTMLInputElement) {
  if (isInsideViewDialog(el)) return;
  const text = nearbyText(el);
  const autoish =
    AUTO_CODE.test(el.placeholder || '') ||
    (el.disabled && CODE_HINT.test(text));
  if (!autoish) return;
  if (el.readOnly) el.readOnly = false;
  if (el.disabled) el.disabled = false;
  el.classList.remove('cursor-not-allowed');
  if (!el.placeholder || AUTO_CODE.test(el.placeholder)) {
    el.placeholder = document.documentElement.lang === 'en' ? 'Auto-generated, editable' : 'يتولد تلقائياً ويمكن تعديله';
  }
}

function paintZero(el: HTMLInputElement) {
  if (isSearchField(el) || classify(el)) return;
  const raw = String(el.value ?? '').trim();
  const isZero = raw === '0' || raw === '0.0' || raw === '0.00' || raw === '0.000';
  const numeric =
    isZero ||
    el.type === 'number' ||
    el.inputMode === 'decimal' ||
    el.inputMode === 'numeric' ||
    ZERO_HINT.test(nearbyText(el));
  if (!numeric) return;
  if (isZero && document.activeElement !== el) {
    if (!el.placeholder) el.placeholder = '0';
    el.classList.add('mahaly-blank-zero');
  } else {
    el.classList.remove('mahaly-blank-zero');
  }
}

function constrain(el: HTMLInputElement) {
  unlockAutoCode(el);
  const kind = classify(el);
  if (kind === 'id') {
    el.maxLength = 14;
    el.inputMode = 'numeric';
    const next = digitsOnly(el.value).slice(0, 14);
    if (el.value && el.value !== next) setNativeValue(el, next);
  } else if (kind === 'phone') {
    el.maxLength = 11;
    el.inputMode = 'numeric';
    const next = digitsOnly(el.value).slice(0, 11);
    if (el.value && el.value !== next) setNativeValue(el, next);
  }
  paintZero(el);
}

function isViewHeading(text: string) {
  return /عرض بيانات|تفاصيل الموظف|View Customer|View Supplier|View .*Details|Employee Details/i.test(text);
}

function lockViewDialogs() {
  const locked = new Set<HTMLElement>();
  document.querySelectorAll('h2, h3').forEach((heading) => {
    if (!isViewHeading(heading.textContent || '')) return;
    const dialog = (heading.closest('.fixed') as HTMLElement | null) || (heading.parentElement as HTMLElement | null);
    if (!dialog) return;
    dialog.querySelectorAll('input, textarea, select').forEach((node) => {
      const el = node as HTMLInputElement;
      locked.add(el);
      if (!el.dataset.mahalyViewLock) {
        el.dataset.mahalyViewLock = '1';
        el.dataset.mahalyPrevReadonly = el.readOnly ? '1' : '0';
        el.dataset.mahalyPrevDisabled = el.disabled ? '1' : '0';
      }
      el.readOnly = true;
      if (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio' || el.type === 'file') {
        el.disabled = true;
      }
    });
  });
  document.querySelectorAll('[data-mahaly-view-lock="1"]').forEach((node) => {
    const el = node as HTMLInputElement;
    if (locked.has(el)) return;
    el.readOnly = el.dataset.mahalyPrevReadonly === '1';
    el.disabled = el.dataset.mahalyPrevDisabled === '1';
    delete el.dataset.mahalyViewLock;
    delete el.dataset.mahalyPrevReadonly;
    delete el.dataset.mahalyPrevDisabled;
  });
}

function isInsideViewDialog(el: HTMLElement) {
  const dialog = el.closest('.fixed') as HTMLElement | null;
  if (!dialog) return false;
  const heading = dialog.querySelector('h2, h3');
  return !!heading && isViewHeading(heading.textContent || '');
}

function scan(root: ParentNode = document) {
  root.querySelectorAll('input').forEach((node) => constrain(node as HTMLInputElement));
  lockViewDialogs();
}

function validateForm(form: HTMLFormElement | Document): string | null {
  const inputs = Array.from(form.querySelectorAll('input')) as HTMLInputElement[];
  const ar = document.documentElement.dir === 'rtl' || document.documentElement.lang === 'ar';
  for (const el of inputs) {
    if (el.disabled || isSearchField(el)) continue;
    const kind = classify(el);
    const digits = digitsOnly(el.value);
    if (kind === 'id' && digits && digits.length !== 14 && !/جواز|passport/i.test(nearbyText(el))) {
      return ar ? 'رقم الهوية لازم يكون 14 رقم.' : 'National ID must be 14 digits.';
    }
    if (kind === 'phone' && digits && digits.length !== 11) {
      return ar ? 'رقم الهاتف لازم يكون 11 رقم.' : 'Phone number must be 11 digits.';
    }
  }
  return null;
}

function toast(message: string) {
  try {
    window.dispatchEvent(
      new CustomEvent('mahaly:toast', {
        detail: { title: message, description: message, tone: 'error' },
      }),
    );
  } catch {
    /* ignore */
  }
  window.alert(message);
}

let installed = false;

export function installSystemFieldRules() {
  if (typeof window === 'undefined' || installed) return;
  installed = true;
  ensureStyles();

  const onInput = (ev: Event) => {
    const el = ev.target;
    if (el instanceof HTMLInputElement) constrain(el);
  };
  const onFocus = (ev: Event) => {
    const el = ev.target;
    if (!(el instanceof HTMLInputElement)) return;
    if (el.classList.contains('mahaly-blank-zero')) {
      el.classList.remove('mahaly-blank-zero');
      el.select();
    }
  };
  const onSubmit = (ev: Event) => {
    const form = ev.target;
    if (!(form instanceof HTMLFormElement)) return;
    const err = validateForm(form);
    if (!err) return;
    ev.preventDefault();
    ev.stopPropagation();
    toast(err);
  };
  const onClick = (ev: Event) => {
    const btn = (ev.target as HTMLElement | null)?.closest('button, [type="submit"]');
    if (!btn) return;
    const label = (btn.textContent || '').trim();
    if (!/حفظ|تسجيل|اعتماد|Save|Update|تحديث/i.test(label)) return;
    const scope = (btn.closest('form, [role="dialog"], .fixed') as HTMLElement | null) || document;
    const err = validateForm(scope as HTMLFormElement);
    if (!err) return;
    ev.preventDefault();
    ev.stopPropagation();
    toast(err);
  };

  document.addEventListener('input', onInput, true);
  document.addEventListener('focusin', onFocus, true);
  document.addEventListener('submit', onSubmit, true);
  document.addEventListener('click', onClick, true);

  const observer = new MutationObserver(() => scan());
  observer.observe(document.documentElement, { childList: true, subtree: true });
  scan();
  window.setInterval(() => scan(), 800);
}
