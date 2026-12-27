const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const themes = (process.env.CEP_TEST_THEME || 'notebook-pop').split(',');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    for (const theme of themes) for (const width of [1280, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('http://sections.test/**', route => {
        const name = new URL(route.request().url()).pathname.slice(1);
        const file = path.join(process.cwd(), name);
        if (!fs.existsSync(file)) return route.abort();
        let body = fs.readFileSync(file);
        if (name === 'home.html') {
          // Exercise the real section script and theme without Firebase/auth/network work.
          body = body.toString().replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi,
            (tag, script) => script.includes('// ===== NOTES-FIRST DASHBOARD HIERARCHY') ? tag : '');
          const source = fs.readFileSync(file, 'utf8');
          const vitals = source.slice(source.indexOf('// ===== VITALS POPUP ====='), source.indexOf('// ===== EMOJI PICKER ====='));
          body = body.replace('</head>', '<script src="page-theme.js"></script><link rel="stylesheet" href="home-card-pins.css"></head>').replace('</body>', '<script>' + vitals + '</script></body>');
        }
        const contentType = name.endsWith('.html') ? 'text/html' : name.endsWith('.css') ? 'text/css' : name.endsWith('.js') ? 'text/javascript' : 'application/octet-stream';
        return route.fulfill({ contentType, body });
      });
      await page.addInitScript(theme => {
        localStorage.setItem('xlyneve-color-theme', theme);
        localStorage.setItem('cep-home-card-pin-layout:v1', '{"saved-pin":{"left":250,"top":300}}');
      }, theme);
      await page.goto('http://sections.test/home.html');
      await page.waitForFunction(() => document.querySelectorAll('.dashboard-section-toggle').length === 5);
      await page.waitForFunction(theme => [...document.styleSheets].some(sheet => sheet.href?.includes(theme + '.css')), theme);
      const frequentCircles = page.locator('.dashboard-frequent-circles > .circle');
      assert.equal(await frequentCircles.count(), 10);
      const firstCircle = await frequentCircles.nth(0).boundingBox();
      const secondCircle = await frequentCircles.nth(1).boundingBox();
      assert.ok(Math.abs(firstCircle.y - secondCircle.y) < 2 && secondCircle.x > firstCircle.x,
        'Frequently Used circles should start in a horizontal row');
      await page.clock.install();
      const storedLayout = await page.evaluate(() => localStorage.getItem('cep-home-card-pin-layout:v1'));

      for (const section of ['admin', 'notes', 'home', 'prescribing', 'urgent-care']) {
        const toggle = page.locator(`#dashboardSection-${section}-toggle`);
        const panel = page.locator(`#dashboardSection-${section}`);
        await toggle.click();
        assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
        const tabShape = await toggle.evaluate(element => { const s = getComputedStyle(element); return { radius: s.borderRadius, edge: s.borderBottomWidth }; });
        assert.equal(tabShape.radius, '15px 15px 3px 3px');
        assert.equal(tabShape.edge, '6px');
        assert.equal(await panel.evaluate(element => element.matches(':popover-open')), true);
        const spacing = await panel.evaluate(element => { const s = getComputedStyle(element); return { top: s.paddingTop, bottom: s.paddingBottom, left: s.paddingLeft, right: s.paddingRight }; });
        assert.equal(spacing.top, spacing.bottom, 'Cards need equal blur space above and below');
        assert.equal(spacing.left, spacing.right, 'Cards need equal blur space on both sides');
        const alignment = await panel.evaluate(element => {
          const box = element.getBoundingClientRect();
          const cards = [...element.querySelectorAll('.card')].map(card => card.getBoundingClientRect());
          return { scrolling: element.scrollHeight > element.clientHeight + 1, above: Math.min(...cards.map(card => card.top)) - box.top, below: box.bottom - Math.max(...cards.map(card => card.bottom)) };
        });
        if (!alignment.scrolling) assert.ok(Math.abs(alignment.above - alignment.below) <= 2, 'Card rows must be vertically centered in the blur');
        const box = await panel.boundingBox();
        assert.ok(box.x >= 0 && box.y >= 0);
        assert.ok(box.x + box.width <= width + 1);
        assert.ok(box.y + box.height <= 901);
        const viewport = await page.evaluate(() => ({width: document.documentElement.clientWidth, height: innerHeight}));
        assert.ok(Math.abs(box.x + box.width / 2 - viewport.width / 2) <= 2, 'Section should be horizontally centered');
        assert.ok(Math.abs(box.y + box.height / 2 - viewport.height / 2) <= 2, 'Section should be vertically centered');
        assert.equal(await panel.locator('.dashboard-section-panel-tools,.dashboard-section-close').count(), 0);
        const link = panel.locator('.card').first();
        const href = await link.getAttribute('href');
        const linkBox = await link.boundingBox();
        const point = { x: linkBox.x + linkBox.width / 2, y: linkBox.y + linkBox.height / 2 };
        await page.evaluate(point => {
          const pin = document.createElement('section');
          pin.id = 'overlapping-pin';
          pin.className = 'cep-home-pin';
          Object.assign(pin.style, { left: (point.x - 35) + 'px', top: (point.y - 25) + 'px', width: '120px', height: '80px', zIndex: '2147483646', background: '#ccc' });
          pin.style.setProperty('display', 'block', 'important');
          pin.textContent = 'Pinned note';
          document.body.append(pin);
        }, point);
        const pinBefore = await page.locator('#overlapping-pin').boundingBox();
        if (process.env.CEP_SECTION_PREVIEW && section === 'admin') {
          await page.screenshot({ path: path.join(process.env.CEP_SECTION_PREVIEW, 'section-panel-' + width + '.png') });
        }
        assert.equal(await page.evaluate(point => !!document.elementFromPoint(point.x, point.y)?.closest('.dashboard-section-foreground'), point), true);
        assert.equal(await link.getAttribute('href'), href);

        if (section === 'admin') {
          await link.focus();
          await page.mouse.move(0, 0);
          await page.clock.runFor(11000);
          assert.equal(await toggle.getAttribute('aria-expanded'), 'true', 'Focused panel must stay open past the timeout');
          await page.keyboard.press('Escape');
        } else if (section === 'notes') {
          await page.mouse.click(2, 2);
        } else {
          await page.keyboard.press('Escape');
        }
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
        assert.equal(await panel.evaluate(element => element.hidden), true);
        assert.equal(await panel.evaluate(element => element.matches(':popover-open')), false);
        if (section !== 'notes') assert.equal(await toggle.evaluate(element => element === document.activeElement), true);
        assert.deepEqual(await page.locator('#overlapping-pin').boundingBox(), pinBefore);
        assert.equal(await page.evaluate(point => document.elementFromPoint(point.x, point.y)?.id, point), 'overlapping-pin');
        await page.locator('#overlapping-pin').evaluate(element => element.remove());
      }

      // Search actions still work after their foreground section closes.
      await page.locator('#dashboardSection-home-toggle').click();
      await page.locator('#dashboardSection-home .card[data-frequent-action="search"]').click();
      assert.equal(await page.locator('#dashboardSection-home').evaluate(element => element.hidden), true);
      assert.equal(await page.locator('#universalSearchPanel').evaluate(element => element.hidden), false);
      await page.locator('#universalSearchPanel').evaluate(element => element.hidden = true);

      // Opening a global tool dismisses the foreground panel first.
      await page.locator('#dashboardSection-admin-toggle').click();
      await page.locator('.top-circles .home-search-icon').click();
      assert.equal(await page.locator('#dashboardSection-admin').evaluate(element => element.hidden), true);
      assert.equal(await page.locator('#universalSearchPanel').evaluate(element => element.hidden), false);
      await page.locator('#universalSearchPanel').evaluate(element => element.hidden = true);

      // Vital Signs uses the browser foreground layer above even very high pin layers.
      await page.locator('#dashboardSection-urgent-care-toggle').click();
      await page.locator('#dashboardSection-urgent-care .card[data-frequent-action="vitals"]').click();
      await page.clock.runFor(250);
      const vitals = page.locator('#vital-signs-table');
      assert.equal(await vitals.evaluate(element => element.matches(':popover-open')), true);
      const vitalsBox = await vitals.boundingBox();
      const vitalsPoint = { x: vitalsBox.x + vitalsBox.width / 2, y: vitalsBox.y + vitalsBox.height / 2 };
      await page.evaluate(point => {
        const pin = document.createElement('section');
        pin.id = 'vitals-overlapping-pin';
        pin.className = 'cep-home-pin';
        pin.style.cssText = 'position:fixed;display:block!important;z-index:2147483646;width:120px;height:90px;background:#ccc;left:' + (point.x - 50) + 'px;top:' + (point.y - 30) + 'px';
        document.body.append(pin);
      }, vitalsPoint);
      assert.equal(await page.evaluate(point => !!document.elementFromPoint(point.x, point.y)?.closest('#vital-signs-table'), vitalsPoint), true);
      await page.locator('#close-btn').click();
      await page.clock.runFor(250);
      assert.equal(await vitals.evaluate(element => element.matches(':popover-open')), false);
      await page.evaluate(() => showTable());
      await page.clock.runFor(250);
      await page.keyboard.press('Escape');
      await page.clock.runFor(250);
      assert.equal(await vitals.evaluate(element => element.style.display), 'none');
      await page.evaluate(() => showTable());
      await page.clock.runFor(250);
      await page.mouse.click(2, 2);
      await page.clock.runFor(250);
      assert.equal(await vitals.evaluate(element => element.matches(':popover-open')), false);
      await page.locator('#vitals-overlapping-pin').evaluate(element => element.remove());

      // Idle sections retain the existing auto-collapse behavior.
      await page.locator('#dashboardSection-admin-toggle').click();
      await page.locator('#dashboardSection-admin-toggle').focus();
      await page.mouse.move(0, 0);
      await page.clock.runFor(11000);
      assert.equal(await page.locator('#dashboardSection-admin').evaluate(element => element.hidden), true);
      assert.equal(await page.evaluate(() => localStorage.getItem('cep-home-card-pin-layout:v1')), storedLayout);
      assert.deepEqual(errors, []);
      console.log(`${theme} ${width}: shared tabs, blurred sections, pin layering, Vital Signs foreground and close controls passed`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
