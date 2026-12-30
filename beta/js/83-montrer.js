/* ==========================================================================
   83 — MONTRER L'ENDROIT (30/12, sa demande : « ça peut s'illuminer un temps pour que je vois direct ? Le trait puis un rond qui me montre l'endroit exact »)
   Une ligne de « Pendant ton absence » touchée → le graphique s'ouvre, le reste s'assombrit, SON trait s'allume de gauche à droite, puis un rond se referme sur la bougie où c'est arrivé, avec le mot de la carte (« Cassure à 6 h 30 »).
   Tout s'éteint seul en 6 s environ. Un DESSIN par-dessus le graphique : ni le trait, ni son style, ni un ordre ne changent ; rien n'est enregistré, jamais sur une photo, jamais pendant un ticket, un outil ou « J'attends ».
   · Rien ne commence tant que les bougies de la bonne UT ne sont pas arrivées : sinon il jouerait devant un graphique vide, ou au mauvais endroit.
   · Le rond est sur la bougie qui CONTIENT le moment (sur une grande UT, la bougie en cours), et sur le trait tel qu'il est dessiné à cet endroit.
   · Moment sorti de l'écran à gauche : le graphique y va. Pas de moment (ligne seulement « proche ») : le trait s'allume, sans rond inventé.
   Appareil réglé sur « moins d'animations » : tout apparaît d'un coup, sans balayage ni onde.
   ========================================================================== */
const MF = { q: null, T: { line: 650, dot: 560, veil: 3300, hold: 5300, end: 6300 }, WAIT: 25000 };
/* même couleur que le dessin de la carte : orange = cassure, bleu = en cours, clair = le reste */
const mfCol = k => k === 'x' ? '#ffcf85' : k === 'v' || k === 'on' ? '#8fc0ff' : '#e6eefa';
const mfOff = () => { MF.q = null; };
/* l'instant (début de la bougie concernée) et le mot, tirés de la ligne du point du matin. t = 0 : pas de moment à montrer */
function mfWhat(r, P) {
  const e = r.ev, z = (at, s, p = P) => ({ t: at - p, s: `${s} ${wtWhen(at)}` });
  if (r.k === 'x' && e) return z(e.at, 'Cassure'); if (r.k === 'r' && e) return z(e.at, 'Reprise');
  if (r.k === 't' && r.fx) return z(r.fx.at, r.fg ? 'Sorti' : `Passé ${r.dir > 0 ? 'au-dessous' : 'au-dessus'}`);
  if (r.k === 't') return z(r.at, 'Touchée', 0);
  if (r.k === 'v') return { t: -1, s: 'En train de passer' }; if (r.k === 'on') return { t: -1, s: 'Le prix est dessus' }; /* -1 = la bougie en cours */
  return { t: 0, s: '' };
}
function mfGo(q) { MF.q = { ...q, inst: String(q.inst).toUpperCase(), at: performance.now(), t0: 0 }; cvDirty(); }
/* le trait montré, relu à chaque image : déplacé ou effacé entre-temps, on suit */
function mfLine(q) {
  const [id, n] = q.id.split('#'), d = cvDrList().find(x => x.id === id); if (!d) return null;
  if (cvIsBox(d)) { const [x0, y0, x1, y1] = bxPx(d), r = bxR(d); return { box: [x0, y0, x1, y1], r, a: [x0, (y0 + y1) / 2], b: [x1, (y0 + y1) / 2], w: 1.6 }; }
  const l = cvReads(d, CV.inst)[+n || 0]; if (!l) return null; const w = Math.max(1.8, cvWd(d) + .8);
  if (l.type === 'h') { const [x0, x1] = cvHx(l), y = cvYp(l.a.p); return { a: [x0, y], b: [x1, y], w }; }
  const g = cvSegPx(l), [a, b] = g.s0[0] <= g.s1[0] ? [g.s0, g.s1] : [g.s1, g.s0]; return { a, b, w };
}
/* le rond : milieu de la bougie, à la hauteur du trait. null = pas de moment, ou plus dans les bougies */
function mfSpot(q, L) {
  const n = CV.bars.length; if (!q.t || !n) return null; const i = q.t < 0 ? n - 1 : Math.min(n - 1, Math.floor(cvIdxT(q.t) + 1e-6)); if (i < 0 || (q.t > 0 && q.t < CV.bars[0].t)) return null;
  const x = cvX(i), dx = L.b[0] - L.a[0]; let y = Math.abs(dx) < 1 ? L.a[1] : L.a[1] + (L.b[1] - L.a[1]) * (x - L.a[0]) / dx;
  if (L.box) { const b = CV.bars[i], m = (L.r.hi + L.r.lo) / 2; y = cvYp(Math.max(L.r.lo, Math.min(L.r.hi, Math.max(b.l, Math.min(b.h, m))))); } /* une zone : le bord que la bougie a vraiment atteint */
  return { i, x, y };
}
const mfReady = () => CV.bars.length > 0 && !!CV.drAll && !CV.loading && (CV.live || !!CV.err) && CV.bars.inst === CV.inst && CV.bars.ut === CV.ut;
const mfBusy = () => !!OR.sheet || !!WT.on || !!CV.tool || !!CV.ed || !!NT.d || !!PHO.mode;
/* à faire avant de calculer l'échelle : amener le moment à l'écran, une seule fois, au départ */
function mfStart() {
  const q = MF.q; if (!q || CV.shot) return; const now = performance.now();
  if (!CV.on || String(CV.inst).toUpperCase() !== q.inst || CV.ut !== q.ut || mfBusy() || (q.t0 ? now - q.t0 > MF.T.end : now - q.at > MF.WAIT)) { mfOff(); return; }
  if (q.t0 || !mfReady()) return;
  q.t0 = now; q.still = matchMedia('(prefers-reduced-motion:reduce)').matches; if (!q.t || q.t < 0 || q.t < CV.bars[0].t) return;
  const i = Math.floor(cvIdxT(q.t) + 1e-6), x = cvX(i); if (x > cvPW() * .12 && x < cvPW() - 8) return;
  CV.off = cvRm() + (CV.bars.length - 1 - i) - cvPW() * .5 / CV.bw; CV.vel = 0; cvClamp(); if (OR.posFit) OR.posFit = null; /* le prix d'aujourd'hui n'a plus à tenir dans l'échelle */
}
const mfEase = v => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3;
/* le voile et le trait : sous les ordres et les prix */
function mfDraw(x, PW, PH) {
  const q = MF.q; if (!q || !q.t0 || CV.shot || !CV.yMap) return; const L = mfLine(q); if (!L) { mfOff(); return; }
  const T = MF.T, e = performance.now() - q.t0, S = mfSpot(q, L), out = 1 - mfEase((e - T.hold) / (T.end - T.hold)), veil = Math.min(1, e / 220) * (1 - mfEase((e - T.veil) / 900)) * .62, col = mfCol(q.k);
  x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip(); x.setLineDash([]); x.lineCap = 'round';
  if (veil > .005) { /* tout s'efface un peu, sauf autour du rond */
    if (S) { const g = x.createRadialGradient(S.x, S.y, 34, S.x, S.y, 190); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${veil})`); x.fillStyle = g; } else x.fillStyle = `rgba(0,0,0,${veil * .8})`;
    x.fillRect(0, 0, PW, PH);
  }
  /* la partie visible du trait, prolongée jusqu'au rond s'il s'arrête avant */
  let [a, b] = [L.a, L.b]; if (S && !L.box) { if (S.x > b[0]) b = [S.x, S.y]; else if (S.x < a[0]) a = [S.x, S.y]; }
  const dx = b[0] - a[0], dy = b[1] - a[1]; let k0 = 0, k1 = 1; for (const [o, d, m] of [[a[0], dx, PW], [a[1], dy, PH]]) if (Math.abs(d) > 1e-6) { const u = -o / d, v = (m - o) / d; k0 = Math.max(k0, Math.min(u, v)); k1 = Math.min(k1, Math.max(u, v)); }
  const p = q.still ? 1 : mfEase(e / T.line);
  if (k1 > k0) {
    const at = k => [a[0] + dx * k, a[1] + dy * k], s = at(k0), h = at(k0 + (k1 - k0) * p);
    if (L.box) { const X0 = Math.max(0, L.box[0]), w = (Math.min(PW, L.box[2]) - X0) * p; x.globalAlpha = .2 * out; x.fillStyle = col; x.fillRect(X0, L.box[1], w, L.box[3] - L.box[1]); x.strokeStyle = col; x.lineWidth = L.w; x.globalAlpha = out; for (const y of [L.box[1], L.box[3]]) { x.beginPath(); x.moveTo(X0, y); x.lineTo(X0 + w, y); x.stroke(); } }
    else for (const [w, o, c] of [...[22, 19, 16, 13.5, 11, 8.5, 6.5, 4.5, 2.5].map((w, i) => [w, .035 + i * .012, col]) /* beaucoup de couches fines : un halo doux, sans marches */, [0, 1, cvMix(col, '#ffffff', .25)]]) { x.globalAlpha = o * out; x.strokeStyle = c; x.lineWidth = w + L.w; x.beginPath(); x.moveTo(...s); x.lineTo(...h); x.stroke(); }
    if (p < 1) { const g = x.createRadialGradient(h[0], h[1], 0, h[0], h[1], 20); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 1 - p * .7; x.fillStyle = g; x.beginPath(); x.arc(h[0], h[1], 20, 0, 7); x.fill(); } /* la tête de lumière qui court */
  }
  x.restore();
}
/* le rond et son mot : par-dessus tout le reste */
function mfTop(x, PW, PH) {
  const q = MF.q; if (!q || !q.t0 || CV.shot) return; cvDirty(); /* image suivante */ const L = mfLine(q), S = L && mfSpot(q, L); if (!S) return;
  const T = MF.T, e = performance.now() - q.t0 - (q.still ? 0 : T.dot); if (e < 0) return; if (!q.buzz) { q.buzz = true; ordVib(14); }
  if (S.x < -10 || S.x > PW + 10 || S.y < -10 || S.y > PH + 10) return;
  const col = mfCol(q.k), out = 1 - mfEase((e + T.dot - T.hold) / (T.end - T.hold)), p = q.still ? 1 : mfEase(e / 420), R = 13 + 46 * (1 - p);
  x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip(); x.setLineDash([]);
  if (!q.still) for (let n = 0; n < 3; n++) { const u = (e - 380 - n * 700) / 1200; if (u <= 0 || u >= 1) continue; x.globalAlpha = .55 * (1 - u) ** 1.6 * out; x.strokeStyle = col; x.lineWidth = 2.2 - 1.4 * u; x.beginPath(); x.arc(S.x, S.y, 13 + 34 * mfEase(u), 0, 7); x.stroke(); } /* trois ondes */
  x.globalAlpha = p * out; x.strokeStyle = CV_COL.bg; x.lineWidth = 5.5; x.beginPath(); x.arc(S.x, S.y, R, 0, 7); x.stroke(); x.strokeStyle = col; x.lineWidth = 2.6; x.stroke();
  x.fillStyle = col; x.strokeStyle = CV_COL.bg; x.lineWidth = 1.5; x.beginPath(); x.arc(S.x, S.y, 3.4, 0, 7); x.fill(); x.stroke();
  const v = q.still ? 1 : mfEase((e - 260) / 320);
  if (v > 0) { /* le mot : du côté d'où vient le prix, là où il gêne le moins ; de l'autre s'il n'y a pas la place */
    x.font = '650 13px system-ui,sans-serif'; const w = x.measureText(q.s).width + 22, h = 28, up = q.dir > 0 ? S.y + 26 + h + 6 > PH : S.y - 26 - h - 6 >= 0, X = Math.max(6, Math.min(PW - w - 6, S.x - w / 2)), Y = (up ? S.y - 26 - h : S.y + 26) + (up ? 6 : -6) * (1 - v), tx = Math.max(X + 12, Math.min(X + w - 12, S.x));
    x.globalAlpha = v * out; x.strokeStyle = col; x.lineWidth = 1.4; x.beginPath(); x.moveTo(S.x, S.y + (up ? -14 : 14)); x.lineTo(tx, up ? Y + h : Y); x.stroke();
    x.fillStyle = '#101d2f'; cvRR(x, X, Y, w, h, 10); x.fill(); x.stroke(); x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q.s, X + w / 2, Y + h / 2 + .5);
    q.box = [X, Y, w, h];
  }
  q.spot = [S.x, S.y, S.i]; x.restore();
}
