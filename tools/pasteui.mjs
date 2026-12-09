// Opens the wheat paste dialog, then pastes posters of different ages.
import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto('http://127.0.0.1:8765/index.html?studio');
await page.waitForFunction(() => window.__app && window.__app.eng);
await page.evaluate(() => window.__actions ? 0 : 0);
await page.keyboard.press('KeyY'); await page.waitForTimeout(200);
const vb = await (await page.$('#view')).boundingBox();
await page.mouse.click(vb.x + 500, vb.y + 300); await page.waitForTimeout(600);
const open = await page.evaluate(() => document.querySelector('#dlgPaste').open);
await page.screenshot({ path: '/tmp/shots/paste-dlg.png' });
await page.click('#psCancel');
const r = await page.evaluate(async () => {
  const a = window.__app;
  const { renderLessonArt } = { renderLessonArt: null };
  // a poster source: a quick colourful canvas
  const c = document.createElement('canvas'); c.width = 600; c.height = 840; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 840); gr.addColorStop(0, '#ff2d95'); gr.addColorStop(1, '#2d6bff'); g.fillStyle = gr; g.fillRect(0, 0, 600, 840);
  g.fillStyle = '#fff'; g.font = '900 200px sans-serif'; g.fillText('65', 120, 480); g.strokeStyle = '#000'; g.lineWidth = 12; g.strokeText('65', 120, 480);
  const W = a.eng.W, ppc = a.eng.ppc; let k = 0;
  for (const [age, sandwich, size] of [[0, true, [59.4, 84.1, null]], [0.55, true, [59.4, 84.1, null]], [0.9, false, [84.1, 118.9, [1, 2]]]]) {
    a.pasteSrc = { src: c, wCm: size[0], hCm: size[1], sheet: size[2], sandwich, age };
    a.pastePoster((60 + k * 115) * ppc, 95 * ppc); k++;
  }
  a.fullRedraw = true; return a.history.undoStack.length;
});
await page.waitForTimeout(500);
await page.keyboard.press('KeyH');
await page.mouse.move(vb.x + 10, vb.y + 10);
await page.screenshot({ path: '/tmp/shots/paste-wall.png' });
console.log('dialog', open, 'hist', r, errs);
await browser.close();
