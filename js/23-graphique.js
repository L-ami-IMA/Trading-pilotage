/* ==========================================================================
   GRAPHIQUE EN DIRECT : les bougies de ton courtier (cTrader), sur tes 9 UT
   Lecture seule. Cours acheteur (bid), comme le graphique cTrader.
   Glisser = se déplacer · pincer = zoomer (même un outil en main) · appui long = réticule, un toucher le ferme · double toucher = revenir au présent.
   Un toucher dans le vide = le graphique seul, en grand ; un autre toucher = les UT, les outils et l'ordre reviennent (`cvFull`).
   H3 n'existe pas chez cTrader : elle est construite à partir des bougies H1 (tranches de 3 h, heure UTC).
   ========================================================================== */
/* 4H, M10 et M2 : 24/12, sa demande, pour le graphique seulement. La clé est « 4H » et surtout pas « H4 » : `h3Mig` transforme encore tout ancien « H4 » en H3. */
const CV_UT = { W1: [13, 7 * 864e5], D1: [12, 864e5], '4H': [10, 4 * 36e5], M10: [6, 6e5], M2: [2, 12e4], H3: [9, 3 * 36e5], H1: [9, 36e5], M15: [7, 9e5], M5: [5, 3e5] };
const CV_UTS = ['W1', 'D1', '4H', 'H3', 'H1', 'M15', 'M10', 'M5', 'M2'];
const CV_UT6 = ['W1', 'D1', 'H3', 'H1', 'M15', 'M5']; /* celles des fiches, des analyses, du robot et des photos automatiques */
const utNear = u => ({ '4H': 'H3', M10: 'M15', M2: 'M5' })[u] || u; /* la case ou la clôture la plus proche */
/* largeur de bougie au départ : fine en W1/D1 pour voir loin, plus large en intraday pour le détail.
   Ton zoom est ensuite retenu par UT (CT.cvZoom). */
const CV_BW0 = { W1: 3, D1: 4, '4H': 6, M10: 8, M2: 7, H3: 6, H1: 7, M15: 8, M5: 8 };
const cvBwFor = ut => { const z = Number((CT && CT.cvZoom || {})[ut]); return z >= 1.2 && z <= 48 ? z : CV_BW0[ut] || 8; };
let cvZoomT = 0;
function cvZoomKeep() { clearTimeout(cvZoomT); const ut = CV.ut, bw = Math.round(CV.bw * 10) / 10; cvZoomT = setTimeout(() => { if (CT) ctSave({ cvZoom: { ...(CT.cvZoom || {}), [ut]: bw } }).catch(() => {}); }, 600); }
const CV_PT = { SUB: 2127, UNSUB: 2129, SPOT: 2131, LTB_SUB: 2135, LTB_UNSUB: 2136 };
const CV_N = 400;            /* bougies par chargement */
const CV_AX = 54, CV_TB = 20; /* largeur de l'échelle de prix, hauteur de l'échelle de temps */
const CV_COL = { up: '#3bc78b', down: '#e6535b', grid: '#15191f', axis: '#7f90a6', cUp: '#2fa074', cDown: '#c94d56', txt: '#edf4fc', bg: '#000000', cross: '#7f93ad' };

var CV = {
  on: false, inst: '', ut: 'H1', sym: null, bars: [], more: true, loading: false, last: null,
  c: null, connecting: false, live: false, status: '', err: '', gen: 0, retry: 0,
  off: 0, bw: 9, ym: null, yAuto: null, cross: null, dirty: true, raf: 0, vel: 0, el: null, cv: null, ctx: null, w: 0, h: 0, dpr: 1
};

const cvPer = ut => CV_UT[ut][1];
const cvFmt = (v, d) => Number.isFinite(v) ? nFr(v, d, d) : '—';
/* décimales utiles à CE zoom : « 24 293 » de W1 à M15 ; très zoomé, ou une paire de devises = celles du broker (25/12, « trop gros ») */
const cvDec = () => { const m = CV.yMap, g = cvDig(), q = m && (m.hi - m.lo) / Math.max(60, cvPH()); return q > 0 ? Math.min(g, Math.max(0, Math.ceil(-Math.log10(q) - .6))) : g; };
/* un niveau d'ordre : exact, sans les zéros inutiles (24 250 et 24 287,5) */
const cvFit = v => { let g = Math.min(cvDig(), cvDec() + 1); while (g > 0 && Math.abs(v - +v.toFixed(g - 1)) < 1e-9) g--; return cvFmt(v, g); };
const cvDig = () => Math.min(5, Math.max(0, CV.sym && Number.isFinite(CV.sym.digits) ? CV.sym.digits : 2));

/* ---------- écran ---------- */
function cvBuild() {
  if (CV.el) return;
  const el = document.createElement('div');
  el.id = 'cv'; el.className = 'cv';
  /* tout est en bas, sous le pouce (24/12, sa demande) : les neuf UT sur toute la largeur, puis ✕ · instrument (point = en direct) · crayon · ce qui est en cours · l'ordre.
     Le crayon remet en main le dernier outil ; les cinq outils prennent la place de la rangée tant qu'on trace.
     La ligne des UT n'est jamais recouverte : les réglages d'un trait remplacent les outils (#cvSelZ), le reste s'ouvre au-dessus d'elle (#cvSelU). */
  el.innerHTML = `<div class="cv-wrap" id="cvWrap"><div class="cv-ipop hide" id="cvInst"></div><canvas id="cvCanvas"></canvas><button type="button" class="cv-auto hide" id="cvAuto" data-cvauto>${cvIc('fit')}Échelle auto</button><div class="cv-hint hide" id="cvHint"></div><div class="cv-off hide" id="cvOff" role="status"></div><div class="cv-msg hide" id="cvMsg"></div></div>
    <div class="cv-top"><div class="cv-uts" id="cvUts">${CV_UTS.map(u => `<button type="button" data-cvut="${u}">${u}<i></i></button>`).join('')}</div><div class="cv-selz cv-selu" id="cvSelU"></div></div>
    <div class="cv-dock" id="cvDock"><div class="cv-base"><button type="button" class="cv-x" data-cvx aria-label="Fermer le graphique">${cvIc('x')}</button><button type="button" class="cv-ib" id="cvIb" data-cvinsttog aria-label="Changer d’instrument"></button><button type="button" class="cv-draw" data-cvdraw aria-label="Tracer">${cvIc('pen')}</button></div><div class="cv-go cv-trc"><button type="button" class="cv-many" data-cvmany aria-pressed="false">${cvIc('dup')}<b>Enchaîner</b></button><button type="button" class="cv-fin" data-cvfin>Fini</button></div><div class="cv-go"><button type="button" class="cv-pos hide" id="cvPos" data-cvpos></button><button type="button" class="cv-scb" data-sc="on" aria-label="Mode scalp">${cvIc('wait')}<small>Scalp</small></button><button type="button" class="cv-ord" data-cvord aria-label="Passer un ordre">${cvIc('bolt')}<b>Ordre</b></button><button type="button" class="cv-xs" data-xt="out">${cvIc('up')}<b>Envoyer</b></button></div></div>
    <div class="cv-selz" id="cvSelZ"></div>`;
  document.body.appendChild(el);
  CV.el = el; CV.cv = $('cvCanvas'); CV.ctx = CV.cv.getContext('2d', { alpha: false });
  new ResizeObserver(() => { cvSize(); if (CV.on) cvDraw(); }).observe($('cvWrap')); /* redessiné tout de suite : pas d'image noire quand la place change */
  if (typeof srInit === 'function') srInit();
  phInit(); upInit(); uiInit(); idInit();
  cvDrInit(); ntInit(); vtInit(); suInit(); unInit(); msInit(); miInit();
  cvGestures(CV.cv);
  CV.cv.addEventListener('pointerdown', () => { CV.instOpen0 = !!CV.instOpen; if (CV.instOpen) { CV.instOpen = false; cvChrome(); } }, { capture: true }); /* toucher le graphique referme la liste */
  el.addEventListener('click', e => {
    if (e.target.closest('[data-cvx]')) { if (typeof ordPlanOn === 'function' && ordPlanOn()) ordClose(); else chartClose(); return; }
    if (e.target.closest('[data-cvord]')) { if (typeof ordPlanOn === 'function' && ordPlanOn()) return; if (typeof ordOpen === 'function') { if (OR.sheet && OT) { OT.compact = false; ordRender(); } else ordOpen({ inst: CV.inst, from: 'chart' }); } return; }
    if (e.target.closest('[data-cvdraw]')) { cvToolSet(CV.last5 || cvTool0()); return; }
    if (e.target.closest('[data-cvmany]')) { CV.many = !CV.many; navigator.vibrate?.(8); cvDrChrome(); return; } /* l'outil reste en main : plusieurs traits de suite */
    if (e.target.closest('[data-cvfin]')) { msClear(); CV.tool = null; CV.many = false; CV.pendA = null; CV.triS = null; navigator.vibrate?.(8); cvDrChrome(); cvDirty(); return; }
    if (e.target.closest('[data-cvpos]')) { ordOpen({ tab: 'pos', fresh: false }); mlSee(); return; }
    const u = e.target.closest('[data-cvut]'); if (u) { cvSet(CV.inst, u.dataset.cvut); return; }
    if (e.target.closest('[data-cvinsttog]')) { CV.instOpen = !CV.instOpen; navigator.vibrate?.(6); cvChrome(); return; }
    const i = e.target.closest('[data-cvinst]'); if (i) { CV.instOpen = false; if (i.dataset.cvinst !== CV.inst) cvSet(i.dataset.cvinst, CV.ut); else cvChrome(); return; }
    if (e.target.closest('[data-cvset]')) { chartClose(); go('backup'); setGo('ct'); return; }
    if (e.target.closest('[data-cvauto]')) { CV.ym = null; cvDirty(); return; }
    if (e.target.closest('[data-cvretry]')) { CV.retry = 0; cvConnect(); }
  });
}
function cvInsts() {
  let L = []; try { L = favList(); } catch {} if (!ctReady()) L = [...xtInsts(), ...L]; /* sans cTrader : ceux dont on a les bougies d'abord */
  return [...new Set(L.map(x => String(x).trim()).filter(Boolean))].slice(0, 6);
}
/* le prix n'arrive plus : dit en toutes lettres (un point rouge ne suffit pas devant un prix qui a l'air vivant) */
function cvOff() {
  const el = $('cvOff'); if (!el) return; clearTimeout(CV.offT); const off = CV.on && CV.bars.length > 0 && !CV.live && !CV.xf; /* bougies d'un fichier : dit sous le dernier prix (xtWhen) */
  if (!off) { CV.offAt = 0; el.classList.add('hide'); return; }
  if (!CV.offAt) CV.offAt = Date.now(); const w = 1800 - (Date.now() - CV.offAt); if (w > 0) { CV.offT = setTimeout(cvOff, w + 20); return; } /* une coupure d'une seconde ne se signale pas */
  const h = `<b>Prix figé</b>${navigator.onLine === false ? 'plus de réseau' : 'je me reconnecte à cTrader'}`; if (el.innerHTML !== h) el.innerHTML = h; el.classList.remove('hide');
}
function cvChrome() {
  if (!CV.el) return;
  cvOff();
  const L = cvInsts(), many = L.length > 1;
  const stK = CV.live ? 'ok' : CV.err ? 'bad' : '', stT = CV.xf ? `Bougies du fichier, jusqu’à ${enWhen(CV.xf)}` : CV.live ? 'En direct' : CV.err ? 'Hors ligne' : 'Connexion…';
  $('cvIb').innerHTML = `<i class="cv-st ${stK}" title="${stT}"></i><b>${esc(CV.inst || '—')}</b>${cvIc('chev')}`;
  $('cvIb').classList.toggle('on', !!CV.instOpen); $('cvIb').disabled = false; CV.el.classList.toggle('xf', !!CV.xf); CV.el.classList.toggle('xn', !ctReady() && !CV.xf); /* xf : bougies d'un fichier, pas d'ordre possible */
  const ip = $('cvInst'); ip.classList.toggle('hide', !CV.instOpen);
  if (!CV.instOpen) CV.xtO = false; const xo = ip.dataset.o; ip.innerHTML = xtPop() + L.map(x => `<button type="button" data-cvinst="${esc(x)}" class="${x === CV.inst ? 'on' : ''}">${esc(x)}</button>`).join(''); ip.dataset.o = CV.instOpen ? 1 : ''; if (CV.instOpen && !xo) ip.scrollTop = 1e4; /* trop long pour l'écran : le bas d'abord, sous le pouce */
  CV.el.querySelectorAll('[data-cvut]').forEach(b => b.classList.toggle('on', b.dataset.cvut === CV.ut));
  phBar();
}
function cvMsg(html) { const m = $('cvMsg'); if (!m) return; if (html) cvFull(false); m.innerHTML = html || ''; m.classList.toggle('hide', !html); }

/* le graphique seul, en grand : plus d'UT, d'outils ni de boutons autour. Tes traits, les prix et « Prix figé » restent. */
function cvFull(v) {
  if (!CV.el || !!CV.full === v) return;
  CV.full = v; CV.el.classList.toggle('full', v); roSync(); msChrome(); miChrome();
  if (!v) cvInert(); /* les boutons reviennent : pas touchables tout de suite, le doigt peut être dessus */
}
/* des boutons apparaissent là où le doigt vient de se lever : ce même toucher ne doit rien presser. Aussi pour les réglages d'un trait (28/12) : toucher un trait en bas de l'écran ouvrait le ticket (« Entrer sur cette ligne ») ou le passait en « Ancien ». */
function cvInert() { CV.el.classList.add('back'); clearTimeout(CV.backT); CV.backT = setTimeout(() => CV.el.classList.remove('back'), 350); }
/* LE GRAPHIQUE SE RANGE (29/12, son accord) : le ticket s'ouvre, attend un toucher, ou « J'attends » commence → réglages d'un trait, réticule, liste des marchés, question en suspens s'en vont.
   Avant : la barre du trait restait par-dessus, et un doigt qui visait son stop tombait sur « Dupliquer » ou « Supprimer » ; le réticule, lui, mangeait le premier toucher.
   `all` = l'outil en main aussi ; sinon un outil qui trace une ligne reste : tracer la ligne du stop, c'est la choisir. */
function cvBare(all) {
  if (!CV.el) return; mvOff(); roClose(); if (NT.d) ntEnd(true);
  CV.sel = CV.cross = null; CV.styOpen = false;
  if (all || !['h', 'seg', 'chan', 'tri', 'box'].includes(CV.tool)) { CV.tool = CV.pendA = CV.triS = null; CV.many = false; } if (all) CV.toolsOpen = false;
  if (CV.instOpen) { CV.instOpen = false; cvChrome(); }
  cvDrChrome(); cvDirty();
}
/* graphique ouvert : la page revient à sa taille normale et y reste (agrandie avant d'ouvrir, on ne pouvait plus la réduire) ; fermé : on peut de nouveau agrandir une page pour lire */
function cvZoom(lock) { const m = document.querySelector('meta[name=viewport]'), base = m.content.replace(/,maximum-scale=[^,]*/, ''), v = base + (lock ? ',maximum-scale=1' : ''); if (m.content !== v) m.content = v; }
function chartOpen() {
  cvBuild();
  const was = CV.on; CV.on = true; CV.el.classList.add('on'); document.body.classList.add('cv-lock'); cvZoom(true);
  if (!was) navPush({ ...(history.state || {}), chart: 1 }); /* déjà ouvert : un seul « retour » suffit */
  if (!CV.inst) CV.inst = (CT && CT.cvInst && cvInsts().includes(CT.cvInst)) ? CT.cvInst : (cvInsts()[0] || 'DAX');
  if (CT && CT.cvUt && CV_UT[CT.cvUt]) CV.ut = CT.cvUt;
  if (!CV.bars.length) CV.bw = cvBwFor(CV.ut);
  cvChrome(); cvDrChrome(); cvSize(); cvDirty(); cvDrLoad(); cvTips();
  if (!ctReady()) { xtShow(); return; } /* bougies d'un fichier reçu, sinon les deux façons d'en avoir */
  CV.xf = 0; cvMsg('');
  if (!CV.c) { cvConnect(); cvEarly(); } else if (!CV.bars.length) cvLoad();
  if (typeof ordEnsure === 'function') ordEnsure();
}
function chartClose(fromPop) {
  if (!CV.on) return; mvOff(); const read = luOn() ? PHO.mode.read : '';
  scOff(); ntEnd(true); cvFull(false); CV.on = false; /* note en cours : gardée */ CV.el.classList.remove('on'); document.body.classList.remove('cv-lock'); cvZoom(false); if (typeof OR !== 'undefined') OR.posFit = null;
  if (typeof srReset === 'function') srReset();
  if (hmDirty) renderHome(); opLiveTick(); /* les pages derrière ne suivaient plus : elles se remettent à jour */
  mfOff(); phReset(); upReset(); idReset(); vtReset(); unClear(); msClear(); CV.seeY = CV.seeP = null;
  CV.sel = CV.cross = CV.tool = CV.pendA = CV.triS = null; CV.many = CV.styOpen = CV.instOpen = CV.toolsOpen = false; /* rouvert plus tard : le graphique seul, sans le trait ni l'outil d'avant (29/12) */
  cvDisconnect();
  if (typeof OT !== 'undefined' && OT && OT.pick) { OT.pick = ''; if (typeof ordRender === 'function') ordRender(); }
  if (typeof ordEnsure === 'function') ordEnsure();
  const pop = !fromPop && !!(history.state && history.state.chart); if (pop) { ignorePop++; history.back(); }
  if (read) { LU.hold = Date.now() + 450; luHome(read, pop); } /* il lisait une UT : quelle que soit la façon de fermer, retour à Marché, les six UT à l'écran */
}

/* ---------- connexion cTrader ---------- */
async function cvConnect() {
  if (!CV.on || CV.connecting || !ctReady()) return;
  CV.connecting = true; CV.err = ''; cvChrome();
  const gen = ++CV.gen;
  try {
    const c = await ctSession();
    if (gen !== CV.gen || !CV.on) { c.close(); return; }
    CV.c = c; CV.retry = 0; c.watch();
    c.onEvent = m => { if (m.payloadType === CV_PT.SPOT && m.payload && CV.sym && Number(m.payload.symbolId) === CV.sym.id) cvSpot(m.payload); };
    c.onClose = () => { if (CV.c !== c) return; CV.c = null; CV.live = false; cvChrome(); if (CV.on && !document.hidden) cvRetryLater(); };
    CV.connecting = false;
    await cvLoad(true);
  } catch (e) {
    CV.connecting = false; CV.live = false; CV.err = typeof ctHuman === 'function' ? ctHuman(e) : e.message;
    cvChrome();
    if (!CV.bars.length) cvMsg(`⚠️ ${esc(CV.err)}<br><button type="button" class="small-btn" data-cvretry>Réessayer</button>`);
    if (CV.on && !e.tok) cvRetryLater();
  }
}
/* premières bougies par la connexion des ordres, déjà ouverte : le graphique n'attend pas la sienne (30/12). Elles viennent d'arriver de cTrader, ce ne sont pas d'anciennes ; `cvLoad` recolle ensuite par-dessus. Un refus ne se dit pas : la voie normale suit */
async function cvEarly() {
  const c = OR.c, inst = CV.inst, ut = CV.ut, sym = CT.cvSyms && CT.cvSyms[inst]; if (!c || OR.rec !== OR.gen || CV.bars.length || !sym || sym.sv !== 1) return;
  try {
    const B = await cvFetch(c, sym, ut, Date.now() + 6e4, CV_N);
    if (!B.length || !CV.on || CV.bars.length || inst !== CV.inst || ut !== CV.ut || c !== OR.c) return;
    CV.sym = sym; CV.bars = Object.assign(B, { inst, ut }); CV.off = 0; CV.more = true; CV.endWhy = ''; CV.last = B[B.length - 1].c; cvMsg(''); cvChrome(); cvDirty();
  } catch { }
}
function cvRetryLater() {
  const d = Math.min(30000, 3000 * 2 ** CV.retry++);
  setTimeout(() => { if (CV.on && !CV.c && !document.hidden) cvConnect(); }, d);
}
function cvDisconnect() {
  CV.gen++;
  const c = CV.c; CV.c = null; CV.live = false; CV.connecting = false;
  if (c) { try { if (CV.sym) c.send(CV_PT.UNSUB, { ctidTraderAccountId: Number(CT.acc), symbolId: [CV.sym.id] }, 3000).catch(() => {}); } catch {} setTimeout(() => c.close(), 300); }
}
document.addEventListener('visibilitychange', () => {
  if (!CV.on) return;
  if (document.hidden) cvDisconnect(); else { CV.retry = 0; cvConnect(); }
});

/* le symbole cTrader de l'instrument (DJ → US30.cash…), retrouvé une fois puis gardé */
async function cvSymbol(c, inst) {
  const keep = (CT && CT.cvSyms) || {};
  if (keep[inst] && keep[inst].sv === 1) return keep[inst];
  const acc = Number(CT.acc);
  const known = Object.entries(CT.syms || {}).find(([, s]) => s.name && String(ctInstr(s.name)).toUpperCase() === String(inst).toUpperCase());
  let pick = known ? { symbolId: Number(known[0]), symbolName: known[1].name } : null;
  if (!pick && keep[inst]) pick = { symbolId: keep[inst].id, symbolName: keep[inst].name };
  if (!pick) {
    const L = await c.send(CT_PT.SYMBOLS, { ctidTraderAccountId: acc });
    pick = (L.symbol || []).filter(s => s.enabled !== false && String(ctInstr(s.symbolName)).toUpperCase() === String(inst).toUpperCase()).sort((a, b) => String(a.symbolName).length - String(b.symbolName).length)[0] || null;
  }
  if (!pick) return null;
  let digits = Number((CT.syms || {})[pick.symbolId]?.digits), sched = null, tz = 'UTC';
  /* fiche complète : décimales + horaires de cotation (pour sauter week-end et pauses dans le futur) */
  try {
    const D = await c.send(CT_PT.SYMBOL_BY_ID, { ctidTraderAccountId: acc, symbolId: [Number(pick.symbolId)] }), S = (D.symbol || [])[0] || {};
    if (!Number.isFinite(digits) || !digits) digits = Number(S.digits);
    if (Array.isArray(S.schedule) && S.schedule.length) { sched = S.schedule.map(x => [Number(x.startSecond) || 0, Number(x.endSecond) || 0]).filter(x => x[1] > x[0]); tz = S.scheduleTimeZone || 'UTC'; if (!sched.length) sched = null; }
  } catch {}
  const r = { id: Number(pick.symbolId), name: pick.symbolName, digits: Number.isFinite(digits) ? digits : 2, sched, tz, sv: 1 };
  await ctSave({ cvSyms: { ...keep, [inst]: r } });
  return r;
}

/* bougies : historique (count bougies avant toTs) ; H3 = H1 regroupées par 3 h */
function cvBar(b) { const lo = Number(b.low) / 1e5; return { t: Number(b.utcTimestampInMinutes) * 6e4, o: lo + Number(b.deltaOpen || 0) / 1e5, h: lo + Number(b.deltaHigh || 0) / 1e5, l: lo, c: lo + Number(b.deltaClose || 0) / 1e5 }; }
function cvAgg(B, P) {
  const out = [];
  for (const b of B) {
    const t = Math.floor(b.t / P) * P, L = out[out.length - 1];
    if (L && L.t === t) { L.h = Math.max(L.h, b.h); L.l = Math.min(L.l, b.l); L.c = b.c; }
    else out.push({ t, o: b.o, h: b.h, l: b.l, c: b.c });
  }
  return out;
}
async function cvFetch(c, sym, ut, toTs, n) {
  const h3 = ut === 'H3', per = CV_UT[ut][0], pMs = h3 ? 36e5 : cvPer(ut), cnt = h3 ? n * 3 : n;
  const span = Math.min(toTs, pMs * cnt * 3 + 5 * 864e5);
  const r = await c.send(CT_PT.BARS, { ctidTraderAccountId: Number(CT.acc), symbolId: sym.id, period: per, fromTimestamp: Math.max(0, Math.floor(toTs - span)), toTimestamp: Math.floor(toTs), count: cnt });
  let B = (r.trendbar || []).map(cvBar).filter(b => Number.isFinite(b.t) && Number.isFinite(b.l)).sort((a, b) => a.t - b.t);
  fmLearn(sym.id, B, pMs, toTs); /* jours fermés : les trous disent la vérité */
  if (h3) { B = cvAgg(B, cvPer('H3')); if (B.length > 1) B.shift(); /* la plus ancienne tranche peut être incomplète */ }
  return B;
}
async function cvLoad(resub) {
  const c = CV.c; if (!c || !CV.on) return;
  const inst = CV.inst, ut = CV.ut, gen = CV.gen;
  CV.loading = true; cvChrome();
  try {
    const sym = await cvSymbol(c, inst);
    if (gen !== CV.gen || inst !== CV.inst) return;
    if (!sym) { CV.loading = false; cvMsg(`🔍 Je ne trouve pas <b>${esc(inst)}</b> chez ton courtier. Vérifie le nom dans Réglages → cTrader → Noms des instruments.`); cvChrome(); return; }
    const prev = CV.sym;
    CV.sym = sym;
    const B = await cvFetch(c, sym, ut, Date.now() + 6e4, CV_N);
    if (gen !== CV.gen || inst !== CV.inst || ut !== CV.ut) return;
    const same = CV.bars.length && CV.bars.inst === inst && CV.bars.ut === ut;
    if (same) { /* retour après coupure : on recolle la fin. Absent plus longtemps que ce que cTrader renvoie (13 h en M2) : il y aurait un trou au milieu, on repart des bougies reçues */ const t0 = B.length ? B[0].t : Infinity, old = CV.bars; CV.bars = Object.assign(B.length && old[old.length - 1].t < t0 ? B : old.filter(b => b.t < t0).concat(B), { inst, ut }); if (CV.bars === B) { CV.off = Math.min(CV.off, 0); CV.more = true; CV.endWhy = ''; CV.cross = null; } }
    else { CV.bars = Object.assign(B, { inst, ut }); CV.off = 0; CV.more = true; CV.endWhy = ''; CV.cross = null; }
    if (CV.bars.length) CV.last = CV.bars[CV.bars.length - 1].c;
    cvMsg(CV.bars.length ? '' : '📭 Aucune bougie reçue pour cette UT.'); cvDirty(); /* tout de suite : avant, elles attendaient encore deux réponses de cTrader (les abonnements au prix) */
    /* abonnements propres à cette connexion (une nouvelle connexion repart de zéro) */
    if (c.cvSpotSym !== sym.id) {
      const acc = Number(CT.acc);
      if (c.cvLtb && c.cvLtb.sym !== sym.id) { await c.send(CV_PT.LTB_UNSUB, { ctidTraderAccountId: acc, symbolId: c.cvLtb.sym, period: c.cvLtb.per }, 5000).catch(() => {}); c.cvLtb = null; }
      if (c.cvSpotSym) c.send(CV_PT.UNSUB, { ctidTraderAccountId: acc, symbolId: [c.cvSpotSym] }, 5000).catch(() => {});
      await c.send(CV_PT.SUB, { ctidTraderAccountId: acc, symbolId: [sym.id], subscribeToSpotTimestamp: true });
      c.cvSpotSym = sym.id;
    }
    if (gen !== CV.gen || ut !== CV.ut) return;
    await cvLiveSub(c, sym, ut);
    CV.live = true; CV.err = ''; fmChart();
  } catch (e) {
    CV.err = typeof ctHuman === 'function' ? ctHuman(e) : e.message;
    if (!CV.bars.length) cvMsg(`⚠️ ${esc(CV.err)}<br><button type="button" class="small-btn" data-cvretry>Réessayer</button>`);
  } finally { CV.loading = false; cvChrome(); cvDirty(); if (typeof srChrome === 'function') srChrome(); }
  upPlace();
}
async function cvMore() {
  const c = CV.c; if (!c || CV.loading || !CV.more || !CV.bars.length || !CV.sym) return;
  const inst = CV.inst, ut = CV.ut; CV.loading = true;
  try {
    /* rien ou refus : on redemande une plage plus courte avant de conclure, puis on dit pourquoi ça s'arrête (cvEndMark) */
    let old = [], why = ''; for (const n of [CV_N, 100]) {
      try { const B = await cvFetch(c, CV.sym, ut, CV.bars[0].t - 1, n); why = ''; if (inst !== CV.inst || ut !== CV.ut) return; old = B.filter(b => b.t < CV.bars[0].t); } catch (e) { if (e.lost) throw e; why = e.code || 'refus'; if (inst !== CV.inst || ut !== CV.ut) return; }
      if (old.length) break;
    }
    if (!old.length) { CV.more = false; CV.endWhy = why; return; }
    CV.bars = Object.assign(old.concat(CV.bars), { inst, ut });
  } catch (e) { if (!e.lost) CV.more = false; /* réseau coupé : on pourra redemander la suite */ } finally { CV.loading = false; cvDirty(); }
}
/* première bougie disponible : dit que c'est la fin des données du broker, ou le refus de cTrader (23/12 : « c'est normal que je n'aie pas plus d'historique ? ») */
function cvEndMark(x, PH) {
  if (CV.more || !CV.bars.length) return; const xx = cvX(0); if (xx < -4 || xx > cvPW()) return;
  const a = CV.xf ? 'Début des bougies du fichier' : CV.endWhy ? `cTrader refuse plus loin (${CV.endWhy})` : 'Début des données de ton courtier', b = new Date(CV.bars[0].t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  x.save(); x.strokeStyle = '#7f93ad'; x.lineWidth = 1; x.setLineDash([2, 4]); x.beginPath(); x.moveTo(Math.round(xx - CV.bw / 2) + .5, 0); x.lineTo(Math.round(xx - CV.bw / 2) + .5, PH); x.stroke(); x.setLineDash([]);
  x.font = '600 12px system-ui,sans-serif'; x.textBaseline = 'middle'; const w = Math.max(x.measureText(a).width, x.measureText(b).width) + 20, x0 = xx - w - 10 >= 6 ? xx - w - 10 : Math.max(6, Math.min(cvPW() - w - 6, xx + 6)); /* dans le vide, à gauche de la première bougie, dès qu'il y a la place */ x.fillStyle = '#0b1420ee'; cvRR(x, x0, 54, w, 42, 10); x.fill(); x.textAlign = 'left'; x.fillStyle = '#c4d4e8'; x.fillText(a, x0 + 10, 67); x.fillStyle = '#93a5bb'; x.fillText(b, x0 + 10, 84); x.restore();
}
async function cvSet(inst, ut) {
  if (!inst || !CV_UT[ut]) return;
  if (inst === CV.inst && ut === CV.ut && CV.bars.length) return;
  upLeave(); unClear(); msClear();
  if (ut !== CV.ut) CV.bw = cvBwFor(ut);
  if (inst !== CV.inst) mvOff();
  CV.inst = inst; CV.ut = ut; CV.bars = []; CV.cross = null; CV.off = 0; CV.ym = null; CV.sel = null; CV.pendA = null; CV.triS = null; CV.tool = null; CV.many = false; CV.more = true; CV.endWhy = ''; upEnter(); cvDrChrome();
  if (typeof ordOnChartInst === 'function') ordOnChartInst(inst); /* le ticket libre suit l'instrument affiché */
  ctSave({ cvInst: inst, cvUt: ut }).catch(() => {});
  cvChrome(); cvDirty();
  if (!ctReady()) { xtShow(); return; }
  if (CV.c) cvLoad(); else cvConnect();
}

/* bougie en cours : l'historique ne donne que les bougies clôturées. L'abonnement « bougie en direct »
   fait arriver avec chaque prix les vrais O/H/B/C de la bougie en cours (H3 : la H1 en cours, fusionnée). */
const cvLivePer = ut => CV_UT[ut === 'H3' ? 'H1' : ut][0];
async function cvLiveSub(c, sym, ut) {
  const acc = Number(CT.acc), per = cvLivePer(ut), cur = c.cvLtb;
  if (cur && cur.sym === sym.id && cur.per === per) return;
  if (cur) { await c.send(CV_PT.LTB_UNSUB, { ctidTraderAccountId: acc, symbolId: cur.sym, period: cur.per }, 5000).catch(() => {}); c.cvLtb = null; }
  try { await c.send(CV_PT.LTB_SUB, { ctidTraderAccountId: acc, symbolId: sym.id, period: per }, 8000); c.cvLtb = { sym: sym.id, per }; }
  catch { /* refusé : la bougie se construit quand même tick par tick */ }
}
function cvLiveBar(tb) {
  const B = CV.bars, ut = CV.ut;
  if (!B.length || B.inst !== CV.inst || B.ut !== ut) return;
  if (tb.period != null && Number(tb.period) !== cvLivePer(ut) && String(tb.period) !== ({ 2: 'M2', 5: 'M5', 6: 'M10', 7: 'M15', 9: 'H1', 10: 'H4', 12: 'D1', 13: 'W1' })[cvLivePer(ut)]) return;
  const b = cvBar(tb); if (!Number.isFinite(b.t) || !Number.isFinite(b.l) || !Number.isFinite(b.h)) return;
  const P = cvPer(ut), L = B[B.length - 1];
  if (ut === 'H3') {
    const t3 = Math.floor(b.t / P) * P;
    if (t3 === L.t) { if (L.tk && b.t === t3) L.o = b.o; L.h = Math.max(L.h, b.h); L.l = Math.min(L.l, b.l); L.c = b.c; delete L.tk; }
    else if (t3 > L.t) { B.push({ t: t3, o: b.o, h: b.h, l: b.l, c: b.c }); if (CV.off > 0.5) CV.off += 1; }
    return;
  }
  if (b.t === L.t) { L.o = b.o; L.h = b.h; L.l = b.l; L.c = b.c; delete L.tk; }
  else if (b.t > L.t) { B.push({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c }); if (CV.off > 0.5) CV.off += 1; }
}
function cvSpot(p) {
  if (Array.isArray(p.trendbar)) for (const tb of p.trendbar) cvLiveBar(tb);
  if (p.bid == null) { if (p.trendbar && p.trendbar.length) cvDirty(); return; }
  const px = Number(p.bid) / 1e5, ts = Number(p.timestamp) || Date.now();
  if (!Number.isFinite(px) || px <= 0) return;
  const B = CV.bars; CV.last = px;
  if (B.length) {
    const P = cvPer(CV.ut), L = B[B.length - 1];
    if (ts >= L.t + P) { B.push({ t: L.t + Math.floor((ts - L.t) / P) * P, o: px, h: px, l: px, c: px, tk: 1 }); if (CV.off > 0.5) CV.off += 1; /* tu regardes le passé : la vue ne bouge pas */ }
    else if (ts >= L.t) { L.c = px; if (px > L.h) L.h = px; if (px < L.l) L.l = px; }
  }
  cvDirty();
}

/* ---------- dessin ---------- */
function cvSize() {
  const w = $('cvWrap'); if (!w || !CV.cv) return;
  const r = w.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
  CV.w = Math.max(1, Math.round(r.width)); CV.h = Math.max(1, Math.round(r.height)); CV.dpr = dpr;
  CV.cv.width = Math.round(CV.w * dpr); CV.cv.height = Math.round(CV.h * dpr);
  CV.cv.style.width = CV.w + 'px'; CV.cv.style.height = CV.h + 'px';
}
function cvDirty() { CV.dirty = true; if (!CV.raf && CV.on) CV.raf = requestAnimationFrame(cvFrame); }
function cvFrame() {
  CV.raf = 0;
  if (CV.vel && !CV.drag) { CV.off += CV.vel * 16; CV.vel *= 0.93; if (Math.abs(CV.vel) < 0.0005) CV.vel = 0; cvClamp(); CV.dirty = true; }
  if (CV.dirty) { CV.dirty = false; cvDraw(); }
  if (CV.vel && CV.on) CV.raf = requestAnimationFrame(cvFrame);
}
const cvPW = () => CV.w - CV_AX, cvPH = () => CV.h - CV_TB;
/* place libre à droite de la dernière bougie, en bougies : un cinquième de la largeur, à tout zoom (30/12 : « un peu trop sur la droite contre l'écran » ; avant, 5 bougies = 15 px seulement en W1, 40 en M15) */
const cvRm = () => Math.max(5, Math.min(110, cvPW() * .2) / CV.bw);
const cvX = i => cvPW() - (cvRm() + (CV.bars.length - 1 - i) - CV.off) * CV.bw;
const cvIdx = x => CV.bars.length - 1 - ((cvPW() - x) / CV.bw - cvRm() + CV.off);
function cvClamp() {
  const n = CV.bars.length, vis = cvPW() / CV.bw;
  const lo = -vis * 3, hi = Math.max(0, n - 8);
  if (CV.off < lo) { CV.off = lo; CV.vel = 0; } if (CV.off > hi) { CV.off = hi; CV.vel = 0; }
}
function cvNice(range, px) {
  const raw = range / Math.max(1, px / 48), p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
}
const CV_MO = []; const cvMo = d => CV_MO[d.getMonth()] || (CV_MO[d.getMonth()] = d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''));
function cvTimeLbl(t, prev) {
  const d = new Date(t), ut = CV.ut, mo = cvMo(d);
  if (ut === 'W1') return `${mo} ${String(d.getFullYear()).slice(2)}`;
  if (ut === 'D1') return d.getDate() <= 7 && (!prev || new Date(prev).getMonth() !== d.getMonth()) ? mo : String(d.getDate());
  const newDay = !prev || new Date(prev).toDateString() !== d.toDateString();
  return newDay ? `${d.getDate()} ${mo}` : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
/* heure de la bougie i ; au-delà de la dernière : heure à venir, comme pour les traits (cvTIdx) */
const cvT = i => cvTIdx(i);
function cvDraw() {
  const x = CV.ctx; if (!x) return;
  const dpr = CV.dpr, W = CV.w, H = CV.h, PW = cvPW(), PH = cvPH(), B = CV.bars, n = B.length, dg = cvDig();
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.fillStyle = CV_COL.bg; x.fillRect(0, 0, W, H);
  if (!n) return;
  mfStart(); cvClamp();
  const i0 = Math.max(0, Math.floor(cvIdx(0)) - 1), i1 = Math.min(n - 1, Math.ceil(cvIdx(PW)) + 1);
  if (i0 <= 30 && CV.more && !CV.loading) cvMore();
  let lo = Infinity, hi = -Infinity;
  for (let i = i0; i <= i1; i++) { if (B[i].l < lo) lo = B[i].l; if (B[i].h > hi) hi = B[i].h; }
  if (!Number.isFinite(lo)) { lo = B[n - 1].l; hi = B[n - 1].h; }
  if (typeof ordChartRange === 'function') { const ex = ordChartRange(); if (ex && ex.length) { lo = Math.min(lo, ...ex); hi = Math.max(hi, ...ex); } } /* ticket : entrée, stop et objectif toujours à l'écran */
  if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  if (typeof OR !== 'undefined' && OR.drag && OR.drag.range) [lo, hi] = OR.drag.range; /* niveau tenu au doigt : échelle vraiment figée (la marge ajoutée faisait sauter l'écran à la prise) */
  CV.yAuto = { lo, hi };
  if (CV.ym) { lo = CV.ym.mid - CV.ym.span / 2; hi = CV.ym.mid + CV.ym.span / 2; } /* échelle réglée à la main (pincé vertical) */
  const ab = $('cvAuto'); { const own = !!CV.ym && CV.ym !== CV.seeY; if (!CV.shot && ab && ab.classList.contains('hide') === own) ab.classList.toggle('hide', !own); }
  const y = v => 8 + (hi - v) / (hi - lo) * (PH - 16);
  CV.yMap = { lo, hi };
  /* grille et prix */
  const step = cvNice(hi - lo, PH);
  const yLast = Number.isFinite(CV.last) ? Math.round(y(Math.min(hi, Math.max(lo, CV.last)))) + 0.5 : NaN;
  CV.tagQ = []; const gl = []; /* prix de la grille : écrits à la fin, sauf là où une étiquette passe dessus */
  x.font = '10px system-ui,sans-serif'; x.textBaseline = 'middle'; x.lineWidth = 1;
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    const yy = Math.round(y(v)) + 0.5;
    x.strokeStyle = CV_COL.grid; x.beginPath(); x.moveTo(0, yy); x.lineTo(PW, yy); x.stroke();
    gl.push([cvFmt(v, step < 1 ? Math.min(dg, Math.max(0, -Math.floor(Math.log10(step)))) : 0), yy]);
  }
  /* temps */
  const every = Math.max(1, Math.ceil(80 / CV.bw)), P = cvPer(CV.ut);
  x.textAlign = 'center'; x.textBaseline = 'top';
  let lastLbl = -1e9, lastT = i0 > 0 ? cvT(i0 - 1) : 0;
  /* jusqu'au bord droit de l'écran : les heures et jours à venir sont marqués aussi (bougies futures virtuelles) */
  const iEnd = Math.ceil(cvIdx(PW)) + 1;
  for (let i = i0; i <= iEnd; i++) {
    const t = cvT(i);
    if (Math.round(t / P) % every) continue;
    const xx = cvX(i); if (xx < 20 || xx > PW - 20 || xx - lastLbl < 60) continue;
    lastLbl = xx; const prevT = lastT; lastT = t;
    x.strokeStyle = CV_COL.grid; x.beginPath(); x.moveTo(Math.round(xx) + 0.5, 0); x.lineTo(Math.round(xx) + 0.5, PH); x.stroke();
    x.fillStyle = CV_COL.axis; x.fillText(cvTimeLbl(t, prevT), xx, PH + 5);
  }
  cvDrZones(x, PW, PH); vtHalo(x, PW, PH); if (!CV.shot && typeof srBands === 'function') srBands(x, PW, PH);
  /* bougies */
  const bw = Math.max(1, Math.min(CV.bw * 0.66, CV.bw - 1));
  x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip();
  for (let pass = 0; pass < 2; pass++) {
    x.fillStyle = x.strokeStyle = pass ? CV_COL.cDown : CV_COL.cUp; /* bougies un ton plus calmes que le dernier prix : tes traits ressortent */
    x.beginPath();
    for (let i = i0; i <= i1; i++) { const b = B[i]; if ((b.c < b.o) !== !!pass) continue; const xx = Math.round(cvX(i)) + 0.5; x.moveTo(xx, y(b.h)); x.lineTo(xx, y(b.l)); }
    x.stroke();
    for (let i = i0; i <= i1; i++) {
      const b = B[i]; if ((b.c < b.o) !== !!pass) continue;
      const xx = cvX(i), t = y(Math.max(b.o, b.c)), bt = y(Math.min(b.o, b.c));
      x.fillRect(Math.round(xx - bw / 2), Math.round(t), Math.max(1, Math.round(bw)), Math.max(1, Math.round(bt - t)));
    }
  }
  x.restore();
  /* dernier prix : sa ligne passe sous tes niveaux, son étiquette au-dessus */
  const xf = !!CV.xf && !CV.shot, colL = xf ? '#93a5bb' : B[n - 1].c >= B[n - 1].o ? CV_COL.up : CV_COL.down; /* bougies d'un fichier : gris, ce prix ne bouge plus */
  if (Number.isFinite(yLast)) { x.lineWidth = 1; x.setLineDash([4, 4]); x.strokeStyle = colL; x.beginPath(); x.moveTo(0, yLast); x.lineTo(PW, yLast); x.stroke(); x.setLineDash([]); }
  if (!CV.shot && typeof srLabels === 'function') srLabels(x, PW, PH);
  cvDrRender(x); cvEndMark(x, PH);
  idDraw(x, PW, PH); wtDraw(x, PW, PH);
  if (typeof ordChartDraw === 'function') ordChartDraw(x, y, PW, PH, dg); /* positions, ordres en attente, ticket en cours */
  const lf = !Number.isFinite(yLast) ? '' : xf ? xtWhen() : cvLeft(), up = yLast + 23 > PH;
  const T = cvTagsFlush(x, yLast, yLast - (lf && up ? 22 : 8), yLast + (lf && !up ? 22 : 8));
  x.font = '10px system-ui,sans-serif'; x.fillStyle = CV_COL.axis; x.textAlign = 'left'; x.textBaseline = 'middle'; for (const [s, yy] of gl) if (!T.some(q => Math.abs(q - yy) < 12.5) && !(yy > yLast - (lf && up ? 27 : 13) && yy < yLast + (lf && !up ? 27 : 13))) x.fillText(s, PW + 6, yy);
  if (Number.isFinite(yLast)) {
    if (lf) { const yt = yLast + (up ? -15 : 15); x.font = '9.5px system-ui,sans-serif'; x.fillStyle = '#15191f'; cvRR(x, PW + 1, yt - 7, CV_AX - 3, 13, 4); x.fill(); x.fillStyle = xf && !xtToday() ? '#f2c078' : CV_COL.txt; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(lf, PW + 5, yt + 0.5, CV_AX - 9); }
    cvTag(x, cvFmt(CV.last, cvDec()), yLast, colL, '#06110b', true);
  }
  /* réticule */
  const k = CV.cross;
  if (k) {
    const i = Math.max(0, Math.round(cvIdx(k.x))), xx = Math.round(cvX(i)) + 0.5, yy = Math.max(0, Math.min(PH, k.y)), v = hi - (yy - 8) / (PH - 16) * (hi - lo);
    x.strokeStyle = CV_COL.cross; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, PH); x.moveTo(0, Math.round(yy) + 0.5); x.lineTo(PW, Math.round(yy) + 0.5); x.stroke(); x.setLineDash([]);
    cvTag(x, cvFmt(v, Math.min(dg, cvDec() + 1)), yy, '#2b3d56', CV_COL.txt, true);
    const d = new Date(cvT(i)), tl = `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    x.font = '11px system-ui,sans-serif'; const tw = x.measureText(tl).width + 12;
    x.fillStyle = '#2b3d56'; cvRR(x, Math.max(0, Math.min(PW - tw, xx - tw / 2)), PH + 2, tw, 18, 5); x.fill();
    x.fillStyle = CV_COL.txt; x.textAlign = 'center'; x.textBaseline = 'top'; x.fillText(tl, Math.max(tw / 2, Math.min(PW - tw / 2, xx)), PH + 5);
    cvOhlc(x, B[Math.min(i, n - 1)], dg, v, yy);
  }
  mfSync(PW, PH); phDots(x, y);
  if (CV.shot) return; /* photo : rien d'autre que le dessin */
  msDraw(x, PW, PH); cvLoupe(x); cvHintSync(); cvPosSync(); msChrome(); miDraw(); if (Date.now() - (VT.ct || 0) > 500) { VT.ct = Date.now(); vtChrome(); }
}
/* rectangle arrondi (étiquettes, poignées) */
function cvRR(x, l, t, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(l, t, w, h, r); else x.rect(l, t, w, h); }
/* étiquettes de l'échelle de prix : rassemblées pendant le dessin puis rangées d'un coup, dans l'ordre des prix, sans se cacher.
   Le dernier prix (et son compte à rebours) garde sa place exacte, comme le réticule (`fix`). */
function cvTag(x, s, yy, bg, fg, fix) {
  if (!fix) { const Q = CV.tagQ || (CV.tagQ = []); if (!Q.some(q => q.s === s && q.bg === bg)) Q.push({ s, yy, bg, fg }); return; }
  x.font = '600 10px system-ui,sans-serif'; const tw = x.measureText(s).width; if (tw > CV_AX - 8) x.font = `600 ${Math.max(8, 10 * (CV_AX - 8) / tw).toFixed(1)}px system-ui,sans-serif`;
  x.fillStyle = bg; cvRR(x, cvPW() + 1, Math.round(yy - 7.5), CV_AX - 3, 15, 4); x.fill();
  x.fillStyle = fg; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(s, cvPW() + 5, yy);
}
function cvTagsFlush(x, yL, top, bot) { /* yL : dernier prix ; top / bot : place qu'il occupe avec son compte à rebours */
  const Q = (CV.tagQ || []).sort((a, b) => a.yy - b.yy), h = 15.5, has = Number.isFinite(yL); CV.tagQ = [];
  const U = has ? Q.filter(q => q.yy < yL) : [], D = has ? Q.filter(q => q.yy >= yL) : Q;
  let lim = top; for (const q of U.reverse()) { q.y = Math.max(9, Math.min(q.yy, lim - h / 2)); lim = q.y - h / 2; }
  lim = has ? bot : -1e9; for (const q of D) { q.y = Math.min(cvPH() + 6, Math.max(q.yy, lim + h / 2)); lim = q.y + h / 2; }
  [...U, ...D].forEach(q => cvTag(x, q.s, q.y, q.bg, q.fg, true)); return Q.map(q => q.y);
}
/* temps restant avant la clôture de la bougie en cours (tu décides sur des clôtures) */
function cvLeft() {
  const B = CV.bars, n = B.length, P = cvPer(CV.ut); if (!n || !CV.live || CV.ut === 'W1') return '';
  const s = Math.floor((B[n - 1].t + P - Date.now()) / 1000); if (s <= 0 || s > P / 1000) return '';
  const h = Math.floor(s / 3600), z = v => String(v).padStart(2, '0');
  return CV.ut === 'D1' ? `${h} h ${z(Math.floor(s % 3600 / 60))}` : `${h ? h + ':' : ''}${z(Math.floor(s % 3600 / 60))}:${z(s % 60)}`;
}
setInterval(() => { if (CV.on && CV.live && !document.hidden) cvDirty(); }, 1000);
/* détail d'une bougie : seulement au réticule (l'instrument, l'UT et le prix sont déjà à l'écran) */
function cvOhlc(x, b, dg, v, cy) {
  if (!b) return;
  const g = Math.min(dg, cvDec() + 1), pts = q => `${cvFmt(q, g).replace(/,0+$/, '')} pts`, d = v - CV.last;
  let L1 = [['O', b.o], ['H', b.h], ['B', b.l], ['C', b.c]]; const D1 = n => L1.map(([k, q]) => [k, cvFmt(q, n)]), L2 = [['Bougie', pts(b.h - b.l)], ...(Number.isFinite(d) ? [[d >= 0 ? 'Au-dessus du prix' : 'Sous le prix', pts(Math.abs(d))]] : [])]; /* ce qu'il lit : la taille de la bougie, et la distance entre l'endroit visé et le prix */
  x.font = '12px system-ui,sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle';
  const wd = L => L.reduce((a, [k, q]) => a + x.measureText(k + ' ' + q).width + 12, 8), full = wd(D1(dg)) <= cvPW() - 12; L1 = D1(full ? dg : g); /* petit écran : une décimale de moins plutôt qu'un chiffre coupé */ const w = Math.min(cvPW() - 12, Math.max(wd(L1), wd(L2) + 20)), mi = MI.el && MI.el.classList.contains('on') && !MI.el.classList.contains('hide') ? MI.el.offsetTop + MI.el.offsetHeight : 0, top = mi ? mi + 6 : 6, y0 = cy > top - 14 && cy < top + 78 ? cvPH() - 136 : top; /* sous la petite vue si elle est ouverte ; en bas (au-dessus de « Mesurer d'ici ») si le réticule passe là */
  x.fillStyle = 'rgba(17,28,45,.94)'; cvRR(x, 6, y0, w, 46, 10); x.fill();
  [L1, L2].forEach((L, n) => { let xx = 14; const yy = y0 + 14 + n * 19; for (const [k, q] of L) { x.fillStyle = CV_COL.axis; x.fillText(k, xx, yy); xx += x.measureText(k + ' ').width; x.fillStyle = CV_COL.txt; x.fillText(q, xx, yy); xx += x.measureText(q).width + 12; } });
  x.strokeStyle = CV_COL.axis; x.lineWidth = 1.6; x.lineCap = 'round'; x.beginPath(); const cx = w - 8, yy = y0 + 33; x.moveTo(cx - 4, yy - 4); x.lineTo(cx + 4, yy + 4); x.moveTo(cx + 4, yy - 4); x.lineTo(cx - 4, yy + 4); x.stroke(); x.lineCap = 'butt';
}

/* ---------- gestes ---------- */
function cvGestures(cv) {
  const P = new Map(); let pinch = null, lp = null, cross0 = null, held = false, moved = false, lastX = 0, lastY = 0, lastT = 0, start = null, axis = false, zoomed = false, tapW = null, dbl = false, quiet = false;
  const wait1 = ax => { clearTimeout(tapW); tapW = setTimeout(() => { tapW = null; if (ax || !CV.on || CV.tool || PHO.mode || (typeof OR !== 'undefined' && OR.sheet)) return; navigator.vibrate?.(6); cvFull(!CV.full); }, 240); }; /* on attend un éventuel 2ᵉ toucher (retour au présent) */
  const PHs = () => Math.max(1, cvPH() - 16);
  const ymNow = () => CV.ym ? { ...CV.ym } : CV.yAuto ? { mid: (CV.yAuto.lo + CV.yAuto.hi) / 2, span: CV.yAuto.hi - CV.yAuto.lo } : null;
  const spanOk = v => Math.max(10 ** -cvDig() * 4, Math.min(1e9, v));
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); P.set(e.pointerId, pt(e)); if (P.size > 1) CV.vel = 0;
    if (P.size === 1) {
      dbl = !!tapW && !!start && Math.hypot(pt(e).x - start.x, pt(e).y - start.y) < 44; clearTimeout(tapW); tapW = null; /* deux touchers à deux endroits = deux touchers simples */ quiet = !!CV.vel || !!CV.instOpen0; CV.instOpen0 = false; /* arrêter l'élan ou refermer la liste des instruments : ce toucher ne fait que ça */
      CV.vel = 0;
      const p = pt(e); start = p; moved = false; lastX = p.x; lastY = p.y; lastT = performance.now(); CV.drag = true;
      axis = p.x > cvPW(); /* sur l'échelle de prix : glisser verticalement = écraser / étirer */
      clearTimeout(lp); held = false; cross0 = CV.cross ? { ...CV.cross } : null; if (!axis && !CV.cross) lp = setTimeout(() => { if (!moved && P.size === 1) { CV.cross = { ...p }; cross0 = { ...p }; held = true; navigator.vibrate?.(10); cvDirty(); } }, 380);
    } else if (P.size === 2) {
      dbl = false; clearTimeout(lp); const [a, b] = [...P.values()];
      pinch = { dx: Math.abs(a.x - b.x), dy: Math.abs(a.y - b.y), d: Math.hypot(a.x - b.x, a.y - b.y) || 1, bw: CV.bw, mid: (a.x + b.x) / 2, midY: (a.y + b.y) / 2, ym: ymNow() };
      pinch.idx = cvIdx(pinch.mid); axis = false;
      if (pinch.ym) { const hi0 = pinch.ym.mid + pinch.ym.span / 2; pinch.p0 = hi0 - (pinch.midY - 8) / PHs() * pinch.ym.span; }
    }
  });
  cv.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId)) return;
    const p = pt(e); P.set(e.pointerId, p);
    if (P.size === 2 && pinch) {
      const [a, b] = [...P.values()], dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
      /* pincé horizontal : largeur des bougies ; pincé vertical : échelle de prix ; en diagonale : les deux */
      const H = pinch.dx >= 40, V = pinch.dy >= 40 && pinch.ym;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; /* l'endroit pincé reste entre les doigts, même s'ils se déplacent */
      if (H || !V) {
        const r = H ? Math.max(dx, 1) / pinch.dx : (Math.hypot(a.x - b.x, a.y - b.y) || 1) / pinch.d;
        CV.bw = Math.max(1.2, Math.min(48, pinch.bw * r)); zoomed = true;
        CV.off = (CV.bars.length - 1 - pinch.idx) - (cvPW() - mx) / CV.bw + cvRm();
      }
      if (V) {
        const span = spanOk(pinch.ym.span * pinch.dy / Math.max(dy, 8)), hi = pinch.p0 + (my - 8) / PHs() * span;
        CV.ym = { mid: hi - span / 2, span };
      }
      cvClamp(); cvDirty(); return;
    }
    if (P.size !== 1) return;
    if (Math.hypot(p.x - start.x, p.y - start.y) > 6) { moved = true; clearTimeout(lp); roClose(); }
    if (CV.cross && cross0 && !axis) { if (moved) CV.cross = { x: Math.max(0, Math.min(cvPW(), cross0.x + p.x - start.x)), y: Math.max(0, Math.min(cvPH(), cross0.y + p.y - start.y)) }; cvDirty(); return; } /* le doigt pousse le réticule de n'importe où : il ne cache plus la bougie qu'on lit */
    if (!moved) return;
    const now = performance.now(), dx = p.x - lastX, dy = p.y - lastY;
    if (axis) { const y0 = ymNow(); if (y0) CV.ym = { mid: y0.mid, span: spanOk(y0.span * Math.exp(dy * 0.006)) }; lastX = p.x; lastY = p.y; lastT = now; cvDirty(); return; }
    /* échelle automatique : un geste nettement vertical (> 12 px, plus vertical qu'horizontal) la fige là où elle est, puis le doigt la déplace.
       Un défilement horizontal un peu tremblé ne la touche pas. « Auto » ou double toucher : retour à l'échelle automatique. */
    if (!CV.ym && Math.abs(p.y - start.y) > 12 && Math.abs(p.y - start.y) > 0.8 * Math.abs(p.x - start.x)) { const y0 = ymNow(); if (y0) CV.ym = y0; }
    if (CV.ym) CV.ym = { ...CV.ym, mid: CV.ym.mid + dy * CV.ym.span / PHs() }; /* échelle réglée : le doigt déplace aussi en hauteur */
    lastY = p.y;
    CV.off += dx / CV.bw; cvClamp();
    const dt = Math.max(8, now - lastT), vmax = 1.5 / CV.bw; /* élan plafonné : pas de saut d'un coup dans le passé */
    CV.vel = Math.max(-vmax, Math.min(vmax, 0.8 * (dx / CV.bw / dt) + 0.2 * CV.vel));
    lastX = p.x; lastT = now; cvDirty();
  });
  /* un doigt qui commençait un trait et un 2ᵉ qui arrive : c'était un pincé (cvDrInit) */
  CV.join = (id, q) => { P.set(id, q); start = q; lastX = q.x; lastY = q.y; lastT = performance.now(); moved = true; dbl = false; quiet = false; axis = false; CV.drag = true; };
  const end = e => {
    if (!P.has(e.pointerId)) return;
    P.delete(e.pointerId); clearTimeout(lp);
    if (P.size === 1) { const q = [...P.values()][0]; start = q; lastX = q.x; lastY = q.y; lastT = performance.now(); moved = true; pinch = null; return; }
    if (P.size) return;
    CV.drag = false; if (zoomed) cvZoomKeep(); zoomed = false; pinch = null; const onAx = axis, cut = e.type === 'pointercancel';
    if (performance.now() - lastT > 80 || axis) CV.vel = 0;
    axis = false;
    if (!moved && !cut) {
      if (CV.full && !CV.cross && !dbl) { if (start && !CV.sc && roTap(start.x, start.y)) return; if (!quiet) wait1(); else cvDirty(); return; } /* en grand : sur un trait, sa roue, même si le graphique glissait encore (28/12 : l'élan le choisissait sans l'ouvrir) ; dans le vide, tout revient */
      if (CV.cross && !held && (WT.on || ordPicking())) CV.cross = null; /* un doigt posé trop longtemps en visant ouvre le réticule : le toucher suivant pose le niveau, il ne sert plus seulement à le fermer (29/12) */
      if (!CV.cross && start && (mlTap(start.x, start.y) || idTap(start.x, start.y))) { cvDirty(); return; } /* une de tes idées, ou ce que tu veux surveiller */
      if (!CV.cross && start && typeof ordChartTap === 'function' && ordChartTap(start.x, start.y)) { cvDirty(); return; } /* placement SL / TP / entrée du ticket */
      if (!CV.cross && start && !(dbl && CV.full) && cvDrTap(start.x, start.y)) { cvDirty(); return; }
      if (CV.cross) { if (!held) CV.cross = null; } /* appui long : il reste au lever, un toucher le ferme */
      else if (dbl) { CV.off = 0; CV.bw = cvBwFor(CV.ut); CV.vel = 0; CV.cross = null; CV.ym = null; }
      else if (!quiet && start) wait1(onAx); /* sur l'échelle des prix : seulement le double toucher */
    }
    cvDirty();
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const mx = pt(e).x, idx = cvIdx(mx);
    CV.bw = Math.max(1.2, Math.min(48, CV.bw * (e.deltaY < 0 ? 1.12 : 1 / 1.12))); cvZoomKeep();
    CV.off = (CV.bars.length - 1 - idx) - (cvPW() - mx) / CV.bw + cvRm(); cvClamp(); cvDirty();
  }, { passive: false });
}

/* ==========================================================================
   TRAITS MAGNÉTIQUES : horizontale, oblique, canal, triangle
   Un trait s'aimante au plus proche des haut / bas / ouverture / clôture de la bougie sous le doigt
   (petite vibration à chaque accroche, loupe au-dessus du doigt). Enregistrés par instrument,
   visibles sur toutes les UT, couleur = UT où ils ont été tracés. Inclus dans la sauvegarde JSON.
   ========================================================================== */
/* Une UT = UNE teinte qu'on peut nommer, mate (ni claire ni vive) : or, violet, cuivre, turquoise, rose, gris. L'épaisseur dit la grandeur. Tirets et points ne disent plus l'UT mais l'état du trait (69-etats.js) ; il peut toujours les choisir lui-même.
   Trois essais ratés avant : vives (23/12), claires (ivoire, 23/12), puis éteintes mais toutes pareilles (24/12, écart entre UT voisines de 5 contre 12 à 23 ici).
   Règle : l'écart le plus fort va aux UT VOISINES, celles qu'on voit ensemble (W1 / D1, D1 / H3, H3 / H1) ; donc surtout pas un dégradé. Loin du vert, du rouge, du bleu d'entrée et de l'orange. */
const CV_DCOL = { W1: '#b29955', D1: '#7c74c2', '4H': '#94446c', M10: '#448444', M2: '#8ca4d4', H3: '#b26c44', H1: '#49939c', M15: '#be6993', M5: '#66696e' };
const CV_UTW = { W1: 2.4, D1: 2, '4H': 1.8, M10: 1.2, M2: 1, H3: 1.6, H1: 1.45, M15: 1.3, M5: 1.1 }, CV_UTD = {};
const cvMix = (c, to, k) => { const a = parseInt(String(c).slice(1), 16), b = parseInt(to.slice(1), 16), m = h => Math.round((a >> h & 255) * (1 - k) + (b >> h & 255) * k); return '#' + (1 << 24 | m(16) << 16 | m(8) << 8 | m(0)).toString(16).slice(1); };
const CV_MAG = 30; /* distance d'accroche en pixels */
/* style d'un trait : col absent = couleur automatique de l'UT ; w 1 fin … 5 très épais, dash = pointillé (true) ou plein (false) ; absents = ceux de l'UT ; « Auto » remet les trois ; lock = verrouillé (ne bouge plus) */
const CV_GREY = ['#ffffff', '#d4d8de', '#a9b0ba', '#7f8793', '#5b626d', '#3f454e']; /* du blanc au gris foncé (encore lisible sur fond noir) */
const CV_PAL = ['#e5d994', '#e6c27e', '#df9d6f', '#d57573', '#dc9cb1', '#a381c2', '#729bcf', '#7cc5d2', '#75b68c', '#bad291', '#ac8261']; /* mêmes teintes qu'avant, adoucies */
const CV_SOFT = {'#fde047': '#e5d994', '#fbbf24': '#e6c27e', '#f97316': '#df9d6f', '#ef4444': '#d57573', '#f472b6': '#dc9cb1', '#a855f7': '#a381c2', '#3b82f6': '#729bcf', '#22d3ee': '#7cc5d2', '#22c55e': '#75b68c', '#a3e635': '#bad291', '#c08457': '#ac8261'}; /* tes traits déjà colorés à la main suivent */
const CV_ZONE = 'rgba(158,168,184,.17)'; /* intérieur d'un canal ou d'un triangle : gris léger, dessiné SOUS les bougies */
const CV_W = { 1: 1, 2: 1.5, 3: 2.3, 4: 3.4, 5: 4.8 }; /* affinées le 25/12 (« trop gros ») : un choix fait avant garde son rang, il est juste plus fin */
const CV_WMAX = 5;
/* SES réglages par UT (24/12, « il faudra que je le fasse à la main ») : settings.utSty[UT] = { col, w, dash, fill }, donc dans la sauvegarde. Ordre : le trait, puis son UT, puis le départ ci-dessus. */
const cvUs = () => CV.us || settings.utSty || {}, cvS = u => cvUs()[u] || {};
const CV_DOT = [2.5, 3.5], cvDshOf = v => v === 'p' ? CV_DOT : v ? [8, 6] : [];
const cvCol = d => CV_SOFT[d.col] || d.col || cvS(d.ut).col || CV_DCOL[d.ut] || '#cbd5e1';
const cvWd = d => d.w ? CV_W[d.w] || CV_W[2] : d.type === 'arr' ? CV_W[2] : CV_W[cvS(d.ut).w] || CV_UTW[d.ut] || CV_W[2];
const cvDsh = d => d.dash !== undefined ? cvDshOf(d.dash) : d.type === 'arr' ? [] : cvS(d.ut).dash !== undefined ? cvDshOf(cvS(d.ut).dash) : CV_UTD[d.ut] || [];
const cvFill = d => d.fill !== undefined ? !!d.fill : !!cvS(d.ut).fill; /* intérieur VIDE au départ : plusieurs figures remplies l'une sur l'autre = fouillis (24/12) */
/* nuances d'une teinte, de la plus sombre à la plus claire ; le gris a les siennes. Une couleur choisie retrouve sa teinte et sa nuance par `CV_NU`. */
const cvNus = b => b === CV_GREY[0] ? CV_GREY.slice().reverse() : [.6, .45, .3, .15, 0].map(k => cvMix(b, '#000000', k));
function cvUsSet(u, patch) { const all = { ...cvUs() }; if (patch) all[u] = { ...all[u], ...patch }; else delete all[u]; cvUsPut(all); }
function cvUsPut(all) { CV.us = all; patchSettings(() => ({ utSty: all })).then(() => { if (CV.us === all) CV.us = null; }).catch(() => toast('Style non enregistré (stockage).', true)); }
const cvLabC = d => cvMix(cvCol(d), '#ffffff', .28); /* le nom de l'UT sur son trait : un peu éclairci pour se lire */
const cvTagC = c => [cvMix(c, CV_COL.bg, .62), cvMix(c, '#ffffff', .55)]; /* prix d'un trait sur l'échelle : fond sombre, chiffres teintés. Les pavés pleins restent au dernier prix et aux ordres */
/* flèche : deux points libres (sans aimant), pointe sur B */
const cvFree = (px, py) => ({ t: cvTIdx(cvIdx(px)), p: cvPy(py), mag: false, key: '' });
const cvPick = (type, px, py) => type === 'arr' ? cvFree(px, py) : cvSnap(px, py);
/* icônes au trait du graphique et des ordres (même dessin que les autres écrans) */
const CV_I = {
  note: '<path d="M4 5h16v11H11l-4 4v-4H4z"/><path d="M8 9h8M8 12.300h5"/>',
  box: '<path d="M4 9.500h16V19a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19z"/><path d="M4 9.500 6.500 4h11L20 9.500M9.500 13.500h5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', up: '<path d="M12 15V4M7.500 8.500 12 4l4.500 4.500"/><path d="M5 14v5h14v-5"/>', down: '<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500"/><path d="M5 14v5h14v-5"/>', chev: '<path d="m6.500 9.500 5.500 5.500 5.500-5.500"/>', bolt: '<path d="M13 2.500 5.500 13.500H12l-1 8L18.500 10.500H12z"/>',
  fit: '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>', aim: '<circle cx="12" cy="12" r="6.500"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M9 12h6M9 16h4"/>', warn: '<path d="M12 4 2.500 20h19z"/><path d="M12 10v5M12 17.500v.2"/>', cloud: '<path d="M7 18.500a4.500 4.500 0 0 1-.5-9 6 6 0 0 1 11.400 1.500A3.800 3.800 0 0 1 17.500 18.500z"/>',
  phone: '<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18.500h2"/>', lock: '<rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>', unlock: '<rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 7.500-2"/>',
  steps: '<path d="M3 19h5v-5h5V9h5V4h3"/>', edit: '<path d="M7 4v16M17 4v16"/><circle cx="7" cy="9" r="2.500"/><circle cx="17" cy="15" r="2.500"/>', chart: '<path d="M7 3v3M7 16v5M17 3v5M17 17v4"/><rect x="4.500" y="6" width="5" height="10" rx="1"/><rect x="14.500" y="8" width="5" height="9" rx="1"/>',
  half: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17"/><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor"/>', ok: '<path d="m5 12.500 5 5L19.500 7"/>', wait: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  cut: '<path d="M3 4.500 15.500 9.500M3 19.500l12.500-5"/><path d="M15.500 5v14"/>', tip: '<path d="M3.500 5 20.500 12 3.500 19"/>',
  len: '<path d="M4 20 20 4"/><path d="M4 14v6h6M14 4h6v6"/>', inf: '<path d="M12 12c-2-3-3.500-4-5.500-4a4 4 0 0 0 0 8c2 0 3.500-1 5.500-4s3.500-4 5.500-4a4 4 0 0 1 0 8c-2 0-3.500-1-5.500-4z"/>', dup: '<rect x="8.500" y="8.500" width="12" height="12" rx="2.500"/><path d="M15.500 5.500v-.5a1.500 1.500 0 0 0-1.500-1.500H5A1.500 1.500 0 0 0 3.500 5v9A1.500 1.500 0 0 0 5 15.500h.5"/>',
  mid: '<path d="M4 13 17 4M7 20 20 11"/><path d="M5.500 16.500 18.500 7.500" stroke-dasharray="2 3"/>', inv: '<path d="M7 20V4M3.500 7.500 7 4l3.500 3.500M17 4v16M13.500 16.500 17 20l3.500-3.500"/>', sty: '<path d="M12 3s6.500 6.500 6.500 11a6.500 6.500 0 0 1-13 0C5.500 9.500 12 3 12 3z"/>', ends: '<path d="M7 17 17 7"/><circle cx="5" cy="19" r="2.500"/><circle cx="19" cy="5" r="2.500"/>',
  del: '<path d="M4.500 6.500h15M9 6.500V4h6v2.500M6.500 6.500l1 14h9l1-14M10 10.500v6M14 10.500v6"/>', pen: '<path d="M4 20l1-4.500L16.500 4 20 7.500 8.500 19z"/>', scale: '<path d="M12 4v16M7.500 20h9M5 7h14M5 7l-2.500 6.500a2.700 2.700 0 0 0 5 0zM19 7l-2.500 6.500a2.700 2.700 0 0 0 5 0z"/>',
  touch: '<path d="M3 17.500h18"/><path d="M5 5l7 11 7-11"/>', brk: '<path d="M3 10h7M14 10h7"/><path d="M5 20 18 4M13 4h5.200v5"/>', back: '<path d="M3 13h18"/><path d="M4 20 10 6l4 6.500L19 4"/>', flag: '<path d="M6 21V4h11l-2.500 4L17 12H6"/>'
};
const cvIc = k => `<svg class="ci" viewBox="0 0 24 24" aria-hidden="true">${CV_I[k] || ''}</svg>`;
const CV_ICO = {
  arr: '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M5 19L18 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M10 5.5h8.5V14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  h: '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M3 12h18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/></svg>',
  seg: '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 19L20 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="7" cy="16.4" r="2.4" fill="currentColor"/><circle cx="15.5" cy="9" r="2.4" fill="currentColor"/></svg>',
  chan: '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M3 13L18 4L21 11L6 20Z" fill="currentColor" opacity=".32"/><path d="M3 13L18 4M6 20L21 11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  txt: '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 5h16v11H11l-4 4v-4H4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M8 9h8M8 12.300h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  tri: '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 4L21 12L4 20Z" fill="currentColor" opacity=".32"/><path d="M4 4L21 12L4 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
CV.drAll = null; CV.drUp = {}; CV.drDel = {}; CV.drJ = null; CV.tool = null; CV.sel = null; CV.selEdge = 0; CV.endMode = false; CV.ed = null; CV.pendA = null; CV.triS = null; CV.yMap = null;

/* ---------- canal et triangle ----------
   Canal (« chan ») : une ligne A→B + une parallèle à `dp` points (posée seule sur l'extrême opposé, réglable par la poignée ⇕).
   Triangle (« tri ») : deux côtés A→B et C→D, prolongés jusqu'à leur pointe (sans pointe à droite : ils s'arrêtent à leur dernier point).
   Chaque bord est une ligne comme les autres (`cvEdges` → objets « seg », id « <trait>#0 » et « #1 ») : passages, entrée, stop et objectif marchent dessus. */
const cvIsLine = d => !!d && (d.type === 'h' || d.type === 'seg');
const cvIsZone = d => !!d && (d.type === 'chan' || d.type === 'tri');
const cvPts = d => ['a', 'b', 'c', 'd'].filter(k => d[k]);
const cvOrd = (p, q) => p.t <= q.t ? [p, q] : [q, p];
const cvEdC = new Map();
function cvEdges(d, inst = CV.inst) {
  if (cvIsLine(d)) return [d];
  if (cvIsBox(d)) return bxEdges(d); /* zone : ses deux bords, deux horizontales (79-zone.js) */
  if (!cvIsZone(d)) return [];
  const key = JSON.stringify([inst, d.type, d.a, d.b, d.c, d.d, d.dp, d.ka, d.kb, d.ext, d.tol, d.pass, d.col, d.w, d.dash, d.lock, d.ut, d.t1, d.fw, d.st === 'a', !!(typeof lnSym === 'function' && (lnSym(inst) || {}).sched)]);
  const C = cvEdC.get(d.id); if (C && C.key === key) return C.E;
  const st = { type: 'seg', ut: d.ut, tol: d.tol, pass: d.pass, col: d.col, w: d.w, dash: d.dash, lock: d.lock, par: d.id, fw: svOn(d) ? 1 : 0 };
  let E;
  if (d.type === 'chan') {
    const x = { ...st, ka: d.ka, kb: d.kb, ext: cvExt(d) }, up = d.dp > 0;
    E = [{ ...x, id: d.id + '#0', a: d.a, b: d.b, nm: up ? 'canal bas' : 'canal haut' }, { ...x, id: d.id + '#1', a: { ...d.a, p: d.a.p + d.dp }, b: { ...d.b, p: d.b.p + d.dp }, nm: up ? 'canal haut' : 'canal bas' }];
  } else {
    const [a, b] = cvOrd(d.a, d.b); E = [{ ...st, id: d.id + '#0', a, b, ka: 0, kb: 1, ext: d.ext || 0, nm: 'triangle' }];
    if (d.c && d.d) {
      const [c, q] = cvOrd(d.c, d.d), om = (t0, t1) => typeof lnOpenMs === 'function' ? lnOpenMs(t0, t1, inst) : t1 - t0;
      /* pointe : croisement des deux côtés en temps de cotation (même prix sur toutes les UT) */
      const x2 = om(a.t, b.t), x3 = om(a.t, c.t), dc = om(c.t, q.t), m1 = (b.p - a.p) / x2, m2 = (q.p - c.p) / dc, X = (c.p - m2 * x3 - a.p) / (m1 - m2), k1 = X / x2, k2 = (X - x3) / dc;
      const tip = Number.isFinite(X) && X > Math.max(0, x3) && k1 < 40 && k2 < 40, hi0 = (a.p + b.p) > (c.p + q.p);
      if (tip) { E[0].kb = Math.max(1, k1); E[0].ext = 0; }
      /* BISEAU : les deux bords penchent franchement du même côté (28/12, 9 h 54 : « il y a un biseau, pas de triangle »). Un bord presque plat, ou deux bords opposés = triangle. Même règle que le second regard (42) */
      const T = Math.max(x2, x3 + dc) - Math.min(0, x3), t0 = Math.max(0, x3), flat = .2 * Math.abs(a.p + m1 * t0 - c.p - m2 * (t0 - x3)), fig = m1 * m2 > 0 && Math.min(Math.abs(m1), Math.abs(m2)) * T > flat ? 'biseau' : 'triangle';
      E.fig = fig; E[0].nm = fig + (hi0 ? ' haut' : ' bas');
      E.push({ ...st, id: d.id + '#1', a: c, b: q, ka: 0, kb: tip ? Math.max(1, k2) : 1, ext: tip ? 0 : d.ext || 0, nm: fig + (hi0 ? ' bas' : ' haut') });
      E.tip = tip; if (tip) E.forEach(l => { l.tip = 1; });
    }
    if (d.t1 && d.st !== 'a') for (const l of E) l.tv = d.t1; /* raccourci : le dessin s'arrête là, le bord garde son prix jusqu'à la pointe */
  }
  if (cvEdC.size > 200) cvEdC.clear();
  cvEdC.set(d.id, { key, E }); return E;
}
/* BISEAU OU TRIANGLE RACCOURCI (29/12, sa demande : « raccourcir le biseau… paramétrable ») : `d.t1` = jusqu'où il est DESSINÉ, le même instant pour ses deux bords. Comme le `t1` d'une horizontale : ni les prix, ni un ordre, ni le robot, ni la Confrontation ne le voient.
   Un ordre s'en sert, ou il est en « Ancien » : montré en entier. Rend l'heure de la coupe, 0 = entier. */
const cvCut = l => l && l.tv && !vtBound().has(l.par) ? (l.fw && CV.bars.length ? Math.max(l.tv, svT()) : l.tv) : 0; /* il suit le prix (84) : la coupe avance, jamais au-delà de la pointe */
/* bornes de la coupe, en position : juste après le départ du second bord … la pointe (sans pointe : son dernier point) */
function cvTriLim(d) { const E = cvEdges(d), X = l => { const a = cvIdxT(l.a.t); return a + (cvIdxT(l.b.t) - a) * Math.max(1, l.kb || 1); }; return [Math.max(...E.map(l => cvIdxT(l.a.t))) + 2, Math.max(...E.map(X))]; }
/* premier toucher sur « Raccourcir » : coupé juste après la dernière bougie, là où les deux bords sont à l'écran */
function cvTriCut(d) {
  const [lo, hi] = cvTriLim(d), E = cvEdges(d), u = $('cvSelU'), top = u && u.offsetHeight ? u.getBoundingClientRect().top - CV.cv.getBoundingClientRect().top : 1e9, bot = Math.min(cvPH(), top) - 18;
  const y = (l, i) => { const a = cvIdxT(l.a.t); return cvYp(l.a.p + (l.b.p - l.a.p) * (i - a) / ((cvIdxT(l.b.t) - a) || 1)); }, max = Math.max(lo, Math.min(CV.bars.length + 7, cvIdx(cvPW() - 24), lo + (hi - lo) * .8));
  for (let i = max; i >= lo; i--) if (E.every(l => y(l, i) > 18 && y(l, i) < bot)) return cvTIdx(i);
  return cvTIdx(max);
}
/* le nom d'une figure : canal, triangle ou biseau ('' pour un simple trait) */
const cvFig = (d, inst) => d.type === 'chan' ? 'canal' : d.type === 'box' ? 'zone' : d.type === 'tri' ? cvEdges(d, inst).fig || 'triangle' : '';
/* la ligne utilisable pour trader : le trait lui-même, ou le bord touché d'un canal / triangle */
const cvLineOf = (d, n) => { const E = cvEdges(d); return E[n] || E[0] || null; };
/* points remis dans l'ordre du temps : « prolonger » va toujours vers la droite */
function cvNorm(d) { if (d.type === 'tri' && d.t1 && d.c && d.t1 <= Math.max(Math.min(d.a.t, d.b.t), Math.min(d.c.t, d.d.t))) delete d.t1; /* un rond tiré au-delà de la coupe */ if ((d.type === 'seg' || d.type === 'chan') && d.a.t > d.b.t) { const a = d.a, ka = d.ka, kb = d.kb; d.a = d.b; d.b = a; if (ka < 0 || kb > 1) { d.ka = Math.min(0, 1 - Math.max(1, Number(kb) || 1)); d.kb = Math.max(1, 1 - Math.min(0, Number(ka) || 0)); } } return d; }
/* largeur du canal proposée : la parallèle passe par l'extrême le plus éloigné entre les deux points */
function cvChanFit(d) {
  const B = CV.bars, ia = cvIdxT(d.a.t), ib = cvIdxT(d.b.t), m = CV.yMap; let up = 0, dn = 0;
  for (let i = Math.max(0, Math.ceil(Math.min(ia, ib))); i <= Math.min(B.length - 1, Math.floor(Math.max(ia, ib))); i++) { const L = d.a.p + (d.b.p - d.a.p) * (i - ia) / ((ib - ia) || 1); up = Math.max(up, B[i].h - L); dn = Math.max(dn, L - B[i].l); }
  const px = (m.hi - m.lo) / (cvPH() - 16), v = up >= dn ? up : -dn;
  return Math.abs(v) >= 14 * px ? v : 60 * px * (v < 0 ? -1 : 1);
}
/* prix de la ligne de base du canal à l'abscisse x (écran) */
const cvBaseP = (d, px) => { const ax = cvX(cvIdxT(d.a.t)), bx = cvX(cvIdxT(d.b.t)); return d.a.p + (d.b.p - d.a.p) * (px - ax) / ((bx - ax) || 1); };
const cvWKnob = d => { const ax = cvX(cvIdxT(d.a.t)), bx = cvX(cvIdxT(d.b.t)); return [(ax + bx) / 2, cvYp((d.a.p + d.b.p) / 2 + d.dp)]; };

async function cvDrLoad() {
  if (CV.drAll || Date.now() - (CV.drErr || 0) < 3000) return;
  try { const r = (await dbGet('meta', 'cvDraws')) || {}; if (CV.drAll) return; CV.drUp = r.up || {}; CV.drDel = r.del || {}; CV.drAll = r.byInst || {}; for (const L of Object.values(CV.drAll)) for (const d of L || []) if (d && d.type === 'h' && d.src === 'sr' && !d.t1 && !d.inf) d.t1 = Math.max(toTs(d.at) || 0, d.a.t) + 8 * cvPer(d.ut); /* zones gardées avant le 23/12 au soir : bornées elles aussi */ CV.drJ = cvDrPhoto(CV.drAll); CV.drErr = 0; } catch { CV.drAll = null; CV.drErr = Date.now(); } /* lecture ratée : rien n'est affiché, et surtout rien n'est réécrit par-dessus (avant le 25/12, le trait suivant effaçait tous les autres) */
  cvDirty();
}
/* chaque trait garde l'heure de son dernier changement, chaque effacement laisse une trace (60-traces.js : deux appareils se mettent d'accord trait par trait).
   Rangé à côté des traits (`up`, `del`), jamais dedans : rien de ce qui compare une ligne (ordres, robot) ne voit la différence. */
const cvDrPhoto = by => { const M = new Map(); for (const [i, L] of Object.entries(by || {})) for (const d of L || []) if (d && d.id) M.set(d.id, [JSON.stringify(d), i]); return M; };
function cvDrMark() {
  const now = Date.now(), J = cvDrPhoto(CV.drAll), O = CV.drJ || J; CV.drUp = CV.drUp || {}; CV.drDel = CV.drDel || {};
  for (const [id, [j]] of J) { const o = O.get(id); if (!o || o[0] !== j) CV.drUp[id] = now; delete CV.drDel[id]; }
  for (const [id, [, i]] of O) if (!J.has(id)) { CV.drDel[id] = [now, i]; delete CV.drUp[id]; }
  for (const id of Object.keys(CV.drDel)) if (now - CV.drDel[id][0] > 180 * 864e5) delete CV.drDel[id]; CV.drJ = J;
}
function cvDrSave() { if (!CV.drAll) return; cvDrMark(); dbPut('meta', { id: 'cvDraws', byInst: CV.drAll, up: CV.drUp, del: CV.drDel }).catch(() => toast('Trait non enregistré (stockage).', true)); }
const cvDrList = () => { const L = (CV.drAll && CV.drAll[CV.inst]) || []; return CV.shotT ? L.filter(d => !d.at || Date.parse(d.at) <= CV.shotT) : L; }; /* photo d'un moment passé : seulement les traits qui existaient */
/* tes traits d'une UT se voient sur cette UT et les plus petites, jamais sur les plus grandes (sa demande du 23/12, 18 h 45).
   Exception : un trait dont dépend un ordre (armé, ou stop / objectif qui le suit, ou choisi dans le ticket) reste visible partout. */
function cvBound() {
  const S = new Set(), add = k => { if (k && k.did) S.add(String(k.did).split('#')[0]); }, up = x => String(x || '').toUpperCase(), here = up(CV.inst);
  if (typeof CT !== 'undefined' && CT) for (const s of Object.values(CT.orLines || {})) if (typeof lnActive === 'function' && lnActive(s) && up(s.inst) === here) { add(s); if (s.lk) { add(s.lk.sl); add(s.lk.tp); } }
  if (typeof folOf === 'function' && typeof OR !== 'undefined') for (const o of [...Object.values(OR.pos || {}), ...Object.values(OR.ord || {})]) { const F = folOf(o); if (F && F.f) { add(F.f.sl); add(F.f.tp); add(F.s.ln); } }
  if (typeof OR !== 'undefined' && OR.sheet && typeof OT !== 'undefined' && OT) { add(OT.ln); if (OT.lk) { add(OT.lk.sl); add(OT.lk.tp); } }
  return S;
}
/* `raw` = aussi les anciens en veille. Brouillon, ancien, rangé : 69-etats.js. */
function cvDrVis(raw) { const r = CV_UTS.indexOf(CV.ut), L = cvDrList(), st = L.some(d => d.st); if (!st && L.every(d => vsI(d) <= r)) return L; const K = cvBound(), Q = st ? vtBound() : null; return L.filter(d => K.has(d.id) || (vsI(d) <= r && (!st || vtSee(d, Q, raw)))); }
/* horizontale bornée (`t1` = sa fin) : du premier contact au dernier. Seul le DESSIN est borné : pour un ordre, un passage ou un élément, c'est la même horizontale qu'avant. */
const cvHx = d => { if (!d.t1) return [d.par ? Math.min(cvPW(), cvX(cvIdxT(d.a.t))) : 0, cvPW()]; /* bord d'une zone : à partir de son début */ const a = cvX(cvIdxT(d.a.t)), b = d.st === 'a' ? Math.max(cvPW(), cvX(cvIdxT(d.t1))) : svOn(d) ? Math.max(cvX(cvIdxT(d.t1)), svX()) : cvX(cvIdxT(d.t1)); /* ancien : jusqu'au bord, là où le prix le retrouve */ return a <= b ? [a, b] : [b, a]; };
const cvHEnd = i => cvTIdx(Math.round(i));
function cvDrSet(list) { if (!CV.drAll) { toast('Tes traits ne se lisent pas : celui-ci n’est pas gardé. Je réessaie.', true); cvDrLoad(); return; } const O = CV.drJ; CV.drAll[CV.inst] = list; cvDrSave(); unNote(O, CV.drJ); }

/* ---------- le futur : seulement les heures où l'instrument cote ----------
   Horaires cTrader : intervalles en secondes depuis dimanche 00:00, dans le fuseau de l'instrument.
   Sans horaires : fermé du vendredi 21:00 au dimanche 22:00 UTC, sauf si l'historique a des bougies le samedi (BTC). */
const cvTzF = {}, cvTzC = {};
function cvTzOff(tz, t) { /* décalage du fuseau en ms à l'instant t */
  if (!tz || tz === 'UTC') return 0;
  const k = tz + Math.floor(t / 36e5); if (k in cvTzC) return cvTzC[k];
  let off = 0;
  try {
    const f = cvTzF[tz] || (cvTzF[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
    const q = {}; for (const x of f.formatToParts(new Date(t))) q[x.type] = Number(x.value);
    off = Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute, q.second) - Math.floor(t / 1000) * 1000;
  } catch {}
  return (cvTzC[k] = off);
}
function cvOpen(t, P) { /* la tranche [t, t+P) a-t-elle au moins un moment de cotation ? */
  if (P >= 7 * 864e5) return true;
  const S = CV.sym && CV.sym.sched;
  if (S) {
    const ws = (((Math.floor((t + cvTzOff(CV.sym.tz, t)) / 1000) + 4 * 86400) % 604800) + 604800) % 604800, we = ws + P / 1000;
    return S.some(([a, b]) => (a < we && b > ws) || (a + 604800 < we && b + 604800 > ws)) && !fmShut(t, P);
  }
  if (CV.bars.w24 == null) CV.bars.w24 = CV.bars.some(b => new Date(b.t).getUTCDay() === 6);
  if (CV.bars.w24) return true;
  const e = t + P - 1, d0 = new Date(t), d1 = new Date(e);
  const shut = d => { const w = d.getUTCDay(), h = d.getUTCHours(); return w === 6 || (w === 5 && h >= 21) || (w === 0 && h < 22); };
  return !(shut(d0) && shut(d1) && (e - t) < 2 * 864e5) && !fmShut(t, P);
}
function cvFut(j) { /* heure de la j-ième tranche à venir (0 = dernière bougie) */
  const B = CV.bars, n = B.length, P = cvPer(CV.ut), L = B[n - 1].t, key = CV.inst + CV.ut + L + (CV.sym ? CV.sym.id : '');
  let F = CV.fut; if (!F || F.key !== key) F = CV.fut = Object.assign([L], { key });
  j = Math.min(j, 20000);
  while (F.length <= j) { let t = F[F.length - 1] + P, k = 0; while (!cvOpen(t, P) && k++ < 2000) t += P; F.push(t); }
  return F[j];
}

/* avant la première bougie chargée : compté en temps de COTATION, comme les ordres sur ligne (`lnAt`). Compter les week-ends penchait les traits anciens (jusqu'à 330 points), qui se recalaient quand l'historique arrivait. */
function cvPast() {
  const B = CV.bars, n = B.length, P = cvPer(CV.ut), t0 = B[0].t, k = CV.inst + CV.ut + t0 + (n > 1); let Q = CV.pastC; if (Q && Q.k === k) return Q;
  const w = 7 * 864e5, o = typeof lnOpenMs === 'function' ? lnOpenMs : (a, b) => b - a, m = n > 1 ? o(t0, B[n - 1].t, CV.inst) / (n - 1) : 0;
  Q = CV.pastC = { k, t0, m: m > 0 ? m : P, o: t => o(t, t0, CV.inst), r: w / (o(t0 - w, t0, CV.inst) || w), I: new Map() }; return Q;
}
function cvPastI(t) { const Q = cvPast(); let v = Q.I.get(t); if (v === undefined) { v = -Q.o(t) / Q.m; if (Q.I.size > 500) Q.I.clear(); Q.I.set(t, v); } return v; }
function cvPastT(i) { const Q = cvPast(), need = -i * Q.m; let t = Q.t0 - need * Q.r; for (let g = 0; g < 8; g++) { const e = need - Q.o(t); if (Math.abs(e) < 1e3) break; t -= e; } return t; }
/* temps ↔ position : les traits gardent leur place quelle que soit l'UT */
function cvIdxT(t) {
  const B = CV.bars, n = B.length; if (!n) return 0;
  const P = cvPer(CV.ut);
  if (t <= B[0].t) return t === B[0].t ? 0 : cvPastI(t);
  if (t >= B[n - 1].t) {
    let hiJ = 1; while (hiJ < 20000 && cvFut(hiJ) <= t) hiJ = Math.min(20000, hiJ * 2);
    let j = 0; while (hiJ - j > 1) { const m = (j + hiJ) >> 1; if (cvFut(m) <= t) j = m; else hiJ = m; }
    const a = cvFut(j), b = cvFut(j + 1);
    return n - 1 + j + (t - a) / Math.max(1, b - a);
  }
  let a = 0, b = n - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (B[m].t <= t) a = m; else b = m; }
  return a + (t - B[a].t) / Math.max(1, B[b].t - B[a].t);
}
function cvTIdx(i) {
  const B = CV.bars, n = B.length, P = cvPer(CV.ut);
  if (i <= 0) return i ? cvPastT(i) : B[0].t;
  if (i >= n - 1) { const k = i - (n - 1), j = Math.floor(k), a = cvFut(j); return a + (k - j) * (cvFut(j + 1) - a); }
  const a = Math.floor(i); return B[a].t + (i - a) * (B[a + 1].t - B[a].t);
}
const cvYp = p => { const m = CV.yMap; return 8 + (m.hi - p) / (m.hi - m.lo) * (cvPH() - 16); };
const cvPy = y => { const m = CV.yMap; return m.hi - (y - 8) / (cvPH() - 16) * (m.hi - m.lo); };

/* l'aimant : haut / bas / ouverture / clôture de la bougie la plus proche */
let cvMagKey = '';
function cvSnap(px, py) {
  const B = CV.bars, n = B.length; if (!n || !CV.yMap) return null;
  /* bougies voisines du doigt (le doigt couvre plusieurs bougies fines) : le point le plus proche gagne */
  const c = Math.round(cvIdx(px)), span = Math.max(1, Math.ceil(CV_MAG / CV.bw));
  let best = null;
  for (let i = Math.max(0, c - span); i <= Math.min(n - 1, c + span); i++) {
    const b = B[i], dx = Math.abs(cvX(i) - px);
    for (const [k, v] of [['haut', b.h], ['bas', b.l], ['ouverture', b.o], ['clôture', b.c]]) { const d = Math.hypot(Math.abs(cvYp(v) - py), dx * 0.5); if (!best || d < best.d) best = { k, v, d, b }; }
  }
  const mag = best && best.d <= CV_MAG;
  const r = mag ? { t: best.b.t, p: best.v, mag: true, kind: best.k, key: best.b.t + best.k } : { t: cvTIdx(cvIdx(px)), p: cvPy(py), mag: false, key: '' };
  if (r.key && r.key !== cvMagKey) navigator.vibrate?.(8);
  cvMagKey = r.key; return r;
}

/* une oblique = deux points d'ancrage A et B (ils fixent la ligne : angle et position) + sa longueur :
   ka ≤ 0 et kb ≥ 1 disent jusqu'où elle va de chaque côté, en multiples de A→B. Déplacer A ou B fait suivre toute la ligne.
   ext : 0 segment, 1 infini côté B, 2 infini des deux côtés. Les anciennes obliques (sans ext) étaient prolongées à droite. */
const cvExt = d => d.ext === undefined ? 1 : d.ext;
/* oblique, canal ou figure sans pointe dont un ordre (ou le ticket) se sert : dessiné jusqu'au bout, comme l'ordre le lit (`lnLong`, 25) */
const cvLong = d => { if (d.type !== 'seg' || d.tip || cvExt(d) >= 1 || !d.id) return false; const n = performance.now(), C = CV.bdC; const S = C && n - C.at < 30 && C.i === CV.inst ? C.S : (CV.bdC = { at: n, i: CV.inst, S: vtBound() }).S; return S.has(d.par || d.id); };
function cvSegPx(d) {
  const PW = cvPW(), ax = cvX(cvIdxT(d.a.t)), ay = cvYp(d.a.p), bx = cvX(cvIdxT(d.b.t)), by = cvYp(d.b.p), dx = bx - ax, dy = by - ay, e = cvLong(d) ? 1 : cvExt(d);
  const ka = Math.min(0, Number(d.ka) || 0), kb = Math.max(1, Number(d.kb) || 1);
  const far = k => [ax + dx * k, ay + dy * k];
  const e0 = far(ka), e1 = far(kb);
  let s0 = e0, s1 = e1;
  if (e < 1 && dx > .5 && !d.tip && svOn(d)) { const k = (svX() - ax) / dx; if (k > kb) { s1 = far(k); if (e < 1) return { ax, ay, bx, by, s0, s1, e0, e1: s1, ka, kb: k }; } } /* il suit le prix (84) : le bout carré est là où le trait s'arrête à l'écran */
  if (Math.abs(dx) > 0.5) {
    const kR = ((dx > 0 ? PW + 50 : -50) - ax) / dx, kL = ((dx > 0 ? -50 : PW + 50) - ax) / dx;
    if (e >= 1 && kR > kb) s1 = far(kR);
    if (e === 2 && kL < ka) s0 = far(kL);
  } else if (e >= 1) { const H = cvPH() + 50; s1 = [ax, dy >= 0 ? H : -50]; if (e === 2) s0 = [ax, dy >= 0 ? -50 : H]; }
  const cut = d.tv && dx > 0.5 && cvCut(d); if (cut) { const k = Math.max(0, (cvX(cvIdxT(cut)) - ax) / dx); if (k < kb || e >= 1) return { ax, ay, bx, by, s0, s1: far(k), e0, e1: far(k), ka, kb }; }
  return { ax, ay, bx, by, s0, s1, e0, e1, ka, kb };
}

/* un trait de p à q, seulement la partie visible : une oblique D1 vue en M15 court sur des dizaines d'écrans, et ses tirets étaient calculés jusqu'au bout. `per` = longueur du motif, pour que les tirets restent accrochés au trait */
function cvStroke(x, p, q, per = 0) {
  const m = 40, X1 = cvPW() + m, Y1 = cvPH() + m, dx = q[0] - p[0], dy = q[1] - p[1]; let a = 0, b = 1;
  for (const [d, lo, hi] of [[dx, -m - p[0], X1 - p[0]], [dy, -m - p[1], Y1 - p[1]]]) { if (Math.abs(d) < 1e-9) { if (lo > 0 || hi < 0) return; continue; } const u = lo / d, v = hi / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
  if (!(a < b)) return; if (per && a > 0) { const L = Math.hypot(dx, dy); a = Math.max(0, Math.floor(a * L / per) * per / L); }
  x.beginPath(); x.moveTo(p[0] + dx * a, p[1] + dy * a); x.lineTo(p[0] + dx * b, p[1] + dy * b); x.stroke();
}
const cvPer1 = D => D.reduce((a, v) => a + v, 0) * (D.length % 2 ? 2 : 1);
/* tout ce qui se dessine : traits enregistrés + trait en cours de tracé */
function cvDrAll() {
  const all = cvDrVis().slice(); if (CV.ed && CV.ed.draft) all.push(CV.ed.draft);
  else if (CV.triS) all.push({ ...CV.triS, id: '_t' });
  if (NT.d && NT.isNew) all.push(NT.d);
  if (MV.q && MV.q.inst === CV.inst) all.push({ ...MV.q.next, id: '_mv', dash: true, nt: '', nt1: '', lock: false, st: '' });
  return all;
}
/* intérieur des canaux et des triangles : gris léger, sous les bougies */
function cvDrZones(x, PW, PH) {
  const A = cvDrAll(), Z = A.filter(d => cvIsZone(d) && cvFill(d)), X = A.filter(cvIsBox); if (!Z.length && !X.length) return;
  x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip(); if (X.length) { const K = X.some(d => d.st) ? vtBound() : null; X.forEach(d => bxFill(x, d, K)); } x.fillStyle = CV_ZONE;
  for (const d of Z) {
    const E = cvEdges(d); if (E.length < 2) continue;
    const g = cvSegPx(E[0]), h = cvSegPx(E[1]);
    x.beginPath(); x.moveTo(...g.s0); x.lineTo(...g.s1); x.lineTo(...h.s1); x.lineTo(...h.s0); x.closePath(); x.fill();
  }
  x.restore();
}
/* poignées d'un canal ou d'un triangle sélectionné : points ronds (aimantés), ⇕ pour la largeur du canal */
function cvZoneKnobs(x, d, col) {
  if (d.lock) return;
  const dot = (px, py, r) => { x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = col; x.globalAlpha = CV.lenMode ? 0.45 : 1; x.fill(); x.globalAlpha = 1; x.strokeStyle = CV_COL.bg; x.lineWidth = 2; x.stroke(); };
  const cut = d.type === 'tri' ? cvCut(cvEdges(d)[0]) : 0; for (const k of cvPts(d)) if (!cut || d[k].t <= cut) dot(cvX(cvIdxT(d[k].t)), cvYp(d[k].p), 7);
  if (d.type === 'tri' && CV.lenMode) for (const l of cvEdges(d)) { const [hx, hy] = cvSegPx(l).e1; x.beginPath(); x.rect(hx - 8, hy - 8, 16, 16); x.fillStyle = col; x.fill(); x.strokeStyle = CV_COL.bg; x.lineWidth = 2; x.stroke(); }
  if (d.type !== 'chan') return;
  if (CV.lenMode) { const g = cvSegPx(cvEdges(d)[0]); for (const [hx, hy] of [g.e0, g.e1]) { x.beginPath(); x.rect(hx - 7, hy - 7, 14, 14); x.fillStyle = col; x.fill(); x.strokeStyle = CV_COL.bg; x.lineWidth = 2; x.stroke(); } return; }
  const [wx, wy] = cvWKnob(d); dot(wx, wy, 12);
  x.strokeStyle = CV_COL.bg; x.lineWidth = 2; x.beginPath(); x.moveTo(wx, wy - 7); x.lineTo(wx, wy + 7);
  for (const s of [-1, 1]) { x.moveTo(wx - 3.5, wy + s * 3.5); x.lineTo(wx, wy + s * 7); x.lineTo(wx + 3.5, wy + s * 3.5); } x.stroke();
}
/* dessin des traits */
function cvDrRender(x) {
  const L = cvDrList(); if (!L.length && !CV.ed && !CV.pendA && !CV.triS && !NT.d) { NT.R = new Map(); return; }
  const PW = cvPW(), PH = cvPH(), dg = cvDig();
  x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip();
  const all = cvDrAll(), pick = typeof ordPicking === 'function' && ordPicking(), pRef = pick ? lvRef(OT) : NaN, pEnt = pick && OT.pick !== 'line' && OT.ln ? OT.ln.did : '';
  if (CV.pendA && !(CV.ed && CV.ed.draft)) all.push({ id: '_a', type: 'pt', ut: CV.ut, a: CV.pendA });
  const tags = [], names = [], notes = [], K = all.some(d => d.st) ? vtBound() : null;
  for (const d of all) {
    if (d.type === 'txt') { notes.push(d); continue; }
    const st = vtSt(d, K), sel = d.id === CV.sel || d === (CV.ed && CV.ed.draft), Q = vtLook(d, st, sel, { col: cvCol(d), lw: cvWd(d), dash: cvDsh(d) }), col = Q.col, lw = Q.lw + (sel ? 0.9 : 0), name = q => { if (st !== 'b' || sel || d.nt || d.nt1) names.push(q); }; /* un brouillon n'a pas de nom : rien à lire tant qu'il se construit */
    if (pick) for (const l of cvEdges(d)) { /* le ticket attend une ligne ou un prix : ce qui peut servir s'éclaire, jamais une ligne du mauvais côté */
      if (l.id === pEnt || lvBad(OT, OT.pick, lkAt({ did: l.id, geo: l }, CV.inst), pRef)) continue;
      const g = l.type === 'h' ? { s0: [cvHx(l)[0], cvYp(l.a.p)], s1: [cvHx(l)[1], cvYp(l.a.p)] } : cvSegPx(l);
      x.save(); x.setLineDash([]); x.strokeStyle = pick; x.globalAlpha = 0.33; x.lineWidth = lw + 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(...g.s0); x.lineTo(...g.s1); x.stroke(); x.restore();
    }
    x.strokeStyle = col; x.fillStyle = col; x.lineWidth = lw; x.setLineDash(Q.dash);
    if (d.type === 'h') {
      const yy = Math.round(cvYp(d.a.p)) + 0.5;
      const [h0, h1] = cvHx(d), hs = h1 > 0 && h0 < PW;
      cvStroke(x, [h0, yy], [h1, yy], cvPer1(Q.dash)); x.setLineDash([]);
      name([d, [h0, yy], [h1, yy]]);
      if (hs) tags.push([d.a.p, col]);
      if (sel && d.t1 && !d.lock) { for (const hx of [h0, h1]) { x.beginPath(); x.rect(hx - 8, yy - 8, 16, 16); x.fillStyle = col; x.fill(); x.strokeStyle = CV_COL.bg; x.lineWidth = 2; x.stroke(); } } /* bouts carrés : à tirer pour allonger ou raccourcir */
      else if (sel && !d.t1) { const hx = Math.max(24, Math.min(PW - 24, cvX(cvIdxT(d.a.t)))); x.beginPath(); x.arc(hx, yy, 7, 0, 7); x.fill(); }
    } else if (d.type === 'seg' || d.type === 'pt') {
      const ax = cvX(cvIdxT(d.a.t)), ay = cvYp(d.a.p);
      if (d.type === 'seg') {
        const g = cvSegPx(d), bx = g.bx, by = g.by;
        cvStroke(x, g.s0, g.s1, cvPer1(Q.dash)); x.setLineDash([]);
        if (sel) {
          /* bouts de la longueur : carrés (actifs en mode Allonger) */
          for (const [hx, hy, on] of [[g.e0[0], g.e0[1], g.ka < 0], [g.e1[0], g.e1[1], g.kb > 1]]) {
            if (!on && !CV.lenMode) continue;
            x.beginPath(); x.rect(hx - 7, hy - 7, 14, 14); x.fillStyle = CV.lenMode ? col : CV_COL.bg; x.fill(); x.strokeStyle = col; x.lineWidth = 2; x.stroke();
          }
          /* points d'ancrage : ronds (aimantés, ils fixent la ligne) */
          x.fillStyle = col;
          for (const [hx, hy] of [[ax, ay], [bx, by]]) { x.beginPath(); x.arc(hx, hy, 7, 0, 7); x.globalAlpha = CV.lenMode ? 0.45 : 1; x.fill(); x.globalAlpha = 1; x.strokeStyle = CV_COL.bg; x.lineWidth = 2; x.stroke(); }
          x.strokeStyle = col; x.lineWidth = lw;
        }
        name([d, g.s0, g.s1]);
      } else { x.setLineDash([]); x.beginPath(); x.arc(ax, ay, 6, 0, 7); x.fill(); }
    } else if (cvIsZone(d)) {
      cvEdges(d).forEach((l, n) => { const g = cvSegPx(l), on = sel && d.id === CV.sel && n === CV.selEdge; x.lineWidth = lw + (on ? 1.4 : 0); cvStroke(x, g.s0, g.s1, cvPer1(Q.dash)); });
      vtMid(x, d, lw); x.setLineDash([]);
      name(cvEdges(d).map((l, i) => { const g = cvSegPx(l); return [d, g.s0, g.s1, i, / bas$/.test(l.nm || '')]; })); /* une figure = un seul nom, mais un mot par ligne */
      if (sel) cvZoneKnobs(x, d, col);
    } else if (cvIsBox(d)) {
      bxDraw(x, d, lw, col, sel); const [x0, y0, x1, y1] = bxPx(d); name([d, [x0, y0], [x1, y0]]); if (x1 > 0 && x0 < PW) for (const l of cvEdges(d)) tags.push([l.a.p, col]);
    } else if (d.type === 'arr') {
      const ax = cvX(cvIdxT(d.a.t)), ay = cvYp(d.a.p), bx = cvX(cvIdxT(d.b.t)), by = cvYp(d.b.p), an = Math.atan2(by - ay, bx - ax), hl = 10 + lw * 3;
      const ex = bx - Math.cos(an) * hl * 0.8, ey = by - Math.sin(an) * hl * 0.8;
      x.beginPath(); x.moveTo(ax, ay); x.lineTo(ex, ey); x.stroke(); x.setLineDash([]);
      x.beginPath(); x.moveTo(bx, by); x.lineTo(bx - Math.cos(an - 0.45) * hl, by - Math.sin(an - 0.45) * hl); x.lineTo(bx - Math.cos(an + 0.45) * hl, by - Math.sin(an + 0.45) * hl); x.closePath(); x.fill();
      if (sel && CV.endMode && !d.lock) for (const [hx, hy] of [[ax, ay], [bx, by]]) { x.beginPath(); x.arc(hx, hy, 8, 0, 7); x.fill(); x.strokeStyle = CV_COL.bg; x.lineWidth = 2; x.stroke(); x.strokeStyle = col; }
      else if (sel && !d.lock && !(CV.ed && CV.ed.d === d)) cvMoveKnob(x, (ax + bx) / 2, (ay + by) / 2, col);
    }
    if (d.lock) cvLockMark(x, d);
    x.setLineDash([]);
  }
  vtTicks(x, PW, PH); cvNames(x, names, PW, PH); ntDraw(x, notes, PW, PH);
  x.restore();
  for (const [p, col] of tags) { const yy = cvYp(p); if (yy > 0 && yy < PH) cvTag(x, cvFmt(p, cvDec()), yy, ...cvTagC(col)); }
}
/* nom de l'UT sur chaque trait, à son bout droit VISIBLE (avant : au point de départ d'une oblique, le plus souvent hors de l'écran, donc un trait sans nom).
   Liseré noir au lieu d'un pavé : ne cache pas les bougies. Deux noms au même endroit : le second glisse le long de son trait. */
function cvNames(x, L, PW, PH) {
  NT.L = new Map(); const done = []; x.save(); x.setLineDash([]); x.font = '600 10px system-ui,sans-serif'; x.textAlign = 'right'; x.textBaseline = 'bottom'; x.lineJoin = 'round'; x.lineWidth = 3; const cam = !CV.shot && $('cvCam') && $('cvCam').offsetHeight > 0; /* jamais sous l'appareil photo */ x.strokeStyle = CV_COL.bg;
  const put = ([d, p, q]) => {
    const [a, b] = p[0] <= q[0] ? [p, q] : [q, p], w = x.measureText(d.ut).width, at = X => Math.abs(b[0] - a[0]) < 1 ? a[1] : a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0]);
    for (let X = Math.min(PW - (VT.tick.length ? 19 : 5), b[0] - 4), n = 0; n < 60 && X - w >= Math.max(2, a[0]); X -= 8, n++) {
      const y = Math.min(at(X), at(X - w)) - 3; /* au-dessus du trait sur toute sa largeur, même en pente */
      if (y < 13 || y > PH - 2 || (cam && y > PH - 44 && X > PW - 46) || ntHitBox(done, [X - w - 4, y - 12, X + 4, y + 1])) continue;
      done.push([X - w, y - 11, X, y]); x.strokeText(d.ut, X, y); x.fillStyle = cvLabC(d); x.fillText(d.ut, X, y); return true;
    }
    return false;
  };
  /* un trait annoté : son mot fait corps avec le nom de l'UT, placé d'abord ; les autres noms s'écartent (63-notes.js) */
  const D = n => (Array.isArray(n[0]) ? n[0] : n)[0], has = d => !!(d.nt || d.nt1), lab = ([d, p, q, i, low]) => ntLab(x, d, p, q, i, low, PW, PH, done, cam);
  L = L.slice().sort((p, q) => has(D(q)) - has(D(p)));
  for (const n of L) { const E = Array.isArray(n[0]) ? n : [n]; if (has(D(n)) && E.map(lab).some(Boolean)) continue; /* map : chaque ligne d'une figure écrit le sien */ E.some(put); }
  x.restore(); CV.names = done.length;
}
/* poignée « déplacer tout » : rond avec 4 flèches */
function cvMoveKnob(x, cx, cy, col) {
  x.save(); x.setLineDash([]); x.beginPath(); x.arc(cx, cy, 13, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 2; x.strokeStyle = CV_COL.bg; x.stroke();
  x.strokeStyle = CV_COL.bg; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath();
  for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const tx = cx + ux * 8, ty = cy + uy * 8; x.moveTo(cx + ux * 3, cy + uy * 3); x.lineTo(tx, ty); x.moveTo(tx, ty); x.lineTo(tx - ux * 3 + uy * 3, ty - uy * 3 + ux * 3); x.moveTo(tx, ty); x.lineTo(tx - ux * 3 - uy * 3, ty - uy * 3 - ux * 3); }
  x.stroke(); x.restore();
}
/* cadenas dessiné près d'un trait verrouillé */
function cvLockMark(x, d) {
  let lx, ly;
  if (d.type === 'h') { lx = Math.min(cvPW(), cvHx(d)[1]) - 34; ly = cvYp(d.a.p) - 9; }
  else if (d.type === 'arr') {
    const ax = cvX(cvIdxT(d.a.t)), ay = cvYp(d.a.p), bx = cvX(cvIdxT(d.b.t)), by = cvYp(d.b.p), L = Math.hypot(bx - ax, by - ay) || 1, o = 12 + cvWd(d);
    lx = (ax + bx) / 2 + (by - ay) / L * o; ly = (ay + by) / 2 - (bx - ax) / L * o; if (ly > (ay + by) / 2) { lx = (ax + bx) / 2 - (by - ay) / L * o; ly = (ay + by) / 2 + (bx - ax) / L * o; }
  }
  else { lx = cvX(cvIdxT(d.a.t)) + 34; ly = cvYp(d.a.p) - 10; }
  x.save(); x.setLineDash([]); x.font = '12px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#000000cc'; x.beginPath(); x.arc(lx, ly, 8, 0, 7); x.fill(); x.strokeStyle = CV_COL.axis; x.lineWidth = 1.2; x.strokeRect(lx - 3.5, ly - 0.5, 7, 5); x.beginPath(); x.arc(lx, ly - 1, 2.4, Math.PI, 0); x.stroke(); x.restore();
}
/* loupe : le détail sous le doigt, au-dessus du doigt */
function cvLoupe(x) {
  const e = CV.ed; if (!e || !e.f || e.noLoupe) return;
  /* lf : point à montrer s'il n'est pas sous le doigt (flèche glissée en entier : sa pointe) */
  const R = 52, Z = 2, PW = cvPW(), fx = (e.lf || e.f).x, fy = (e.lf || e.f).y, dpr = CV.dpr;
  const cx = Math.max(R + 4, Math.min(PW - R - 4, fx)), cy = fy - 120 < R + 4 ? fy + 120 : fy - 120;
  const s = R / Z, sx = (fx - s) * dpr, sy = (fy - s) * dpr;
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.closePath(); x.fillStyle = CV_COL.bg; x.fill(); x.clip();
  try { x.drawImage(CV.cv, sx, sy, 2 * s * dpr, 2 * s * dpr, cx - R, cy - R, 2 * R, 2 * R); } catch {}
  x.strokeStyle = '#ffffffaa'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - 10, cy); x.lineTo(cx + 10, cy); x.moveTo(cx, cy - 10); x.lineTo(cx, cy + 10); x.stroke();
  x.restore();
  const sn = e.snap;
  x.lineWidth = 2; x.strokeStyle = sn && sn.mag ? '#3bc78b' : '#4b9af5'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
  if (sn) {
    const s2 = `${sn.mag ? sn.kind + '  ' : ''}${cvFmt(sn.p, cvDig())}`;
    x.font = 'bold 12px system-ui,sans-serif'; const w = x.measureText(s2).width + 14;
    x.fillStyle = sn.mag ? '#0f2a1c' : '#10233b'; x.fillRect(cx - w / 2, cy + R + 6, w, 22);
    x.fillStyle = sn.mag ? '#a8ecc9' : '#b9d8ff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s2, cx, cy + R + 17);
  }
}

/* trouver le trait sous le doigt */
const CV_TAP = 20; /* toucher : 20 px autour du trait ; glisser (ou viser pour un ordre) : 16, comme avant */
function cvDrHit(px, py, tol = 16) {
  if (!CV.yMap) return null;
  const L = cvDrVis(); let best = null;
  const near = ([ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)); return Math.hypot(px - (ax + k * dx), py - (ay + k * dy)); };
  for (const d of L) {
    let dist = Infinity, handle = null, edge = 0;
    if (d.type === 'txt') { const q = ntHit(d, px, py); if (!q) continue; dist = q.dist; handle = q.handle; }
    else if (cvIsBox(d)) ({ dist, handle, edge } = bxHit(d, px, py, tol));
    else if (d.type === 'h') {
      const [h0, h1] = cvHx(d), y = cvYp(d.a.p); dist = Math.hypot(px < h0 ? h0 - px : px > h1 ? px - h1 : 0, y - py);
      if (d.t1 && d.id === CV.sel && !d.lock) { const q0 = Math.hypot(px - h0, py - y), q1 = Math.hypot(px - h1, py - y); if (Math.min(q0, q1) < 28) { handle = q0 < q1 ? 'h0' : 'h1'; dist = 0; } }
    }
    else if (d.type === 'seg') {
      const g = cvSegPx(d), ha = Math.hypot(px - g.ax, py - g.ay), hb = Math.hypot(px - g.bx, py - g.by);
      const h0 = Math.hypot(px - g.e0[0], py - g.e0[1]), h1 = Math.hypot(px - g.e1[0], py - g.e1[1]);
      if (d.id === CV.sel && CV.lenMode && Math.min(h0, h1) < 26) { handle = h0 < h1 ? 'ka' : 'kb'; dist = 0; }
      else if (d.id === CV.sel && !CV.lenMode && Math.min(ha, hb) < 24) { handle = ha < hb ? 'a' : 'b'; dist = 0; }
      else { const [ax, ay] = g.s0, [bx, by] = g.s1, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)); dist = Math.hypot(px - (ax + k * dx), py - (ay + k * dy)); }
    }
    else if (d.type === 'arr') {
      const ax = cvX(cvIdxT(d.a.t)), ay = cvYp(d.a.p), bx = cvX(cvIdxT(d.b.t)), by = cvYp(d.b.p), ha = Math.hypot(px - ax, py - ay), hb = Math.hypot(px - bx, py - by);
      const mine = d.id === CV.sel && !d.lock;
      if (mine && CV.endMode && Math.min(ha, hb) < 26) { handle = ha < hb ? 'a' : 'b'; dist = 0; }
      else if (mine && !CV.endMode && Math.hypot(px - (ax + bx) / 2, py - (ay + by) / 2) < 26) dist = 0;
      else { const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)); dist = Math.hypot(px - (ax + k * dx), py - (ay + k * dy)); if (mine) dist = Math.max(0, dist - 10); }
    }
    else if (cvIsZone(d)) { /* on attrape un bord ou une poignée, jamais l'intérieur : le graphique reste libre */
      const E = cvEdges(d);
      E.forEach((l, n) => { const g = cvSegPx(l), k = near(g.s0, g.s1); if (k < dist) { dist = k; edge = n; } });
      if (d.id === CV.sel && !d.lock) {
        const cut = d.type === 'tri' ? cvCut(E[0]) : 0, H = d.type === 'tri' && CV.lenMode ? E.map((l, n) => ['t1', ...cvSegPx(l).e1, n]) : cvPts(d).filter(k => !cut || d[k].t <= cut).map(k => [k, cvX(cvIdxT(d[k].t)), cvYp(d[k].p)]);
        if (d.type === 'chan') { if (CV.lenMode) { const g = cvSegPx(E[0]); H.length = 0; H.push(['ka', ...g.e0], ['kb', ...g.e1]); } else H.push(['w', ...cvWKnob(d)]); }
        let hb = 26; for (const [k, hx, hy, n] of H) { const q = Math.hypot(px - hx, py - hy); if (q < hb) { hb = q; handle = k; dist = 0; if (k === 't1') edge = n; else if (k === 'w') edge = 1; else if (k === 'c' || k === 'd') edge = 1; else edge = 0; } }
      }
    }
    if (dist < tol && (!best || dist < best.dist)) best = { d, dist, handle, edge };
  }
  return best || vtHit(px, py);
}
function cvDrTap(px, py) {
  if (CV.sc) return false; /* mode scalp : ses traits se voient, ils ne se règlent pas (leurs réglages couvriraient « Fermer ») */
  if (px > cvPW()) return false;
  const h = cvDrHit(px, py, CV_TAP);
  if (h) { if (CV.sel !== h.d.id) { CV.lenMode = false; CV.endMode = false; } CV.sel = h.d.id; CV.selEdge = h.edge || 0; navigator.vibrate?.(6); cvInert(); cvDrChrome(); cvSelSee(py); cvDirty(); return true; }
  if (CV.sel) { CV.sel = null; cvInert(); cvDrChrome(); cvDirty(); return true; }
  return typeof srTap === 'function' && srTap(px, py); /* zone proposée : seulement si aucun trait à toi n'est sous le doigt */
}

/* le trait touché serait sous ses propres réglages : l'échelle remonte juste assez, et revient quand il n'est plus choisi (sauf s'il l'a bougée entre-temps) */
function cvSelSee(y) {
  const u = $('cvSelU'); if (CV.full || !CV.sel || !CV.yMap || !u || !u.offsetHeight || OR.sheet) return; const top = u.getBoundingClientRect().top - CV.cv.getBoundingClientRect().top; if (y < top - 24 || top < 140) return;
  const m = CV.yMap, dv = (y - (top - 64)) / (cvPH() - 16) * (m.hi - m.lo); if (!CV.seeY || CV.ym !== CV.seeY) CV.seeP = CV.ym; CV.ym = CV.seeY = { mid: (m.hi + m.lo) / 2 - dv, span: m.hi - m.lo };
}
function cvSelBack() { if (!CV.seeY) return; if (CV.ym === CV.seeY) { CV.ym = CV.seeP; cvDirty(); } CV.seeY = CV.seeP = null; }
/* prendre un outil ; le dernier est retenu, le crayon le remet en main */
const cvTool0 = () => { let k = ''; try { k = localStorage.getItem('cvTool'); } catch { } return CV_ICO[k] ? k : 'h'; };
function cvToolSet(k) { CV.tool = CV.last5 = k; try { localStorage.setItem('cvTool', k); } catch { } CV.pendA = null; CV.triS = null; CV.sel = null; CV.cross = null; navigator.vibrate?.(6); cvDrChrome(); cvDirty(); }
/* barre d'outils et consigne */
function cvDrChrome() {
  const tb = $('cvTools'); if (!tb) return; cvLeg(); upDots();
  document.querySelectorAll('.cv-tools').forEach(t => t.classList.toggle('open', !!CV.toolsOpen || !!CV.tool));
  tb.querySelectorAll('[data-cvtool]').forEach(b => b.classList.toggle('on', b.dataset.cvtool === CV.tool));
  CV.el.classList.toggle('trc', !!CV.tool); { const m = CV.el.querySelector('.cv-many'); m.classList.toggle('on', !!CV.many); m.setAttribute('aria-pressed', !!CV.many); }
  const d = CV.sel && cvDrList().find(x => x.id === CV.sel), sb = $('cvSelBar');
  $('cvDel').classList.toggle('hide', !d || !!d.lock);
  sb.classList.toggle('hide', !d);
  if (d) {
    const txt = d.type === 'txt', seg = d.type === 'seg' || d.type === 'chan', arr = d.type === 'arr', box = cvIsBox(d), zone = cvIsZone(d) || box, lk = !!d.lock, e = seg ? cvExt(d) : 0;
    if (lk) { CV.lenMode = false; CV.endMode = false; }
    const lb = sb.querySelector('[data-cvact="lock"]'); lb.classList.toggle('on', lk); lb.querySelector('b').innerHTML = cvIc(lk ? 'unlock' : 'lock'); lb.querySelector('small').textContent = lk ? 'Libérer' : 'Verrouiller';
    sb.querySelector('[data-cvact="txt"]').classList.toggle('hide', !txt || lk); $('cvStyle').classList.toggle('nt', txt);
    { const b = sb.querySelector('[data-cvact="nt"]'); b.classList.toggle('hide', ntFree(d)); b.classList.toggle('on', !!d[ntKey(d)]); } /* verrouillé : le trait ne bouge plus, mais son mot peut changer */
    sb.querySelector('[data-cvact="end"]').classList.toggle('hide', !arr || lk);
    sb.querySelector('[data-cvact="end"]').classList.toggle('on', !!CV.endMode);
    const sz = sb.querySelector('.cv-size'); sz.classList.toggle('hide', !arr);
    sz.querySelector('small').textContent = `Taille ${d.w || 2}`;
    sz.querySelector('[data-cvact="w-"]').disabled = (d.w || 2) <= 1; sz.querySelector('[data-cvact="w+"]').disabled = (d.w || 2) >= CV_WMAX;
    { const b = sb.querySelector('[data-cvact="sty"]'), g = cvDsh(d), k = cvCol(d); b.classList.toggle('on', !!CV.styOpen); b.querySelector('b').innerHTML = `<i class="cv-smp${!g.length ? '' : g[0] < 4 ? ' p' : ' d'}" style="--u:${k};height:${Math.min(7, Math.max(2.5, cvWd(d)))}px"></i>`; } /* le bouton montre le trait tel qu'il est */
    const sp = $('cvStyle'); sp.classList.toggle('hide', !CV.styOpen);
    cvStySync(sp, d);
    const tri = d.type === 'tri';
    { const b = sb.querySelector('[data-cvact="len"]'), k = tri ? 'cut' : 'len'; b.classList.toggle('hide', !(seg || tri) || lk); if (b.dataset.i !== k) { b.dataset.i = k; b.querySelector('b').innerHTML = cvIc(k); } b.querySelector('small').textContent = !tri ? 'Allonger' : d.t1 ? 'Longueur' : 'Raccourcir'; }
    sb.querySelector('[data-cvact="len"]').classList.toggle('on', !!CV.lenMode);
    { const m = sb.querySelector('[data-cvact="mid"]'); m.classList.toggle('hide', d.type !== 'chan' || lk); m.classList.toggle('on', !!d.mid); }
    const hz = d.type === 'h' || box, inf = box ? !!d.ext : !d.t1;
    sb.querySelector('[data-cvact="inf"]').classList.toggle('hide', !(seg || hz || (tri && d.t1)) || lk);
    { const b = sb.querySelector('[data-cvact="inf"]'), k = tri ? 'tip' : hz && inf ? 'len' : 'inf'; b.classList.toggle('on', !hz && !tri && e > 0); if (b.dataset.i !== k) { b.dataset.i = k; b.querySelector('b').innerHTML = cvIc(k); } b.querySelector('small').textContent = tri ? 'Entier' : hz ? (inf ? 'Raccourcir' : 'Infini') : ['Infini', '→ ∞', '↔ ∞'][e]; } /* horizontale : le bouton dit ce qu'il va faire, comme dans la roue */
    sb.querySelector('[data-cvact="inv"]').classList.toggle('hide', !(seg || arr) || lk);
    const lnb = $('cvLnBar'), lineOk = (cvIsLine(d) || zone) && typeof lnTol === 'function';
    if (lnb) {
      lnb.classList.toggle('hide', !lineOk || !!CV.styOpen); /* pendant un réglage de style : la place va au graphique */
      if (lineOk) { lnb.querySelector('[data-cvact="pass"]').classList.toggle('on', !!d.pass); const tl = lnb.querySelector('.cv-tol'); tl.classList.toggle('hide', !d.pass || box); const t = lnTol(d); /* une zone : c'est sa hauteur qui fait le contact */ tl.querySelector('small').textContent = `± ${cvFmt(t, t < 1 ? 2 : t < 10 ? 1 : 0).replace(/,0+$/, '')} pts`; const eb = lnb.querySelector('[data-cvact="lnent"] small'); eb.textContent = box ? `Entrer en ${CV.selEdge ? 'bas' : 'haut'} de la zone` : zone ? `Entrer sur ${(cvLineOf(d, CV.selEdge) || {}).nm || 'ce bord'}` : 'Entrer sur cette ligne'; }
    }
  } else {
    const lnb = $('cvLnBar'); if (lnb) lnb.classList.add('hide'); CV.lenMode = false; CV.endMode = false; CV.styOpen = false; cvSelBack(); const sp = $('cvStyle'); if (sp) sp.classList.add('hide'); }
  if (typeof srChrome === 'function') srChrome();
  vtChrome(); suChrome(); idChrome(); roSync(); cvHintSync(); unPos(); msChrome(); miChrome();
}
/* le style : ce trait seul, ou toute une UT d'un coup (sur tous les instruments). En « Toute une UT », la rangée UT choisit celle qu'on règle : on les enchaîne sans quitter le panneau. */
const cvStyAll = d => !!CV.styAll && !ntFree(d);
function cvStySync(sp, d) {
  if (CV.styId !== d.id) { CV.styId = d.id; CV.styU = d.ut; } /* autre trait touché : on règle SON UT, jamais celle d'avant */
  const all = cvStyAll(d), u = all ? CV.styU || (CV.styU = d.ut) : d.ut, S = cvS(u), q = all ? { ut: u, type: 'h' } : d, c = cvCol(q), own = all ? S : d;
  $('cvsScope').classList.toggle('hide', ntFree(d)); sp.querySelectorAll('[data-cvall]').forEach(b => b.classList.toggle('on', (b.dataset.cvall === '1') === all)); sp.querySelector('[data-cvall="1"]').textContent = `Tous mes ${all ? u : d.ut}`;
  sp.querySelectorAll('[data-cvdut]').forEach(b => b.classList.toggle('on', b.dataset.cvdut === u));
  const auto = !own.col && !own.w && own.dash === undefined;
  sp.querySelectorAll('[data-cvpx]').forEach(x => x.classList.toggle('on', x.dataset.cvpx === c));
  const au = sp.querySelector('.auto'), ac = all ? CV_DCOL[u] : cvCol({ ut: d.ut }); au.classList.toggle('on', auto); au.style.background = ac; au.style.color = parseInt(ac.slice(3, 5), 16) > 125 ? '#0b1420' : '#ffffff';
  const w = cvWd(q), near = [1, 2, 3, 4, 5].reduce((a, k) => Math.abs(CV_W[k] - w) < Math.abs(CV_W[a] - w) ? k : a, 1), ds = cvDsh(q), dk = !ds.length ? '0' : ds[0] < 4 ? 'p' : '1';
  sp.querySelectorAll('[data-cvw]').forEach(b => b.classList.toggle('on', Number(b.dataset.cvw) === near));
  sp.querySelectorAll('[data-cvdash]').forEach(b => b.classList.toggle('on', b.dataset.cvdash === dk));
  sp.querySelectorAll('.cvs-seg:not(.cvs-ut) i').forEach(i => { i.style.background = i.className === 'dash' ? `repeating-linear-gradient(90deg,${c} 0 8px,transparent 8px 13px)` : i.className === 'dot' ? `repeating-linear-gradient(90deg,${c} 0 3px,transparent 3px 7px)` : c; });
  const f = all ? !!S.fill : cvFill(d); $('cvsFill').classList.toggle('hide', !all && !cvIsZone(d)); sp.querySelectorAll('[data-cvfill]').forEach(b => b.classList.toggle('on', (b.dataset.cvfill === '1') === f));
}
/* un réglage pour toute l'UT : les traits réglés un par un suivent aussi (c'est écrit), et « Remettre » rend tout */
function cvStyUt(u, patch) {
  const keys = patch ? Object.keys(patch) : ['col', 'w', 'dash', 'fill'], was = { us: { ...cvUs() }, tr: [] };
  for (const L of Object.values(CV.drAll || {})) for (const d of L || []) if (d && d.ut === u && !ntFree(d) && keys.some(k => d[k] !== undefined)) { was.tr.push([d, { col: d.col, w: d.w, dash: d.dash, fill: d.fill }]); for (const k of keys) delete d[k]; }
  cvUsSet(u, patch); if (!was.tr.length) return;
  cvDrSave(); toast(was.tr.length === 1 ? `Un trait ${u} réglé à part suit maintenant les autres.` : `${was.tr.length} traits ${u} réglés à part suivent maintenant les autres.`);
  const t = $('toastBox').lastElementChild; if (!t) return; const b = document.createElement('button'); b.type = 'button'; b.className = 't-act'; b.textContent = 'Remettre';
  b.onclick = () => { for (const [d, o] of was.tr) for (const k in o) if (o[k] === undefined) delete d[k]; else d[k] = o[k]; cvUsPut(was.us); cvDrSave(); t.remove(); cvDrChrome(); cvDirty(); }; t.insertBefore(b, t.querySelector('.t-x'));
}
/* l'échantillon sous chaque UT (barre du haut et Style) = son vrai style */
function cvLeg() { if (CV.el) CV.el.querySelectorAll('.cv-uts button, .cvs-ut button').forEach(b => { const q = { ut: b.dataset.cvut || b.dataset.cvdut, type: 'h' }, i = b.querySelector('i'), ds = cvDsh(q); if (!i) return; i.style.setProperty('--u', cvCol(q)); i.style.height = Math.min(5, Math.max(2, cvWd(q))) + 'px'; i.className = !ds.length ? '' : ds[0] < 4 ? 'p' : 'd'; }); }
/* la consigne : une phrase, en haut du graphique, seulement quand il y a quelque chose à faire */
function cvHintTxt() {
  if (WT.on) return wtSet(WT.on) ? '' : 'Touche une de tes lignes, ou un prix';
  const pk = typeof ordPicking === 'function' && ordPicking() ? OT.pick : '';
  if (CV.sel && CV.styOpen && !pk) return ''; /* pendant un réglage de style : rien ne cache le graphique */
  if (NT.d) return '';
  if (CV.tool) return CV.tool === 'txt' ? 'Touche l’endroit à expliquer' : CV.tool === 'h' ? 'Touche le niveau : il s’accroche au plus proche'
    : CV.tool === 'seg' ? (CV.pendA ? 'Touche le 2ᵉ point' : 'Glisse du 1ᵉʳ au 2ᵉ point')
    : CV.tool === 'chan' ? (CV.pendA ? 'Touche le 2ᵉ point : la parallèle se place seule' : 'Trace un bord : la parallèle se place seule')
    : CV.tool === 'box' ? (CV.pendA ? 'Touche le coin opposé' : 'Glisse d’un coin à l’autre')
    : CV.tool === 'mes' ? (CV.pendA ? 'Glisse jusqu’à l’autre point' : MS.d ? '' : 'Glisse d’un point à l’autre')
    : CV.tool === 'tri' ? (CV.pendA ? 'Touche le 2ᵉ point de ce côté' : CV.triS ? 'Trace maintenant l’autre bord' : 'Trace un premier bord')
    : CV.pendA ? 'Touche la pointe de la flèche' : 'Glisse du départ vers la pointe';
  if (pk) return pk === 'line' ? (OT.wait ? 'Touche la ligne que le prix doit casser' : 'Touche la ligne où entrer') : `Touche ${({ sl: 'ton stop', tp: 'ton objectif', price: 'ton entrée' })[pk]}${pk !== 'price' && OT.side && !(OT.mode === 'plan' && (pk === 'sl' || !Number.isFinite(ordNum(OT.sl)))) ? (pk === 'sl') !== (OT.side > 0) ? ' plus haut : prix ou ligne' : ' plus bas : prix ou ligne' : ' : un prix ou une ligne'}`;
  const d = CV.sel && cvDrList().find(x => x.id === CV.sel); if (!d) return typeof OR !== 'undefined' && OR.sheet ? '' : CV.tip || '';
  return d.lock ? 'Verrouillé : le doigt fait défiler le graphique'
    : d.type === 'txt' ? 'Glisse-la, ou touche-la encore pour écrire'
    : d.type === 'arr' && CV.endMode ? 'Tire un bout pour changer la flèche'
    : CV.lenMode && d.type === 'tri' ? 'Tire un carré : la figure s’arrête là'
    : CV.lenMode ? 'Tire un bout carré : la ligne s’allonge, même angle'
    : d.type === 'box' ? 'Tire un rond, ou glisse-la'
    : d.type === 'chan' ? '⇕ règle la largeur, les ronds règlent l’angle'
    : d.type === 'tri' ? 'Les ronds ajustent, touche un bord pour le choisir'
    : d.type === 'seg' ? 'Glisse la ligne, ou un rond pour changer l’angle' : d.t1 ? 'Tire un bout carré pour l’allonger ou le raccourcir' : 'Glisse pour déplacer';
}
function cvHintSync() {
  const h = $('cvHint'); if (!h) return;
  const t = cvHintTxt(), pk = typeof ordPicking === 'function' ? ordPicking() : '', k = t + pk; if (h.dataset.k === k) return; h.dataset.k = k;
  h.textContent = t; h.classList.toggle('hide', !t); h.classList.toggle('pick', !!pk && !CV.tool); h.style.setProperty('--k', pk || '#4b9af5');
}
/* les gestes invisibles, rappelés aux premières ouvertures seulement (une phrase, 5 s) */
function cvTips() {
  let n = 0; try { n = Number(localStorage.getItem('cvTips')) || 0; if (n < 8) localStorage.setItem('cvTips', n + 1); } catch { n = 9; }
  if (n >= 8) return;
  CV.tip = ['Pince pour zoomer, deux tapes pour revenir au présent', 'Appui long : le détail d’une bougie', 'Touche un trait pour le régler', 'Glisse sur le nom du marché pour en changer'][n % 4];
  setTimeout(() => { CV.tip = ''; cvHintSync(); }, 5000);
}
/* bouton « en cours » du bas : R de la position si elle est seule, sinon le nombre */
function cvPosSync() {
  const b = $('cvPos'); if (!b || typeof OR === 'undefined' || (cvPosSync.at && Date.now() - cvPosSync.at < 400)) return; cvPosSync.at = Date.now();
  const P = Object.values(OR.pos || {}), w = (typeof ordListOrds === 'function' ? ordListOrds().length : 0) + (typeof lnList === 'function' ? lnList().length : 0), n = P.length + w;
  let v = '';
  if (P.length === 1) { const po = P[0], S = OR.spec[Number(po.tradeData.symbolId)] || {}, d = ordSide(po.tradeData.tradeSide), q = ordQuote(S.id), px = d > 0 ? q.bid : q.ask, R = ordPosR(String(po.positionId), po), r = d * (px - Number(po.price)) / R; if (Number.isFinite(r)) v = `${r >= 0 ? '+' : '−'}${frN(Math.abs(r), 1)} R`; }
  const sel = !OR.sheet && mlPick(), h = sel ? `<b>${sel[0]}</b><small>${sel[1]}</small>` : n ? `<b>${v || n}</b><small>${P.length ? 'en cours' : n > 1 ? 'attendent' : 'attend'}</small>` : ''; /* une position choisie sur le graphique : le bouton ouvre SA carte */
  const t = b.querySelector('b')?.firstChild, u = b.querySelector('small')?.firstChild; if (b.dataset.h !== h && !sel && n && t && u && t.nodeType === 3 && u.data === (P.length ? 'en cours' : n > 1 ? 'attendent' : 'attend')) { t.data = String(v || n); b.dataset.h = h; } /* seul le chiffre change : refaire le bouton à chaque prix faisait recalculer le style de toute la page */
  if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; b.classList.toggle('hide', !n); b.classList.toggle('w', !P.length); }
}
/* trait en cours de tracé, de A à B, selon l'outil (triangle : 2ᵉ côté si le 1ᵉʳ est déjà posé) */
function cvDraft(base, a, b) {
  const o = { ...(base || {}), id: (base && base.id) || 'd' + Date.now().toString(36), type: CV.tool };
  if (CV.tool === 'tri') return CV.triS ? { ...CV.triS, id: o.id, c: a, d: b } : { ...o, a, b };
  if (CV.tool === 'chan') { const d = { ...o, ext: 1, a, b, dp: 0, ...(vtMid0() ? { mid: true } : {}) }; d.dp = cvChanFit(d); return d; }
  return { ...o, ...(CV.tool === 'seg' ? { ext: 0 } : CV.tool === 'box' && bxExt0() ? { ext: 1 } : {}), a, b };
}
/* doigt levé : le trait est fini (sauf 1ᵉʳ côté du triangle, on attend l'autre) */
function cvDrDone(d, y) {
  cvInert();
  if (d.type === 'txt') { ntEdit(d, true); return; }
  if (d.type === 'mes') { msDone(d); return; }
  if (cvIsBox(d) && !bxOk(d)) { toast('Trop petite : glisse en diagonale, d’un coin à l’autre.', true); return; }
  const flat = (p, q) => !p || !q || Math.abs(cvX(cvIdxT(p.t)) - cvX(cvIdxT(q.t))) < 24;
  if (d.type === 'chan' && flat(d.a, d.b) || d.type === 'tri' && flat(...(d.c ? [d.c, d.d] : [d.a, d.b]))) { toast('Trop court ou vertical : trace ce bord dans la longueur.', true); return; }
  if (d.type === 'tri' && !d.c) { CV.triS = d; navigator.vibrate?.(12); return; }
  CV.triS = null; cvNorm(d); svSet(d); cvDrSet([...cvDrList(), d]);
  const pk = typeof ordPicking === 'function' && ordPicking();
  if (CV.many && !pk) CV.sel = null; else { CV.sel = d.id; CV.selEdge = 0; CV.tool = null; CV.many = false; } CV.endMode = false; navigator.vibrate?.(15);
  if (typeof ordLineDrawn === 'function') ordLineDrawn(d);
  if (CV.sel === d.id && Number.isFinite(y)) { cvDrChrome(); cvSelSee(y); }
}
function cvUndoToast() { const u = CV.undo, w = u && u.d.type !== 'txt' && mvHeld(u.d.id, u.inst); toast(u && u.d.type === 'txt' ? 'Note effacée.' : w ? (w.e ? 'Trait effacé. Ton ordre, lui, reste en place : il se retire dans « En cours ».' : 'Trait effacé. Ton stop ou ton objectif reste en place.') : 'Trait effacé.', false, w ? 9000 : 0); const t = $('toastBox').lastElementChild; if (!t) return; const b = document.createElement('button'); b.type = 'button'; b.className = 't-act'; b.textContent = 'Remettre'; b.onclick = cvUndoDel; t.insertBefore(b, t.querySelector('.t-x')); }
function cvUndoDel() { const u = CV.undo; if (!u) return; CV.undo = null; const L = (CV.drAll || {})[u.inst] || []; if (!L.some(q => q.id === u.d.id)) { CV.drAll[u.inst] = [...L, u.d]; cvDrSave(); cvDirty(); } }
function cvDrInit() {
  const wrap = $('cvWrap');
  const tb = document.createElement('div'); tb.className = 'cv-tools'; tb.id = 'cvTools';
  tb.innerHTML = `<button type="button" data-cvtool="h" aria-label="Tracer une horizontale">${CV_ICO.h}</button><button type="button" data-cvtool="seg" aria-label="Tracer une oblique">${CV_ICO.seg}</button><button type="button" data-cvtool="chan" aria-label="Tracer un canal">${CV_ICO.chan}</button><button type="button" data-cvtool="tri" aria-label="Tracer un triangle ou un biseau">${CV_ICO.tri}</button><button type="button" data-cvtool="box" aria-label="Tracer une zone">${CV_ICO.box}</button><button type="button" data-cvtool="arr" aria-label="Dessiner une flèche">${CV_ICO.arr}</button><button type="button" data-cvtool="txt" aria-label="Écrire une note">${CV_ICO.txt}</button>`;
  tb.insertAdjacentHTML('afterbegin', `<button type="button" class="cv-pen" data-cvpen aria-label="Outils de tracé">${cvIc('pen')}</button>`); /* ticket ouvert : un seul bouton, il déplie les outils */
  $('cvDock').prepend(tb); const zone = $('cvSelZ'), above = $('cvSelU');
  const sb = document.createElement('div'); sb.className = 'cv-selbar hide'; sb.id = 'cvSelBar';
  const act = (k, ic, lab, x = '') => `<button type="button" data-cvact="${k}"${x}><b>${cvIc(ic)}</b><small>${lab}</small></button>`;
  sb.innerHTML = act('txt', 'pen', 'Modifier') + act('end', 'ends', 'Bouts') + `<div class="cv-size"><div><button type="button" data-cvact="w-" aria-label="Flèche plus fine">−</button><button type="button" data-cvact="w+" aria-label="Flèche plus grosse">+</button></div><small>Taille</small></div>`
    + act('nt', 'note', 'Note') + act('len', 'len', 'Allonger') + act('inf', 'inf', 'Infini') + act('dup', 'dup', 'Dupliquer') + act('inv', 'inv', 'Inverser') + act('mid', 'mid', 'Milieu') + act('sty', 'sty', 'Style') + act('lock', 'lock', 'Verrouiller') + act('del', 'del', 'Supprimer', ' id="cvDel" class="del"');
  const sp = document.createElement('div'); sp.className = 'cv-style hide'; sp.id = 'cvStyle';
  /* LA PALETTE (24/12) : trois rangées au lieu de sept. Le champ = couleur et nuance d'un seul geste ; le graphique se range au-dessus, le trait reste sous les yeux. */
  sp.innerHTML = `<div class="cvs-row cvs-c"><button type="button" data-cvcol="" class="auto" aria-label="Revenir au réglage de départ">Auto</button>${upField()}</div>
    <div class="cvs-row"><div class="cvs-seg cvs-w">${[1, 2, 3, 4, 5].map(w => `<button type="button" data-cvw="${w}" aria-label="Épaisseur ${w}"><i style="height:${[0, 1.5, 2.5, 4.5, 6, 8][w]}px"></i></button>`).join('')}</div><div class="cvs-seg cvs-d"><button type="button" data-cvdash="0" aria-label="Plein"><i></i></button><button type="button" data-cvdash="1" aria-label="Tirets"><i class="dash"></i></button><button type="button" data-cvdash="p" aria-label="Points"><i class="dot"></i></button></div><div class="cvs-seg cvs-f hide" id="cvsFill"><button type="button" data-cvfill="0" aria-label="Intérieur vide"><em class="cvs-z"></em></button><button type="button" data-cvfill="1" aria-label="Intérieur rempli"><em class="cvs-z on"></em></button></div></div>
    <div class="cvs-row cvs-who"><div class="cvs-seg cvs-sc" id="cvsScope"><button type="button" data-cvall="0">Ce trait</button><button type="button" data-cvall="1">Toute une UT</button></div><div class="cvs-seg cvs-ut">${CV_UTS.map(u => `<button type="button" data-cvdut="${u}">${u}<i></i></button>`).join('')}</div></div>`;
  above.appendChild(sp);
  new ResizeObserver(() => CV.el.style.setProperty('--pal', sp.offsetHeight + 'px')).observe(sp); /* le graphique se range au-dessus de la palette */
  upFieldInit(sp, (c, fini) => {
    const L = cvDrList(), d = L.find(x => x.id === CV.sel); if (!d) return; const all = cvStyAll(d);
    if (!CV.palO) CV.palO = { col: d.col, us: CV.us };
    if (!fini) { if (all) CV.us = { ...cvUs(), [CV.styU]: { ...cvS(CV.styU), col: c } }; else d.col = c; cvStySync(sp, d); cvLeg(); cvDirty(); return; }
    const o = CV.palO; CV.palO = null; if (all) { CV.us = o.us; cvStyUt(CV.styU, { col: c }); } else { d.col = c; cvDrSet(L); if (d.type === 'arr' && CT) ctSave({ cvArrStyle: { col: d.col, w: d.w, dash: d.dash } }).catch(() => {}); }
    navigator.vibrate?.(8); cvDrChrome(); cvDirty();
  });
  sp.addEventListener('click', e => {
    const L = cvDrList(), d = L.find(x => x.id === CV.sel); if (!d) return;
    const c = e.target.closest('[data-cvcol]'), w = e.target.closest('[data-cvw]'), ds = e.target.closest('[data-cvdash]'), fl = e.target.closest('[data-cvfill]'), ut = e.target.closest('[data-cvdut]'), sc = e.target.closest('[data-cvall]'), all = cvStyAll(d);
    if (sc) { CV.styAll = sc.dataset.cvall === '1'; CV.styU = d.ut; navigator.vibrate?.(6); cvDrChrome(); return; }
    if (ut && all) { CV.styU = ut.dataset.cvdut; navigator.vibrate?.(6); cvDrChrome(); return; }
    if (ut) { /* changer l'UT d'un trait : il se voit sur celle-ci et les plus petites */
      const u = ut.dataset.cvdut; if (u === d.ut) return; if (cvBound().has(d.id) && !d.tol && typeof lnTol === 'function') d.tol = lnTol(d); /* un ordre en dépend : sa tolérance ne change pas */
      d.ut = u; cvDrSet(L); navigator.vibrate?.(8); toast(`Visible en ${u}${u === 'M5' ? '' : ' et sur les UT plus petites'}.`); if (!cvDrVis().includes(d)) CV.sel = null; cvDrChrome(); cvDirty(); return;
    }
    const P = c ? null : w ? { w: Number(w.dataset.cvw) } : ds ? { dash: ds.dataset.cvdash === 'p' ? 'p' : ds.dataset.cvdash === '1' } : fl ? { fill: fl.dataset.cvfill === '1' } : 0;
    if (P === 0) return;
    if (all) { cvStyUt(CV.styU, P); navigator.vibrate?.(6); cvDrChrome(); cvDirty(); return; }
    if (P) Object.assign(d, P); else for (const k of ['col', 'w', 'dash', 'fill']) delete d[k];
    cvDrSet(L); navigator.vibrate?.(6); cvDrChrome(); cvDirty();
    if (d.type === 'arr' && CT) ctSave({ cvArrStyle: { col: d.col, w: d.w, dash: d.dash } }).catch(() => {});
  });
  /* barre « trading » des lignes (horizontale, oblique) : passages numérotés, tolérance de contact, entrée sur la ligne */
  const lb = document.createElement('div'); lb.className = 'cv-lnbar hide'; lb.id = 'cvLnBar';
  lb.innerHTML = `<button type="button" data-cvact="pass"><b class="num">1 2 3</b><small>Passages</small></button><div class="cv-size cv-tol hide"><div><button type="button" data-cvact="tol-" aria-label="Contact plus serré">−</button><button type="button" data-cvact="tol+" aria-label="Contact plus large">+</button></div><small>±</small></div><button type="button" data-cvact="lnent" class="go">${cvIc('bolt')}<small>Entrer sur cette ligne</small></button>`;
  above.appendChild(lb); zone.appendChild(sb);
  lb.addEventListener('click', e => {
    const b = e.target.closest('[data-cvact]'); if (!b) return;
    const L = cvDrList(), d = L.find(x => x.id === CV.sel); if (!d || typeof lnSelAct !== 'function') return;
    if (lnSelAct(b.dataset.cvact, d, L)) { navigator.vibrate?.(8); cvDrChrome(); cvDirty(); }
  });
  sb.addEventListener('click', e => {
    const b = e.target.closest('[data-cvact]'); if (!b) return;
    const L = cvDrList(), d = L.find(x => x.id === CV.sel); if (!d) return;
    const k = b.dataset.cvact;
    if (k === 'del') { if (!d.lock) { cvDrSet(L.filter(q => q.id !== d.id)); CV.sel = null; CV.undo = { inst: CV.inst, d }; navigator.vibrate?.(12); cvDrChrome(); cvDirty(); cvUndoToast(); } return; }
    if (k === 'txt') { ntEdit(d); return; }
    if (k === 'nt') { ntEdit(d, false, true); return; }
    if (k === 'sty') { CV.styOpen = !CV.styOpen; CV.styAll = false; CV.styU = d.ut; cvDrChrome(); return; }
    if (k === 'lock') { if (d.lock) delete d.lock; else d.lock = true; cvDrSet(L); toast(d.type === 'txt' ? (d.lock ? 'Note verrouillée : elle ne bougera plus.' : 'Note libérée : tu peux la déplacer.') : d.lock ? 'Trait verrouillé : il ne bougera plus.' : 'Trait libéré : tu peux le déplacer.'); navigator.vibrate?.(d.lock ? [10, 40, 10] : 8); cvDrChrome(); cvDirty(); return; }
    if (k === 'w-' || k === 'w+') {
      d.w = Math.max(1, Math.min(CV_WMAX, (d.w || 2) + (k === 'w+' ? 1 : -1))); cvDrSet(L);
      if (d.type === 'arr' && CT) ctSave({ cvArrStyle: { col: d.col, w: d.w, dash: d.dash } }).catch(() => {});
    }
    else if (k === 'mid') { if (d.mid) delete d.mid; else d.mid = true; try { localStorage.setItem('cvMid', d.mid ? '1' : ''); } catch { } cvDrSet(L); }
    else if (k === 'end') CV.endMode = !CV.endMode;
    else if (k === 'len' && d.type === 'tri') {
      if (vtBound().has(d.id)) { toast(`Un ordre se sert de ce ${cvFig(d)} : il reste entier. Il se raccourcira une fois l’ordre fini.`, true); return; }
      if (d.t1) CV.lenMode = !CV.lenMode; else { d.t1 = cvTriCut(d); svSet(d); CV.lenMode = true; cvDrSet(L); }
    }
    else if (k === 'inf' && d.type === 'tri') { delete d.t1; CV.lenMode = false; cvDrSet(L); }
    else if (k === 'len') CV.lenMode = !CV.lenMode;
    else if (k === 'inf' && cvIsBox(d)) { if (d.ext) delete d.ext; else d.ext = 1; svSet(d); try { localStorage.setItem('cvBox', d.ext ? '1' : ''); } catch { } cvDrSet(L); }
    else if (k === 'inf' && d.type === 'h') { if (d.t1) { delete d.t1; d.inf = true; } else { delete d.inf; const n = CV.bars.length - 1; if (cvIdxT(d.a.t) > n - 5) d.a = { ...d.a, t: cvHEnd(n - 30) }; d.t1 = cvHEnd(n + 8); } svSet(d); cvDrSet(L); }
    else if (k === 'inf') { const e = cvExt(d); d.ext = e < 2 ? e + 1 : mvHeld(d.id, CV.inst) ? 1 : 0; svSet(d); cvDrSet(L); } /* une ligne dont dépend un ordre ne raccourcit jamais : arrivée au bout, son ordre était retiré de cTrader sans un mot (29/12) */
    else if (k === 'dup') {
      /* copie identique, décalée de quelques pixels vers le bas pour la voir : fais-la glisser où tu veux */
      const dp = CV.yMap ? 26 / (cvPH() - 16) * (CV.yMap.hi - CV.yMap.lo) : 0;
      const c = JSON.parse(JSON.stringify(d)); c.id = 'd' + Date.now().toString(36); c.at = new Date().toISOString(); delete c.lock; delete c.ok; if (c.st === 'a') vtPut(c, '');
      cvPts(c).forEach(q => { c[q].p -= dp; });
      cvDrSet([...L, c]); CV.sel = c.id; CV.lenMode = false; CV.endMode = false; toast('Copie créée : fais-la glisser où tu veux.');
    } else if (k === 'inv') {
      if (d.lock) return;
      /* même angle, pente inversée, dans la même place : les prix des deux points s'échangent */
      const orig = JSON.parse(JSON.stringify(d)), held = mvHeld(d.id, CV.inst), pa = d.a.p; d.a = { ...d.a, p: d.b.p }; d.b = { ...d.b, p: pa }; if (!(held && mvAsk({ d, orig, held }))) cvDrSet(L); /* ligne d'un ordre : la même question qu'au doigt (29/12 : l'ordre partait 130 points plus loin sans rien demander) */
    }
    navigator.vibrate?.(8); cvDrChrome(); cvDirty();
  });
  tb.addEventListener('click', e => {
    const t = e.target.closest('[data-cvtool]');
    if (t) { cvToolSet(t.dataset.cvtool); return; } /* retoucher l'outil en main ne le lâche pas : c'est « Fini » */
    if (e.target.closest('[data-cvpen]')) { CV.toolsOpen = !CV.toolsOpen; if (!CV.toolsOpen) { CV.tool = null; CV.pendA = null; CV.triS = null; } navigator.vibrate?.(6); cvDrChrome(); cvDirty(); }
  });
  /* gestes de tracé : capturés avant la navigation, seulement quand un outil est actif ou qu'on attrape un trait sélectionné */
  if (typeof ordChartGestures === 'function') ordChartGestures(CV.cv); /* lignes du ticket à glisser : avant les traits */
  const cv = CV.cv, own = new Set(), CV_GO = 7;
  const cvEdBack = ed => { if (ed.mode !== 'move') return; for (const k of Object.keys(ed.d)) delete ed.d[k]; Object.assign(ed.d, JSON.parse(JSON.stringify(ed.orig))); };
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => {
    if (own.size) { /* 2ᵉ doigt : si le 1ᵉʳ vient d'arriver (ou n'a rien bougé), c'est un pincé. Rien n'est tracé ni déplacé, l'outil reste en main. Sinon la paume ne dérange pas le trait en cours. */
      const ed = CV.ed; if (own.size > 1 || !ed || !(Date.now() - ed.at < 350 || (ed.mode === 'move' && !ed.go))) { e.stopImmediatePropagation(); return; }
      const id = [...own][0]; own.clear(); cvEdBack(ed); CV.ed = null; cvMagKey = ''; CV.join(id, ed.f); cvDirty(); return;
    }
    if (!CV.bars.length || !CV.yMap) return;
    const p = pt(e); if (p.x > cvPW()) return;
    if (CV.tool) {
      const sn = cvPick(CV.tool, p.x, p.y); if (!sn) return;
      const base = { id: 'd' + Date.now().toString(36), ut: CV.ut, at: new Date().toISOString(), ...vtNew(CV.tool) };
      if (CV.tool === 'arr' && CT && CT.cvArrStyle) { const st = CT.cvArrStyle; if (st.col) base.col = st.col; if (st.w) base.w = st.w; if (st.dash) base.dash = st.dash; }
      if (CV.tool === 'txt') CV.ed = { mode: 'new', f: p, snap: sn, draft: { ...base, type: 'txt', a: { t: sn.t, p: sn.p }, s: '' } }; else
      CV.ed = CV.tool === 'h' ? { mode: 'new', f: p, snap: sn, draft: { ...base, type: 'h', a: { t: sn.t, p: sn.p } } }
        : CV.pendA ? { mode: 'new', f: p, snap: sn, A: CV.pendA, base, draft: cvDraft(base, CV.pendA, { t: sn.t, p: sn.p }) }
        : { mode: 'newA', f: p, p0: p, snap: sn, a: { t: sn.t, p: sn.p }, draft: null, base };
    } else if (CV.sel) {
      const h = cvDrHit(p.x, p.y); if (!h || h.d.id !== CV.sel || h.d.lock) return;
      CV.selEdge = h.edge || 0; CV.ed = { mode: 'move', f: p, p0: p, d: h.d, handle: h.handle, orig: JSON.parse(JSON.stringify(h.d)), snap: null, held: mvHeld(h.d.id, CV.inst) };
    } else return;
    CV.ed.at = Date.now(); own.add(e.pointerId); try { cv.setPointerCapture(e.pointerId); } catch {}
    e.stopImmediatePropagation(); cvDirty();
  }, { capture: true });
  cv.addEventListener('pointermove', e => {
    if (!own.has(e.pointerId)) return;
    e.stopImmediatePropagation();
    const ed = CV.ed; if (!ed) return;
    const p = pt(e); ed.f = p; if (RO.on && ed.p0 && Math.hypot(p.x - ed.p0.x, p.y - ed.p0.y) > 6) roClose();
    if (ed.mode === 'newA') {
      if (Math.hypot(p.x - ed.p0.x, p.y - ed.p0.y) > 12) { const sn = cvPick(CV.tool, p.x, p.y); ed.snap = sn; ed.draft = cvDraft(ed.base, ed.a, { t: sn.t, p: sn.p }); }
    } else if (ed.mode === 'new') {
      const sn = cvPick(ed.draft.type, p.x, p.y); ed.snap = sn;
      if (ed.draft.type === 'h' || ed.draft.type === 'txt') ed.draft.a = { t: sn.t, p: sn.p }; else ed.draft = cvDraft(ed.base, ed.A, { t: sn.t, p: sn.p });
    } else if (ed.mode === 'move') {
      if (!ed.go) { if (Math.hypot(p.x - ed.p0.x, p.y - ed.p0.y) < CV_GO) return; ed.go = true; } /* un doigt qui tremble ne déplace rien (avant : quelques points, sans un mot) */
      const d = ed.d, o = ed.orig;
      if (d.type === 'h' && ed.handle) { /* tirer un bout : le prix ne bouge pas */
        const i = Math.round(cvIdx(Math.min(p.x, cvPW()))), o0 = cvIdxT(d.a.t), o1 = Math.max(cvIdxT(d.t1), svOn(o) ? cvIdx(svX()) : -Infinity); ed.noLoupe = true; ed.snap = null;
        if (ed.handle === 'h0') d.a = { ...d.a, t: cvHEnd(Math.min(i, o1 - 2)) }; else d.t1 = cvHEnd(Math.max(i, o0 + 2));
      }
      else if (d.type === 'txt' && !ed.handle) { ed.noLoupe = true; ed.snap = null; ntMove(d, o, p.x - ed.p0.x, p.y - ed.p0.y); }
      else if (d.type === 'h') { const sn = cvSnap(p.x, p.y); ed.snap = sn; d.a = { t: d.t1 ? d.a.t : sn.t, p: sn.p }; }
      else if (ed.handle === 't1') { /* longueur d'un biseau : le doigt est ramené sur le bord qu'il tire (presque debout, il monte plus qu'il n'avance) ; au bout, il se cale sur la pointe */
        const l = cvEdges(o)[CV.selEdge] || cvEdges(o)[0], ax = cvX(cvIdxT(l.a.t)), ay = cvYp(l.a.p), dx = cvX(cvIdxT(l.b.t)) - ax, dy = cvYp(l.b.p) - ay, k = ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy || 1), [lo, hi] = cvTriLim(o), i = Math.max(lo, cvIdx(ax + dx * k)), full = i >= hi - Math.max(.5, 8 / Math.hypot(dx, dy) * Math.abs(dx) / CV.bw);
        if (full !== !d.t1) navigator.vibrate?.(8); if (full) delete d.t1; else d.t1 = cvTIdx(i); ed.noLoupe = true; ed.snap = null;
      }
      else if (ed.handle === 'ka' || ed.handle === 'kb') {
        /* allonger : on projette le doigt sur la ligne ; les points d'ancrage A et B ne bougent pas, un nouveau bout est créé */
        const ax = cvX(cvIdxT(d.a.t)), ay = cvYp(d.a.p), bx = cvX(cvIdxT(d.b.t)), by = cvYp(d.b.p), dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
        const k = ((p.x - ax) * dx + (p.y - ay) * dy) / L2;
        if (ed.handle === 'kb') d.kb = Math.max(1, k); else d.ka = Math.min(0, k);
        const kk = ed.handle === 'kb' ? d.kb : d.ka; ed.snap = { p: d.a.p + kk * (d.b.p - d.a.p), mag: false };
      }
      else if (ed.handle === 'w') { /* largeur du canal : la parallèle s'aimante au haut / bas de bougie sous le doigt */
        const sn = cvSnap(p.x, p.y), v = sn.p - cvBaseP(d, cvX(cvIdxT(sn.t))), min = 6 / (cvPH() - 16) * (CV.yMap.hi - CV.yMap.lo); ed.snap = sn; if (Math.abs(v) >= min) d.dp = v;
      }
      else if (ed.handle) { const sn = cvPick(d.type, p.x, p.y); ed.snap = sn; const q = { t: sn.t, p: sn.p }; if (!cvIsBox(d) || bxOk({ ...d, [ed.handle]: q })) d[ed.handle] = q; } /* une zone ne s'écrase jamais jusqu'à disparaître */
      else {
        const di = cvIdx(p.x) - cvIdx(ed.p0.x), dp = cvPy(p.y) - cvPy(ed.p0.y);
        cvPts(o).forEach(k => { d[k] = { t: cvTIdx(cvIdxT(o[k].t) + di), p: o[k].p + dp }; }); if (o.t1 && d.type === 'tri') d.t1 = cvTIdx(cvIdxT(o.t1) + di); ed.snap = null; if (cvIsZone(d) || cvIsBox(d)) ed.noLoupe = true;
        if (d.type === 'arr') ed.noLoupe = true; /* flèche glissée en entier : pas de loupe, elle gênerait */
      }
    }
    cvDirty();
  }, { capture: true });
  const up = e => {
    if (!own.has(e.pointerId)) return;
    own.delete(e.pointerId); e.stopImmediatePropagation();
    const ed = CV.ed; CV.ed = null; cvMagKey = '';
    if (ed && e.type === 'pointercancel') { cvEdBack(ed); cvDrChrome(); cvDirty(); return; } /* le téléphone a repris le geste (retour, notification) : ce n'est pas un choix, rien ne change */
    if (ed && ed.mode === 'newA') {
      if (ed.draft) cvDrDone(ed.draft, ed.f.y);
      else { CV.pendA = ed.a; }
    } else if (ed && ed.mode === 'new') {
      CV.pendA = null; cvDrDone(ed.draft, ed.f.y);
    } else if (ed && ed.mode === 'move' && !ed.go) { /* simple toucher sur le trait déjà choisi : rien n'a bougé */
      if (CV.full) { if (!(ed.handle && (CV.lenMode || CV.endMode))) roTap(ed.p0.x, ed.p0.y); return; }
      if (ed.d.type === 'txt' && !ed.handle) { ntEdit(ed.d); return; }
    } else if (ed && ed.mode === 'move' && ed.held && mvAsk(ed)) { /* ligne armée : elle attend sa réponse */ }
    else if (ed && ed.mode === 'move') { cvNorm(ed.d); if (ed.handle && svGrip(ed)) svSet(ed.d); cvDrSet(cvDrList()); }
    cvDrChrome(); cvDirty();
  };
  cv.addEventListener('pointerup', up, { capture: true }); cv.addEventListener('pointercancel', up, { capture: true });
}
