const { chromium } = require('playwright');
const S = process.env.S;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  const cdp = await ctx.newCDPSession(p);
  // Swipe with a real touch: start in the middle of the element, move dx in steps, lift.
  const swipe = async (loc, dx, dy = 0) => {
    const bx = await loc.boundingBox();
    const x0 = bx.x + bx.width / 2, y0 = bx.y + bx.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 8; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (dx * i) / 8, y: y0 + (dy * i) / 8 }] });
      await p.waitForTimeout(16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(600);
  };
  const pop = () => p.locator('[data-radix-popper-content-wrapper]');
  const heading = async () => (await p.locator('main h2').filter({ visible: true }).first().innerText()).trim();

  // HOME
  await p.goto('http://localhost:5199/'); await p.waitForTimeout(1500);
  const homeBtn = () => p.getByRole('button', { name: /^Period:/ }).filter({ visible: true }).first();
  ok((await heading()) === 'December spending', 'start Dec ' + await heading());
  await swipe(homeBtn(), 120);
  ok((await heading()) === 'November spending', 'swipe right -> Nov: ' + await heading());
  ok(await pop().count() === 0, 'swipe did not open picker');
  await swipe(homeBtn(), 120);
  ok((await heading()) === 'October spending', 'swipe right again -> Oct');
  await swipe(homeBtn(), -120);
  ok((await heading()) === 'November spending', 'swipe left -> Nov');
  await swipe(homeBtn(), 20);
  ok((await heading()) === 'November spending', 'short move does not change month');
  await swipe(homeBtn(), 10, 80);
  ok((await heading()) === 'November spending', 'vertical move does not change month');
  // tap still opens picker
  await homeBtn().tap(); await p.waitForTimeout(400);
  ok(await pop().count() === 1, 'tap opens picker');
  await pop().getByRole('tab', { name: 'Range' }).tap();
  await pop().getByRole('button', { name: 'Last 6 months' }).tap(); await p.waitForTimeout(800);
  ok((await heading()) === 'Jul – Dec 2026 spending', 'range picked');
  await swipe(homeBtn(), -120);
  ok((await heading()) === 'Jan – Jun 2027 spending', 'range moves forward by 6: ' + await heading());
  await swipe(homeBtn(), 120); await swipe(homeBtn(), 120);
  ok((await heading()) === 'Jan – Jun 2026 spending', 'range moves back by 6 twice: ' + await heading());
  // swipe across years for a single month
  await homeBtn().tap(); await p.waitForTimeout(300);
  await pop().getByRole('tab', { name: 'One month' }).tap();
  await pop().getByRole('button', { name: 'Jan', exact: true }).tap(); await p.waitForTimeout(700);
  await swipe(homeBtn(), 120);
  ok((await heading()) === 'December 2025 spending', 'Jan 2026 -> Dec 2025: ' + await heading());
  // card swipe still works and does not change month
  await swipe(p.locator('main .touch-pan-y').filter({ has: p.getByRole('button', { name: /^Show / }) }).filter({ visible: true }).first(), -120);
  ok((await heading()) === 'December 2025 spending', 'card swipe leaves month alone');
  await p.screenshot({ path: `${S}/swipe-home.png`, clip: { x: 0, y: 0, width: 390, height: 220 } });

  // HISTORY
  await p.goto('http://localhost:5199/history'); await p.waitForTimeout(1500);
  const label = () => p.getByRole('button', { name: /\. Change( date)?$/ }).filter({ visible: true }).first();
  const control = async () => label().locator('xpath=..');
  ok((await label().innerText()).includes('December 2026'), 'history start Dec');
  await swipe(await control(), 120);
  ok((await label().innerText()).includes('November 2026'), 'history swipe right -> Nov: ' + await label().innerText());
  ok(p.url().includes('month=2026-11'), 'url month');
  ok(await pop().count() === 0, 'history swipe did not open picker');
  await swipe(await control(), -120);
  ok((await label().innerText()).includes('December 2026'), 'history swipe left -> Dec');
  // swipe on the label itself (finger starts on the label)
  await swipe(label(), 120);
  ok((await label().innerText()).includes('November 2026'), 'swipe starting on label works');
  // day mode
  await p.getByRole('tab', { name: 'Day' }).filter({ visible: true }).first().tap().catch(async () => p.getByRole('button', { name: 'Day', exact: true }).filter({ visible: true }).first().tap());
  await p.waitForTimeout(800);
  const d0 = await label().innerText();
  await swipe(await control(), 120);
  const d1 = await label().innerText();
  ok(d0 !== d1, `day mode swipe changes day: ${d0} -> ${d1}`);
  // tap label still opens picker (month mode)
  await p.goto('http://localhost:5199/history'); await p.waitForTimeout(1200);
  await label().tap(); await p.waitForTimeout(400);
  ok(await pop().count() === 1, 'history tap opens picker');
  await p.keyboard.press('Escape');
  await p.screenshot({ path: `${S}/swipe-history.png`, clip: { x: 0, y: 0, width: 390, height: 260 } });

  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= 390, 'no overflow');
  console.log(errs.length ? errs.slice(0, 5) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
