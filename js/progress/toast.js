// Unlock toast: the sticker slaps onto a strip of tape, a light sweep runs over it,
// a soft two-note chime plays through the sfx bus (never a spray sound).
import { onUnlock, CAT_BY_ID } from './achievements.js';
import { badgeCanvas } from './badge.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

function chime(app) {
  const a = app.audio; if (!a || !a.fx) return;
  a.fx((ctx, out) => {
    const t = ctx.currentTime + 0.02;
    // the slap: a short muffled thump
    const th = ctx.createOscillator(), tg = ctx.createGain();
    th.type = 'sine'; th.frequency.setValueAtTime(180, t); th.frequency.exponentialRampToValueAtTime(70, t + 0.09);
    tg.gain.setValueAtTime(0.0001, t); tg.gain.exponentialRampToValueAtTime(0.9, t + 0.005); tg.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
    th.connect(tg); tg.connect(out); th.start(t); th.stop(t + 0.16);
    // two soft bell notes (a fifth), a lo-fi "ding"
    [[76, 0.1], [83, 0.2]].forEach(([m, d]) => {
      const f = 440 * Math.pow(2, (m - 69) / 12);
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2.005;
      lp.type = 'lowpass'; lp.frequency.value = 3200;
      g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.5, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + d + 0.9);
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out);
      o.start(t + d); o2.start(t + d); o.stop(t + d + 1); o2.stop(t + d + 1);
    });
  });
}

export function createToasts(app, { onOpen } = {}) {
  const host = el('div', 'achToasts'); host.setAttribute('aria-live', 'polite');
  document.body.append(host);
  const queue = []; let busy = false;

  function show(item) {
    busy = true;
    const t = el('button', 'achToast'); t.type = 'button';
    t.title = 'Avaa saavutukset';
    if (item.more) {
      t.append(el('div', 'achTBadge achTMore', `+${item.more}`));
      const tx = el('div', 'achTText'); tx.append(el('span', 'achTKick', 'Saavutuksia avattu'), el('b', '', `${item.more} uutta tarraa`), el('small', '', 'Katso ne Saavutukset-sivulta.'));
      t.append(tx);
    } else {
      const { def } = item, cat = CAT_BY_ID[def.cat];
      const b = el('div', 'achTBadge'); b.append(badgeCanvas(def, 84, 'on'));
      const tx = el('div', 'achTText');
      tx.append(el('span', 'achTKick', 'Saavutus avattu'), el('b', '', def.title), el('small', '', def.desc));
      t.style.setProperty('--ach', cat?.hue || '#ff2d95');
      t.append(b, tx);
    }
    t.append(el('i', 'achTSweep'));
    t.onclick = () => { dismiss(); onOpen?.(); };
    host.append(t);
    requestAnimationFrame(() => t.classList.add('in'));
    setTimeout(() => chime(app), 260);
    let gone = false;
    function dismiss() {
      if (gone) return; gone = true;
      t.classList.add('out');
      setTimeout(() => { t.remove(); busy = false; next(); }, 420);
    }
    setTimeout(dismiss, item.more ? 3600 : 4600);
  }
  function next() {
    if (busy || !queue.length) return;
    // a burst of many unlocks collapses into one summary toast
    if (queue.length > 3) { const more = queue.length; queue.length = 0; return show({ more }); }
    show(queue.shift());
  }
  onUnlock((def) => { queue.push({ def }); next(); });
  return { host, _queue: queue };
}
