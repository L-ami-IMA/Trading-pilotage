/* ==========================================================================
   78 — « ANNULER » SUR LE GRAPHIQUE (28/12 au soir, sa demande : rendre les outils du graphique plus faciles)
   Avant : un trait bougé, inversé, recoloré ou tracé par erreur ne se rattrapait pas ; seul un trait effacé avait son « Remettre ».
   · Un bouton « Annuler » sous le pouce pendant 8 s après chaque geste sur un trait, en vue normale comme en grand. Plusieurs pas en arrière (20).
   · Tout passe par `cvDrSet` : on compare les traits avant / après, donc un nouveau geste est couvert sans rien ajouter ici.
   · Là où un message propose déjà « Remettre » (effacé, ancien, caché), le bouton ne s'affiche pas en double, mais le pas est retenu.
   · ORDRES : un trait dont dépend un ordre, une réserve ou une position ne revient JAMAIS par ce bouton (sa place ou sa tolérance) ; il se bouge au doigt, avec la question de 75-ligne-armee.js.
   · Un pas dont le trait a changé depuis (autre appareil, « Remettre ») est oublié : on ne réécrit pas par-dessus.
   · Oublié en changeant d'UT ou d'instrument et à la fermeture : jamais un trait qu'on ne voit pas.
   ========================================================================== */
const UN = { S: [], t: 0 };
const UN_MS = 8000, UN_MAX = 20;
CV_I.undo = '<path d="M9 5 4 10l5 5"/><path d="M4 10h10a5.500 5.500 0 0 1 0 11h-3"/>';
const unKey = d => [mvGeoOf(d), d.tol ?? null, d.type].join();
const unHeld = (id, inst) => !!mvHeld(id, inst) || vtBound().has(id);
function unInit() {
  const b = document.createElement('button'); b.type = 'button'; b.id = 'cvUn'; b.className = 'cv-un hide'; b.innerHTML = `${cvIc('undo')}Annuler`; $('cvWrap').appendChild(b);
  b.addEventListener('click', unDo);
}
/* appelé par cvDrSet : O et J = les traits avant et après (id → [json, instrument]) */
function unNote(O, J) {
  if (!O || !J || !CV.on) return; const inst = CV.inst, D = [];
  for (const [id, [j, i]] of J) if (i === inst) { const o = O.get(id); if (!o || o[0] !== j) D.push([id, o ? o[0] : '', j]); }
  for (const [id, [j, i]] of O) if (i === inst && !J.has(id)) D.push([id, j, '']);
  if (!D.length) return; UN.S.push({ inst, D }); if (UN.S.length > UN_MAX) UN.S.shift();
  const said = D.some(([, o, n]) => { if (!n) return true; const p = o && JSON.parse(o), q = JSON.parse(n); return !!p && ((p.st || '') !== (q.st || '') || p.ok !== q.ok); }); /* un message le dit déjà */
  if (said || D.some(([id]) => unHeld(id, inst))) unHide(); else unShow();
}
function unShow() { const b = $('cvUn'); if (!b) return; clearTimeout(UN.t); b.classList.remove('hide'); unPos(); UN.t = setTimeout(unHide, UN_MS); }
function unHide() { clearTimeout(UN.t); const b = $('cvUn'); if (b) b.classList.add('hide'); }
function unClear() { UN.S = []; unHide(); }
/* juste au-dessus de ce qui est ouvert en bas du graphique */
function unPos() {
  const b = $('cvUn'), w = $('cvWrap'); if (!b || b.classList.contains('hide')) return; const u = $('cvSelU'), s = $('srBtn'), r = w.getBoundingClientRect(); let y = 26;
  if (!CV.full) { if (u && u.offsetHeight) y = Math.max(y, r.bottom - u.getBoundingClientRect().top + 10); if (s && s.offsetHeight) y = Math.max(y, r.bottom - s.getBoundingClientRect().top + 12); }
  b.style.bottom = Math.round(y) + 'px';
}
function unDo() {
  if (CV.ed || !CV.drAll) return;
  for (;;) {
    const e = UN.S.pop(); if (!e || e.inst !== CV.inst) { unClear(); return; }
    const L = cvDrList(), at = id => L.find(q => q.id === id); if (e.D.some(([id, , n]) => { const d = at(id); return (d ? JSON.stringify(d) : '') !== n; })) continue; /* changé depuis */
    if (e.D.some(([id, o]) => { const d = at(id); return unHeld(id, e.inst) && (!o || !d || unKey(JSON.parse(o)) !== unKey(d)); })) { navigator.vibrate?.(20); toast('Un ordre se sert de ce trait : il reste où il est.', true); if (UN.S.length) unShow(); else unHide(); return; }
    let N = L.slice(); for (const [id, o] of e.D) { const d = at(id); if (!o) N = N.filter(q => q.id !== id); else if (d) { for (const k of Object.keys(d)) delete d[k]; Object.assign(d, JSON.parse(o)); } else N.push(JSON.parse(o)); }
    if (CV.sel && !N.some(q => q.id === CV.sel)) CV.sel = null; CV.lenMode = CV.endMode = false; roClose(); CV.drAll[e.inst] = N; cvDrSave(); if (typeof LN !== 'undefined') LN.ev = {};
    navigator.vibrate?.([8, 30, 8]); if (UN.S.length) unShow(); else unHide(); cvDrChrome(); cvDirty(); return;
  }
}
