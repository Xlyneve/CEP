(function () {
  'use strict';
  if (window.CEPSharedDefinitions) return;
  const normalize = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim();
  let records = [], adapter, index = new Map(), scheduled = false, mediaIndex = new Map();
  function update(items) {
    records = items; index = new Map();
    for (const record of records) if (!record.disabled) index.set(normalize(record.concept || record.id), record);
    for (const record of records) if (!record.disabled) for (const alias of record.aliases || []) if (!index.has(normalize(alias))) index.set(normalize(alias), record);
    for (const [key, media] of mediaIndex) {
      if (!index.has(key) && !records.some(record => record.disabled && normalize(record.concept || record.id) === key))
        index.set(key, media);
    }
    schedule();
  }
  const find = term => index.get(normalize(term));
  function updateMedia(items) {
    mediaIndex = new Map();
    for (const item of items) mediaIndex.set(normalize(item.concept || item.id), item);
    update(records);
  }
  function photos(record) {
    const media = mediaIndex.get(normalize(record?.concept || record?.id)) || record || {};
    const entries = Array.isArray(media.images) && media.images.length ? media.images : media.imageUrl ? [{imageUrl:media.imageUrl}] : [];
    return entries.filter(image => {
      try { return ['https:','http:'].includes(new URL(image.imageUrl).protocol); } catch { return false; }
    });
  }
  function openDefinitionImage(source) {
    import('./note-media-viewer.js?v=1').then(({openNoteImageZoom})=>openNoteImageZoom(source));
  }
  function appendVideo(container, rawUrl) {
    let url;try{url=new URL(rawUrl);}catch{return false;}
    if(!['https:','http:'].includes(url.protocol))return false;
    const footer=document.createElement('div');
    const video=window.CEPNoteVideoLinks?.kind(url.href) || (!window.CEPNoteVideoLinks && (/\.(?:mp4|webm|mov|m4v|ogv)$/i.test(url.pathname) || /^(?:www\.)?(?:youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com|fb\.watch)$/.test(url.hostname)));
    const link=document.createElement('a');link.href=url.href;
    link.className=video?'cep-note-video-link':'cep-concept-website-link';
    link.textContent=video?'Watch here':'';
    link.setAttribute('aria-label',video?'Watch video':'Open website: '+url.hostname);
    link.title=url.href;link.target='_blank';link.rel='noopener noreferrer';
    if(!video){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
      svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M14 3h7v7M21 3l-11 11M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5');svg.append(path);
      for(const [name,value]of Object.entries({width:'14px',height:'14px',display:'block',flex:'0 0 14px',fill:'none',stroke:'currentColor'}))svg.style.setProperty(name,value,'important');
      const label=document.createElement('span');label.textContent='Open website';
      label.style.setProperty('font','400 12px/1.2 system-ui,sans-serif','important');label.style.setProperty('white-space','nowrap','important');label.style.setProperty('color','inherit','important');
      link.append(svg,label);
      for(const [name,value]of Object.entries({display:'inline-flex','align-items':'center',gap:'5px',width:'fit-content','max-width':'100%','box-sizing':'border-box',padding:'5px 9px',margin:'6px 0',border:'1px solid var(--clinical-edge,var(--quick-edge,#d5cbdc))','border-radius':'999px',background:'var(--clinical-accent,var(--quick-accent,#d8c7e9))',color:'var(--clinical-accent-ink,var(--quick-accent-ink,#40363b))','-webkit-text-fill-color':'currentColor',font:'400 12px/1.2 system-ui,sans-serif','white-space':'nowrap','text-decoration':'none','box-shadow':'none'}))link.style.setProperty(name,value,'important');
    }
    footer.append(link);container.append(footer);if(video)window.CEPNoteVideoLinks?.decorate(footer);return true;
  }
  const gallerySource=new URL('concept-photo-gallery.js?v=20261121-captions',document.currentScript?.src || location.href).href;
  const waitingGalleries=new Set();let galleryLoader;
  function decorateDefinitionGallery(strip) {
    if(window.CEPPhotoGallery){window.CEPPhotoGallery.decorate(strip);return;}
    waitingGalleries.add(strip);
    if(galleryLoader)return;
    galleryLoader=document.createElement('script');galleryLoader.src=gallerySource;
    galleryLoader.onload=()=>{for(const item of waitingGalleries)window.CEPPhotoGallery?.decorate(item);waitingGalleries.clear();};
    galleryLoader.onerror=()=>{galleryLoader=null;waitingGalleries.clear();};
    document.head.append(galleryLoader);
  }
  function renderPreview(container, record, fallback = '') {
    container.replaceChildren();
    const value = record?.value || plain(record?.valueHtml) || fallback;
    function appendContent(html, fallbackText) {
      if (!html && !fallbackText) return false;
      const content = document.createElement('div');
      content.className = 'cep-definition-preview-content';
      if (html && window.CEPSecurity?.setHTML) window.CEPSecurity.setHTML(content, html);
      else content.textContent = fallbackText || plain(html);
      for (const image of content.querySelectorAll('img')) {
        image.style.maxWidth = '100%'; image.style.height = 'auto';
      }
      container.append(content);
      return !!(content.textContent || content.querySelector('img'));
    }
    const hasDefinition = appendContent(record?.valueHtml, value);
    const hasWhy = appendContent(record?.whyHtml, record?.why);
    const media = mediaIndex.get(normalize(record?.concept || record?.id)) || record;
    const images = photos(record);
    const strip=document.createElement('div');
    strip.setAttribute('role','region');strip.setAttribute('aria-label','Definition photos');strip.tabIndex=0;
    strip.style.cssText='display:flex;gap:8px;min-width:0;max-width:100%;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;overscroll-behavior-x:contain;';
    if(images.length)container.append(strip);

    for (const [index, photo] of images.entries()) {
      const image = document.createElement('img');
      image.src = photo.imageUrl; image.dataset.caption=photo.caption??(index===0?media?.caption||'':''); image.alt = (record?.concept || 'Concept') + ' — photo ' + (index + 1);
      image.style.cssText = 'display:block;width:100%;min-width:0;max-width:100%;height:240px;object-fit:contain;border-radius:8px;margin:8px 0;flex:0 0 100%;scroll-snap-align:start';
      image.style.cursor = 'zoom-in'; image.tabIndex=0;
      image.setAttribute('role','button'); image.setAttribute('aria-label','Zoom '+image.alt);
      image.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();openDefinitionImage(image);});
      image.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();openDefinitionImage(image);}});
      strip.append(image);
    }
    if(images.length)decorateDefinitionGallery(strip);

    const video=appendVideo(container,record?.videoUrl);
    return !!(hasDefinition || hasWhy || images.length || video);
  }
  async function save(term, value, aliases) {
    if (!adapter) throw new Error('Open chatgptx and sign in first to enable shared definitions.');
    const existing = find(term);
    const concept = existing?.concept || term.trim();
    const clean = [...new Set(aliases.map(alias => alias.trim()).filter(Boolean))];
    for (const alias of [concept,...clean]) {
      const conflict = find(alias);
      if (conflict && conflict.id !== existing?.id && normalize(conflict.concept) !== normalize(concept)) throw new Error(`“${alias}” already belongs to “${conflict.concept}”.`);
    }
    await adapter.save(existing?.id || normalize(concept), { concept, value, valueHtml:'', aliases:clean, disabled:false });
  }
  const mediaFor = term => {
    const record = find(term);
    return mediaIndex.get(normalize(record?.concept || term)) || record || {};
  };
  async function uploadPhotos(term, files) {
    if (!adapter?.uploadPhotos) throw new Error('Sign in and wait for shared definitions to finish loading, then try again.');
    const concept = find(term)?.concept || term.trim();
    return adapter.uploadPhotos(concept, files);
  }
  async function remove(term) {
    if (!adapter) throw new Error('Sign in to chatgptx first.');
    const record = find(term); if (record) await adapter.remove(record.id);
  }
  function refresh() {
    scheduled = false;
    const scopes = document.querySelectorAll('.theme-pn .note-title,.theme-explain .note-text,.note-content,.chatBubble,.universal-search-native-title,.universal-search-native-snippet,.cep-source-note-title,.cep-source-note-content,.cep-source-rich-content');
    for (const scope of scopes) {
      if (scope.closest('[contenteditable="true"],.editing-note')) continue;
      scope.querySelectorAll('.cep-shared-definition').forEach(word => word.replaceWith(...word.childNodes));
      scope.normalize();
      scope.querySelectorAll('.pn-definition').forEach(word => {
        const record = find(word.textContent);
        if (record) word.dataset.pnDefinition = record.value || plain(record.valueHtml);
        else if(records.some(item=>item.disabled&&[item.concept,...item.aliases||[]].some(term=>normalize(term)===normalize(word.textContent)))) word.replaceWith(...word.childNodes);
      });
      const aliases = [...index.keys()].sort((a,b)=>b.length-a.length);
      if (!aliases.length) continue;
      const escaped = aliases.map(term=>term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
      const pattern = new RegExp(`(?<![\\p{L}\\p{N}_-])(${escaped.join('|')})(?![\\p{L}\\p{N}_-])`,'giu');
      const walker = document.createTreeWalker(scope,NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      const groups=[]; let group=[], block=null;
      const flush=()=>{if(group.length)groups.push(group);group=[];block=null;};
      while(walker.nextNode()){
        const node=walker.currentNode;
        if(node.nodeType===1){if(node.matches('br,img,hr,button,.pn-definition,script,style,textarea'))flush();continue;}
        const excluded=node.parentElement.closest('button,.pn-definition,script,style,textarea,[contenteditable="true"]');
        const link=node.parentElement.closest('a');
        if(excluded || (link && !link.matches('.universal-search-native-card,.cep-global-search-result') && scope.contains(link))){flush();continue;}
        const currentBlock=node.parentElement.closest('p,div,li,td,th,pre,blockquote')||scope;
        if(block&&block!==currentBlock)flush();block=currentBlock;group.push(node);
      }
      flush();
      for(const nodes of groups){
        const text=nodes.map(node=>node.nodeValue).join('');
        const point=offset=>{for(const node of nodes){if(offset<=node.nodeValue.length)return [node,offset];offset-=node.nodeValue.length;}};
        for(const match of [...text.matchAll(pattern)].reverse()){
          const record=find(match[0]);if(!record||(!record.value&&!record.valueHtml&&!record.videoUrl&&!photos(record).length))continue;
          const start=point(match.index),end=point(match.index+match[0].length);if(!start||!end)continue;
          const range=document.createRange();range.setStart(...start);range.setEnd(...end);
          const word=document.createElement('span');word.className='cep-shared-definition';word.tabIndex=0;
          word.dataset.sharedTerm=record.concept;word.setAttribute('aria-label',`${match[0]}: ${record.value||plain(record.valueHtml)}`);
          word.append(range.extractContents());range.insertNode(word);
        }
      }
    }
  }
  function schedule(){if(scheduled)return;scheduled=true;setTimeout(()=>{observer.disconnect();refresh();observer.observe(document.body,{childList:true,subtree:true});},0);}
  function plain(html) {
    const node=document.createElement('div');
    window.CEPSecurity?.setHTML(node,html||'');
    const blocks=new Set(['P','DIV','LI','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','PRE','TR','SECTION']);
    function read(parent) {
      let text='';
      for (const child of parent.childNodes) {
        if (child.nodeType===Node.TEXT_NODE) { text+=child.nodeValue; continue; }
        if (child.nodeType!==Node.ELEMENT_NODE || child.matches('script,style')) continue;
        if (child.tagName==='BR') { text+='\n'; continue; }
        const block=blocks.has(child.tagName);
        if (block && text && !text.endsWith('\n')) text+='\n';
        const value=read(child); text+=value;
        if (block && (!value || !text.endsWith('\n'))) text+='\n';
      }
      return text;
    }
    return read(node).replace(/\r\n?/g,'\n').replace(/^\n+|\n+$/g,'');
  }
  const style=document.createElement('style');style.textContent='.cep-shared-definition { text-decoration:underline dotted; text-underline-offset:3px; cursor:pointer; } #cep-shared-tip { position:fixed;z-index:2147483646;max-width:min(320px,calc(100vw - 24px));padding:12px;border-radius:12px;background:var(--clinical-panel,#fff);color:var(--theme-ink,#39353a);box-shadow:0 6px 22px #0002;font:12px/1.5 Tahoma,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere;max-height:calc(100dvh - 24px);overflow:auto;box-sizing:border-box;overscroll-behavior:contain; } #cep-shared-tip[hidden]{display:none}';document.head.append(style);
  // Use one reading size for aliases and canonical concepts, retaining other rich formatting.
  const typography = document.createElement('style');
  const previewText = 'html:root:root:root body :is(#cep-shared-tip .cep-definition-preview-content,#pn-definition-tip .cep-definition-preview-content,#defTip .defText,#defTip .whyText,.xgpt-media-tip .cep-xgpt-media-text,.cep-xgpt-media-tip .cep-xgpt-media-text)';
  typography.textContent = previewText + '{font-size:12px !important;line-height:1.4;white-space:pre-wrap !important;}' + previewText + ' *{font-size:inherit !important;}' + previewText + ' :is(p,div,span,li){white-space:inherit !important;}';
  document.head.append(typography);
  const tip=document.createElement('div');tip.id='cep-shared-tip';tip.hidden=true;tip.setAttribute('role','tooltip');document.body.append(tip);
  let hideTimer, activeWord;
  function hide(){clearTimeout(hideTimer);tip.hidden=true;activeWord=null;}
  const previewSelector = /\/(?:pn|explain)\.html$/i.test(location.pathname) ? '.cep-shared-definition' : '.cep-shared-definition,.pn-definition[data-pn-definition]';
  function show(word){clearTimeout(hideTimer);const record=find(word.dataset.sharedTerm||word.textContent);const value=record?.value||plain(record?.valueHtml)||word.dataset.pnDefinition;if(activeWord===word&&!tip.hidden)return;if(!renderPreview(tip,record,value))return;activeWord=word;tip.hidden=false;const box=word.getBoundingClientRect();tip.style.left=Math.max(12,Math.min(box.left,innerWidth-tip.offsetWidth-12))+'px';tip.style.top=Math.max(12,Math.min(box.bottom+6,innerHeight-tip.offsetHeight-12))+'px';}
  document.addEventListener('mouseover',e=>{const word=e.target.closest(previewSelector);if(word)show(word);},true);
  document.addEventListener('mouseout',e=>{const word=e.target.closest(previewSelector);if(word&&!word.contains(e.relatedTarget)&&!tip.contains(e.relatedTarget)){clearTimeout(hideTimer);hideTimer=setTimeout(hide,200);}},true);
  document.addEventListener('focusin',e=>{if(e.target.matches(previewSelector))show(e.target);});
  document.addEventListener('click',e=>{const word=e.target.closest(previewSelector);if(word){e.preventDefault();e.stopPropagation();show(word);}else if(!tip.contains(e.target))tip.hidden=true;},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')tip.hidden=true;});
  tip.onmouseenter=()=>clearTimeout(hideTimer);tip.onmouseleave=e=>{if(!activeWord?.contains(e.relatedTarget))hide();};
  const observer=new MutationObserver(records=>{if(records.some(record=>!record.target.closest?.('#cep-shared-tip,#pn-definition-tip,#pn-definition-dialog')))schedule();});observer.observe(document.body,{childList:true,subtree:true});
  window.CEPSharedDefinitions={normalize,find,update,updateMedia,renderPreview,appendVideo,mediaFor,uploadPhotos,save,remove,connect(value){adapter=value;},plain};
})();
