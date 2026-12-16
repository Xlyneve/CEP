/* Preserve the desktop sidebar; phone templates open as a focused popup. */
(() => {
  const panel=document.getElementById('templateSidebar'),toggle=document.getElementById('templateSidebarToggle'),closeButton=document.getElementById('templateSidebarClose');
  if(!panel||!toggle||!closeButton)return;
  const narrow=matchMedia('(max-width:1180px)'),mobile=matchMedia('(max-width:760px)');
  const title=document.getElementById('activeTemplateTitle'),topbar=document.getElementById('topbar');
  const originalLabel=toggle.textContent;
  const toggleHome=document.createComment('Template picker desktop position');toggle.before(toggleHome);
  const description=document.getElementById('heroTemplateInfo');
  const backdrop=document.createElement('div');backdrop.id='rncnp-template-backdrop';backdrop.hidden=true;document.body.append(backdrop);
  const heading=panel.querySelector('h2');if(heading&&!heading.id)heading.id='rncnpTemplateDialogTitle';
  function updateTitle(){
    if(!mobile.matches){toggle.textContent=originalLabel;toggle.removeAttribute('aria-label');return;}
    const name=title?.textContent.trim()||'Choose template';
    const label=document.createElement('span');label.className='mobile-template-label';label.textContent='Template';
    const selected=document.createElement('span');selected.className='mobile-template-name';selected.textContent=name;
    const arrow=document.createElement('span');arrow.className='mobile-template-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='⌄';
    toggle.replaceChildren(label,selected,arrow);toggle.setAttribute('aria-label','Choose template. Selected: '+name);
  }
  function updateCards(){for(const card of panel.querySelectorAll('.template-card')){if(mobile.matches){card.tabIndex=0;card.setAttribute('role','button');}else{card.removeAttribute('tabindex');card.removeAttribute('role');}}}
  function fit(){if(!mobile.matches)return;const viewport=window.visualViewport,height=viewport?.height||innerHeight;panel.style.setProperty('--rncnp-template-top',((viewport?.offsetTop||0)+height/2)+'px');panel.style.setProperty('--rncnp-template-height',Math.max(120,height-32)+'px');}
  function close(returnFocus=true){
    const wasOpen=panel.classList.contains('templates-open');
    if(typeof panel.hidePopover==='function'&&panel.matches(':popover-open'))panel.hidePopover();
    panel.classList.remove('templates-open');backdrop.hidden=true;document.body.classList.remove('rncnp-templates-open');toggle.setAttribute('aria-expanded','false');
    if(wasOpen&&narrow.matches&&returnFocus)toggle.focus({preventScroll:true});
  }
  function open(){
    panel.classList.add('templates-open');toggle.setAttribute('aria-expanded','true');
    if(mobile.matches){fit();backdrop.hidden=false;document.body.classList.add('rncnp-templates-open');window.dispatchEvent(new Event('rncnp-template-open'));if(typeof panel.showPopover==='function'&&!panel.matches(':popover-open'))panel.showPopover();}
    if(mobile.matches)closeButton.focus({preventScroll:true});
    else panel.querySelector('input')?.focus({preventScroll:true});
  }
  toggle.addEventListener('click',()=>panel.classList.contains('templates-open')?close():open());
  closeButton.addEventListener('click',()=>close());backdrop.addEventListener('click',()=>close());
  document.addEventListener('keydown',event=>{
    if(!panel.classList.contains('templates-open'))return;
    if(event.key==='Escape'){event.preventDefault();close();return;}
    if(!mobile.matches)return;
    const card=event.target.closest('.template-card');
    if(card&&['Enter',' '].includes(event.key)){event.preventDefault();card.click();return;}
    if(event.key==='Tab'){
      const items=[...panel.querySelectorAll('button,input,select,a[href],[tabindex="0"]')].filter(el=>!el.disabled&&el.getClientRects().length);
      const first=items[0],last=items[items.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
    }
  });
  document.addEventListener('pointerdown',event=>{if(narrow.matches&&!panel.contains(event.target)&&!toggle.contains(event.target))close(false);});
  function sync(){
    close(false);
    if(mobile.matches&&description)description.before(toggle);else toggleHome.after(toggle);
    updateTitle();updateCards();
    if(mobile.matches){panel.setAttribute('popover','manual');panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');if(heading)panel.setAttribute('aria-labelledby',heading.id);}
    else {panel.removeAttribute('popover');panel.removeAttribute('role');panel.removeAttribute('aria-modal');panel.removeAttribute('aria-labelledby');}
  }
  function syncHeader(){document.body.classList.toggle('rncnp-header-open',mobile.matches&&!!topbar?.classList.contains('show-mobile'));}
  if(title)new MutationObserver(updateTitle).observe(title,{childList:true,subtree:true,characterData:true});
  new MutationObserver(updateCards).observe(panel.querySelector('#templateList')||panel,{childList:true,subtree:true});
  if(topbar)new MutationObserver(syncHeader).observe(topbar,{attributes:true,attributeFilter:['class']});
  narrow.addEventListener('change',()=>close(false));mobile.addEventListener('change',()=>{sync();syncHeader();});
  window.addEventListener('resize',fit,{passive:true});window.visualViewport?.addEventListener('resize',fit,{passive:true});window.visualViewport?.addEventListener('scroll',fit,{passive:true});
  window.CEPTemplateSidebar={open,close};sync();syncHeader();
})();
