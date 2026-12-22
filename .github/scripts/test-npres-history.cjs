const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
// Run from the repository root with Playwright and Edge. All requests are intercepted.
;(async()=>{let b=await chromium.launch({channel:'msedge'});try{
const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});p.setDefaultTimeout(3200)
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message)})
p.on('dialog',async d=>{console.log(d.type(),d.message().slice(0,62));await d.accept()})
const sdk=`
export const collection=(db,id)=>({firestore:db,id,path:id}),doc=(db,...parts)=>{const path=[db.path,...parts].filter(Boolean).join('/');return {firestore:db.firestore||db,path,id:path.split('/').pop(),parent:{id:path.split('/')[0]}}}
export const orderBy=()=>{},limit=()=>{},startAfter=()=>{},query=x=>x,serverTimestamp=()=>({toDate:()=>new Date()})
const data=window.records={'medications/medTable':{rows:Array.from({length:30},(_,i)=>({medication:'Example '+i,firstLine:'Sample content '+i,notes:i===0?'<br>&nbsp;':i===1?'':'Testing'}))},'personalNotes/notesPanel':{notes:[]}}
window.reads=[]
export async function getDocFromServer(ref){reads.push(ref.path);const val=structuredClone(data[ref.path]);return {data:()=>val,exists:()=>!!val}}
export async function getDocs(q){let docs=Object.entries(data).filter(([k])=>k.startsWith(q.path+'/')).map(([k,v])=>({ref:doc(q.firestore,k),data:()=>v}));return {docs,empty:!docs.length,size:docs.length}}
export async function runTransaction(db,fn){if(window.fail)throw Error('Simulated write failure');const writes=[];const val=await fn({get:async r=>({data:()=>data[r.path]}),set:(r,v)=>writes.push(()=>data[r.path]=v),update:(r,v)=>writes.push(()=>data[r.path]={...data[r.path],...v}),delete:r=>writes.push(()=>delete data[r.path])});writes.forEach(w=>w());return val}
`;
await p.route('**/*',r=>{let f=new URL(r.request().url()).pathname.slice(1).split('/').pop(),body='',contentType='application/javascript'
if(f==='card-pagination.js')body=fs.readFileSync(f,'utf8');if(f==='Npres.html'){body=fs.readFileSync(f,'utf8');contentType='text/html'}
if(f==='auth-guard.js')body='window.CEP_AUTH_READY=Promise.resolve(true)'
if(f.startsWith('record-history'))body=fs.readFileSync(f,'utf8').replace('location.reload();','window.didRestore = true;')
if(f==='npres-auth.js')body='export const prescribingDatabase=async()=>({app:{options:{projectId:"nurse-prescribing-notes"}}})'
if(f==='firebase-firestore.js')body=sdk
if(f.endsWith('.css'))contentType='text/css'
return r.fulfill({body,contentType,headers:{'Access-Control-Allow-Origin':'*'}})})
await p.goto('https://example.org/Npres.html')
const l=x=>p.locator(x), count=x=>l(x).count()
await l('.med-title-trigger').first().waitFor();assert.equal(await count('.is-folded'),2)
assert.deepEqual(await p.evaluate(()=>reads),['medications/medTable'])
await l('.med-title-trigger').first().tap();assert.equal(await count('.is-folded'),1)
await l('#expandMeds').click();assert.equal(await count('.is-folded'),0)
await p.evaluate(()=>window.scrollBy(0,700));assert.equal((await l('#medTools').boundingBox()).y,0);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
await l('#searchInput').fill('Example 26');await p.waitForTimeout(220);assert.equal(await count('.med-card:not(.hidden-card)'),1)
await l('#searchInput').fill('');await p.waitForTimeout(220)
await l('.med-name').first().click();await l('.med-name').first().click()
await l('.med-card.selected .card-edit-btn').first().click()
const edit=l('.med-name[contenteditable=true]');await edit.fill('Changed example')
assert(await p.evaluate(()=>!dispatchEvent(new Event('beforeunload',{cancelable:true}))))
await p.evaluate(()=>window.fail=true);await l('.card-save-btn').click();assert.equal(await edit.textContent(),'Changed example')
await p.evaluate(()=>window.fail=false);await l('.card-save-btn').click()
assert.equal(await p.evaluate(()=>records['medications/medTable'].rows[0].medication),'Changed example')
await l('#notesPanelToggle').click();await l('#noteTitleInput').fill('Mock note');await l('#saveNoteBtn').click();await l('#noteTitleInput').fill('Second');await l('#saveNoteBtn').click();await l('#closeNotesPanelBtn').click()
assert.equal(await p.evaluate(()=>records['personalNotes/notesPanel'].notes.length),2)
await p.getByRole('button',{name:'History',exact:true}).click()
console.log('history rows',await count('dialog section'))
assert.equal(await count('dialog section'),3)
const result=await p.evaluate(async()=>{
const {historyFor}=await import('./record-history.js?v=1')
const sdk=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js')
const db={app:{options:{projectId:'cepx-f9d2a'}}}
let denied=false
try{historyFor(db,['medications'])}catch{denied=true}
const h=historyFor(db,['notebookNotes'])
const ref=sdk.doc(db,'notebookNotes','sample')
records[ref.path]={title:'Start'}
for(let i=0;i<8;i++)await h.change(ref,{title:'Edit '+i})
const versions=()=>Object.keys(records).filter(k=>k.startsWith('versions_notebookNotes/')).length
if(versions()!==5)throw Error('rotation')
const rev=records[ref.path].historyRevision
await h.change(ref,{title:'Edit 7'})
if(records[ref.path].historyRevision!==rev)throw Error('redundant write')
try{await h.change(ref,{title:'stale'},{base:{data:()=>({title:'out of date'})}});throw Error('missed conflict')}catch(e){if(!e.message.includes('another device'))throw e}
await h.change(ref,null)
if(records[ref.path])throw Error('delete')
const calendar=historyFor(db,['calendar','todos'])
const month=sdk.doc(db,'calendar','2026-12')
records[month.path]={1:'A',2:'B'}
await calendar.change(month,{1:'C'},{day:1,create:true})
if(records[month.path][2]!=='B'||records['versions_calendar/calendar_2026-12_1_1'].payload!=='A')throw Error('calendar')
return {denied,count:versions()}
})
assert.deepEqual(result,{denied:true,count:5})
assert.equal(errors.length,0)


await p.locator('dialog section').first().getByRole('button').click()
await p.waitForFunction(()=>window.didRestore)
assert.equal(await p.evaluate(()=>records['medications/medTable'].rows[0].medication),'Example 0')
assert.equal(await p.evaluate(()=>records['versions_medications/medications_medTable__2'].payload.rows[0].medication),'Changed example')
console.log('Verified recovered list and undo version')
const resultPager=await p.evaluate(async()=>{
const {createCardPager}=await import('./card-pagination.js')
const host=document.createElement('div'), input=document.createElement('input');input.id='sampleSearch';document.body.append(host,input)
let subscriptions=0,send
const pager=createCardPager({container:host, search:'#sampleSearch', pageSize:2,deliver:()=>{},listen:(opts,cb)=>{subscriptions++;send=cb;return ()=>{}}})
send({docs:[{id:'A'}]})
input.value='A';input.dispatchEvent(new Event('input'));await new Promise(r=>setTimeout(r,40))
const small=subscriptions
send({docs:[{id:'A'},{id:'B'},{id:'C'}]})
pager.stop();return [small,subscriptions]
});assert.deepEqual(resultPager,[1,2]);console.log('Search subscription reuse and overflow passed')
}finally{await b.close()}})()
