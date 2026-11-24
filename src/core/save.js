// Salvamento. Sempre grava no navegador (localStorage) e, quando o jogo roda como
// Artifact do claude.ai, também numa cópia privada na sua conta (capability "db"),
// para continuar em outro aparelho. Sempre informa se a gravação local funcionou (GDD cap. 26).
const KEY = 'rpgcaptura.save.v1';
const BACKUP = 'rpgcaptura.save.v1.anterior';

let cloud = null; // { doc, writing, pending }

function readLocal() {
  for (const k of [KEY, BACKUP]) {
    try {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const s = JSON.parse(raw);
      if (s && s.version) return s;
    } catch { /* tenta a cópia anterior */ }
  }
  return null;
}

function writeLocal(data) {
  try {
    const prev = localStorage.getItem(KEY);
    if (prev) localStorage.setItem(BACKUP, prev);
    localStorage.setItem(KEY, data);
    return localStorage.getItem(KEY) === data;
  } catch {
    return false;
  }
}

const timeout = (ms) => new Promise((r) => setTimeout(() => r(null), ms));

// Conecta à cópia na conta, se disponível, e traz o save mais recente para o navegador.
export async function initCloud() {
  try {
    const use = window.claude?.use;
    if (!use) return false;
    const db = await Promise.race([window.claude.use('db'), timeout(6000)]);
    const user = db && await Promise.race([window.claude.use('user'), timeout(4000)]);
    const id = user && await Promise.race([user.id(), timeout(4000)]);
    if (!id) return false;
    cloud = { doc: db.collection(`data/users/${id}`).doc('save'), writing: false, pending: null };
    const snap = await Promise.race([cloud.doc.get(), timeout(6000)]);
    if (snap?.exists) {
      const body = snap.data();
      const remote = body && typeof body.json === 'string' ? JSON.parse(body.json) : null;
      const local = readLocal();
      if (remote?.version && (!local || (remote.savedAt || 0) > (local.savedAt || 0))) writeLocal(body.json);
    }
    return true;
  } catch {
    return false;
  }
}

async function pushCloud(data) {
  if (!cloud) return;
  cloud.pending = data;
  if (cloud.writing) return;
  cloud.writing = true;
  try {
    while (cloud.pending) {
      const d = cloud.pending;
      cloud.pending = null;
      await cloud.doc.set({ json: d, at: Date.now() });
    }
  } catch { /* a cópia local continua valendo */ } finally {
    cloud.writing = false;
  }
}

export function writeSave(state) {
  state.savedAt = Date.now();
  const data = JSON.stringify(state);
  const ok = writeLocal(data);
  pushCloud(data);
  return ok;
}

export const readSave = readLocal;
export const hasSave = () => !!readLocal();
export const cloudActive = () => !!cloud;
