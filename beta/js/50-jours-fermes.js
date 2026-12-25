/* ==========================================================================
   50 — JOURS FERMÉS : le même temps pour le dessin, les ordres et le robot (24/12, défaut trouvé en préparant la v5)
   Le graphique ne dessine que les bougies qui existent : un jour férié, il le saute. `lnOpenMs` comptait les horaires habituels, fériés compris : après
   une journée fermée, l'ordre sur une oblique était décalé de (heures fermées × pente), 120 points pour 5 pts/h.
   · Le passé : LES BOUGIES disent la vérité. Heures où le marché aurait dû coter et où rien n'existe (1 h au moins, 4 h en D1) = fermé (`fmLearn`, branché sur `cvFetch`).
   · En ce moment : aucune bougie depuis 2 h alors qu'il devrait coter = fermé jusqu'à maintenant (`FJ.tail`, jamais gardé).
   · L'avenir : les jours fériés annoncés par cTrader pour l'instrument (`holiday`), pour le dessin à venir. Une bougie les contredit = elle gagne.
   Gardé dans `CT.cvOff[n° du symbole]` = { iv : fermés, cov : heures vues en bougies ≤ H1, covD : jours vus en D1, hol : annoncés, holAt }.
   Le robot v5 fait le même calcul avec ses propres bougies H1. */
const FJ = { v: 0, C: {}, tail: {}, done: {}, run: {} }, FM_H = 36e5, FM_T = 2 * 36e5, FM_D = 4 * 36e5;
/* listes d'intervalles [début, fin] triées, sans chevauchement */
function fmUni(...L) { const A = L.flat().filter(x => x[1] > x[0]).map(x => [x[0], x[1]]).sort((a, b) => a[0] - b[0]), R = []; for (const x of A) { const l = R[R.length - 1]; if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else R.push(x); } return R; }
function fmCut(A, B) { let R = A.map(x => [x[0], x[1]]); for (const [s, e] of B) R = R.flatMap(([a, b]) => e <= a || s >= b ? [[a, b]] : [[a, s], [e, b]].filter(x => x[1] > x[0])); return R; }
const fmRec = id => ((CT && CT.cvOff) || {})[id] || xtOff(id) || {};
/* fermés connus pour ce symbole, avec les heures cotées perdues depuis le début (somme courante) */
function fmList(sym, inst) {
  const id = sym && sym.id; if (!id) return null; const C = FJ.C[id]; if (C && C.v === FJ.v && C.src === ((CT && CT.cvOff) || {})[id]) return C.L;
  const R = fmRec(id), T = FJ.tail[id], L = fmUni(R.iv || [], T ? [T] : [], fmCut(R.hol || [], fmUni(R.cov || [], R.covD || []))); let s = 0;
  const out = L.map(([a, b]) => { const x = { a, b, s }; s += lnSchedMs(a, b, inst); return x; }); out.tot = s; FJ.C[id] = { v: FJ.v, src: ((CT && CT.cvOff) || {})[id], L: out }; return out;
}
/* heures cotées perdues avant l'instant t */
function fmUpTo(L, t, inst) { let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; if (L[m].a < t) lo = m + 1; else hi = m; } if (!lo) return 0; const x = L[lo - 1]; return x.s + (t >= x.b ? (lo < L.length ? L[lo].s : L.tot) - x.s : lnSchedMs(x.a, t, inst)); }
function fmOff(t0, t1, inst) { const L = fmList(lnSym(inst), inst); return !L || !L.length || t1 <= L[0].a ? 0 : fmUpTo(L, t1, inst) - fmUpTo(L, t0, inst); }
const fmInst = id => (Object.entries((CT && CT.cvSyms) || {}).find(([, s]) => s && Number(s.id) === Number(id)) || [])[0] || '';
function fmBump() { FJ.v++; LN.ev = {}; lkMemo.clear(); if (typeof CV !== 'undefined') { CV.pastC = null; CV.fut = null; cvDirty(); } }
/* chaque lecture de bougies apprend : B = bougies reçues (heures d'ouverture), P = leur durée, to = jusqu'où on a demandé */
function fmLearn(id, B, P, to) {
  const D1 = P === 864e5, inst = fmInst(id); if (!inst || !B.length || !(P <= 36e5 || D1)) return; const now = Date.now(), live = to >= now - 12e4, last = B[B.length - 1].t + P, end = live ? last : Math.max(last, Math.min(to + 1, now)), min = D1 ? FM_D : FM_H, gap = [];
  const see = (a, b) => { if (b - a >= min && lnSchedMs(a, b, inst) >= min) gap.push([a, b]); };
  for (let i = 0; i + 1 < B.length; i++) see(B[i].t + P, B[i + 1].t); if (!live) see(last, end);
  const R = fmRec(id), r = [[B[0].t, end]], cov = R.cov || [], iv = D1 ? fmUni(fmCut(R.iv || [], fmCut(r, cov)), fmCut(gap, cov)) : fmUni(fmCut(R.iv || [], r), gap);
  const N = { ...R, iv, ...(D1 ? { covD: fmUni(R.covD || [], r) } : { cov: fmUni(cov, r) }) }, same = k => JSON.stringify(N[k] || []) === JSON.stringify(R[k] || []);
  let ch = !same('iv'); if (ch || !same('cov') || !same('covD')) { CT.cvOff = { ...(CT.cvOff || {}), [id]: N }; ch = ch || !!(R.hol || []).length; clearTimeout(FJ.t); FJ.t = setTimeout(() => ctSave({ cvOff: CT.cvOff }).catch(() => { }), 800); }
  if (live && !D1) { const a = last, t = now > a && lnSchedMs(a, now, inst) >= FM_T ? [a, now] : null, o = FJ.tail[id]; if (JSON.stringify(t) !== JSON.stringify(o || null)) { if (t) FJ.tail[id] = t; else delete FJ.tail[id]; ch = true; } }
  if (ch) fmBump();
}
/* jours fériés annoncés : date en jours depuis 1970, début et fin en secondes dans SON fuseau */
function fmHol(S, now = Date.now()) {
  const out = []; for (const h of (S && S.holiday) || []) {
    const d = new Date(Number(h.holidayDate) * 864e5), tz = h.scheduleTimeZone || S.scheduleTimeZone || 'UTC', a = Number(h.startSecond) || 0, b0 = Number(h.endSecond) || 0, b = b0 > a ? b0 : 86400; if (!Number.isFinite(d.getTime())) continue;
    const Y = new Date(now).getUTCFullYear(); for (const y of h.isRecurring ? [Y - 1, Y, Y + 1] : [d.getUTCFullYear()]) { const m = Date.UTC(y, d.getUTCMonth(), d.getUTCDate()), z = m - cvTzOff(tz, m + 432e5), x = [z + a * 1e3, z + b * 1e3]; if (x[1] > now - 40 * 864e5 && x[0] < now + 400 * 864e5) out.push(x); }
  }
  return fmUni(out);
}
/* avant de lire une oblique : les bougies H1 récentes (30 min, ou 1 min si le marché a l'air fermé), les jours depuis son départ, les fériés annoncés (12 h) */
async function fmEnsure(c, inst, from) {
  const sym = await cvSymbol(c, inst); if (!sym) return; const id = sym.id; if (FJ.run[id]) return FJ.run[id];
  const D = FJ.done[id] = FJ.done[id] || {}, job = (async () => {
    const now = Date.now(); if (now - (D.h || 0) > (FJ.tail[id] ? 55e3 : 30 * 6e4)) { await cvFetch(c, sym, 'H1', now + 6e4, 300); D.h = now; }
    if (from && from < now - 12 * 864e5 && !(D.d <= from)) { await cvFetch(c, sym, 'D1', now, Math.min(4000, Math.ceil((now - from) / 864e5) + 12)); D.d = from; }
    if (now - (fmRec(id).holAt || 0) > 12 * 36e5) { const R = await c.send(CT_PT.SYMBOL_BY_ID, { ctidTraderAccountId: Number(CT.acc), symbolId: [Number(id)] }), hol = fmHol((R.symbol || [])[0]), ch = JSON.stringify(hol) !== JSON.stringify(fmRec(id).hol || []); await ctSave({ cvOff: { ...(CT.cvOff || {}), [id]: { ...fmRec(id), hol, holAt: now } } }); if (ch) fmBump(); }
  })();
  FJ.run[id] = job; try { await job; } finally { delete FJ.run[id]; }
}
const fmFrom = L => Math.min(Infinity, ...L.filter(g => g && lnOblique(g)).map(g => Math.min(g.a.t, g.b.t)));
/* une oblique va décider d'un prix : on sait d'abord quand le marché était fermé (réseau coupé : l'erreur remonte, rien ne part) */
async function fmFor(inst, ...G) { const f = fmFrom(G); if (f < Infinity) await fmEnsure(await ordC(), inst, f); }
/* le graphique ouvert : pareil, sans rien bloquer */
function fmChart() { const c = CV.c, inst = CV.inst; if (!c || !inst) return; const f = fmFrom(((CV.drAll || {})[inst] || []).flatMap(d => cvEdges(d, inst))); fmEnsure(c, inst, f < Infinity ? f : 0).catch(() => { }); }
/* une tranche à venir du graphique est entièrement fermée */
const fmShut = (t, P) => { const L = fmList(CV.sym, CV.inst); return !!(L && L.length && L[L.length - 1].b > t) && lnOpenMs(t, t + P, CV.inst) < 6e4; };
