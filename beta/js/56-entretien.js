/* ==========================================================================
   56. L'ENTRETIEN QUI SE FAIT SEUL (25/12, à sa demande) : la clé cTrader, le robot, les sauvegardes
   Règle : l'appli s'en occupe. Elle ne parle que si elle a besoin de lui, assez tôt, avec un seul geste à faire.
   · CLÉ (ke*) : 30 jours de vie. Renouvelée seule après 20 jours. cTrader annule l'ancienne à ce moment-là : si l'autre version de l'appli
     (bêta / en service, même téléphone) utilise la même clé, rien ne part sans un toucher, et la nouvelle est donnée aux deux.
   · ROBOT (rb*) : cTrader l'arrête au bout de 7 jours en démo. L'heure de départ = l'heure où son battement a été posé.
   · COPIES (bk*) : une par jour dans le téléphone, à côté des données ; et un vrai fichier dans un dossier choisi une fois, si le téléphone le permet.
   ========================================================================== */
Object.assign(HM_I, {
  key: '<circle cx="7.500" cy="15.500" r="4.500"/><path d="m10.800 12.200 9-9M16.500 6.500l3 3M14 9l2 2"/>',
  cloud: '<path d="M7 18.500a4.500 4.500 0 0 1-.500-9 6 6 0 0 1 11.500-1 5 5 0 0 1-.500 10Z"/>',
  copy: '<rect x="8" y="8" width="12.500" height="12.500" rx="2.500"/><path d="M16 4.500H6A2.500 2.500 0 0 0 3.500 7v9.500"/>'
});
const enWhen = ts => { const d = new Date(ts), h = `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`, k = dayOf(ts), n = Date.now();
  return k === dayOf(n) ? `aujourd’hui à ${h}` : k === dayOf(n + 864e5) ? `demain à ${h}` : k === dayOf(n - 864e5) ? `hier à ${h}` : `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${h}`; };

/* ---------- 1. la clé cTrader ---------- */
const KE = { p: null, o: undefined, dead: false }, KE_AT = 20 * 864e5, KE_WARN = 7;
const KE_OTHER = IS_BETA ? 'tradingPilotageClean' : 'tradingPilotageBeta';
const keAge = () => CT && CT.tokAt ? Date.now() - toTs(CT.tokAt) : Infinity;
const keLeft = () => CT && CT.tokAt ? Math.max(0, Math.floor(((CT.tokLife || CT_TOK_LIFE) - keAge()) / 864e5)) : null;
const keIsTok = e => !!e && !!e.code && !/MAINTENANCE|ROUTE|TIMEOUT|SERVER/i.test(e.code) && /TOKEN/i.test(e.code + e.message); /* « compte inconnu » n'est pas une clé finie : la renouveler ne servirait à rien */
/* l'autre version de l'appli sur ce téléphone : sa base est lue si elle existe, jamais créée */
function keDb(job) {
  return new Promise(res => {
    let r; try { r = indexedDB.open(KE_OTHER); } catch { return res(null); }
    r.onupgradeneeded = () => { try { r.transaction.abort(); } catch { } };
    r.onerror = r.onblocked = () => res(null);
    r.onsuccess = () => { const d = r.result, end = v => { d.close(); res(v); }; if (!d.objectStoreNames.contains('meta')) return end(null); try { job(d, end); } catch { end(null); } };
  });
}
async function keOther() {
  const o = await keDb((d, end) => { const q = d.transaction('meta').objectStore('meta').get('ctrader'); q.onsuccess = () => end(q.result || null); q.onerror = () => end(null); });
  KE.o = o && o.tok ? { cid: o.cid, acc: String(o.acc || ''), tok: o.tok, rtok: o.rtok || '', at: toTs(o.tokAt || 0) } : null;
  return KE.o;
}
const keShared = () => !!(KE.o && CT && KE.o.cid === CT.cid && (KE.o.tok === CT.tok || (CT.rtok && KE.o.rtok === CT.rtok)));
const keGive = p => keDb((d, end) => { const s = d.transaction('meta', 'readwrite').objectStore('meta'), q = s.get('ctrader'); q.onsuccess = () => { if (!q.result) return end(false); const w = s.put({ ...q.result, ...p }); w.onsuccess = () => end(true); w.onerror = () => end(false); }; q.onerror = () => end(false); });
/* demande de renouvellement sur une connexion déjà ouverte ; une clé refusée une fois n'est jamais redemandée */
async function keRefresh(c) {
  const r0 = CT.rtok; if (!r0) throw new Error('pas de « refresh token » enregistré'); if (CT.keBad === r0) throw new Error(CT.tokErr || 'renouvellement déjà refusé');
  const both = keShared(); let r;
  try { r = await c.send(CT_PT.REFRESH, { refreshToken: r0 }, 20000); if (!r.accessToken) throw Object.assign(new Error('réponse vide'), { code: 'EMPTY' }); }
  catch (e) { await ctSave({ tokErr: e.lost ? 'cTrader n’a pas répondu' : e.message || 'refusé', ...(e.lost ? {} : { keBad: r0 }) }); throw e; }
  const p = { tok: r.accessToken, rtok: r.refreshToken || r0, tokAt: new Date().toISOString(), tokErr: '' }; if (Number(r.expiresIn) > 864e2) p.tokLife = Number(r.expiresIn) * 1000;
  await ctSave({ ...p, keBad: '' }); KE.dead = false;
  if (both && await keGive(p)) KE.o = { ...KE.o, tok: p.tok, rtok: p.rtok, at: Date.now() };
  [OR, CV, RD].forEach(x => { if (x.c && x.c !== c) try { x.c.close(); } catch { } }); /* ouvertes avec l'ancienne clé : cTrader vient de l'annuler, elles se rouvrent seules */
  return true;
}
/* clé refusée à l'ouverture : l'autre version l'a peut-être déjà renouvelée ; sinon on la renouvelle. Un seul essai à la fois, même si trois connexions s'ouvrent. */
function keHeal(c, used) {
  if (CT.tok !== used) return Promise.resolve(true);
  return KE.p || (KE.p = (async () => {
    const o = await keOther();
    if (o && o.cid === CT.cid && o.acc === String(CT.acc) && o.tok !== used && o.at > toTs(CT.tokAt || 0)) { await ctSave({ tok: o.tok, rtok: o.rtok || CT.rtok, tokAt: new Date(o.at).toISOString(), tokErr: '', keBad: '' }); return true; }
    if (!CT.rtok || CT.keBad === CT.rtok) return false;
    try { return await keRefresh(c); } catch { return false; }
  })().finally(() => { KE.p = null; }));
}
/* renouvellement à froid, sur sa propre connexion */
function keRenew() {
  return KE.p || (KE.p = (async () => {
    const c = ctClient(!!CT.live); await c.open();
    try { await c.send(CT_PT.APP_AUTH, { clientId: CT.cid, clientSecret: CT.csec }); return await keRefresh(c); } finally { c.close(); }
  })().finally(() => { KE.p = null; }));
}
/* jamais pendant un ordre : les connexions ouvertes tombent une seconde */
const keBusy = () => !!(OR.hold || OR.drag || ctBusy || (typeof OT !== 'undefined' && OT && ['sending', 'wait'].includes(OT.state)) || document.hidden || WIN.off || !navigator.onLine);
async function keTick() {
  if (!ctReady() || KE.p) return; await keOther(); const S = keState(), k = S ? S.k + S.left : ''; if (KE.k !== k) { KE.k = k; if (curPage === 'home') renderHome(); }
  if (!CT.rtok || CT.keBad === CT.rtok || keAge() < KE_AT || keShared() || keBusy()) return;
  try { await keRenew(); } catch { } KE.k = null; ctRender(); if (curPage === 'home') renderHome(); if (typeof ordEnsure === 'function') ordEnsure();
}
/* ce qu'il faut lui dire : rien, dans presque tous les cas */
function keState() {
  if (!CT || !CT.cid || !CT.tok) return null;
  const left = keLeft(), can = !!CT.rtok && CT.keBad !== CT.rtok;
  if (KE.dead) return { k: 'dead', left: 0, can };
  if (left === null) return null;
  if (can) return keShared() && keAge() >= KE_AT ? { k: 'both', left, can } : null;
  return left <= KE_WARN || CT.keBad ? { k: left ? 'soon' : 'dead', left, can } : null;
}
const keTxt = S => S.k === 'dead' ? 'Plus de prix ni d’ordres' : `Encore ${plur(S.left, 'jour')}`;
function keLane() {
  const S = keState();
  return ['cle', 'key', S && S.k === 'dead' ? 'Ta clé cTrader est finie' : 'Ta clé cTrader', S ? keTxt(S) : '', 'amber', S ? 1 : 0, () => keBody(S), S && (S.k !== 'both' || S.left <= 5) ? 1 : 0];
}
function keBody(S) {
  if (S.k === 'both') return `<div class="ent-b"><p>Tu utilises la même clé dans la bêta et dans l’autre version de l’appli. Un toucher la renouvelle pour 30 jours et la donne aux deux.</p><button type="button" class="ent-go" data-ke="renew">Renouveler ma clé</button></div>`;
  return `<div class="ent-b">${CT.keBad ? `<p>cTrader refuse de la renouveler seule${CT.tokErr ? ` (${esc(CT.tokErr)})` : ''}. Il en faut une neuve, deux minutes.</p>` : '<p>Sans « refresh token », l’appli ne peut pas la renouveler. Colle les deux codes cette fois : ensuite, elle s’en occupe.</p>'}
    <ol class="ent-s"><li><span>Ouvre la page Spotware, puis ton application</span></li><li><span>Sandbox, <b>Get token</b>, accès <b>Trading</b></span></li><li><span>Colle ici l’access token <b>et</b> le refresh token</span></li></ol>
    <div class="ent-2"><a class="ent-l" href="https://openapi.ctrader.com" target="_blank" rel="noopener">Page Spotware</a><button type="button" class="ent-go" data-ke="paste">Coller ma clé</button></div></div>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-ke]'); if (!b) return; ordVib(8);
  if (b.dataset.ke === 'paste') { const x = $('ctBox'); go('backup'); if (x) { x.dataset.edit = '1'; ctRender(); } setGo('ct', false); setTimeout(() => { const i = $('ctTok'); if (i) i.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 280); return; }
  if (b.disabled) return; if (keBusy()) { toast('Un ordre est en cours : réessaie juste après.', true); return; }
  b.disabled = true; b.textContent = 'Un instant…';
  try { await keRenew(); ordVib([20, 40, 20]); toast('Clé renouvelée pour 30 jours, dans les deux versions.'); } catch (x) { toast('Pas renouvelée : ' + (CT.tokErr || x.message) + '.', true); }
  KE.k = null; ctRender(); renderHome(); if (typeof ordEnsure === 'function') ordEnsure();
});

/* ---------- 2. le robot : la veille de son arrêt ---------- */
const RB_LIFE = 7 * 864e5, RB_EVE = 26 * 36e5;
/* appelé à chaque lecture de cTrader : le battement est un ordre que le robot garde et prolonge ; son heure de pose = l'heure où il a été lancé */
function rbNote() {
  const now = Date.now(), r = ordRobot(), p = CT.rb || null;
  if (r) {
    const hb = Object.values(OR.ord).filter(ordIsHb).sort((a, b) => Number(b.expirationTimestamp || 0) - Number(a.expirationTimestamp || 0))[0], id = String(hb.orderId), op = Number(hb.tradeData.openTimestamp) || now, from = p && p.id === id ? Math.min(p.from, op) : op;
    if (!p || p.id !== id || p.from !== from || p.gone || p.v !== r.v || now - p.seen > 36e5) ctSave({ rb: { id, v: r.v, from, seen: now } }).then(rbDraw).catch(() => { });
  } else if (p && !p.gone) ctSave({ rb: { ...p, gone: now } }).then(rbDraw).catch(() => { });
}
const rbDraw = () => { if (curPage === 'home') renderHome(); };
const rbEnd = () => CT && CT.rb && !CT.live && !CT.rb.gone ? CT.rb.from + RB_LIFE : 0;
function rbState() {
  const p = CT && ctReady() && CT.rb; if (!p) return null; const now = Date.now();
  if (p.gone) return p.mute || now - p.gone > 14 * 864e5 ? null : { k: 'off', ...(p.from + RB_LIFE <= p.gone ? { at: p.from + RB_LIFE, known: true } : { at: p.seen }) };
  const end = rbEnd(); return end && end - now < RB_EVE && end - now > -RB_LIFE ? end > now ? { k: 'eve', at: end } : now - p.seen > 36e5 ? { k: 'off', at: end, known: true } : null : null;
}
/* rappel dans son agenda : l'appli fermée ne peut pas le prévenir, son agenda si */
function rbCal(end) {
  const f = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), a = end - 2 * 36e5;
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Relancer le robot Trading-pilotage') + '&dates=' + f(a) + '/' + f(a + 9e5) + '&details=' + encodeURIComponent('cTrader > Algo > TradingPilotage : arrêter, puis relancer dans le cloud. Il repart pour 7 jours.');
}
function rbLane() {
  const S = rbState();
  return ['rob', 'cloud', S && S.k === 'off' ? 'Ton robot est arrêté' : 'Relance ton robot', S ? S.k === 'off' ? S.known ? `Depuis ${enWhen(S.at)}` : `Vu en marche ${enWhen(S.at)}` : `Il s’arrête ${enWhen(S.at)}` : '', 'amber', S ? 1 : 0, () => rbBody(S), S ? 1 : 0];
}
function rbBody(S) {
  const off = S.k === 'off';
  return `<div class="ent-b"><p>${off ? 'Appli fermée, plus rien n’est surveillé : ni tes entrées sur ligne, ni tes sorties, ni ta ligne d’arrêt.' : 'cTrader arrête les robots au bout de 7 jours en démo. Relancé maintenant, il repart pour une semaine.'}</p>
    <ol class="ent-s"><li><span>cTrader, onglet <b>Algo</b>, <b>TradingPilotage</b></span></li>${off ? '' : '<li><span>Arrête-le (carré)</span></li>'}<li><span>Relance-le dans le cloud (▶)</span></li></ol>
    <div class="ent-2">${off ? '<button type="button" class="ent-l" data-rb="mute">Je m’en passe</button>' : `<a class="ent-l" href="${rbCal(S.at)}" target="_blank" rel="noopener">Mon agenda</a>`}<button type="button" class="ent-go" data-rb="ok">C’est fait, vérifie</button></div></div>`;
}
/* Réglages et « En cours » : jusqu'à quand il tourne */
const rbTill = () => { const e = rbEnd(); return e > Date.now() ? `Il tourne jusqu’à ${enWhen(e)}` : ''; };
const rbTillHtml = () => { const e = rbEnd(); return e > Date.now() ? `<div class="ent-t"><span>${rbTill().replace(/ h /, '\u00a0h\u00a0')}</span><a href="${rbCal(e)}" target="_blank" rel="noopener">Me le rappeler</a></div>` : ''; };
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-rb]'); if (!b) return; ordVib(8);
  if (b.dataset.rb === 'mute') { await ctSave({ rb: { ...CT.rb, gone: CT.rb.gone || Date.now(), mute: true } }); renderHome(); toast('Compris. Si tu le relances, l’appli le verra.'); return; }
  if (b.disabled) return; b.disabled = true; b.textContent = 'Je regarde…'; const id0 = CT.rb && CT.rb.id;
  try { await ordC(); await ordReconcile(); const S = rbState(); await new Promise(r => setTimeout(r, 150));
    if (ordRobotAlive() && (!rbState() || (CT.rb && CT.rb.id !== id0))) { ordVib([20, 40, 20]); toast(`Robot en marche, jusqu’à ${enWhen(rbEnd() || Date.now() + RB_LIFE)}.`); }
    else toast(S && S.k === 'eve' ? 'C’est toujours l’ancien lancement : arrête-le d’abord, puis relance-le.' : 'Pas encore vu. Après son démarrage, laisse-lui une minute.', true);
  } catch (x) { toast('cTrader : ' + ordHuman(x), true); }
  renderHome();
});

/* ---------- 3. les copies ---------- */
const BK_DB = 'tradingCopies' + (IS_BETA ? 'Beta' : ''), BK_K = 'tp-copies' + (IS_BETA ? '-beta' : ''), BK_DAYS = 7, BK_WEEKS = 4, BK_FILES = 7, BK_NAME = 'trading-' + (IS_BETA ? 'beta-' : '') + 'auto-';
var BK = { list: [], dir: null, busy: false, err: '' };
const bkSt = () => { try { return JSON.parse(localStorage.getItem(BK_K) || '{}'); } catch { return {}; } }, bkMark = p => { try { localStorage.setItem(BK_K, JSON.stringify({ ...bkSt(), ...p })); } catch { } };
const bkCan = () => typeof window.showDirectoryPicker === 'function' && !bkSt().no;
/* quand rappeler la sauvegarde à la main : 7 jours, ou 30 si un fichier s'écrit seul à côté */
function bkDue() {
  const d = v => v ? (Date.now() - toTs(v)) / 864e5 : Infinity, ext = d(settings.lastExport), fil = d(bkSt().file), auto = fil < 3;
  return { ext, fil, auto, due: auto ? ext >= 30 : ext >= 7, d: Math.min(ext, fil), txt: auto ? 'Une copie s’écrit seule sur ce téléphone. Une fois par mois, envoie-la ailleurs : Drive ou mail' : `${settings.lastExport ? `Dernier envoi il y a ${Math.floor(ext)} j` : 'Aucun envoi encore'}. Tes données ne sont que sur ce téléphone` };
}
const bkAge = () => { const d = bkDue().d; return Number.isFinite(d) ? d : null; };
function bkDb() {
  return new Promise((res, rej) => { const r = indexedDB.open(BK_DB, 1); r.onupgradeneeded = () => ['copies', 'img', 'meta'].forEach(s => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
const bkTx = async (mode, fn) => { const d = await bkDb(); try { return await new Promise((res, rej) => { const t = d.transaction(['copies', 'img', 'meta'], mode), o = {}; fn(t, o); t.oncomplete = () => res(o.v); t.onerror = t.onabort = () => rej(t.error || new Error('écriture annulée')); }); } finally { d.close(); } };
async function bkHash(s) {
  if (globalThis.crypto && crypto.subtle) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); return [...h.slice(0, 16)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(16) + (b >>> 0).toString(16) + s.length.toString(16);
}
/* les images ne sont écrites qu'une fois, même si dix copies les contiennent */
async function bkPack(obj) {
  const M = new Map(), walk = v => { if (typeof v === 'string') { if (v.length > 1500 && v.startsWith('data:')) M.set(v, ''); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(obj); for (const s of M.keys()) M.set(s, await bkHash(s));
  return { json: JSON.stringify(obj, (k, v) => typeof v === 'string' && M.has(v) ? '#img:' + M.get(v) : v), img: [...M].map(([data, id]) => ({ id, data })) };
}
/* ce qu'on garde : les 7 derniers jours où il y en a eu, puis une par semaine */
function bkKeep(ids) {
  const L = [...ids].sort().reverse(), K = new Set(L.slice(0, BK_DAYS)), W = new Set();
  L.slice(BK_DAYS).forEach(id => { const w = Math.floor((Date.parse(id.slice(0, 10) + 'T12:00:00Z') / 864e5 + 3) / 7); if (!W.has(w) && W.size < BK_WEEKS) { W.add(w); K.add(id); } });
  return K;
}
const bkIds = json => new Set([...json.matchAll(/#img:([0-9a-f]+)/g)].map(m => m[1]));
async function bkCopy(tag) {
  if (!trades.length && !skipped.length && !analyses.length) return false; /* une appli vide n'écrase jamais une bonne copie */
  const now = new Date(), { exported, ...data } = await backupData(), { json, img } = await bkPack(data), sig = await bkHash(json), id = dayOf(+now) + (tag ? '-' + tag : ''), L = await bkTx('readonly', (t, o) => { t.objectStore('copies').getAll().onsuccess = e => { o.v = e.target.result; }; });
  const last = [...L].sort((a, b) => a.id < b.id ? 1 : -1)[0]; if (last && last.sig === sig && !tag) { bkMark({ copy: now.toISOString() }); BK.list = L; return false; }
  const rec = { id, at: now.toISOString(), nT: trades.length + skipped.length, nA: analyses.length, sig, json, ki: img.map(x => x.id) }, keep = bkKeep([...L.map(x => x.id), id]), left = [...L.filter(x => x.id !== id && keep.has(x.id)), rec], used = new Set(left.flatMap(x => x.ki || [...bkIds(x.json)]));
  await bkTx('readwrite', t => {
    const I = t.objectStore('img'), C = t.objectStore('copies'); img.forEach(x => I.put(x)); C.put(rec); L.filter(x => !keep.has(x.id)).forEach(x => C.delete(x.id));
    I.getAllKeys().onsuccess = e => e.target.result.forEach(k => { if (!used.has(k)) I.delete(k); });
  });
  BK.list = left; bkMark({ copy: rec.at }); return true;
}
async function bkLoad(id) {
  const o = await bkTx('readonly', (t, o) => { o.v = { img: {} }; t.objectStore('copies').get(id).onsuccess = e => { const r = o.v.rec = e.target.result; if (r) (r.ki || [...bkIds(r.json)]).forEach(k => { t.objectStore('img').get(k).onsuccess = x => { if (x.target.result) o.v.img[k] = x.target.result.data; }; }); }; });
  if (!o.rec) throw new Error('copie introuvable');
  return { ...JSON.parse(o.rec.json, (k, v) => typeof v === 'string' && v.startsWith('#img:') ? o.img[v.slice(5)] || '' : v), exported: o.rec.at };
}
/* le fichier du jour, dans le dossier choisi ; un fichier neuf par jour, jamais un ancien écrasé (Android n'écrit pas d'un seul coup) */
async function bkFile(ask) {
  const h = BK.dir; if (!h) return false;
  let p = await h.queryPermission({ mode: 'readwrite' }); if (p !== 'granted' && ask) p = await h.requestPermission({ mode: 'readwrite' });
  if (p !== 'granted') { bkMark({ perm: p }); return false; }
  const name = BK_NAME + dayOf(Date.now()) + '.json', blob = new Blob([JSON.stringify(await backupData())], { type: 'application/json' });
  const f = await h.getFileHandle(name, { create: true }), w = await f.createWritable(); await w.write(blob); await w.close();
  if ((await f.getFile()).size !== blob.size) throw new Error('fichier incomplet');
  bkMark({ file: new Date().toISOString(), perm: 'granted' }); BK.err = '';
  const old = []; for await (const [n, x] of h.entries()) if (x.kind === 'file' && n.startsWith(BK_NAME) && /\d{4}-\d\d-\d\d\.json$/.test(n)) old.push(n);
  for (const n of old.sort().reverse().slice(BK_FILES)) await h.removeEntry(n).catch(() => { });
  return true;
}
async function bkPick() {
  try {
    const h = await window.showDirectoryPicker({ id: 'trading', mode: 'readwrite', startIn: 'documents' });
    BK.dir = h; if (!await bkFile(true)) { BK.dir = null; toast('Sans ton accord, l’appli ne peut rien y écrire.', true); return; }
    await bkTx('readwrite', t => t.objectStore('meta').put({ id: 'dir', h, name: h.name })); ordVib([20, 40, 20]); toast(`C’est réglé : une sauvegarde par jour dans « ${h.name} ».`);
  } catch (e) {
    BK.dir = null; if (e.name === 'AbortError') return;
    if (/NotSupported|TypeError/.test(e.name)) bkMark({ no: true }); toast('Ton téléphone refuse ce dossier' + (e.message ? ` (${e.message})` : '') + '. Essaie un sous-dossier de Documents.', true);
  } finally { renderSettingsExtras(); renderRemind(); }
}
const bkQuiet = () => !document.hidden && !WIN.off && dataLoaded && !OR.hold && !ctBusy && !/^(TEXTAREA|INPUT)$/.test((document.activeElement || {}).tagName || '') && !(typeof CV !== 'undefined' && CV.on);
async function bkTick() {
  if (BK.busy || !bkQuiet()) return; const S = bkSt(), h = v => v ? (Date.now() - toTs(v)) / 36e5 : Infinity; if (h(S.copy) < 3 && dayOf(toTs(S.file || 0)) === dayOf(Date.now())) return;
  BK.busy = true;
  try { if (h(S.copy) >= 3) await bkCopy(); } catch (e) { BK.err = e.message || 'copie impossible'; }
  try { if (BK.dir && dayOf(toTs(S.file || 0)) !== dayOf(Date.now())) await bkFile(false); } catch (e) { BK.err = /NotFound/.test(e.name) ? 'le dossier a disparu' : e.message || 'écriture refusée'; }
  BK.busy = false; if (curPage === 'backup') renderSettingsExtras();
}
async function bkInit() {
  try { const o = await bkTx('readonly', (t, o) => { o.v = {}; t.objectStore('copies').getAll().onsuccess = e => { o.v.L = e.target.result; }; t.objectStore('meta').get('dir').onsuccess = e => { o.v.d = e.target.result; }; }); BK.list = o.L || []; BK.dir = o.d ? o.d.h : null; } catch { }
  setTimeout(bkTick, 20000); setInterval(bkTick, 10 * 6e4);
}
/* Réglages : ce qui se fait seul, puis les copies où revenir */
function bkHtml() {
  const S = bkSt(), D = bkDue(), L = [...BK.list].sort((a, b) => a.id < b.id ? 1 : -1), day = x => { const n = Date.now(); return /avant$/.test(x.id) ? 'Avant ta restauration' : /reprise$/.test(x.id) ? 'Avant ta reprise de la bêta' : /depart$/.test(x.id) ? 'Avant ta remise à zéro' : /traces$/.test(x.id) ? 'Avant de recevoir tes tracés' : x.id === dayOf(n) ? 'Aujourd’hui' : x.id === dayOf(n - 864e5) ? 'Hier' : new Date(x.at).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase()); };
  const fold = BK.dir ? `<div class="sr"><span><b>Un fichier par jour, tout seul</b><small>${BK.err ? `<em class="tc-bad">${esc(BK.err)} : choisis-le à nouveau</em>` : S.perm && S.perm !== 'granted' ? 'Ton téléphone redemande ton accord' : `Dossier « ${esc(BK.dir.name)} »${S.file ? `, ${enWhen(toTs(S.file))}` : ''}`}</small></span><button type="button" class="st-m" data-bk="${S.perm && S.perm !== 'granted' && !BK.err ? 'ok' : 'pick'}">${S.perm && S.perm !== 'granted' && !BK.err ? 'Autoriser' : 'Changer'}</button></div>`
    : bkCan() ? '<div class="sr"><span><b>Un fichier par jour, tout seul</b><small>Choisis un dossier une fois. Il reste si l’appli est effacée, pas si tu perds ton téléphone : garde un envoi par mois vers Drive ou ton mail</small></span><button type="button" class="st-m" data-bk="pick">Choisir</button></div>' : '';
  const row = x => `<div class="bk-r"><span><b>${day(x)}</b><small>${new Date(x.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}, ${plur(x.nT, 'fiche')}${x.nA ? `, ${plur(x.nA, 'idée')}` : ''}</small></span><button type="button" class="st-m" data-bk="back" data-id="${x.id}">Voir</button></div>`;
  return fold + (L.length ? `<div class="bk-l"><b>Revenir en arrière</b><small>L’appli garde une copie par jour, captures comprises.</small>${L.slice(0, 3).map(row).join('')}${L.length > 3 ? `<details class="bk-o"><summary>Plus anciennes (${L.length - 3})</summary>${L.slice(3).map(row).join('')}</details>` : ''}</div>` : '');
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-bk]'); if (!b) return; ordVib(8); const k = b.dataset.bk;
  if (k === 'pick') { bkPick(); return; }
  if (k === 'ok') { try { if (await bkFile(true)) toast('Sauvegarde écrite.'); } catch (x) { BK.err = x.message; } renderSettingsExtras(); renderRemind(); return; }
  if (k === 'back') { try { const d = await bkLoad(b.dataset.id); restoreAsk(d, `Copie ${enWhen(toTs(d.exported)).replace(/^(aujourd|hier)/, 'd’$1')}`); } catch (x) { toast('Copie illisible : ' + x.message, true); } }
});

/* ---------- au calme, après l'ouverture ---------- */
function enInit() { keOther().then(() => { if (keState() && curPage === 'home') renderHome(); }); setTimeout(keTick, 9000); setInterval(keTick, 10 * 6e4); bkInit(); }
