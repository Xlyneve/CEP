// Holiday labels are separate from the day's rich note and tickboxes.
export function attachHoliday(dayElement, dateButton, initialLabel, save, dateLabel) {
  let label = typeof initialLabel === 'string' ? initialLabel.slice(0,80) : '';
  const badge=document.createElement('span');badge.className='day-holiday-label';
  const tools=document.createElement('button');tools.type='button';tools.className='day-holiday-tools';tools.textContent='☀';
  tools.setAttribute('aria-label','Mark or edit holiday for '+dateLabel);
  tools.title='Mark or edit holiday';
  dateButton.title='Click to insert a tickbox; Shift-click to mark or edit a holiday';
  const paint=()=>{dayElement.classList.toggle('is-holiday',!!label);badge.hidden=!label;badge.textContent=label?'☀ '+label:'';};
  dateButton.after(tools,badge);paint();
  function open(){
    const dialog=document.createElement('dialog');dialog.className='day-holiday-dialog';dialog.setAttribute('aria-label','Holiday for '+dateLabel);
    const form=document.createElement('form');form.method='dialog';
    const heading=document.createElement('h3');heading.textContent='Holiday · '+dateLabel;
    const fieldLabel=document.createElement('label');fieldLabel.textContent='Holiday name (optional)';
    const input=document.createElement('input');input.type='text';input.maxLength=80;input.placeholder='Annual leave';input.value=label==='Holiday'?'':label;fieldLabel.append(input);
    const actions=document.createElement('div');actions.className='day-holiday-actions';
    const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>dialog.close();
    const remove=document.createElement('button');remove.type='button';remove.textContent='Remove holiday';remove.hidden=!label;
    const submit=document.createElement('button');submit.type='submit';submit.textContent='Save holiday';
    const status=document.createElement('p');status.setAttribute('role','status');
    actions.append(cancel,remove,submit);form.append(heading,fieldLabel,status,actions);dialog.append(form);document.body.append(dialog);
    let pending=false;
    async function commit(next){
      if(pending)return;pending=true;for(const b of actions.children)b.disabled=true;input.disabled=true;
      try{await save(next);label=next;paint();dialog.close();}
      catch{status.textContent='Could not save the holiday. Please try again.';}
      finally{pending=false;for(const b of actions.children)b.disabled=false;input.disabled=false;}
    }
    form.addEventListener('submit',event=>{event.preventDefault();void commit(input.value.trim()||'Holiday');});
    remove.onclick=()=>void commit('');dialog.addEventListener('cancel',event=>{if(pending)event.preventDefault();});
    dialog.addEventListener('close',()=>{dialog.remove();dateButton.focus({preventScroll:true});},{once:true});
    dialog.showModal();cancel.focus({preventScroll:true});
  }
  dateButton.addEventListener('click',event=>{if(event.shiftKey){event.preventDefault();event.stopImmediatePropagation();open();}});
  dateButton.addEventListener('keydown',event=>{if(event.shiftKey&&['Enter',' '].includes(event.key)){event.preventDefault();event.stopImmediatePropagation();open();}});
  tools.addEventListener('click',event=>{event.stopPropagation();open();});
}
