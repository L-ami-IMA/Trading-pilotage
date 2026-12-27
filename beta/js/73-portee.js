/* ==========================================================================
   73. TON OBJECTIF, APRÈS COUP (27/12, 17 h 40, sa demande : « je ne veux pas que ce ratio influence ma prise de position, juste le voir plus tard dans mes stats »)
   RIEN d'ici n'apparaît avant l'entrée : calcul seulement sur une position FERMÉE, à l'ouverture d'Évolution ; affichage seulement là.
   · R visé : objectif de départ face au stop de départ ; touché ou pas ; résultat moyen.
   · Portée : la distance que le prix atteignait au moins 1 fois sur 3 après avoir touché un ancien creux (achat) ou sommet (vente),
     pendant la durée du mode, sur les bougies D'AVANT l'entrée. Sans le stop : un stop large ne la change pas (avec lui, le calcul était faux et instable).
   Gardé dans la fiche : t.reach = { v, m (portée en points, null si moins de 20 cas), n (cas), sig }.
   ========================================================================== */
const PT_MIN = 20, PT_K = 5, PT_DUR = { 'Scalping': 60, 'Day trading': 720, 'Swing': 7200 }; /* minutes ; ses réglages d'abord (styCfg) ; swing : 5 jours de cotation */
const ptMode = t => t.snapshot?.fields?.tMode || t.tMode || '';
function ptIn(t) {
  const I = fmIn(t); if (!I) return null; const p = num(tp0Of(t)), tp = Number.isFinite(p) && I.d * (p - I.e) > 0 ? p : I.tp; if (!Number.isFinite(tp)) return null;
  const mode = ptMode(t) || styOfDur((I.b - I.a) / 6e4), c = styCfg(mode), dur = c && c.dmax > 0 ? c.dmax : PT_DUR[mode] || 720;
  return { ...I, tp, mode, dur, dist: Math.abs(tp - I.e), rv: I.R > 0 ? Math.abs(tp - I.e) / I.R : NaN };
}
/* bougie assez fine pour la durée, sans en demander des milliers */
const ptUt = dur => ['M5', 'M15', 'H1', '4H', 'D1'].find(u => dur * 6e4 / cvPer(u) <= 130) || 'D1';
/* B : bougies closes avant l'entrée ; H : durée en bougies cotées. Un niveau ne sert qu'une fois, connu avant d'être touché, et chaque cas a toute sa durée derrière lui */
function ptCalc(B, d, H) {
  const lo = b => d > 0 ? b.l : -b.h, hi = b => d > 0 ? b.h : -b.l, n = B.length, V = [];
  for (let i = PT_K; i < n - PT_K; i++) {
    const L = lo(B[i]); let ok = true; for (let k = 1; k <= PT_K && ok; k++) if (lo(B[i - k]) <= L || lo(B[i + k]) < L) ok = false; if (!ok) continue;
    let j = i + PT_K + 1; while (j < n && lo(B[j]) > L) j++; if (j + H >= n) continue;
    let m = 0; for (let k = j + 1; k <= j + H; k++) m = Math.max(m, hi(B[k]) - L); V.push(m);
  }
  V.sort((a, b) => b - a); return { n: V.length, m: V.length >= PT_MIN ? V[Math.ceil(V.length / 3) - 1] : null };
}
const ptSig = I => [I.d, I.a, I.dur].join('|');
async function ptMake(c, t) {
  const I = ptIn(t), id = I && ctSymOf(t); if (!id) return; const ut = ptUt(I.dur), P = cvPer(ut);
  const B = (await cvFetch(c, { id }, ut, I.a, 1500)).filter(b => b.t + P <= I.a), q = ptCalc(B, I.d, Math.max(1, Math.round(I.dur * 6e4 / P))), cur = trades.find(x => x.id === t.id); if (!cur) return;
  const u = { ...cur, reach: { v: 1, m: q.m === null ? null : +q.m.toPrecision(6), n: q.n, sig: ptSig(I) } }; await dbPut('trades', u); upsert(trades, u); /* la fiche est relue juste avant d'écrire */
}
/* JAMAIS dans la synchro : elle doit rester légère (essayé le 27/12, elle retardait la lecture des positions). Seulement Évolution ouverte sur Résultats, une position à la fois ; on s'arrête s'il quitte l'écran ou au premier refus */
const PT = { busy: false, at: 0, L: [] };
const ptHere = () => curPage === 'evolution' && !document.hidden && !!$('evPt').offsetParent;
async function ptAsk(done) {
  if (PT.busy || Date.now() - PT.at < 6e4 || typeof ctReady !== 'function' || !ctReady() || !ptHere()) return;
  const L = done.filter(t => { const I = ptIn(t); return I && Date.now() - closedTs(t) < 180 * 864e5 && (!t.reach || t.reach.v !== 1 || t.reach.sig !== ptSig(I)) && ctSymOf(t); }).sort((a, b) => closedTs(b) - closedTs(a)).slice(0, 25); if (!L.length) return;
  PT.busy = true; let n = 0;
  try { const c = await rdConn(); for (const t of L) { if (!ptHere()) break; await ptMake(c, t); n++; await new Promise(r => setTimeout(r, 120)); } } catch { }
  PT.busy = false; PT.at = Date.now(); rdIdle(2e4); if (n && ptHere()) renderEvolution();
}

/* ---------- Évolution, onglet des résultats ---------- */
const PT_B = [['a', 'Moins de 1,5 R visé', 0, 1.5], ['b', 'Entre 1,5 et 3 R', 1.5, 3], ['c', '3 R ou plus', 3, Infinity]];
function ptStatsHtml(done) {
  const D = done.map(t => [t, ptIn(t)]).filter(([t, I]) => I && Number.isFinite(I.rv) && Number.isFinite(jR(t))); if (!D.length) return '';
  const hit = ([t, I]) => Math.max(I.d * (I.x - I.e) / I.R, t.film && t.film.r ? t.film.mfe : 0) >= I.rv - .05;
  const row = (k, l, X) => X.length ? evRow('pt' + k, l, X.filter(hit).length, X.length, { list: X.map(x => x[0]), cls: 'neu', txt: `touché ${evN(X.filter(hit).length, X.length)}`, sub: `${rR(evAvg(X.map(x => x[0])))} par position` }) : '';
  const P = D.filter(([t]) => t.reach && t.reach.m > 0), A = P.filter(([t, I]) => I.dist <= t.reach.m), Z = P.filter(([t, I]) => I.dist > t.reach.m);
  return evSec('Ton objectif', `<div class="ev-c">${PT_B.map(([k, l, a, b]) => row(k, l, D.filter(([, I]) => I.rv >= a && I.rv < b))).join('')}</div>${P.length ? `<div class="ev-c">${row('in', 'Dans la portée du marché', A)}${row('out', 'Plus loin que la portée', Z)}</div><p class="en">La portée : jusqu’où le prix allait, au moins 1 fois sur 3, après avoir touché un ancien creux ou sommet, dans les semaines d’avant.</p>` : ''}`, '<small>jamais montré avant l’entrée</small>');
}
