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
        {id:'a',title:'AOM',category:'viral',prompts:{antibioticChecklist:{enabled:true,title:'AOM criteria',criteria:['First criterion','Second criterion','Third criterion']}}},
        {id:'b',title:'Other condition',category:'viral',prompts:{antibioticChecklist:{enabled:true,title:'Different criteria',criteria:['Other item'],rule:{mode:'count',minimum:1}}}},
        {id:'legacy',title:'Legacy template',category:'viral',prompts:{}}
      ]));
      await page.evaluate(() => window.__abxTest.switch('a'));
      const root=page.locator('#antibioticDecisionChecklist');
      const tick=index=>root.locator('.abx-criterion input').nth(index);
      const matched=()=>root.locator('.abx-status').getAttribute('data-met');
      assert.equal(await root.locator('.abx-criterion').count(),3);
      assert.equal(await root.locator('.abx-criteria select').count(),0);
      assert.equal(await matched(),'false'); // Existing lists get no invented rule.
      await tick(0).check();
      assert.equal(await matched(),'false');
      assert.equal(await page.evaluate(()=>window.__abxTest.dirty()),false);
      await root.locator('.abx-configure').click();
      await root.locator('[data-abx-field="mode"]').selectOption('count');
      await root.locator('[data-abx-field="minimum"]').fill('2');
      assert.equal(await matched(),'false');
      await tick(1).check();assert.equal(await matched(),'true');
      await tick(1).uncheck();assert.equal(await matched(),'false');
      await root.locator('[data-abx-field="minimum"]').fill('1.5');
      assert.equal(await matched(),'false');
      await root.locator('[data-abx-field="minimum"]').fill('4');
      await tick(1).check();await tick(2).check();assert.equal(await matched(),'false');
      await root.locator('[data-abx-field="mode"]').selectOption('all');
      assert.equal(await matched(),'true');await tick(2).uncheck();assert.equal(await matched(),'false');
      await root.locator('.abx-reset').click();
      await root.locator('[data-abx-field="mode"]').selectOption('custom');
      await root.locator('.abx-add-group').click();
      await root.locator('.abx-group').nth(0).locator('input').nth(0).check();
      await root.locator('.abx-add-group').click();
      await root.locator('.abx-group').nth(1).locator('input').nth(1).check();
      await root.locator('.abx-group').nth(1).locator('input').nth(2).check();
      await tick(0).check();assert.equal(await matched(),'true'); // Individual trigger.
      await tick(0).uncheck();await tick(1).check();assert.equal(await matched(),'false');
      await tick(2).check();assert.equal(await matched(),'true'); // Combination.
      const definition=await page.evaluate(()=>window.__abxTest.collect().antibioticChecklist);
      assert.deepEqual(definition.rule.groups,[[definition.itemIds[0]],[definition.itemIds[1],definition.itemIds[2]]]);
      assert(!('responses' in definition));assert(!('ticks' in definition));
      await root.locator('[data-abx-field="criteria"]').fill('Third criterion\nFirst criterion\nSecond criterion');
      assert.equal(await matched(),'true'); // Stable identity through reordering.
      await root.locator('.abx-configure').click();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      if(process.env.CEP_ABX_PREVIEW)await root.screenshot({path:path.join(process.env.CEP_ABX_PREVIEW,'antibiotic-ticks-'+width+'.png')});
      await page.evaluate(()=>document.querySelector('#saveTemplateBtn').click());
      await page.locator('#templateMetaTitle').fill('Independent tick list');
      await page.locator('#templateMetaSaveBtn').click();
      await page.waitForFunction(()=>window.__store.templates.some(t=>t.title==='Independent tick list'));
      await page.waitForFunction(()=>document.querySelector('#activeTemplateTitle').textContent==='Independent tick list');
      let saved=await page.evaluate(()=>window.__store.templates.find(t=>t.title==='Independent tick list'));
      assert.deepEqual(saved.prompts.antibioticChecklist.rule.groups,definition.rule.groups);
      assert.equal(await matched(),'false');
      assert.equal(await root.locator('.abx-criteria input:checked').count(),0);
      await tick(1).check();assert.equal(await matched(),'true');
      await page.evaluate(()=>window.__abxTest.switch('b'));
      assert.equal(await root.locator('.abx-title').textContent(),'Different criteria');
      assert.equal(await matched(),'false');await tick(0).check();assert.equal(await matched(),'true');
      await page.evaluate(id=>window.__abxTest.switch(id),saved.id);
      assert.equal(await matched(),'false');await tick(1).check();assert.equal(await matched(),'true');
      await page.evaluate(()=>window.__abxTest.clear());
      assert.equal(await matched(),'false');assert.equal(await root.locator('.abx-criteria input:checked').count(),0);
      await root.locator('.abx-configure').click();
      // Changing a referenced item cannot silently weaken a combination or retarget its trigger.
      await root.locator('[data-abx-field="criteria"]').fill('First criterion\nSecond criterion');
      await tick(0).check();assert.equal(await matched(),'false');
      assert((await root.locator('.abx-groups').textContent()).includes('changed or removed'));
      await root.locator('[data-abx-field="mode"]').selectOption('count');
      await root.locator('[data-abx-field="minimum"]').fill('2');
      await tick(1).check();assert.equal(await matched(),'true');
      await page.evaluate(()=>document.querySelector('#editTemplateBtn').click());
      await page.locator('#templateMetaSaveBtn').click();
      await page.waitForFunction(()=>window.__store.writes.some(w=>w.payload.prompts?.antibioticChecklist?.rule?.mode==='count'));
      const backup=await page.evaluate(()=>window.__store.writes.find(w=>w.name==='consultationTemplateBackups'));
      assert.deepEqual(backup.payload.templateData.prompts.antibioticChecklist.rule.groups,definition.rule.groups);
      await page.evaluate(()=>window.__abxTest.switch('a'));
      assert((await root.locator('.abx-status').textContent()).includes('Set your rule'));
      await page.evaluate(id=>window.__abxTest.switch(id),saved.id);
      assert.equal(await root.locator('.abx-criterion').count(),2);
      await tick(0).check();assert.equal(await matched(),'false');await tick(1).check();assert.equal(await matched(),'true');
      await root.locator('.abx-reset').click();assert.equal(await matched(),'false');
      await page.evaluate(()=>window.__abxTest.switch('legacy'));
      assert(await root.locator('.abx-assessment').isHidden());
      await root.locator('.abx-configure').click();
      await root.locator('.abx-extra summary').click();
      await root.locator('.abx-example').click();
      assert.equal(await root.locator('.abx-criterion').count(),6);
      assert.equal(await matched(),'false'); // Example does not invent a prescribing rule.
      await root.locator('[data-abx-field="sourceUrl"]').fill('javascript:alert(1)');
      assert(await root.locator('.abx-source').isHidden());
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      assert.deepEqual(errors,[]);
      console.log(width+': tick thresholds, individual OR combined triggers, reorder/delete safety, template isolation, Save/Update/backups and reset passed');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
