// Backup file format and merge rules for saved progress (all localStorage keys starting with opslab-).
import { KEYS } from './progress';

export type BackupFile = { app: 'the-ops-lab'; version: 1; exported: string; data: Record<string, unknown> };

export function collect(): BackupFile {
  const data: Record<string, unknown> = {};
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith('opslab-')) continue;
    const v = localStorage.getItem(k);
    try { data[k] = JSON.parse(v ?? 'null'); } catch { data[k] = v; }
  }
  return { app: 'the-ops-lab', version: 1, exported: new Date().toISOString(), data };
}

export function parse(text: string): BackupFile {
  let f: BackupFile;
  try { f = JSON.parse(text); } catch { throw new Error('That file is not a The Ops Lab backup (it is not valid JSON).'); }
  if (!f || f.app !== 'the-ops-lab' || typeof f.data !== 'object' || !f.data) throw new Error('That file is not a The Ops Lab backup.');
  for (const k of Object.keys(f.data)) if (!k.startsWith('opslab-')) delete f.data[k];
  return f;
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Merge a backup into what this browser already has, so nothing is lost on either side. */
export function restore(f: BackupFile) {
  for (const [k, incoming] of Object.entries(f.data)) {
    if (k === KEYS.theme) { if (!localStorage.getItem(k) && typeof incoming === 'string') localStorage.setItem(k, incoming); continue; } // stored as plain text
    let mine: unknown = null;
    try { mine = JSON.parse(localStorage.getItem(k) ?? 'null'); } catch {}
    let out: unknown = incoming;
    if (k === KEYS.last) out = mine ?? incoming;                                  // keep this device's place
    else if (isObj(mine) && isObj(incoming)) {
      const m: Record<string, unknown> = { ...mine };
      for (const [id, v] of Object.entries(incoming)) {
        const a = m[id];
        if (a == null) m[id] = v;
        else if (typeof a === 'number' && typeof v === 'number') m[id] = k === KEYS.scen ? Math.min(a, v) : Math.max(a, v); // fewer downtime minutes is better
        else if (k === KEYS.certs && isObj(a) && isObj(v)) m[id] = Number(v.score) > Number(a.score) ? v : a;              // keep the better certificate
        else m[id] = v;
      }
      out = m;
    }
    try { localStorage.setItem(k, JSON.stringify(out)); } catch {}
  }
}
