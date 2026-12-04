// Liga o sistema de vendas ao Firebase (login Google + banco Firestore).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, deleteDoc, getDoc, getDocs, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const app = initializeApp(window.FIREBASE_CONFIG);
const auth = getAuth(app);
let fs;
try { fs = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
catch (e) { fs = initializeFirestore(app, { ignoreUndefinedProperties: true }); }

const err = (e) => ({ code: (e && e.code === 'permission-denied') ? 'invalid_argument' : 'unavailable', message: (e && e.message) || 'erro' });
const meta = (m) => ({ fromCache: m.fromCache, hasPendingWrites: m.hasPendingWrites });
const wrap = (s) => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: meta(s.metadata) });
const novoId = () => doc(collection(fs, '_')).id;

function docRef(path) {
  const r = doc(fs, path);
  return {
    id: r.id, path,
    get: async () => wrap(await getDoc(r)),
    set: (d) => setDoc(r, d).catch((e) => { throw err(e); }),
    update: (d) => setDoc(r, d, { merge: true }).catch((e) => { throw err(e); }),
    delete: () => deleteDoc(r).catch((e) => { throw err(e); }),
    onSnapshot: (next, fail) => onSnapshot(r, { includeMetadataChanges: true }, (s) => next(wrap(s)), (e) => fail && fail(err(e))),
    collection: (p) => colRef(path + '/' + p),
  };
}
function colRef(path) {
  const c = collection(fs, path);
  return {
    path,
    doc: (id) => docRef(path + '/' + (id || novoId())),
    add: async (d) => { const r = docRef(path + '/' + novoId()); await r.set(d); return r; },
    get: async () => { const s = await getDocs(c); return { docs: s.docs.map(wrap), size: s.size, empty: s.empty }; },
    onSnapshot: (next, fail) => onSnapshot(c, { includeMetadataChanges: true },
      (s) => next({ docs: s.docs.map(wrap), size: s.size, empty: s.empty, metadata: meta(s.metadata), docChanges: () => [] }),
      (e) => fail && fail(err(e))),
  };
}
const db = { doc: docRef, collection: colRef };

// Fotos enviadas pelo site ficam no próprio banco (coleção "fotos"), comprimidas.
window.FOTO_CACHE = window.FOTO_CACHE || {};
const lerDataUrl = (blob) => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(blob); });
const assets = {
  upload: async (blob) => {
    const data = await lerDataUrl(blob);
    if (data.length > 950000) throw { code: 'too_large', message: 'Foto muito grande' };
    const id = novoId();
    await setDoc(doc(fs, 'fotos/' + id), { data, criadoEm: new Date().toISOString() }).catch((e) => { throw err(e); });
    window.FOTO_CACHE[id] = data;
    return { id, url: data, sizeBytes: blob.size, contentType: blob.type };
  },
  delete: async (id) => { if (window.FOTO_STATIC && window.FOTO_STATIC.has(id)) return { deleted: false }; await deleteDoc(doc(fs, 'fotos/' + id)); delete window.FOTO_CACHE[id]; return { deleted: true }; },
  list: async () => ({ assets: [], usage: {} }),
};
const downloads = {
  save: async ({ filename, data }) => {
    const blob = data instanceof Blob ? data : new Blob([data]);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return { status: 'saved' };
  },
};

// Tela de login
function telaLogin(msg, mostrarSair) {
  let el = document.getElementById('fb-login');
  if (!el) { el = document.createElement('div'); el.id = 'fb-login'; document.body.appendChild(el); }
  el.style.cssText = 'position:fixed;inset:0;z-index:200;background:#0e1013;display:grid;place-items:center;padding:24px;font-family:Archivo,system-ui,sans-serif;color:#f1ece4';
  el.innerHTML = `<div style="max-width:360px;width:100%;text-align:center">
    <svg width="96" height="96" viewBox="0 0 260 260" aria-hidden="true"><circle cx="130" cy="130" r="126" fill="#EFE9E1"/><text x="130" y="152" text-anchor="middle" font-family="Archivo" font-weight="900" font-stretch="125%" font-size="84" fill="#0E1013" letter-spacing="-4">MP</text><path d="M78 182 L182 182 L174 196 L70 196 Z" fill="#C9A86A"/></svg>
    <h1 style="font-size:22px;margin:18px 0 6px;font-stretch:125%">MP ATHLETIC</h1>
    <p style="color:#9aa0a9;margin:0 0 22px">Vendas &amp; Estoque</p>
    <p id="fb-msg" style="color:#e6b450;min-height:1.2em;margin:0 0 14px">${msg || ''}</p>
    <button id="fb-entrar" style="width:100%;padding:15px;border-radius:14px;border:0;background:#efe9e1;color:#111;font-weight:800;font-size:16px;cursor:pointer">Entrar com Google</button>
    ${mostrarSair ? '<button id="fb-sair" style="width:100%;margin-top:10px;padding:13px;border-radius:14px;border:1px solid #2c313a;background:none;color:#f1ece4;font-weight:700;cursor:pointer">Trocar de conta</button>' : ''}
  </div>`;
  el.querySelector('#fb-entrar').onclick = async () => {
    const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    try { await signInWithPopup(auth, p); }
    catch (e) { if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) await signInWithRedirect(auth, p); else { const c = (e && e.code) || ''; const M = {
      'auth/unauthorized-domain': 'Domínio não autorizado. No Firebase: Authentication → Configurações → Domínios autorizados → adicione mathvasto12.github.io',
      'auth/operation-not-allowed': 'Login Google desativado. No Firebase: Authentication → Método de login → ative Google.',
      'auth/configuration-not-found': 'Authentication ainda não foi iniciado no Firebase. Abra Authentication → Vamos começar → ative Google.',
      'auth/popup-closed-by-user': 'A janela do Google foi fechada antes de terminar. Tente de novo.',
      'auth/cancelled-popup-request': 'Tente de novo.',
      'auth/network-request-failed': 'Sem internet. Verifique a conexão.' };
      document.getElementById('fb-msg').textContent = (M[c] || 'Não foi possível entrar. Tente de novo.') + (c ? ' (' + c + ')' : ''); } }
  };
  const s = el.querySelector('#fb-sair'); if (s) s.onclick = () => signOut(auth);
}
function tirarLogin() { const el = document.getElementById('fb-login'); if (el) el.remove(); }

let pronto = false, fotosUnsub = null;
getRedirectResult(auth).catch(() => {});
onAuthStateChanged(auth, (u) => {
  if (!u) { telaLogin(''); return; }
  if ((u.email || '').toLowerCase() !== String(window.ADMIN_EMAIL).toLowerCase()) { telaLogin('O e-mail ' + u.email + ' não tem acesso a este sistema.', true); return; }
  tirarLogin();
  if (!fotosUnsub) fotosUnsub = onSnapshot(collection(fs, 'fotos'), (s) => {
    s.docs.forEach((d) => { const v = d.data(); if (v && v.data) window.FOTO_CACHE[d.id] = v.data; });
    if (typeof window.__onFotos === 'function') window.__onFotos();
  }, () => {});
  if (!pronto) { pronto = true; window.__fbResolve({ db, assets, downloads, auth: { sair: () => signOut(auth), email: u.email } }); }
});
