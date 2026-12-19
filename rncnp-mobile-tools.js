(() => {
  const mobile=matchMedia('(max-width:760px)');
  const buttons=['floatingGenerateBtn','summaryNotesBtn','healthPathwaysBtn','teWhatuKuraBtn','npresBtn','openCriteriaList']
    .map(id=>document.getElementById(id)).filter(Boolean);
  if(!buttons.length)return;
  const homes=buttons.map(button=>{const marker=document.createComment('mobile tools: '+button.id);button.before(marker);return {button,marker};});
  const menu=document.createElement('div');menu.id='rncnp-mobile-tools-menu';menu.hidden=true;menu.setAttribute('role','group');menu.setAttribute('aria-label','Consultation tools');
  const toggle=document.createElement('button');toggle.id='rncnp-mobile-tools-toggle';toggle.className='glass-btn';toggle.type='button';
  toggle.setAttribute('aria-label','Open tools');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',menu.id);
  toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>';
  document.body.append(menu,toggle);
  function close(returnFocus=false){const wasOpen=!menu.hidden;menu.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open tools');if(wasOpen&&returnFocus)toggle.focus({preventScroll:true});}
  function sync(){close();for(const {button,marker} of homes){if(mobile.matches){if(!button.hasAttribute('aria-label'))button.setAttribute('aria-label',button.title||button.id);menu.append(button);}else marker.after(button);}}
  toggle.addEventListener('click',()=>{if(!mobile.matches)return;if(!menu.hidden)return close(true);menu.hidden=false;toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','Close tools');buttons[0].focus({preventScroll:true});});
  menu.addEventListener('click',event=>{if(event.target.closest('button'))close();});
  document.addEventListener('pointerdown',event=>{if(!menu.contains(event.target)&&!toggle.contains(event.target))close();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden){event.preventDefault();close(true);}});
  window.addEventListener('rncnp-template-open',()=>close());
  mobile.addEventListener('change',sync);sync();
})();
