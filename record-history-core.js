const allowed = {
  'nurse-prescribing-notes': ['medications','personalNotes'],
  'cepx-f9d2a': ['notebookNotes','nurseNotes','informationNotes','practiceNNotes','explainNotes','recallNotes','vaccines','calendar','todos',
    'abdominisNotes','ecgNotes','footlegNotes','faceNotes','handNotes','upperArmNotes','spineNotes','urgentCareNotes']
};

function equal(a,b) {
  if (Object.is(a,b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || a.constructor !== b.constructor) return false;
  if (typeof a.isEqual === 'function') return a.isEqual(b);
  return Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every(key => Object.hasOwn(b,key) && equal(a[key],b[key]));
}

export function historyFor(sdk, db, names, dirty = () => false, mount = document.body) {
  const { collection, doc, getDocs, query, orderBy, limit, startAfter, runTransaction, serverTimestamp } = sdk;
  const project = db.app.options.projectId;
  if (!names.every(name => allowed[project]?.includes(name))) throw Error('Unexpected database for history.');
  const history = collection(db, 'versions_' + names[0]);
  const prescribing = project === 'nurse-prescribing-notes';
  let pending = 0;
  const busy = () => pending > 0 || dirty() || (!prescribing && hasDraft());
  function hasDraft() {
    if (document.querySelector('.note-card .note-text[contenteditable=true],.note-card.editing,.note-card.editing-note,.note-card.is-editing,.vaccine-card.editing-card,.pn-edit-overlay:not([hidden]),.cep-note-overlay [contenteditable="true"]')) return true;
    return [...document.querySelectorAll('#noteInputContainer #note,#noteTitle,#noteText,#noteUrl,#nurseTitle,#nurseNote,#nurseURL,#newTodo,textarea[data-last-saved-text]')]
      .some(field => field.dataset.lastSavedText !== undefined
        ? field.value !== field.dataset.lastSavedText
        : Boolean((field.value ?? field.textContent).trim()));
  }
  if (!prescribing) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = new URL('./mobile-records.css?v=1', import.meta.url).href;
    document.head.append(style);
  }
  window.addEventListener('beforeunload', event => {
    if (busy()) { event.preventDefault(); event.returnValue = ''; }
  });
  // On phones the browser may skip beforeunload. Intercept actions we control
  // before sign-out or an editor cancel has already discarded the draft.
  document.addEventListener('click', event => {
    const target = event.target.closest?.('.cep-sign-out-light,.cep-note-close,.cep-note-cancel,#cancelAddNote');
    if (!target || !busy()) return;
    if (pending || !confirm('Discard unsaved edits and continue?')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (pending) alert('A save is still in progress.');
    }
  },true);

  function check(ref) {
    if (ref.firestore !== db || ref.path.split('/').length !== 2 || !names.includes(ref.parent.id))
      throw Error('Wrong database or record.');
    if (prescribing && !['medications/medTable','personalNotes/notesPanel'].includes(ref.path))
      throw Error('Unknown NPress record.');
  }

  // Keep five slots per record. The previous data and the change commit together.
  function archive(tx, ref, old, day, action) {
    const key = day ? 'historyDay' + day : 'historyRevision';
    const revision = (Number(old?.[key]) || 0) + 1;
    const payload = day ? old?.[day] : old;
    if (payload !== undefined) {
      const slot = [ref.parent.id, ref.id, day || '', revision % 5].join('_');
      tx.set(doc(history,slot), {
        path:ref.path, day, payload, action, revision, savedAt:serverTimestamp()
      });
    }
    return { [key]:revision };
  }

  async function change(ref, patch, options = {}) {
    check(ref);
    const day = options.day ? String(options.day) : '';
    if (day && (ref.parent.id !== 'calendar' || !/^([1-9]|[12]\d|3[01])$/.test(day))) throw Error('Invalid day');
    const unchanged = old => patch && old && Object.keys(patch).every(key => equal(old[key],patch[key]));
    if (options.base && unchanged(options.base.data())) return options.base;
    pending++;
    try {
      const next = await runTransaction(db, async tx => {
        const current = await tx.get(ref);
        const old = current.data();
        if (options.base && !equal(old,options.base.data())) throw Error('Changed on another device. Keep this page open and copy your edits before reloading.');
        if (unchanged(old) || (!old && !patch)) return old;
        if (!old && !options.create) throw Error('Record no longer exists.');
        const revision = archive(tx,ref,old,day,patch ? 'Edit' : 'Deletion');
        if (!patch) tx.delete(ref);
        else if (old) tx.update(ref,{...patch,...revision});
        else tx.set(ref,{...patch,...revision});
        return patch ? {...old,...patch,...revision} : undefined;
      });
      return {data:()=>next};
    } finally { pending--; }
  }

  async function restore(entry) {
    if (busy()) return alert('Save or cancel your edits before restoring.');
    const {path,day,payload,revision} = entry.data();
    const ref = doc(db,path);
    check(ref);
    if (ref.parent.id === 'calendar' ? !/^([1-9]|[12]\d|3[01])$/.test(day) : day !== '') throw Error('Invalid version');
    if (!confirm('Restore ' + describe(entry.data()) + '? This replaces the ' +
        (day ? 'day note' : prescribing ? 'entire list' : 'current record') + ' and reloads this page.')) return;
    pending++;
    try {
      await runTransaction(db,async tx=>{
        const [backup,current] = await Promise.all([tx.get(entry.ref),tx.get(ref)]);
        if (!equal(backup.data(),entry.data())) throw Error('History changed. Reopen History.');
        const old = current.data();
        const cursor = old ? archive(tx,ref,old,day,'Restore') : {historyRevision:revision};
        if (day) tx.set(ref,{[day]:payload,...cursor},{mergeFields:[day,'historyDay'+day]});
        else tx.set(ref,{...payload,...cursor});
      });
      if (!prescribing) window.invalidateCepSearchCache?.('main:'+ref.parent.id);
    } finally { pending--; }
    if (busy()) return alert('Restored. Reload when your edits are safe.');
    location.reload();
  }

  function describe({path,day,payload}) {
    if (day) return 'Calendar · '+path.split('/')[1]+'-'+day;
    if (prescribing) return payload.rows ? 'Medications · '+payload.rows.length : 'Personal notes · '+payload.notes.length;
    const text = payload.title || payload.name || payload.text || payload.note || path;
    return String(text).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,72);
  }

  const host = document.createElement('span');
  if (mount === document.body) host.style.cssText='position:fixed;bottom:max(9px,env(safe-area-inset-bottom));left:38px;z-index:900';
  host.hidden = document.documentElement.classList.contains('homecal-embed-today');
  mount.append(host);
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>
    :host{font:14px system-ui}
    button,dialog{color:var(--quick-ink,#353139);background:var(--clinical-panel,var(--quick-panel,#fffaf4));border:1px solid var(--clinical-edge,#aaa);border-radius:12px}
    button{font:600 14px system-ui;cursor:pointer;padding:9px 12px}
    button:hover{outline:1px solid currentColor}
    dialog{width:min(420px,82vw);max-height:75dvh;padding:20px;background:var(--cep-card-surface,var(--quick-panel,#fffaf4));backdrop-filter:blur(24px)}
    dialog::backdrop{background:#17121b77}
    header,section{display:flex;align-items:center;justify-content:space-between;gap:10px}
    header{font-size:19px} section{padding:12px 0;border-top:1px solid #8886;overflow-wrap:anywhere}
    small{display:block;margin-top:5px} p{line-height:1.45}
    </style><button id="open" type="button">History</button><dialog aria-label="Version history">
    <header><strong>Version history</strong><button id="close">Close</button></header>
    <p>Up to five previous versions per record, saved before changes. ${prescribing?'Restoring replaces the entire medication list or notes panel.':'Linked files and images are not backed up.'}</p>
    <div></div><p role="status"></p><button id="more" hidden>Older versions</button></dialog>`;
  const dialog = root.querySelector('dialog'), list = root.querySelector('div');
  const message = root.querySelector('[role=status]'), more = root.querySelector('#more');
  let last, sequence=0;
  async function load() {
    const ticket = ++sequence;
    message.textContent = 'Loading…';
    more.hidden = true;
    try {
      const page = await getDocs(query(history,orderBy('savedAt','desc'),...(last?[startAfter(last)]:[]),limit(5)));
      if (ticket !== sequence) return;
      for (const entry of page.docs) {
        last = entry;
        const item = document.createElement('section'), label = document.createElement('span');
        const stamp = document.createElement('small'), button = document.createElement('button');
        const data = entry.data();
        label.textContent = describe(data);
        stamp.textContent = data.savedAt.toDate().toLocaleString()+' · Before '+data.action.toLowerCase();
        label.append(stamp);
        button.textContent = 'Restore';
        button.onclick = async () => {
          button.disabled = true;
          try { await restore(entry); } catch(e) { message.textContent = e.message; }
          finally { button.disabled = false; }
        };
        item.append(label,button); list.append(item);
      }
      message.textContent = page.empty ? (last?'No older versions.':'No previous versions yet.') : '';
      more.hidden = page.size < 5;
    } catch(e) { message.textContent = e.message; }
  }
  root.querySelector('#open').onclick = () => {
    last = null; list.replaceChildren(); dialog.showModal(); load();
  };
  more.onclick = load;
  root.querySelector('#close').onclick = () => dialog.close();
  dialog.oncancel = e => { if (pending) e.preventDefault(); };
  return {change, busy};
}
