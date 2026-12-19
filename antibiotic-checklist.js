/* Checklist definitions and rules belong to templates; ticks belong to this encounter. */
(() => {
  const cleanText = value => typeof value === 'string' ? value.trim() : '';
  const newId = () => globalThis.crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const parseList = value => value.split(/\r?\n/).map(line => line.replace(/^\s*(?:\d+[.)]\s+|[-*•]\s+)/, '').trim()).filter(Boolean);
  function normalise(value) {
    const criteria = Array.isArray(value?.criteria) ? value.criteria.map(cleanText).filter(Boolean) : [];
    const used = new Set();
    const itemIds = criteria.map((_, index) => {
      let id = cleanText(value?.itemIds?.[index]);
      if (!id || used.has(id)) id = newId();
      used.add(id); return id;
    });
    return {
      enabled: criteria.length > 0,
      title: cleanText(value?.title) || 'Criteria list',
      outcome: cleanText(value?.outcome),
      guidance: cleanText(value?.guidance), criteria, itemIds,
      reviewNotes: cleanText(value?.reviewNotes), sourceUrl: cleanText(value?.sourceUrl),
      rule: {
        mode: ['count', 'all', 'custom'].includes(value?.rule?.mode) ? value.rule.mode : 'unset',
        minimum: value?.rule?.minimum == null ? 1 : Number.isInteger(value.rule.minimum) ? value.rule.minimum : 0,
        groups: Array.isArray(value?.rule?.groups) ? value.rule.groups.map(group => Array.isArray(group) ? [...new Set(group.map(cleanText))] : []) : []
      }
    };
  }
  function evaluate(definition, ticks) {
    const { criteria, itemIds, rule } = definition;
    if (!criteria.length || !definition.enabled || rule.mode === 'unset') return { valid: false, met: false };
    if (rule.mode === 'count') {
      const valid = Number.isInteger(rule.minimum) && rule.minimum >= 1 && rule.minimum <= criteria.length;
      return { valid, met: valid && itemIds.filter(id => ticks.has(id)).length >= rule.minimum };
    }
    if (rule.mode === 'all') return { valid: true, met: itemIds.every(id => ticks.has(id)) };
    const valid = rule.groups.length > 0 && rule.groups.every(group => group.length > 0 && group.every(id => itemIds.includes(id)));
    return { valid, met: valid && rule.groups.some(group => group.every(id => ticks.has(id))) };
  }
  const AOM_EXAMPLE = {
    enabled: true, title: 'AOM — antibiotic checklist',
    guidance: 'For uncomplicated AOM without discharge, offer regular analgesia as needed and reassess over 24–48 hours. Most cases resolve without antibiotics. Assess severity and risk factors at presentation; do not delay escalation for a systemically unwell child or suspected complication.',
    criteria: ['Age under 6 months', 'Age under 2 years with bilateral or severe infection', 'Tympanic membrane perforation or otorrhoea', 'Systemic symptoms, e.g. fever — assess overall severity', 'No improvement within 48 hours (review criterion)', 'Recurrent AOM: 3 or more episodes in 6 months, or 4 or more in 12 months'],
    reviewNotes: 'Review access to follow-up, including household circumstances and barriers to returning. Confirm local guidance when deciding whether immediate treatment or a delayed prescription is appropriate. Discharge/perforation needs its own assessment; this list is not limited to AOM without discharge.',
    sourceUrl: 'https://bpac.org.nz/antibiotics/guide.aspx'
  };
  function safeUrl(value) {
    try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; }
    catch { return ''; }
  }
  function mountList(root, { onDefinitionChange = () => {} } = {}) {
    let templateId, items = [], groups = [], ticks = new Set(), savedDefinition = normalise(null);
    root.innerHTML = `
      <div class="abx-top"><h3 class="abx-title">Criteria list</h3><button type="button" class="abx-configure" aria-expanded="false" aria-controls="abxEditor" hidden>Edit</button></div>
      <p class="abx-outcome hint" hidden></p>
      <div class="abx-editor" id="abxEditor" hidden>
        <label>Title<input data-abx-field="title" placeholder="Criteria list"></label>
        <label>What are these criteria for? (Outcome when met)<input data-abx-field="outcome" placeholder="e.g. Antibiotic rule met, Can give OCP"></label>
        <label>Your list — one item per line<textarea data-abx-field="criteria" rows="5"></textarea></label>
        <label>Completion rule (optional)<select data-abx-field="mode"><option value="unset">Checklist only (no rule)</option><option value="count">At least a number of ticks</option><option value="all">All items ticked</option><option value="custom">Specific items / combinations</option></select></label>
        <label class="abx-count">Number of ticks needed<input data-abx-field="minimum" type="number" min="1" step="1" value="1"></label>
        <div class="abx-custom" hidden><p class="hint">Each option is an alternative (OR). Within an option, all chosen items must be ticked together (AND). For one item alone, choose only that item.</p><div class="abx-groups"></div><button type="button" class="glass-btn abx-add-group">+ Add alternative</button></div>
        <details class="abx-extra"><summary>Optional notes / source</summary>
          <label>Guidance<textarea data-abx-field="guidance" rows="2"></textarea></label>
          <label>Follow-up notes<textarea data-abx-field="reviewNotes" rows="2"></textarea></label>
          <label>Source link<input data-abx-field="sourceUrl" type="url" placeholder="https://..."></label>
          <button type="button" class="glass-btn abx-example">Use AOM example</button>
        </details>
        <div class="abx-editor-actions"><button type="button" class="glass-btn abx-save">Save criteria list</button><button type="button" class="glass-btn abx-cancel">Cancel</button></div>
      </div>
      <p class="abx-empty hint">This list is empty. Select Edit to add criteria.</p>
      <div class="abx-assessment" hidden><div class="abx-criteria"></div>
        <p class="abx-status" role="status" aria-live="polite"></p>
        <p class="abx-rule-summary hint"></p>
        <details class="abx-notes"><summary>Notes / source</summary><p class="abx-guidance"></p><p class="abx-review"></p><a class="abx-source" target="_blank" rel="noopener noreferrer">Open source ↗</a></details>
        <button type="button" class="glass-btn abx-reset">Untick all</button>
      </div>`;
    const find = selector => root.querySelector(selector);
    const field = name => find(`[data-abx-field="${name}"]`);
    const getDraftDefinition = () => normalise({
      enabled: items.length > 0, title: field('title').value, outcome: field('outcome').value,
      criteria: items.map(item => item.text), itemIds: items.map(item => item.id),
      guidance: field('guidance').value, reviewNotes: field('reviewNotes').value, sourceUrl: field('sourceUrl').value,
      rule: { mode: field('mode').value, minimum: Number(field('minimum').value), groups }
    });
    const getDefinition = () => savedDefinition;
    function updateStatus() {
      const definition = getDraftDefinition(), result = evaluate(definition, ticks), status = find('.abx-status');
      const checkedCount = definition.itemIds.filter(id => ticks.has(id)).length;
      const progress = `${checkedCount} of ${definition.criteria.length} criteria checked.`;
      let message = definition.rule.mode === 'unset' ? progress : !result.valid ? 'Check your rule in Edit list / rule.' : result.met ? 'Your criteria rule is met.' : 'Your criteria rule is not met yet.';
      if (result.valid && definition.outcome) message = (result.met ? 'Criteria met: ' : 'Criteria not met for: ') + definition.outcome;
      status.textContent = message;
      status.classList.toggle('has-matches', result.met);
      status.dataset.met = String(result.met);
      const { rule } = definition;
      find('.abx-rule-summary').textContent = rule.mode === 'unset' ? 'No rule configured.' : !result.valid ? 'No result is inferred until the rule is valid.' : rule.mode === 'count' ? `Your rule: at least ${rule.minimum} tick${rule.minimum === 1 ? '' : 's'}.` : rule.mode === 'all' ? 'Your rule: all items.' : 'Your rule: ' + rule.groups.map(group => { const numbers = group.map(id => definition.itemIds.indexOf(id) + 1).join(' + '); return group.length > 1 ? '(' + numbers + ')' : numbers; }).join(' OR ');
    }
    function renderGroups() {
      find('.abx-count').hidden = field('mode').value !== 'count';
      find('.abx-custom').hidden = field('mode').value !== 'custom';
      const container = find('.abx-groups'); container.replaceChildren();
      groups.forEach((group, index) => {
        const box = document.createElement('fieldset'); box.className = 'abx-group';
        const legend = document.createElement('legend'); legend.textContent = `Option ${index + 1}`; box.appendChild(legend);
        items.forEach((item, itemIndex) => {
          const label = document.createElement('label'), checkbox = document.createElement('input'), text = document.createElement('span');
          checkbox.type = 'checkbox'; checkbox.checked = group.includes(item.id); checkbox.dataset.itemId = item.id;
          text.textContent = `${itemIndex + 1}. ${item.text}`;
          checkbox.addEventListener('change', () => {
            groups[index] = checkbox.checked ? [...group, item.id] : group.filter(id => id !== item.id);
            renderGroups(); updateStatus();
          });
          label.append(checkbox, text); box.appendChild(label);
        });
        if (group.some(id => !items.some(item => item.id === id))) {
          const warning = document.createElement('p'); warning.className = 'hint'; warning.textContent = 'An item in this option was changed or removed. Remove this option and choose its items again.'; box.appendChild(warning);
        }
        const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'glass-btn abx-remove-group'; remove.textContent = 'Remove option';
        remove.addEventListener('click', () => { groups.splice(index, 1); renderGroups(); updateStatus(); });
        box.appendChild(remove); container.appendChild(box);
      });
    }
    function renderAssessment() {
      const definition = getDraftDefinition();
      find('.abx-assessment').hidden = !definition.enabled;
      find('.abx-empty').hidden = definition.enabled;
      find('.abx-title').textContent = definition.title;
      const outcome = find('.abx-outcome');
      outcome.hidden = !definition.outcome;
      outcome.textContent = definition.outcome ? 'Outcome when met: ' + definition.outcome : '';
      find('.abx-guidance').textContent = definition.guidance;
      find('.abx-review').textContent = definition.reviewNotes;
      const source = find('.abx-source'), url = safeUrl(definition.sourceUrl);
      source.hidden = !url; source.removeAttribute('href'); if (url) source.href = url;
      find('.abx-notes').hidden = !definition.guidance && !definition.reviewNotes && !url;
      const criteria = find('.abx-criteria'); criteria.replaceChildren();
      items.forEach((item, index) => {
        const row = document.createElement('label'), checkbox = document.createElement('input'), text = document.createElement('span');
        row.className = 'abx-criterion'; checkbox.type = 'checkbox'; checkbox.checked = ticks.has(item.id);
        text.textContent = `${index + 1}. ${item.text}`; row.dataset.checked = String(checkbox.checked);
        checkbox.addEventListener('change', () => {
          if (checkbox.checked) ticks.add(item.id); else ticks.delete(item.id);
          row.dataset.checked = String(checkbox.checked); updateStatus();
        });
        row.append(checkbox, text); criteria.appendChild(row);
      });
      updateStatus();
    }
    function setDefinition(value) {
      const definition = normalise(value); ticks = new Set();
      savedDefinition = definition;
      items = definition.criteria.map((text, index) => ({ id: definition.itemIds[index], text })); groups = definition.rule.groups;
      for (const name of ['title', 'outcome', 'guidance', 'reviewNotes', 'sourceUrl']) field(name).value = definition[name];
      field('criteria').value = definition.criteria.join('\n'); field('mode').value = definition.rule.mode; field('minimum').value = definition.rule.minimum;
      renderGroups(); renderAssessment();
    }
    function closeEditor() { find('.abx-editor').hidden = true; find('.abx-configure').setAttribute('aria-expanded', 'false'); }
    find('.abx-configure').addEventListener('click', event => {
      const editor = find('.abx-editor');
      if (!editor.hidden) { setDefinition(savedDefinition); closeEditor(); return; }
      editor.hidden = false; event.currentTarget.setAttribute('aria-expanded', 'true');
    });
    find('.abx-save').addEventListener('click', () => {
      savedDefinition = getDraftDefinition(); closeEditor(); renderAssessment(); onDefinitionChange();
    });
    find('.abx-cancel').addEventListener('click', () => { setDefinition(savedDefinition); closeEditor(); });
    find('.abx-editor').addEventListener('input', event => {
      const name = event.target.dataset.abxField; if (!name) return;
      if (name === 'criteria') {
        // Match by text rather than position: reordering a list must not change a saved rule.
        const available = [...items];
        items = parseList(field('criteria').value).map(text => { const index = available.findIndex(item => item.text === text); return index < 0 ? { id: newId(), text } : available.splice(index, 1)[0]; });
        ticks = new Set([...ticks].filter(id => items.some(item => item.id === id)));
      }
      renderGroups(); renderAssessment();
    });
    find('.abx-add-group').addEventListener('click', () => { groups.push([]); renderGroups(); updateStatus(); });
    find('.abx-example').addEventListener('click', () => { const previous = savedDefinition; setDefinition(AOM_EXAMPLE); savedDefinition = previous; });
    find('.abx-reset').addEventListener('click', () => { ticks.clear(); renderAssessment(); });
    setDefinition(null);
    return { getDefinition, setTemplate(id, definition, force = false) { if (id === templateId && !force) return; templateId = id; setDefinition(definition); find('.abx-editor').hidden = true; find('.abx-configure').setAttribute('aria-expanded', 'false'); } };
  }
  // Store multiple definitions without sharing their rules or encounter ticks.
  function readPresentations(value) {
    const source = Array.isArray(value?.presentations) && value.presentations.length ? value.presentations : [{ checklist: value }];
    const used = new Set();
    return source.map(entry => {
      let id = cleanText(entry?.id);
      if (!id || used.has(id)) id = newId();
      used.add(id);
      return { id, checklist: normalise(entry?.checklist) };
    });
  }
  function mount(root, { onDefinitionChange = () => {} } = {}) {
    let templateId, presentations = [], activeId = null, controller = null;
    root.innerHTML = '<div class="abx-presentation-actions"><button type="button" class="abx-add-presentation" aria-label="Add criteria list" title="Add criteria list">+</button><button type="button" class="abx-edit-presentation" aria-label="Edit criteria list" title="Edit criteria list" hidden>✎</button></div><div class="abx-presentations"><label class="abx-presentation-picker">Criteria list<select aria-label="Choose criteria list"></select></label></div><p class="abx-choose hint">Choose a criteria list to review its items.</p><div class="abx-list"></div>';
    const addButton = root.querySelector('.abx-add-presentation');
    const editButton = root.querySelector('.abx-edit-presentation');
    const picker = root.querySelector('.abx-presentation-picker');
    const select = picker.querySelector('select');
    const panel = root.querySelector('.abx-list');
    function rememberCurrent() {
      const current = presentations.find(entry => entry.id === activeId);
      if (current && controller) current.checklist = controller.getDefinition();
    }
    function renderPicker() {
      picker.hidden = presentations.length < 2;
      select.replaceChildren();
      const placeholder = document.createElement('option'); placeholder.value = ''; placeholder.textContent = 'Choose criteria list…'; select.appendChild(placeholder);
      presentations.forEach((entry, index) => {
        const option = document.createElement('option'); option.value = entry.id;
        option.textContent = (index + 1) + '. ' + entry.checklist.title; select.appendChild(option);
      });
      select.value = activeId || '';
      root.querySelector('.abx-choose').hidden = !!activeId;
      editButton.hidden = !activeId;
      panel.hidden = !activeId;
    }
    function showPresentation(id, openEditor = false, revealEmpty = false) {
      rememberCurrent(); activeId = id || null; controller = null; panel.replaceChildren();
      const entry = presentations.find(candidate => candidate.id === activeId);
      if (entry) {
        controller = mountList(panel, { onDefinitionChange() { rememberCurrent(); renderPicker(); onDefinitionChange(); } });
        controller.setTemplate(entry.id, entry.checklist, true);
        const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'glass-btn abx-remove-presentation'; remove.textContent = 'Remove this criteria list';
        remove.addEventListener('click', () => {
          presentations = presentations.filter(candidate => candidate.id !== activeId);
          if (!presentations.length) presentations = readPresentations(null);
          activeId = null; controller = null;
          showPresentation(presentations.length === 1 ? presentations[0].id : null);
          onDefinitionChange();
        });
        panel.querySelector('.abx-editor').appendChild(remove);
        if (openEditor || (revealEmpty && !entry.checklist.criteria.length)) panel.querySelector('.abx-configure').click();
      }
      renderPicker();
    }
    select.addEventListener('change', () => showPresentation(select.value, false, true));
    editButton.addEventListener('click', () => panel.querySelector('.abx-configure')?.click());
    addButton.addEventListener('click', () => {
      rememberCurrent();
      let number = presentations.length + 1;
      while (presentations.some(entry => entry.checklist.title === 'Criteria list ' + number)) number++;
      const entry = { id: newId(), checklist: normalise({ enabled: true, title: 'Criteria list ' + number }) };
      presentations.push(entry); showPresentation(entry.id, true); onDefinitionChange();
    });
    function load(value) {
      presentations = readPresentations(value); activeId = null; controller = null;
      showPresentation(presentations.length === 1 ? presentations[0].id : null);
    }
    load(null);
    return {
      getDefinition() { rememberCurrent(); return { version: 2, presentations: presentations.map(entry => ({ id: entry.id, checklist: normalise(entry.checklist) })) }; },
      setTemplate(id, definition, force = false) { if (id === templateId && !force) return; templateId = id; load(definition); }
    };
  }
  window.CEPAntibioticChecklist = { mount, evaluate, normalise };

})();
