const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const stubs = `
const getApps=()=>[];
const initializeApp=()=>{throw new Error('Offline test: Firebase disabled')};
const serverTimestamp=()=> 'test-timestamp';
const collection=(_db,name)=>({name});
const doc=(_db,name,id)=>({name,id});
const query=ref=>ref;
const orderBy=()=>null;
const addDoc=async(ref,payload)=>{const id='saved-'+(window.__store.writes.length+1);window.__store.writes.push({name:ref.name,id,payload:structuredClone(payload)});if(ref.name==='consultationTemplates')window.__store.templates.push({...payload,id});return {id}};
const updateDoc=async(ref,payload)=>{window.__store.writes.push({name:ref.name,id:ref.id,payload:structuredClone(payload)});Object.assign(window.__store.templates.find(t=>t.id===ref.id),payload)};
const getDocs=async()=>({docs:window.__store.templates.map(t=>({id:t.id,data:()=>{const {id,...data}=t;return data}}))});
`;
const hooks = `
window.__abxTest={seed(templates){window.__store={templates:structuredClone(templates),writes:[]};firebaseReady=true;db={};templatesRef={name:'consultationTemplates'};currentUser={uid:'test-user',email:'test@example.test'};userTemplates=structuredClone(templates);renderTemplates();updateAuthUI()},switch:setActiveTemplate,collect:collectPromptFields,clear:clearForm,reload:loadUserTemplates,dirty:()=>hasUnsavedTemplateEdits};
`;
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 } });
      const errors = [];
      page.on('pageerror', error => {errors.push(error.message);console.error('Page error:',error.message)});
      page.setDefaultTimeout(12000);
      page.on('dialog', dialog => dialog.accept());
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.hostname !== 'abx.test') return route.abort();
        const file = path.join(process.cwd(), decodeURIComponent(url.pathname.slice(1)));
        if (!fs.existsSync(file)) return route.abort();
        let body = fs.readFileSync(file);
        if (file.endsWith('RNCNP.html')) body = body.toString().replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attrs, code) => {
          if (attrs.includes('antibiotic-checklist.js')) return tag;
          if (!attrs.includes('type="module"')) return '';
          return '<script type="module">' + stubs + code.replace(/^import .*;\r?$/gm, '') + hooks + '</script>';
        });
        return route.fulfill({ body, contentType: file.endsWith('.html') ? 'text/html' : file.endsWith('.css') ? 'text/css' : file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
      });
      await page.addInitScript(() => {
        window.__clipboardWrites=[];
        Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.__clipboardWrites.push(text)}});
      });
      await page.goto('http://abx.test/RNCNP.html');
      await page.waitForFunction(() => window.__abxTest, null, {timeout:12000});

      const editor=page.locator('#output');
      assert.equal(await editor.evaluate(el=>el.tagName),'TEXTAREA');
      assert(await page.locator('#copyBtn').isDisabled());
      await page.locator('#patientDemo').fill('37');
      await page.locator('#startTime').fill('0830');
      await page.locator('#endTime').fill('0845');
      await page.locator('#managementPlanFreeText').fill('Original plan line\nReview arranged');
      await page.evaluate(()=>document.querySelector('#generateBtn').click());
      const generated=await editor.inputValue();
      assert(generated.includes('37 year old'));
      assert(generated.includes('Original plan line'));
      assert(generated.includes('START TIME: 0830'));
      assert(generated.includes('END TIME: 0845'));
      const reviewed=generated.replace('Original plan line','Reviewed plan')+'\n\nPasted additional text: <b>literal text</b> & café.\nSecond pasted line';
      await editor.focus();
      await editor.press('Control+A');
      await page.keyboard.insertText(reviewed);
      assert.equal(await editor.inputValue(),reviewed);
      assert.equal(await editor.locator('b').count(),0);
      // Changes to source fields must not replace a summary that has been reviewed.
      await page.locator('#managementPlanFreeText').fill('Changed source form text');
      await page.locator('#copyBtn').click();
      assert.equal(await page.evaluate(()=>window.__clipboardWrites.at(-1)),reviewed);
      await page.locator('#copyPlainBtn').click();
      assert.equal(await page.evaluate(()=>window.__clipboardWrites.at(-1)),reviewed);
      await editor.fill('');
      assert(await page.locator('#copyBtn').isDisabled());
      assert(await page.locator('#copyPlainBtn').isDisabled());
      await editor.fill('  ');assert(await page.locator('#copyBtn').isDisabled());
      await editor.fill('Manual summary');assert(await page.locator('#copyBtn').isEnabled());
      await page.evaluate(()=>document.querySelector('#generateBtn').click());
      assert((await editor.inputValue()).includes('Changed source form text'));
      assert(!(await editor.inputValue()).includes('Manual summary'));
      await page.evaluate(()=>window.__abxTest.clear());
      assert.equal(await editor.inputValue(),'');assert(await page.locator('#copyBtn').isDisabled());
      await editor.fill('Reviewed note only');
      assert.equal(await page.evaluate(()=>window.__abxTest.dirty()),false);
      await page.evaluate(()=>window.__abxTest.seed([{id:'other',title:'Other template',category:'viral',prompts:{}}]));
      await page.evaluate(()=>window.__abxTest.switch('other'));
      assert.equal(await editor.inputValue(),'');assert(await page.locator('#copyBtn').isDisabled());
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      assert.deepEqual(errors,[]);
      console.log(width+': generate, edit/paste, copy reviewed text, regeneration and clear/template reset passed');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
