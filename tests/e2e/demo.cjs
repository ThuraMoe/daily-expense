// Demo mode (try the app without signing in): "Try the demo" on the login page and the
// /demo link, sample data on every page, adding an expense, every built theme on any day,
// and above all safety: the demo never calls Firebase (sign-in, database or analytics),
// never reads or changes the signed-in person's saved choices on the same browser, can
// only write inside its own made-up account, and is cleared by Leave demo / Sign in.
// The fake Firebase notes every call in window.__fbCalls (tests/e2e/mocks).
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:5199';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
// A day inside the New Year window (29 Dec – 4 Jan).
const NOW = '2026-12-29T10:00:00';
// What a signed-in person had saved on this browser before the demo.
const REAL = { appearance: '{"theme":"forest","color":"blue","seasonal":false,"animations":true}', theme: 'dark', 'last-currency': 'KHR' };

const calls = (p) => p.evaluate(() => window.__fbCalls || []);
const realKeys = (p) => p.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])), Object.keys(REAL));
const demoKeys = (p) => p.evaluate(() => Object.keys(sessionStorage).filter((k) => k === 'demo-mode' || k.startsWith('demo:')));

(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async ({ loggedOut = true, w = 390, h = 844 } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 768, isMobile: w < 768 });
    const p = await c.newPage();
    // Demo errors from the guard would be page errors too.
    p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(([loggedOut, real]) => {
      window.__loggedOut = loggedOut;
      window.__emptyDb = loggedOut; // logged out: the fake Firebase holds nothing to see
      if (!sessionStorage.getItem('seeded')) {
        sessionStorage.setItem('seeded', '1');
        for (const [k, v] of Object.entries(real)) localStorage.setItem(k, v);
      }
    }, [loggedOut, REAL]);
    await p.clock.setFixedTime(new Date(NOW));
    return { c, p };
  };

  for (const [size, w, h] of [['phone', 390, 844], ['pc', 1440, 1000]]) {
    // 1. Login page → Try the demo.
    const { c, p } = await open({ w, h });
    await p.goto(BASE + '/login'); await p.waitForTimeout(1200);
    const tryBtn = p.getByRole('button', { name: /Try the demo/ });
    ok(await tryBtn.isVisible(), `${size}: Try the demo button on the login page`);
    await tryBtn.click(); await p.waitForTimeout(1800);
    ok(new URL(p.url()).pathname === '/', `${size}: demo opens Home (${p.url()})`);
    ok((await demoKeys(p)).includes('demo-mode'), `${size}: demo switch is in this tab only (sessionStorage)`);
    ok(await p.locator('[data-demo-bar]').isVisible(), `${size}: Demo bar shows`);
    ok(await p.getByRole('button', { name: 'Sign in' }).isVisible(), `${size}: Sign in button on the Demo bar`);
    const home = await p.locator('main').innerText();
    ok(/Spent/.test(home) && /\$\d/.test(home), `${size}: Home shows sample spending in dollars`);
    ok(!/Thura|t@example\.com/.test(home), `${size}: no real account name on Home`);
    ok((await calls(p)).length === 0, `${size}: no Firebase call on Home (${(await calls(p)).join(', ')})`);

    // 2. Every page works on sample data, still without Firebase.
    for (const path of ['/history', '/compare', '/income', '/settings', '/settings/themes', '/spending/Drink']) {
      await p.goto(BASE + path); await p.waitForTimeout(1100);
      ok(new URL(p.url()).pathname === path, `${size}: ${path} opens in the demo`);
      ok(await p.locator('[data-demo-bar]').isVisible(), `${size}: Demo bar on ${path}`);
    }
    ok((await calls(p)).length === 0, `${size}: no Firebase call on any page (${(await calls(p)).join(', ')})`);

    // 3. Me: demo account, no install row, Sign in / Leave demo in place of Sign out.
    await p.goto(BASE + '/settings'); await p.waitForTimeout(1000);
    const me = await p.locator('main').innerText();
    ok(/Sample data · nothing is saved/.test(me), `${size}: Me says sample data`);
    ok(!/Signed in with Google/.test(me), `${size}: Me does not say signed in`);
    ok(!/Add to home screen/.test(me), `${size}: no Add to home screen in the demo`);
    ok(/Leave demo/.test(me) && !/Sign out/.test(me), `${size}: Leave demo in place of Sign out`);

    // 4. Add an expense: kept in the tab, never sent to Firebase.
    await p.goto(BASE + '/'); await p.waitForTimeout(1000);
    await p.getByRole('button', { name: /Add expense/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(600);
    await p.getByLabel('Amount', { exact: true }).fill('4.25');
    await p.getByLabel('Name (optional)').fill('Demo test snack');
    await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    const stored = await p.evaluate(() => sessionStorage.getItem('demo:data') || '');
    ok(stored.includes('Demo test snack'), `${size}: new expense kept in the tab`);
    ok((await calls(p)).length === 0, `${size}: adding an expense calls no Firebase`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await p.reload(); await p.waitForTimeout(1500);
    ok((await p.evaluate(() => sessionStorage.getItem('demo:data') || '')).includes('Demo test snack'), `${size}: the change stays after a reload`);

    // 5. Themes: today's festival first (New Year), then every built theme can be picked.
    ok((await p.evaluate(() => document.documentElement.dataset.theme)) === 'newyear', `${size}: demo opens with the New Year theme on 29 Dec`);
    await p.goto(BASE + '/settings/themes'); await p.waitForTimeout(1000);
    for (const [name, id] of [['Christmas', 'christmas'], ['Forest', 'forest'], ['Color', 'color'], ['New Year', 'newyear']]) {
      await p.getByRole('radio', { name: new RegExp('^' + name + ',') }).click(); await p.waitForTimeout(500);
      ok((await p.evaluate(() => document.documentElement.dataset.theme)) === id, `${size}: picking ${name} shows it`);
    }
    await p.getByRole('radio', { name: /^Christmas,/ }).click(); await p.waitForTimeout(400);
    await p.reload(); await p.waitForTimeout(1500);
    ok((await p.evaluate(() => document.documentElement.dataset.theme)) === 'christmas', `${size}: the demo keeps its theme after a reload`);
    ok((await p.evaluate(() => sessionStorage.getItem('demo:appearance') || '')).includes('christmas'), `${size}: demo theme saved under a demo key`);
    const valentine = p.getByRole('radio', { name: /^Valentine,/ });
    ok((await valentine.getAttribute('aria-disabled')) === 'true', `${size}: themes not built yet stay "Coming soon"`);

    // 6. The signed-in person's saved choices on this browser are untouched.
    ok(JSON.stringify(await realKeys(p)) === JSON.stringify(REAL), `${size}: real saved choices unchanged (${JSON.stringify(await realKeys(p))})`);

    // 7. Guards: sign-in and the real database refuse in the demo; no writing outside the demo account.
    const guard = await p.evaluate(async () => {
      const out = {};
      try { (await import('/src/firebaseConfig.ts')).getAppAuth(); out.auth = 'ran'; } catch (e) { out.auth = String(e.message); }
      const db = await import('/src/data/db.ts');
      const snap = await db.get(db.ref(db.getDatabase(), 'expenses/users/test'));
      out.other = snap.val();
      try { await db.set(db.ref(db.getDatabase(), 'expenses/users/someone-else/x'), 1); out.write = 'ran'; } catch (e) { out.write = String(e.message); }
      return out;
    });
    ok(/blocked/.test(guard.auth), `${size}: Firebase sign-in is blocked in the demo (${guard.auth})`);
    ok(guard.other === null, `${size}: another account reads as empty`);
    ok(/not allowed/.test(guard.write), `${size}: writing outside the demo account fails (${guard.write})`);
    ok((await calls(p)).length === 0, `${size}: still no Firebase call at all (${(await calls(p)).join(', ')})`);

    // 8. Leave demo (Me): back to the login page, demo data gone.
    await p.goto(BASE + '/settings'); await p.waitForTimeout(1000);
    await p.getByRole('button', { name: 'Leave demo' }).first().click(); await p.waitForTimeout(400);
    await p.getByRole('alertdialog').getByRole('button', { name: 'Leave demo' }).click(); await p.waitForTimeout(1500);
    ok(new URL(p.url()).pathname === '/login', `${size}: Leave demo opens the login page`);
    ok((await demoKeys(p)).length === 0, `${size}: Leave demo clears every demo key (${(await demoKeys(p)).join(', ')})`);
    ok(JSON.stringify(await realKeys(p)) === JSON.stringify(REAL), `${size}: real saved choices still unchanged after leaving`);
    await c.close();
  }

  // 8b. The "Try demo" pill at the top shows without scrolling, even on a short phone, and starts the demo.
  {
    const { c, p } = await open({ w: 360, h: 640 });
    await p.goto(BASE + '/login'); await p.waitForTimeout(1200);
    const pill = p.getByRole('button', { name: 'Try demo', exact: true });
    const box = await pill.boundingBox();
    ok(box && box.y >= 0 && box.y + box.height <= 640, 'short phone: Try demo pill is on screen without scrolling');
    await pill.click(); await p.waitForTimeout(1800);
    ok(new URL(p.url()).pathname === '/' && await p.locator('[data-demo-bar]').isVisible(), 'Try demo pill opens the demo');
    ok((await calls(p)).length === 0, 'Try demo pill: no Firebase call');
    await c.close();
  }

  // 9. The /demo link starts the demo; Sign in on the Demo bar ends it.
  {
    const { c, p } = await open();
    await p.goto(BASE + '/demo'); await p.waitForTimeout(1800);
    ok(new URL(p.url()).pathname === '/' && await p.locator('[data-demo-bar]').isVisible(), '/demo link opens the demo');
    ok((await calls(p)).length === 0, '/demo: no Firebase call');
    await p.locator('[data-demo-bar]').getByRole('button', { name: 'Sign in' }).click(); await p.waitForTimeout(1500);
    ok(new URL(p.url()).pathname === '/login', 'Sign in on the Demo bar opens the login page');
    ok((await demoKeys(p)).length === 0, 'Sign in clears the demo');
    await c.close();
  }

  // 10. A signed-in person who opens /demo stays in their own app (the demo never mixes in).
  {
    const { c, p } = await open({ loggedOut: false });
    await p.goto(BASE + '/demo'); await p.waitForTimeout(1500);
    ok(new URL(p.url()).pathname === '/', 'signed in: /demo goes to their own Home');
    ok(!(await p.locator('[data-demo-bar]').count()), 'signed in: no Demo bar');
    ok((await calls(p)).some((x) => x.startsWith('db.')), 'signed in: the fake Firebase notes real calls (so the demo checks above mean something)');
    ok((await demoKeys(p)).length === 0, 'signed in: the demo did not start');
    // And the real database refuses if the demo switch is ever set in a signed-in tab.
    const blocked = await p.evaluate(async () => {
      const db = await import('/src/data/db.ts');
      sessionStorage.setItem('demo-mode', '1');
      try { db.ref(db.getDatabase(), 'expenses/users/test'); return 'ran'; } catch (e) { return String(e.message); } finally { sessionStorage.removeItem('demo-mode'); }
    });
    ok(/blocked/.test(blocked), `signed in + demo switch: the real database refuses (${blocked})`);
    await c.close();
  }

  // Errors thrown on purpose by the checks above are not page errors; anything else is.
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
  process.exit(fail ? 1 : 0);
})();
