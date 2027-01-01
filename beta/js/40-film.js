/* ==========================================================================
   40. LE FILM D'UNE POSITION (23/12, à sa demande : « ce qui continue après n'apparaît pas »)
   Le vrai trajet du prix, relu chez cTrader : un peu avant, pendant, puis 24 h après la sortie.
   · Trois temps, chacun à son échelle : avant (étroit), pendant (large), après (en gris).
   · Stop, entrée et objectif bien visibles, à leur place réelle sur le prix (vente : objectif en bas).
   · Trois réponses : jusqu'où c'est allé contre toi, pour toi, et ce que garder aurait donné.
   Dessin gardé dans meta `film-<id>` (refait si les niveaux changent) ; résumé dans la fiche : t.film. Calculs prudents :
   minutes entières seulement, stop testé avant l'objectif dans une même bougie, prix bid (spread non compté).
   ========================================================================== */
/* LE SUIVEUR CONTINUE SANS TOI (31/12, sa question : « il va simuler le stop suiveur ? »). Fermée à la main (ou par l'heure) alors qu'un suiveur était prévu ou en marche : après la sortie, son stop continue de suivre, minute par minute.
   Avant : le film figeait le stop à son dernier niveau, et la carte « Écart au plan » refaisait un autre calcul depuis l'entrée : deux réponses sur la même page. Maintenant un seul calcul, ici ; la carte le lit (`exitm.trailCmp`).
   `fmTrail` = le réglage : { be, act, dist } en R (sortie prévue) ou { D } en points (réglé à la main). `fmStep` = le stop après un meilleur prix, jamais en arrière. Le stop part de celui qui était EN PLACE à la sortie. */
function fmTrail(t, I) {
  if (!['manual', 'time', ''].includes(I.how)) return null; const m = t.trailMan ? num(t.trailMan.D) : NaN; if (m > 0) return { D: m };
  const P = exitPlanOf(t); return P.mode === 'tp' || !(I.R > 0) ? null : { be: P.be, act: P.act, dist: P.dist };
}
const fmUp = (d, a, b) => !Number.isFinite(a) ? b : !Number.isFinite(b) ? a : d > 0 ? Math.max(a, b) : Math.min(a, b);
/* au moment de la sortie : { stop, best } ; best = le meilleur prix que ce suiveur a vu */
function fmTr0(I, best) {
  const { d, e, R, tr } = I, s1 = Number.isFinite(I.s1) ? I.s1 : I.s0; if (tr.D) return { D: tr.D, stop: s1, best: s1 + d * tr.D }; /* réglé en route : son meilleur prix se lit dans son stop */
  const D = tr.dist * R, on = d * (best - e) / R >= tr.act, gap = d * (best - s1), X = { D: on && gap > 0 && gap < D * .9 ? gap : D, stop: s1, best }; X.stop = fmStep(I, X); return X; /* stop rapproché à la main : cTrader suit ensuite à cette distance-là */
}
function fmStep(I, X) {
  const { d, e, R, tr } = I; if (tr.D) return fmUp(d, X.stop, X.best - d * X.D); const g = d * (X.best - e) / R; let s = X.stop;
  if (Number.isFinite(tr.be) && g >= tr.be) s = fmUp(d, s, e); if (g >= tr.act) s = fmUp(d, s, X.best - d * X.D); return s;
}
/* le prix à partir duquel ce suiveur ferait mieux que ta sortie (ou l'objectif, s'il est plus près) ; NaN = inconnu. D = la distance suivie */
function fmBeat(I, D) {
  const { d, e, x, R, tr, tp } = I, far = (a, b) => d * (a - b) > 0 ? a : b, near = (a, b) => d * (a - b) > 0 ? b : a; if (!tr || !(D > 0)) return NaN;
  let v = x + d * D; if (!tr.D) { v = far(v, e + d * tr.act * R); if (Number.isFinite(tr.be) && d * (e - x) > 0) v = near(v, e + d * tr.be * R); }
  return Number.isFinite(tp) && d * (tp - x) > 0 ? near(v, tp) : v;
}
/* une ancienne fiche, jugée avec le stop figé : à refaire */
const fmOld = t => !!(t.film && !t.film.tv) && !!(fmIn(t) || {}).tr;
const FM_AFTER = 24 * 36e5, FM_N = [16, 66, 46];
var FM = { cur: '', busy: {}, err: {}, D: {} };
function fmIn(t) {
  const d = sgn(t.tDirection), e = num(t.tEntryActual), x = num(t.tExitActual), s0 = num(stop0(t) || t.tStop), a = t.ct && t.ct.openTs ? Number(t.ct.openTs) : execTsOf(t), b = t.ct && t.ct.closeTs ? Number(t.ct.closeTs) : toTs(t.tExitAt || t.closedAt), R = Math.abs(e - s0);
  if (!isClosed(t) || !d || !(e > 0) || !(x > 0) || !(b > a)) return null;
  const s1 = num(t.tStop), tA = num(t.tTarget), t0 = num(tp0Of(t)), tp = [tA, t0].find(v => Number.isFinite(v) && d * (v - e) > 0), hasR = R > 0 && d * (e - s0) > 0;
  const I = { d, e, x, a, b, s0: hasR ? s0 : NaN, s1: Number.isFinite(s1) && s1 > 0 ? s1 : hasR ? s0 : NaN, tp: tp ?? NaN, R: hasR ? R : NaN, how: t.exitm?.how || '', sig: [e, x, hasR ? s0 : '', s1, tp ?? '', a, b, (t.exitm?.how || '').replace('time', 'manual')].join('|') };
  I.tr = fmTrail(t, I); if (I.tr) I.sig += '|T2,' + Object.values(I.tr).join(); return I;
}
/* ce que TU as fait pendant : clôtures partielles, renforts, objectif ou stop de départ différents de la fiche.
   Heures exactes chez cTrader ; sinon la fiche (le partiel se place alors au premier passage du prix, `ts` vide). */
function fmMoves(t, I = fmIn(t)) {
  if (!I) return []; const M = [], em = t.exitm || {}, sf = t.snapshot?.fields || {}, r = v => I.R > 0 ? I.d * (v - I.e) / I.R : NaN;
  const D = t.ct && t.ct.posId && typeof CT !== 'undefined' && CT && CT.deals ? Object.values(CT.deals).filter(x => String(x.positionId) === String(t.ct.posId) && ctOk(x)).sort((a, b) => a.executionTimestamp - b.executionTimestamp) : [];
  const vol = x => Number(x.filledVolume ?? x.volume) || 0, lot = Number(((CT && CT.syms) || {})[D[0]?.symbolId]?.lotSize) || 100, op = D.filter(x => !x.closePositionDetail), cl = D.filter(x => x.closePositionDetail), tot = (I.live ? op : cl).reduce((a, x) => a + vol(x), 0);
  if (op.length) op.slice(1).forEach(x => M.push({ k: 'add', ts: Number(x.executionTimestamp), px: Number(x.executionPrice), q: vol(x) / lot }));
  else (t.addsLog || []).forEach(a => { if (num(a.px) > 0) M.push({ k: 'add', ts: toTs(a.at), px: num(a.px), q: Number(a.lot) }); });
  if (I.live && cl.length && tot > 0) cl.forEach(x => M.push({ k: 'part', ts: Number(x.executionTimestamp), px: Number(x.executionPrice), pct: Math.round(100 * vol(x) / tot) })); /* encore ouverte : tout ce qui est fermé est un partiel */
  else if (!I.live && cl.length > 1 && tot > 0) { cl.slice(0, -1).forEach(x => M.push({ k: 'part', ts: Number(x.executionTimestamp), px: Number(x.executionPrice), pct: Math.round(100 * vol(x) / tot) })); const z = cl[cl.length - 1]; M.push({ k: 'rest', px: Number(z.executionPrice), pct: Math.round(100 * vol(z) / tot) }); }
  else if (em.part === 'yes' && num(em.partPrice) > 0) M.push({ k: 'part', ts: 0, px: num(em.partPrice), pct: num(em.partPct) > 0 ? num(em.partPct) : 0 });
  if (!M.some(m => m.k === 'add') && Number(t.tAdds) > 0) M.push({ k: 'add', ts: 0, px: NaN, n: Number(t.tAdds) });
  /* niveaux de la fiche contre niveaux réels : une ligne suivie n'est pas un écart (stop0 / tp0Of) */
  const tol = I.R > 0 ? I.R * 0.05 : I.e * 1e-4, pT = t.stopLn || t.tpLn ? NaN : num(sf.tTarget), rT = num(t.tTarget), pS = t.stopLn ? NaN : num(sf.tStop), rS0 = num(t.stopInit);
  if (pT > 0 && rT > 0 && I.d * (pT - I.e) > 0 && Math.abs(pT - rT) > tol) M.push({ k: 'tp', px: pT, to: rT, near: I.d * (rT - pT) < 0 });
  if (pS > 0 && rS0 > 0 && I.d * (I.e - pS) > 0 && Math.abs(pS - rS0) > tol) M.push({ k: 'sl', px: pS, to: rS0, near: I.d * (rS0 - pS) > 0 });
  return M.map(m => ({ ...m, r: r(m.px), rTo: r(m.to) }));
}
const FM_G = { add: '<circle r="7" class="ga"/><path d="M-3.500 0h7M0-3.500v7" class="gp"/>', part: '<circle r="7" class="gc"/><path d="M0-7a7 7 0 0 1 0 14Z" class="gh"/>', tp: '<path d="M-8 0h16" class="gt"/>', sl: '<path d="M-8 0h16" class="gs"/>' };
function fmMovesHtml(t, I = fmIn(t)) {
  const M = fmMoves(t, I); if (!M.length) return ''; const R = v => Number.isFinite(v) && I.R > 0 ? ` <em>${rR(v)}</em>` : '', at = ts => ts ? `${fmHM(ts, I.a)}, ` : '', rest = M.find(m => m.k === 'rest'), n = M.filter(m => m.k === 'part').length;
  const L = M.filter(m => m.k !== 'rest').map(m => m.k === 'part' ? ['part', I.live ? `${m.pct} % déjà fermés` : `${m.pct ? `${m.pct} % fermés` : 'Une partie fermée'} avant la fin`, `${at(m.ts)}à ${fmPx(m.px)}${R(m.r)}${rest && n === 1 ? `, le reste à ${fmPx(rest.px)}${R(rest.r)}` : ''}`]
    : m.k === 'add' ? ['add', Number.isFinite(m.px) ? `Renfort${m.q > 0 ? ` de ${String(+m.q.toFixed(2)).replace('.', ',')} lot` : ''}` : plur(m.n, 'renfort'), Number.isFinite(m.px) ? `${at(m.ts)}à ${fmPx(m.px)}. L’entrée dessinée est ta moyenne.` : 'L’entrée dessinée est ta moyenne.']
    : [m.k, m.k === 'tp' ? `Objectif ${m.near ? 'rapproché' : 'éloigné'}` : `Stop de départ plus ${m.near ? 'serré' : 'large'} que prévu`, `ta fiche disait ${fmPx(m.px)}${m.k === 'tp' ? R(m.r) : ''}, tu as mis ${fmPx(m.to)}${m.k === 'tp' ? R(m.rTo) : ''}`]);
  if (rest && n > 1) L.push(['part', `Le reste, ${rest.pct} %`, `à ${fmPx(rest.px)}${R(rest.r)}`]);
  return `<ul class="fm-m">${L.map(([k, b, s]) => `<li><svg viewBox="-10 -10 20 20" aria-hidden="true">${FM_G[k]}</svg><span><b>${b}</b><small>${s}</small></span></li>`).join('')}</ul>`;
}
/* durée d'une bougie selon la longueur de la position */
const fmPer = ms => ms <= 26 * 36e5 ? [1, 1] : ms <= 6 * 864e5 ? [5, 5] : ms <= 20 * 864e5 ? [7, 15] : [9, 60];
/* bougies lues chez cTrader, rangées dans `out` par heure */
async function fmBars(c, sym, per, from, to, out) {
  for (let f = from; f < to; f += 864e5 * (per[1] > 1 ? 7 : 1)) {
    const r = await c.send(CT_PT.BARS, { ctidTraderAccountId: Number(CT.acc), symbolId: sym, period: per[0], fromTimestamp: Math.floor(f), toTimestamp: Math.floor(Math.min(to, f + 864e5 * (per[1] > 1 ? 7 : 1))) });
    (r.trendbar || []).forEach(b => { const lo = Number(b.low) / 1e5; if (!(lo > 0)) return; out.set(b.utcTimestampInMinutes * 6e4, { t: b.utcTimestampInMinutes * 6e4, m: per[1] * 6e4, lo, hi: lo + Number(b.deltaHigh || 0) / 1e5, c: lo + Number(b.deltaClose || 0) / 1e5 }); });
    await new Promise(r => setTimeout(r, 90));
  }
}
async function fmFetch(c, t, I) {
  const sym = ctSymOf(t); if (!sym) throw new Error('instrument inconnu chez cTrader');
  const [P, m] = fmPer(I.b - I.a), pre = Math.min(6 * 36e5 * Math.max(1, m), Math.max(15 * m * 6e4, (I.b - I.a) * 0.25)), out = new Map();
  await fmBars(c, sym, [P, m], I.a - pre, I.b, out); await fmBars(c, sym, [1, 1], I.b, Math.min(Date.now(), I.b + FM_AFTER), out);
  return [...out.values()].sort((p, q) => p.t - q.t);
}
/* tout ce qu'on peut dire de ce trajet, sans l'embellir */
function fmCalc(I, B, now = Date.now()) {
  const { d, e, x, a, b, R } = I, fav = q => d > 0 ? q.hi : q.lo, adv = q => d > 0 ? q.lo : q.hi, u = R > 0 ? R : Math.abs(x - e) || e * 0.001, r = v => +(d * (v - e) / u).toFixed(3);
  const du = B.filter(q => q.t >= a && q.t + q.m <= b), af = B.filter(q => q.t >= b);
  let mfe = Math.max(0, r(x)), mae = Math.min(0, r(x)), mfeT = r(x) > 0 ? b : a, maeT = r(x) < 0 ? b : a;
  du.forEach(q => { const f = r(fav(q)), g = r(adv(q)); if (f > mfe) { mfe = f; mfeT = q.t; } if (g < mae) { mae = g; maeT = q.t; } });
  /* sorti par un niveau : le prix n'a pas pu aller plus loin que lui avant la sortie */
  if (I.how === 'sl' && r(x) < 0) { mae = r(x); maeT = b; } if (I.how === 'tp') { mfe = r(x); mfeT = b; }
  const F = { v: 1, u: R > 0 ? 'R' : '', xr: r(x), mfe, mae, mfeT, maeT, few: du.length < 2, rtp: Number.isFinite(I.tp) ? r(I.tp) : null, k: '', kt: 0, kr: null, best: r(x), worst: r(x), bestT: b, worstT: b, done: now >= b + FM_AFTER, end: b };
  /* « et si tu avais gardé ? » : ton stop en place et ton objectif, ou jusqu'au retour à l'entrée si l'objectif est déjà pris */
  const tpHit = I.how === 'tp', lvS = tpHit ? e : Number.isFinite(I.s1) && d * (x - I.s1) > 0 ? I.s1 : I.s0, lvT = tpHit ? NaN : I.tp, slOut = I.how === 'sl' && r(x) < 0;
  const X0 = I.tr ? fmTr0(I, e + d * F.mfe * u) : null, X = X0 && Number.isFinite(X0.stop) ? X0 : null; if (X) { F.S = [[Math.round(b / 6e4), X.stop]]; F.sp = X.stop; F.D = X.D; }
  for (const q of af) {
    F.end = q.t + q.m; const f = r(fav(q)), g = r(adv(q));
    if (X && d * (adv(q) - X.stop) <= 0) { F.k = Math.abs(X.stop - e) < u * .005 ? 'be' : X.stop === I.s0 ? 'sl' : 'trail'; F.kt = q.t; F.kr = r(X.stop); F.worst = Math.min(F.worst, F.kr); break; }
    if (slOut) { if (g < F.worst) { F.worst = g; F.worstT = q.t; } if (f > F.best) { F.best = f; F.bestT = q.t; } if (Number.isFinite(lvT) && d * (fav(q) - lvT) >= 0) { F.k = 'tp'; F.kt = q.t; F.kr = r(lvT); break; } continue; }
    if (!X && Number.isFinite(lvS) && d * (adv(q) - lvS) <= 0) { F.k = tpHit ? 'back' : 'sl'; F.kt = q.t; F.kr = r(lvS); F.worst = Math.min(F.worst, r(lvS)); break; }
    if (f > F.best) { F.best = f; F.bestT = q.t; } if (g < F.worst) { F.worst = g; F.worstT = q.t; }
    if (Number.isFinite(lvT) && d * (fav(q) - lvT) >= 0) { F.k = 'tp'; F.kt = q.t; F.kr = r(lvT); break; }
    if (X && d * (fav(q) - X.best) > 0) { X.best = fav(q); const s = fmStep(I, X); if (s !== X.stop) { X.stop = s; F.sp = s; const z = F.S.at(-1), m = Math.round(q.t / 6e4) + 1; if (d * (s - z[1]) > u * .05) F.S.push([m, s]); } } /* une marche tous les 0,05 R : le dessin, pas le calcul */
  }
  if (X && F.S.at(-1)[1] !== X.stop) F.S.push([Math.round((F.kt || F.end) / 6e4), X.stop]);
  F.last = af.length ? r(af[af.length - 1].c) : null;
  if (F.k) F.done = true; if (!F.k && F.done) F.k = 'none'; if (!F.k) F.k = 'wait';
  if (F.kt) F.end = F.kt; return F;
}
/* bougies regroupées : [minute, bas, haut, clôture] */
function fmPack(I, B, F) {
  const cut = F.kt ? Math.min(I.b + FM_AFTER, F.kt + Math.max(20 * 6e4, (F.kt - I.b) * 0.18)) : I.b + FM_AFTER, G = [B.filter(q => q.t + q.m <= I.a), B.filter(q => q.t + q.m > I.a && q.t < I.b), B.filter(q => q.t >= I.b && q.t <= cut)];
  return G.map((L, i) => { const n = Math.min(FM_N[i], L.length), out = []; for (let k = 0; k < n; k++) { const S = L.slice(Math.floor(k * L.length / n), Math.floor((k + 1) * L.length / n)); if (S.length) out.push([Math.round(S[0].t / 6e4), +Math.min(...S.map(q => q.lo)).toFixed(5), +Math.max(...S.map(q => q.hi)).toFixed(5), +S[S.length - 1].c.toFixed(5)]); } return out; });
}
async function filmMake(c, t) {
  const I = fmIn(t); if (!I) return null; const B = await fmFetch(c, t, I); if (!B.some(q => q.t + q.m > I.a && q.t < I.b + 6e4)) throw new Error('cTrader n’a plus les bougies de cette date');
  const F = fmCalc(I, B), rec = { id: 'film-' + t.id, sig: I.sig, at: Date.now(), F, G: fmPack(I, B, F) }; await dbPut('meta', rec); FM.D[t.id] = rec;
  const cur = trades.find(q => q.id === t.id) || t, s = { k: F.k, mfe: F.mfe, mae: F.mae, xr: F.xr, kr: F.kr, last: F.last, best: F.best, worst: F.worst, done: F.done, r: F.u === 'R', ...(I.tr ? { tv: 2, sp: F.S ? +(I.d * (F.sp - I.e) / g0(I)).toFixed(3) : null } : {}), tk: tkCalc(t, I, B) };
  const P = fmCmp(cur, I, F); if (P || JSON.stringify(cur.film) !== JSON.stringify(s)) { const u = { ...cur, film: s, ...P }; await dbPut('trades', u); upsert(trades, u); }
  return rec;
}
/* l'écart au plan de sortie, lu par la carte de la fiche : la même réponse que le film. Rien à dire tant qu'aucune minute n'a passé */
function fmCmp(t, I, F) {
  if (!I.tr || I.tr.D || I.how !== 'manual' || !F.u) return null; const sim = F.kr ?? F.last, real = rReal(t) ?? F.xr, C = t.exitm.trailCmp; if (!Number.isFinite(sim) || (C && C.v === 2 && C.final === F.done && Math.abs(C.sim - sim) < .005)) return null;
  const at = new Date().toISOString(), o = { exitm: { ...t.exitm, trailCmp: { v: 2, sim, real, diff: real - sim, final: F.done, at } } };
  if (F.done) o.events = [...(t.events || []), { date: at, label: `🪜 Plan prévu (${exitPlanOf(t).label}) : ${F.kr === null ? `pas touché en 24 h, il serait à ${rR(sim)}` : `il aurait fait ${rR(sim)}`}, tu as fait ${rR(real)} en sortant à la main${C && C.final ? ' (recalculé)' : ''}` }]; return o;
}
const fmOk = (rec, I) => !!rec && !!I && rec.sig === I.sig && rec.F && rec.F.v === 1 && (rec.F.done || Date.now() - rec.at < 10 * 6e4);
/* à la synchro : les dernières positions fermées, pour les avoir même hors ligne */
async function filmScan(c) {
  const now = Date.now(), L = trades.filter(t => isClosed(t) && now - closedTs(t) < 14 * 864e5 && (!(t.film && t.film.done) || fmOld(t)) && fmIn(t) && ctSymOf(t)).sort((a, b) => closedTs(b) - closedTs(a)).slice(0, 4);
  for (const t of L) { const rec = FM.D[t.id] || await dbGet('meta', 'film-' + t.id).catch(() => null); if (fmOk(rec, fmIn(t))) continue; try { await filmMake(c, t); } catch { } }
}

/* ---------- le dessin ---------- */
const fmHM = (ts, ref) => { const D = new Date(ts); return (ref && dayOf(ts) !== dayOf(ref) ? D.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '') + ' ' : '') + D.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
const fmPx = v => Number(v).toLocaleString('fr-FR', { maximumFractionDigits: v > 1000 ? 1 : v > 20 ? 2 : 5 });
const fmR = (F, v) => F.u ? rR(v) : '', fmR1 = v => `${v >= .05 ? '+' : v <= -.05 ? '−' : ''}${frN(Math.abs(v), 1).replace(',0', '')} R`;
function fmGeo(I, rec) {
  const { G, F } = rec, W = 340, H = 236, L = 4, Rg = 86, T = 16, Bt = 24, X1 = W - Rg, has = G[2].length > 0, wP = G[0].length ? 0.12 : 0, xa = L + (X1 - L) * wP, xb = has ? L + (X1 - L) * 0.64 : X1 - 8;
  const u = I.R > 0 ? I.R : Math.abs(I.x - I.e) || I.e * 0.001, all = G.flat(), lv = [I.e, I.x, I.s0, I.tp, I.live ? I.s1 : NaN].filter(Number.isFinite);
  let lo = Math.min(...lv, ...G[1].map(q => q[1])), hi = Math.max(...lv, ...G[1].map(q => q[2])); const span = hi - lo || u, lo2 = Math.min(lo, ...all.map(q => q[1])), hi2 = Math.max(hi, ...all.map(q => q[2])); /* après la sortie : on montre, sans écraser le trade */
  lo = Math.max(lo2, lo - span * 1.5); hi = Math.min(hi2, hi + span * 1.5); const sp = hi - lo, ed = v => Number.isFinite(v) && Math.abs(v - lo) < sp * .08 ? 'lo' : Number.isFinite(v) && Math.abs(v - hi) < sp * .08 ? 'hi' : '', E = [ed(I.e + I.d * F.mfe * u), ed(I.e + I.d * F.mae * u)], pd = k => sp * (E.includes(k) ? .12 : .04); /* le meilleur ou le pire moment tout au bord : la place de son étiquette, sinon elle couvre son point */ const p0 = pd('lo'), p1 = pd('hi'); lo -= p0; hi += p1;
  const Y = v => T + (hi - Math.max(lo, Math.min(hi, v))) / (hi - lo) * (H - T - Bt), seg = [[L, xa], [xa, xb], [xb, X1]], X = (i, k) => { const [p, q] = seg[i], n = G[i].length; return p + (q - p) * (k + 0.5) / Math.max(1, n); };
  const at = ts => { const m = ts / 6e4; for (let i = ts >= I.b ? 2 : 1; i <= 2; i++) { const S = G[i]; if (!S.length) continue; let k = 0; while (k < S.length - 1 && S[k + 1][0] <= m) k++; return X(i, k); } return xb; };
  return { W, H, L, X1, T, Bt, xa, xb, has, Y, X, at, u };
}
function fmSvg(t, I, rec) {
  const T0 = 16;
  const { G, F } = rec, g = fmGeo(I, rec), { W, H, L, X1, xa, xb, Y, X, at } = g, f = v => v.toFixed(1), rk = v => I.R > 0 ? rS(I.d * (v - I.e) / I.R) : '';
  const band = i => G[i].length < 2 ? '' : `<path class="b b${i}" d="M${G[i].map((q, k) => `${f(X(i, k))} ${f(Y(q[2]))}`).join('L')}L${[...G[i]].map((q, k) => [q, k]).reverse().map(([q, k]) => `${f(X(i, k))} ${f(Y(q[1]))}`).join('L')}Z"/>`;
  const P = [G[0].map((q, k) => [X(0, k), q[3]]), G[1].map((q, k) => [X(1, k), q[3]]), G[2].map((q, k) => [X(2, k), q[3]])]; if (P[0].length) P[0].push([xa, I.e]); P[1] = [[xa, I.e], ...P[1].slice(0, P[1].length > 2 ? -1 : undefined), [xb, I.x]]; if (P[2].length) P[2].unshift([xb, I.x]);
  const path = (A, c) => A.length > 1 ? `<path class="${c}" d="${A.map((q, j) => `${j ? 'L' : 'M'}${f(q[0])} ${f(Y(q[1]))}`).join('')}"/>` : '';
  const zone = (v, c) => Number.isFinite(v) ? `<rect class="${c}" x="${f(xa)}" width="${f(xb - xa)}" y="${f(Math.min(Y(v), Y(I.e)))}" height="${f(Math.abs(Y(v) - Y(I.e)))}"/>` : '', line = (v, c, x0 = L) => Number.isFinite(v) ? `<line class="${c}" x1="${f(x0)}" x2="${X1}" y1="${f(Y(v))}" y2="${f(Y(v))}"/>` : '';
  /* stop déplacé pendant la position : une marche à chaque geste */
  let st = ''; const S = (t.stopLog || []).filter(q => num(q.to) > 0 && toTs(q.at) > I.a && toTs(q.at) < I.b); if (I.live ? I.moved : S.length && Number.isFinite(I.s0)) { let y = Y(I.s0), d = `M${f(xa)} ${f(y)}`; S.forEach(q => { const x = at(toTs(q.at)); y = Y(num(q.to)); d += `H${f(x)}V${f(y)}`; }); if (I.live) d += `H${f(xb)}V${f(Y(I.s1))}`; st = I.live ? `<path class="st" d="${d}H${X1}"/>` : `<path class="st" d="${d}H${f(xb)}"/><text class="stt" x="${f(xb - 9)}" y="${f(Math.min(H - g.Bt - 4, y + 15))}" text-anchor="end">${I.R > 0 && Number.isFinite(I.s1) ? `stop ${fmR1(I.d * (I.s1 - I.e) / I.R)}` : 'stop déplacé'}</text>`; }
  /* étiquettes à droite : jamais l'une sur l'autre */
  const lab = [[I.tp, 'tp', 'TP'], [I.e, 'en', 'Entrée'], I.live ? [I.s1, I.moved ? 'so' : 'sl', 'Stop'] : [I.s0, 'sl', 'Stop'], [I.live ? I.x : NaN, 'nw', 'Prix']].filter(q => Number.isFinite(q[0])).map(([v, c, l]) => ({ v, c, l, y: Y(v) })).sort((a, b) => a.y - b.y); for (let k = 0; k < (lab.length > 3 ? 16 : 6); k++) for (let i = 1; i < lab.length; i++) { const o = 29 - (lab[i].y - lab[i - 1].y); if (o > 0) { lab[i - 1].y -= o / 2; lab[i].y += o / 2; } } { const o = 13 - (lab[0]?.y ?? 99); if (o > 0) lab.forEach(q => { q.y += o; }); const z = (lab.at(-1)?.y ?? 0) - (H - g.Bt - 6); if (z > 0) lab.forEach(q => { q.y -= z; }); }
  const tags = lab.map(q => `<g class="fl ${q.c}"><path d="M${X1} ${f(Y(q.v))}L${X1 + 7} ${f(q.y)}"/><text x="${X1 + 10}" y="${f(q.y - 1)}">${q.l}${q.c === 'en' ? '' : ` <tspan>${I.live && I.R > 0 ? fmR1(I.d * (q.v - I.e) / I.R) : rk(q.v)}</tspan>`}</text><text class="px" x="${X1 + 10}" y="${f(q.y + 12)}">${fmPx(q.v)}</text></g>`).join('');
  const back = v => I.e + I.d * v * g.u, mark = (v, ts, c, up, hm = '') => { const px = back(v), x = Math.max(xa + 5, Math.min(xb - 5, at(Math.min(ts, I.b - 1)))), y = Y(px), txt = fmR(F, v) && fmR(F, v) + hm, sd = hm ? 40 : 16, dn = up ? -1 : 1, yy = Math.max(12, Math.min(H - g.Bt - 3, y + (dn < 0 ? -9 : 18))); return `<circle class="${c}" cx="${f(x)}" cy="${f(y)}" r="4.500"/>${txt ? `<text class="mk" x="${f(Math.max(xa + sd, Math.min(xb - sd - 4, x)))}" y="${f(yy)}" text-anchor="middle">${txt}</text>` : ''}`; };
  const mA = F.mae < -0.08 && F.mae < F.xr - 0.06 ? mark(F.mae, F.maeT, 'ma', I.d < 0) : '', mF = F.mfe >= 0.02 && F.mfe > F.xr + 0.06 ? mark(F.mfe, F.mfeT, 'mf', I.d > 0, ` · ${fmHM(F.mfeT, I.a)}`) : ''; /* même minuscule : la ligne blanche ne suit que les clôtures, sans ce point on croit le chiffre faux (30/12) */
  /* tes gestes, à leur place : partiels et renforts sur le trajet, objectif ou stop de la fiche en tirets s'ils ont changé */
  const MV = fmMoves(t, I), inY = v => Y(v) > T0 - 1 && Y(v) < H - g.Bt + 1, mv = MV.filter(m => (m.k === 'part' || m.k === 'add') && Number.isFinite(m.px)).map(m => {
    let x = m.ts > I.a && m.ts < I.b ? at(m.ts) : NaN; if (!m.ts) { const k = G[1].findIndex(q => q[1] <= m.px && q[2] >= m.px); if (k >= 0) x = X(1, k); }
    return Number.isFinite(x) ? `<g class="gm" data-k="${m.k}" transform="translate(${f(Math.max(xa + 7, Math.min(xb - 9, x)))} ${f(Y(m.px))})">${FM_G[m.k]}</g>` : ''; }).join('')
    , pl = MV.filter(m => (m.k === 'tp' || m.k === 'sl') && inY(m.px)).map(m => `<line class="pv ${m.k}" x1="${f(xa)}" x2="${f(xb)}" y1="${f(Y(m.px))}" y2="${f(Y(m.px))}"/><text class="pvt" x="${f(xa + 8)}" y="${f(Y(m.px) - 5)}">prévu</text>`).join('');
  /* après la sortie, le suiveur qui continue : même escalier, plus pâle */
  let sf = ''; if (F.S && G[2].length > 1) { const end = F.kt ? at(F.kt) : X(2, G[2].length - 1); let q = `M${f(xb)} ${f(Y(F.S[0][1]))}`; F.S.slice(1).forEach(([m, v]) => { q += `H${f(Math.min(end, at(m * 6e4)))}V${f(Y(v))}`; }); sf = `<path class="st o" d="${q}H${f(end)}"/>`; }
  const kx = F.kt ? at(F.kt) : 0, hit = F.kt && G[2].length ? `<circle class="h ${F.k}" cx="${f(kx)}" cy="${f(Y(back(F.kr)))}" r="6"/>` : '';
  const tm = (x, s, a) => `<text x="${f(x)}" y="${H - 6}" text-anchor="${a}">${s}</text>`, eEnd = G[2].length ? (F.kt || G[2].at(-1)[0] * 6e4) : 0;
  return `<svg class="fm"${I.live ? '' : ' id="fmSvg"'} viewBox="0 0 ${W} ${H}" role="img" aria-label="Trajet du prix ${I.live ? 'depuis ton entrée' : 'pendant et après la position'}"><g>${zone(I.tp, 'zt')}${I.live ? zone(I.s1, I.d * (I.s1 - I.e) > 0 ? 'zt' : 'zs') : zone(I.s0, 'zs')}</g>${line(I.tp, 'l tp')}${I.live && I.moved ? '' : line(I.live ? I.s1 : I.s0, 'l sl')}${line(I.e, 'l en', xa)}${pl}
    ${band(0)}${band(1)}${band(2)}${path(P[0], 'p o')}${path(P[2], 'p o')}${path(P[1], 'p')}${st}${sf}<line class="cut" x1="${f(xb)}" x2="${f(xb)}" y1="8" y2="${H - g.Bt + 4}"/>
    ${mA}${mF}${mv}${hit}<circle class="e" cx="${f(xa)}" cy="${f(Y(I.e))}" r="5.500"/><circle class="x" cx="${f(xb)}" cy="${f(Y(I.x))}" r="7.500"/>${tags}
    ${tm(Math.max(2, xa - 14), fmHM(I.a, I.live && I.b), 'start')}${tm(g.has ? xb : xb + 4, I.live ? 'maintenant' : fmHM(I.b, I.a), 'middle')}${eEnd && at(eEnd) - xb > 58 ? tm(X1 + 4, fmHM(eEnd, I.b), 'end') : ''}<g class="fm-cur"${I.live ? '' : ' id="fmCur"'}></g></svg>`;
}
/* ---------- les réponses ---------- */
const g0 = I => I.R > 0 ? I.R : Math.abs(I.x - I.e) || I.e * .001;
const fmLate = ms => { const m = Math.max(1, Math.round(ms / 6e4)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`; };
function fmSay(t, I, F) {
  const r = v => fmR(F, v), at = ts => dayOf(ts) === dayOf(I.b) ? `à ${fmHM(ts)}` : `${new Date(ts).toLocaleDateString('fr-FR', { weekday: 'long' })} à ${fmHM(ts)}`, more = F.kr === null ? NaN : F.kr - F.xr, hrs = 'en 24 h', bad = t.close?.plan && t.close.plan !== 'yes';
  if (I.how === 'tp') {
    const x = F.best - F.xr; if (F.k === 'wait' && Date.now() - I.b < 20 * 6e4) return ['wait', 'La suite arrive', 'Le prix est relu pendant 24 h après ta sortie.'];
    return x < 0.25 ? ['ok', 'Objectif bien placé', `Après lui, le prix n’a presque plus rien donné${F.k === 'back' ? `, puis il est revenu à ton entrée ${at(F.kt)}` : ''}.`] : ['more', 'Le prix a continué', `Jusqu’à ${r(F.best)}${F.k === 'back' ? `, avant de revenir à ton entrée ${at(F.kt)}` : F.done ? ` ${hrs}` : ' pour l’instant'}. Ton objectif, lui, est encaissé.`];
  }
  if (I.how === 'sl' && F.xr < 0) return F.k === 'tp' ? ['more', 'Stop touché, puis objectif atteint', `Ton objectif a été touché ${at(F.kt)}. Avant ça, le prix a dépassé ton stop de ${r(Math.abs(F.worst - F.xr)).replace('+', '')}.`] : ['ok', 'Ton stop a fait son travail', F.worst < F.xr - 0.1 ? `Le prix a continué contre toi jusqu’à ${r(F.worst)}.` : !Number.isFinite(I.tp) ? 'Le prix n’est pas allé beaucoup plus loin.' : F.k === 'wait' ? 'Ton objectif n’a pas été touché pour l’instant.' : `Ton objectif n’a pas été touché ${hrs}.`];
  const hasT = Number.isFinite(I.tp), wide = F.best - F.worst >= .1, moved = I.R > 0 && Number.isFinite(I.s1) && Math.abs(I.s1 - I.s0) > I.R * .05;
  if (F.S && ['trail', 'be', 'sl', 'none', 'wait'].includes(F.k)) {
    const run = F.sp !== I.s0 && Math.abs(F.sp - I.e) >= g0(I) * .005, w = F.k === 'be' || (!run && F.sp !== I.s0) ? 'Ton stop à l’entrée' : F.k === 'sl' || !run ? 'Ton stop' : 'Ton suiveur', L = I.how === 'time';
    if (F.kt) return more < -0.05 ? ['ok', L ? 'L’heure t’a évité pire' : 'Tu as bien fait de fermer', `${w} t’aurait sorti ${at(F.kt)}, à ${r(F.kr)} au lieu de ${r(F.xr)}.${bad ? ' Ça ne rend pas l’écart au plan plus juste.' : ''}`]
      : more > 0.05 ? [L ? 'same' : 'more', L ? 'Ton suiveur allait plus loin que l’heure' : 'Garder rapportait plus', `${w} t’aurait sorti ${at(F.kt)}, à ${r(F.kr)} au lieu de ${r(F.xr)}.${L ? ' Un cas ne dit pas que ta durée est trop courte.' : ''}`] : ['same', 'Garder ne changeait rien', `${w} t’aurait sorti ${at(F.kt)}, au même niveau.`];
    const lv = r(I.d * (F.sp - I.e) / g0(I)), now = F.last !== null && Math.abs(F.last - F.xr) >= .05 ? ` Le prix est à ${r(F.last)}.` : '';
    const bt = fmBeat(I, F.D), beat = I.d * (F.sp - I.x) > 0 ? ' Il fait déjà mieux que toi.' : Number.isFinite(bt) ? ` Il te bat seulement ${I.d < 0 ? 'sous' : 'au-dessus de'} ${fmPx(bt > 1000 ? Math.round(bt) : bt)}.` : '';
    return F.k === 'none' ? ['same', `${w} n’a pas été touché`, `En 24 h, rien ne t’aurait sorti. Le prix était alors à ${r(F.last)}, ton stop à ${lv}. Toi : ${r(F.xr)}.`] : ['wait', `${w} ${w === 'Ton suiveur' ? 'court encore' : 'tient encore'}`, `Si le prix ${I.d < 0 ? 'remonte' : 'redescend'} à ${fmPx(F.sp)}, il sort à ${lv}. Toi : ${r(F.xr)}.${now}${beat}`]; /* 01/01 : « il te sortirait à » se lisait comme maintenant */
  }
  if (I.how === 'trail' && F.k === 'sl' && more < -0.05) return ['ok', 'Le suiveur t’a évité pire', `Ton stop de départ a été touché ${at(F.kt)} : ${r(F.kr)} au lieu de ${r(F.xr)}.`];
  if (I.how === 'trail' && F.k === 'tp' && more > 0.05) return ['more', 'Le suiveur t’a sorti trop tôt', `Avec ton stop de départ, ton objectif était touché ${at(F.kt)} : ${r(F.kr)} au lieu de ${r(F.xr)}.`];
  if (I.how === 'time' && F.k === 'sl' && more < -0.05) return ['ok', 'L’heure t’a évité pire', `Ton stop a été touché ${at(F.kt)} : ${r(F.kr)} au lieu de ${r(F.xr)}.`];
  if (I.how === 'time' && F.k === 'tp' && more > 0.05) return ['same', 'Ton objectif est venu après l’heure', `Touché ${at(F.kt)}, ${fmLate(F.kt - I.b)} après la fermeture prévue. Un cas ne dit pas que ta durée est trop courte.`];
  if (F.k === 'sl') return more < -0.05 ? ['ok', 'Tu as bien fait de fermer', `Ton stop a été touché ${at(F.kt)}. Garder t’aurait mené à ${r(F.kr)} au lieu de ${r(F.xr)}.${bad ? ' Ça ne rend pas l’écart au plan plus juste.' : ''}`] : ['same', 'Garder ne changeait rien', `Ton stop a été touché ${at(F.kt)}, au même niveau.`];
  if (F.k === 'tp') return more > 0.05 ? ['more', 'Garder rapportait plus', `Ton objectif a été touché ${at(F.kt)} : ${r(F.kr)} au lieu de ${r(F.xr)}.`] : ['same', 'Garder ne changeait rien', `Ton objectif a été touché ${at(F.kt)}, au même niveau.`];
  const rg = F.u && wide ? ` Entre ${r(F.worst)} et ${r(F.best)}.` : '', sn = moved && !(I.d * (I.x - I.s1) > 0) ? 'Ton stop de départ' : 'Ton stop';
  return F.k === 'none' ? ['same', hasT ? 'Ni stop ni objectif ensuite' : 'La suite, sans objectif écrit', `Regardé pendant 24 h après ta sortie.${rg}`] : ['wait', 'Pas encore tranché', `${!Number.isFinite(I.s0) ? 'Je regarde le prix pendant 24 h après ta sortie.' : hasT ? 'Ni ton stop ni ton objectif touchés depuis ta sortie.' : `${sn} n’est pas touché depuis ta sortie.`}${rg}`];
}
function fmFactsHtml(I, F) {
  if (!F.u) return '<p class="fm-n">Stop de départ inconnu : je ne peux pas mesurer en R.</p>';
  const a = Math.min(1, Math.abs(F.mae)), near = Math.abs(1 + F.mae) * I.R, q = F.rtp > 0 ? Math.min(1, Math.max(0, F.mfe / F.rtp)) : NaN;
  const c = F.mae < -1.03 && I.how !== 'sl' ? 'plus loin que ton stop de départ' : F.mae <= -0.995 ? 'jusqu’à ton stop' : a < 0.08 ? 'presque jamais' : a >= 0.7 ? `à ${fmPx(+near.toFixed(near < 10 ? 1 : 0))} pts de ton stop` : `${Math.round(a * 100)} % du chemin vers ton stop`;
  const p = F.mfe < 0.1 && !(q >= 0.25) ? 'presque rien' : !Number.isFinite(q) ? 'au meilleur moment' : F.mfe >= F.rtp - 0.005 ? 'jusqu’à ton objectif' : `${Math.round(q * 100)} % du chemin vers l’objectif`;
  return `<div class="fm-g"><div class="${a >= 0.7 ? 'hot' : ''}"><small>Contre toi</small><b>${rR(F.mae)}</b><i class="s"><u style="width:${(a * 100).toFixed(0)}%"></u></i><span>${I.moved ? c.replace(/ton stop$/, 'ton stop de départ') : c}</span></div><div><small>Pour toi</small><b>${rR(F.mfe)}</b><i class="t"><u style="width:${((Number.isFinite(q) ? q : Math.min(1, F.mfe)) * 100).toFixed(0)}%"></u></i><span>${p}</span></div></div>`;
}
/* un seul cas ne prouve rien : la moyenne de toutes les sorties à la main */
function fmAvg(t) {
  if (t.exitm?.how !== 'manual') return ''; const L = trades.filter(x => isClosed(x) && x.exitm?.how === 'manual' && x.film && x.film.done && x.film.r && !fmOld(x)).map(x => (x.film.kr ?? x.film.last) - x.film.xr).filter(Number.isFinite), n = L.length, m = L.reduce((a, b) => a + b, 0) / n;
  if (n < 5) return `<p class="fm-n">Un cas ne prouve rien. La tendance s’affiche à 5 sorties à la main${n ? ` (${n} pour l’instant)` : ''}.</p>`;
  return `<p class="fm-n">Sur tes ${n} sorties à la main, garder aurait ${Math.abs(m) < 0.05 ? 'donné pareil' : `${m > 0 ? 'rapporté' : 'coûté'} <b>${rR(Math.abs(m)).replace('+', '')}</b> de plus par position`} en moyenne${n < 20 ? ', encore peu de cas' : ''}.</p>`;
}
const FM_IC = { ok: 'ok', more: 'go', same: 'loop', wait: 'wait' };
function fmHtml(t, rec) {
  const I = fmIn(t), F = rec.F, [k, h, s] = fmSay(t, I, F);
  return `<div class="fm-w" data-noswipe>${fmSvg(t, I, rec)}<div class="fm-c" id="fmCap">${FM_CAP}</div></div>${fmMovesHtml(t)}${fmFactsHtml(I, F)}${tkLine(t)}<div class="fm-v ${k}">${hmIc(FM_IC[k])}<span><b>${hmNb(esc(h))}</b><small>${hmNb(esc(s))}</small></span></div>${fmAvg(t)}`;
}
/* place gardée pendant que le film arrive (la hauteur du dernier, sinon une moyenne) : le bas de la fiche ne saute plus sous le doigt */
const fmH = h => { const d = Math.round(450 + innerWidth / 4); try { if (h) localStorage.tpFmH = h; return +localStorage.tpFmH || d; } catch { return h || d; } };
const FM_CAP = 'Pose le doigt pour lire le prix';
/* dans la fiche : le film s'il est prêt, sinon le schéma, puis le film dès qu'il arrive */
function filmBox(t) {
  const I = fmIn(t), rec = FM.D[t.id]; FM.cur = t.id; setTimeout(() => filmShow(t.id), 0);
  const ok = rec && I && rec.sig === I.sig, h = ok || !I || typeof ctReady !== 'function' || !ctReady() || !navigator.onLine ? 0 : fmH();
  return `<div class="fm-b" id="fmBox" data-film="${t.id}"${h ? ` style="min-height:${h}px"` : ''}>${ok ? fmHtml(t, rec) : jTrace(t, true) + '<p class="fm-n" id="fmNote"></p>' + fmMovesHtml(t)}</div>`;
}
async function filmShow(id, force) {
  const box = () => { const b = $('fmBox'); return b && b.dataset.film === id ? b : null; }, T = () => trades.find(x => x.id === id), note = (h, w) => { const n = $('fmNote'), b = box(); if (b && n) { n.innerHTML = h; if (!w) b.style.minHeight = ''; } };
  let t = T(); if (!t || !box()) return; const I = fmIn(t); if (!I) { note('Il manque l’entrée, la sortie ou les heures pour relire le prix.'); return; }
  const put = rec => { const b = box(); if (b && T()) { b.innerHTML = fmHtml(T(), rec); b.style.minHeight = ''; if (b.offsetHeight > 200) fmH(b.offsetHeight); } };
  let rec = FM.D[id] || await dbGet('meta', 'film-' + id).catch(() => null); if (rec && rec.sig === I.sig && rec.F?.v === 1) { const nw = !FM.D[id]; FM.D[id] = rec; if (nw) put(rec); } else rec = null;
  if (fmOk(rec, I) && !force) return;
  if (typeof ctReady !== 'function' || !ctReady()) { if (!rec) note('Branche cTrader pour voir le vrai trajet du prix.'); return; }
  if (!navigator.onLine) { if (!rec) note('Hors ligne : le trajet du prix sera relu à la prochaine connexion.'); return; }
  if (FM.busy[id]) return; FM.busy[id] = true; if (!rec) note('<span class="ct-spin">◌</span> Je relis le prix chez cTrader…', true);
  try { const c = await rdConn(); rec = await filmMake(c, T()); if (rec) put(rec); }
  catch (e) { if (!FM.D[id]) note(`${esc(/bougies|instrument/.test(e.message) ? e.message.replace(/^./, x => x.toUpperCase()) : 'cTrader ne répond pas')}. <button type="button" class="linkbtn" data-fm-re>Réessayer</button>`); }
  finally { delete FM.busy[id]; rdIdle(2e4); }
}
$('tDetail').addEventListener('click', e => { if (e.target.closest('[data-fm-re]')) { ordVib(8); filmShow($('fmBox').dataset.film, true); } });
/* le doigt sur le film : heure, prix, R (partagé avec le film en direct, 88) */
function fmAim(s, cur, cap, I, rec, cx, words) {
  const g = fmGeo(I, rec), q = s.getBoundingClientRect(), x = (cx - q.left) / q.width * g.W; let bst = null;
  rec.G.forEach((S, i) => S.forEach((b, k) => { const X = g.X(i, k), D = Math.abs(X - x); if (!bst || D < bst.D) bst = { D, X, b, i }; })); if (!bst) return;
  cur.innerHTML = `<line x1="${bst.X.toFixed(1)}" x2="${bst.X.toFixed(1)}" y1="8" y2="${g.H - g.Bt + 4}"/><circle cx="${bst.X.toFixed(1)}" cy="${g.Y(bst.b[3]).toFixed(1)}" r="4.500"/>`;
  cap.innerHTML = `${fmHM(bst.b[0] * 6e4, I.a)} <b>${fmPx(bst.b[3])}</b>${I.R > 0 ? ` <b>${rR(I.d * (bst.b[3] - I.e) / I.R)}</b>` : ''} ${words[bst.i]}`;
}
{
  let on = false; const at = e => {
    const s = $('fmSvg'), box = $('fmBox'), t = box && trades.find(x => x.id === box.dataset.film), rec = t && FM.D[t.id]; if (!s || !rec) return;
    fmAim(s, $('fmCur'), $('fmCap'), fmIn(t), rec, e.clientX, ['avant ton entrée', 'pendant', 'après ta sortie']);
  };
  $('tDetail').addEventListener('pointerdown', e => { if (e.target.closest('#fmSvg')) { on = true; at(e); } });
  $('tDetail').addEventListener('pointermove', e => { if (on) at(e); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => $('tDetail').addEventListener(k, () => { on = false; }));
}
