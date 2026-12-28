// Match the generated SOAP summary in RNCNP.html. The Windows helper
// selects its SOAP converter only when no clinical or embedded RTF override is present.
(() => {
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
  function formatEvolutionCopy(value) {
    // Preserve blank lines as two soft breaks, avoiding extra paragraph margins.
    return value.replace(/\r\n?|\n/g, '\u2028');
  }

  function isEvolutionHeading(line) {
    if (/^(?:TRIAGE LEVEL|START TIME|END TIME|Allergies|Medical history|Current medications):\s*$/i.test(line.trim())) return false;
    const soapHeading = /^[SOAP]\s*[—:-]\s*(Subjective|Objective|Assessment|Plan)\s*$/i;
    const sectionHeading = /^[^:\n]{1,80}:\s*$/;
    return soapHeading.test(line.trim()) || sectionHeading.test(line.trim());
  }

  function formatEvolutionHtml(value) {
    const lines = value.split(/\r\n?|\n/).map(line => {
      const safeLine = escapeHtml(line);
      return isEvolutionHeading(line)
        ? `<strong>${safeLine}</strong>`
        : safeLine;
    });
    return `<div>${lines.join('<br>')}</div>`;
  }
  function formatMedtechClipboardHtml(html) {
    return `<div data-ohcon-medtech-copy="1" data-ohcon-summary-format="soap" style="font-family:Tahoma;font-size:8pt;color:#6b3fa0">${window.CEPSecurity.sanitizeHTML(html)}</div>`;
  }

  function prepare(value) {
    return { plain: formatEvolutionCopy(value), html: formatMedtechClipboardHtml(formatEvolutionHtml(value)) };
  }

  async function write(value) {
    if (!value.trim()) return;
    const { plain, html } = prepare(value);
    if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
      try {
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], {type: 'text/html'}),
          'text/plain': new Blob([plain], {type: 'text/plain'})
        })]);
        return;
      } catch (_) { /* Fall back to plain text as in RNCNP. */ }
    }
    await navigator.clipboard.writeText(plain);
  }

  window.CEPMedtechRichClipboard = Object.freeze({ prepare, write });
})();
