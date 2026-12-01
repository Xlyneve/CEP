import './concept-photo-gallery.js?v=20261121-captions';

function installViewerStyles(){
 if (!document.getElementById('cep-search-table-ui')) {
  const link = document.createElement('link'); link.id = 'cep-search-table-ui'; link.rel = 'stylesheet';
  link.href = new URL('./search-table-ui.css?v=20261104-6', import.meta.url).href; document.head.append(link);
 }

 if(document.getElementById('cep-shared-media-viewer-style'))return;
 const style=document.createElement('style');style.id='cep-shared-media-viewer-style';style.textContent=`.cep-search-image-viewer[hidden] { display:none !important; }
.cep-search-image-viewer {
  position:fixed; inset:0; z-index:2147483647; display:flex; align-items:center; justify-content:center;
  padding:clamp(10px,3vw,28px); box-sizing:border-box; background:rgba(18,17,18,.82);
}
.cep-search-image-viewer-panel {
  display:flex; flex-direction:column; width:min(1200px,96vw); height:min(900px,92dvh); min-width:0;
  padding:0; box-sizing:border-box; border:0; border-radius:0; background:transparent; box-shadow:none;
}
.cep-search-image-viewer-controls { display:flex; flex:0 0 auto; justify-content:flex-end; gap:7px; padding:0 0 9px; }
.cep-search-image-viewer-controls button {
  min-width:34px; height:32px; padding:0 10px; border:1px solid rgba(255,255,255,.30); border-radius:9px;
  background:rgba(35,32,34,.82); color:#fff; font:700 12px/1 Arial,sans-serif; cursor:pointer;
}
.cep-search-image-viewer-controls button:hover,.cep-search-image-viewer-controls button:focus-visible { background:rgba(219,158,131,.92); color:#30292c; outline:none; }
.cep-search-image-viewer-controls .cep-search-image-viewer-close { margin-left:auto; font-size:21px; }
.cep-search-image-viewer-viewport {
  flex:1 1 auto; min-width:0; min-height:0; overflow:auto; padding:0; box-sizing:border-box;
  border:0; border-radius:0; background:transparent; overscroll-behavior:contain; touch-action:pan-x pan-y;
}
.cep-search-image-viewer-stage { position:relative; min-width:100%; min-height:100%; }
.cep-search-image-viewer-image {
  position:absolute; top:0; left:0; display:block; max-width:none !important; max-height:none !important;
  margin:0; border:0; border-radius:0; background:transparent; box-shadow:none; transform-origin:top left; cursor:grab;
}
.cep-search-image-viewer-image:active { cursor:grabbing; }
.cep-global-search-result img,.cep-structured-rich-content img,.cep-xgpt-rich-content img { cursor:zoom-in; }
.cep-search-table-zoom[hidden] { display:none !important; }
.cep-search-table-zoom {
  position:fixed; inset:0; z-index:2147483647; display:flex; align-items:center; justify-content:center;
  padding:clamp(10px,3vw,28px); box-sizing:border-box; background:rgba(25,22,24,.72);
}
/* Keep the expanded table floating like the photo viewer in every theme. */
html:root:root:root:root:root:root:root body .cep-search-table-zoom {
  background:rgba(18,20,26,.35) !important;
  backdrop-filter:blur(10px) !important;
  -webkit-backdrop-filter:blur(10px) !important;
}
html:root:root:root:root:root:root:root body .cep-search-table-zoom :is(.cep-search-table-zoom-panel,.cep-search-table-zoom-viewport,.cep-search-table-zoom-stage,.cep-search-table-zoom-controls) {
  background:transparent !important; background-image:none !important;
  border:0 !important; border-radius:0 !important; box-shadow:none !important;
  backdrop-filter:none !important; -webkit-backdrop-filter:none !important;
}
html:root:root:root:root:root:root:root body .cep-search-table-zoom :is(.cep-search-table-zoom-panel,.cep-search-table-zoom-viewport,.cep-search-table-zoom-stage,.cep-search-table-zoom-controls)::before,
html:root:root:root:root:root:root:root body .cep-search-table-zoom :is(.cep-search-table-zoom-panel,.cep-search-table-zoom-viewport,.cep-search-table-zoom-stage,.cep-search-table-zoom-controls)::after {
  content:none !important; display:none !important;
}
html:root:root:root:root:root:root:root body .cep-search-table-zoom-controls button {
  font-weight:400 !important;
}
.cep-search-table-zoom-panel {
  display:flex; flex-direction:column; width:min(1100px,96vw); height:min(820px,92dvh); min-width:0;
  padding:0; box-sizing:border-box; border:0; border-radius:0; background:transparent; box-shadow:none;
}
.cep-search-table-zoom-controls { display:flex; flex:0 0 auto; justify-content:flex-end; gap:7px; padding:0 0 9px; }
.cep-search-table-zoom-controls button {
  min-width:34px; height:32px; padding:0 10px; border:1px solid rgba(120,99,108,.24); border-radius:9px;
  background:rgba(255,255,255,.88); color:#40363b; font:700 12px/1 Arial,sans-serif; cursor:pointer;
}
.cep-search-table-zoom-controls button:hover,.cep-search-table-zoom-controls button:focus-visible { background:var(--page-header-glass,rgba(219,158,131,.82)); outline:none; }
.cep-search-table-zoom-controls .cep-search-table-zoom-close { margin-left:auto; font-size:21px; }
.cep-search-table-zoom-viewport {
  flex:1 1 auto; min-width:0; min-height:0; overflow:auto; padding:0; box-sizing:border-box;
  border-radius:0; background:transparent; overscroll-behavior:contain; touch-action:pan-x pan-y;
}
.cep-search-table-zoom-stage { position:relative; min-width:100%; min-height:100%; }
.cep-search-table-zoom-content {
  position:absolute; top:0; left:0; margin:0;
  border-collapse:collapse; table-layout:auto; border-radius:8px; transform-origin:top left;
  background:#ecebeb; color:#40363b;
  box-shadow:0 6px 14px rgba(50,38,44,.20),inset 0 1px 0 rgba(255,255,255,.68);
}
.cep-search-table-zoom-content th,.cep-search-table-zoom-content td {
  padding:4px 6px; border:1px solid rgba(112,126,125,.30); background:#ecebeb;
  text-align:left; vertical-align:top; overflow-wrap:normal;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.48),inset 0 -1px 0 rgba(72,55,63,.07);
}
.cep-search-table-zoom-content tbody tr:nth-child(even) td { background:#f2edf4; }
.cep-search-table-zoom-content th,.cep-search-table-zoom-content thead td { background:#d5d0d3; font-weight:700; }

html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer,.cep-search-table-zoom) {background:rgba(18,20,26,.35)!important;backdrop-filter:blur(10px)!important;-webkit-backdrop-filter:blur(10px)!important;}
html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer-panel,.cep-search-table-zoom-panel) {position:relative!important;display:flex!important;flex-direction:column!important;width:min(1100px,96vw)!important;height:min(820px,92dvh)!important;max-width:100%!important;max-height:100%!important;margin:0!important;transform:none!important;}
html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer-panel,.cep-search-table-zoom-panel,.cep-search-image-viewer-viewport,.cep-search-image-viewer-stage,.cep-search-image-viewer-controls) {background:transparent!important;border:0!important;box-shadow:none!important;border-radius:0!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;}
html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer-panel,.cep-search-table-zoom-panel,.cep-search-image-viewer-viewport,.cep-search-image-viewer-stage,.cep-search-image-viewer-controls)::before,
html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer-panel,.cep-search-table-zoom-panel,.cep-search-image-viewer-viewport,.cep-search-image-viewer-stage,.cep-search-image-viewer-controls)::after {content:none!important;display:none!important;}
html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer-controls,.cep-search-table-zoom-controls) button {position:static!important;min-width:36px!important;height:36px!important;padding:0 10px!important;border:1px solid rgba(255,255,255,.6)!important;border-radius:8px!important;background:rgba(20,20,25,.7)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;font:400 16px/1 Tahoma,sans-serif!important;box-shadow:none!important;transform:none!important;}

html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer,.cep-search-table-zoom) :is(.cep-search-image-viewer-controls,.cep-search-table-zoom-controls,.cep-photo-navigation) button {
  border:0!important;background:transparent!important;border-radius:0!important;
  color:#fff!important;-webkit-text-fill-color:#fff!important;
  font:400 20px/1 Tahoma,sans-serif!important;
  box-shadow:none!important;text-shadow:0 1px 3px #000,0 0 1px #000!important;
  opacity:1;
}
html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer-controls,.cep-search-table-zoom-controls) button:nth-child(2) {font-size:14px!important;}
html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer,.cep-search-table-zoom) button:focus-visible {outline:1px solid #fff!important;outline-offset:2px;}
html:root:root:root:root:root:root:root:root body .cep-search-image-viewer .cep-photo-navigation {
  background:transparent!important;border:0!important;box-shadow:none!important;
  font-weight:400!important;text-shadow:0 1px 3px #000,0 0 1px #000!important;
}
html:root:root:root:root:root:root:root:root body .cep-search-image-viewer {z-index:2147483647!important;}
html:root:root:root:root:root:root:root:root body .cep-search-table-zoom {z-index:2147483644!important;}

html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer-viewport,.cep-search-table-zoom-viewport) {cursor:grab;}
html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer-image,.cep-search-table-zoom-content) {touch-action:none;user-select:none;-webkit-user-select:none;-webkit-user-drag:none;cursor:grab;}
html:root:root:root:root:root:root:root:root body .cep-search-table-zoom-content,
html:root:root:root:root:root:root:root:root body .cep-search-table-zoom-content * {touch-action:auto;user-select:text!important;-webkit-user-select:text!important;cursor:text;}
html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer-viewport,.cep-search-table-zoom-viewport)[data-dragging="true"],
html:root:root:root:root:root:root:root:root body :is(.cep-search-image-viewer-viewport,.cep-search-table-zoom-viewport)[data-dragging="true"] * {cursor:grabbing!important;user-select:none!important;-webkit-user-select:none!important;}
`;document.head.append(style);
}

// Coalesce wheel events to one zoom update per frame; leave modified and
// horizontal scrolling available for browser zoom and viewport panning.
function installViewerWheelZoom(viewport, isActive, zoom) {
  let frame = 0, delta = 0, point;
  const cancel = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; delta = 0; point = undefined;
  };
  viewport.addEventListener('wheel', event => {
    if (!isActive() || event.ctrlKey || event.metaKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault(); event.stopPropagation();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1;
    delta += event.deltaY * unit;
    point = { x: event.clientX, y: event.clientY };
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const amount = Math.max(-150, Math.min(150, delta));
      const anchor = point; delta = 0; point = undefined;
      if (isActive()) zoom(Math.exp(-amount * .002), anchor);
    });
  }, { passive: false });
  return cancel;
}

// Keep ordinary clicks (including table definitions) intact; suppress only the
// click generated after an actual pan. Capture on the original element so a
// simple click still reaches that element.
function installViewerDrag(viewport, getMedia, onSwipe, selectText = false) {
  let drag, ignoreClickUntil = 0;
  const clear = () => {
    const previous = drag; drag = null;
    viewport.removeAttribute('data-dragging');
    if (previous?.target.hasPointerCapture?.(previous.id)) previous.target.releasePointerCapture(previous.id);
  };
  viewport.addEventListener('pointerdown', event => {
    const media = getMedia();
    if (!media || event.button !== 0 || event.isPrimary === false || event.target.closest('a,button,input,select,textarea,[contenteditable="true"]')) return;
    if (selectText && media.contains(event.target)) return;
    if (event.pointerType === 'touch' && !media.contains(event.target)) return;
    event.preventDefault(); clear(); ignoreClickUntil = 0;
    drag = { id: event.pointerId, target: event.target, x: event.clientX, y: event.clientY,
      left: viewport.scrollLeft, top: viewport.scrollTop, moved: false, onMedia: media.contains(event.target) };
    drag.target.setPointerCapture?.(event.pointerId);
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true; viewport.dataset.dragging = 'true';
    viewport.scrollLeft = drag.left - dx; viewport.scrollTop = drag.top - dy;
  });
  viewport.addEventListener('pointerup', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const finished = drag, dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    clear();
    if (finished.moved) {
      if (finished.onMedia && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) onSwipe?.(dx);
      ignoreClickUntil = performance.now() + 350;
    }
  });
  viewport.addEventListener('pointercancel', event => { if (drag?.id === event.pointerId) clear(); });
  viewport.addEventListener('lostpointercapture', event => { if (drag?.id === event.pointerId) clear(); });
  viewport.addEventListener('dragstart', event => event.preventDefault());
  // Window capture runs before the document's delegated definition handlers.
  window.addEventListener('click', event => {
    if (performance.now() >= ignoreClickUntil || !viewport.contains(event.target) || !event.detail) return;
    ignoreClickUntil = 0; event.preventDefault(); event.stopImmediatePropagation();
  }, true);
  return () => { clear(); ignoreClickUntil = 0; };
}

let imageZoomUi;
function getSearchImageZoomUi() {
  if (imageZoomUi?.root?.isConnected) return imageZoomUi;
  installViewerStyles();
  const root = document.createElement('div'); root.className = 'cep-search-image-viewer'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Expanded image');
  const panel = document.createElement('div'); panel.className = 'cep-search-image-viewer-panel';
  const controls = document.createElement('div'); controls.className = 'cep-search-image-viewer-controls';
  const minus = document.createElement('button'); minus.type = 'button'; minus.textContent = '−'; minus.title = 'Zoom out'; minus.setAttribute('aria-label', 'Zoom out');
  const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = '100%'; reset.title = 'Reset zoom';
  const plus = document.createElement('button'); plus.type = 'button'; plus.textContent = '+'; plus.title = 'Zoom in'; plus.setAttribute('aria-label', 'Zoom in');
  const close = document.createElement('button'); close.type = 'button'; close.className = 'cep-search-image-viewer-close'; close.textContent = '×'; close.title = 'Close'; close.setAttribute('aria-label', 'Close expanded image');
  controls.append(minus, reset, plus, close);
  const viewport = document.createElement('div'); viewport.className = 'cep-search-image-viewer-viewport';
  const stage = document.createElement('div'); stage.className = 'cep-search-image-viewer-stage'; viewport.appendChild(stage);
  panel.append(controls, viewport); root.appendChild(panel); document.body.appendChild(root);
  let scale = 1; let image; let baseWidth = 0; let baseHeight = 0; let previousBodyOverflow = '';
  let gallery = [], galleryIndex = 0;
  const galleryNav = window.CEPPhotoGallery.navigation(index => { galleryIndex = index; show(gallery[index]); });
  galleryNav.bar.style.cssText += 'position:fixed;bottom:max(14px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:2147483646;padding:6px 10px;border-radius:12px;background:rgba(0,0,0,.65);color:white;';
  panel.appendChild(galleryNav.bar);
  const galleryCaption=document.createElement('div');galleryCaption.className='cep-image-photo-caption';galleryCaption.hidden=true;
  galleryCaption.style.cssText='position:fixed;bottom:76px;left:50%;transform:translateX(-50%);z-index:2147483646;max-width:calc(100vw - 40px);padding:9px 14px;border-radius:8px;background:rgba(0,0,0,.75);color:white;font:500 14px/1.5 system-ui,sans-serif;text-align:center;white-space:pre-wrap;overflow-wrap:anywhere;pointer-events:none';
  panel.appendChild(galleryCaption);
  const sizeStage = () => {
    if (!image || !baseWidth || !baseHeight) return;
    const scaledWidth = Math.ceil(baseWidth * scale); const scaledHeight = Math.ceil(baseHeight * scale);
    const stageWidth = Math.max(scaledWidth, viewport.clientWidth); const stageHeight = Math.max(scaledHeight, viewport.clientHeight);
    stage.style.width = `${stageWidth}px`; stage.style.height = `${stageHeight}px`;
    image.style.left = `${Math.max(0, Math.floor((stageWidth - scaledWidth) / 2))}px`;
    image.style.top = `${Math.max(0, Math.floor((stageHeight - scaledHeight) / 2))}px`;
    image.style.transform = `scale(${scale})`; reset.textContent = `${Math.round(scale * 100)}%`;
  };
  const setScale = (nextScale, point) => {
    if (!image) return;
    const rect = viewport.getBoundingClientRect();
    const anchorX = point ? point.x - rect.left : viewport.clientWidth / 2;
    const anchorY = point ? point.y - rect.top : viewport.clientHeight / 2;
    const contentX = (viewport.scrollLeft + anchorX - (parseFloat(image.style.left) || 0)) / scale;
    const contentY = (viewport.scrollTop + anchorY - (parseFloat(image.style.top) || 0)) / scale;
    scale = Math.min(4, Math.max(.5, nextScale)); sizeStage();
    viewport.scrollLeft = contentX * scale + (parseFloat(image.style.left) || 0) - anchorX;
    viewport.scrollTop = contentY * scale + (parseFloat(image.style.top) || 0) - anchorY;
  };
  const cancelWheelZoom = installViewerWheelZoom(viewport,
    () => !root.hidden && !!image && !!baseWidth,
    (factor, point) => setScale(scale * factor, point));
  const closeViewer = () => {
    if (root.hidden) return;
    cancelDrag(); cancelWheelZoom(); root.hidden = true; stage.replaceChildren(); image = null; baseWidth = 0; baseHeight = 0;
    document.body.style.overflow = previousBodyOverflow;
    gallery = []; galleryIndex = 0;
  };
  const show = sourceImage => {
    cancelDrag(); cancelWheelZoom(); baseWidth = 0; baseHeight = 0;
    image = sourceImage.cloneNode(true); image.removeAttribute('id'); image.className = 'cep-search-image-viewer-image';
    image.removeAttribute('loading'); image.removeAttribute('style'); stage.replaceChildren(image); scale = 1;
    galleryNav.update(galleryIndex, gallery.length);galleryCaption.textContent=sourceImage.dataset.caption||'';galleryCaption.hidden=!galleryCaption.textContent;
    const currentImage = image;
    const prepare = () => requestAnimationFrame(() => {
      if (root.hidden || image !== currentImage) return;
      const sourceRect = sourceImage.getBoundingClientRect(); const naturalWidth = image.naturalWidth || sourceRect.width || 1;
      const naturalHeight = image.naturalHeight || sourceRect.height || 1;
      const fit = Math.min(1, Math.max(.01, (viewport.clientWidth - 12) / naturalWidth), Math.max(.01, (viewport.clientHeight - 12) / naturalHeight));
      baseWidth = Math.max(1, Math.round(naturalWidth * fit)); baseHeight = Math.max(1, Math.round(naturalHeight * fit));
      image.style.width = `${baseWidth}px`; image.style.height = `${baseHeight}px`; sizeStage();
      viewport.scrollTo({ left: 0, top: 0 });
    });
    if (image.complete) prepare(); else image.addEventListener('load', prepare, { once: true });
  };
  const open = (sourceImage, photos) => {
    gallery = photos?.length ? photos : window.CEPPhotoGallery.photosFor(sourceImage);
    galleryIndex = Math.max(0, gallery.indexOf(sourceImage));
    galleryNav.bar.hidden = gallery.length < 2;
    galleryNav.bar.style.display = galleryNav.bar.hidden ? 'none' : 'flex';
    if (root.hidden) previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; root.hidden = false;
    show(sourceImage); close.focus();
  };
  const cancelDrag = installViewerDrag(viewport, () => image, dx => {
    if (scale === 1 && gallery.length > 1) {
      galleryIndex = Math.max(0, Math.min(gallery.length - 1, galleryIndex + (dx < 0 ? 1 : -1)));
      show(gallery[galleryIndex]);
    }
  });
  minus.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); setScale(scale - .25); });
  plus.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); setScale(scale + .25); });
  reset.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); setScale(1); });
  close.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); closeViewer(); });
  root.addEventListener('click', event => { if (!event.target.closest('.cep-search-image-viewer-image,.cep-search-image-viewer-controls,.cep-photo-navigation')) closeViewer(); });
  document.addEventListener('keydown', event => {
    if (root.hidden) return;
    if (event.key === 'Escape') {event.preventDefault();event.stopImmediatePropagation();closeViewer();}
    if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && gallery.length > 1) {
      event.preventDefault(); event.stopPropagation();
      galleryIndex = Math.max(0, Math.min(gallery.length - 1, galleryIndex + (event.key === 'ArrowRight' ? 1 : -1)));
      show(gallery[galleryIndex]);
    }
  }, true);
  imageZoomUi = { root, open, close: closeViewer };
  return imageZoomUi;
}

export function openNoteImageZoom(sourceImage, photos) {
  getSearchImageZoomUi().open(sourceImage, photos);
}

export function enableSearchImageZoom(image) {
  if (!image || image.dataset.cepSearchImageZoom === 'true') return;
  image.dataset.cepSearchImageZoom = 'true'; image.tabIndex = 0; image.setAttribute('role', 'button');
  image.setAttribute('aria-label', image.alt ? `Open enlarged image: ${image.alt}` : 'Open enlarged image');
  const open = event => { event.preventDefault(); event.stopPropagation(); getSearchImageZoomUi().open(image); };
  image.addEventListener('click', open);
  image.addEventListener('dblclick', event => { event.preventDefault(); event.stopPropagation(); });
  image.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') open(event); });
}

let tableZoomUi;
function getSearchTableZoomUi() {
  if (tableZoomUi?.root?.isConnected) return tableZoomUi;
  installViewerStyles();
  const root = document.createElement('dialog'); root.className = 'cep-search-table-zoom'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Expanded table');
  const panel = document.createElement('div'); panel.className = 'cep-search-table-zoom-panel';
  const controls = document.createElement('div'); controls.className = 'cep-search-table-zoom-controls';
  const minus = document.createElement('button'); minus.type = 'button'; minus.textContent = '−'; minus.title = 'Zoom out'; minus.setAttribute('aria-label', 'Zoom out');
  const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = '100%'; reset.title = 'Reset zoom';
  const plus = document.createElement('button'); plus.type = 'button'; plus.textContent = '+'; plus.title = 'Zoom in'; plus.setAttribute('aria-label', 'Zoom in');
  const close = document.createElement('button'); close.type = 'button'; close.className = 'cep-search-table-zoom-close'; close.textContent = '×'; close.title = 'Close'; close.setAttribute('aria-label', 'Close expanded table');
  const heading = document.createElement('div'); heading.className = 'cep-table-heading';
  const title = document.createElement('h2'); const details = document.createElement('p'); heading.append(title, details);
  const fit = document.createElement('button'); fit.type = 'button'; fit.textContent = 'Fit width'; fit.setAttribute('aria-label','Fit table to width');
  const highlightRows = document.createElement('button'); highlightRows.type = 'button';
  highlightRows.textContent = 'Highlight rows'; highlightRows.setAttribute('aria-pressed', 'true');
  highlightRows.title = 'Click a row to highlight it; click again to clear';
  controls.append(highlightRows, fit, minus, reset, plus);
  const header = document.createElement('div'); header.className = 'cep-table-viewer-header'; header.append(heading, close);
  const hint = document.createElement('div'); hint.className = 'cep-table-viewer-hint'; hint.textContent = 'Scroll to view more rows';
  const viewport = document.createElement('div'); viewport.className = 'cep-search-table-zoom-viewport';
  const stage = document.createElement('div'); stage.className = 'cep-search-table-zoom-stage'; viewport.appendChild(stage);
  panel.append(header, controls, viewport, hint); root.appendChild(panel); document.body.appendChild(root);
  let scale = 1; let table; let baseTableWidth = 0; let baseTableHeight = 0; let previousBodyOverflow = ''; let previousFocus;
  const sizeStage = () => {
    if (!table) return;
    const width = baseTableWidth || table.scrollWidth || table.getBoundingClientRect().width;
    const height = baseTableHeight || table.scrollHeight || table.getBoundingClientRect().height;
    const scaledWidth = Math.ceil(width * scale); const scaledHeight = Math.ceil(height * scale);
    const stageWidth = Math.max(scaledWidth, viewport.clientWidth);
    const stageHeight = Math.max(scaledHeight, viewport.clientHeight);
    stage.style.width = `${stageWidth}px`; stage.style.height = `${stageHeight}px`;
    table.style.left = `${Math.max(0, Math.floor((stageWidth - scaledWidth) / 2))}px`;
    table.style.top = `${Math.max(0, Math.floor((stageHeight - scaledHeight) / 2))}px`;
    table.style.transform = `scale(${scale})`; reset.textContent = `${Math.round(scale * 100)}%`;
  };
  const setScale = (nextScale, point) => {
    if (!table) return;
    const rect = viewport.getBoundingClientRect();
    const anchorX = point ? point.x - rect.left : viewport.clientWidth / 2;
    const anchorY = point ? point.y - rect.top : viewport.clientHeight / 2;
    const contentX = (viewport.scrollLeft + anchorX - (parseFloat(table.style.left) || 0)) / scale;
    const contentY = (viewport.scrollTop + anchorY - (parseFloat(table.style.top) || 0)) / scale;
    scale = Math.min(3, Math.max(.2, nextScale)); sizeStage();
    viewport.scrollLeft = contentX * scale + (parseFloat(table.style.left) || 0) - anchorX;
    viewport.scrollTop = contentY * scale + (parseFloat(table.style.top) || 0) - anchorY;
  };
  const fitToWidth = () => {
    if (!table) return;
    const width = Math.max(1, viewport.clientWidth - 2);
    table.style.setProperty('width', width + 'px', 'important');
    table.style.setProperty('min-width', width + 'px', 'important');
    table.style.setProperty('max-width', 'none', 'important');
    table.style.transform = 'none'; scale = 1;
    baseTableWidth = table.getBoundingClientRect().width;
    baseTableHeight = table.scrollHeight;
    sizeStage(); viewport.scrollTo({left:0,top:0});
  };
  // Tables scroll with the wheel; explicit toolbar buttons control zoom.
  const cancelWheelZoom = () => {};
  const closeZoom = () => {
    if (root.hidden) return;
    cancelDrag(); cancelWheelZoom(); root.close(); root.hidden = true; stage.replaceChildren(); table = null; document.body.style.overflow = previousBodyOverflow; previousFocus?.focus?.({preventScroll:true});
  };
  const open = sourceTable => {
    previousFocus = document.activeElement;
    const card = sourceTable.closest('.cep-search-source,.universal-search-native-card,.cep-global-search-result');
    title.textContent = card?.querySelector('.cep-source-title,.cep-source-note-title,.universal-search-native-title,strong')?.textContent.trim() || 'Expanded table';
    const rowCount = Math.max(0, sourceTable.rows.length - (sourceTable.tHead?.rows.length || 1));
    details.textContent = rowCount + (rowCount === 1 ? ' row' : ' rows');
    cancelDrag(); cancelWheelZoom(); baseTableWidth = 0; baseTableHeight = 0;
    const sourceRect = sourceTable.getBoundingClientRect(); const sourceStyle = getComputedStyle(sourceTable);
    // Search cards use compact fonts and may also scale their ancestors.
    // Base the viewer's 100% on readable text, not the compact card preview.
    const textSizes = [];
    const walker = document.createTreeWalker(sourceTable, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (!walker.currentNode.textContent.trim()) continue;
      const size = parseFloat(getComputedStyle(walker.currentNode.parentElement).fontSize);
      if (size > 0) textSizes.push(size);
    }
    textSizes.sort((a,b)=>a-b);
    const bodySize = textSizes[Math.floor(textSizes.length/2)] || parseFloat(sourceStyle.fontSize) || 16;
    const readableFactor = Math.max(1, 16 / bodySize);
    const previewScale = sourceTable.offsetWidth ? sourceRect.width / sourceTable.offsetWidth : 1;
    const dimensionFactor = readableFactor / (previewScale || 1);
    const naturalWidth = Math.max(880, Math.min(1100, sourceRect.width * dimensionFactor));
    table = sourceTable.cloneNode(true); table.querySelectorAll('[id]').forEach(element => element.removeAttribute('id')); table.removeAttribute('id');
    table.style.setProperty('width', `${naturalWidth}px`, 'important');
    table.style.setProperty('min-width', `${naturalWidth}px`, 'important');
    table.style.setProperty('max-width', `${naturalWidth}px`, 'important');
    table.style.setProperty('zoom', '1', 'important');
    table.classList.remove('cep-table-compact'); table.removeAttribute('aria-label'); table.removeAttribute('tabindex');
    table.querySelectorAll('.cep-table-preview-hidden').forEach(row => row.classList.remove('cep-table-preview-hidden'));
    table.querySelectorAll('colgroup').forEach(group => group.remove());
    table.style.setProperty('table-layout','auto','important');
    // Give the expanded display clone a readable, consistent type size.
    for (const element of [table, ...table.querySelectorAll('*')]) {
      element.style.setProperty('font-size', '15px', 'important');
      element.style.setProperty('line-height', '22px', 'important');
    }
    table.style.setProperty('font-family', sourceStyle.fontFamily, 'important');
    const sourceCells = [...sourceTable.querySelectorAll('th,td')]; const clonedCells = [...table.querySelectorAll('th,td')];
    clonedCells.forEach((cell, index) => {
      const sourceCell = sourceCells[index]; if (!sourceCell) return;
      const cellStyle = getComputedStyle(sourceCell);
      for (const property of ['width','min-width','max-width','height']) cell.style.removeProperty(property);
      cell.style.setProperty('white-space', 'normal', 'important');
      cell.style.setProperty('padding', '10px 14px', 'important');
      cell.style.setProperty('text-align', cellStyle.textAlign, 'important');
      cell.style.setProperty('vertical-align', 'top', 'important');
    });
    // Cloned PN words use the shared delegated preview, including on PN itself.
    table.querySelectorAll('.pn-definition[data-pn-definition]').forEach(word=>word.classList.add('cep-shared-definition'));
    [...table.rows].forEach((row, index) => {
      row.classList.remove('cep-table-row-selected'); row.removeAttribute('aria-current');
      if (index < (table.tHead?.rows.length || 1) || row.parentElement.tagName === 'TFOOT') return;
      row.dataset.cepHighlightRow = 'true'; row.tabIndex = 0;
      row.title = 'Click to highlight this row; click again to clear';
    });
    table.classList.add('cep-search-table-zoom-content'); stage.replaceChildren(table); scale = 1;
    previousBodyOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; root.hidden = false; root.showModal();
    const currentTable = table;
    requestAnimationFrame(() => {
      if (root.hidden || table !== currentTable) return;
      baseTableWidth = table.getBoundingClientRect().width; baseTableHeight = table.scrollHeight || sourceRect.height * dimensionFactor;
      fitToWidth(); close.focus();
    });
  };
  const clearRowHighlight = () => {
    table?.querySelectorAll('.cep-table-row-selected').forEach(row => { row.classList.remove('cep-table-row-selected'); row.removeAttribute('aria-current'); });
  };
  const selectRow = row => {
    if (!row || highlightRows.getAttribute('aria-pressed') !== 'true') return;
    const wasSelected = row.classList.contains('cep-table-row-selected');
    clearRowHighlight();
    if (!wasSelected) { row.classList.add('cep-table-row-selected'); row.setAttribute('aria-current','true'); }
  };
  highlightRows.addEventListener('click', () => {
    const enabled = highlightRows.getAttribute('aria-pressed') !== 'true';
    highlightRows.setAttribute('aria-pressed', String(enabled));
    if (!enabled) clearRowHighlight();
  });
  viewport.addEventListener('click', event => {
    if (event.target.closest('a,button,input,select,textarea,.pn-definition,.cep-shared-definition,.cep-xgpt-concept,.xgpt-concept-link')) return;
    if (window.getSelection()?.toString()) return;
    selectRow(event.target.closest('tr[data-cep-highlight-row]'));
  });
  viewport.addEventListener('keydown', event => {
    if (event.target.matches('tr[data-cep-highlight-row]') && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault(); event.stopPropagation(); selectRow(event.target);
    }
  });
  const cancelDrag = installViewerDrag(viewport, () => table, null, true);
  minus.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); setScale(scale - .25); });
  plus.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); setScale(scale + .25); });
  fit.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); fitToWidth(); });
  root.addEventListener('cancel', event => { event.preventDefault(); closeZoom(); });
  reset.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); setScale(1); });
  close.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); closeZoom(); });
  panel.addEventListener('click', event => event.stopPropagation());
  root.addEventListener('click', event => { if (event.target === root) closeZoom(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !root.hidden && (!imageZoomUi || imageZoomUi.root.hidden)) {event.preventDefault();event.stopImmediatePropagation();closeZoom();} },true);
  tableZoomUi = { root, open, close: closeZoom };
  return tableZoomUi;
}

export function openNoteTableZoom(table) {
  if (table) getSearchTableZoomUi().open(table);
}

export function enableSearchTableZoom(table) {
  if (!table || table.dataset.cepSearchTableZoom === 'true') return;
  installViewerStyles();
  table.dataset.cepSearchTableZoom = 'true'; table.tabIndex = 0;
  table.classList.add('cep-table-compact');
  for (const element of [table, ...table.querySelectorAll('*')]) element.style.setProperty('font-size','12px','important');
  const rows = [...table.rows]; const headerRows = table.tHead?.rows.length || 1;
  // Keep merged rows together at the preview boundary.
  let visible = Math.min(rows.length, headerRows + 6);
  for (let i = 0; i < visible; i++) for (const cell of rows[i].cells) visible = Math.min(rows.length, Math.max(visible, cell.rowSpan === 0 ? rows.length : i + cell.rowSpan));
  rows.forEach((row, index) => row.classList.toggle('cep-table-preview-hidden', index >= visible));
  if (!table.parentElement?.nextElementSibling?.classList.contains('cep-table-preview-footer')) {
    const footer = document.createElement('div'); footer.className = 'cep-table-preview-footer';
    const count = document.createElement('span'); count.textContent = Math.max(0,visible-headerRows) + ' of ' + Math.max(0,rows.length-headerRows) + ' rows';
    footer.append(count); table.parentElement?.after(footer);
  }
  table.setAttribute('aria-label', 'Open enlarged table');
  const open = event => { event.preventDefault(); event.stopPropagation(); getSearchTableZoomUi().open(table); };
  table.addEventListener('click', open);
  table.addEventListener('dblclick', event => { event.preventDefault(); event.stopPropagation(); });
  table.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') open(event); });
}

