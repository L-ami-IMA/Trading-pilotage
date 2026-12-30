/* ==========================================================================
   79 — LA ZONE (28/12, son « Les 3 ») : un rectangle, pour un support ou une résistance qui n'est pas un prix exact
   `type: 'box'` : a et b = deux coins opposés (temps + prix, aimantés). `ext: 1` = continue vers la droite (« Infini »), sinon elle s'arrête où il l'a tracée. Son dernier choix vaut pour la suivante.
   · POUR LES ORDRES : ses deux bords, chacun une horizontale comme les autres (`cvEdges` → `bxEdges`, « #0 » toujours le haut, « #1 » toujours le bas). Entrée, stop, objectif, robot : rien de nouveau à apprendre.
   · POUR LA LECTURE (passages numérotés, Confrontation, point du matin) : UNE seule ligne, son milieu, avec sa demi-hauteur comme tolérance (`cvReads` → `bxMid`).
     Toucher la zone = un passage ; clôturer de l'autre côté = cassée. Sinon elle compterait deux fois.
   · Ce n'est pas une figure (`cvIsZone` = canal, triangle, biseau) : jamais « quitté », jamais comparée par « Second regard ».
   · Remplissage léger sous les bougies. Petite zone : on la touche dedans ; grande : par ses bords, pour ne pas gêner le graphique.
   ========================================================================== */
CV_ICO.box = '<svg viewBox="0 0 24 24" width="26" height="26"><rect x="3" y="7" width="18" height="10" rx="1" fill="currentColor" opacity=".32"/><path d="M3 7h18M3 17h18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const cvIsBox = d => !!d && d.type === 'box';
const bxR = d => ({ t0: Math.min(d.a.t, d.b.t), t1: Math.max(d.a.t, d.b.t), hi: Math.max(d.a.p, d.b.p), lo: Math.min(d.a.p, d.b.p) });
const bxExt0 = () => { try { return localStorage.getItem('cvBox') === '1'; } catch { return false; } };
function bxEdges(d) {
  const r = bxR(d), st = { type: 'h', ut: d.ut, col: d.col, w: d.w, dash: d.dash, lock: d.lock, st: d.st, par: d.id, fw: svOn(d) ? 1 : 0, ...(d.ext ? {} : { t1: r.t1 }) };
  return [{ ...st, id: d.id + '#0', a: { t: r.t0, p: r.hi }, nm: 'haut de zone' }, { ...st, id: d.id + '#1', a: { t: r.t0, p: r.lo }, nm: 'bas de zone' }];
}
function bxMid(d) { const r = bxR(d); return { type: 'h', id: d.id, ut: d.ut, a: { t: r.t0, p: (r.hi + r.lo) / 2 }, tol: Math.max((r.hi - r.lo) / 2, 1e-9), pass: d.pass, col: d.col, zone: true }; }
/* ce qui se LIT d'un trait : une zone = une ligne épaisse ; tout le reste = ses lignes */
const cvReads = (d, inst) => cvIsBox(d) ? [bxMid(d)] : cvEdges(d, inst);
const bxGap = (d, p) => { const r = bxR(d); return Math.max(0, p - r.hi, r.lo - p); }; /* 0 = dedans */
const bxNear = (d, p) => { const r = bxR(d); return Number.isFinite(p) ? Math.max(r.lo, Math.min(r.hi, p)) : (r.hi + r.lo) / 2; };
/* à l'écran : [gauche, haut, droite, bas] */
function bxPx(d) { const [e, f] = bxEdges(d), [x0, x1] = cvHx(e); return [x0, cvYp(e.a.p), x1, cvYp(f.a.p)]; }
const bxOk = d => { const [x0, y0, x1, y1] = bxPx({ ...d, ext: 0, st: '' }); return x1 - x0 >= 14 && y1 - y0 >= 4; };
function bxFill(x, d, K) {
  const [x0, y0, x1, y1] = bxPx(d), s = vtSt(d, K), a = Math.max(0, x0), b = Math.min(cvPW(), x1); if (!(b > a)) return;
  x.globalAlpha = s ? .12 : d.id === CV.sel ? .26 : .2; x.fillStyle = cvCol(d); x.fillRect(a, y0, b - a, Math.max(1, y1 - y0)); x.globalAlpha = 1;
}
/* un coin à l'écran : celui de droite est au bout montré quand la zone suit le prix (84) */
const bxCx = (d, k) => { const X = cvX(cvIdxT(d[k].t)); return !d.ext && svOn(d) && d[k].t === bxR(d).t1 ? Math.max(X, svX()) : X; };
function bxKnob(d) { const [x0, y0, x1, y1] = bxPx(d); return [(Math.max(x0, 0) + Math.min(x1, cvPW())) / 2, (y0 + y1) / 2]; }
function bxDraw(x, d, lw, col, sel) {
  const [x0, y0, x1, y1] = bxPx(d), W = Math.max(1, Math.min(lw, 2.2)); x.lineWidth = W;
  [y0, y1].forEach((v, n) => { const y = Math.round(v) + .5; x.lineWidth = W + (sel && n === CV.selEdge ? 1.2 : 0); x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke(); });
  x.lineWidth = 1; x.globalAlpha = .55; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0, y1); if (!d.ext && d.st !== 'a') { x.moveTo(x1, y0); x.lineTo(x1, y1); } x.stroke(); x.globalAlpha = 1; x.setLineDash([]);
  if (!sel || d.lock || (CV.ed && CV.ed.draft === d)) return;
  if (!(CV.ed && CV.ed.d === d)) cvMoveKnob(x, ...bxKnob(d), col);
  for (const k of ['a', 'b']) { x.beginPath(); x.arc(bxCx(d, k), cvYp(d[k].p), 7, 0, 7); x.fillStyle = col; x.fill(); x.strokeStyle = CV_COL.bg; x.lineWidth = 2; x.stroke(); }
}
/* sous le doigt : un coin ou la poignée du milieu si elle est choisie, un bord, ou l'intérieur d'une petite zone */
function bxHit(d, px, py, tol) {
  const [x0, y0, x1, y1] = bxPx(d), edge = Math.abs(py - y0) <= Math.abs(py - y1) ? 0 : 1, mine = d.id === CV.sel && !d.lock;
  if (mine) {
    const C = ['a', 'b'].map(k => [k, Math.hypot(px - bxCx(d, k), py - cvYp(d[k].p))]).sort((p, q) => p[1] - q[1])[0], [mx, my] = bxKnob(d), m = Math.hypot(px - mx, py - my);
    if (C[1] < 26 && C[1] <= m) return { dist: 0, handle: C[0], edge }; if (m < 24) return { dist: 0, handle: null, edge: CV.selEdge };
  }
  const ox = Math.max(x0 - px, 0, px - x1), oy = Math.max(y0 - py, 0, py - y1), side = Math.min(Math.abs(px - x0), d.ext ? Infinity : Math.abs(px - x1));
  if (ox || oy) return { dist: Math.hypot(ox, oy), handle: null, edge }; const b = Math.min(py - y0, y1 - py, side);
  return { dist: (tol > 16 || mine) && y1 - y0 <= 90 ? Math.min(b, 13) : b, handle: null, edge };
}
