import {collection,doc,getFirestore,getDocs,getDocFromServer,query,orderBy,setDoc,deleteDoc,serverTimestamp,runTransaction} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

export const audienceOf = t => ['adult','child'].includes(t?.audience) ? t.audience : 'both';

export function templateMessage(title, message, confirmLabel) {
  const dialog = document.createElement('dialog');
  dialog.className = 'ohcon-dialog';
  dialog.innerHTML = '<h2></h2><p></p><form method="dialog"></form>';
  const heading = dialog.querySelector('h2');
  heading.id = 'ohcon-template-message-title';
  heading.textContent = title;
  dialog.setAttribute('aria-labelledby', heading.id);
  dialog.querySelector('p').textContent = message;
  const form = dialog.querySelector('form');
  for (const [label, value] of confirmLabel ? [['Cancel','cancel'],[confirmLabel,'ok']] : [['Done','ok']]) {
    const action = document.createElement('button');
    action.textContent = label;
    action.value = value;
    form.append(action);
  }
  document.body.append(dialog);
  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      const accepted = dialog.returnValue === 'ok';
      dialog.remove();
      resolve(accepted);
    }, {once:true});
    dialog.showModal();
  });
}

function button(parent,label,action) {
  const el=document.createElement('button');
  el.type='button'; el.textContent=label;
  el.onclick=async()=>{
    el.disabled=true;
    try { await action(); } catch(error) { alert(error.message); }
    finally { el.disabled=false; }
  };
  parent.append(el);
  return el;
}

export function setupOhcon({notesDb, activeTemplate, snapshot, summary, restore, startNew}) {
  let current = null, noteIndex;
  let saving = false;
  const saveButton=document.getElementById('saveConsult');
  const newButton=document.getElementById('newConsult');
  function setCurrent(draft) {
    current = draft;
    saveButton.textContent = draft ? 'Update saved consult' : 'Save for later';
  }
  function beginConsult() {
    if (saving || !confirm('Start a new consult with this template? This clears the form on screen. Saved consults stay in the list.')) return;
    startNew();
    dialog.close();
  }
  const dialog=document.createElement('dialog');
  dialog.className='ohcon-dialog';
  dialog.innerHTML='<h2>Saved consults</h2><p role="status"></p><div></div>';
  document.body.append(dialog);
  button(dialog,'New consult',beginConsult);
  button(dialog,'Close',()=>dialog.close());
  const list=dialog.querySelector('div'), status=dialog.querySelector('p');
  const deletedDraftIds = new Set();

  async function drafts() {
    const ready = await window.CEP_AUTH_READY;
    const user = window.CEP_FIREBASE_AUTH?.currentUser;
    if (!ready || !user) throw Error('Sign in to CEP to access saved consults.');
    return collection(getFirestore(window.CEP_FIREBASE_APP),'ohconUsers',user.uid,'consultDrafts');
  }

  async function refresh() {
    list.replaceChildren();
    status.textContent='Loading…';
    try {
      const entries=await getDocs(query(await drafts(),orderBy('updatedAt','desc')));
      for(const entry of entries.docs) {
        if (deletedDraftIds.has(entry.id)) continue;
        const row=document.createElement('section');
        row.dataset.draftId=entry.id;
        const draft=entry.data();
        const name=document.createElement('strong');
        const audience = {adult:'Adult',child:'Child',both:'Both'}[draft.form?.audience];
        name.textContent=[draft.firstName,draft.templateTitle,audience,draft.updatedAt?.toDate().toLocaleString()].filter(Boolean).join(' · ');
        row.append(name);
        button(row,'Resume',async()=>{
          if(saving) throw Error('Wait for the current consult to finish saving.');
          if(!confirm('Replace the consultation currently on screen with this draft?'))return;
          const latest=await getDocFromServer(entry.ref);
          if(!latest.exists())throw Error('This draft was deleted.');
          restore(latest.data());
          setCurrent({id:entry.id,firstName:latest.data().firstName,revision:latest.data().revision});
          dialog.close();
        });
        const copyStatus=document.createElement('p');
        copyStatus.setAttribute('role','status');
        copyStatus.className='ohcon-copy-status';
        button(row,'Copy summary',async()=>{
          copyStatus.textContent='';
          try {
            await navigator.clipboard.writeText(draft.summary);
            copyStatus.textContent='Summary copied.';
          } catch {
            copyStatus.textContent='Could not copy the summary. Try again or open the consult.';
          }
        });
        button(row,'Delete',async()=>{
          if(saving) throw Error('Wait for the current consult to finish saving.');
          if(!confirm('Delete this saved consult from all devices?'))return;
          copyStatus.textContent='Deleting…';
          try {
            await deleteDoc(entry.ref);
          } catch {
            copyStatus.textContent='Could not delete this consult. Try again.';
            return;
          }
          deletedDraftIds.add(entry.id);
          if(current?.id===entry.id)setCurrent(null);
          for (const visibleRow of list.children) {
            if (visibleRow.dataset.draftId === entry.id) {
              visibleRow.remove();
              break;
            }
          }
          if (status.textContent !== 'Loading…') {
            status.textContent = list.childElementCount ? 'Consult deleted.' : 'Consult deleted. No saved consults.';
          }
        });
        row.append(copyStatus);
        list.append(row);
      }
      status.textContent=list.childElementCount?'':'No saved consults.';
    } catch(error) { status.textContent=error.message; }
  }
  document.getElementById('showConsults').onclick=()=>{dialog.showModal();void refresh();};
  newButton.onclick=beginConsult;
  const firstNameDialog=document.createElement('dialog');
  firstNameDialog.className='ohcon-dialog';
  firstNameDialog.innerHTML='<form method="dialog"><label>Patient first name <input required maxlength="50" autocomplete="off" name="firstName"></label><p>Use a first name only.</p><button value="cancel" formnovalidate>Cancel</button><button value="save">Save consult</button></form>';
  document.body.append(firstNameDialog);
  saveButton.onclick=async()=>{
    const input=firstNameDialog.querySelector('input');
    input.value=current?.firstName || '';
    firstNameDialog.returnValue='';
    firstNameDialog.showModal();
  };
  firstNameDialog.onclose=async()=>{
    if(firstNameDialog.returnValue!=='save')return;
    const input=firstNameDialog.querySelector('input'), firstName=input.value.trim();
    input.value='';
    const message=document.getElementById('consultStatus');
    if(!/^[\p{L}\p{M}]+(?:['’\-][\p{L}\p{M}]+)*$/u.test(firstName)) {
      message.textContent='Enter a first name only. Hyphens and apostrophes are allowed.';return;
    }
    saving=true;
    saveButton.disabled=newButton.disabled=true;
    message.textContent='Syncing…';
    try {
      const template=activeTemplate();
      const data={firstName,templateId:template.id,templateTitle:template.title,form:snapshot(),summary:summary(),updatedAt:serverTimestamp()};
      const previous=current;
      const collectionRef=await drafts();
      const ref=previous ? doc(collectionRef,previous.id) : doc(collectionRef);
      data.revision=crypto.randomUUID();
      if(previous) {
        await runTransaction(ref.firestore,async transaction=>{
          const existing=await transaction.get(ref);
          if(!existing.exists() || existing.data().revision!==previous.revision)
            throw Error('This draft changed on another device. Reopen it from Saved consults before updating.');
          transaction.set(ref,data);
        });
      } else await setDoc(ref,data);
      if(current===previous) setCurrent({id:ref.id,firstName,revision:data.revision});
      message.textContent='Saved to your devices.';
    } catch(error) {message.textContent='Could not sync. Your draft is still open. '+error.message;}
    finally {saving=false;saveButton.disabled=newButton.disabled=false;}
  };

  function pickNotes(initial) {
    const search=document.getElementById('relatedNoteSearch');
    const choices=document.getElementById('relatedNoteChoices'), selected=document.getElementById('relatedNoteSelected');
    const links=new Map(initial.map(note=>[note.id,note]));
    let closed=false, generation=0;
    search.value=''; choices.replaceChildren();
    function showSelected() {
      selected.replaceChildren();
      for(const note of links.values())button(selected,'Remove '+note.title,()=>{links.delete(note.id);showSelected();});
    }
    showSelected();
    search.oninput=async()=>{
      const request=++generation;
      const term=search.value.trim().toLocaleLowerCase();
      choices.replaceChildren();
      if(!term)return;
      const db=notesDb();
      if(!db){choices.textContent='Sign in to OHCON to search ChatGPTx notes.';return;}
      try {
        noteIndex ||= getDocs(collection(db,'notes')).then(snap=>snap.docs.map(entry=>{
          const data=entry.data();
          const parsed=new DOMParser().parseFromString(String(data.content||'').replace(/<br\s*\/?\s*>|<\/(div|p|h[1-6]|li)>/gi,'\n'),'text/html');
          parsed.querySelectorAll('script,style').forEach(node=>node.remove());
          const title=String(data.title || parsed.body.querySelector('h1,h2,h3')?.textContent ||
            parsed.body.textContent.split('\n').map(s=>s.trim()).find(Boolean) || 'Untitled note').trim().slice(0,140);
          return {id:entry.id,title};
        })).catch(error=>{noteIndex=null;throw error;});
        choices.textContent='Searching…';
        const notes=await noteIndex;
        if(closed||request!==generation)return;
        choices.replaceChildren();
        for(const note of notes.filter(note=>note.title.toLocaleLowerCase().includes(term)).slice(0,20))
          button(choices,note.title,()=>{links.set(note.id,note);showSelected();});
        if(!choices.children.length)choices.textContent='No matching titles.';
      } catch(error) {if(!closed&&request===generation)choices.textContent=error.message;}
    };
    return {selection:()=>[...links.values()],close:()=>{closed=true;search.oninput=null;}};
  }
  return {pickNotes, detach:()=>{setCurrent(null);document.getElementById('consultStatus').textContent='';}};
}
