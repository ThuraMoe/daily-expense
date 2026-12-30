// Auto light / dark by the clock (2026-12-30): Auto shows light from 6 AM to 6 PM on the
// phone's own time and dark otherwise, whatever the phone's own setting; it switches at
// 6 PM while the app is open; Light and Dark stay fixed; the status bar matches the app.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:5199';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const isDark = (p) => p.evaluate(() => document.documentElement.classList.contains('dark'));
const bars = (p) => p.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.content).join(','));

(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async ({ time, scheme = 'light', theme, live = false } = {}) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    if (theme) await p.addInitScript((t) => localStorage.setItem('theme', t), theme);
    if (live) await p.clock.install({ time: new Date(time) }); else await p.clock.setFixedTime(new Date(time));
    await p.goto(BASE + '/'); await p.waitForTimeout(1500);
    return { c, p };
  };

  // 1. Auto (nothing saved) by the hour, on a phone set to light and on one set to dark.
  for (const scheme of ['light', 'dark']) {
    for (const [t, dark] of [['2026-12-22T05:59:00', true], ['2026-12-22T06:00:00', false], ['2026-12-22T10:00:00', false], ['2026-12-22T17:59:00', false], ['2026-12-22T18:00:00', true], ['2026-12-22T23:30:00', true]]) {
      const { c, p } = await open({ time: t, scheme });
      ok(await isDark(p) === dark, `${scheme} phone, ${t.slice(11, 16)}: ${dark ? 'dark' : 'light'}`);
      // Color theme status bar: both tags carry the app's own look.
      ok(await bars(p) === (dark ? '#12121a,#12121a' : '#f3f3f5,#f3f3f5'), `${scheme} phone, ${t.slice(11, 16)}: status bar`);
      await c.close();
    }
  }

  // 2. The start-up script already puts the right look on before the app loads.
  {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    const p = await c.newPage();
    await p.clock.setFixedTime(new Date('2026-12-22T20:00:00'));
    let early = null;
    await p.addInitScript(() => {
      new MutationObserver((_, o) => { if (document.body) { window.__early = document.documentElement.classList.contains('dark'); o.disconnect(); } })
        .observe(document, { childList: true, subtree: true });
    });
    await p.goto(BASE + '/'); await p.waitForTimeout(800);
    early = await p.evaluate(() => window.__early);
    ok(early === true, 'start-up script: dark at 8 PM before the app loads');
    await c.close();
  }

  // 3. Light and Dark stay fixed whatever the hour.
  {
    let { c, p } = await open({ time: '2026-12-22T21:00:00', theme: 'light' });
    ok(!(await isDark(p)), 'Light at 9 PM stays light');
    ok(await bars(p) === '#f3f3f5,#f3f3f5', 'Light at 9 PM: light status bar');
    await c.close();
    ({ c, p } = await open({ time: '2026-12-22T10:00:00', theme: 'dark' }));
    ok(await isDark(p), 'Dark at 10 AM stays dark');
    ok(await bars(p) === '#12121a,#12121a', 'Dark on a light phone: dark status bar');
    await c.close();
  }

  // 4. Live switch at 6 PM and back at 6 AM while the app stays open.
  {
    const { c, p } = await open({ time: '2026-12-22T17:59:00', live: true });
    ok(!(await isDark(p)), 'live: light at 5:59 PM');
    await p.clock.fastForward('02:00');
    await p.waitForTimeout(500);
    ok(await isDark(p), 'live: dark after 6 PM');
    await p.clock.fastForward('12:00:00');
    await p.waitForTimeout(500);
    ok(!(await isDark(p)), 'live: light again after 6 AM');
    await c.close();
  }

  // 5. Me page: Auto chosen goes back to the clock after the top bar picked Dark.
  {
    const { c, p } = await open({ time: '2026-12-22T10:00:00', theme: 'dark' });
    await p.goto(BASE + '/settings'); await p.waitForTimeout(1200);
    await p.locator('[role="radio"]:has-text("Auto")').filter({ visible: true }).first().click();
    await p.waitForTimeout(300);
    ok(!(await isDark(p)) && (await p.evaluate(() => localStorage.theme)) === 'auto', 'Me: Auto at 10 AM shows light');
    await c.close();
  }

  // 6. Demo: Auto by the clock too, kept in the tab, never the real choice.
  {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('theme', 'light'); sessionStorage.setItem('demo-mode', '1'); window.__loggedOut = true; });
    await p.clock.setFixedTime(new Date('2026-12-22T20:00:00'));
    await p.goto(BASE + '/'); await p.waitForTimeout(1500);
    ok(await isDark(p), 'demo: dark at 8 PM (its own Auto, not the saved Light)');
    ok((await p.evaluate(() => localStorage.theme)) === 'light', 'demo: real choice untouched');
    await c.close();
  }

  await b.close();
  console.log(errs.length ? 'errors: ' + errs.join(' | ') : 'no errors');
  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
