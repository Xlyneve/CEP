import { deferSearchCardImages } from './search-result-images.js?v=1';
import './note-video-links.js?v=20261018-8';
import { enableSearchTableZoom } from './note-media-viewer.js?v=20261209-row-default';
import { readStyleRules, splitStyleText } from './search-style-parser.js?v=20261012-1';
// Presentation only: no Firebase imports, reads, source-page scripts, or iframe loads.
const stylesheet = document.createElement('link');
stylesheet.rel = 'stylesheet';
stylesheet.href = new URL('./search-source-cards.css?v=202612-typography', import.meta.url).href;
const sourceStylesReady=new Promise(resolve=>{
  stylesheet.addEventListener('load',resolve,{once:true});
  stylesheet.addEventListener('error',resolve,{once:true});
});
document.head.append(stylesheet);
// Reveal results only after their final typography is ready.
let presentationReady = null;
let presentationTheme = null;
window.waitForCepSearchPresentation=()=>{
  const theme=document.getElementById('cep-selected-theme-css');
  if(presentationReady && presentationTheme===theme)return presentationReady;
  presentationTheme=theme;
  presentationReady=(async()=>{
    await sourceStylesReady;
    if(theme?.tagName==='LINK'&&!theme.sheet)await new Promise(resolve=>{
      theme.addEventListener('load',resolve,{once:true});
      theme.addEventListener('error',resolve,{once:true});
    });
    installThemeStyles();
    // Settle fonts once; unrelated later font downloads must not stall every query.
    if(document.fonts)await document.fonts.ready;
  })();
  return presentationReady;
};
const classes = {'note-card':'cep-source-surface','note-tile':'cep-source-notebook','chatBubble':'cep-source-chat','file-item':'cep-source-form','note-title':'cep-source-title','note-text':'cep-source-text','note-content':'cep-source-content'};
const supported = new Set(['pn.html','info.html','explain.html','practicen.html','recalls.html','clinicalnotes.html','notes.html','ecg.html','urgent_care.html','face.html','hand.html','sha.html','abdo.html','spine.html','lf.html','forms.html','chatgptx.html']);
const pageContexts = {'theme-pn':['pn.html'],'theme-info':['info.html'],'theme-explain':['explain.html'],'theme-practice':['practicen.html'],'theme-recalls':['recalls.html'],'theme-clinical':['clinicalnotes.html'],'theme-urgent-care':['urgent_care.html','face.html','hand.html','sha.html','abdo.html','spine.html','lf.html']};
let installed = false;
function installThemeStyles() {
  const themeStyle = document.getElementById('xlyneve-color-theme-styles');
  if (installed || !themeStyle) return;
  const selectedSheet = document.getElementById('cep-selected-theme-css');
  if (selectedSheet?.tagName === 'LINK' && !selectedSheet.sheet) return;
  const output = [];
  function compile(rules) {
    let css = '';
    for (const rule of rules) {
      if (rule.rules) { const inner = compile(rule.rules); if(inner) css += `${rule.header}{${inner}}`; continue; }
      if (!rule.declarations) continue;
      const selectors = [];
      for (const rawSelector of splitStyleText(rule.header, ',')) {
        if (!/\.(note-card|note-tile|chatBubble|file-item)\b/.test(rawSelector)) continue;
        if (/copy-feedback|copied-feedback|editing-note/.test(rawSelector.replace(/:not\([^)]*\)/g,''))) continue;
        let selector = rawSelector.trim().replace(/\.([\w-]+)/g,(all,name)=>classes[name]?'.'+classes[name]:all);
        const context = Object.keys(pageContexts).find(name=>selector.includes('.'+name));
        if (selector.includes('body:has(#chat)')) {
          if (selector.includes('.message.user')) continue;
          // Search cards use the chat surface directly, without the source message wrapper.
          selector = selector.replace(/\.message\.bot\s*>\s*|\.message\.bot\s+/g,'');
          const chatScope = 'body .cep-search-source[data-source-file="chatgptx.html"]:not(#cep-source-no-chat-id)';
          selector = selector.replace('body:has(#chat)', /^html\b/.test(selector) ? chatScope : 'html ' + chatScope);
        } else if (context) {
          const hadListId = selector.includes('#notesList');
          selector = selector.replace('.'+context,'').replace(/#notesList\s*>?\s*/g,'');
          const source = `:is(${pageContexts[context].map(file=>`.cep-search-source[data-source-file="${file}"]`).join(',')})${hadListId?':not(#cep-source-no-list-id)':''}`;
          if (/\bbody\s+/.test(selector)) selector = selector.replace(/\bbody\s+/g,`body ${source} `);
          else selector = selector.replace(/^(\S+)\s+/, `$1 ${source} `);
        } else {
          if (/\bbody\s+/.test(selector)) selector = selector.replace(/\bbody\s+/g,'body .cep-search-source ');
          else selector = selector.replace(/^(\S+)\s+/, '$1 .cep-search-source ');
        }
        selector = selector.replace(/\bhtml(?=[:[.\s])/g,'html:root:root:root:root:root');
        selectors.push(selector);
      }
      if (selectors.length) css += `${selectors.join(',')}{${rule.body}}`;
    }
    return css;
  }
  // Separate theme bundles already contain static search-card aliases.
  // Retain compatibility with the previous inline theme loader during rollout.
  const inlineCss = themeStyle.textContent;
  output.push(compile(readStyleRules(inlineCss)));
  output.push(`
    html:root:root body .cep-search-source::before,html:root:root body .cep-search-source::after { content:none !important; }
    .cep-search-source > :is(.cep-source-surface,.cep-source-chat,.cep-source-form) { display:block; position:relative; width:100%; min-width:0; height:auto; margin:0 !important; box-sizing:border-box; overflow-wrap:anywhere; }
    .cep-search-source > :is(.cep-source-surface,.cep-source-chat,.cep-source-form) > * { position:relative; z-index:1; }
    html:root:root body .cep-search-source[data-source-file="chatgptx.html"] > .cep-source-chat {
      max-height:none; overflow:visible; font-size:12px !important;
    }
    html:root:root body .cep-search-source[data-source-file="chatgptx.html"] .cep-source-chat > :is(.cep-xgpt-rich-content,.universal-search-native-snippet) {
      min-width:0; max-width:100%; overflow-wrap:anywhere; word-break:normal;
      zoom:.85;
    }
    html:root:root body .cep-search-source[data-source-file="chatgptx.html"] {
      grid-column:1 / -1; min-width:0; align-self:start;
    }
    @media (max-width:600px) {
      html:root:root body .cep-search-source[data-source-file="chatgptx.html"] > .cep-source-chat { font-size:14px !important;line-height:1.55!important; }
    }
    html:root:root body dialog.cep-chat-search-preview {
      width:min(900px,92vw); max-height:85vh; box-sizing:border-box;
      padding:8px 12px 12px; border:1px solid var(--clinical-edge,#ddd);
      border-radius:24px; background-color:#f5f4f0;
      color:var(--theme-ink,#222); overflow:auto;
      box-shadow:0 16px 50px rgba(0,0,0,.25);
    }
    dialog.cep-chat-search-preview::backdrop { background:rgba(0,0,0,.35); }
    html:root:root body .cep-chat-preview-close {
      position:sticky; top:0; display:block; margin:0 0 6px auto; z-index:10;
      width:28px; height:28px; flex:none;
      padding:0; font-size:22px; line-height:1; border:0; border-radius:50%;
      background:#fff; color:#333; cursor:pointer;
    }
    html:root:root body .cep-chat-search-preview .cep-search-source > .cep-source-chat {
      max-height:none; overflow:visible; font-size:12px !important;
      overflow-wrap:normal; word-break:normal;
    }
    html:root:root body .cep-chat-search-preview .cep-search-source[data-source-file="chatgptx.html"] .cep-source-chat > .cep-xgpt-rich-content,
    html:root:root body .cep-chat-search-preview .cep-search-source[data-source-file="chatgptx.html"] .cep-source-chat > .universal-search-native-snippet { zoom:1; overflow-wrap:normal; max-width:none; }
    html:root:root body .cep-search-source:is([data-source-file="pn.html"],[data-source-file="recalls.html"]) a.cep-media-link { width:30px !important;height:30px !important;border-radius:9px !important; }
    html:root:root body .cep-search-source:is([data-source-file="pn.html"],[data-source-file="recalls.html"]) a.cep-media-link svg { width:18px;height:18px; }
  `);
  const style = document.createElement('style'); style.id = 'cep-search-source-theme-styles';
  style.textContent = output.join('\n'); document.head.append(style); installed = true;
}
function refreshSourcePalette(surface) {
  const rawIndex=surface.dataset.cepPaletteIndex;
  const index=rawIndex === '' ? undefined : Number(rawIndex);
  const palette=(surface.dataset.cepPaletteFile==='notes.html'?window.getCepNoteColorPalette?.():null) || window.getCepThemePalette?.() || [];
  const savedIndex=Number(surface.dataset.cepThemeColorIndex);
  const hasSavedColour=surface.dataset.cepThemeColorIndex !== undefined && Number.isInteger(savedIndex) && savedIndex >= 0 && palette.length;
  const savedNotebookColour=surface.dataset.cepPaletteFile==='notes.html'?window.getCepNoteColor?.(surface._cepNotebookRecord):null;
  const colour=savedNotebookColour || (hasSavedColour ? palette[savedIndex % palette.length] : window.getCepSourceCardColour?.(surface.dataset.cepPaletteFile,index,surface.dataset.cepPaletteClass,surface.dataset.cepPaletteId));
  if (!colour) return;
  surface.style.setProperty('--card-glass',`rgba(${colour.rgb}, .74)`);
  surface.style.setProperty('--card-solid',colour.solid);
  surface.style.setProperty('--card-ink',colour.ink);
  if (colour.outline) surface.style.setProperty('--card-outline',colour.outline);
  else surface.style.removeProperty('--card-outline');
  surface.dataset.sharedPaletteColor='true';
  if(surface.classList.contains('cep-source-chat'))window.refreshCepChatTitlePalette?.(surface);
  if (hasSavedColour || savedNotebookColour) {
    surface.style.setProperty('background',`var(--cep-card-surface, ${colour.solid})`,'important');
    surface.style.setProperty('color',colour.ink,'important');
  }
}
window.addEventListener('cep-theme-css-ready', () => {
  document.querySelectorAll('[data-cep-palette-file]').forEach(refreshSourcePalette);
  installed = false;
  document.getElementById('cep-search-source-theme-styles')?.remove();
  installThemeStyles();
});
function openChatSearchPreview(card, surface) {
  const dialog = document.createElement('dialog');
  dialog.className = 'cep-chat-search-preview';
  const close = document.createElement('button');
  close.type = 'button'; close.className = 'cep-chat-preview-close';
  close.textContent = '×'; close.setAttribute('aria-label','Close full note');
  const content = document.createElement('div');
  content.className = 'cep-search-source'; content.dataset.sourceFile = 'chatgptx.html';
  const fullNote = surface.cloneNode(true);
  // cloneNode copies the initialized marker, but not the event listeners.
  fullNote.querySelectorAll('.cep-table-preview-footer').forEach(footer => footer.remove());
  fullNote.querySelectorAll('table').forEach(table => {
    delete table.dataset.cepSearchTableZoom;
    enableSearchTableZoom(table);
  });
  // Remove only search matches; retain saved highlighting and formatting.
  fullNote.querySelectorAll('mark.cep-search-match').forEach(mark => mark.replaceWith(...mark.childNodes));
  fullNote.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
  content.append(fullNote); dialog.append(close,content); document.body.append(dialog);
  dialog.addEventListener('pointerdown', event => event.stopPropagation());
  dialog.addEventListener('mousedown', event => event.stopPropagation());
  close.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); dialog.close(); });
  dialog.addEventListener('click', event => {
    event.stopPropagation();
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('keydown', event => { if (event.key === 'Escape') event.stopPropagation(); });
  dialog.addEventListener('close', () => dialog.remove(), {once:true});
  dialog.showModal();
}
// Match the source pages' fixed note sizes before a result enters the document.
const sourceBodySizes = {
  'pn.html':12, 'info.html':11, 'practicen.html':12, 'recalls.html':12,
  'clinicalnotes.html':12.5, 'ecg.html':12, 'urgent_care.html':12,
  'face.html':12, 'hand.html':12, 'sha.html':12, 'abdo.html':12,
  'spine.html':12, 'lf.html':12
};
function prepareSourceSearchTypography(surface, file) {
  surface.style.setProperty('-webkit-text-size-adjust','100%');
  surface.style.setProperty('text-size-adjust','100%');
  const size=sourceBodySizes[file];
  if(!size)return; // Chat and notebook notes retain their user-selected formatting.
  surface.querySelectorAll('.cep-source-content,.cep-source-text').forEach(body=>{
    body.style.setProperty('font-size',size+'px','important');
    body.querySelectorAll('*').forEach(node=>{
      if(node.closest('h1,h2,h3,h4,h5,h6,table'))return;
      node.removeAttribute('size');
      node.style.setProperty('font-size','inherit','important');
    });
  });
}
export function applySourceSearchSkin(parent, entry) {
  const file = String(entry?.file || '').toLowerCase();
  if (!supported.has(file) || parent.classList.contains('cep-search-source')) return;
  installThemeStyles();
  const surface = document.createElement('div');
  surface.style.fontSize = '16px'; surface.style.lineHeight = 'normal'; surface.style.fontWeight = '400'; surface.style.whiteSpace = 'normal';
  surface.className = file === 'forms.html' ? 'cep-source-form' : file === 'chatgptx.html' ? 'cep-source-chat' : 'cep-source-surface';
  if (file === 'notes.html') surface.classList.add('cep-source-notebook');
  for (const name of [...parent.classList]) if (name === 'cep-source-card' || name.startsWith('cep-source-card--')) { surface.classList.add(name); parent.classList.remove(name); }
  const index = entry.sourceIndex ?? entry.cardIndex ?? 0;
  surface.dataset.sourceMod5 = String(index % 5); surface.dataset.sourceMod6 = String(index % 6);
  surface.append(...parent.childNodes); parent.append(surface);
  if (file === 'chatgptx.html') {
    surface.classList.add('cep-source-surface');
    surface.style.lineHeight='1.6';surface.style.whiteSpace='pre-wrap';
    const content=surface.querySelector('.cep-xgpt-rich-content,.universal-search-native-snippet')||surface;
    window.decorateCepChatNoteTitle?.(content);
    window.CEPNoteVideoLinks.decorate(surface);
    parent.addEventListener('contextmenu', event => {
      if (event.target.closest('a:not(.universal-search-native-card):not(.cep-global-search-result),button,input,textarea,select,[contenteditable="true"]')) return;
      event.preventDefault(); event.stopPropagation(); openChatSearchPreview(parent,surface);
    });
  }
  parent.classList.add('cep-search-source'); parent.dataset.sourceFile = file;
  parent.dataset.homePinId=entry.focusId||entry.id||'';
  parent.__cepSourceEntry=entry;
  if(file==='forms.html')parent.dataset.homePinUrl=entry.record?.data?.url||entry.directUrl||'';
  const cardClass = file === 'notes.html' ? 'note-tile note-card' : 'note-card';
  if (surface.classList.contains('cep-source-surface')) {
    surface.dataset.cepPaletteFile = file;
    if(file==='notes.html')surface._cepNotebookRecord=entry.record?.data||{color:entry.cardColour};
    if(file==='chatgptx.html')surface.dataset.cepPaletteId=entry.focusId||entry.id||'';
    surface.dataset.cepPaletteIndex = String(entry.sourceIndex ?? entry.cardIndex ?? '');
    surface.dataset.cepPaletteClass = cardClass;
    const savedIndex=entry.record?.data?.paletteIndex;
    if (file === 'notes.html' && Number.isInteger(savedIndex) && savedIndex >= 0) surface.dataset.cepThemeColorIndex=String(savedIndex);
    refreshSourcePalette(surface);
  }
  if (entry.cardColour && surface.dataset.cepThemeColorIndex === undefined) surface.style.background = entry.cardColour;
  const addClass = (selector,name) => surface.querySelectorAll(selector).forEach(node=>node.classList.add(name));
  addClass('.cep-source-note-title,.universal-search-native-title','cep-source-title');
  addClass('.cep-source-note-content', 'cep-source-content');
  addClass('.cep-source-note-text,.universal-search-native-snippet,.cep-xgpt-rich-content','cep-source-text');
  addClass('.cep-source-card-date','cep-source-date');
  addClass('.cep-source-card-url','cep-source-url');
  addClass('.cep-source-note-display','cep-source-display');
  addClass('.cep-source-card-view','cep-source-view');
  addClass('.cep-source-card-image','cep-source-image');
  for (const property of ['background','border','box-shadow','padding','backdrop-filter','-webkit-backdrop-filter']) parent.style.setProperty(property,['background','border','box-shadow','backdrop-filter','-webkit-backdrop-filter'].includes(property)?'none':'0','important');
  surface.querySelectorAll('.cep-source-title,.cep-source-content,.cep-source-text').forEach(node=>{
    // Source rendering previously carried fixed search-specific typography inline.
    for (const property of ['font-size','font-weight','font-family','line-height','font-style']) node.style.setProperty(property,'inherit');
    node.style.whiteSpace = 'inherit';
    if (node.classList.contains('cep-source-title')) node.style.marginBottom = '0';
  });
  prepareSourceSearchTypography(surface, file);
  deferSearchCardImages(surface);
  if (file === 'clinicalnotes.html') {
    // Normalize only the display clone: older saved HTML carries pasted sizes.
    // Inherit from each card body so compact pinned previews retain their size.
    surface.style.setProperty('-webkit-text-size-adjust', '100%');
    surface.style.setProperty('text-size-adjust', '100%');
    surface.querySelectorAll('.cep-source-content *, .cep-source-text *').forEach(node => {
      node.removeAttribute('size');
      node.style.setProperty('font-size', 'inherit', 'important');
    });
  }
}
window.applySourceSearchSkin = applySourceSearchSkin;

