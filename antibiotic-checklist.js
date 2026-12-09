/* Definitions belong to templates; assessment responses stay in this encounter only. */
(() => {
  const AOM_EXAMPLE = {
    enabled: true,
    title: 'AOM — antibiotic considerations',
    guidance: 'For uncomplicated AOM without discharge, offer regular analgesia as needed and reassess over 24–48 hours. Most cases resolve without antibiotics. Assess severity and risk factors at presentation; do not delay escalation for a systemically unwell child or suspected complication.',
    criteria: [
      'Age under 6 months',
      'Age under 2 years with bilateral or severe infection',
      'Tympanic membrane perforation or otorrhoea',
      'Systemic symptoms, e.g. fever — assess overall severity',
      'No improvement within 48 hours (review criterion)',
      'Recurrent AOM: 3 or more episodes in 6 months, or 4 or more in 12 months'
    ],
    reviewNotes: 'Review access to follow-up, including household circumstances and barriers to returning. Confirm local guidance when deciding whether immediate treatment or a delayed prescription is appropriate. Discharge/perforation needs its own assessment; this list is not limited to AOM without discharge.',
    sourceUrl: 'https://bpac.org.nz/antibiotics/guide.aspx'
  };
  const cleanText = value => typeof value === 'string' ? value.trim() : '';
  const normalise = value => ({
    enabled: value?.enabled === true,
    title: cleanText(value?.title) || 'Antibiotic decision checklist',
    guidance: cleanText(value?.guidance),
    criteria: Array.isArray(value?.criteria) ? value.criteria.map(cleanText).filter(Boolean) : [],
    reviewNotes: cleanText(value?.reviewNotes),
    sourceUrl: cleanText(value?.sourceUrl)
  });
  function safeUrl(value) {
    try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; }
    catch { return ''; }
  }
  function mount(root, { onDefinitionChange = () => {} } = {}) {
    let templateId;
    let responses = [];
    root.innerHTML = `
      <div class="abx-top"><h3>Antibiotic decision checklist</h3><button type="button" class="glass-btn abx-configure" aria-expanded="false" aria-controls="abxEditor">Configure for this template</button></div>
      <div class="abx-editor" id="abxEditor" hidden>
        <p class="hint">Saved with this template using Save / Update. Patient answers are never saved as template defaults.</p>
        <label class="abx-enable"><input type="checkbox" data-abx-field="enabled"> Use an antibiotic checklist for this template</label>
        <label>Checklist title<input data-abx-field="title" placeholder="e.g. AOM — antibiotic considerations"></label>
        <label>Initial / supportive-care guidance<textarea data-abx-field="guidance" rows="3"></textarea></label>
        <label>Criteria — one per line<textarea data-abx-field="criteria" rows="6" placeholder="Add the criteria for this condition"></textarea></label>
        <label>Review / follow-up considerations<textarea data-abx-field="reviewNotes" rows="3"></textarea></label>
        <label>Guideline source link<input data-abx-field="sourceUrl" type="url" placeholder="https://..."></label>
        <button type="button" class="glass-btn abx-example">Use AOM example</button>
      </div>
      <p class="abx-empty hint">No antibiotic checklist configured for this template.</p>
      <div class="abx-assessment" hidden>
        <h4 class="abx-title"></h4><p class="abx-guidance"></p>
        <p class="hint">Mark each criterion present, absent, or leave it not assessed. This records findings, not an antibiotic recommendation.</p>
        <div class="abx-criteria"></div>
        <p class="abx-review"></p><a class="abx-source" target="_blank" rel="noopener noreferrer">Open guideline source ↗</a>
        <p class="abx-status" role="status" aria-live="polite"></p>
        <button type="button" class="glass-btn abx-reset">Reset patient answers</button>
      </div>`;
    const find = selector => root.querySelector(selector);
    const field = name => find(`[data-abx-field="${name}"]`);
    const getDefinition = () => normalise({
      enabled: field('enabled').checked,
      title: field('title').value,
      guidance: field('guidance').value,
      criteria: field('criteria').value.split(/\r?\n/).map(line => line.replace(/^\s*(?:\d+[.)]\s+|[-*•]\s+)/, '')),
      reviewNotes: field('reviewNotes').value,
      sourceUrl: field('sourceUrl').value
    });
    function updateStatus() {
      const present = responses.filter(value => value === 'present').length;
      const unknown = responses.filter(value => value === 'unknown').length;
      const status = find('.abx-status');
      if (!responses.length) status.textContent = 'Add criteria before assessing this checklist.';
      else if (unknown) status.textContent = `${present} present · ${unknown} not assessed. Complete the remaining assessment and review the guidance.`;
      else if (present) status.textContent = `${present} of ${responses.length} criteria present. Review the matched findings and guideline before deciding on antibiotics.`;
      else status.textContent = 'No listed criteria marked present. This alone does not rule out a need for treatment or escalation; review severity, diagnosis and follow-up.';
      status.classList.toggle('has-matches', present > 0);
    }
    function renderAssessment(reset = false) {
      const definition = getDefinition();
      if (reset || responses.length !== definition.criteria.length) responses = definition.criteria.map(() => 'unknown');
      find('.abx-assessment').hidden = !definition.enabled;
      find('.abx-empty').hidden = definition.enabled;
      find('.abx-title').textContent = definition.title;
      find('.abx-guidance').textContent = definition.guidance;
      find('.abx-guidance').hidden = !definition.guidance;
      find('.abx-review').textContent = definition.reviewNotes;
      find('.abx-review').hidden = !definition.reviewNotes;
      const source = find('.abx-source'), url = safeUrl(definition.sourceUrl);
      source.hidden = !url;
      source.removeAttribute('href');
      if (url) source.href = url;
      const criteria = find('.abx-criteria');
      criteria.replaceChildren();
      definition.criteria.forEach((text, index) => {
        const row = document.createElement('label');
        row.className = 'abx-criterion';
        const label = document.createElement('span');
        label.textContent = text;
        const select = document.createElement('select');
        for (const [value, name] of [['unknown', 'Not assessed'], ['present', 'Present'], ['absent', 'Absent']]) {
          const option = document.createElement('option'); option.value = value; option.textContent = name; select.appendChild(option);
        }
        select.value = responses[index];
        row.dataset.response = responses[index];
        select.addEventListener('change', () => {
          responses[index] = select.value; row.dataset.response = select.value; updateStatus();
        });
        row.append(label, select); criteria.appendChild(row);
      });
      updateStatus();
    }
    function setDefinition(value) {
      const definition = normalise(value);
      field('enabled').checked = definition.enabled;
      for (const name of ['title', 'guidance', 'reviewNotes', 'sourceUrl']) field(name).value = definition[name];
      field('criteria').value = definition.criteria.join('\n');
      renderAssessment(true);
    }
    find('.abx-configure').addEventListener('click', event => {
      const editor = find('.abx-editor'); editor.hidden = !editor.hidden;
      event.currentTarget.setAttribute('aria-expanded', String(!editor.hidden));
    });
    find('.abx-editor').addEventListener('input', event => {
      const name = event.target.dataset.abxField;
      if (!name) return;
      renderAssessment(name === 'criteria' || name === 'enabled');
      onDefinitionChange();
    });
    find('.abx-example').addEventListener('click', () => { setDefinition(AOM_EXAMPLE); onDefinitionChange(); });
    find('.abx-reset').addEventListener('click', () => renderAssessment(true));
    setDefinition(null);
    return {
      getDefinition,
      setTemplate(id, definition, force = false) {
        if (id === templateId && !force) return;
        templateId = id;
        setDefinition(definition);
        find('.abx-editor').hidden = true;
        find('.abx-configure').setAttribute('aria-expanded', 'false');
      }
    };
  }
  window.CEPAntibioticChecklist = { mount };
})();
