// A short-lived, per-tab backup used only for the Google sign-in round trip.
const key = 'cep-rncnp-auth-return:v1';
const maxAge = 15 * 60 * 1000;
const controls = 'input:not([type="password"]):not([type="file"]):not([type="hidden"]),textarea,select,[contenteditable="true"]';
function selectorFor(element) {
  const parts = [];
  for (let node = element; node && node !== document.body; node = node.parentElement) {
    if (node.id) { parts.unshift('#' + CSS.escape(node.id)); return parts.join(' > '); }
    parts.unshift(node.tagName.toLowerCase() + ':nth-child(' + ([...node.parentElement.children].indexOf(node) + 1) + ')');
  }
  return parts.length ? 'body > ' + parts.join(' > ') : '';
}
export function saveAuthReturnDraft(extra = {}) {
  const fields = [...document.querySelectorAll(controls)].map(element => ({
    selector: selectorFor(element),
    value: element.value,
    checked: element.matches('input[type="checkbox"],input[type="radio"]') ? element.checked : undefined,
    html: element.isContentEditable ? element.innerHTML : undefined
  })).filter(field => field.selector);
  const record = { version:1, savedAt:Date.now(), fields, extra,
    scroll: { x:scrollX, y:scrollY, main:document.querySelector('.main')?.scrollTop || 0 } };
  const text = JSON.stringify(record);
  if (text.length > 1000000) throw new Error('The form is too large for a temporary sign-in backup.');
  sessionStorage.setItem(key, text);
}
export function takeAuthReturnDraft() {
  try {
    const text = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    if (!text) return null;
    const record = JSON.parse(text);
    const age = Date.now() - record.savedAt;
    return record.version === 1 && Number.isFinite(age) && age >= 0 && age <= maxAge && Array.isArray(record.fields)
      ? record : null;
  } catch { return null; }
}
export function restoreAuthReturnDraft(record) {
  if (!record) return;
  for (const field of record.fields) {
    let element;
    try { element = document.querySelector(field.selector); } catch { continue; }
    if (!element?.matches(controls)) continue;
    if (element.isContentEditable && typeof field.html === 'string') {
      window.CEPSecurity.setHTML(element, field.html);
    } else if (typeof field.value === 'string') element.value = field.value;
    if (typeof field.checked === 'boolean' && 'checked' in element) element.checked = field.checked;
    if (element.tagName === 'SELECT' || typeof field.checked === 'boolean') element.dispatchEvent(new Event('change', { bubbles:true }));
    element.dispatchEvent(new Event('input', { bubbles:true }));
  }
  requestAnimationFrame(() => {
    const main = document.querySelector('.main');
    if (main) main.scrollTop = Number(record.scroll?.main) || 0;
    window.scrollTo(Number(record.scroll?.x) || 0, Number(record.scroll?.y) || 0);
  });
}
