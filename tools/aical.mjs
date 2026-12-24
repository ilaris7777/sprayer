// AI writer calibration: each writer paints its plan alone on a fresh buffed wall, several seeds.
import { chromium } from 'playwright';
const url = process.argv[2] || 'http://127.0.0.1:8765/index.html?studio';
const who = (process.argv[3] || 'nappi').split(','), seeds = +(process.argv[4] || 3);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url);
await page.waitForFunction(() => window.__app && window.__app.eng, null, { timeout: 180000 });
for (const id of who) {
  const r = await page.evaluate(async ({ id, seeds }) => {
    const a = window.__app;
    const { WRITER_BY_ID } = await import('./js/rivals/writers.js'); const { planFor } = await import('./js/rivals/plan.js');
    const { paintNow } = await import('./js/lessons/painter.js'); const { StrokeLog } = await import('./js/judging/strokelog.js');
    const { PaintEngine } = await import('./js/paint/engine.js'); const { judgeHalf, HALF_R } = await import('./js/compete/battle.js');
    const w = WRITER_BY_ID[id], out = [];
    for (let k = 0; k < seeds; k++) {
      const plan = planFor(w, { half: HALF_R, limitS: 600, seed: 1000 + k * 77 });
      const eng = new PaintEngine(a.eng.wall, { seed: 5 + k }), log = new StrokeLog();
      paintNow(eng, plan.strokes, plan.cans, { settle: 600, log, wobble: 0.04 + (1 - w.skill) * 0.25, seed: k + 1 });
      const v = judgeHalf(eng, HALF_R, log.active, 0, 29);
      out.push(v.refused ? `${plan.styleId}: HYL` : `${plan.styleId} ${v.total} [${v.criteria.map((c) => c.score).join(' ')}] q ${Object.values(v.q).map((x) => x.toFixed(2)).join('/')}`);
    }
    return `${w.name} (${w.skill}):\n   ` + out.join('\n   ');
  }, { id, seeds });
  console.log(r);
}
console.log('errors', errors.slice(0, 5));
await browser.close();
