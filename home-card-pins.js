/* Actual note cards pinned as movable Home widgets. Source notes remain authoritative. */
(() => {
  'use strict';
  if (window.CEPHomeCardPins) return;
  const mainProject='cepx-f9d2a';
  const sources={
    'pn.html':['PN.html','PN','nurseNotes'], 'clinicalnotes.html':['Clinicalnotes.html','Clinical Notes','clinicalNotes','notes-bcba6'],
    'chatgptx.html':['chatgptx.html','Xgpt Notes','notes','notes-chat-c5ff3'],
    'info.html':['info.html','Info','informationNotes'], 'explain.html':['explain.html','Explain','explainNotes'],
    'practicen.html':['practiceN.html','Practice Notes','practiceNNotes'], 'notes.html':['Notes.html','Nurse Notes','notebookNotes'],
    'recalls.html':['recalls.html','Recall','recallNotes'], 'ecg.html':['ECG.html','ECG','ecgNotes'],
    'urgent_care.html':['Urgent_Care.html','Urgent Care','urgentCareNotes'], 'face.html':['face.html','Urgent Care — Head','faceNotes'],
    'hand.html':['Hand.html','Urgent Care — Hand & Wrist','handNotes'], 'sha.html':['Sha.html','Urgent Care — Shoulder & Elbow','upperArmNotes'],
    'abdo.html':['Abdo.html','Urgent Care — Thorax & Abdomen','abdominisNotes'], 'spine.html':['Spine.html','Urgent Care — Back & Spine','spineNotes'],
    'lf.html':['LF.html','Urgent Care — Lower Limb & Foot','footlegNotes'], 'forms.html':['forms.html','Information Links','urlForms']
  };
  const secondaryApps={
    'notes-bcba6':{name:'clinical-notes',config:{apiKey:'AIzaSyDcM4E3wFhjUwZBYbnZoi1AAQtMe7TzNL8',authDomain:'notes-bcba6.firebaseapp.com',projectId:'notes-bcba6',appId:'1:101524739050:web:7e5fe1c8fa224d69909893'}},
    'notes-chat-c5ff3':{name:'notes-chat',config:{apiKey:'AIzaSyDtv3x9PAMzZUW6yVuUSLgLzA0ejcDidF4',authDomain:'notes-chat-c5ff3.firebaseapp.com',projectId:'notes-chat-c5ff3',appId:'1:597780727252:web:8407eb4096dbe301d74241'}}
  };
  const page=(location.pathname.split('/').pop()||'').toLowerCase(), home=page==='home.html'&&new URLSearchParams(location.search).get('cepSearchEmbed')!=='1';
  if (!home && page!=='home.html' && page!=='home-search-window.html' && !sources[page]) return;
  const cacheKey='cep-home-card-pins:v1', layoutKey='cep-home-card-pin-layout:v1';
  const selector='.cep-search-source,.note-card[data-id],.note-tile[data-id],.chatBubble[data-home-pin-id],.file-item[data-id]';
  const cardPinActions=new WeakMap();
  const widgets=new Map(), sourceWatches=new Map(), authWatches=new Map();
  let pins=new Map(), readyStore, layer=12030, renderQueued=false, homeUnsubscribe, homeActive=false, lifecycle=0;
  try { pins=new Map(JSON.parse(localStorage.getItem(cacheKey)||'[]').map(pin=>[pin.key,pin])); } catch {}
  const icon='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 3 6 6-4 1-3 5-2 1-4-4 1-2 5-3Z"/><path d="m9 15-6 6"/></svg>';
  function message(text) {
    let status=document.getElementById('cep-home-pin-status');
    if(!status){status=document.createElement('div');status.id='cep-home-pin-status';status.setAttribute('role','status');document.body.append(status);}
    status.textContent=text;clearTimeout(message.timer);message.timer=setTimeout(()=>status.remove(),2200);
  }
  let cacheTimer;
  function changed(immediate=false) {
    clearTimeout(cacheTimer);
    const persist=()=>{try{localStorage.setItem(cacheKey,JSON.stringify([...pins.values()]));}catch{}};
    if(immediate)persist();else cacheTimer=setTimeout(persist,120);
    updateButtons();if(home)queueRender();
  }
  async function store() {
    if (!readyStore) readyStore=(async()=>{
      if(!window.CEP_AUTH_READY)throw Error('Sign in before pinning a card.');
      await window.CEP_AUTH_READY;
      const [apps,fs,auth]=await Promise.all([
        import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js'),
        import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js')
      ]);
      const app=apps.getApps().find(app=>app.options.projectId===mainProject);
      if(!app || !auth.getAuth(app).currentUser)throw Error('Sign in before pinning a card.');
      return {apps,fs,auth,db:fs.getFirestore(app)};
    })().catch(error=>{readyStore=null;throw error;});
    return readyStore;
  }
  const keyFor=(file,id)=>file.toLowerCase()+'_'+encodeURIComponent(id);
  function cleanHtml(html) {
    if(!window.CEPSecurity?.sanitizeHTML)throw Error('The note formatting helper is still loading. Try again.');
    return window.CEPSecurity.sanitizeHTML(html);
  }
  function identify(card) {
    if(card.closest('.cep-home-pin,.cep-note-popup,.pn-edit-popup,#cep-home-pin-status'))return null;
    const file=card.dataset.sourceFile?.toLowerCase()||page;
    const source=sources[file];if(!source)return null;
    let id=card.dataset.id||card.dataset.homePinId;
    if(!id && card.matches('a[href]')) {
      try {id=new URLSearchParams(new URL(card.href).hash.slice(1)).get('cepId');}catch{}
    }
    return id ? {file:source[0],id,key:keyFor(source[0],id),source} : null;
  }
  function snapshot(card, identity) {
    // Search cards retain their original record, avoiding compact preview sizes
    // and temporary search-match highlights in the pinned note.
    const original=card.__cepSourceEntry;
    if(original?.record?.data){
      const data={...original.record.data};
      for(const key of ['time','timestamp','createdAt','updatedAt'])if(typeof data[key]?.toDate==='function')data[key]=data[key].toDate().toISOString();
      const html=String(data.content??data.note??data.textHtml??data.text??original.richHtml??'');
      const text=identity.file.toLowerCase()==='notes.html'?String(data.text||''):plainHtml(html);
      return {...original,file:identity.file,id:identity.id,sourceTitle:identity.source[1],text,displayText:text,richHtml:html,record:{id:identity.id,data}};
    }
    const title=card.querySelector('.note-title,.cep-source-title,.cep-source-note-title,.universal-search-native-title,strong');
    const body=card.querySelector('.note-content,.note-text,.note-display,.cep-source-content,.cep-source-text,.cep-source-note-content,.cep-source-note-text,.cep-xgpt-rich-content,.xgpt-rich-snippet')||card;
    const clone=body.cloneNode(true);
    clone.querySelectorAll('.cep-home-pin-indicator,.cep-home-pin-tools,.note-actions,.note-card-controls,.card-controls,.btn-group,.note-icon-actions,.timestamp,button,input,textarea,select,script,style').forEach(node=>node.remove());
    clone.querySelectorAll('mark.cep-search-match,mark.underlineMatch,.search-highlight').forEach(mark=>mark.replaceWith(...mark.childNodes));
    clone.querySelectorAll('[contenteditable]').forEach(node=>node.removeAttribute('contenteditable'));
    const html=cleanHtml(clone.innerHTML), text=body.innerText||clone.textContent||'';
    const image=[...card.querySelectorAll('img')].find(img=>!img.closest('.note-actions,.note-icon-actions'))?.src||'';
    const url=card.dataset.homePinUrl||card.querySelector('.note-url a[href],.cep-source-url a[href],.view-mode>a[href]')?.href||'';
    const label=title?.textContent.trim()||text.trim().split('\n')[0].slice(0,100)||'Pinned note';
    const kind=identity.file.toLowerCase();
    const data={title:label,image:html.includes(image)&&image?'':image,url};
    if(kind==='chatgptx.html')data.content=html;
    else if(['notes.html','info.html','explain.html','practicen.html'].includes(kind)){data.text=kind==='notes.html'?text:html;if(kind==='notes.html')data.textHtml=html;}
    else data.note=html;
    if(identity.file.toLowerCase()==='forms.html'){data.note=card.querySelector('.view-mode em')?.textContent||'';data.openExternally=card.dataset.formExternal==='true';}
    return {file:identity.file,id:identity.id,sourceTitle:identity.source[1],title:label,text,displayText:text,richHtml:html,record:{id:identity.id,data}};
  }
  function sourceAppearance(card){
    const surface=card.querySelector(':scope > .cep-source-surface,:scope > .cep-source-chat,:scope > .cep-source-form')||card;
    const style=getComputedStyle(surface),solid=style.getPropertyValue('--card-solid').trim();
    const notebook=card.matches('.note-tile')||!!card.closest('[data-source-file="notes.html"]');
    const palette=(notebook?window.getCepNoteColorPalette?.():null)||window.getCepThemePalette?.()||[];
    return {theme:document.documentElement.dataset.xlyneveColorTheme||'original',
      paletteIndex:palette.findIndex(colour=>colour.solid.toLowerCase()===solid.toLowerCase()),
      background:style.background,color:style.color,
      solid,glass:style.getPropertyValue('--card-glass').trim(),ink:style.getPropertyValue('--card-ink').trim(),outline:style.getPropertyValue('--card-outline').trim()};
  }
  function legacySourceAppearance(entry,key,theme){
    let cached;
    try { cached=JSON.parse(localStorage.getItem('cep-home-card-appearance:v1')||'{}')?.[key]?.[theme]; } catch {}
    const saved=cached?.theme===theme?cached:entry.appearance;
    return saved?.theme===theme?saved:null;
  }
  function applySourceAppearance(card,entry,key){
    const theme=document.documentElement.dataset.xlyneveColorTheme||'original';
    const saved=entry.sourceCardAppearance;
    const surface=card.querySelector('.cep-source-surface,.cep-source-chat,.cep-source-form')||card;
    // Quick pins have no captured appearance. Resolve the live notebook
    // record just as Notes.html does, including subsequent swatch changes.
    if(entry.file?.toLowerCase()==='notes.html'){
      const note=entry.record?.data||{};
      const colour=window.getCepNoteColor?.({...note,color:note.color||entry.cardColour});
      if(colour){
        for(const target of new Set([card,surface])){
          target.dataset.sharedPaletteColor='true';
          target.dataset.cepThemeColorIndex=String(colour.paletteIndex);
          target.style.setProperty('--card-solid',colour.solid);
          target.style.setProperty('--card-glass',colour.solid);
          target.style.setProperty('--card-ink',colour.ink);
          target.style.setProperty('--card-outline',colour.outline||colour.solid);
          target.style.setProperty('background',colour.solid,'important');
          target.style.setProperty('color',colour.ink,'important');
        }
        return;
      }
    }
    // Older pins stored colour in entry.appearance or a per-theme local cache.
    const legacy=(!saved || saved.theme!==theme)?legacySourceAppearance(entry,key,theme):null;
    if(legacy){
      const background=legacy.backgroundColor,ink=legacy.color;
      if(typeof background==='string' && CSS.supports('background-color',background)){
        surface.style.setProperty('background-color',`var(--cep-card-surface, ${background})`,'important');
        surface.style.setProperty('--card-solid',background);
      }
      const image=legacy.backgroundImage;
      const safeImage=typeof image==='string' && /^(?:(?:repeating-)?(?:linear|radial|conic)-gradient\(|none$)/i.test(image) && !/\b(?:url|image-set|image|paint)\s*\(/i.test(image) && CSS.supports('background-image',image);
      surface.style.setProperty('background-image',safeImage&&theme!=='vintage-pastel'?image:'none','important');
      if(typeof ink==='string' && CSS.supports('color',ink)){
        surface.style.setProperty('color',ink,'important');
        surface.style.setProperty('--card-ink',ink);
        surface.style.setProperty('-webkit-text-fill-color','currentColor','important');
      }
      surface.dataset.sharedPaletteColor='true';
      return;
    }
    if(!saved)return;
    const palette=(entry.file?.toLowerCase()==='notes.html'?window.getCepNoteColorPalette?.():null)||window.getCepThemePalette?.()||[],colour=saved.paletteIndex>=0?palette[saved.paletteIndex%palette.length]:null;
    if(saved.paletteIndex>=0)surface.dataset.cepThemeColorIndex=String(saved.paletteIndex);
    const sameTheme=saved.theme===(document.documentElement.dataset.xlyneveColorTheme||'original');
    const tokens=sameTheme?saved:colour?{solid:colour.solid,glass:`rgba(${colour.rgb}, .74)`,ink:colour.ink,outline:colour.outline||''}:null;
    if(tokens)for(const key of ['solid','glass','ink','outline'])if(tokens[key])surface.style.setProperty('--card-'+key,tokens[key]);
    if(sameTheme){surface.style.setProperty('background',`var(--cep-card-surface, ${saved.background})`,'important');surface.style.setProperty('color',saved.color,'important');}
    surface.dataset.sharedPaletteColor='true';
  }
  async function pin(card,identity) {
    const entry={...snapshot(card,identity),sourceCardAppearance:sourceAppearance(card)}, previous=pins.get(identity.key);
    const value={key:identity.key,file:identity.file,sourceId:identity.id,collection:identity.source[2],project:identity.source[3]||mainProject,
      pinnedAt:previous?.pinnedAt||Date.now(),entry};
    const {db,fs}=await store();
    await fs.setDoc(fs.doc(db,'homePinnedCards',identity.key),JSON.parse(JSON.stringify(value)));
    pins.set(value.key,value);changed(true);message('Pinned to Home');
  }
  // Save the source and its Home reference together, so neither can be orphaned.
  async function createPinnedNote(file, title, text, paletteIndex) {
    const source = sources[file.toLowerCase()];
    if (!home || !source || !['notebookNotes','informationNotes','recallNotes','nurseNotes','explainNotes'].includes(source[2])) {
      throw Error('Unsupported note section.');
    }
    const [sourceFile, sourceTitle, collection] = source;
    const {db, fs} = await store();
    const ref = fs.doc(fs.collection(db, collection));
    const id = ref.id;
    const key = keyFor(sourceFile, id);
    const safe = document.createElement('div');
    safe.textContent = text;
    const richHtml = safe.innerHTML.replace(/\r?\n/g, '<br>');
    const now = new Date();
    const notebook = collection === 'notebookNotes';
    let data;
    if (notebook) {
      const colour = Number.isInteger(paletteIndex) && window.getCepNoteColorPalette?.()[paletteIndex];
      data = {text, textHtml:richHtml, color:colour?.solid || '#C0B7BB', date:now.toISOString()};
      if (colour) data.paletteIndex = paletteIndex;
    } else if (collection === 'informationNotes') {
      data = {title, text:richHtml, url:'', image:'', timestamp:now.getTime()};
    } else if (collection === 'explainNotes') {
      data = {title, text:richHtml, url:'', timestamp:now.toISOString()};
    } else {
      data = {title, note:richHtml, url:'', image:'', time:now.toISOString()};
    }
    const entry = {
      file:sourceFile, id, focusId:id, sourceTitle, title:title || text.split('\n')[0].slice(0,100),
      text, displayText:text, richHtml, cardColour:data.color || '',
      record:{id, data}, destinationUrl:sourceFile+'#cepId='+encodeURIComponent(id)
    };
    const pin = {key, file:sourceFile, sourceId:id, collection, project:mainProject, pinnedAt:now.getTime(), entry};
    const batch = fs.writeBatch(db);
    batch.set(ref, notebook ? {...data, date:fs.serverTimestamp()} : data);
    batch.set(fs.doc(db,'homePinnedCards',key), pin);
    await batch.commit();
    pins.set(key, pin);
    changed(true);
    window.invalidateCepSearchCache?.('main:'+collection);
    message('Saved and pinned to Home');
  }
  async function unpin(key) {
    const {db,fs}=await store();await fs.deleteDoc(fs.doc(db,'homePinnedCards',key));pins.delete(key);changed(true);message('Removed from Home');
  }
  function updateButton(button) {
      const active=pins.has(button.dataset.pinKey);button.classList.toggle('is-pinned',active);
      button.closest('[data-home-pin-available]')?.toggleAttribute('data-home-pin-active',active);
      button.title=active?'Unpin from Home':'Pin to Home';button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',String(active));
      const label=button.querySelector('.cep-home-pin-label');if(label&&label.textContent!==button.title)label.textContent=button.title;
      const indicator=button.closest('.cep-home-pin-tools')?._indicator;if(indicator)indicator.hidden=!active;
  }
  function updateButtons(){document.querySelectorAll('.cep-home-pin-button').forEach(updateButton);}
  function attach(card) {
    if(card.querySelector('.cep-home-pin-button') || card.matches('.editing-note,.is-editing') || card.closest('[contenteditable="true"]'))return;
    const identity=identify(card);if(!identity)return;
    const button=document.createElement('button');button.type='button';button.className='cep-home-pin-button';
    button.dataset.pinKey=identity.key;button.innerHTML=icon;
    const surface=card.querySelector(':scope > .cep-source-surface,:scope > .cep-source-chat,:scope > .cep-source-form')||card;
    surface.dataset.homePinAvailable='true';
    const tools=document.createElement('div');tools.className='cep-home-pin-tools';
    const more=document.createElement('button');more.type='button';more.className='cep-home-pin-more';more.textContent='⋯';more.setAttribute('aria-label','Note options');more.setAttribute('aria-expanded','false');
    const label=document.createElement('span');label.className='cep-home-pin-label';button.append(label);
    tools.append(more,button);surface.append(tools);
    const title=card.querySelector('.note-title,.cep-source-title,.cep-source-note-title,.universal-search-native-title,strong');
    const indicator=document.createElement('span');indicator.className='cep-home-pin-indicator';indicator.innerHTML=icon;indicator.title='Pinned to Home';indicator.setAttribute('aria-label','Pinned to Home');
    if(title)title.append(indicator);else tools.append(indicator);
    tools._indicator=indicator;
    const showMenu=()=>{
      closePinMenu();
      const menu=document.createElement('div');menu.id='cep-home-pin-menu';menu.setAttribute('role','group');menu.setAttribute('aria-label','Note options');
      const view=document.createElement('button');view.type='button';view.textContent='View full card';
      view.onclick=async event=>{event.stopPropagation();closePinMenu();try{const entry=snapshot(card,identity);const helpers=await import('./universal-search-overlay.js?v=57');helpers.openClinicalPinPreview(entry,card);}catch(error){message('Could not open note: '+error.message);}};
      const action=document.createElement('button');action.type='button';action.textContent=button.title;
      action.onclick=event=>{event.stopPropagation();closePinMenu();button.dispatchEvent(new CustomEvent('cep-pin-click'));};
      // Isolate compact menu actions from theme rules that turn all buttons into raised tiles.
      const root=menu.attachShadow({mode:'open'}),style=document.createElement('style');
      style.textContent=`
        :host{display:flex!important;align-items:center!important;width:max-content!important;max-width:calc(100vw - 16px)!important;background:var(--clinical-panel,#fff)!important;color:var(--theme-ink,#333)!important;border:1px solid var(--clinical-edge,#ddd)!important;border-radius:10px!important;padding:4px!important;box-shadow:0 4px 18px #00000018!important;}
        button{display:block;box-sizing:border-box;width:auto;flex:1;min-height:36px;margin:0;padding:8px 12px;border:0;border-radius:6px;background:transparent;color:inherit;font:400 13px/1.4 system-ui,sans-serif;text-align:left;cursor:pointer;white-space:nowrap;}
        button:hover,button:focus-visible{background:var(--clinical-accent,#f3f3f3);color:var(--clinical-accent-ink,inherit);outline:none;}
        button+button{border-left:1px solid var(--clinical-edge,#ddd);border-top-left-radius:0;border-bottom-left-radius:0;}
        button:active{background:var(--clinical-accent,#eaeaea);color:var(--clinical-accent-ink,inherit);}
        @media(pointer:coarse){button{min-height:44px;}}
      `;
      root.append(style,view,action);document.body.append(menu);
      const rect=card.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(rect.left+(rect.width-menu.offsetWidth)/2,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(8,Math.min(rect.bottom-menu.offsetHeight-8,innerHeight-menu.offsetHeight-8))+'px';view.focus();
    };
    cardPinActions.set(card,()=>{closePinMenu();if(!button.disabled)button.dispatchEvent(new CustomEvent('cep-pin-click'));});
    more.addEventListener('cep-pin-menu',showMenu);
    more.addEventListener('pointerdown',event=>event.stopPropagation());
    card.addEventListener('keydown',event=>{if(event.target===card&&event.shiftKey&&event.key==='F10'){event.preventDefault();event.stopImmediatePropagation();showMenu();}},true);
    if(!card.hasAttribute('tabindex'))card.tabIndex=0;
    card.setAttribute('aria-description','Shift-click outside concept links to pin or unpin from Home. On touch screens use Note options. Keyboard: Shift+F10.');
    card.setAttribute('aria-keyshortcuts','Shift+F10');
    if(card.classList.contains('cep-clinical-search-pin')){
      card.setAttribute('aria-description','Click to copy. Press and hold, or press Space, to view the full note. Shift-click outside concept links to pin or unpin from Home.');
      card.setAttribute('aria-keyshortcuts','Space Shift+F10');
    }
    button.addEventListener('cep-pin-click',async event=>{
      event.preventDefault();event.stopPropagation();button.disabled=true;
      try {if(pins.has(identity.key))await unpin(identity.key);else await pin(card,identity);}
      catch(error){message('Could not save the Home pin: '+error.message);}
      finally{button.disabled=false;}
    });
    // Prevent source-card copy/navigation handlers from receiving pin clicks.
    button.addEventListener('pointerdown',event=>event.stopPropagation());
    updateButton(button);
  }
  // Window capture runs before card-copy handlers and the search backdrop.
  window.addEventListener('click',event=>{
    if(!event.shiftKey||event.button!==0||!(event.target instanceof Element))return;
    // Authored [[concept]] links keep their own Shift-click action, including nested labels.
    if(event.target.closest('a.conceptLink,.cep-xgpt-concept,.xgpt-concept-link,[data-concept]'))return;
    if(event.target.closest('button,input,textarea,select,[contenteditable="true"],.editing-note,.is-editing,#cep-home-pin-menu'))return;
    const card=event.target.closest(selector),toggle=card&&cardPinActions.get(card);
    if(!toggle)return;event.preventDefault();event.stopImmediatePropagation();toggle();
  },true);
  function closePinMenu(){document.getElementById('cep-home-pin-menu')?.remove();document.querySelectorAll('.cep-home-pin-more[aria-expanded="true"]').forEach(el=>el.setAttribute('aria-expanded','false'));}
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){const trigger=document.querySelector('.cep-home-pin-more[aria-expanded="true"]');closePinMenu();trigger?.focus();}});
  document.addEventListener('click',event=>{
    const more=event.target.closest('.cep-home-pin-more');
    if(more){event.preventDefault();event.stopImmediatePropagation();more.dispatchEvent(new CustomEvent('cep-pin-menu'));return;}
    if(!event.target.closest('#cep-home-pin-menu'))closePinMenu();
    const button=event.target.closest('.cep-home-pin-button');
    if(!button)return;event.preventDefault();event.stopImmediatePropagation();
    // Invoke the button handler after stopping ancestor capture-copy listeners.
    if(!button.disabled)button.dispatchEvent(new CustomEvent('cep-pin-click'));
  },true);
  // Dedicated event avoids re-dispatching a DOM click to copyable cards.
  function scan(root) {
    const cards=[];if(root.nodeType===1&&root.matches(selector))cards.push(root);
    root.querySelectorAll?.(selector).forEach(card=>cards.push(card));
    for(const card of cards)attach(card);
  }
  function layout() {try{
    const all=JSON.parse(localStorage.getItem(layoutKey)||'{}');let restored=false;
    for(const [key,saved] of Object.entries(all))if(saved.view){
      all[key]={...(saved.view.compact||saved)};delete all[key].view;restored=true;
    }
    if(restored)localStorage.setItem(layoutKey,JSON.stringify(all));
    return all;
  }catch{return {};}}
  const device=()=>innerWidth<=760?'mobile':'desktop';
  // Desktop pins use document coordinates so they travel with Home on scroll.
  const pinPageWidth=()=>document.documentElement.clientWidth||innerWidth;
  const pinPageHeight=()=>Math.max(innerHeight,document.documentElement.scrollHeight,document.body?.scrollHeight||0);
  function saveLayout(key,widget,geometry=true) {
    if(!widget.isConnected||widget._mobileMounted)return;
    const all=layout(),previous=all[device()+':'+key];all[device()+':'+key]={left:geometry||!previous?widget.offsetLeft:previous.left,top:geometry||!previous?widget.offsetTop:previous.top,width:geometry||!previous?widget.offsetWidth:previous.width,height:geometry||!previous?widget.offsetHeight:previous.height,zoom:widget._zoom||1,contentFit:widget._heightFitted?4:0,scrollTop:widget._scrollTop??previous?.scrollTop??0};
    const next=all[device()+':'+key];
    const anchor=window.CEPHomeWidgetLayout;
    if(anchor)next.homeAnchor=(!geometry&&previous?.homeAnchor)||anchor.capture({left:widget.offsetLeft,top:widget.offsetTop,width:widget.offsetWidth});
    try{localStorage.setItem(layoutKey,JSON.stringify(all));}catch{}
  }
  let scrollSaveTimer;
  function savePinScrollPositions(){
    clearTimeout(scrollSaveTimer);
    if(!home)return;
    const all=layout();let changed=false;
    for(const [key,widget] of widgets){
      if(widget._scrollTop===undefined)continue;
      const saved=all[device()+':'+key];if(!saved||saved.scrollTop===widget._scrollTop)continue;
      saved.scrollTop=widget._scrollTop;changed=true;
    }
    if(changed)try{localStorage.setItem(layoutKey,JSON.stringify(all));}catch{}
  }
  function place(widget, saved, index) {
    widget._heightFitted=saved?.contentFit===4;
    widget._zoom=Math.max(.1,Math.min(2,Number(saved?.zoom)||1));
    const width=Math.min(Math.max(saved?.width||310,64),pinPageWidth()-8),height=Math.min(Math.max(saved?.height||230,40),innerHeight-8);
    const left=Math.max(0,Math.min(saved?.left??(pinPageWidth()-width-16-index*18),pinPageWidth()-width));
    const top=Math.max(0,saved?.top??(Math.min(380,innerHeight*.48)+index*24));
    const position=window.CEPHomeWidgetLayout?.restore(saved?.homeAnchor,width)||{left,top};
    Object.assign(widget.style,{width:width+'px',height:height+'px',left:position.left+'px',top:position.top+'px'});
    if(device()==='desktop'&&window.CEPHomeWidgetLayout&&widget.dataset.pinKey&&!saved?.homeAnchor)saveLayout(widget.dataset.pinKey,widget,false);
  }
  function canRender(){return window.renderSourceSearchCard && window.applySourceSearchSkin && window.installSearchCardInteractions;}
  function plainHtml(html) {
    const root=document.createElement('div');window.CEPSecurity.setHTML(root,html);
    const blocks=new Set(['DIV','P','LI','TR','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','PRE']);
    function read(parent){let text='';for(const node of parent.childNodes){
      if(node.nodeType===3){text+=node.nodeValue;continue;}
      if(node.nodeType!==1||node.matches('script,style,button,input,textarea,select'))continue;
      if(node.tagName==='BR'){text+='\n';continue;}
      const block=blocks.has(node.tagName);if(block&&text&&!text.endsWith('\n'))text+='\n';
      if(node.matches('td,th')&&text&&!text.endsWith('\n'))text+='\t';
      const value=read(node);text+=value;if(block&&(!value||!text.endsWith('\n')))text+='\n';
    }return text;}return read(root).replace(/^\n+|\n+$/g,'');
  }
  function entryFromData(pin,data) {
    const html=String(data.content??data.note??data.textHtml??data.text??'');const title=String(data.title||pin.entry.title||'Pinned note');
    const text=pin.file.toLowerCase()==='notes.html'?String(data.text||''):plainHtml(html);
    return {...pin.entry,title,richHtml:html,text,displayText:text,
      record:{id:pin.sourceId,data}};
  }
  function withoutPreviewTools(html) {
    if(typeof html!=='string'||(!html.includes('data-cep-search-table-zoom')&&!html.includes('cep-table-preview-footer')))return html;
    const clone=document.createElement('div');window.CEPSecurity.setHTML(clone,html);
    clone.querySelectorAll('.cep-table-preview-footer').forEach(footer=>footer.remove());
    clone.querySelectorAll('.cep-table-preview-hidden').forEach(row=>row.classList.remove('cep-table-preview-hidden'));
    clone.querySelectorAll('table').forEach(table=>delete table.dataset.cepSearchTableZoom);
    return clone.innerHTML;
  }
  function freezePinTableLayout(card){
    // Measure once at natural size. Changing viewport width while zooming must
    // never redistribute the table's columns or wrap each cell differently.
    for(const table of card.querySelectorAll('table')){
      table.style.setProperty('table-layout','auto','important');
      table.style.setProperty('width','max-content','important');
      table.style.setProperty('min-width','0','important');
      table.style.setProperty('max-width','none','important');
    }
    for(const table of card.querySelectorAll('table')){
      const width=Math.ceil(table.getBoundingClientRect().width);
      if(width)table.style.setProperty('width',width+'px','important');
    }
  }
  function applyPinZoom(widget){
    const card=widget.querySelector('.cep-home-pin-card');if(!card)return;
    const scale=innerWidth<=760?1:(widget._zoom||1);
    card.style.zoom='1';card.style.transformOrigin='top left';card.style.transform='scale('+scale+')';card.style.width=(100/scale)+'%';card.style.height=(100/scale)+'%';
    for(const button of widget.querySelectorAll('.cep-pin-zoom-corner'))button.title=button.getAttribute('aria-label')+' ('+Math.round((widget._zoom||1)*100)+'%)';
    updatePinOverflow(widget);
  }
  function setPinZoom(widget,key,value){
    widget._zoom=Math.max(.1,Math.min(2,Math.round(value*100)/100));applyPinZoom(widget);saveLayout(key,widget,false);
  }
  function sizeCornerControl(button){
    for(const property of ['width','height','min-width','min-height','max-width','max-height'])button.style.setProperty(property,'3mm','important');
    button.style.setProperty('box-sizing','border-box','important');
    button.style.setProperty('padding','0','important');
    const bottom=button.classList.contains('cep-home-pin-resize');
    button.style.setProperty(bottom?'bottom':'top','8px','important');
    button.style.setProperty(button.classList.contains('cep-pin-zoom-out')?'left':'right','8px','important');
    button.style.setProperty('flex','0 0 3mm','important');
    for(const [property,value] of Object.entries({
      'border-radius':'50%','background':'color-mix(in srgb,var(--clinical-accent,var(--quick-accent,#b8adc9)) 55%,var(--clinical-panel,#fff))',
      'color':'var(--cep-pin-ink,var(--theme-ink,#39353a))',
      'border':'1px solid color-mix(in srgb,currentColor 35%,transparent)',
      'box-shadow':'none','appearance':'none',
      'clip-path':'circle(50%)'
    }))button.style.setProperty(property,value,'important');
  }
  function installPinZoom(widget,key){
    const controls=document.createElement('div');controls.className='cep-pin-zoom-controls';controls.setAttribute('role','group');controls.setAttribute('aria-label','Pinned note zoom');
    for(const [direction,step]of [['out',-.1],['in',.1]]){
      const button=document.createElement('button');button.type='button';button.className='cep-pin-zoom-corner cep-pin-zoom-'+direction;button.setAttribute('aria-label','Zoom '+direction+' pinned note');
      sizeCornerControl(button);
      button.onclick=event=>{event.preventDefault();event.stopPropagation();setPinZoom(widget,key,(widget._zoom||1)+step);};controls.append(button);
    }
    widget.append(controls);
    widget.addEventListener('wheel',event=>{if(innerWidth<=760||!event.ctrlKey)return;event.preventDefault();event.stopPropagation();setPinZoom(widget,key,(widget._zoom||1)+(event.deltaY>0?-.1:.1));},{passive:false});
  }
  function updatePinOverflow(widget){
    const surface=widget.querySelector('.cep-source-surface,.cep-source-chat,.cep-source-form');if(!surface)return;
    const rect=surface.getBoundingClientRect(),scale=surface.offsetHeight?rect.height/surface.offsetHeight:1;
    const edge=rect.top+(surface.clientTop+surface.clientHeight)*scale;
    const bottom=Math.max(...[...surface.children].map(node=>node.getBoundingClientRect().bottom+surface.scrollTop*scale));
    surface.style.setProperty('overflow-y',bottom<=edge+1?'hidden':'auto','important');
  }
  function bindPinHighlights(card,pin) {
    const key='cep-pin-rows:v1:'+pin.key+':'+pin.pinnedAt;
    const tables=[...card.querySelectorAll('table')];
    if(!tables.length)return;
    if(!document.getElementById('cep-pin-row-style')){
      const style=document.createElement('style');
      style.id='cep-pin-row-style';
      style.textContent=`
        html:root:root:root:root:root:root:root:root:root:root body .cep-home-pin .cep-home-pin-card tr.cep-pin-selected > :is(td,th) {
          --cep-cell-body:var(--clinical-accent,var(--page-header-solid,#b9a3cd))!important;
          --cep-cell-heading:var(--cep-cell-body)!important;
          background:var(--cep-cell-body)!important;
        }
        html:root:root:root:root:root:root:root:root:root:root body .cep-home-pin .cep-home-pin-card tr.cep-pin-selected > :is(td,th),
        html:root:root:root:root:root:root:root:root:root:root body .cep-home-pin .cep-home-pin-card tr.cep-pin-selected > :is(td,th) :not(mark,mark *,[style*="background"],[style*="background"] *) {
          color:var(--clinical-accent-ink,var(--page-header-ink,#302b34))!important;
          -webkit-text-fill-color:currentColor!important;
        }`;
      document.head.append(style);
    }
    // Avoid retaining note text or applying an old index to changed content.
    function signature(table){
      let hash=2166136261;
      for(const row of table.rows)for(const cell of row.cells){
        const value=cell.textContent.trim()+'\x1f';
        for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619);
      }
      return table.rows.length+':'+hash;
    }
    let saved={};
    try{saved=JSON.parse(localStorage.getItem(key))||{};}catch{}
    tables.forEach((table,index)=>{
      const stamp=signature(table);
      const show=selected=>Array.from(table.rows).forEach((row,i)=>row.classList.toggle('cep-pin-selected',i===selected));
      show(saved[index]?.stamp===stamp?saved[index].row:-1);
      table.addEventListener('cep-pin-row-change',event=>{
        const row=event.detail;
        show(row);
        if(row<0)delete saved[index];
        else saved[index]={stamp,row};
        try{
          if(Object.keys(saved).length)localStorage.setItem(key,JSON.stringify(saved));
          else localStorage.removeItem(key);
        }catch{}
      });
    });
  }
  function paint(widget,pin) {
    widget._stickyTitleResize?.disconnect();
    const content=widget.querySelector('.cep-home-pin-content');
    const previousSurface=content.querySelector('.cep-source-surface,.cep-source-chat,.cep-source-form');
    const scrollTop=widget._restoringScrollTop??previousSurface?.scrollTop??widget._scrollTop??layout()[device()+':'+pin.key]?.scrollTop??0;
    widget._scrollTop=scrollTop;
    content.replaceChildren();
    const card=document.createElement('div');card.className='cep-home-pin-card';
    const entry={...pin.entry,richHtml:withoutPreviewTools(pin.entry.richHtml),record:{...pin.entry.record,data:{...pin.entry.record?.data}}};
    for(const field of ['note','content','text'])if(!(field==='text'&&entry.file.toLowerCase()==='notes.html'))entry.record.data[field]=withoutPreviewTools(entry.record.data[field]);
    widget.setAttribute('aria-label','Pinned note: '+entry.title);
    if(pin.missing){
      const missing=document.createElement('p');
      missing.className='cep-home-pin-missing';
      missing.textContent='The original note was deleted.';
      const remove=document.createElement('button');
      remove.type='button';
      remove.textContent='Unpin from Home';
      remove.style.cssText='display:block;margin:8px auto;padding:8px 12px;border-radius:10px;background:#57438c;color:white;-webkit-text-fill-color:white;cursor:pointer;border:0;';
      remove.onclick=async event=>{
        event.stopPropagation();
        if(remove.disabled)return;
        remove.disabled=true;
        try{await unpin(pin.key);}
        catch{remove.disabled=false;message('Could not unpin. Please try again.');}
      };
      content.append(missing,remove);
      widget.style.setProperty('--cep-pin-ink',getComputedStyle(missing).color);
      return;
    }
    if(entry.file.toLowerCase()==='chatgptx.html') {
      const body=document.createElement('div');body.className='cep-xgpt-rich-content';
      if(window.renderXgptSearchRichContent)window.renderXgptSearchRichContent(body,entry.richHtml,[]);
      else window.CEPSecurity.setHTML(body,entry.richHtml);
      card.append(body);
    } else if(!window.renderSourceSearchCard(card,entry,[]))window.CEPSecurity.setHTML(card,entry.richHtml);
    window.applySourceSearchSkin(card,entry);
    applySourceAppearance(card,entry,pin.key);
    const embeddedTitle=card.querySelector('.cep-source-note-display > :first-child');
    const pinnedTitle=card.querySelector('.cep-source-title,.cep-source-note-title,.universal-search-native-title,.note-title,.cep-chat-note-title,.cep-source-view > strong')||
      (embeddedTitle?.matches('b,strong')&&embeddedTitle.textContent.trim()===entry.title?embeddedTitle:null);
    if(pinnedTitle){
      pinnedTitle.classList.add('cep-home-pin-sticky-title');
      pinnedTitle.style.setProperty('text-align','center','important');
      pinnedTitle.style.setProperty('display','block','important');
      pinnedTitle.style.setProperty('width','100%','important');
      pinnedTitle.style.setProperty('box-sizing','border-box','important');
      for(const side of ['left','right'])pinnedTitle.style.setProperty('padding-'+side,'0','important');
    }
    window.installSearchCardInteractions(card,{copyText:entry.displayText||entry.text,copyHtml:window.getSearchCopyHtml?.(entry)||entry.richHtml});
    // Home pins show the full saved table, not the six-row search preview.
    // Saved editor widths must not force short cells to stay wide on Home.
    card.querySelectorAll('table,colgroup,col,td,th').forEach(node=>{
      node.removeAttribute('width');
      for(const property of ['width','min-width','max-width'])node.style.removeProperty(property);
      if(node.tagName==='TABLE')node.style.removeProperty('table-layout');
    });
    // Search preparation sets inline !important wrapping, which beats CSS rules.
    card.querySelectorAll('td,th').forEach(cell=>{
      const numeric=/^[+−-]?\d+(?:[.,]\d+)*(?:%|\s*°[CF]?)?$/.test(cell.textContent.trim());
      for(const node of [cell,...cell.querySelectorAll('*')]){
        node.style.setProperty('overflow-wrap','normal','important');
        node.style.setProperty('word-break','normal','important');
        if(numeric)node.style.setProperty('white-space','nowrap','important');
      }
    });
    card.querySelectorAll('.cep-table-preview-hidden').forEach(row=>row.classList.remove('cep-table-preview-hidden'));
    card.querySelectorAll('.cep-table-preview-footer,.cep-source-card-date,.timestamp').forEach(node=>node.remove());
    content.append(card);widget.setAttribute('aria-label','Pinned note: '+entry.title);
    bindPinHighlights(card,pin);
    freezePinTableLayout(card);
    applyPinZoom(widget);
    const surface=card.querySelector('.cep-source-surface,.cep-source-chat,.cep-source-form')||card;
    if(pinnedTitle){
      pinnedTitle.style.setProperty('background',getComputedStyle(surface).background,'important');
      let topPadding=parseFloat(getComputedStyle(surface).paddingTop)||0;
      surface.style.setProperty('padding-top','0','important');
      const display=pinnedTitle.closest('.cep-source-note-display');
      if(display&&surface.contains(display)){
        topPadding+=parseFloat(getComputedStyle(display).paddingTop)||0;
        display.style.setProperty('padding-top','0','important');
      }
      const titlePadding=parseFloat(getComputedStyle(pinnedTitle).paddingTop)||0;
      pinnedTitle.style.setProperty('padding-top',`${titlePadding+topPadding}px`,'important');
      if(card.querySelector('table.cep-note-table-sticky')){
        const updateTitleHeight=()=>card.style.setProperty('--cep-pin-title-height',`${pinnedTitle.offsetHeight}px`);
        updateTitleHeight();
        widget._stickyTitleResize=new ResizeObserver(updateTitleHeight);
        widget._stickyTitleResize.observe(pinnedTitle,{box:'border-box'});
      }
    }
    if(!widget._heightFitted){
      // Measure natural content height once, keeping later manual resizing intact.
      const nodes=[content,card,surface],styles=nodes.map(node=>node.getAttribute('style'));
      for(const node of nodes){node.style.setProperty('height','auto','important');node.style.setProperty('min-height','0','important');}
      const natural=Math.ceil(card.getBoundingClientRect().height);
      nodes.forEach((node,i)=>{if(styles[i]===null)node.removeAttribute('style');else node.setAttribute('style',styles[i]);});
      widget.style.height=Math.max(110,Math.min(widget.offsetHeight+24,natural+1))+'px';
      widget._heightFitted=true;saveLayout(pin.key,widget);
    }
    updatePinOverflow(widget);
    if(surface!==card){
      let restoring=scrollTop>0;
      if(restoring)widget._restoringScrollTop=scrollTop;
      const restoreScroll=()=>{if(surface.isConnected)surface.scrollTop=scrollTop;};
      restoreScroll();
      requestAnimationFrame(()=>requestAnimationFrame(restoreScroll));
      clearTimeout(widget._scrollRestoreTimer);
      widget._scrollRestoreTimer=setTimeout(()=>{restoreScroll();restoring=false;delete widget._restoringScrollTop;},300);
      const cancelRestore=()=>{restoring=false;clearTimeout(widget._scrollRestoreTimer);delete widget._restoringScrollTop;};
      surface.addEventListener('wheel',cancelRestore,{passive:true});
      surface.addEventListener('pointerdown',cancelRestore,{passive:true});
      surface.addEventListener('scroll',()=>{
        if(restoring)return;
        widget._scrollTop=Math.max(0,Math.round(surface.scrollTop));
        clearTimeout(scrollSaveTimer);scrollSaveTimer=setTimeout(savePinScrollPositions,150);
      },{passive:true});
    }
    widget.style.setProperty('--cep-pin-ink',getComputedStyle(surface).color);
  }
  let mobilePanel,mobileBody;
  const mobilePins=()=>innerWidth<=760;
  function syncMobilePins(){
    if(!home||!document.body)return;
    const mobile=mobilePins();
    if(!mobilePanel){
      mobilePanel=document.createElement('section');mobilePanel.id='cep-home-pin-panel';mobilePanel.className='cep-pins-bottom';mobilePanel.setAttribute('aria-labelledby','cep-pins-bottom-title');
      const title=document.createElement('h2');title.id='cep-pins-bottom-title';title.textContent='Pinned notes';
      mobileBody=document.createElement('div');mobileBody.className='cep-pin-panel-body';mobilePanel.append(title,mobileBody);
    }
    const footer=document.querySelector('footer');
    if(footer){if(mobilePanel.nextElementSibling!==footer)footer.before(mobilePanel);}
    else if(!mobilePanel.isConnected)(document.querySelector('main')||document.body).append(mobilePanel);
    mobilePanel.hidden=!mobile||!pins.size;
    for(const [key,widget]of widgets){
      widget._mobileMounted=mobile;
      if(mobile){
        if(widget.parentElement!==mobileBody)mobileBody.append(widget);
        widget.classList.add('cep-pin-mobile-selected');
      }else{
        widget.classList.remove('cep-pin-mobile-selected');
        if(widget.parentElement!==document.body)document.body.append(widget);
      }
      applyPinZoom(widget);
    }
  }

  let pinShiftHeld=false;
  document.addEventListener('keydown',event=>{if(event.key==='Shift')pinShiftHeld=true;},true);
  document.addEventListener('keyup',event=>{if(event.key==='Shift')pinShiftHeld=false;},true);
  window.addEventListener('blur',()=>{pinShiftHeld=false;});

  function installHoldToUnpin(widget, content, key) {
    let hold;
    let suppressClick = false;
    const cancel = () => {
      if (!hold) return;
      clearTimeout(hold.timer);
      hold.progress.remove();
      hold.events.abort();
      hold = null;
    };
    const move = event => {
      if (hold && event.pointerId === hold.id &&
          Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 10) cancel();
    };
    content.addEventListener('pointerdown', event => {
      cancel();
      suppressClick = false;
      if (!event.isPrimary || event.button !== 0 || event.shiftKey ||
          widget.classList.contains('editing-note') ||
          event.target.closest('a,button,input,textarea,select,[contenteditable="true"],[data-concept],.cep-shared-definition,.pn-definition,.cep-xgpt-concept,.xgpt-concept-link')) return;
      const events = new AbortController();
      const options = {capture:true, signal:events.signal};
      const progress = document.createElement('div');
      progress.setAttribute('aria-hidden','true');
      progress.style.cssText = 'position:absolute;inset:0 0 auto;height:4px;background:#7753bd;z-index:10;pointer-events:none;transform-origin:left;';
      widget.append(progress);
      progress.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}], {duration:3000,fill:'forwards'});
      hold = {events, progress, id:event.pointerId, x:event.clientX, y:event.clientY};
      document.addEventListener('pointermove', move, options);
      for (const type of ['pointerup','pointercancel','pointerdown','scroll','visibilitychange']) {
        document.addEventListener(type, cancel, options);
      }
      window.addEventListener('blur', cancel, options);
      hold.timer = setTimeout(async () => {
        cancel();
        if (!widget.isConnected || !pins.has(key) || widget.classList.contains('editing-note')) return;
        suppressClick = true;
        try { await unpin(key); }
        catch { message('Could not unpin. Please try again.'); }
      }, 3000);
    }, true);
    content.addEventListener('contextmenu', event => {
      if (hold) event.preventDefault();
    }, true);
    content.addEventListener('click', event => {
      if (!suppressClick || !event.detail) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      suppressClick = false;
    }, true);
    content.setAttribute('aria-description','Hold for three seconds to unpin from Home.');
  }
  function installPinCornerDrag(widget,handle,key){
    let active=false;
    const begin=event=>{
      if(active||event.button!==0||innerWidth<=760)return;
      event.preventDefault();event.stopPropagation();active=true;
      const start={x:event.pageX,y:event.pageY,width:widget.offsetWidth,height:widget.offsetHeight,left:widget.offsetLeft,top:widget.offsetTop,resize:event.shiftKey||pinShiftHeld,pointerId:event.pointerId};
      // Safari can fail pointer capture; document listeners keep the drag alive.
      try{if(event.pointerId!=null)handle.setPointerCapture?.(event.pointerId);}catch{}
      const move=e=>{
        if(e.pointerId!=null&&start.pointerId!=null&&e.pointerId!==start.pointerId)return;
        if(e.cancelable)e.preventDefault();
        if(start.resize||e.shiftKey||pinShiftHeld){
          widget.style.width=Math.min(pinPageWidth()-widget.offsetLeft,Math.max(64,start.width+e.pageX-start.x))+'px';
          widget.style.height=Math.min(innerHeight-8,Math.max(40,start.height+e.pageY-start.y))+'px';
        }else{
          widget.style.left=Math.max(0,Math.min(start.left+e.pageX-start.x,pinPageWidth()-widget.offsetWidth))+'px';
          widget.style.top=Math.max(0,Math.min(start.top+e.pageY-start.y,pinPageHeight()-widget.offsetHeight))+'px';
        }
        updatePinOverflow(widget);
      };
      const stop=()=>{
        if(!active)return;active=false;
        for(const name of ['pointermove','mousemove'])document.removeEventListener(name,move,true);
        for(const name of ['pointerup','pointercancel','mouseup'])document.removeEventListener(name,stop,true);
        window.removeEventListener('blur',stop);
        try{if(start.pointerId!=null&&handle.hasPointerCapture?.(start.pointerId))handle.releasePointerCapture(start.pointerId);}catch{}
        saveLayout(key,widget);
      };
      for(const name of ['pointermove','mousemove'])document.addEventListener(name,move,{capture:true,passive:false});
      for(const name of ['pointerup','pointercancel','mouseup'])document.addEventListener(name,stop,true);
      window.addEventListener('blur',stop);
    };
    handle.addEventListener('pointerdown',begin);
    handle.addEventListener('mousedown',begin);
    handle.addEventListener('dragstart',event=>event.preventDefault());
  }
  async function editNotebookPin(key,content){
    const pin=pins.get(key);
    if(content.closest(".cep-home-pin")?.classList.contains("editing-note") || content.hasAttribute("aria-busy") || !pin || pin.missing || pin.collection!=='notebookNotes')return;
    content.setAttribute('aria-busy','true');
    try{
      const [{db,fs},{historyFor}]=await Promise.all([
        store(),import('./record-history.js?v=2'),
        window.CEPNotebookFormat || import('./notebook-format.js?v=1')
      ]);
      const ref=fs.doc(db,'notebookNotes',pin.sourceId);
      const snapshot=await fs.getDocFromServer(ref);
      if(!snapshot.exists())return message('This note has been deleted.');
      if(!content.isConnected)return;
      const note=snapshot.data();
      const widget=content.closest('.cep-home-pin');
      const editor=content.querySelector('.cep-source-note-display');
      if(!editor)return message('Note text unavailable. Refresh Home and try again.');
      CEPNotebookFormat.load(editor,note);
      widget.classList.add('editing-note');
      widget._stickyTitleResize?.disconnect();
      editor.contentEditable='true';
      editor.setAttribute('aria-label','Pinned note text');
      for(const [name,value] of Object.entries({outline:'none',cursor:'text','user-select':'text','pointer-events':'auto','min-height':'1.4em'}))
        editor.style.setProperty(name,value,'important');

      const events=new AbortController();
      const options={signal:events.signal};
      let timer,dirty=false,saving=false,composing=false;
      function finish(){
        if(dirty||saving||editor.contains(document.activeElement))return;
        events.abort();
        editor.contentEditable='false';
        widget.classList.remove('editing-note');
        widget._entry=null;
        queueRender();
      }
      async function flush(){
        clearTimeout(timer);
        if(saving||composing)return;
        if(!dirty)return finish();
        saving=true;
        try{
          while(dirty&&!composing){
            dirty=false;
            const rich=CEPNotebookFormat.save(editor);
            await historyFor(db,['notebookNotes']).change(ref,rich);
            window.invalidateCepSearchCache?.('main:notebookNotes');
          }
        }catch(err){
          dirty=true;
          message('Note not saved. Edit or leave the note to retry. '+err.message);
        }finally{
          saving=false;
          finish();
        }
      }
      function changed(){
        dirty=true;
        clearTimeout(timer);
        timer=setTimeout(flush,550);
      }
      editor.addEventListener('input',changed,options);
      editor.addEventListener('compositionstart',()=>{composing=true;},options);
      editor.addEventListener('compositionend',()=>{composing=false;changed();},options);
      editor.addEventListener('blur',()=>{composing=false;void flush();},options);
      document.addEventListener('visibilitychange',()=>{if(document.hidden)void flush();},options);
      window.addEventListener('beforeunload',event=>{
        if(dirty||saving){void flush();event.preventDefault();event.returnValue=true;}
      },options);
      editor.addEventListener('keydown',event=>{
        event.stopPropagation();
        if(event.isComposing)return;
        if(event.key==='Escape'){event.preventDefault();editor.blur();return;}
        if(!(event.ctrlKey||event.metaKey)||event.shiftKey||event.altKey)return;
        const key=event.key.toLowerCase();
        if(key!=='b'&&key!=='h')return;
        event.preventDefault();
        if(key==='b')document.execCommand('bold');
        else document.execCommand('hiliteColor',false,
          document.queryCommandValue('hiliteColor')==='rgb(255, 235, 120)'?'transparent':'#ffeb78');
      },options);
      editor.focus({preventScroll:true});
    }catch(err){message('Could not open note. '+err.message);}
    finally{content.removeAttribute('aria-busy');}
  }
  function render() {
    renderQueued=false;if(!home||!canRender())return;
    for(const [key,widget]of widgets)if(!pins.has(key)){widget._resize?.disconnect();widget._stickyTitleResize?.disconnect();widget.remove();widgets.delete(key);}
    const ordered=[...pins.values()].sort((a,b)=>a.pinnedAt-b.pinnedAt);
    ordered.forEach((pin,index)=>{
      let widget=widgets.get(pin.key);
      if(!widget){
        widget=document.createElement('section');widget.className='cep-home-pin';widget.dataset.pinKey=pin.key;widget.style.zIndex=String(++layer);
        const content=document.createElement('div');content.className='cep-home-pin-content';widget.append(content);installPinZoom(widget,pin.key);
        installHoldToUnpin(widget,content,pin.key);
        const resize=document.createElement('button');resize.type='button';resize.className='cep-home-pin-resize';resize.setAttribute('aria-label','Move pinned note; hold Shift to resize');resize.title='Drag to move; Shift-drag to resize';sizeCornerControl(resize);widget.append(resize);
        installPinCornerDrag(widget,resize,pin.key);
        resize.addEventListener('keydown',event=>{
          if(!event.key.startsWith('Arrow'))return;event.preventDefault();
          if(!event.shiftKey){widget.style.left=Math.max(0,Math.min(widget.offsetLeft+(event.key==='ArrowRight'?10:event.key==='ArrowLeft'?-10:0),pinPageWidth()-widget.offsetWidth))+'px';widget.style.top=Math.max(0,Math.min(widget.offsetTop+(event.key==='ArrowDown'?10:event.key==='ArrowUp'?-10:0),pinPageHeight()-widget.offsetHeight))+'px';saveLayout(pin.key,widget);return;}
          widget.style.width=Math.min(pinPageWidth()-widget.offsetLeft,Math.max(64,widget.offsetWidth+(event.key==='ArrowRight'?10:event.key==='ArrowLeft'?-10:0)))+'px';
          widget.style.height=Math.min(innerHeight-8,Math.max(40,widget.offsetHeight+(event.key==='ArrowDown'?10:event.key==='ArrowUp'?-10:0)))+'px';saveLayout(pin.key,widget);
        });
        if(pin.collection==='notebookNotes'){
          content.tabIndex=0;
          content.setAttribute('aria-description','Shift-click, press Enter or double-tap to edit this note. Hold for three seconds to unpin from Home.');
          let lastTap=null;
          content.addEventListener('click',event=>{
            if(event.button!==0||event.target.closest('a,button,input,textarea,select,[data-concept],[contenteditable="true"]'))return;
            if(event.pointerType==='touch'&&!event.shiftKey){
              const prev=lastTap;
              lastTap=event;
              if(!prev||event.timeStamp-prev.timeStamp>400||Math.hypot(event.clientX-prev.clientX,event.clientY-prev.clientY)>25)return;
              lastTap=null;
            }else if(!event.shiftKey)return;
            event.preventDefault();
            event.stopImmediatePropagation();
            void editNotebookPin(pin.key,content);
          },true);
          content.addEventListener('keydown',event=>{
            if(event.target!==content||event.key!=='Enter'||event.repeat)return;
            event.preventDefault();
            event.stopPropagation();
            void editNotebookPin(pin.key,content);
          });
        }
        document.body.append(widget);
        place(widget,layout()[device()+':'+pin.key],index);widgets.set(pin.key,widget);
        let timer;widget._resize=new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>{updatePinOverflow(widget);},180);});widget._resize.observe(widget);
        widget.addEventListener('pointerdown',()=>widget.style.zIndex=String(++layer),{passive:true});
      }
      if(!widget.classList.contains("editing-note") && widget._entry!==pin.entry){paint(widget,pin);widget._entry=pin.entry;}
    });
    syncMobilePins();
  }
  function queueRender(){if(!renderQueued){renderQueued=true;requestAnimationFrame(render);}}
  async function watchSources() {
    if(!home||!homeActive)return;
    const generation=lifecycle;
    const {apps,fs,auth}=await store();
    if(!homeActive||generation!==lifecycle)return;
    for(const [key,watch]of sourceWatches)if(!pins.has(key)){watch.stop();sourceWatches.delete(key);}
    for(const pin of pins.values()) {
      if(sourceWatches.has(pin.key))continue;
      let app=apps.getApps().find(app=>app.options.projectId===pin.project);
      if(!app&&secondaryApps[pin.project]){const secondary=secondaryApps[pin.project];app=apps.initializeApp(secondary.config,secondary.name);}
      if(!app)continue;
      if(!authWatches.has(app.name))authWatches.set(app.name,auth.onAuthStateChanged(auth.getAuth(app),()=>{void watchSources();}));
      if(!auth.getAuth(app).currentUser)continue;
      const stop=fs.onSnapshot(fs.doc(fs.getFirestore(app),pin.collection,pin.sourceId),snapshot=>{
        if(!pins.has(pin.key))return;
        const current=pins.get(pin.key);
        if(!snapshot.exists()){if(!snapshot.metadata?.fromCache){current.missing=true;const widget=widgets.get(pin.key);if(widget)widget._entry=null;changed();}return;}
        current.missing=false;current.entry=entryFromData(current,snapshot.data());changed();
      },()=>{sourceWatches.delete(pin.key);/* Keep the cached card if the source project is signed out. */});
      sourceWatches.set(pin.key,{stop});
    }
  }
  async function startHome() {
    homeActive=true;const generation=++lifecycle;
    queueRender();
    try {
      const {db,fs}=await store();
      if(!homeActive||generation!==lifecycle)return;
      homeUnsubscribe?.();
      homeUnsubscribe=fs.onSnapshot(fs.collection(db,'homePinnedCards'),snapshot=>{
        const next=new Map();snapshot.forEach(item=>{
          const pin=item.data(),source=sources[String(pin.file).toLowerCase()];if(!source||typeof pin.sourceId!=='string'||!pin.sourceId||!pin.key||!pin.entry)return;
          pin.collection=source[2];pin.project=source[3]||mainProject;
          const previous=pins.get(pin.key);pin.missing=previous?.missing||false;if(previous && sourceWatches.has(pin.key))pin.entry=previous.entry;
          next.set(pin.key,pin);
        });pins=next;changed();void watchSources();
      },error=>message('Home pins could not sync: '+error.message));
    } catch(error){message(error.message);}
  }
  function start() {
    scan(document);
    new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1)scan(node);}).observe(document.body,{childList:true,subtree:true});
    if(home){syncMobilePins();void startHome();}
  }
  window.addEventListener('storage',event=>{if(event.key===cacheKey){try{pins=new Map(JSON.parse(event.newValue||'[]').map(pin=>[pin.key,pin]));updateButtons();if(home)queueRender();}catch{}}});
  window.addEventListener('storage',event=>{if(home&&event.key==='cep-home-card-appearance:v1'){for(const widget of widgets.values())widget._entry=null;queueRender();}});
  window.addEventListener('cep-search-helpers-ready',()=>{if(home){queueRender();void watchSources();}});
  window.addEventListener('cep-theme-css-ready',()=>{if(home){for(const widget of widgets.values())widget._entry=null;queueRender();}});
  window.addEventListener('cep-search-cache-invalidated',()=>{if(home)void watchSources();});
  window.addEventListener('resize',()=>{syncMobilePins();let i=0;for(const [key,widget]of widgets){place(widget,layout()[device()+':'+key],i++);applyPinZoom(widget);}},{passive:true});
  window.addEventListener('pagehide',()=>{savePinScrollPositions();homeActive=false;++lifecycle;homeUnsubscribe?.();homeUnsubscribe=null;for(const watch of sourceWatches.values())watch.stop();for(const stop of authWatches.values())stop();sourceWatches.clear();authWatches.clear();});
  window.addEventListener('pageshow',event=>{if(home&&event.persisted)void startHome();});
  window.CEPHomeCardPins={pin,unpin,has:key=>pins.has(key),createPinnedNote};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
