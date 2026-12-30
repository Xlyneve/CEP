(() => {
  const sections = new Map([
    ['notes.html', 'Notes'],
    ['info.html', 'Info'],
    ['recalls.html', 'Recalls'],
    ['pn.html', 'Nurse Notes'],
    ['explain.html', 'Templates']
  ]);
  const dialog = document.createElement('dialog');
  dialog.id = 'homeQuickNote';
  dialog.setAttribute('aria-labelledby', 'quickNoteHeading');
  dialog.innerHTML = `
    <form>
      <h2 id="quickNoteHeading"></h2>
      <label>Title<input name="title" maxlength="160" autocomplete="off"></label>
      <label>Note<textarea name="body" required rows="6" maxlength="30000"></textarea></label>
      <p role="alert"></p>
      <footer>
        <button type="button">Cancel</button>
        <button type="submit">Save &amp; pin</button>
      </footer>
    </form>`;
  const style = document.createElement('style');
  style.textContent = `
    #homeQuickNote {
      width: min(440px, 92vw); border: 1px solid var(--quick-edge,#ddd);
      background: var(--clinical-panel,#fff); color: var(--theme-ink,#292532);
      border-radius: 20px; padding: 22px; box-shadow: 0 14px 56px #18203044;
    }
    #homeQuickNote::backdrop { background: #17203355; }
    #homeQuickNote h2 { margin: 0 0 16px; font-size: 1.15rem; }
    #homeQuickNote label { display: block; margin-top: 12px; font-weight: 600; }
    #homeQuickNote input, #homeQuickNote textarea {
      display: block; width: 100%; box-sizing: border-box; margin-top: 6px;
      background: var(--quick-field,#fff); color: inherit; font: inherit; font-weight: 400;
      padding: 10px; border-radius: 10px; border: 1px solid var(--quick-edge,#bbb);
    }
    #homeQuickNote textarea { resize: vertical; max-height: 45dvh; }
    #homeQuickNote footer { display: flex; justify-content: flex-end; gap: 10px; }
    #homeQuickNote button { padding: 10px 16px; border-radius: 10px; cursor: pointer; }
    #homeQuickNote button[type=submit] { background: #57438c; color: white; border: 0; }
    #homeQuickNote [role=alert] { color: #a52743; }
  `;
  document.head.append(style);
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const title = form.elements.title;
  const body = form.elements.body;
  const status = form.querySelector('[role=alert]');
  const save = form.querySelector('[type=submit]');
  const cancel = form.querySelector('[type=button]');
  const drafts = new Map();
  let file;
  let timer;

  function targetFile(target) {
    const link = target.closest('a.card, a.circle');
    if (!link || link.origin !== location.origin) return;
    const name = link.pathname.split('/').pop().toLowerCase();
    return sections.has(name) ? name : undefined;
  }

  function open(name) {
    if (dialog.open || document.querySelector('dialog[open]')) return;
    file = name;
    const draft = drafts.get(file);
    title.value = draft?.title || '';
    body.value = draft?.body || '';
    title.parentElement.hidden = file === 'notes.html';
    title.required = file === 'info.html';
    status.textContent = '';
    dialog.querySelector('h2').textContent = 'Pin a note · ' + sections.get(file);
    dialog.showModal();
    (title.required && !title.value ? title : body).focus();
  }

  function stopHover() {
    clearTimeout(timer);
    timer = undefined;
  }
  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse' || event.buttons || dialog.open) return;
    const file = targetFile(event.target);
    if (!file || event.target.closest('a').contains(event.relatedTarget)) return;
    stopHover();
    const link = event.target.closest('a');
    timer = setTimeout(() => {
      if (link.isConnected && link.matches(':hover') && document.hasFocus()) open(file);
    }, 2000);
  });
  document.addEventListener('pointerout', event => {
    const link = event.target.closest('a');
    if (link && !link.contains(event.relatedTarget)) stopHover();
  });
  document.addEventListener('pointerdown', stopHover, true);
  document.addEventListener('scroll', stopHover, true);
  window.addEventListener('blur', stopHover);
  document.addEventListener('keydown', event => {
    stopHover();
    if (event.key !== 'Enter' || !event.shiftKey || dialog.open) return;
    const file = targetFile(event.target);
    if (!file) return;
    event.preventDefault();
    open(file);
  });

  cancel.onclick = () => dialog.close();
  dialog.addEventListener('cancel', event => {
    if (save.disabled) event.preventDefault();
  });
  dialog.addEventListener('close', () => {
    if (body.value || title.value) drafts.set(file, {title:title.value, body:body.value});
    else drafts.delete(file);
    form.reset();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (save.disabled) return;
    const text = body.value.trim();
    const heading = title.value.trim();
    if (!text || (title.required && !heading)) {
      status.textContent = !text ? 'Enter a note.' : 'Enter a title.';
      return;
    }
    const pins = window.CEPHomeCardPins;
    if (!pins?.createPinnedNote) {
      status.textContent = 'Home pins are loading. Try again in a moment.';
      return;
    }
    save.disabled = cancel.disabled = title.disabled = body.disabled = true;
    status.textContent = 'Saving…';
    try {
      await pins.createPinnedNote(file, file === 'notes.html' ? '' : heading || 'Untitled', text);
      form.reset();
      dialog.close();
    } catch {
      status.textContent = 'Could not save. Check your connection and try again.';
    } finally {
      save.disabled = cancel.disabled = title.disabled = body.disabled = false;
    }
  });
})();
