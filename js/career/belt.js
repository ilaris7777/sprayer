import { Can } from '../paint/can.js';
import { COLOR_BY_ID, PALETTE } from '../data/palette.js';
import { isWet } from '../data/wettools.js';
import { DIP_ML } from './economy.js';

// Hardcore can use for career missions. While a mission runs, app.cans is the
// player's own backpack: each belt can is one inventory can (invId), its fill is
// the inventory fill, N swaps to the next can of the same colour and line, an
// empty can is gone, leftovers go back to the bag. app.career holds the hooks
// that app.js calls (newCan, setColor, setLine, allowCap, dip).
const FAMILY_ORDER = (id) => { const i = PALETTE.findIndex((c) => c.id === id); return i < 0 ? 999 : i; };

// choose up to `slots` cans: one per colour+line group, partly used cans first
export function pickBelt(career, { slots = 6, prefer = [] } = {}) {
  const groups = career.canGroups();
  const score = (g) => (prefer.includes(g.colorId) ? -1e6 : 0) + FAMILY_ORDER(g.colorId);
  groups.sort((a, b) => score(a) - score(b));
  const greys = groups.filter((g) => COLOR_BY_ID[g.colorId]?.family === 'Harmaat');
  const rest = groups.filter((g) => !greys.includes(g));
  const ordered = [...groups.filter((g) => prefer.includes(g.colorId)), ...greys.filter((g) => !prefer.includes(g.colorId)), ...rest.filter((g) => !prefer.includes(g.colorId))];
  return ordered.slice(0, slots).map((g) => g.cans.slice().sort((a, b) => a.ml - b.ml)[0]);
}

export function mountBelt(app, career, run, opts = {}) {
  const picked = (run.pick || []).map((id) => career.canById(id)).filter((c) => c && c.ml > 0.5).slice(0, career.beltSlots); // chosen in the brief
  const inv = picked.length ? picked : pickBelt(career, { slots: career.beltSlots, prefer: opts.prefer || [] });
  const saved = { cans: app.cans, sel: app.sel, lock: app.beltLock, realism: app.settings.realism, wet: JSON.parse(JSON.stringify(app.wet)), savedBelt: app.savedBelt };
  const onBelt = () => new Set(app.cans.map((c) => c.invId));
  const sparesOf = (c) => career.cansOf(c.colorId, c.line).filter((x) => !onBelt().has(x.id)).length;
  const capOk = (id) => career.hasCap(id);
  const make = (ic, k) => { // canShake (talous): the storage room and the warm backpack hand over cans that are already shaken
    const cap = run.capPref?.[ic.colorId] && capOk(run.capPref[ic.colorId]) ? run.capPref[ic.colorId] : defaultCap(career, ic);
    return Object.assign(new Can({ colorId: ic.colorId, line: ic.line, capId: cap, fill: ic.ml, shake: career.canShake?.(ic) ?? 0.3 }), { invId: ic.id, slot: k });
  };
  app.beltLock = true; // saveBelt() leaves the free-mode belt alone
  app.cans = inv.length ? inv.map(make) : [Object.assign(new Can({ colorId: 'g7', line: 'matte', capId: 'universal', fill: 0 }), { invId: null, slot: 0 })];
  app.cans.forEach((c) => (c.spares = sparesOf(c)));
  app.sel = 0;
  app.settings.realism = 'hardcore'; // in memory only: restored on unmount
  career.d.runRealism = saved.realism; // restored by recoverInterrupted() after a reload mid-mission
  // roller and brush start dry: paint comes from the emulsion pots
  app.wet.roller.load = 0; app.wet.brush.load = 0;
  const last = new Map();
  run.ml = 0; run.worn = []; run.swaps = 0;

  const writeBack = (c) => { const ic = c.invId && career.canById(c.invId); if (ic) ic.ml = Math.max(0, c.fill); };
  const refreshSpares = () => app.cans.forEach((c) => (c.spares = sparesOf(c)));
  const swapTo = (c, ic) => { writeBack(c); c.invId = ic.id; c.colorId = ic.colorId; c.line = ic.line; c.fill = ic.ml; c.shake = career.canShake?.(ic) ?? 0.3; c.sustain = 1; c.clogged = false; last.set(c, c.fill); run.swaps++; refreshSpares(); app.emptyWarned = false; app.emit('belt'); };

  const hooks = {
    run,
    newCan() {
      const c = app.can; if (!c || isWet(c.capId)) return;
      const next = career.cansOf(c.colorId, c.line).filter((x) => !onBelt().has(x.id) && x.id !== c.invId).sort((a, b) => a.ml - b.ml)[0];
      if (!next) return app.toast(`Ei enää ${COLOR_BY_ID[c.colorId]?.name.toLowerCase() || ''} -purkkeja repussa. Osta lisää ennen seuraavaa keikkaa.`, 2800);
      const wasEmpty = c.fill <= 0.5;
      if (wasEmpty) app.stats.cans++;
      swapTo(c, next);
      app.toast(wasEmpty ? `Tyhjä purkki pois. Uusi ${COLOR_BY_ID[c.colorId].name.toLowerCase()} käyttöön (${Math.round(c.fill)} ml).` : `Purkki vaihdettu. Edellinen jäi reppuun.`, 2000);
    },
    setColor(colorId) {
      if (app.wetTool) {
        const r = app.wetRef();
        if (COLOR_BY_ID[colorId]?.type !== 'std') return app.toast('Emulsiomaalia on vain tavallisina sävyinä');
        if (!(career.potMl(colorId) > 0)) return app.toast('Sinulla ei ole tätä sävyä emulsiona. Osta purkki kaupasta.', 2600);
        if (r.colorId !== colorId) { r.colorId = colorId; r.load = 0; app.emit('belt'); app.toast('Sävy vaihdettu. Kasta väline (D).', 1400); }
        return;
      }
      const k = app.cans.findIndex((c) => c.colorId === colorId && c.fill > 0.5);
      if (k >= 0) return app.selectCan(k);
      const cur = app.can; if (!cur) return;
      const cand = career.cansOf(colorId).filter((x) => !onBelt().has(x.id)).sort((a, b) => (a.line === cur.line ? 0 : 1) - (b.line === cur.line ? 0 : 1) || a.ml - b.ml)[0];
      if (!cand) return app.toast(`${COLOR_BY_ID[colorId]?.name || 'Tätä väriä'} ei ole repussa. Urapolulla maalataan vain omilla purkeilla.`, 2600);
      swapTo(cur, cand);
      app.toast(`${COLOR_BY_ID[colorId].name} repusta vyölle`, 1200);
    },
    setLine(line) {
      const cur = app.can; if (!cur) return;
      const cand = career.cansOf(cur.colorId, line).filter((x) => !onBelt().has(x.id))[0];
      if (!cand) return app.toast('Tätä sävyä ei ole repussa sillä maalilinjalla.');
      swapTo(cur, cand);
    },
    allowCap(id, quiet = false) {
      if (capOk(id)) return true;
      if (!quiet) app.toast('Sinulla ei ole tätä capia. Capit ostetaan kaupasta, universal tulee purkin mukana.', 2400);
      return false;
    },
    dip() {
      const tool = app.tool, need = tool === 'roller' ? 'tela' : 'sivellin';
      if (!career.hasTool(need)) return app.toast(tool === 'roller' ? 'Sinulla ei ole telaa. Osta se kaupasta.' : 'Sinulla ei ole sivellintä. Osta se kaupasta.', 2400);
      const r = app.wetRef(), ml = DIP_ML[tool] * (1 - (r.load || 0));
      if (career.potMl(r.colorId) < 1) return app.toast('Emulsiopurkki on tyhjä tältä sävyltä.', 2200);
      career.usePot(r.colorId, ml); run.potMl = (run.potMl || 0) + ml;
      r.load = 1; app.emit('belt');
      app.toast(`Kastettu (${Math.round(career.potMl(r.colorId))} ml jäljellä)`, 1000);
    },
    // called a few times a second by the runner: paint used and cap wear
    poll() {
      for (const c of app.cans) {
        if (isWet(c.capId)) continue;
        const prev = last.has(c) ? last.get(c) : c.fill;
        const d = prev - c.fill; last.set(c, c.fill);
        if (d > 0) {
          run.ml += d; career.d.stats.ml += d;
          const capId = c === app.can ? app.cap.id : c.capId;
          if (career.wearCap(capId, d)) {
            run.worn.push(capId);
            if (!career.hasCap(capId)) { for (const x of app.cans) if (x.capId === capId) x.capId = 'universal'; app.emit('belt'); app.toast('Cap kului loppuun. Purkissa on nyt vakiocap.', 2600); }
            else app.toast('Cap kului loppuun, otit uuden taskusta.', 1800);
          }
          writeBack(c);
        }
      }
    },
  };
  app.career = hooks;
  app.emit('belt');

  return {
    hooks,
    unmount() {
      hooks.poll();
      for (const c of app.cans) writeBack(c);
      const emptied = career.dropEmpty(); delete career.d.runRealism;
      app.career = null;
      app.cans = saved.cans; app.savedBelt = saved.savedBelt; app.beltLock = saved.lock;
      app.sel = Math.min(saved.sel, app.cans.length - 1);
      app.wet = saved.wet;
      app.setSetting('realism', saved.realism); // also saves, in case a setting was saved during the mission
      app.emit('belt');
      return { ml: run.ml, emptied, worn: run.worn.slice(), potMl: run.potMl || 0 };
    },
  };
}
export function defaultCap(career, ic) {
  // dark and light greys get a skinny for outlines when owned; the rest a fat when owned
  const fam = COLOR_BY_ID[ic.colorId]?.family;
  if (fam === 'Harmaat' && career.hasCap('skinny')) return 'skinny';
  if (career.hasCap('nyfat') && fam !== 'Harmaat') return 'nyfat';
  return 'universal';
}
