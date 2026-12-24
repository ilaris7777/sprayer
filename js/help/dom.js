// Tiny DOM helper for the help, tour and hint UI. Text always goes in through textContent.
export function el(tag, attrs = {}, kids = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'text') e.textContent = v;
    else if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(kids)) if (c != null && c !== false) e.append(c);
  return e;
}

// 'Ctrl+Shift+Z / Ctrl+Y' -> chips: <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> tai <kbd>Ctrl</kbd>+<kbd>Y</kbd>
export function keyChips(spec, cls = 'op-keys') {
  const wrap = el('span', { class: cls });
  spec.split(' / ').forEach((alt, i) => {
    if (i) wrap.append(el('span', { class: 'op-or', text: 'tai' }));
    // keep a literal '+' key ('Ctrl++') as a key of its own
    const parts = alt.replace(/\+\+$/, '+\u0000').split('+').map((p) => p.replace('\u0000', '+'));
    parts.forEach((p, j) => {
      if (j) wrap.append(el('span', { class: 'op-plus', text: '+' }));
      wrap.append(el('kbd', { text: p.trim() }));
    });
  });
  return wrap;
}

export function svgIcon(d, cls = 'op-ico') {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); s.append(p);
  return s;
}

// Text with the query's matches wrapped in <mark> (case and accent insensitive enough for Finnish).
export function marked(text, q) {
  const f = document.createDocumentFragment();
  if (!q) { f.append(text); return f; }
  const low = text.toLowerCase(); let i = 0;
  for (;;) {
    const j = low.indexOf(q, i);
    if (j < 0) { f.append(text.slice(i)); break; }
    f.append(text.slice(i, j), el('mark', { text: text.slice(j, j + q.length) }));
    i = j + q.length;
  }
  return f;
}
