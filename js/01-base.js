/* ==========================================================================
   1. CONFIGURATION & ÉTAT GLOBAL
   ========================================================================== */
/* en bêta (dossier /beta/), une base séparée : la vraie appli n'est jamais touchée */
const IS_BETA = /\/beta\//.test(location.pathname);
const DB_NAME = IS_BETA ? 'tradingPilotageBeta' : 'tradingPilotageClean';
const DB_VERSION = 1;

let db = null;
let trades = [];
let skipped = []; /* positions préparées, pas prises : gardées à part pour ne fausser aucun compteur */
let analyses = [];
let acts = [];
let newT = [];

const $ = id => document.getElementById(id);
const isClosed = t => t.close?.pnl !== undefined && t.close.pnl !== '';
/* PLAN DE SORTIE (figé dans la fiche avant l'entrée) : une seule définition, utilisée par la fiche, la carte live, le bilan, la détection et le rejeu.
   tp      : TP fixe
   trail   : suiveur à D R du meilleur prix ; le stop initial reste tant que le suiveur ne l'a pas dépassé (activation à +(D−1) R)
   betrail : break even à +X R, puis suiveur activé à +Y R, qui part du break even (distance Y R) */
const R_STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6];
const frR = x => String(+Number(x).toFixed(2)).replace('.', ',') + ' R';
function exitPlanOf(src) {
  const g = k => String((src.snapshot?.fields || {})[k] ?? src[k] ?? '').trim();
  const mode = g('tExitMode') || 'tp';
  if (mode === 'trail') { const D = Math.max(1, num(g('tTrailD')) || 1); return { mode, dist: D, act: D - 1, be: NaN, label: `🪜 Suiveur ${frR(D)}`, how: D > 1 ? `stop initial jusqu’à +${frR(D - 1)}, puis suiveur à ${frR(D)} du plus haut` : 'suiveur à 1 R du plus haut dès l’entrée' }; }
  if (mode === 'betrail') { const X = num(g('tBeR')) || 1, Y = Math.max(num(g('tTrailAt')) || 2, X + 0.5); return { mode, be: X, act: Y, dist: Y, label: `🔒 BE +${frR(X)} ➜ 🪜 suiveur +${frR(Y)}`, how: `break even à +${frR(X)}, puis suiveur à +${frR(Y)} (distance ${frR(Y)})` }; }
  return { mode: 'tp', label: '🎯 TP fixe' };
}
const trailOf = t => exitPlanOf(t).mode !== 'tp';

const TF = [
  'tDate','tInstrument','tDirection','tMode',
  'tUT1','tUT2','tUT3','tActivation',
  'tLotPlan','tLotActual','tRisk','tUrge',
  'tEntryPlan','tEntryActual','tStop','tTarget','tExitMode','tTrailD','tBeR','tTrailAt',
  'tContext','tSetup','tExecution','tFractal',
  'tPremortem','tFx','tReason','tManagement','tNotes','tAnticip','tEntryType','tConfirm','tExitActual','tAdds','tLoss','tGain','tProba','tConv','tHonest','tAnsMiss','tAnsQual','tAnsPlan','tAccept','tAcceptAmt','tScale','tLnE','tLnS','tLnT','tScZ','tAnaOk',
  'tKind','tWatch','tWaitWhat','tWaitUntil','tWaitScn','tName'
];

const AF = ['aDate','aName','aInstrument','aUT','aType','aBias','aReading','aScenario','aNote','aNextKind','aOppDir','aOppType','aOppEntry','aOppStop','aOppTarget','aOppLot','aOppRisk','aOppLoss','aOppGain','aOppCond','aWaitWhat','aWaitUntil','aWaitScenario','aLnE','aLnS','aLnT'];

/* ==========================================================================
   2. UTILITAIRES (DATES, ÉCHAPPEMENT, TOASTS, SYNCHRONISATION SLIDERS)
   ========================================================================== */
function now() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function toTs(val) {
  if (!val) return 0;
  const ts = Date.parse(val);
  return Number.isFinite(ts) ? ts : 0;
}

/* nombre affiché à la française (virgule) : uniquement pour l'affichage, jamais pour un calcul ou un attribut SVG */
/* « 3 positions ouvertes » / « 1 position ouverte » : chaque mot prend un s au pluriel */
const plur = (n, w) => `${n} ${Number(n) > 1 ? w.split(' ').map(x => /[sx]$/.test(x) ? x : x + 's').join(' ') : w}`;
/* un nombre écrit à la française. La mise en forme est préparée une fois puis gardée : la refaire à chaque prix prenait la moitié du temps d'une image du graphique (30/12) */
const NFR = {}; const nFr = (v, a, b) => (NFR[a + '|' + b] || (NFR[a + '|' + b] = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: a, maximumFractionDigits: b }))).format(v);
const frN = (v, d = 2) => Number(v).toFixed(d).replace('.', ',').replace('-', '−');
/* COMPTER (01/01, sa remarque : « 0/1 position gagnante » se lisait comme une victoire). Zéro se dit « aucune », une seule dit ce qu'elle est. */
const winTxt = (w, n, one) => n === 1 ? (w ? 'gagnante' : one === 0 ? 'nulle' : 'perdante') : w ? `${w} gagnante${w > 1 ? 's' : ''} sur ${n}` : `aucune gagnante sur ${n}`;
/* une date d'événement : « 30 nov., 10:00 » (avant : « 30/11/2026 10:00:00 ») ; « 1er janvier », jamais « 1 janvier » */
const evWhen = d => { const x = new Date(d); return Number.isFinite(+x) ? x.toLocaleString('fr-FR', { day: 'numeric', month: 'short', ...(x.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }), hour: '2-digit', minute: '2-digit' }) : 'date inconnue'; };
['toLocaleDateString', 'toLocaleString'].forEach(k => { const f = Date.prototype[k]; Date.prototype[k] = function (l, o) { const r = f.call(this, l, o); return l === 'fr-FR' && this.getDate() === 1 ? r.replace(/(^|\s)1 (?=[a-zéû]{3})/, '$11er ') : r; }; });
/* montant affiché : arrondi au centime, sans zéros inutiles (50 et non 50.00 ; 49,5 ; 12,35) */
/* monnaie du compte cTrader (`CT.cur`, demandée à la connexion, 24) ; sans compte : l'euro. Jamais « € » écrit en dur : son compte peut être en dollars (28/12) */
const cuS = () => (typeof CT !== 'undefined' && CT && CT.cur) || '€';
const cuShow = () => document.querySelectorAll('[data-cu]').forEach(e => { if (e.placeholder !== undefined && e.tagName === 'INPUT') e.placeholder = 'Montant en ' + cuS(); else e.textContent = cuS(); });
const fmM = v => Number.isFinite(Number(v)) ? String(+Number(v).toFixed(2)).replace('.', ',') : '—';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/* Messages : le temps d'affichage suit la longueur (≈ 16 caractères lus par seconde sur téléphone).
   Une alerte rouge n'est jamais remplacée par un message vert qui suit ; le doigt posé dessus met le compte à rebours en pause ;
   la barre en bas montre le temps restant ; un toucher la ferme. */
function toast(msg, isErr = false, ms = 0) { /* ms : durée voulue (« Annuler » après une suppression) */
  const box = $('toastBox'); msg = String(msg);
  const dur = ms ? ms : isErr ? Math.min(30000, Math.max(7000, 2500 + msg.length * 60)) : Math.min(10000, Math.max(3500, 2000 + msg.length * 50));
  /* la nouvelle remplace les messages verts ; les alertes rouges restent (3 messages au plus) */
  box.querySelectorAll('.toast:not(.err)').forEach(x => x.remove());
  box.querySelectorAll('.toast').forEach(x => { if (x.dataset.msg === msg) x.remove(); });
  const all = [...box.querySelectorAll('.toast')]; if (all.length >= 2) all.slice(0, all.length - 1).forEach(x => x.remove());
  const el = document.createElement('div');
  el.className = 'toast' + (isErr ? ' err' : '');
  el.dataset.msg = msg; el._at = Date.now();
  el.setAttribute('role', isErr ? 'alert' : 'status');
  el.innerHTML = `<i>${isErr ? '⚠' : '✓'}</i><span>${esc(msg)}</span><b class="t-x" aria-label="Fermer">✕</b><u class="t-bar" style="animation-duration:${dur}ms"></u>`;
  let left = dur, t0 = Date.now(), timer = null;
  const close = () => { clearTimeout(timer); el.classList.add('out'); setTimeout(() => el.remove(), 260); };
  const run = () => { t0 = Date.now(); timer = setTimeout(close, left); el.classList.remove('held'); };
  const hold = () => { clearTimeout(timer); left = Math.max(1500, left - (Date.now() - t0)); el.classList.add('held'); };
  el.addEventListener('pointerdown', hold);
  el.addEventListener('pointerup', run); el.addEventListener('pointercancel', run); el.addEventListener('pointerleave', () => { if (el.classList.contains('held')) run(); });
  el.addEventListener('click', close);
  box.appendChild(el); run();
}

function bindSliderPair(rangeId, numId, labelId = null) {
  const r = $(rangeId);
  const n = $(numId);
  if (!r || !n) return;
  r.oninput = () => {
    n.value = r.value;
    if (labelId) $(labelId).textContent = r.value + '/10';
    updatePrepareStatus();
  };
  n.oninput = () => {
    if (n.value !== '') {
      const clamped = Math.max(0, Math.min(10, Number(n.value) || 0));
      r.value = clamped;
      if (labelId) $(labelId).textContent = clamped + '/10';
    }
    updatePrepareStatus();
  };
}

/* ==========================================================================
   3. BASE DE DONNÉES INDEXEDDB
   ========================================================================== */
function openDB() {
  return new Promise((resolve, reject) => {
    const reqOpen = indexedDB.open(DB_NAME, DB_VERSION);
    reqOpen.onupgradeneeded = () => {
      const d = reqOpen.result;
      ['trades', 'analyses', 'meta'].forEach(store => {
        if (!d.objectStoreNames.contains(store)) {
          d.createObjectStore(store, { keyPath: 'id' });
        }
      });
    };
    reqOpen.onsuccess = () => { const d = reqOpen.result; d.onversionchange = () => d.close(); resolve(d); };
    reqOpen.onerror = () => reject(reqOpen.error);
  });
}

/* une seule fenêtre à la fois (icône de l'écran d'accueil et onglet Chrome partagent la même base) : la dernière ouverte garde la main.
   Avant (24/12), une fenêtre restée derrière revenait avec ses vieilles données : elle les réécrivait, et pouvait reposer une entrée déjà faite. */
var WIN = { id: Math.random().toString(36).slice(2), k: 'tp-fenetre' + (IS_BETA ? '-beta' : ''), off: false };
const winLost = () => { try { const o = localStorage.getItem(WIN.k); return !!o && o !== WIN.id; } catch { return false; } };
const winTake = () => { try { localStorage.setItem(WIN.k, WIN.id); } catch { } };
function winSync(back) { /* back : cette fenêtre revient devant → elle relit tout ; restée visible à côté de l'autre → elle s'arrête et le dit */
  if (!winLost()) return; WIN.off = true; if (document.hidden) return;
  if (back) { location.reload(); return; }
  if ($('winOff')) return; const el = document.createElement('div'); el.id = 'winOff'; el.className = 'win-off'; el.setAttribute('role', 'alertdialog');
  el.innerHTML = '<div><b>L’appli est ouverte dans une autre fenêtre</b><span>Une seule fonctionne à la fois, pour ne mélanger ni tes ordres ni tes fiches.</span><button type="button">Continuer ici</button></div>';
  el.querySelector('button').onclick = () => location.reload(); document.body.appendChild(el);
}
winTake();
addEventListener('storage', e => { if (e.key === WIN.k) winSync(false); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) winSync(true); });
addEventListener('pageshow', e => { if (e.persisted) winSync(true); });

/* base fermée par le téléphone (longue veille, mémoire basse) : rouverte, puis l'opération est refaite. Avant (24/12), plus rien ne s'enregistrait jusqu'au redémarrage.
   Mémoire pleine : dit clairement, même quand l'écriture est silencieuse (brouillon, traits, réglages cTrader). */
const dbGone = e => /InvalidState|is closing|connection.*(lost|closed)/i.test(`${e && e.name} ${e && e.message}`);
let dbRe = null, dbFullAt = 0;
function dbAgain() { return dbRe || (dbRe = openDB().then(d => { db = d; return d; }).finally(() => { dbRe = null; })); }
function dbSafe(job) {
  if (!db) return job();
  return job().catch(e => { if (!dbGone(e)) throw e; return dbAgain().then(job); }).catch(e => {
    if (!/Quota|no space|full disk/i.test(`${e && e.name} ${e && e.message}`)) throw e;
    if (Date.now() - dbFullAt > 6e4) { dbFullAt = Date.now(); toast('Mémoire du téléphone pleine : ça ne s’enregistre plus. Libère de la place, puis fais une sauvegarde (Réglages).', true); }
    throw new Error('mémoire du téléphone pleine');
  });
}
function dbOp(storeName, mode, fn) {
  if (WIN.off && mode === 'readwrite') return Promise.reject(new Error('l’appli est ouverte dans une autre fenêtre'));
  return dbSafe(() => dbOp1(storeName, mode, fn));
}
function dbOp1(storeName, mode, fn) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const r = fn(tx.objectStore(storeName));
    r.onerror = () => reject(r.error);
    /* écriture : « fait » seulement quand le téléphone a validé la transaction (sinon une fermeture brutale peut perdre la donnée) */
    if (mode === 'readwrite') { tx.oncomplete = () => resolve(r.result); tx.onabort = tx.onerror = () => reject(tx.error || r.error || new Error('écriture annulée')); }
    else r.onsuccess = () => resolve(r.result);
  });
}

const dbGet = (store, key) => dbOp(store, 'readonly', s => s.get(key));
const dbAll = store => dbOp(store, 'readonly', s => s.getAll());
var dataRev = 0; /* change à chaque écriture : Évolution ne se recalcule que si quelque chose a changé */
const dbPut = (store, val) => { if (store === 'trades' && zrOut(val)) return Promise.reject(new Error('Cette position date d’avant ton nouveau départ : elle n’entre pas dans ton historique.')); dataRev++; return dbOp(store, 'readwrite', s => s.put(val)); };
const dbDel = (store, key) => { dataRev++; return dbOp(store, 'readwrite', s => s.delete(key)); };

var dataLoaded = false; /* tant que les positions ne sont pas chargées, aucun assouplissement ne s'applique (rechargement en séance) */
/* H4 remplacée par H3 : les anciennes données passent sous H3 (clés d'UT, choix d'UT, faits du graphique) */
function h3Mig(o) {
  let ch = false;
  const fix = v => { if (v === 'H4') return 'H3'; if (typeof v === 'string' && v.length < 20000 && !v.startsWith('data:') && v.includes('"H4"')) return v.split('"H4"').join('"H3"'); return v; };
  if (Array.isArray(o)) { o.forEach((v, i) => { if (v && typeof v === 'object') ch = h3Mig(v) || ch; else { const n = fix(v); if (n !== v) { o[i] = n; ch = true; } } }); return ch; }
  if (!o || typeof o !== 'object') return false;
  if (Object.prototype.hasOwnProperty.call(o, 'H4')) { const e = o.H3, empty = !e || (typeof e === 'object' && !e.trend && !e.note && !(e.images || []).length); if (empty) o.H3 = o.H4; delete o.H4; ch = true; }
  for (const k of Object.keys(o)) { const v = o[k]; if (v && typeof v === 'object') ch = h3Mig(v) || ch; else { const n = fix(v); if (n !== v) { o[k] = n; ch = true; } } }
  return ch;
}
/* fiche abîmée (vieille sauvegarde, écriture coupée) : remise d'aplomb en mémoire. Avant (24/12), une seule suffisait à vider l'Accueil. */
function recFix(t) {
  ['images', 'links', 'events', 'tSelf', 'tSelfG', 'stopLog', 'addsLog', 'execBreach', 'tMoments', 'styMoments'].forEach(k => { if (t[k] === undefined) return; t[k] = Array.isArray(t[k]) ? t[k].filter(x => x !== null && x !== undefined) : []; });
  ['close', 'exitm'].forEach(k => { if (t[k] === null || (t[k] !== undefined && typeof t[k] !== 'object')) t[k] = {}; }); if (t.close && t.close.pnl === null) t.close.pnl = '';
  ['snapshot', 'uts', 'ct', 'ctOrd', 'film', 'reach', 'shots', 'hot'].forEach(k => { if (t[k] === null) delete t[k]; });
  if (t.snapshot && typeof t.snapshot.fields !== 'object') delete t.snapshot; /* photographie vide : refaite au démarrage */
  TF.forEach(k => { if (t[k] === null) t[k] = ''; else if (typeof t[k] === 'number') t[k] = String(t[k]); });
  return t;
}
async function refresh() {
  const allT = (await dbAll('trades')).map(recFix);
  for (const t of allT) if (h3Mig(t)) await dbPut('trades', t).catch(() => {});
  trades = allT.filter(t => !t.skip);
  skipped = allT.filter(t => t.skip);
  analyses = (await dbAll('analyses')).map(recFix);
  for (const a of analyses) if (h3Mig(a)) await dbPut('analyses', a).catch(() => {});
  const metaActs = await dbGet('meta', 'acts');
  acts = (metaActs?.items || []).slice().sort((a, b) => toTs(b.date) - toTs(a.date)); /* le plus récent d'abord, même après un import */
  dataLoaded = true;
  renderAll();
}

/* ==========================================================================
   4. GESTION DES IMAGES & GALERIES ANNOTABLES (FACTORISÉES)
   ========================================================================== */
async function processImages(files, phase = '') {
  const out = [];
  for (const f of files) {
    try {
      const item = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
          const im = new Image();
          im.onerror = reject;
          im.onload = () => {
            const scale = Math.min(1, 1400 / Math.max(im.width, im.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(im.width * scale);
            canvas.height = Math.round(im.height * scale);
            canvas.getContext('2d').drawImage(im, 0, 0, canvas.width, canvas.height);
            resolve({
              id: crypto.randomUUID(),
              date: new Date().toISOString(),
              name: f.name,
              data: canvas.toDataURL('image/jpeg', 0.76),
              note: '',
              phase
            });
          };
          im.src = reader.result;
        };
        reader.readAsDataURL(f);
      });
      out.push(item);
    } catch (err) {
      toast('Image impossible à importer : ' + f.name, true);
    }
  }
  return out;
}

function renderUploadPreview(containerId, arr, phases) {
  const el = $(containerId);
  if (containerId === 'tPreview') {
    const cn0 = $(containerId + 'Count');
    if (cn0) cn0.textContent = arr.length ? ' · ' + arr.length : '';
    renderShotRows(el, arr, { countId: containerId + 'Count', onRemove: true, phases: ['before', 'during', 'after'], gallery: () => galleryItems('p'), onChange: () => markPTabs() });
    return;
  }
  const cn = $(containerId + 'Count');
  if (cn) cn.textContent = arr.length ? ' · ' + arr.length : '';
  el.innerHTML = arr.map((im, i) => `
    <div>
      <img class="thumb" loading="lazy" decoding="async" src="${im.data}" alt="${esc(im.name)}">
      ${phases ? `<div class="xseg" style="margin:4px 0">${phases.map(p => `<button type="button" data-ph="${p}" data-i="${i}" class="${im.phase === p ? 'on' : ''}">${PH_SHORT[p]}</button>`).join('')}</div>` : ''}
      <button type="button" class="ghost small-btn" data-remove="${i}">Retirer</button>
    </div>
  `).join('');
  el.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { arr[Number(b.dataset.i)].phase = b.dataset.ph; renderUploadPreview(containerId, arr, phases); });
  el.querySelectorAll('[data-remove]').forEach(btn => {
    btn.onclick = () => {
      arr.splice(Number(btn.dataset.remove), 1);
      renderUploadPreview(containerId, arr, phases);
    };
  });
}

function openLightbox(arg, start = 0) {
  const items = (Array.isArray(arg) ? arg : [arg]).filter(x => x && x.data);
  if (!items.length) return;
  let i = Math.max(0, Math.min(start, items.length - 1));
  const lb = document.createElement('div');
  lb.className = 'lb';
  let Z = null; /* deux doigts, un doigt, deux touchers : 71-zoom-photo.js */
  const draw = () => {
    const it = items[i];
/* TOUT SOUS LE POUCE (26/12, sa demande) : Fermer, Graphique et Annoter sur la même rangée, en bas ; flèches juste au-dessus, plus jamais sur les prix. « Annoter » reste au même endroit d'une photo à l'autre. */
    const many = items.length > 1, g = phOpenable(it), lbl = `${esc(it.label || '')}${it.label && many ? ' · ' : ''}${many ? `${i + 1} / ${items.length}` : ''}`;
    lb.innerHTML = `<div class="lb-img"><img src="${it.data}" alt="${esc(it.name || '')}"></div>${it.note ? `<p>${esc(it.note)}</p>` : ''}<div class="lb-bar"><div class="lb-row">${many ? '<button type="button" class="lb-nav" data-d="-1" aria-label="Photo précédente">‹</button>' : ''}<div class="lb-label"><span>${lbl}</span></div>${many ? '<button type="button" class="lb-nav" data-d="1" aria-label="Photo suivante">›</button>' : ''}</div><div class="lb-acts${it.del ? g ? ' four' : '' : g ? '' : ' two'}"><button type="button" class="lb-close">${cvIc('x')}<span>Fermer</span></button>${it.del ? `<button type="button" data-lbdel>${cvIc('del')}<span>Supprimer</span></button>` : ''}${g ? `<button type="button" data-lbchart>${cvIc('chart')}<span>Graphique</span></button>` : ''}<button type="button" class="lb-edit" data-lbedit>${cvIc('pen')}<span>Annoter</span></button></div></div>`;
  };
  const step = d => { i = (i + d + items.length) % items.length; draw(); Z.reset(); };
  const onKey = e => { if (document.querySelector('.ie')) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); };
  const close = fromPop => {
    lb.remove();
    document.removeEventListener('keydown', onKey);
    if (fromPop !== true && history.state?.lb) { ignorePop++; history.back(); }
  };
  lb._close = close;
  lb.onclick = e => {
    const n = e.target.closest('[data-d]');
    if (n) { ordVib(8); step(Number(n.dataset.d)); return; }
    if (e.target.closest('[data-lbedit]')) { ordVib(10); const it = items[i]; editImg(it.ref || it, [it]).then(ok => { if (ok) { draw(); Z.reset(); } }); return; }
    /* supprimer : un toucher, « Annuler » 8 s ; la voisine prend sa place, la dernière ferme */
    if (e.target.closest('[data-lbdel]')) { const it = items[i], at = i; if (!phDel(it.ref, () => { if (!lb.isConnected) return; items.splice(Math.min(at, items.length), 0, it); i = Math.min(at, items.length - 1); draw(); Z.reset(); })) return; items.splice(i, 1); if (!items.length) { close(); return; } i = Math.min(i, items.length - 1); draw(); Z.reset(); return; }
    if (e.target.closest('[data-lbchart]')) { ordVib(10); const c = phOpenable(items[i]); if (c) phReopen(c); close(); return; }
    /* entre deux boutons, ou sur la note : rien, un doigt à côté ne ferme pas */
    if (e.target.closest('.lb-close')) { ordVib(8); close(); return; }
    if (Z.hot() || Z.z() > 1) return; /* fin d'un geste, ou photo agrandie : pas un toucher pour fermer */
    if (!e.target.closest('img, p, .lb-bar')) close();
  };
  draw(); Z = zpBind(lb, '.lb-img', items.length > 1 ? { step } : {});
  document.addEventListener('keydown', onKey);
  document.body.appendChild(lb);
  navPush({ ...(history.state || { page: curPage }), lb: 1 });
}

function renderAnnotatedGallery(containerEl, imagesList, onSaveNote, opts = {}) {
  if (!imagesList || !imagesList.length) {
    containerEl.innerHTML = '<div class="empty">Aucune capture.</div>';
    return;
  }
  const shot = (im, i) => `
    <div class="shot">
      <span class="tw"><img class="thumb" loading="lazy" decoding="async" data-zoom="${i}" src="${im.data}" alt="${esc(im.name)}"><button type="button" class="thumb-edit" data-ied="${i}">${cvIc('pen')}Annoter</button></span>
      <small>${esc(im.name)}${im.cv ? '' : ` · ${new Date(im.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}`} · touche l’image pour l’agrandir</small>
      ${opts.phases ? `<div class="xseg" style="margin:2px 0">${opts.phases.map(p => `<button type="button" data-phase="${p}" data-i="${i}" class="${im.phase === p ? 'on' : ''}">${PH_SHORT[p]}</button>`).join('')}</div>` : ''}
      <textarea class="annot" data-img-note="${i}" placeholder="Annotation sur cette capture (enregistrée automatiquement)…">${esc(im.note)}</textarea>
      <span class="hint" data-img-fb="${i}" style="margin:0"></span>
    </div>`;
  if (opts.phases) {
    containerEl.innerHTML = [...opts.phases, ''].map(ph => {
      const items = imagesList.map((im, i) => [im, i]).filter(([im]) => (opts.phases.includes(im.phase) ? im.phase : '') === ph);
      if (!items.length) return '';
      return `<div class="full phase-h"><b>${ph ? PH[ph] : 'Non classées'}</b> · ${items.length}</div>` + items.map(([im, i]) => shot(im, i)).join('');
    }).join('');
    containerEl.querySelectorAll('[data-phase]').forEach(b => b.onclick = async () => {
      if (await opts.onPhase(Number(b.dataset.i), b.dataset.phase)) opts.redraw();
    });
  } else {
    containerEl.innerHTML = imagesList.map(shot).join('');
  }

  const grow = el => { el.style.height = 'auto'; el.style.height = Math.max(84, el.scrollHeight) + 'px'; };
  containerEl.querySelectorAll('[data-img-note]').forEach(el => {
    grow(el);
    el.oninput = () => grow(el);
    el.onchange = async () => {
      const idx = Number(el.dataset.imgNote);
      const ok = await onSaveNote(idx, el.value);
      const fb = containerEl.querySelector(`[data-img-fb="${idx}"]`);
      if (ok && fb) {
        fb.textContent = '✓ Annotation enregistrée';
        setTimeout(() => { fb.textContent = ''; }, 2000);
      }
    };
  });
  containerEl.querySelectorAll('[data-ied]').forEach(b => b.onclick = async () => { if (await editImg(imagesList[Number(b.dataset.ied)]) && opts.redraw) opts.redraw(); });
  containerEl.querySelectorAll('[data-zoom]').forEach(img => img.onclick = () => {
    const i = Number(img.dataset.zoom);
    const el = containerEl.querySelector(`[data-img-note="${i}"]`);
    openLightbox(imagesList.map((x, j) => ({ ...x, note: j === i && el ? el.value : x.note })), i);
  });
}

function pickFiles(cb) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.multiple = true;
  input.onchange = () => cb(input.files);
  input.click();
}

/* ==========================================================================
   5. NAVIGATION
   ========================================================================== */
function go(pageId, fromPop) {
  if (!fromPop && pageId !== curPage) { navLeave(pageId); navPush({ page: pageId }); }
  if (!fromPop && pageId === 'journal' && curPage !== 'journal' && typeof jEnter === 'function') try { jEnter(); } catch (e) { } /* ce qui vit d'abord */
  if (curPage === 'backup' && pageId !== 'backup') setLeave();
  if (pageId !== curPage && typeof flToasts === 'function') flToasts();
  curPage = pageId; try { updateHeaderBadge(); } catch {}
  if (!fromPop && pageId === 'journal') closeDetail($('tDetail'));
  if (!fromPop && pageId === 'analyses') closeDetail($('aDetail'));
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === pageId));
  const tab = { analyses: 'journal', activation: 'home' }[pageId] || pageId;
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.page === tab));
  syncDock();
  if (pageId === 'home') renderHome();
  if (pageId === 'journal' && typeof jOpenRender === 'function') try { jOpenRender(); } catch (e) { }
  if (pageId === 'analyses' && typeof jStepsDraw === 'function') try { jStepsDraw(); } catch (e) { }
  if (pageId === 'evolution' && evKey !== evKeyNow()) renderEvolution(); /* rien n'a changé : l'écran déjà calculé s'affiche tout de suite */
  if (pageId === 'evolution') { ftRender(); ftLook(); }
  if (pageId === 'prepare') onEnterPrepare();
  if (pageId === 'activation') openActPage();
  if (pageId === 'backup') renderSettingsExtras();
  $('sessionBar').classList.toggle('hide', ['home', 'prepare', 'journal', 'analyses', 'evolution', 'backup', 'activation'].includes(pageId)); /* ces écrans disent déjà ta situation, ou n'en ont pas besoin (relire) */
  setStack();
  requestAnimationFrame(growAll);
  $('bilanStickyBar').classList.toggle('hide', !(pageId === 'journal' && !$('tDetail').classList.contains('hide')));
  document.querySelector('nav button.active')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  window.scrollTo(0, 0);
}

document.querySelectorAll('nav button').forEach(b => {
  b.onclick = () => {
    const pg = b.dataset.page, was = curPage;
    if (pg === 'chart') { ordVib(8); chartOpen(); return; } /* plein écran par-dessus l'écran en cours : ✕ ou « retour » y ramène */
    go(pg);
    if (pg === 'prepare' && was !== 'prepare') prepShow();
  };
});
