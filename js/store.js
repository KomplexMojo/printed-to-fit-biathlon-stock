// Draft persistence in IndexedDB (photos make the draft too big for localStorage).
const DB = "biathlon-fit", STORE = "drafts", KEY = "current";

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const r = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(r?.result); };
    t.onerror = () => { db.close(); reject(t.error); };
  });
}

export async function loadDraft() {
  try { return (await tx("readonly", (s) => s.get(KEY))) ?? null; } catch { return null; }
}
export async function saveDraft(d) {
  try { await tx("readwrite", (s) => s.put(d, KEY)); return true; } catch { return false; }
}
export async function clearDraft() {
  try { await tx("readwrite", (s) => s.delete(KEY)); } catch { /* ignore */ }
}
