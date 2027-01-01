/* ==========================================================================
   73. LE REBOND POSSIBLE, ET TON OBJECTIF APRÈS COUP (27/12, 19 h 14, sa demande remise au clair)
   « Un contrôle qui calcule quel rebond en points je peux prendre si c'est le premier passage, en fonction de la volatilité, me le dire dans la prise de décision, puis des stats uniquement dans Évolution. »
   · AVANT l'entrée : le rebond en POINTS et en prix, par passage (étape Trade, Confrontation, verdict). Il INFORME : ni feu orange, ni refus, ni ratio.
   · APRÈS : le ratio R, le TP face à ce rebond, et tes rebonds (bien pris, coupé trop tôt, rendu, pas venu), dans Évolution › Résultats.
   Le calcul (rbCalc) : les anciens creux (achat) ou sommets (vente), repérés par l'appli sur 4 mois de bougies environ (pas ses lignes à lui). À chaque retour du prix : le combientième passage, et jusqu'où ça a rebondi
     pendant la durée du mode, avant que le niveau casse. Mesuré en hauteurs de bougie, puis remis à la volatilité de maintenant. Sans son stop ni ses trades.
   Moins de 20 cas = « pas assez de cas », jamais un chiffre.
   Une fiche garde ce qui lui a été montré (tFx.rb) ; sans cela, t.reach = { v, m, n, sig } est calculé à l'ouverture d'Évolution.
   ========================================================================== */
const PT_MIN = 20, PT_DUR = { 'Scalping': 60, 'Day trading': 720, 'Swing': 7200 }; /* minutes ; ses réglages d'abord (styCfg) ; swing : 5 jours de cotation */
const ptMode = t => t.snapshot?.fields?.tMode || t.tMode || '';
function ptIn(t) {
  const I = fmIn(t); if (!I) return null; const p = num(tp0Of(t)), tp = Number.isFinite(p) && I.d * (p - I.e) > 0 ? p : I.tp; if (!Number.isFinite(tp)) return null;
  const mode = ptMode(t) || styOfDur((I.b - I.a) / 6e4), dur = rbDur(mode);
  return { ...I, tp, mode, dur, p: rbPass(fxParse(t.tFx)), dist: Math.abs(tp - I.e), rv: I.R > 0 ? Math.abs(tp - I.e) / I.R : NaN };
}
/* bougie assez fine pour la durée, sans en demander des milliers */
const ptUt = dur => ['M5', 'M15', 'H1', '4H', 'D1'].find(u => dur * 6e4 / cvPer(u) <= 130) || 'D1';
/* hauteur moyenne d'une bougie, trous compris, sur les RB_W dernières */
const RB_W = 96, RB_K = 5;
function rbAtr(B) { const A = [], R = []; let s = 0; B.forEach((b, i) => { const q = i ? B[i - 1].c : b.c, t = Math.max(b.h, q) - Math.min(b.l, q); R.push(t); s += t; if (i >= RB_W) s -= R[i - RB_W]; A.push(s / Math.min(i + 1, RB_W)); }); return A; }
/* rien du futur : un niveau n'est connu que RB_K bougies après, et chaque cas a toute sa durée derrière lui */
function rbCalc(B, d, H) {
  const n = B.length, A = rbAtr(B), lo = b => d > 0 ? b.l : -b.h, hi = b => d > 0 ? b.h : -b.l, cl = b => d * b.c, V = { 1: [], 2: [], 3: [], all: [] };
  let live = [];
  for (let j = RB_K; j < n; j++) {
    const a = A[j], b = B[j];
    live = live.filter(x => {
      if (cl(b) < x.L - .5 * a) return false; /* cassé : ce n'est plus un niveau */
      if (!x.away) { if (lo(b) > x.L + 1.5 * a) x.away = true; return true; } /* il faut être reparti pour qu'un retour soit un nouveau passage */
      if (lo(b) > x.L + .1 * a) return true; x.away = false; x.p++; if (j + H >= n || !(a > 0)) return true;
      let m = 0; for (let k = j + 1; k <= j + H; k++) { m = Math.max(m, hi(B[k]) - x.L); if (cl(B[k]) < x.L - .5 * a) break; } V[Math.min(3, x.p)].push(m / a); V.all.push(m / a); return true;
    });
    const i = j - RB_K, L = lo(B[i]); if (i < RB_K) continue; let ok = true; for (let k = 1; k <= RB_K && ok; k++) if (lo(B[i - k]) <= L || lo(B[i + k]) < L) ok = false;
    /* un creux au prix d'un niveau encore vivant n'est pas un nouveau niveau : sinon son 2ᵉ passage compterait aussi comme un 1ᵉʳ */
    if (ok && !live.some(x => Math.abs(x.L - L) <= .5 * a)) live.push({ L, p: 0, away: B.slice(i + 1, j + 1).some(q => lo(q) > L + 1.5 * a) });
  }
  const now = A[n - 1] || 0, q = L => { L.sort((x, y) => y - x); const at = f => +(L[Math.ceil(L.length * f) - 1] * now).toPrecision(5); return L.length >= PT_MIN && now > 0 ? { n: L.length, h: at(1 / 2), m: at(1 / 3), L: L.map(v => v * now) } : { n: L.length, h: null, m: null }; };
  return { 1: q(V[1]), 2: q(V[2]), 3: q(V[3]), all: q(V.all) };
}
/* une seule demande, dans les limites de cTrader (14 000 bougies ; 5 semaines en M5, 35 au-dessus) ; refusée = une plage deux fois plus courte */
async function rbFetch(c, sym, ut, to, n) {
  const P = cvPer(ut), J = 864e5, cap = { M5: 34, M15: 240, H1: 240 }[ut] || 360;
  const ask = async j => ((await c.send(CT_PT.BARS, { ctidTraderAccountId: Number(CT.acc), symbolId: sym, period: CV_UT[ut][0], fromTimestamp: Math.floor(to - Math.min(j * J, P * n * 3 + 5 * J)), toTimestamp: Math.floor(to), count: n })).trendbar || []).map(cvBar).filter(b => Number.isFinite(b.t) && Number.isFinite(b.l) && b.t + P <= to).sort((a, b) => a.t - b.t);
  try { return await ask(cap); } catch { return ask(cap / 2); }
}
const rbDur = mode => { const c = styCfg(mode); return c && c.dmax > 0 ? c.dmax : PT_DUR[mode] || 720; };
/* le passage dit dans la fiche ; 0 = un lieu où le passage ne se compte pas */
const rbPass = F => (F.el || []).includes('sr') ? Math.min(3, Number(fpD(F, 'sr').n) || 0) : 0;

/* ---------- avant l'entrée ---------- */
const RBC = { C: {} };
const rbKey = () => { const i = cfV('tInstrument'), d = sgn(cfV('tDirection')), m = cfV('tMode'); return i && d && m ? [i.toUpperCase(), d, m, rbDur(m)].join('|') : ''; };
/* null = rien à dire ; wait ; err ; sinon les chiffres. Une demande par marché, sens et mode, gardée une heure */
function rbGet() {
  const k = rbKey(); if (!k || typeof ctReady !== 'function' || !ctReady()) return null;
  const X = RBC.C[k] || (RBC.C[k] = {}), old = Date.now() - (X.at || 0);
  if (!X.busy && !document.hidden && curPage === 'prepare' && old > (X.err ? 6e4 : 36e5)) {
    const inst = cfV('tInstrument'), [, d, , dur] = k.split('|'), ut = ptUt(+dur); X.busy = true;
    (async () => { const c = await rdConn(), s = await cvSymbol(c, inst); if (!s) throw new Error('instrument inconnu'); X.V = rbCalc(await rbFetch(c, s.id, ut, Date.now(), 8000), +d, Math.max(1, Math.round(dur * 6e4 / cvPer(ut)))); X.err = false; })()
      .catch(() => { X.err = true; }).finally(() => { X.busy = false; X.at = Date.now(); rdIdle(2e4); if (dataLoaded && curPage === 'prepare') { if (fpJudge()) updatePrepareStatus(); else rbSync(); } });
  }
  return X.V || (X.busy ? 'wait' : X.err ? 'err' : 'wait');
}
const RB_N = { 1: '1ᵉʳ passage', 2: '2ᵉ passage', 3: '3ᵉ passage et plus', all: 'Tous passages' };
/* ce qui vaut pour cette fiche : son passage s'il y a assez de cas, sinon tous passages confondus */
function rbFor(F, V) { const p = rbPass(F), own = p ? V[p] : null; return own && own.m ? { k: p, p, ...own } : { k: 'all', p, few: own ? own.n : 0, ...V.all }; }
const rbPx = v => fmPx(v > 500 ? Math.round(v) : v), rbPt = (v, ref) => `${rdNum(ref > 500 ? Math.round(v) : v, ref)} pts`;
/* l'avis sur le TP, en points seulement (19 h 47, son « construit ») : combien de fois le prix est allé jusque-là. Des mots, jamais un blocage ni un ratio */
function rbSay(q, o) {
  const c = q.L.filter(v => v >= o).length, s = c / q.n, k = s >= .42 ? 'ok' : s >= .29 ? 'mid' : 'far'; /* mêmes bornes que les mots : « 1 fois sur 2 » = réaliste, « 1 fois sur 3 » = possible */
  return { k, w: { ok: 'Réaliste', mid: 'Possible', far: 'Loin' }[k], s, f: !c ? `jamais allé jusque-là en ${q.n} fois` : `allé jusque-là ${s >= .58 ? `${Math.min(9, Math.round(10 * s))} fois sur 10` : s >= .42 ? '1 fois sur 2' : s >= .29 ? '1 fois sur 3' : `1 fois sur ${Math.round(1 / s)}`}` };
}
const rbSayHtml = (q, o, E) => { const y = rbSay(q, o); return `<p class="rb-v ${y.k}"><b>${y.w}</b><span>TP à ${rbPt(o, E)} : ${q.k === 'all' ? 'tous passages, ' : ''}le prix est ${y.f}.</span></p>`; };
/* étape Trade : les trois passages côte à côte, avant de choisir l'objectif */
function rbTradeHtml() {
  const V = rbGet(); if (!V || V === 'err') return ''; const E = num(cfV('tEntryPlan')), d = sgn(cfV('tDirection')), o = isTrailPlan() ? NaN : d * (num(cfV('tTarget')) - E), F = fxGet('t'), q0 = V !== 'wait' && E > 0 && o > 0 && F.play !== 'cas' ? rbFor(F, V) : null;
  return `<div class="rb"><h5>Rebond possible<small>atteint 1 fois sur 3</small></h5><div class="rb-g">${[1, 2, 3].map(p => { const q = V[p] || {}, ref = E > 0 ? E : 1000; return `<div><small>${{ 1: '1ᵉʳ passage', 2: '2ᵉ passage', 3: '3ᵉ et +' }[p]}</small>${V === 'wait' ? '<b class="w">…</b><span>je calcule</span>' : q.m ? `<b>${rbPt(q.m, ref)}</b><span>${E > 0 ? rbPx(E + d * q.m) : `${q.n} cas`}</span>` : `<b class="w">—</b><span>${plur(q.n || 0, 'cas')}, trop peu</span>`}</div>`; }).join('')}</div>${q0 && q0.m ? rbSayHtml(q0, o, E) : ''}</div>`;
}
/* Confrontation : son passage, la moitié du temps et une fois sur trois, et son objectif sur le même rail */
function rbHtml() {
  const F = fxGet('t'); if (F.v !== 2 || F.play === 'cas' || !fpLive(F).length || !fpEl(F).every(k => fpOk(F, k))) return '';
  const V = rbGet(), E = num(cfV('tEntryPlan')), T = isTrailPlan() ? NaN : num(cfV('tTarget')), d = sgn(cfV('tDirection')); if (!V || V === 'err' || !(E > 0)) return '';
  if (V === 'wait') return '<div class="rb"><h5>Rebond possible</h5><p class="rb-w">Je calcule sur les derniers mois…</p></div>';
  const q = rbFor(F, V); if (!q.m) return `<div class="rb"><h5>Rebond possible</h5><p class="rb-w">Pas assez de cas pour calculer (${q.n}).</p></div>`;
  const o = d * (T - E), has = o > 0, mx = Math.max(q.m, has ? o : 0) * 1.12, X = v => (100 * v / mx).toFixed(1);
  return `<div class="rb"><h5>Rebond possible<small>${q.k === 'all' ? 'tous passages' : RB_N[q.k]}, ${q.n} cas</small></h5>${q.p && q.k === 'all' ? `<p class="rb-w">${RB_N[q.p]} : trop rare pour calculer (${q.few} cas). Voici tous les passages.</p>` : ''}
    <div class="rb-g two"><div><small>La moitié du temps</small><b>${rbPt(q.h, E)}</b><span>${rbPx(E + d * q.h)}</span></div><div><small>1 fois sur 3</small><b>${rbPt(q.m, E)}</b><span>${rbPx(E + d * q.m)}</span></div></div>
    <div class="rb-r" aria-hidden="true"><i class="a" style="width:${X(q.m)}%"></i><i class="b" style="width:${X(q.h)}%"></i>${has ? `<u style="left:${X(o)}%"></u>` : ''}</div>${has ? rbSayHtml(q, o, E) : ''}</div>`;
}
/* au verdict : une ligne grise, qui n'entre pas dans la couleur */
function rbFact(F, rd) {
  if (F.play === 'cas' || !(rd.E > 0)) return null; const V = rbGet(), o = rd.dir * (rd.T - rd.E); if (!V || typeof V === 'string' || !(o > 0)) return null; const q = rbFor(F, V); if (!q.m) return null;
  return { c: 'reb', v: 'i', t: `TP à ${rbPt(o, rd.E)} : ${rbSay(q, o).w.toLowerCase()}`, s: `${q.k === 'all' ? '' : RB_N[q.k] + ', '}le prix est ${rbSay(q, o).f}`, rb: { p: q.p, k: q.k, h: q.h, m: q.m, n: q.n, s: +rbSay(q, o).s.toFixed(3) } };
}
function rbSync() { if (curPage !== 'prepare') return; const a = $('rbTrade'), b = $('rbFx'); if (a) setHtml(a, notExecuted() ? rbTradeHtml() : ''); if (b) setHtml(b, rbHtml()); }

/* ---------- après coup ---------- */
const ptSig = I => [I.d, I.a, I.dur, I.p].join('|');
async function ptMake(c, t) {
  const I = ptIn(t), id = I && ctSymOf(t); if (!id) return; const ut = ptUt(I.dur), q = rbFor(fxParse(t.tFx), rbCalc(await rbFetch(c, id, ut, I.a, 4000), I.d, Math.max(1, Math.round(I.dur * 6e4 / cvPer(ut))))), cur = trades.find(x => x.id === t.id); if (!cur) return;
  const u = { ...cur, reach: { v: 2, m: q.m, n: q.n, sig: ptSig(I) } }; await dbPut('trades', u); upsert(trades, u); /* la fiche est relue juste avant d'écrire */
}
/* le rebond qui valait à l'entrée : celui qu'il a vu, sinon celui recalculé avec les bougies d'avant */
const ptReach = t => { const r = fxParse(t.tFx).rb; return r && r.m > 0 ? r.m : t.reach && t.reach.v === 2 && t.reach.m > 0 ? t.reach.m : NaN; };
/* JAMAIS dans la synchro : elle doit rester légère (essayé le 27/12, elle retardait la lecture des positions). Seulement Évolution ouverte sur Résultats, une position à la fois ; on s'arrête s'il quitte l'écran ou au premier refus */
const PT = { busy: false, at: 0, L: [], ko: {} }; /* ko : cTrader n'a plus ces bougies, inutile de redemander aujourd'hui */
const ptHere = () => curPage === 'evolution' && !document.hidden && !!$('evPt').offsetParent;
async function ptAsk(done) {
  if (PT.busy || Date.now() - PT.at < 6e4 || typeof ctReady !== 'function' || !ctReady() || !ptHere()) return;
  const L = done.filter(t => { const I = ptIn(t); return I && Date.now() - closedTs(t) < 180 * 864e5 && !(fxParse(t.tFx).rb || {}).m && (!t.reach || t.reach.v !== 2 || t.reach.sig !== ptSig(I)) && ctSymOf(t); }).sort((a, b) => closedTs(b) - closedTs(a)).slice(0, 6), K = done.filter(t => tkMiss(t)).sort((a, b) => closedTs(b) - closedTs(a)).slice(0, 8); if (!L.length && !K.length) return;
  PT.busy = true; let n = 0;
  try { const c = await rdConn(); for (const t of K) { if (!ptHere()) break; try { await filmMake(c, trades.find(x => x.id === t.id) || t); } catch (e) { if (!/bougies|instrument/.test(e.message)) throw e; PT.ko[t.id] = 1; } n++; await new Promise(r => setTimeout(r, 120)); } for (const t of L) { if (!ptHere()) break; await ptMake(c, t); n++; await new Promise(r => setTimeout(r, 120)); } } catch { }
  PT.busy = false; PT.at = Date.now(); rdIdle(2e4); if (n && ptHere()) renderEvolution();
}

/* ---------- TES REBONDS (19 h 47) : bien pris, coupé trop tôt, rendu au marché, pas venu ---------- */
/* calculé avec les bougies du film (40), gardé dans t.film.tk, en points : x = ce que tu as pris, p = le mieux pendant, a = le mieux après ta sortie.
   Après la sortie, on ne compte que ce que tu aurais pu garder : tant que le prix n'est pas revenu à ton entrée (à ton stop si tu es sorti en perte), et pas plus longtemps que ton mode */
function tkCalc(t, I, B, now = Date.now()) {
  const { d, e, a, b } = I, fav = q => d * ((d > 0 ? q.hi : q.lo) - e), adv = q => d * ((d > 0 ? q.lo : q.hi) - e), x = d * (I.x - e), end = Math.min(b + FM_AFTER, Math.max(b, a + rbDur(ptMode(t) || styOfDur((b - a) / 6e4)) * 6e4));
  let p = Math.max(0, x), s = 0, done = now >= end; if (I.how !== 'tp') B.forEach(q => { if (q.t >= a && q.t + q.m <= b) p = Math.max(p, fav(q)); });
  if (I.how === 'sl' && x <= 0) done = true; else { const fl = x > 0 ? 0 : Number.isFinite(I.s0) ? d * (I.s0 - e) : -Infinity; for (const q of B) { if (q.t < b || q.t >= end) continue; if (adv(q) <= fl) { done = true; break; } s = Math.max(s, fav(q)); } }
  const r = v => +v.toPrecision(6); return { v: 1, x: r(x), p: r(p), a: r(s), done };
}
/* un quart = la limite qu'il a acceptée : à moins d'un quart du bout, le rebond est bien pris */
const TK_Q = .25, TK = { ok: ['Bien pris', 'sorti près du bout du rebond'], tot: ['Coupé trop tôt', 'le prix a continué'], mieux: ['Mieux que ton suiveur', 'le prix a continué, mais ton suiveur t’aurait sorti plus mal'], pareil: ['Pareil que ton suiveur', 'le prix a continué, mais ton suiveur t’aurait sorti au même niveau'], tp: ['Objectif atteint', 'le prix est allé plus loin que ton objectif'], heure: ['Fermé à l’heure prévue', 'le prix a continué ensuite'], rendu: ['Rendu au marché', 'tu avais mieux avant de sortir'], non: ['Pas de rebond', 'il n’est pas venu, ou presque pas'] };
/* LE SUIVEUR TRANCHE (01/01, son « Oui ») : fermée à la main, le prix a continué, un suiveur était là (`film.tv`). « Coupé trop tôt » seulement s'il a fait mieux. `att` = il court encore, `libre` = pas touché en 24 h : pas comptées. Son stop déjà au-delà de ta sortie = il fait mieux, quoi qu'il arrive */
const TK_NO = { att: 1, libre: 1 };
function tkTr(f) {
  const g = Number.isFinite(f.kr) ? f.kr - f.xr : Number.isFinite(f.sp) && f.sp - f.xr > .05 ? 1 : NaN; if (!Number.isFinite(g)) return f.done ? 'libre' : 'att';
  return g > .05 ? 'tot' : g < -.05 ? 'mieux' : 'pareil';
}
function tkOf(t) {
  const K = t.film && t.film.tk, I = K && K.v === 1 ? fmIn(t) : null; if (!I || fxParse(t.tFx).play === 'cas') return null;
  const p0 = num(tp0Of(t)), tp = Number.isFinite(p0) && I.d * (p0 - I.e) > 0 ? p0 : I.tp, ref = Number.isFinite(tp) ? Math.abs(tp - I.e) : I.R; if (!(ref > 0)) return null;
  const { x, p, a } = K, top = Math.max(p, a), kept = top > 0 ? Math.max(0, x) / top : 0;
  const k = x > 0 ? (top < TK_Q * ref ? 'non' : kept >= 1 - TK_Q ? 'ok' : a >= p ? 'tot' : 'rendu') : p >= ref / 2 ? 'rendu' : a >= (1 - TK_Q) * ref ? 'tot' : 'non';
  return { k: k === 'tot' && I.how === 'time' ? 'heure' : k === 'tot' && (I.how === 'tp' || (Number.isFinite(tp) && x >= .98 * ref)) ? 'tp' : k === 'tot' && t.film.tv ? tkTr(t.film) : k, x, top, kept, done: K.done }; /* l'heure ou son objectif a fermé, pas lui : jamais « coupé trop tôt » */
}
const tkMiss = t => { const K = t.film && t.film.tk; return isClosed(t) && !PT.ko[t.id] && Date.now() - closedTs(t) < 180 * 864e5 && (!(K && K.v === 1 && (K.done || Date.now() - closedTs(t) < 6e5)) || fmOld(t) || (t.film.tv && !t.film.done && Date.now() - closedTs(t) > FM_AFTER + 6e5)) && !!fmIn(t) && !!ctSymOf(t); };
function tkStatsHtml(done) {
  const A = done.map(t => [t, tkOf(t)]).filter(x => x[1]), D = A.filter(x => !TK_NO[x[1].k]), n = D.length, no = k => A.filter(x => x[1].k === k).length, a = no('att'), l = no('libre'); if (!A.length) return '';
  const wait = a + l ? `<p class="en">Pas ${a + l > 1 ? 'comptées' : 'comptée'} : ${[a ? `${plur(a, 'position')} où ton suiveur court encore` : '', l ? `${plur(l, 'position')} où il n’a pas été touché en 24 h` : ''].filter(Boolean).join(', ')}.</p>` : ''; if (!n) return evSec('Tes rebonds', wait); const V = D.filter(x => x[1].k !== 'non'), pc = L => Math.round(100 * L.reduce((a, x) => a + x[1].kept, 0) / L.length);
  return evSec('Tes rebonds', `<div class="ev-c">${Object.keys(TK).map(k => { const X = D.filter(x => x[1].k === k); return X.length ? evRow('tk' + k, TK[k][0], X.length, n, { list: X.map(x => x[0]), cls: k === 'ok' || k === 'tp' ? 'ok' : 'neu', sub: TK[k][1] + (k === 'tot' || k === 'heure' || k === 'tp' ? ` : il restait ${100 - pc(X)} % du rebond` : k === 'rendu' ? ` : ${100 - pc(X)} % rendus` : '') }) : ''; }).join('')}</div>${n < 20 ? `<p class="en">${plur(n, 'position')} : encore peu pour en tirer une règle.</p>` : ''}${wait}`, V.length >= 5 ? `<small>tu gardes ${pc(V)} % du rebond</small>` : '');
}
/* dans la fiche fermée, sous le film : en points. Quand le suiveur tranche (`tkTr`), sa réponse est juste dessous, dans le verdict : rien de plus ici (01/01 : la phrase le contredisait) */
function tkLine(t) {
  const K = tkOf(t); if (!K) return ''; const I = fmIn(t), P = v => rbPt(v, I.e), mute = TK_NO[K.k] || K.k === 'mieux' || K.k === 'pareil', end = K.done ? '' : ' pour l’instant';
  if (K.k === 'non') return `<p class="fm-n tk">Rebond : pas venu, ou presque pas${K.done ? '' : ', pour l’instant'}.</p>`;
  const got = `tu ${K.x > 0 ? `en as pris <b>${P(K.x)}</b>` : 'n’en as rien gardé'}`;
  return `<p class="fm-n tk">${mute ? `Rebond de <b>${P(K.top)}</b>${end}, ${got}.` : `Rebond de <b>${P(K.top)}</b>, ${got}. ${TK[K.k][0]}${K.done ? '.' : ', pour l’instant.'}`}</p>`;
}

/* ---------- Évolution, onglet des résultats ---------- */
const PT_B = [['z', 'Moins de 1 R visé', 0, .995], ['a', 'Entre 1 et 1,5 R', .995, 1.5], ['b', 'Entre 1,5 et 3 R', 1.5, 3], ['c', '3 R ou plus', 3, Infinity]];
function ptStatsHtml(done) {
  const D = done.map(t => [t, ptIn(t)]).filter(([t, I]) => I && Number.isFinite(I.rv) && Number.isFinite(jR(t))); if (!D.length) return tkStatsHtml(done);
  const hit = ([t, I]) => Math.max(I.d * (I.x - I.e) / I.R, t.film && t.film.r ? t.film.mfe : 0) >= I.rv - .05;
  const row = (k, l, X) => X.length ? evRow('pt' + k, l, X.filter(hit).length, X.length, { list: X.map(x => x[0]), cls: 'neu', txt: `touché ${evN(X.filter(hit).length, X.length)}`, sub: `${rR(evAvg(X.map(x => x[0])))} par position. Équilibre : touché ${Math.min(X.length, Math.ceil(X.reduce((a, [, I]) => a + 1 / (1 + I.rv), 0) - 1e-9))} sur ${X.length}` }) : '';
  const P = D.filter(([t]) => ptReach(t) > 0), A = P.filter(([t, I]) => I.dist <= ptReach(t)), Z = P.filter(([t, I]) => I.dist > ptReach(t));
  return tkStatsHtml(done) + evSec('Ton TP', `<div class="ev-c">${PT_B.map(([k, l, a, b]) => row(k, l, D.filter(([, I]) => I.rv >= a && I.rv < b))).join('')}</div>${P.length ? `<div class="ev-c">${row('in', 'Dans le rebond habituel', A)}${row('out', 'Plus loin que le rebond habituel', Z)}</div><p class="en">Rebond habituel : la distance que le prix atteignait 1 fois sur 3, à ce passage et avec la volatilité de ce jour-là.</p>` : ''}`, '<small>R visé et résultat</small>');
}
