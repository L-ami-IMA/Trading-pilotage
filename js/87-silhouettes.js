/* ==========================================================================
   87 — LA SILHOUETTE DE CHAQUE UT (31/12, sa demande : « l'idée est bonne mais toutes les UT ne se ressemblent pas »)
   Avant : une seule ligne inventée, le même zigzag pour toutes les hausses. Maintenant, une case par UT : ses VRAIS sommets et creux (60 dernières bougies), et SA lecture donne la couleur.
   · Rien à attendre : la dernière forme connue est gardée sur l'appareil (`SIL_K`, une centaine de nombres par marché) et s'affiche tout de suite. Trop vieille pour son UT = pas montrée comme vraie.
   · Pas de bougies (cTrader fermé, marché inconnu) : un dessin en pointillés selon sa lecture, différent pour chaque UT, sans aplat ni point de prix. Il ne se fait jamais passer pour le vrai.
   · L'appli ne juge pas : pas lue = gris. La forme est rangée avec la fiche (`uts[k].sh`) : relue plus tard, elle montre ce qu'il voyait ce jour-là.
   Lecture seule, bougies lues par `rdBars` (33), deux UT à la fois, jamais plus souvent que nécessaire.
   ========================================================================== */
var SIL_K = IS_BETA ? 'cranSilB' : 'cranSil', SIL_N = 60, SIL = { M: null, B: {}, last: {}, h: '' };
const silMem = () => { if (!SIL.M) { try { SIL.M = JSON.parse(localStorage.getItem(SIL_K) || '{}') || {}; } catch { SIL.M = {}; } } return SIL.M; };
const silId = (inst, u) => String(inst || '').trim().toUpperCase() + '|' + u;
/* vieille de plus de 2 bougies (jamais moins de 15 min) = plus la vraie forme */
const silOk = (S, u) => !!S && Date.now() - S.at < Math.max(9e5, 2 * cvPer(u));
/* ses sommets et ses creux : un mouvement compte s'il fait au moins 14 % de la hauteur montrée. Rend des nombres de 0 à 100 */
function silPts(A) {
  const B = A.slice(-SIL_N), n = B.length; if (n < 12) return null;
  const lo = Math.min(...B.map(b => b.l)), hi = Math.max(...B.map(b => b.h)), H = hi - lo; if (!(H > 0)) return null;
  const min = H * .14, P = [[0, B[0].o]]; let d = 0, hx = 0, lx = 0;
  for (let i = 0; i < n; i++) {
    if (B[i].h > B[hx].h) hx = i; if (B[i].l < B[lx].l) lx = i;
    if (d >= 0 && B[hx].h - B[i].l >= min && i > hx) { if (hx) P.push([hx, B[hx].h]); d = -1; lx = i; }
    else if (d <= 0 && B[i].h - B[lx].l >= min && i > lx) { if (lx) P.push([lx, B[lx].l]); d = 1; hx = i; }
  }
  const z = d > 0 ? [hx, B[hx].h] : d < 0 ? [lx, B[lx].l] : null; if (z && z[0] > P[P.length - 1][0] && z[0] < n - 1) P.push(z);
  P.push([n - 1, B[n - 1].c]);
  return { p: P.flatMap(([i, v]) => [Math.round(100 * i / (n - 1)), Math.round(100 * (hi - v) / H)]) };
}
/* la forme à montrer : neuve si les bougies sont là, sinon la dernière gardée. ask = on peut en demander */
function silGet(inst, u, ask) {
  const id = silId(inst, u), M = silMem(), X = RD.C[id];
  if (X && X.B && X.B !== SIL.B[id]) { SIL.B[id] = X.B; const s = silPts(X.B); if (s) { M[id] = { ...s, at: X.bt || Date.now() }; clearTimeout(SIL.sT); SIL.sT = setTimeout(silSave, 800); } }
  if (ask && inst && !(M[id] && Date.now() - M[id].at < Math.min(6e5, cvPer(u) / 2)) && UTS.filter(([k]) => (RD.C[silId(inst, k)] || {}).busy).length < 2) rdBars(inst, u);
  return silOk(M[id], u) ? M[id] : null;
}
function silSave() { const M = silMem(); Object.keys(M).sort((a, b) => M[b].at - M[a].at).slice(60).forEach(k => delete M[k]); try { localStorage.setItem(SIL_K, JSON.stringify(M)); } catch { } }
/* sans bougies : grands mouvements en W1, petits et nombreux en M5 */
const SIL_DRAW = { W1: 1, D1: 2, H3: 2, H1: 3, M15: 4, M5: 5 };
function silFake(t, u) {
  if (!t || t === 'unsure') return [0, 50, 100, 50];
  const n = SIL_DRAW[u] || 3, P = [];
  if (t === 'range') { for (let i = 0; i <= n + 2; i++) P.push(100 * i / (n + 2), i === 0 || i === n + 2 ? 50 : i % 2 ? 22 : 78); return P; }
  const y = v => t === 'up' ? 100 - v : v, st = 100 / (n + 1), back = [.42, .3, .5, .35, .45]; let v = 6; P.push(0, y(v));
  for (let i = 0; i <= n; i++) { const x = i * st, top = 6 + 88 * (i + 1) / (n + 1); P.push(x + st * (i < n ? .62 : 1), y(top)); v = top; if (i < n) P.push(x + st, y(top - 88 / (n + 1) * back[i % 5] * 1.3)); }
  return P;
}
const SIL_NM = { up: 'hausse', down: 'baisse', range: 'range', unsure: 'incertain' }, SIL_AR = { up: '▲', down: '▼', range: '<svg viewBox="0 0 16 10"><path d="M1.500 5h13M4.500 2l-3 3 3 3M11.500 2l3 3-3 3"/></svg>', unsure: '?' };
/* o.inst = marché suivi maintenant ; sans lui, la forme rangée dans la fiche */
function silHtml(src, vis, o = {}) {
  const n = vis.length; if (!n) return '';
  const N = Math.max(n, 4), W = 340, H = 84, cw = W / N, pad = 6, w = cw - 2 * pad, y0 = 8, h = H - 16, f = v => v.toFixed(1);
  const S = vis.map(k => o.inst ? silGet(o.inst, k, o.ask) : (src[k] || {}).sh || null), T = vis.map(k => esc((src[k] || {}).trend || ''));
  const g = vis.map((k, i) => {
    const s = S[i], t = T[i], x0 = i * cw + pad, p = s ? s.p : silFake(t, k), X = v => f(x0 + v * w / 100), Y = v => f(y0 + v * h / 100); let d = '';
    for (let j = 0; j < p.length; j += 2) d += `${j ? 'L' : 'M'}${X(p[j])} ${Y(p[j + 1])}`;
    const nu = o.inst && SIL.last[k] !== undefined && SIL.last[k] !== t && t ? ' nu' : '';
    return `<g class="${t || 'none'}${s ? '' : ' fk'}${nu}">${s ? `<path class="sf" style="fill:url(#sg-${o.inst ? 'p' : 'd'}-${t || 'none'})" d="${d}L${X(100)} ${H}L${X(0)} ${H}Z"/>` : ''}<path class="sl"${s ? ' pathLength="100"' : ''} style="stroke-width:${f(2.5 - .16 * UTS.findIndex(([u]) => u === k))}" d="${d}"/>${s ? `<circle cx="${X(100)}" cy="${Y(p[p.length - 1])}" r="2.600"/>` : ''}</g>`;
  }).join('');
  if (o.inst) SIL.last = Object.fromEntries(vis.map((k, i) => [k, T[i]]));
  return `<div class="us sil${T.some(Boolean) ? '' : ' void'}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${vis.map((u, i) => `${u} ${SIL_NM[T[i]] || 'à lire'}`).join(', ')}"><defs>${[...new Set(T.map(t => t || 'none'))].map(t => `<linearGradient id="sg-${o.inst ? 'p' : 'd'}-${t}" class="${t}" x2="0" y2="1"><stop offset="0" stop-opacity=".34"/><stop offset="1" stop-opacity="0"/></linearGradient>`).join('')}</defs>${g}</svg><div style="grid-template-columns:repeat(${N},1fr)">${vis.map((u, i) => `<b class="${T[i] || 'none'}">${u}<i>${SIL_AR[T[i]] || ''}</i></b>`).join('')}</div></div>`;
}
/* dans Préparer. Position déjà prise : la forme de ce jour-là, pas celle de maintenant */
const silNow = () => notExecuted() ? $('tInstrument').value.trim() : '';
const silBox = (src, vis) => { const inst = silNow(); return silHtml(src, vis, { inst, ask: !!inst && dataLoaded && curPage === 'prepare' && ctReady() }); };
/* des bougies arrivent : seule la rangée change, et seulement si le dessin change */
function silFresh() {
  const e = document.querySelector('#pUtAlign .us'); if (!e || curPage !== 'prepare' || !silNow()) return;
  const h = silBox(newPUT, UTS.map(([k]) => k)); if (h === SIL.h) return; SIL.h = h; e.outerHTML = h;
}
/* à l'enregistrement : la forme du moment part avec la fiche */
function silStamp(src) { const inst = silNow(); if (inst) UTS.forEach(([k]) => { const s = src[k].trend && silGet(inst, k); if (s) { const { at, ...q } = s; src[k].sh = q; } else delete src[k].sh; }); }
