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
  const { collection, getDocs, query, limit, writeBatch, runTransaction } = sdk;
  const project = db.app.options.projectId;
  if (!names.every(name => allowed[project]?.includes(name))) throw Error('Unexpected database for history.');
  // Remove only this page's retired version collection. Never touch source records.
  const historyName = 'versions_' + names[0];
  const cleanupKey = 'cep-history-removed-v1:' + project + ':' + historyName;
  async function removeRetiredHistory() {
    try { if (sessionStorage.getItem(cleanupKey) === 'done') return; } catch {}
    for (let pageNumber = 0; pageNumber < 100; pageNumber++) {
      const page = await getDocs(query(collection(db, historyName), limit(100)));
      if (page.empty) {
        try { sessionStorage.setItem(cleanupKey, 'done'); } catch {}
        return;
      }
      const batch = writeBatch(db);
      for (const entry of page.docs) {
        if (entry.ref.firestore !== db || entry.ref.parent.id !== historyName || entry.ref.path.split('/').length !== 2)
          throw Error('Unexpected history record; cleanup stopped.');
        batch.delete(entry.ref);
      }
      await batch.commit();
    }
    throw Error('History cleanup limit reached. Reopen the page to continue.');
  }
  const cleanup = removeRetiredHistory().catch(error => {
    console.warn('Saved history could not be removed:', historyName, error.code || error.message);
  });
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
        if (!patch) tx.delete(ref);
        else if (old) tx.update(ref,patch);
        else tx.set(ref,patch);
        return patch ? {...old,...patch} : undefined;
      });
      return {data:()=>next};
    } finally { pending--; }
  }

  return {change, busy, cleanup};
}
