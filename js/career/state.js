import { load, save } from '../shared/storage.js';
import { CAN_ML, rankFor, rankProgress, remapRep, RANKS, capLife, CAP_SHOP, TOOL_BY_ID, canPrice, packPrice, capPrice, beltSlots, modPrice, lineOf } from './economy.js';
import { metaRun } from './meta.js';

// Career save: localStorage 'career' (storage.js key, versioned), three slots.
// One Career object is live at a time (getCareer()); it owns the data, the
// wallet, the inventory and the mission states, and emits events:
//   'money' {delta, reason}  'rep' {delta, reason}  'rank' {from, to}
//   'inv' {}  'mission' {id, st}  'unlock' {kind, id}  'chapter' {n}  'save' {}  'load' {}
//   'step' {rank, step}  'trial' {n}  'rel' {id, delta, value}  'route' {id}  'secret' {id}  'skill' {id, level, from}
//   'count' {id, value}  'note' {note}  'ending' {id}  'result' (out, from the mission runner)
export const CAREER_KEY = 'career';
export const CAREER_V = 1;
export const SLOTS = 3;

const MIGRATE = {}; // MIGRATE[1] = (obj) => ({ v: 2, data: ... }) when the format changes

export const STARTER = {
  money: 40,
  cans: [['g0', 'matte'], ['g0', 'matte'], ['g7', 'matte'], ['c102', 'matte'], ['c126', 'matte']],
  caps: { skinny: 2, nyfat: 1 },
  tools: { hanskat: 4 },
};

function emptyData(tag) {
  return {
    v: CAREER_V, tag: (tag || 'TOY').toUpperCase().slice(0, 12), created: Date.now(), saved: Date.now(), played: 0,
    money: 0, rep: 0, rank: 0, chapter: 1,
    inv: { cans: [], caps: {}, tools: {}, pots: [], nextId: 1 },
    unlocked: { districts: [], spots: [], chapters: [1] },
    missions: {}, flags: {}, crew: null, sponsors: [], contacts: {},
    ledger: [], stats: { done: 0, failed: 0, aborted: 0, ml: 0, cansEmptied: 0, capsWorn: 0, earned: 0, spent: 0, battlesWon: 0 },
    seen: {}, v2: 1, ...story(),
  };
}
// story state of the routes update (v34): filled into old saves by upgrade()
export const REL0 = { raami: 3, halla: -2, myrsky: -1 }; // everyone else starts at 0; range -5..10
function story() {
  return {
    route: null, ending: null, lean: { crew: 0, muraali: 0, valo: 0, puhdas: 0 }, rel: { ...REL0 },
    picks: {}, counters: {}, secrets: {}, skills: {}, trials: {}, steps: {}, rivals: {}, clock: { day: 0 }, streak: { n: 0, best: 0 }, coll: {}, studio: {}, notes: [],
  };
}
// a save from before v34 gets the story state, keeps its rank and moves to the new rep curve (once)
export function upgrade(d) {
  for (const [k, v] of Object.entries(story())) if (d[k] == null && k !== 'route' && k !== 'ending') d[k] = v;
  d.route ??= null; d.ending ??= null; d.flags ||= {}; d.sponsors ||= []; d.missions ||= {};
  if (!d.v2) {
    d.v2 = 1;
    for (let r = 1; r <= (d.rank || 0); r++) d.trials[r] = 1;
    d.rep = remapRep(d.rep || 0);
    for (const p of d.dx?.hist || []) if (Number.isFinite(p.rep)) p.rep = remapRep(p.rep);
  }
  return d;
}
let needsTrial = () => false; // missions.js: is there a mission with trial: n
export const setTrialGate = (fn) => { needsTrial = fn; };

// systems that attach to every Career object (sponsors, ledger, achievements): onCareer(fn), fn(career)
const CAREER_HOOKS = [];
export function onCareer(fn) { CAREER_HOOKS.push(fn); if (current) { try { fn(current); } catch (e) { console.error(e); } } }

export class Career {
  constructor(data, slot) { this.d = upgrade(data); this.slot = slot; this.fns = new Map(); for (const f of CAREER_HOOKS) { try { f(this); } catch (e) { console.error('career hook', e); } } }
  // ---- events ----
  on(ev, fn) { if (!this.fns.has(ev)) this.fns.set(ev, new Set()); this.fns.get(ev).add(fn); return () => this.fns.get(ev)?.delete(fn); }
  emit(ev, p = {}) { for (const fn of this.fns.get(ev) || []) { try { fn(p); } catch (e) { console.error('career', ev, e); } } for (const fn of this.fns.get('*') || []) { try { fn(ev, p); } catch (e) { console.error(e); } } }
  save() { this.d.saved = Date.now(); const all = loadAll(); all.slots[this.slot] = this.d; all.active = this.slot; const ok = writeAll(all); this.emit('save', { ok }); return ok; }

  get tag() { return this.d.tag; }
  get money() { return this.d.money; }
  get rep() { return this.d.rep; }
  get rank() { return this.d.rank; }
  get rankName() { return RANKS[this.d.rank].name; }

  log(kind, amount, reason) { this.d.ledger.push({ t: Date.now(), kind, amount, reason }); if (this.d.ledger.length > 80) this.d.ledger.splice(0, this.d.ledger.length - 80); }
  // ---- wallet ----
  addMoney(n, reason = '') { n = Math.round(n * 100) / 100; if (!n) return; this.d.money = Math.round((this.d.money + n) * 100) / 100; if (n > 0) this.d.stats.earned += n; else this.d.stats.spent -= n; this.log('money', n, reason); this.emit('money', { delta: n, reason }); }
  canAfford(n) { return this.d.money >= n - 1e-6; }
  spend(n, reason = '') { if (!this.canAfford(n)) return false; this.addMoney(-n, reason); return true; }
  addRep(n, reason = '') {
    n = Math.round(n); if (!n) return;
    this.d.rep = Math.max(0, this.d.rep + n); this.log('rep', n, reason); this.emit('rep', { delta: n, reason });
    this.checkRank();
  }
  progress() { return rankProgress(this.d.rep, this.d.rank); }
  trialPassed(n) { return !needsTrial(n) || !!this.d.trials[n]; }
  // the rank rises when the rep is enough AND the rank trial of the next rank is passed; it never drops
  checkRank() {
    const want = rankFor(this.d.rep), from = this.d.rank; let r = from;
    while (r < want && this.trialPassed(r + 1)) r++;
    if (r > from) { this.d.rank = r; this.emit('rank', { from, to: r }); }
    const p = this.progress();
    for (let s = 1; s <= p.step; s++) { const k = `${p.rank}.${s}`; if (!this.d.steps[k]) { this.d.steps[k] = Date.now(); this.emit('step', { rank: p.rank, step: s }); } }
  }
  passTrial(n) { if (this.d.trials[n]) return false; this.d.trials[n] = Date.now(); this.emit('trial', { n }); this.checkRank(); return true; }

  // ---- story: route, relationships, choices, counters, skills, secrets, notebook ----
  setRoute(id) { if (this.d.route || !id) return false; this.d.route = id; this.emit('route', { id }); return true; }
  rel(id) { return this.d.rel[id] ?? 0; }
  addRel(id, n) { const v = Math.max(-5, Math.min(10, this.rel(id) + n)), delta = v - this.rel(id); this.d.rel[id] = v; if (delta) this.emit('rel', { id, delta, value: v }); return delta; }
  addLean(route, n = 1) { this.d.lean[route] = (this.d.lean[route] || 0) + n; }
  count(id, n = 0) { if (n) { this.d.counters[id] = (this.d.counters[id] || 0) + n; this.emit('count', { id, value: this.d.counters[id] }); } return this.d.counters[id] || 0; }
  skill(id) { return this.d.skills[id] || 0; }
  setSkill(id, level) { const from = this.skill(id); if (level <= from) return false; this.d.skills[id] = level; this.emit('skill', { id, level, from }); return true; }
  addNote(note) { const n = typeof note === 'string' ? { text: note } : note; if (n.id && this.d.notes.some((x) => x.id === n.id)) return false; this.d.notes.push({ t: Date.now(), ...n }); if (this.d.notes.length > 120) this.d.notes.shift(); this.emit('note', { note: n }); return true; }
  findSecret(id) { if (this.d.secrets[id]) return false; this.d.secrets[id] = Date.now(); this.emit('secret', { id }); return true; }

  // ---- inventory: cans are single objects with their own fill (leftovers are kept) ----
  addCan(colorId, line = 'matte', n = 1, ml = CAN_ML) {
    const out = [];
    for (let k = 0; k < n; k++) { const c = { id: `k${this.d.inv.nextId++}`, colorId, line, ml }; this.d.inv.cans.push(c); out.push(c); }
    this.emit('inv', {}); return out;
  }
  canById(id) { return this.d.inv.cans.find((c) => c.id === id) || null; }
  cansOf(colorId, line) { return this.d.inv.cans.filter((c) => c.colorId === colorId && (line == null || c.line === line) && c.ml > 0.5); }
  mlOf(colorId, line) { return this.cansOf(colorId, line).reduce((a, c) => a + c.ml, 0); }
  // grouped view: [{ colorId, line, n, ml, cans }] sorted by family
  canGroups() {
    const m = new Map();
    for (const c of this.d.inv.cans) { if (c.ml <= 0.5) continue; const k = `${c.colorId}|${c.line}`; if (!m.has(k)) m.set(k, { colorId: c.colorId, line: c.line, n: 0, ml: 0, cans: [] }); const g = m.get(k); g.n++; g.ml += c.ml; g.cans.push(c); }
    return [...m.values()];
  }
  totalMl() { return this.d.inv.cans.reduce((a, c) => a + Math.max(0, c.ml), 0); }
  // empty cans are gone: drop them, count them
  dropEmpty() { const before = this.d.inv.cans.length; this.d.inv.cans = this.d.inv.cans.filter((c) => c.ml > 0.5); const n = before - this.d.inv.cans.length; if (n) { this.d.stats.cansEmptied += n; this.emit('inv', {}); } return n; }

  // caps: { id: { n, wear } }; universal is the free stock cap
  capCount(id) { return CAP_SHOP[id]?.stock ? Infinity : this.d.inv.caps[id]?.n || 0; }
  hasCap(id) { return this.capCount(id) > 0; }
  addCap(id, n = 1) { const c = (this.d.inv.caps[id] ||= { n: 0, wear: 0 }); c.n += n; this.emit('inv', {}); }
  // ml of paint went through cap id: wear it; returns how many caps wore out
  wearCap(id, ml) {
    if (CAP_SHOP[id]?.stock) return 0;
    const c = this.d.inv.caps[id]; if (!c || c.n <= 0) return 0;
    c.wear += ml / (capLife(id) * (this.capLifeMul || 1)); let worn = 0;
    while (c.wear >= 1 && c.n > 0) { c.wear -= 1; c.n--; worn++; }
    if (c.n <= 0) c.wear = 0;
    if (worn) { this.d.stats.capsWorn += worn; this.emit('inv', { capWorn: id }); }
    return worn;
  }

  // tools: { id: count }
  toolCount(id) { return this.d.inv.tools[id] || 0; }
  hasTool(id) { return this.toolCount(id) > 0; }
  addTool(id, n = 1) { this.d.inv.tools[id] = (this.d.inv.tools[id] || 0) + n; this.emit('inv', {}); }
  useTool(id, n = 1) { if (this.toolCount(id) < n) return false; this.d.inv.tools[id] -= n; this.emit('inv', {}); return true; }
  get beltSlots() { return beltSlots(this.d.inv.tools); }

  // emulsion pots for roller and brush: [{ id, colorId, ml }]
  potMl(colorId) { return this.d.inv.pots.filter((p) => p.colorId === colorId).reduce((a, p) => a + p.ml, 0); }
  addPot(colorId, ml = 1000) { this.d.inv.pots.push({ id: `p${this.d.inv.nextId++}`, colorId, ml }); this.emit('inv', {}); }
  usePot(colorId, ml) {
    let need = ml;
    for (const p of this.d.inv.pots) if (p.colorId === colorId && need > 0) { const t = Math.min(p.ml, need); p.ml -= t; need -= t; }
    this.d.inv.pots = this.d.inv.pots.filter((p) => p.ml > 0.5); this.emit('inv', {});
    return ml - need;
  }

  // ---- shop ----
  priceCans(colorId, line, n = 1) { return modPrice(this, { kind: 'can', id: colorId, line: lineOf(colorId, line), n, price: packPrice(colorId, line, n) }); }
  priceCap(id, n = 1) { return modPrice(this, { kind: 'cap', id, n, price: capPrice(id) * n }); }
  priceTool(id, n = 1) { const t = TOOL_BY_ID[id]; return t ? modPrice(this, { kind: 'tool', id, n, price: t.price * n }) : Infinity; }
  buyCans(colorId, line, n = 1) { const p = this.priceCans(colorId, line, n); if (!this.spend(p, `${n} purkkia`)) return false; this.addCan(colorId, line, n); return true; }
  buyCap(id, n = 1) { const p = this.priceCap(id, n); if (!this.spend(p, `${n} cap`)) return false; this.addCap(id, n); return true; }
  buyTool(id, n = 1, colorId = null) {
    const t = TOOL_BY_ID[id]; if (!t) return false;
    if (t.kind === 'gear' && this.hasTool(id)) return false;
    if (t.needs && !this.hasTool(t.needs)) return false;
    if (!this.spend(this.priceTool(id, n), t.name)) return false;
    if (t.kind === 'pot') { for (let k = 0; k < n; k++) this.addPot(colorId || 'g7', t.qty * (this.potMul || 1)); } else this.addTool(id, t.kind === 'gear' ? 1 : (t.qty || 1) * n);
    return true;
  }
  priceOfCan(colorId, line) { return canPrice(colorId, line); }

  // ---- missions and unlocks ----
  ms(id) { return this.d.missions[id] || { st: 'new', tries: 0, best: 0, done: 0 }; }
  setMs(id, patch) { const m = { ...this.ms(id), ...patch }; this.d.missions[id] = m; this.emit('mission', { id, st: m.st }); return m; }
  isDone(id) { return (this.d.missions[id]?.done || 0) > 0; }
  unlock(kind, id) { const list = this.d.unlocked[kind] ||= []; if (list.includes(id)) return false; list.push(id); this.emit('unlock', { kind, id }); return true; }
  isUnlocked(kind, id) { return (this.d.unlocked[kind] || []).includes(id); }
  setChapter(n) { if (n <= this.d.chapter) return; this.d.chapter = n; this.unlock('chapters', n); this.emit('chapter', { n }); }
  flag(k, v) { if (v === undefined) return this.d.flags[k]; this.d.flags[k] = v; this.emit('flag', { k, v }); return v; }
}

// ---- slots ----
export function loadAll() {
  const all = load(CAREER_KEY, CAREER_V, null, MIGRATE);
  const out = all && Array.isArray(all.slots) ? all : { active: 0, slots: [] };
  while (out.slots.length < SLOTS) out.slots.push(null);
  return out;
}
function writeAll(all) { return save(CAREER_KEY, CAREER_V, all); }
export function slotSummaries() {
  return loadAll().slots.map((d, i) => (d ? { slot: i, tag: d.tag, rank: rankProgress(d.v2 ? d.rep : remapRep(d.rep), d.rank).name, route: d.route || null, ending: d.ending || null, chapter: d.chapter, money: d.money, rep: d.rep, played: d.played, saved: d.saved } : { slot: i, empty: true }));
}

let current = null;
export const getCareer = () => current;
export function loadCareer(slot) {
  const all = loadAll(); if (slot == null) slot = all.active;
  const d = all.slots[slot]; if (!d) return null;
  current = new Career(d, slot); current.emit('load', {});
  return current;
}
export function newCareer(slot, tag) {
  const d = emptyData(tag);
  const c = new Career(d, slot);
  c.d.money = STARTER.money;
  for (const [colorId, line] of STARTER.cans) c.addCan(colorId, line, 1);
  for (const [id, n] of Object.entries(STARTER.caps)) c.addCap(id, n);
  for (const [id, n] of Object.entries(STARTER.tools)) c.addTool(id, n);
  current = c; metaRun(); c.save(); c.emit('load', { fresh: true });
  return c;
}
export function deleteSlot(slot) { const all = loadAll(); all.slots[slot] = null; writeAll(all); if (current && current.slot === slot) current = null; }
export function setCurrent(c) { current = c; }
