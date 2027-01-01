/* ==========================================================================
   TES LECTURES, COMPTÉES (24/12, son accord)
   Tes règles disent si tu exécutes bien. Ceci dit autre chose : quand tu lis le marché, as-tu raison ?
   · Une lecture = une entrée, un stop et un objectif écrits AVANT. Prise ou pas, elle est jugée pareil, avec les bougies.
   · juste (ok) : entrée touchée, puis objectif avant le stop · fausse (ko) : le stop d'abord · sans toi (miss) : l'objectif sans toucher l'entrée ·
     cassée (inv) : le stop sans toucher l'entrée · none : rien en 14 jours, ou pas fini 30 jours après l'entrée.
   · Comparée au HASARD avec les mêmes ratios : un objectif à 2 R est touché une fois sur trois par un prix qui marche au hasard (1 / (1 + R)).
   · Jamais d'argent, jamais « ce que ça aurait rapporté » : pas de regret, seulement la qualité de la lecture.
   · Gardé dans la fiche : x.rd = { r, at, k, R, t0 } ; lectures refaites : a.rdOld. Aucune bougie enregistrée.
   Prudence : stop avant objectif dans la même minute ; prix bid (spread non compté).
   ========================================================================== */
const RC_L = { ok: 'lecture juste', ko: 'lecture fausse', miss: 'partie sans toi', inv: 'cassée avant ton entrée', none: 'sans suite', nd: '' };
var RC = { at: {}, busy: false, t: 0 };
const RC_MAX = 14 * 864e5, RC_IN = 30 * 864e5, RC_N = 20;
const rcGone = a => !!a.end && a.end.k === 'beta'; /* reprise de la bêta, son trade est resté là-bas : sa lecture y est comptée */
const rcKey = a => [a.aOppDir, a.aOppEntry, a.aOppStop, a.aOppTarget].map(idS).join('|');
/* une fiche ou une analyse → la lecture à juger, ou rien (niveaux incomplets, suiveur sans objectif, position d'avant) */
function rcOf(x) {
  const isT = idIsT(x); if (isT && (x.source === 'retro' || x.auto || !x.snapshot || !x.snapshot.preExec || x.snapshot.legacy)) return null;
  const exd = isT && isExec(x), a = idAs(exd ? { ...x, tEntryPlan: idS(x.tEntryPlan) || x.tEntryActual, tStop: stop0(x) || x.tStop, tTarget: tp0Of(x) || x.tTarget } : x); if (!isT && x.aNextKind !== 'opp') return null;
  const d = sgn(a.aOppDir), E = num(a.aOppEntry), S = num(a.aOppStop), T = num(a.aOppTarget); if (!d || ![E, S, T].every(Number.isFinite) || d * (E - S) <= 0 || d * (T - E) <= 0) return null;
  const ex = exd ? execTsOf(x) : 0, t0 = ex || toTs(isT ? x.lvAt || x.snapshot.takenAt || x.created : x.lvAt || x.updated || x.created); if (!t0 || t0 < zrAt()) return null; /* une idée d'avant le départ ne compte pas dans le vrai historique */
  const f = (v, k) => { let g = null; try { const o = JSON.parse(a[k] || ''); if (String(o.v) === String(v)) g = lkShift(o.geo, o); } catch { } const p = num(v); return g && !ex ? t => { const q = lnAt(g, t, a.aInstrument); return Number.isFinite(q) ? q : p; } : () => p; };
  return { x, isT, inst: idS(a.aInstrument), d, t0, in0: ex, took: !!ex, R: Math.abs(T - E) / Math.abs(E - S), k: rcKey(a) + (ex ? '|x' : ''), fE: f(a.aOppEntry, 'aLnE'), fS: f(a.aOppStop, 'aLnS'), fT: f(a.aOppTarget, 'aLnT') };
}
/* toutes les lectures : une idée = une seule fois (la fiche compte, pas son analyse d'origine) */
function rcAll() { const tk = idTaken(); return [...trades, ...skipped, ...analyses.filter(a => !tk.has(a.id) && !rcGone(a))].map(rcOf).filter(Boolean); }
/* une série de bougies ; s.in = heure de l'entrée si déjà touchée. { r, at } fini, { amb } à regarder de plus près, null = pas fini */
function rcEval(q, B, P, s, last) {
  for (const b of B) {
    if (b.t < s.from) continue; s.from = b.t + P; const t = b.t + P / 2, E = q.fE(t), S = q.fS(t), T = q.fT(t), hS = q.d > 0 ? b.l <= S : b.h >= S, hT = q.d > 0 ? b.h >= T : b.l <= T, hE = b.l <= E && b.h >= E;
    if (!s.in) { if (hE) { if ((hS || hT) && !last) return { amb: b.t }; s.in = b.t; if (hS) return { r: 'ko', at: b.t }; if (hT) return { r: 'ok', at: b.t }; continue; } if (hS) return { r: 'inv', at: b.t }; if (hT) return { r: 'miss', at: b.t }; continue; }
    if (hS && hT && !last) return { amb: b.t }; if (hS) return { r: 'ko', at: b.t }; if (hT) return { r: 'ok', at: b.t };
  }
  return null;
}
async function rcBars(c, sym, per, ms, from, to) {
  const r = await c.send(CT_PT.BARS, { ctidTraderAccountId: Number(CT.acc), symbolId: sym.id, period: per, fromTimestamp: Math.floor(from), toTimestamp: Math.floor(to) }); await new Promise(z => setTimeout(z, 220));
  return (r.trendbar || []).map(cvBar).filter(b => Number.isFinite(b.t) && Number.isFinite(b.l) && b.t + ms <= Date.now()).sort((a, b) => a.t - b.t);
}
/* juge une lecture : les premières minutes en M1, puis en M15, et en M1 dès qu'une bougie contient deux niveaux */
async function rcJudge(c, sym, q) {
  const M = 6e4, Q = 15 * M, now = Date.now(), s = { from: q.in0 ? Math.ceil(q.t0 / M) * M : q.t0, in: q.in0 || 0 }, end = Math.min(now, q.t0 + (q.in0 ? RC_IN : RC_MAX + RC_IN)), edge = Math.ceil(q.t0 / Q) * Q; let any = false;
  const fine = async (a, b) => { const B = await rcBars(c, sym, 1, M, a, b); any = any || B.length > 0; return rcEval(q, B, M, s, true); };
  let r = edge > s.from ? await fine(s.from, Math.min(end, edge)) : null; if (r) return r; s.from = Math.max(s.from, edge);
  for (let f = edge; f < end; f += 7 * 864e5) {
    const B = await rcBars(c, sym, 7, Q, f, Math.min(end, f + 7 * 864e5)); any = any || B.length > 0;
    for (let g = 0; g < 40; g++) { r = rcEval(q, B, Q, s); if (!r) break; if (!r.amb) return r; r = await fine(r.amb, r.amb + Q); if (r) return r; s.from = Math.max(s.from, Math.floor((s.from - 1) / Q) * Q + Q); }
    if (!s.in && Math.min(end, f + 7 * 864e5) >= q.t0 + RC_MAX) return { r: 'none', at: q.t0 + RC_MAX };
  }
  if (s.in && now - s.in > RC_IN) return { r: 'none', at: s.in + RC_IN };
  return !any && now - q.t0 > 5 * 864e5 ? { r: 'nd', at: now } : null; /* bougies que le courtier n'a plus : on ne redemande pas sans fin */
}
/* au plus quelques lectures à la fois, jamais pendant un geste ; ce qui n'est pas fini se redemande plus tard */
async function rcScan() {
  if (RC.busy || document.hidden || !db || !dataLoaded || WIN.off || !ctReady() || !navigator.onLine || OR.hold || OR.drag) return; const now = Date.now();
  const L = rcAll().filter(q => !(q.x.rd && q.x.rd.k === q.k) && now - q.t0 > 3e5 && now - (RC.at[q.x.id] || 0) > 30 * 6e4).sort((a, b) => b.t0 - a.t0).slice(0, 10); if (!L.length) return; RC.busy = true; let n = 0;
  try {
    for (const q of L) {
      RC.at[q.x.id] = now; const c = await rdConn(), sym = await cvSymbol(c, q.inst); if (!sym) continue; let r = null; try { r = await rcJudge(c, sym, q); } catch (e) { if (e.lost && !e.mute) throw e; continue; } if (!r) continue;
      const cur = (q.isT ? [...trades, ...skipped] : analyses).find(z => z.id === q.x.id), q2 = cur && rcOf(cur); if (!q2 || q2.k !== q.k) continue; /* fiche changée entre-temps */
      const u = { ...cur, rd: { r: r.r, at: r.at, k: q.k, R: +q.R.toFixed(2), t0: q.t0, ...(q.took ? { x: 1 } : {}) } }; await dbPut(q.isT ? 'trades' : 'analyses', u);
      if (!q.isT) upsert(analyses, u); else if (u.skip) { const i = skipped.findIndex(z => z.id === u.id); if (i >= 0) skipped[i] = u; } else upsert(trades, u); n++;
    }
  } catch { } finally { RC.busy = false; rdIdle(2e4); }
  if (n && curPage === 'evolution') renderEvolution(); if (n === L.length && L.length === 10) setTimeout(rcScan, 3000);
}
setTimeout(rcScan, 12000); setInterval(rcScan, 10 * 6e4);

/* ---------- Évolution → Résultats ---------- */
function rcStats(from) {
  const L = []; [...trades, ...skipped, ...analyses.filter(a => !idTaken().has(a.id) && !rcGone(a))].forEach(x => { (x.rdOld || []).concat(x.rd ? [x.rd] : []).forEach(r => { if (r.at >= from && !(r.t0 < zrAt())) L.push({ x, r, took: !!r.x }); }); });
  const J = L.filter(q => q.r.r === 'ok' || q.r.r === 'ko'), ok = J.filter(q => q.r.r === 'ok').length, luck = J.reduce((s, q) => s + 1 / (1 + q.r.R), 0), v = J.reduce((s, q) => { const p = 1 / (1 + q.r.R); return s + p * (1 - p); }, 0);
  return { L, J, ok, n: J.length, luck, gap: ok - luck, sd: Math.sqrt(v), of: k => L.filter(q => q.r.r === k) };
}
const rcRow = q => { const x = q.x, a = idAs(x), t = idIsT(x); return `<button type="button" class="rc-r" data-rc="${t ? 't' : 'a'}|${x.id}"><i class="${q.r.r}"></i><span><b>${esc(a.aInstrument || '—')} ${idArw(sgn(a.aOppDir))}</b><small>${esc(wtWhen(q.r.at).replace(/^à /, 'aujourd’hui à '))}, objectif à ${frN(q.r.R, 1).replace(',0', '')} R</small></span><em>${q.took ? 'prise' : 'pas prise'}</em></button>`; };
function rcList(k, L) { return `<div class="rc-l">${L.slice().sort((a, b) => b.r.at - a.r.at).slice(0, 10).map(rcRow).join('')}${L.length > 10 ? `<p class="en">et ${L.length - 10} de plus</p>` : ''}</div>`; }
function rcHtml(from) {
  const S = rcStats(from); if (!S.L.length) return ''; const early = S.n < RC_N, pc = v => Math.round(100 * v / Math.max(1, S.n)), far = S.sd > 0 ? S.gap / S.sd : 0, T = S.J.filter(q => q.took), P = S.J.filter(q => !q.took), good = L => L.filter(q => q.r.r === 'ok').length;
  const h = !S.n ? 'Aucune lecture jugée pour l’instant' : `${S.ok} sur ${S.n} ${S.ok > 1 ? 'justes' : 'juste'}`;
  const s = !S.n ? 'Le prix n’a encore touché aucune de tes entrées jusqu’au bout.' : early ? `Trop tôt pour conclure : il en faut ${RC_N}. Au hasard, avec tes objectifs, ce serait environ ${Math.round(S.luck)}.` : far >= 1.6 ? `Au hasard, avec tes objectifs, ce serait environ ${Math.round(S.luck)}. Tu lis mieux que le hasard.` : far <= -1.6 ? `Au hasard, avec tes objectifs, ce serait environ ${Math.round(S.luck)}. Le chantier est ta lecture, pas ta discipline.` : `Au hasard, avec tes objectifs, ce serait environ ${Math.round(S.luck)}. L’écart est trop petit pour trancher.`;
  const row = (k, l, L, n, cls) => { const o = evOpen['rc' + k]; return `<div class="er-w${o ? ' open' : ''}"><button type="button" class="er" data-ev-open="rc${k}" aria-expanded="${!!o}"><span class="er-t"><b>${l}</b><em>${n === null ? L.length : evN(good(L), n)}</em>${hmIc('down')}</span>${n === null ? '' : `<span class="er-b vi"><i style="width:${n ? Math.round(100 * good(L) / n) : 0}%"></i></span>`}</button>${o ? rcList(k, L) : ''}</div>`; };
  const X = [['miss', 'Parties sans toucher ton entrée'], ['inv', 'Cassées avant ton entrée'], ['none', 'Sans suite']].map(([k, l]) => [k, l, S.of(k)]).filter(q => q[2].length);
  return evSec('Tes lectures', `<div class="ev-c rc"><b class="rc-h">${h}</b>${S.n ? `<div class="rc-b" role="img" aria-label="${S.ok} justes sur ${S.n}, le hasard en ferait ${Math.round(S.luck)}"><i style="width:${pc(S.ok)}%"></i><u style="left:${pc(S.luck)}%"></u></div><div class="rc-k" style="--x:${Math.min(86, Math.max(14, pc(S.luck)))}%"><span>le hasard</span></div>` : ''}<p>${hmNb(s)}</p>
    ${T.length && P.length ? row('t', 'Celles que tu as prises', T, T.length) + row('p', 'Celles que tu n’as pas prises', P, P.length) : S.n ? row('j', 'Voir lesquelles', S.J, null) : ''}${X.map(([k, l, L]) => row(k, l, L, null)).join('')}</div>`);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-rc]'); if (!b) return; ordVib(8); const [k, id] = b.dataset.rc.split('|'); if (k === 't') { go('journal'); showT(id); } else { go('analyses'); showA(id); } });
