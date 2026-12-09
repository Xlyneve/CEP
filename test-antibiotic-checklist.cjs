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
      await page.goto('http://abx.test/RNCNP.html');
      await page.waitForFunction(() => window.__abxTest, null, {timeout:12000});
      await page.evaluate(() => window.__abxTest.seed([
        { id:'a', title:'AOM', category:'viral', prompts:{antibioticChecklist:{enabled:true,title:'AOM criteria',guidance:'Supportive care',criteria:['First AOM criterion','Second AOM criterion'],reviewNotes:'Review guidance',sourceUrl:'https://example.test/guideline'}}},
        { id:'b', title:'Other condition', category:'viral', prompts:{antibioticChecklist:{enabled:true,title:'Different criteria',criteria:['Different criterion']}}},
        { id:'legacy', title:'Legacy template', category:'viral', prompts:{} }
      ]));
      await page.evaluate(() => window.__abxTest.switch('a'));
      const root = page.locator('#antibioticDecisionChecklist');
      assert.equal(await root.locator('.abx-title').textContent(), 'AOM criteria');
      assert.equal(await root.locator('.abx-criterion').count(), 2);
      assert((await root.locator('.abx-status').textContent()).includes('2 not assessed'));
      await root.locator('.abx-criterion select').first().selectOption('present');
      assert((await root.locator('.abx-status').textContent()).includes('1 present'));
      assert.equal(await root.locator('.abx-criterion').first().getAttribute('data-response'), 'present');
      assert.equal(await page.evaluate(() => window.__abxTest.dirty()), false);
      const definition = await page.evaluate(() => window.__abxTest.collect().antibioticChecklist);
      assert.deepEqual(definition.criteria, ['First AOM criterion','Second AOM criterion']);
      assert(!JSON.stringify(definition).includes('present'));
      await page.evaluate(() => window.__abxTest.switch('b'));
      assert.equal(await root.locator('.abx-criterion').count(), 1);
      assert.equal(await root.locator('.abx-title').textContent(), 'Different criteria');
      assert.equal(await root.locator('select').last().inputValue(), 'unknown');
      await page.evaluate(() => window.__abxTest.switch('a'));
      assert.equal(await root.locator('.abx-criterion select').first().inputValue(), 'unknown');
      await root.locator('.abx-criterion select').first().selectOption('absent');
      await root.locator('.abx-criterion select').last().selectOption('absent');
      assert((await root.locator('.abx-status').textContent()).includes('does not rule out'));
      await root.locator('.abx-reset').click();
      assert((await root.locator('.abx-status').textContent()).includes('2 not assessed'));
      await root.locator('.abx-criterion select').first().selectOption('present');
      await page.evaluate(() => window.__abxTest.clear());
      assert.equal(await root.locator('.abx-criterion select').first().inputValue(), 'unknown');
      await page.evaluate(() => window.__abxTest.switch('legacy'));
      assert(await root.locator('.abx-assessment').isHidden());
      await root.locator('.abx-configure').click();
      await root.locator('.abx-example').click();
      assert.equal(await root.locator('.abx-criterion').count(), 6);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth>innerWidth),false);
      if(process.env.CEP_ABX_PREVIEW) await root.screenshot({path:path.join(process.env.CEP_ABX_PREVIEW,'antibiotic-checklist-'+width+'.png')});
      await root.locator('[data-abx-field="criteria"]').fill('1. Custom criterion\n2. Another custom criterion');
      assert.deepEqual(await page.evaluate(() => window.__abxTest.collect().antibioticChecklist.criteria), ['Custom criterion','Another custom criterion']);
      await root.locator('[data-abx-field="sourceUrl"]').fill('javascript:alert(1)');
      assert(await root.locator('.abx-source').isHidden());
      await root.locator('[data-abx-field="sourceUrl"]').fill('https://example.test/source');
      assert.equal(await page.evaluate(() => window.__abxTest.dirty()), true);
      // Use the real Save and Update handlers with an offline Firestore stub.
      await page.evaluate(() => document.querySelector('#saveTemplateBtn').click());
      await page.locator('#templateMetaTitle').fill('Independent checklist template');
      await page.locator('#templateMetaSaveBtn').click();
      await page.waitForFunction(() => window.__store.templates.some(t=>t.title==='Independent checklist template'));
      await page.waitForFunction(() => document.querySelector('#activeTemplateTitle').textContent==='Independent checklist template');
      let saved = await page.evaluate(() => window.__store.templates.find(t=>t.title==='Independent checklist template'));
      assert.deepEqual(saved.prompts.antibioticChecklist.criteria,['Custom criterion','Another custom criterion']);
      assert.deepEqual(Object.keys(saved.prompts.antibioticChecklist).sort(), ['enabled','title','guidance','criteria','reviewNotes','sourceUrl'].sort());
      await root.locator('.abx-configure').click();
      await root.locator('[data-abx-field="criteria"]').fill('Updated criterion');
      await page.evaluate(() => document.querySelector('#editTemplateBtn').click());
      await page.locator('#templateMetaSaveBtn').click();
      await page.waitForFunction(() => window.__store.writes.some(w=>w.payload.prompts?.antibioticChecklist?.criteria?.[0]==='Updated criterion'));
      saved = await page.evaluate(() => window.__store.templates.find(t=>t.title==='Independent checklist template'));
      assert.deepEqual(saved.prompts.antibioticChecklist.criteria,['Updated criterion']);
      const backup = await page.evaluate(() => window.__store.writes.find(w=>w.name==='consultationTemplateBackups'));
      assert.deepEqual(backup.payload.templateData.prompts.antibioticChecklist.criteria,['Custom criterion','Another custom criterion']);
      await page.evaluate(() => window.__abxTest.switch('b'));
      assert.equal(await root.locator('.abx-title').textContent(), 'Different criteria');
      await page.evaluate(id => window.__abxTest.switch(id), saved.id);
      assert.equal(await root.locator('.abx-criterion').count(),1);
      assert((await root.locator('.abx-criterion').textContent()).includes('Updated criterion'));
      assert.equal(await root.locator('.abx-criterion select').inputValue(),'unknown');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth>innerWidth),false);
      assert.deepEqual(errors,[]);
      console.log(width+': independent templates, assessment reset, safe source links, Save/Update/backups and reload passed');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
