/* ==========================================================================
   81 — LA PETITE VUE DE L'UT AU-DESSUS (28/12, son « Les 3 ») : « je pourrais l'activer et la désactiver facilement ? »
   En haut à gauche. Un toucher sur « Vue D1 » l'ouvre, un toucher dessus la referme ; retenu d'une fois sur l'autre (`CT.cvMi`). Fermée au départ.
   · Son nom en haut (« D1 ») est un bouton : il passe aux autres UT plus grandes. Choix gardé pour chaque UT.
   · Dedans : ses bougies, TES traits au propre de cette UT et des plus grandes (mêmes couleurs), le dernier prix, et un cadre clair = ce que tu regardes en grand.
   · C'est une image à part (son propre canevas) : jamais sur une photo, jamais touchée par les gestes du graphique. Lecture seule, bougies lues par `rdBars` (33) ou dans le fichier reçu (60).
   · Bougies trop vieilles ou refusées : c'est dit, jamais une vieille vue qui a l'air vivante.
   ========================================================================== */
const MI = { el: null, cv: null, k: '', at: 0, L: new Map(), G: null /* repères du dernier dessin du fond */, fk: '' };
const MI_UP = { D1: 'W1', '4H': 'D1', H3: 'D1', H1: 'D1', M15: 'D1', M10: 'H3', M5: 'H3', M2: 'H1' }, MI_N = 46;
const miS = () => (CT && CT.cvMi) || {};
const miOver = u => CV_UTS.slice(0, CV_UTS.indexOf(u)); /* les UT plus grandes */
const miUt = () => { const w = (miS().ut || {})[CV.ut]; return miOver(CV.ut).includes(w) ? w : MI_UP[CV.ut] || ''; };
const miOn = () => !!miS().on;
function miPut(p) { const v = { ...miS(), ...p }; ctSave({ cvMi: v }).catch(() => { }); MI.k = ''; miChrome(); cvDirty(); }
function miInit() {
  const e = document.createElement('div'); e.id = 'cvMi'; e.className = 'cv-mi hide'; e.innerHTML = '<button type="button" class="mi-b" data-mi="x" aria-label="Fermer la petite vue"><canvas class="mi-f"></canvas><canvas class="mi-c"></canvas><span class="mi-w hide"></span></button><button type="button" class="mi-u" data-mi="u"></button><button type="button" class="mi-o" data-mi="o"></button>';
  $('cvWrap').appendChild(e); MI.el = e; MI.cv = e.querySelector('.mi-c'); MI.fr = e.querySelector('.mi-f');
  e.addEventListener('click', ev => {
    const b = ev.target.closest('[data-mi]'); if (!b || Date.now() - (MI.tap || 0) < 260) return; MI.tap = Date.now(); const k = b.dataset.mi; navigator.vibrate?.(8); /* l'ouverture et la fermeture sont au même endroit : pas les deux d'un coup */
    if (k === 'u') { const L = miOver(CV.ut).reverse(); if (L.length > 1) miPut({ ut: { ...(miS().ut || {}), [CV.ut]: L[(L.indexOf(miUt()) + 1) % L.length] } }); return; }
    miPut({ on: k === 'o' });
  });
}
function miChrome() {
  const e = MI.el; if (!e) return; const u = CV.on && CV.bars.length && !OR.sheet && !PHO.mode && !NT.d && !WT.on ? miUt() : '', on = !!u && miOn();
  const show = !!u && (on || (!CV.full && !CV.cross && !CV.tool)); /* en grand, réticule ou outil : la petite vue reste si elle est ouverte, le bouton fermé disparaît */
  e.classList.toggle('hide', !show); e.classList.toggle('on', on); if (!show) return;
  const o = e.querySelector('.mi-o'), t = e.querySelector('.mi-u'), h = `${cvIc('chart')}Vue ${u}`; if (o._h !== h) { o._h = h; o.innerHTML = h; } const g = u + (miOver(CV.ut).length > 1 ? cvIc('chev') : ''); if (t._h !== g) { t._h = g; t.innerHTML = g; t.setAttribute('aria-label', `Petite vue en ${u} : changer d’UT`); }
}
/* une étiquette du bord gauche (position hors de l'écran, idée, entrée qui attend) se touche : elle se pose à droite de la petite vue ou de son bouton, jamais dessous. Rend 0 s'il n'y a rien à éviter. */
function miX(y0, y1) { const e = MI.el; if (!e || CV.shot || OR.sheet || !e.offsetHeight) return 0; return y1 > e.offsetTop - 4 && y0 < e.offsetTop + e.offsetHeight + 4 ? e.offsetLeft + e.offsetWidth + 8 : 0; }
/* bougies : null = pas encore là ; false = rien à montrer */
function miBars(u) {
  if (ctReady()) { const B = rdBars(CV.inst, u); if (B) return B; const X = RD.C[CV.inst.toUpperCase() + '|' + u]; return X && X.err && !X.busy ? false : null; }
  const f = xtOf(CV.inst), B = f && f.ut[u]; if (!B) return false; const c = B.length + u + f.at; if (MI.fk !== c) { MI.fk = c; MI.fB = B.slice(-300).map(x => ({ t: x[0] * 6e4, o: x[1], h: x[2], l: x[3], c: x[4] })); } return MI.fB;
}
/* DEUX COUCHES (30/12, son idée : « c'est surtout l'encadré qui fait ralentir », et c'était vrai : 33 à 44 ms d'un coup, quatre fois par seconde).
   · Le fond (`miBase` : bougies et traits) ne se redessine que s'il change vraiment, jamais parce qu'on glisse.
   · Le cadre et le dernier prix (`miFrame`), une image presque vide, suivent le doigt à chaque image. */
const miFit = (c, W, H) => { const r = Math.min(3, devicePixelRatio || 1), w = Math.round(W * r), h = Math.round(H * r), x = c.getContext('2d'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, W, H); return x; };
/* appelé après chaque dessin du graphique */
function miDraw() {
  if (CV.shot || !MI.el) return; miChrome(); if (!MI.el.classList.contains('on') || MI.el.classList.contains('hide') || !CV.yMap) return;
  const u = miUt(), A = miBars(u), W = MI.el.clientWidth, H = MI.el.clientHeight, w = MI.el.querySelector('.mi-w'), say = A === null ? 'Je charge…' : A ? '' : `Pas de ${u} pour l’instant`; if (w.textContent !== say) w.textContent = say; w.classList.toggle('hide', !say);
  if (say) { if (MI.k !== say + u) { MI.k = say + u; MI.G = null; MI.cv.width = MI.cv.width; MI.fr.width = MI.fr.width; MI.fk = ''; } if (A === null) { clearTimeout(MI.t); MI.t = setTimeout(() => { if (CV.on) miDraw(); }, 500); } return; }
  if (!A.length || !W) return; const px = Number.isFinite(CV.last) ? CV.last : A[A.length - 1].c, G = MI.G;
  /* le fond : autres bougies, autres traits, autre taille, ou un prix sorti du cadre. Toutes les 5 s de toute façon (couleurs changées, ordre posé sur un trait) */
  const k = [CV.inst, CV.ut, u, W, H, CV.sel].join('|'), now = Date.now(), fait = G && k === MI.k && MI.J === CV.drJ && G.A === A && px >= G.lo && px <= G.hi;
  if (!fait || (now - MI.at > 5000 && !CV.drag)) { if (fait || !G || k !== MI.k || now - MI.at >= 240) { MI.at = now; MI.k = k; MI.J = CV.drJ; miBase(A, u, W, H, px); } else { clearTimeout(MI.t); MI.t = setTimeout(() => { if (CV.on) miDraw(); }, 250); } }
  miFrame(px);
}
/* ce qu'il regarde en grand, et le dernier prix */
function miFrame(px) {
  const G = MI.G, V = CV.yMap; if (!G) return; const { B, n, P, W, H, FW, X, Y, iT } = G, t0 = cvTIdx(cvIdx(0)), t1 = cvTIdx(cvIdx(cvPW()));
  const xa = Math.max(0, Math.min(W - 5, X(iT(t0) - .5))), xb = Math.min(W, Math.max(xa + 5, X(iT(Math.min(t1, B[n - 1].t + FW * P)) + .5))), ya = Math.max(0, Math.min(H - 5, Y(V.hi))), yb = Math.min(H, Math.max(ya + 5, Y(V.lo))), yp = Y(px);
  const k = [xa, xb, ya, yb, yp].map(v => v.toFixed(1)).join('|') + '|' + W + '|' + H; if (k === MI.fk) return; MI.fk = k;
  const x = miFit(MI.fr, W, H); x.fillStyle = 'rgba(159,190,228,.17)'; cvRR(x, xa, ya, xb - xa, yb - ya, 3); x.fill(); x.strokeStyle = 'rgba(190,212,240,.55)'; x.lineWidth = 1; x.stroke();
  x.strokeStyle = '#dbe7f5'; x.globalAlpha = .6; x.setLineDash([2, 3]); x.beginPath(); x.moveTo(0, yp); x.lineTo(W, yp); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
}
/* le fond : ses bougies et ses traits */
function miBase(A, u, W, H, px) {
  const B = A.slice(-MI_N), n = B.length, x = miFit(MI.cv, W, H);
  const P = cvPer(u), FW = 5, bw = (W - 8) / (n + FW); let lo = Math.min(px, ...B.map(b => b.l)), hi = Math.max(px, ...B.map(b => b.h)); const pad = (hi - lo) * .06 || 1; lo -= pad; hi += pad;
  const X = i => 4 + (i + .5) * bw, Y = v => 5 + (hi - v) / (hi - lo) * (H - 10), iT = t => { if (t >= B[n - 1].t) return n - 1 + (t - B[n - 1].t) / P; if (t <= B[0].t) return (t - B[0].t) / P; let a = 0, b = n - 1; while (b - a > 1) { const m = a + b >> 1; B[m].t <= t ? a = m : b = m; } return a + (t - B[a].t) / Math.max(1, B[b].t - B[a].t); };
  MI.G = { A, B, n, P, W, H, FW, X, Y, iT, lo, hi }; MI.fk = '';
  B.forEach((b, i) => { const xx = X(i), o = Y(Math.max(b.o, b.c)); x.fillStyle = x.strokeStyle = b.c >= b.o ? CV_COL.cUp : CV_COL.cDown; x.beginPath(); x.moveTo(xx, Y(b.h)); x.lineTo(xx, Y(b.l)); x.lineWidth = .8; x.stroke(); x.fillRect(xx - bw * .33, o, Math.max(1, bw * .66), Math.max(1, Y(Math.min(b.o, b.c)) - o)); });
  /* ses traits au propre de cette UT et des plus grandes : la même règle que sur le graphique */
  const tF = B[n - 1].t + 2 * P /* bout d'un trait qui suit */, q = CV_UTS.indexOf(u), jt = i => i < n ? B[i].t + P / 2 : B[n - 1].t + (i - n + 1.5) * P;
  for (const d of cvDrList()) {
    if (!vtLn(d) || d.st || vsI(d) > q) continue; x.strokeStyle = x.fillStyle = cvCol(d); x.lineWidth = d.id === CV.sel ? 2 : 1.2;
    if (cvIsBox(d)) { const z = bxR(d), a = Math.max(0, X(iT(z.t0))), b = d.ext ? W : Math.min(W, X(iT(svOn(d) ? Math.max(z.t1, tF) : z.t1))); if (b > a) { x.globalAlpha = .35; x.fillRect(a, Y(z.hi), b - a, Math.max(1.5, Y(z.lo) - Y(z.hi))); x.globalAlpha = 1; } continue; }
    for (const e of cvEdges(d)) {
      if (e.type === 'h') { const y = Y(e.a.p); if (y < 0 || y > H) continue; x.beginPath(); x.moveTo(e.t1 ? Math.max(0, X(iT(e.a.t))) : 0, y); x.lineTo(e.t1 ? Math.min(W, X(iT(svOn(e) ? Math.max(e.t1, tF) : e.t1))) : W, y); x.stroke(); continue; }
      const ck = [e.id, e.a.t, e.a.p, e.b.t, e.b.p, e.ka, e.kb, e.ext, e.fw, cvCut(e), B[0].t, B[n - 1].t, u, CV.inst].join(); let G = MI.L.get(ck); if (!G) { G = []; for (let i = 0, cut = cvCut(e); i < n + FW && !(cut && jt(i) > cut + P) && !(i > n + 1 && e.type === 'seg' && !e.tip && cvExt(e) < 1 && svOn(e) && !cvLong(e)); i++) { const v = lnAt(e, jt(i), CV.inst); if (Number.isFinite(v)) { if (G.length < 2) G.push([i, v]); else G[1] = [i, v]; } } if (MI.L.size > 120) MI.L.clear(); MI.L.set(ck, G); }
      if (G.length < 2) continue; x.beginPath(); x.moveTo(X(G[0][0]), Y(G[0][1])); x.lineTo(X(G[1][0]), Y(G[1][1])); x.stroke(); /* droite entre ses deux bouts visibles, comme sur le graphique */
    }
  }
}
