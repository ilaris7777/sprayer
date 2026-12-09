// Versioned localStorage with migrations; never throws.
const PREFIX = 'sprayer6500:';
export function load(key, version, fallback, migrate = {}) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    let obj = JSON.parse(raw);
    while (obj && obj.v < version && migrate[obj.v]) obj = migrate[obj.v](obj);
    return obj && obj.v === version ? obj.data : fallback;
  } catch { return fallback; }
}
export function save(key, version, data) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify({ v: version, data })); return true; } catch { return false; }
}
