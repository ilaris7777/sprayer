// The small lesson pictures the game draws for itself, in IndexedDB instead of the crowded localStorage.
// Without IndexedDB they stay where they were.
import { hasIdb, get, put, tx } from '../shared/idb.js';
import { load, save } from '../shared/storage.js';

const PREFIX = 'sprayer6500:', NAME = 'lthumb:';
export const thumbKey = (version, key) => `${NAME}${version}:${key}`;
export async function getThumb(key) {
  const url = hasIdb() ? await get('thumbs', key).catch(() => null) : null;
  return url || load(key, 1, null); // not moved yet
}
export function putThumb(key, url) { if (hasIdb()) return put('thumbs', key, url).catch(() => {}); save(key, 1, url); return Promise.resolve(); }

// Moves the pictures of older versions out of localStorage. They go away from there only when they are safe in IndexedDB.
export async function moveThumbs() {
  if (!hasIdb()) return 0;
  const keys = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(PREFIX + NAME)) keys.push(k); }
  if (!keys.length) return 0;
  await tx(['thumbs'], 'readwrite', (s) => { for (const k of keys) { const url = load(k.slice(PREFIX.length), 1, null); if (typeof url === 'string' && url.startsWith('data:image/')) s('thumbs').put(url, k.slice(PREFIX.length)); } });
  for (const k of keys) localStorage.removeItem(k);
  return keys.length;
}
