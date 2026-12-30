/* ==========================================================================
   83 — MONTRER L'ENDROIT (30/12, sa demande : « ça peut s'illuminer un temps pour que je vois direct ? Le trait puis un rond qui me montre l'endroit exact »)
   Une ligne de « Pendant ton absence » touchée → le graphique s'ouvre, le reste s'assombrit, SON trait s'allume de gauche à droite, puis un rond se referme sur la bougie où c'est arrivé, avec le mot de la carte (« Cassure à 6 h 30 »).
   Tout s'éteint seul en 6 s environ. Un DESSIN par-dessus le graphique : ni le trait, ni son style, ni un ordre ne changent ; rien n'est enregistré, jamais sur une photo, jamais pendant un ticket, un outil ou « J'attends ».
   · Rien ne commence tant que les bougies de la bonne UT ne sont pas arrivées : sinon il jouerait devant un graphique vide, ou au mauvais endroit.
   · Le rond est sur la bougie qui CONTIENT le moment (sur une grande UT, la bougie en cours), et sur le trait tel qu'il est dessiné à cet endroit.
   · Moment sorti de l'écran à gauche : le graphique y va. Pas de moment (ligne seulement « proche ») : le trait s'allume, sans rond inventé.
   · FLUIDE (30/12, 10 h 46, « elle fait ralentie un peu. Garde-la mais rends-la moins lourde ») : avant, tout le graphique était redessiné à chaque image. Maintenant c'est un calque posé dessus (`#mfL`) : le trait lumineux est dessiné UNE fois,
     puis le téléphone ne fait que glisser, grandir et fondre des images déjà prêtes (`transform` et `opacity` seulement : jamais autre chose ici, sinon il recommence à saccader). Le graphique qui bouge dessous (prix, doigt) replace le calque, sans relancer l'animation.
   Appareil réglé sur « moins d'animations » : tout apparaît d'un coup, sans balayage ni onde.
   ========================================================================== */
const MF = { q: null, T: { line: 650, dot: 560, veil: 3300, hold: 5300, end: 6300 }, WAIT: 25000 };
/* même couleur que le dessin de la carte : orange = cassure, bleu = en cours, clair = le reste */
const mfCol = k => k === 'x' ? '#ffcf85' : k === 'v' || k === 'on' ? '#8fc0ff' : '#e6eefa';
const mfOff = () => { const q = MF.q; MF.q = null; if (q && q.el) q.el.remove(); if (q) clearTimeout(q.end); };
/* l'instant (début de la bougie concernée) et le mot, tirés de la ligne du point du matin. t = 0 : pas de moment à montrer */
function mfWhat(r, P) {
  const e = r.ev, z = (at, s, p = P) => ({ t: at - p, s: `${s} ${wtWhen(at)}` });
  if (r.k === 'x' && e) return z(e.at, 'Cassure'); if (r.k === 'r' && e) return z(e.at, 'Reprise');
  if (r.k === 't' && r.fx) return z(r.fx.at, r.fg ? 'Sorti' : `Passé ${r.dir > 0 ? 'au-dessous' : 'au-dessus'}`);
  if (r.k === 't') return z(r.at, 'Touchée', 0);
  if (r.k === 'v') return { t: -1, s: 'En train de passer' }; if (r.k === 'on') return { t: -1, s: 'Le prix est dessus' }; /* -1 = la bougie en cours */
  return { t: 0, s: '' };
}
function mfGo(q) { mfOff(); MF.q = { ...q, inst: String(q.inst).toUpperCase(), at: performance.now(), t0: 0 }; cvDirty(); }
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
const MF_OUT = 'cubic-bezier(.22,.8,.3,1)', mfPx = (x, y) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
/* le calque et ses mouvements : créés une fois, au départ */
function mfBuild(q, PW, PH) {
  const T = MF.T, el = document.createElement('div'), $e = c => el.querySelector(c); el.id = 'mfL'; el.setAttribute('aria-hidden', 'true'); el.style.setProperty('--c', mfCol(q.k));
  el.innerHTML = `<i class="v"></i><div class="w"><div class="n"><canvas></canvas></div></div><i class="h"></i><div class="s"><i class="o"></i><i class="o"></i><i class="o"></i><i class="r"></i><i class="p"></i><b></b></div>`; $e('.s b').textContent = q.s; CV.cv.after(el);
  const an = (e, k, o) => e.animate(k, { fill: 'both', easing: MF_OUT, ...o }); q.el = el; q.v = $e('.v'); q.cv = $e('canvas'); q.s1 = $e('.s'); q.hd = $e('.h'); q.w = $e('.w'); q.n = $e('.n');
  an(q.v, [{ opacity: 0, easing: 'ease-out' }, { opacity: 1, offset: .06 }, { opacity: 1, offset: .78, easing: 'ease-in-out' }, { opacity: 0 }], { duration: T.veil + 900, easing: 'linear' });
  for (const e of [q.w, q.s1]) an(e, [{ opacity: 1 }, { opacity: 0 }], { duration: T.end - T.hold, delay: T.hold, fill: 'forwards', easing: 'ease-in-out' });
  if (q.still) { el.classList.add('still'); return; }
  /* le trait se découvre : la fenêtre avance pendant que son contenu recule d'autant, rien n'est redessiné */
  an(q.w, [{ transform: 'translateX(-100%)' }, { transform: 'none' }], { duration: T.line }); an(q.n, [{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: T.line });
  const D = T.dot; an($e('.r'), [{ transform: 'scale(4.4)', opacity: 0 }, { opacity: 1, offset: .5 }, { transform: 'scale(1)', opacity: 1 }], { duration: 460, delay: D }); an($e('.p'), [{ transform: 'scale(0)' }, { transform: 'scale(1.35)', offset: .6 }, { transform: 'scale(1)' }], { duration: 420, delay: D + 60 });
  el.querySelectorAll('.o').forEach((e, n) => an(e, [{ transform: 'scale(.28)', opacity: .6 }, { transform: 'scale(1)', opacity: 0 }], { duration: 1250, delay: D + 380 + n * 700, fill: 'none' }));
  an($e('.s b'), [{ transform: 'translateY(var(--dy)) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, delay: D + 240 });
}
/* appelé à chaque dessin du graphique : replace le calque s'il a bougé dessous, sinon ne fait rien */
function mfSync(PW, PH) {
  const q = MF.q; if (!q || !q.t0 || CV.shot || !CV.yMap) return; const L = mfLine(q); if (!L) { mfOff(); return; } const S = mfSpot(q, L), T = MF.T;
  /* la partie visible du trait, prolongée jusqu'au rond s'il s'arrête avant */
  let [a, b] = [L.a, L.b]; if (S && !L.box) { if (S.x > b[0]) b = [S.x, S.y]; else if (S.x < a[0]) a = [S.x, S.y]; }
  const dx = b[0] - a[0], dy = b[1] - a[1]; let k0 = 0, k1 = 1; for (const [o, d, m] of [[a[0], dx, PW], [a[1], dy, PH]]) if (Math.abs(d) > 1e-6) { const u = -o / d, v = (m - o) / d; k0 = Math.max(k0, Math.min(u, v)); k1 = Math.min(k1, Math.max(u, v)); }
  const on = k1 > k0, at = k => [a[0] + dx * k, a[1] + dy * k], p = at(k0), h = at(k1), key = [PW, PH, on, ...p, ...h, ...(L.box || []), S ? S.x : 0, S ? S.y : 0].map(v => typeof v === 'number' ? Math.round(v * 4) : v).join(); if (key === q.key) return; q.key = key;
  const neu = !q.el; if (neu) { mfBuild(q, PW, PH); q.end = setTimeout(() => { if (MF.q === q) mfOff(); }, T.end + 60); }
  q.el.style.width = PW + 'px'; q.el.style.height = PH + 'px'; const col = mfCol(q.k);
  q.v.style.background = S ? `radial-gradient(circle at ${S.x.toFixed(1)}px ${S.y.toFixed(1)}px,transparent 34px,rgba(0,0,0,.6) 190px)` : 'rgba(0,0,0,.48)';
  /* le trait lumineux, dessiné une seule fois */
  const r = Math.min(2, CV.dpr), c = q.cv, x = c.getContext('2d'); if (c.width !== Math.round(PW * r) || c.height !== Math.round(PH * r)) { c.width = Math.round(PW * r); c.height = Math.round(PH * r); c.style.width = PW + 'px'; c.style.height = PH + 'px'; } x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, PW, PH); x.lineCap = 'round';
  if (on && L.box) { const X0 = Math.max(0, L.box[0]), w = Math.min(PW, L.box[2]) - X0; x.globalAlpha = .2; x.fillStyle = col; x.fillRect(X0, L.box[1], w, L.box[3] - L.box[1]); x.globalAlpha = 1; x.strokeStyle = col; x.lineWidth = L.w; for (const y of [L.box[1], L.box[3]]) { x.beginPath(); x.moveTo(X0, y); x.lineTo(X0 + w, y); x.stroke(); } }
  else if (on) for (const [w, o, k] of [...[22, 19, 16, 13.5, 11, 8.5, 6.5, 4.5, 2.5].map((w, i) => [w, .035 + i * .012, col]) /* beaucoup de couches fines : un halo doux, sans marches */, [0, 1, cvMix(col, '#ffffff', .25)]]) { x.globalAlpha = o; x.strokeStyle = k; x.lineWidth = w + L.w; x.beginPath(); x.moveTo(...p); x.lineTo(...h); x.stroke(); }
  if (neu && on && !q.still) { /* la tête de lumière court avec le bord de la fenêtre : même durée, même courbe, donc toujours au bout du trait */
    const y = X => Math.abs(h[0] - p[0]) < 1 ? p[1] : p[1] + (h[1] - p[1]) * (X - p[0]) / (h[0] - p[0]); q.hd.animate([{ transform: mfPx(0, y(0)) }, { transform: mfPx(PW, y(PW)) }], { duration: T.line, easing: MF_OUT, fill: 'both' }); const e = L.box ? 0 : 1;
    q.hd.animate([{ opacity: 0 }, { opacity: e, offset: .08 }, { opacity: e, offset: .4 }, { opacity: 0, offset: .8 }, { opacity: 0 }], { duration: T.line, fill: 'both' });
  }
  /* le rond et son mot : du côté d'où vient le prix, là où il gêne le moins ; de l'autre s'il n'y a pas la place */
  q.spot = S ? [S.x, S.y, S.i] : null; q.s1.style.display = S ? '' : 'none'; if (!S) return; q.s1.style.transform = mfPx(S.x, S.y); const m = q.s1.lastChild, W = q.lw = q.lw || m.offsetWidth, H = 28, dn = S.y + 26 + H < PH - 46, hi = S.y - 26 - H > 46 /* ni sous « Second regard », ni sous la consigne du haut */, up = q.dir > 0 ? !dn && S.y - 26 - H >= 0 : hi || !dn, X = Math.max(6, Math.min(PW - W - 6, S.x - W / 2)), Y = up ? S.y - 26 - H : S.y + 26;
  m.style.left = X - S.x + 'px'; m.style.top = Y - S.y + 'px'; m.className = up ? 'up' : ''; m.style.setProperty('--dy', up ? '7px' : '-7px'); m.style.setProperty('--tx', Math.max(12, Math.min(W - 12, S.x - X)) + 'px'); q.box = [X, Y, W, H];
  if (neu) setTimeout(() => { if (MF.q === q) ordVib(14); }, q.still ? 0 : T.dot);
}
