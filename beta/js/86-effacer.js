/* ==========================================================================
   EFFACER UNE INFO DE « PENDANT TON ABSENCE » (30/12, sa demande)
   Chaque info se balaie seule, à gauche ou à droite ; les autres du même instrument restent. « Annuler » la remet.
   · Effacée = pour cette absence (m.off, à côté de m.from) : elle ne revient ni en rouvrant l'appli, ni si le prix touche encore la ligne.
     Elle revient seulement si la ligne CASSE ou est REPRISE ensuite, ou si l'idée passe à autre chose : ça, il ne l'a pas encore vu.
   · Le tracé, l'idée et les ordres ne changent pas : on n'efface que l'info de la carte.
   · Tout effacé = la carte disparaît, comme avec « Vu ».
   ========================================================================== */
var ME = { g: null, n: 0, late: false, clic: 0 };
/* une info = une ligne (bord compris) ou une idée ; sa valeur = ce qu'il a vu en l'effaçant */
const meKey = r => r.o ? 'i' + r.o.id : 'l' + r.inst.toUpperCase() + '|' + r.id;
const meVal = r => r.o ? r.k : r.ev ? `${r.ev.at}|${r.ev.dir}` : '';
function meGone(r, off) {
  const v = off[meKey(r)]; if (v === undefined) return false; if (r.o) return v === r.k; if (!r.ev) return true;
  const [at, dir] = String(v).split('|').map(Number); return !!at && dir === r.ev.dir && r.ev.at < at + 36e5; /* 1 h : au-delà de 3 jours, les bougies passent de M15 à H1 et l'heure de la même cassure s'arrondit */
}
/* retire de D ce qui est effacé ; rend le nombre retiré */
function meFilter(D, m) {
  const off = m.off || {}; let n = 0; const keep = r => { const g = meGone(r, off); if (g) n++; return !g; };
  for (const x of D.L) { x.rows = x.rows.filter(keep); x.ev = x.ev.filter(keep); } return n;
}
function meDraw() { ME.late = false; mnDraw(hmVerdict()); }
function meSet(k, v) {
  const m = mnGet(), off = { ...m.off }; if (v === undefined) delete off[k]; else off[k] = v;
  m.off = off; m.offF = m.from; m.vide = false; mnPut(m); meDraw();
  if (v !== undefined && !$('hMorn').innerHTML) { m.vide = true; mnPut(m); }
}
const meStill = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function meErase(s, dir) {
  const k = s.dataset.mnK, v = s.dataset.mnV, b = s.firstElementChild, w = s.offsetWidth, h = s.offsetHeight, from = mnGet().from; let fini = false;
  const end = () => {
    if (fini) return; fini = true; ME.n--; if (mnGet().from !== from) { meDraw(); return; } const old = (mnGet().off || {})[k]; meSet(k, v);
    toast('Info effacée.', false, 5000); const t = $('toastBox').lastElementChild; if (!t) return;
    const a = document.createElement('button'); a.type = 'button'; a.className = 't-act'; a.textContent = 'Annuler';
    a.onclick = () => { t.remove(); ordVib(8); if (mnGet().from === from) meSet(k, old); }; t.insertBefore(a, t.querySelector('.t-x'));
  };
  ME.n++; ordVib(12); if (meStill()) { end(); return; }
  s.style.pointerEvents = 'none'; s.style.overflow = 'hidden';
  b.animate([{ transform: b.style.transform || 'none' }, { transform: `translateX(${dir * (w + 20)}px)` }], { duration: 150, easing: 'ease-out', fill: 'forwards' });
  s.animate([{ height: h + 'px', opacity: 1 }, { height: h + 'px', opacity: 1, offset: .4 }, { height: '0px', marginTop: '0px', opacity: 0 }], { duration: 300, easing: 'ease-in-out', fill: 'forwards' });
  setTimeout(end, 300);
}
function meBack(g) {
  const b = g.s.firstElementChild, x = b.style.transform; b.style.transform = ''; g.s.classList.remove('me-mv', 'me-ok', 'me-g');
  if (x && !meStill()) b.animate([{ transform: x }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
}
/* fin du geste : on lâche, ou le téléphone reprend la main (défilement) */
function meStop(go) {
  const g = ME.g; if (!g) return; ME.g = null;
  if (g.on) { ME.clic = Date.now(); if (go) meErase(g.s, Math.sign(g.dx)); else meBack(g); }
  if (ME.late && !ME.n) meDraw();
}
const meFar = g => Math.abs(g.dx) >= g.w * .35;
/* un coup sec : au moins 48 px, et le doigt part encore dans ce sens en quittant l'écran (0,35 px par ms). Revenir en arrière ou s'arrêter = non */
function meFlick(g) { const n = Date.now(), L = g.v.filter(q => n - q[0] < 100); return Math.abs(g.dx) >= 48 && L.length > 1 && (g.dx - L[0][1]) * Math.sign(g.dx) / Math.max(16, n - L[0][0]) >= .35; }
document.addEventListener('pointerdown', e => {
  ME.clic = 0; /* un nouveau toucher n'est jamais perdu */
  if (ME.g) { meStop(false); return; } /* un deuxième doigt : on ne sait plus ce qu'il veut, rien ne s'efface */
  const s = e.isPrimary && e.button === 0 && e.target.closest && e.target.closest('#hMorn .mn-s'); if (!s) return;
  ME.g = { s, id: e.pointerId, x: e.clientX, y: e.clientY, w: s.offsetWidth, dx: 0, on: false, v: [] };
});
document.addEventListener('pointermove', e => {
  const g = ME.g; if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
  if (!g.on) {
    if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) { meStop(false); return; }
    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.3) return; g.on = true; g.s.classList.add('me-mv');
  }
  const n = Date.now(); g.v = g.v.filter(q => n - q[0] < 100); g.v.push([n, dx]); g.dx = dx; const ok = meFar(g); if (ok && !g.ok) ordVib(8); g.ok = ok;
  g.s.classList.toggle('me-ok', ok); g.s.classList.toggle('me-g', dx < 0); g.s.firstElementChild.style.transform = `translateX(${dx}px)`;
});
document.addEventListener('pointerup', e => {
  const g = ME.g; if (!g || e.pointerId !== g.id) return;
  meStop(g.on && (meFar(g) || meFlick(g)));
});
document.addEventListener('pointercancel', e => { if (ME.g && e.pointerId === ME.g.id) meStop(false); });
/* le clic qui suit un glissé n'ouvre pas le graphique */
document.addEventListener('click', e => { if (Date.now() - ME.clic < 350 && e.target.closest && e.target.closest('#hMorn')) { e.preventDefault(); e.stopPropagation(); } }, true);
