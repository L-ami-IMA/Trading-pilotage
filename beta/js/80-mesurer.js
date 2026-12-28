/* ==========================================================================
   80 — MESURER (28/12, son « Les 3 ») : d'un point à un autre, combien de points, de bougies, de temps
   Pour voir jusqu'où va vraiment un rebond. Un fait, aucun jugement ; rien n'est enregistré, ce n'est pas un tracé (ni ordre, ni Confrontation, ni photo ne la voient).
   · La règle, à côté de l'appareil photo : un toucher, puis glisser d'un point à l'autre (aimanté). Un autre glissé mesure autre chose. « Fini » referme.
   · Depuis le réticule (appui long), en grand aussi : « Mesurer d'ici ».
   C'est un outil comme les autres (`CV.tool = 'mes'`) : loupe, aimant, deux touchers, deux doigts pour zoomer viennent avec. Il n'est jamais retenu comme « dernier outil ».
   ========================================================================== */
CV_I.rule = '<path d="M3.500 15.500 15.500 3.500l5 5-12 12z"/><path d="m7 12 2 2M10 9l2.500 2.500M13 6l2 2"/>';
const MS = { d: null };
const msIn = () => CV.tool === 'mes';
function msInit() {
  const w = $('cvWrap'), b = document.createElement('button'); b.type = 'button'; b.id = 'cvMsB'; b.className = 'cv-cam cv-msb'; b.setAttribute('aria-label', 'Mesurer'); b.innerHTML = cvIc('rule'); w.appendChild(b); b.addEventListener('click', () => { if (CV.bars.length) msStart(); });
  const p = document.createElement('button'); p.type = 'button'; p.id = 'cvMsP'; p.className = 'cv-msp hide'; w.appendChild(p); p.addEventListener('click', () => { if (Date.now() - (MS.at || 0) < 220) return; msIn() ? msEnd() : msStart(true); });
  const t = document.createElement('span'); t.className = 'cv-mst'; t.innerHTML = `${cvIc('rule')}Mesurer`; CV.el.querySelector('.cv-trc').prepend(t);
}
function msStart(here) {
  const k = here && CV.cross; MS.d = null; CV.tool = 'mes'; CV.many = false; CV.triS = null; CV.sel = null; CV.pendA = null; navigator.vibrate?.(10);
  if (k) { const s = cvSnap(k.x, k.y); if (s) CV.pendA = { t: s.t, p: s.p }; } CV.cross = null; cvMagKey = ''; cvDrChrome(); cvDirty();
}
function msEnd() { const on = msIn(); MS.d = null; if (on) { CV.tool = null; CV.pendA = null; } navigator.vibrate?.(8); cvDrChrome(); cvDirty(); }
function msClear() { MS.d = null; if (msIn()) { CV.tool = null; CV.pendA = null; } }
/* doigt levé : la mesure reste affichée, l'outil reste en main */
function msDone(d) { if (Math.hypot(cvX(cvIdxT(d.a.t)) - cvX(cvIdxT(d.b.t)), cvYp(d.a.p) - cvYp(d.b.p)) < 8) return; MS.d = d; navigator.vibrate?.(15); }
/* les boutons : la bulle du bas (réticule, ou mesure en grand) */
function msChrome() {
  const p = $('cvMsP'); if (!p) return; const m = msIn(), on = CV.on && CV.bars.length && !OR.sheet && !PHO.mode && !WT.on && !NT.d && (m ? !!CV.full : !!CV.cross && !CV.drag), h = m ? 'Fini' : `${cvIc('rule')}Mesurer d’ici`;
  CV.el.classList.toggle('msr', m); CV.el.classList.toggle('crs', !!CV.cross); if (p.classList.contains('hide') === !!on) { p.classList.toggle('hide', !on); if (on) MS.at = Date.now(); } if (p._h !== h) { p._h = h; p.innerHTML = h; }
}
const msDur = ms => { const m = Math.round(Math.abs(ms) / 6e4), j = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), k = m % 60; return j >= 14 ? `${j} j` : j ? `${j} j${h ? ` ${h} h` : ''}` : h ? `${h} h${k ? ` ${String(k).padStart(2, '0')}` : ''}` : `${k} min`; };
function msRead(d) {
  const v = d.b.p - d.a.p, P = cvPer(CV.ut), n = Math.round(Math.abs(cvIdxT(d.b.t) - cvIdxT(d.a.t))), g = Math.min(cvDig(), cvDec() + 1);
  return { pts: `${v < 0 ? '−' : '+'}${cvFmt(Math.abs(v), g).replace(/,0+$/, '')} pts`, sub: n ? `${n} bougie${n > 1 ? 's' : ''}, ${msDur(Math.round((d.b.t - d.a.t) / P) * P)}` : 'même bougie' };
}
function msDraw(x, PW, PH) {
  const d = CV.ed && CV.ed.draft && CV.ed.draft.type === 'mes' ? CV.ed.draft : MS.d; if (!d || CV.shot) return;
  const ax = cvX(cvIdxT(d.a.t)), ay = cvYp(d.a.p), bx = cvX(cvIdxT(d.b.t)), by = cvYp(d.b.p), c = '#c4d4e8', l = Math.min(ax, bx), r = Math.max(ax, bx), mx = (l + r) / 2, s = by < ay ? -1 : 1;
  x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip(); x.fillStyle = 'rgba(143,169,201,.13)'; x.fillRect(l, Math.min(ay, by), r - l, Math.abs(by - ay));
  x.strokeStyle = c; x.lineWidth = 1; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(l - 14, ay); x.lineTo(r + 14, ay); x.moveTo(l - 14, by); x.lineTo(r + 14, by); x.stroke(); x.setLineDash([]);
  x.lineWidth = 2; x.beginPath(); x.moveTo(mx, ay); x.lineTo(mx, by); if (Math.abs(by - ay) > 14) { x.moveTo(mx - 6, by - s * 8); x.lineTo(mx, by); x.lineTo(mx + 6, by - s * 8); } x.stroke();
  for (const [u, v] of [[ax, ay], [bx, by]]) { x.beginPath(); x.arc(u, v, 4.5, 0, 7); x.fillStyle = c; x.fill(); }
  /* la bulle : du côté où l'on va, là où le doigt n'est pas ; jamais hors de l'écran */
  const R = msRead(d); x.font = '700 16px system-ui,sans-serif'; const w1 = x.measureText(R.pts).width; x.font = '12.5px system-ui,sans-serif'; const w = Math.max(w1, x.measureText(R.sub).width) + 24, h = 47, lx = Math.max(6, Math.min(PW - w - 6, mx - w / 2)), up = s < 0 ? by - h - 14 : ay - h - 14, dn = s < 0 ? ay + 14 : by + 14;
  const ty = CV.ed ? (s < 0 ? (dn + h < PH - 4 ? dn : up) : (up > 4 ? up : dn)) : (s < 0 ? (up > 4 ? up : dn) : (dn + h < PH - 4 ? dn : up)), y = Math.max(4, Math.min(PH - h - 4, ty));
  x.fillStyle = '#132033f5'; cvRR(x, lx, y, w, h, 12); x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '700 16px system-ui,sans-serif'; x.fillText(R.pts, lx + w / 2, y + 16); x.fillStyle = '#b7c6da'; x.font = '12.5px system-ui,sans-serif'; x.fillText(R.sub, lx + w / 2, y + 34); x.restore();
}
