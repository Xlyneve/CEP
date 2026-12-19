// Theme-aware website-link controls; never rewrite emoji inside note content.
(() => {
  const selector='.note-url a,a.styled-link,a.note-link,a.cep-media-link,.patient-info-open-link,#patientLinkToggleBtn,#newNoteVideoBtn,.cep-note-video-insert,[data-search-media="links"],.cep-source-card-url a';
  const style=document.createElement('style');
  style.textContent=`html body .cep-themed-link-icon{display:inline-block!important;vertical-align:middle;flex-shrink:0;box-sizing:border-box;width:24px!important;height:24px!important;padding:4px;border-radius:7px;background:var(--quick-accent,var(--clinical-accent,#ddd4eb))!important;color:var(--quick-accent-ink,var(--theme-ink,#39353a))!important;stroke:currentColor!important;fill:none!important;box-shadow:0 2px 5px rgba(0,0,0,.24)!important;margin-inline-end:4px;}html body :is([data-search-media="links"],#patientLinkToggleBtn,#newNoteVideoBtn,.cep-note-video-insert) .cep-themed-link-icon{margin:0;}html:root body a.cep-media-link.cep-themed-link-control{background:transparent!important;border:0!important;box-shadow:none!important;}`;
  document.head.append(style);
  function decorate(control){
    let icon=control.querySelector('svg');
    // Keep video icons as video icons.
    if(/play video/i.test([control.getAttribute('aria-label'),control.title,control.textContent].join(' ')))return;
    if(!icon){
      const walker=document.createTreeWalker(control,NodeFilter.SHOW_TEXT);let node;
      while(node=walker.nextNode())if(node.nodeValue.includes('🔗'))node.nodeValue=node.nodeValue.replace(/🔗\s*/g,'');
      icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
      icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.setAttribute('fill','none');icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','1.8');icon.setAttribute('stroke-linecap','round');icon.setAttribute('stroke-linejoin','round');
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71 M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71');icon.append(path);control.prepend(icon);
      if(!control.textContent.trim()&&!control.hasAttribute('aria-label'))control.setAttribute('aria-label',control.title||'Open link');
    }
    if(!icon.classList.contains('cep-themed-link-icon'))icon.classList.add('cep-themed-link-icon');
    if(control.matches('a.cep-media-link'))control.classList.add('cep-themed-link-control');
  }
  function scan(root){if(root.nodeType===1&&root.matches(selector))decorate(root);root.querySelectorAll?.(selector).forEach(decorate);}
  function start(){
    scan(document);
    const pending=new Set();let frame=0;
    const flush=()=>{
      frame=0;
      const roots=[...pending].filter(node=>node.isConnected);
      pending.clear();
      // A result can arrive with many descendants; visit its subtree only once.
      const rootSet=new Set(roots);
      for(const node of roots){
        let ancestor=node.parentElement;
        while(ancestor&&!rootSet.has(ancestor))ancestor=ancestor.parentElement;
        if(!ancestor)scan(node);
      }
    };
    new MutationObserver(records=>{
      for(const record of records)for(const node of record.addedNodes){
        if(node.nodeType===1&&node.namespaceURI!=='http://www.w3.org/2000/svg')pending.add(node);
        const owner=node.parentElement?.closest(selector);
        if(owner&&!owner.querySelector('.cep-themed-link-icon'))pending.add(owner);
      }
      if(pending.size&&!frame)frame=requestAnimationFrame(flush);
    }).observe(document.body,{subtree:true,childList:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
