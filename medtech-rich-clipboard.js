/* Preserve authored bold in Clinical Notes when the Windows clipboard helper is running. */
(() => {
  if (window.CEPMedtechRichClipboard) return;
  const blocks = new Set(['DIV','P','LI','UL','OL','BLOCKQUOTE','PRE','H1','H2','H3','H4','H5','H6','SECTION']);
  const ignored = 'script,style,button,input,textarea,select,svg,.email-copy-status,.copy-feedback-layer,.cep-table-preview-footer';
  function elementBold(element, inherited) {
    const weight = element.style.fontWeight;
    const numeric = Number.parseInt(weight, 10);
    if (weight === 'normal' || (Number.isFinite(numeric) && numeric < 600)) return false;
    if (weight === 'bold' || (Number.isFinite(numeric) && numeric >= 600)) return true;
    return inherited || element.matches('b,strong,h1,h2,h3,h4,h5,h6');
  }

  function prepare(html) {
    const template = document.createElement('template');
    template.innerHTML = String(html || '');
    const runs = [];
    const append = (value, bold) => {
      if (!value) return;
      if (runs.length && runs[runs.length - 1].bold === bold) runs[runs.length - 1].text += value;
      else runs.push({ text: value, bold });
    };
    const value = () => runs.map(run => run.text).join('');
    const newline = () => { if (!value().endsWith('\n')) append('\n', false); };
    function walk(parent, inheritedBold = false) {
      for (const node of parent.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) { append(node.nodeValue, inheritedBold); continue; }
        if (node.nodeType !== Node.ELEMENT_NODE || node.matches(ignored)) continue;
        if (node.tagName === 'BR') { append('\n', false); continue; }
        const bold = elementBold(node, inheritedBold);
        if (node.tagName === 'TABLE') {
          if (value() && !value().endsWith('\n')) newline();
          [...node.rows].forEach((row, rowIndex) => {
            if (rowIndex) newline();
            [...row.cells].forEach((cell, cellIndex) => {
              if (cellIndex) append(' ', false);
              walk(cell, bold);
            });
          });
          newline();
          continue;
        }
        const block = blocks.has(node.tagName);
        if (block && value() && !value().endsWith('\n')) newline();
        const before = value().length;
        walk(node, bold);
        if (block && (value().length === before || !value().endsWith('\n'))) newline();
      }
    }
    walk(template.content);
    let plain = value().replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');
    const leading = plain.match(/^\n*/)[0].length;
    const trailing = plain.match(/\n*$/)[0].length;
    if (leading) runs.splice(0, 0, { text: '', bold: false });
    plain = plain.slice(leading, plain.length - trailing);
    let skip = leading, remaining = plain.length;
    const visible = [];
    for (const run of runs) {
      const take = run.text.slice(skip);
      skip = Math.max(0, skip - run.text.length);
      if (!take || remaining <= 0) continue;
      const text = take.slice(0, remaining).replace(/\u00a0/g, ' ');
      visible.push({ text, bold: run.bold });
      remaining -= text.length;
    }
    let rtf = '{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Tahoma;}}{\\colortbl;\\red122\\green58\\blue220;}\\uc1\\f0\\fs16\\cf1\\b0 ';
    let wasBold = false;
    for (const run of visible) {
      if (run.bold !== wasBold) { rtf += run.bold ? '\\b ' : '\\b0 '; wasBold = run.bold; }
      for (const char of run.text) {
        if (char === '\n') { rtf += '\\line '; continue; }
        if (char === '\t') { rtf += '\\tab '; continue; }
        if ('\\{}'.includes(char)) { rtf += '\\' + char; continue; }
        let code = char.charCodeAt(0);
        if (code > 127) { if (code > 32767) code -= 65536; rtf += `\\u${code}?`; }
        else rtf += char;
      }
    }
    rtf += '}';
    const encoded = btoa(rtf);
    // Explicit text-run styling survives paste targets that ignore the wrapper's font.
    const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) textNodes.push(walker.currentNode);
    for (const node of textNodes) {
      if (node.parentElement?.matches(ignored)) continue;
      const ancestors = [];
      for (let element = node.parentElement; element; element = element.parentElement) ancestors.unshift(element);
      const bold = ancestors.reduce((value, element) => elementBold(element, value), false);
      const span = document.createElement('span');
      span.style.fontFamily = 'Tahoma';
      span.style.fontSize = '8pt';
      span.style.color = '#7a3adc';
      if (bold) span.dataset.ohconBold = '1';
      node.replaceWith(span);
      span.append(node);
    }
    // Older helpers use this format marker when clipboard HTML omits the RTF payload.
    return { plain, html: `<div data-ohcon-medtech-copy="1" data-ohcon-clinical-copy="1" data-ohcon-summary-format="soap" data-ohcon-rtf="${encoded}" style="font-family:Tahoma;font-size:8pt;font-weight:400;color:#7a3adc">${template.innerHTML}</div>` };
  }
  window.CEPMedtechRichClipboard = Object.freeze({ prepare });
})();
