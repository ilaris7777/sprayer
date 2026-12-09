// Makes a sticker on the sticker table, slaps it, sprays over it, peels it.
import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto('http://127.0.0.1:8765/index.html?studio');
await page.waitForFunction(() => window.__app && window.__app.eng);
await page.keyboard.press('KeyX'); await page.waitForTimeout(200);
const vb = await (await page.$('#view')).boundingBox();
await page.mouse.click(vb.x + 500, vb.y + 300); await page.waitForTimeout(400);
const open = await page.evaluate(() => document.querySelector('#dlgSticker').open);
const cb = await (await page.$('#stCanvas')).boundingBox();
const line = async (pts) => { await page.mouse.move(cb.x + pts[0][0] * cb.width, cb.y + pts[0][1] * cb.height); await page.mouse.down(); for (const [x, y] of pts.slice(1)) { await page.mouse.move(cb.x + x * cb.width, cb.y + y * cb.height, { steps: 8 }); } await page.mouse.up(); };
await line([[0.15, 0.8], [0.25, 0.45], [0.35, 0.8], [0.45, 0.45], [0.55, 0.8]]);
await line([[0.6, 0.5], [0.85, 0.75], [0.6, 0.8], [0.9, 0.45]]);
await page.screenshot({ path: '/tmp/shots/sticker-table.png' });
await page.click('#stSave'); await page.waitForTimeout(300);
for (const [x, y] of [[400, 250], [470, 280], [700, 400]]) { await page.mouse.click(vb.x + x, vb.y + y); await page.waitForTimeout(150); }
// spray over the first two stickers
await page.keyboard.press('KeyB');
await page.mouse.move(vb.x + 360, vb.y + 265); await page.mouse.down();
for (let k = 0; k <= 30; k++) { await page.mouse.move(vb.x + 360 + k * 6, vb.y + 265); await page.waitForTimeout(16); }
await page.mouse.up(); await page.waitForTimeout(400);
await page.mouse.move(vb.x + 900, vb.y + 500);
await page.screenshot({ path: '/tmp/shots/sticker-wall.png' });
await page.mouse.move(vb.x + 400, vb.y + 250); await page.keyboard.press('KeyP'); await page.waitForTimeout(300);
await page.mouse.move(vb.x + 900, vb.y + 500); await page.waitForTimeout(200);
await page.screenshot({ path: '/tmp/shots/sticker-peel.png' });
const st = await page.evaluate(() => ({ n: window.__app.stickers.length, lib: window.__app.stickerLib.length, hist: window.__app.history.undoStack.length }));
await page.keyboard.press('Control+KeyZ'); await page.waitForTimeout(200);
const st2 = await page.evaluate(() => window.__app.stickers.length);
console.log('dialog', open, JSON.stringify(st), 'after undo', st2, errs);
await browser.close();
