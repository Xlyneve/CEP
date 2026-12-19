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
        {id:'legacy',title:'Legacy template',category:'viral',prompts:{}},
        {id:'hidden-list',title:'Hidden list case',category:'viral',prompts:{antibioticChecklist:{version:2,presentations:[{id:'hidden-items',checklist:{enabled:false,title:'Saved items',criteria:['Saved criterion'],rule:{mode:'count',minimum:1}}},{id:'empty-list',checklist:{enabled:true,title:'Empty presentation',criteria:[]}}]}}}
      ]));
      await page.evaluate(() => window.__abxTest.switch('hidden-list'));
      const restored=page.locator('#antibioticDecisionChecklist');
      await restored.locator('.abx-presentation-picker select').selectOption('hidden-items');
      assert(await restored.locator('.abx-criterion').first().isVisible(),'Saved criteria must display even when an old enabled flag is false');
      await restored.locator('.abx-presentation-picker select').selectOption('empty-list');
      assert(await restored.locator('.abx-editor').isVisible(),'Selecting an empty list should open its editor');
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
      const definition=await page.evaluate(()=>window.__abxTest.collect().antibioticChecklist.presentations[0].checklist);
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
      assert.deepEqual(saved.prompts.antibioticChecklist.presentations[0].checklist.rule.groups,definition.rule.groups);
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
      await page.waitForFunction(()=>window.__store.writes.some(w=>w.payload.prompts?.antibioticChecklist?.presentations?.[0]?.checklist?.rule?.mode==='count'));
      const backup=await page.evaluate(()=>window.__store.writes.find(w=>w.name==='consultationTemplateBackups'));
      assert.deepEqual(backup.payload.templateData.prompts.antibioticChecklist.presentations[0].checklist.rule.groups,definition.rule.groups);
      await page.evaluate(()=>window.__abxTest.switch('a'));
      assert.equal(await root.locator('.abx-status').textContent(),'0 of 3 criteria checked.');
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
      // Each presentation has a separate list, rule, and transient set of ticks.
      await root.locator('[data-abx-field="mode"]').selectOption('count');
      await root.locator('[data-abx-field="minimum"]').fill('1');
      await tick(0).check();assert.equal(await matched(),'true');
      await root.locator('.abx-add-presentation').click();
      await root.locator('[data-abx-field="title"]').fill('Presentation 2');
      await root.locator('[data-abx-field="criteria"]').fill('Second presentation A\nSecond presentation B');
      await root.locator('[data-abx-field="mode"]').selectOption('count');
      await root.locator('[data-abx-field="minimum"]').fill('2');
      assert.equal(await matched(),'false');
      await tick(0).check();assert.equal(await matched(),'false');await tick(1).check();assert.equal(await matched(),'true');
      let multi=await page.evaluate(()=>window.__abxTest.collect().antibioticChecklist);
      assert.equal(multi.presentations.length,2);
      assert.equal(multi.presentations[0].checklist.rule.minimum,1);
      assert.equal(multi.presentations[1].checklist.rule.minimum,2);
      const picker=root.locator('.abx-presentation-picker select');
      await picker.selectOption(multi.presentations[0].id);
      assert.equal(await root.locator('.abx-criterion').count(),6);assert.equal(await matched(),'false');
      await picker.selectOption(multi.presentations[1].id);
      assert.equal(await root.locator('.abx-criterion').count(),2);assert.equal(await matched(),'false');
      await root.locator('.abx-configure').click();
      await root.locator('[data-abx-field="title"]').fill('Presentation 2 — renamed');
      assert((await picker.locator('option:checked').textContent()).includes('renamed'));
      await root.locator('.abx-configure').click();
      if(process.env.CEP_ABX_PREVIEW)await root.screenshot({path:path.join(process.env.CEP_ABX_PREVIEW,'antibiotic-presentations-'+width+'.png')});
      await page.evaluate(()=>document.querySelector('#saveTemplateBtn').click());
      await page.locator('#templateMetaTitle').fill('Two presentations');
      await page.locator('#templateMetaSaveBtn').click();
      await page.waitForFunction(()=>document.querySelector('#activeTemplateTitle').textContent==='Two presentations');
      const savedMulti=await page.evaluate(()=>window.__store.templates.find(t=>t.title==='Two presentations'));
      assert.equal(savedMulti.prompts.antibioticChecklist.presentations.length,2);
      assert.equal(await picker.inputValue(),''); // No presentation is assumed for a new encounter.
      assert(await root.locator('.abx-list').isHidden());
      await picker.selectOption(multi.presentations[1].id);
      await tick(0).check();await tick(1).check();assert.equal(await matched(),'true');
      await page.evaluate(()=>window.__abxTest.clear());
      assert.equal(await picker.inputValue(),'');assert(await root.locator('.abx-list').isHidden());
      await page.evaluate(()=>window.__abxTest.switch('b'));
      assert.equal(await root.locator('.abx-criterion').count(),1);
      await page.evaluate(id=>window.__abxTest.switch(id),savedMulti.id);
      assert.equal(await picker.inputValue(),'');
      await picker.selectOption(multi.presentations[1].id);
      assert.equal(await root.locator('.abx-criterion').count(),2);
      assert.equal(await matched(),'false');
      await root.locator('.abx-configure').click();
      await root.locator('[data-abx-field="minimum"]').fill('1');
      await page.evaluate(()=>document.querySelector('#editTemplateBtn').click());
      await page.locator('#templateMetaSaveBtn').click();
      await page.waitForFunction(()=>window.__store.templates.find(t=>t.title==='Two presentations').prompts.antibioticChecklist.presentations[1].checklist.rule.minimum===1);
      const multiBackup=await page.evaluate(()=>window.__store.writes.filter(w=>w.name==='consultationTemplateBackups').at(-1));
      assert.equal(multiBackup.payload.templateData.prompts.antibioticChecklist.presentations[1].checklist.rule.minimum,2);
      await page.evaluate(()=>window.__abxTest.switch('b'));
      await page.evaluate(id=>window.__abxTest.switch(id),savedMulti.id);
      await picker.selectOption(multi.presentations[1].id);
      await root.locator('.abx-configure').click();
      await root.locator('.abx-remove-presentation').click();
      assert.equal(await root.locator('.abx-criterion').count(),6);assert.equal(await matched(),'false');
      assert.equal(await page.evaluate(()=>window.__abxTest.collect().antibioticChecklist.presentations.length),1);
      await root.locator('.abx-configure').click();
      await root.locator('.abx-remove-presentation').click();
      assert(await root.locator('.abx-assessment').isHidden());
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      assert.deepEqual(errors,[]);
      console.log(width+': tick thresholds, individual OR combined triggers, reorder/delete safety, template/presentation isolation, Save/Update/backups, migration and reset passed');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
