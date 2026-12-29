/* ==========================================================================
   47 — LE MENU ROND (24/12, sa demande : « en plein écran, quand je touche un trait, un pop-up super facile, juste une couche dessus, en rond »)
   Graphique seul, en grand : toucher un trait ouvre une roue autour du doigt. Le graphique ne bouge pas, ne rétrécit pas, rien d'autre ne revient.
   Note · Allonger · Dupliquer · Verrouiller · Supprimer · Réglages (= la vue normale avec toute la palette).
   Elle s'ouvre à chaque toucher sur un trait, déjà choisi ou non, même sur un de ses bouts ou pendant l'élan (28/12). Toucher un autre trait ouvre la sienne.
   Toucher ailleurs referme la roue ; toucher le vide ensuite ramène l'écran normal, comme avant.
   Aucune règle ici : chaque choix appuie sur le même bouton que la barre de réglages (`#cvSelBar`), donc même effet, même « Remettre ».
   ========================================================================== */
const RO = { on: false, el: null, at: 0, x: 0, y: 0 };
const RO_R = 76, RO_B = 30; /* rayon de la roue, demi-bouton */
const roSel = () => CV.sel && cvDrList().find(d => d.id === CV.sel);
function roItems(d) {
  const lk = !!d.lock, first = d.type === 'txt' ? ['txt', 'pen', 'Modifier'] : d.type === 'arr' ? ['end', 'ends', 'Bouts'] : d.type === 'h' ? ['inf', d.t1 ? 'inf' : 'len', d.t1 ? 'Infini' : 'Raccourcir'] : d.type === 'box' ? ['inf', d.ext ? 'len' : 'inf', d.ext ? 'Raccourcir' : 'Infini'] : d.type === 'tri' ? ['len', 'cut', d.t1 ? 'Longueur' : 'Raccourcir'] : ['len', 'len', 'Allonger'];
  return [!ntFree(d) && ['nt', 'note', 'Note', false, !!d[ntKey(d)]], first && [...first, lk], ['dup', 'dup', 'Dupliquer'], vtLn(d) && [d.st ? 'st:' : 'st:a', d.st ? 'ok' : 'wait', d.st ? 'Au propre' : 'Ancien', !d.st && vtBound().has(d.id)], ['lock', lk ? 'unlock' : 'lock', lk ? 'Libérer' : 'Verrouiller'], ['del', 'del', 'Supprimer', lk], ['more', 'sty', 'Réglages']].filter(Boolean);
}
function roDraw() {
  const d = roSel(); if (!d) return roClose(); const L = roItems(d), n = L.length;
  RO.el.innerHTML = `<i class="ro-d"></i>${L.map(([k, ic, lab, off, on], i) => { const a = (-90 + 360 / n * i) * Math.PI / 180; return `<button type="button" data-ro="${k}" class="${k === 'del' ? 'del' : on || (k === 'lock' && d.lock) ? 'on' : ''}" style="left:${(RO_R * Math.cos(a)).toFixed(1)}px;top:${(RO_R * Math.sin(a)).toFixed(1)}px"${off ? ' disabled' : ''}>${cvIc(ic)}<small>${lab}</small></button>`; }).join('')}`;
}
function roOpen(x, y) {
  if (!RO.el) { RO.el = document.createElement('div'); RO.el.id = 'cvRo'; RO.el.className = 'cv-ro hide'; RO.el.setAttribute('role', 'menu'); $('cvWrap').appendChild(RO.el); RO.el.addEventListener('click', roClick); }
  const m = RO_R + RO_B + 6; RO.x = Math.max(m, Math.min(CV.w - m, x)); RO.y = Math.max(m, Math.min(CV.h - m, y));
  RO.on = true; RO.at = Date.now(); RO.ty = y / CV.h; CV.lenMode = false; CV.endMode = false; RO.el.style.left = RO.x + 'px'; RO.el.style.top = RO.y + 'px'; roDraw(); RO.el.classList.remove('hide'); navigator.vibrate?.(8); cvDrChrome(); cvDirty();
}
function roClose() { if (!RO.on) return; RO.on = false; RO.el.classList.add('hide'); roSync(); }
/* appelé à chaque changement de trait : plus de trait choisi ou retour à la vue normale = plus de roue ; la consigne n'apparaît en grand que s'il y a un geste à faire */
function roSync() { if (RO.on && (!CV.full || !roSel())) { RO.on = false; RO.el.classList.add('hide'); } if (CV.el) CV.el.classList.toggle('roh', !!CV.full && !RO.on && !!roSel()); }
/* un toucher en grand : la roue se referme, un trait s'ouvre, ou rien (et l'écran normal revient) */
function roTap(x, y) {
  if (!CV.full || CV.tool || PHO.mode) return false;
  const off = () => { CV.sel = null; roClose(); cvDrChrome(); cvDirty(); };
  const h = x <= cvPW() && cvDrHit(x, y, CV_TAP);
  if (RO.on && (!h || h.d.id === CV.sel || Math.hypot(x - RO.x, y - RO.y) < RO_R + RO_B + 6)) { off(); return true; } /* à côté, ou entre deux boutons : elle se referme. Sur un autre trait : sa roue, sans toucher de plus */
  if (h) { CV.sel = h.d.id; CV.selEdge = h.edge || 0; roOpen(x, y); return true; }
  if (CV.sel) { off(); return true; }
  return false;
}
function roClick(e) {
  const b = e.target.closest('[data-ro]'); if (!b || b.disabled || Date.now() - RO.at < 220) return; /* bord de l'écran : la roue a pu s'ouvrir avec un bouton sous le doigt */
  const k = b.dataset.ro; if (k === 'more') { roClose(); cvFull(false); cvDrChrome(); navigator.vibrate?.(8); requestAnimationFrame(() => requestAnimationFrame(() => { const l = roSel() && cvLineOf(roSel(), CV.selEdge); if (l && CV.yMap) { cvSelSee(l.type === 'h' ? cvYp(l.a.p) : RO.ty * CV.h); cvDirty(); } })); return; } /* la vue rapetisse d'abord */
  if (k.startsWith('st:')) { roClose(); vtSet(CV.sel, k.slice(3)); return; }
  if (k !== 'lock') roClose(); $('cvSelBar').querySelector(`[data-cvact="${k}"]`).click(); if (k === 'lock') roDraw(); roSync();
}
