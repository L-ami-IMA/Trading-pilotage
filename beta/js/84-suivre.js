/* ==========================================================================
   84 — UN TRAIT QUI SUIT LE PRIX, ET JUSQU'À QUELLE UT IL SE VOIT (30/12, sa demande de 9 h 01)
   · SUIVRE (`d.fw` : 1 suit, 0 s'arrête) : « lorsque le prix dépasse ces traits… qu'il se dessine tout seul au fur et à mesure ». Horizontale bornée, oblique, canal, zone, biseau ou triangle raccourci.
     Son bout reste un peu devant la dernière bougie. Un trait fini juste avant ou juste après le prix (8 bougies) suit tout seul ; fini bien avant = il l'a voulu court, il ne bouge pas. Tirer le bout en arrière l'arrête, le ramener près du prix le relance.
     Rien n'est réécrit bougie après bougie : ses points et sa longueur gardée ne changent pas, seul ce qu'on montre avance. Oblique et canal : ils se LISENT aussi jusque-là (`lnAt`), sinon la Confrontation ignorerait un trait bien visible.
     Un biseau ou un triangle ne dépasse JAMAIS sa pointe. Un ordre ne voit aucune différence : pour lui une ligne continuait déjà (`lnLong`), et une figure finissait déjà à sa pointe.
     Trait d'avant (pas de `fw`) : il suit s'il finissait près du prix le 30/12, ou plus tard. Calculé, pas écrit : sinon tous ses traits paraîtraient « modifiés » au prochain échange avec la tablette.
   · VISIBLE JUSQU'EN (`d.vs`) : « tracé en H3 mais possibilité de le rendre visible en D1 ». Au choix, trait par trait ; sans ça, sa règle reste : jamais sur une UT plus grande. Le trait garde son UT, sa couleur et son nom « H3 » : la Confrontation le compte toujours comme un trait H3.
   ========================================================================== */
CV_I.fol = '<path d="M3 17 11 11"/><path d="M13.500 9.200 19 5" stroke-dasharray="2 2.600"/><path d="M15 4h5v5"/><path d="M3 21h18" opacity=".45"/>';
const SV_NEAR = 8, SV_PX = 24, SV0 = Date.UTC(2026, 11, 30), SU = { open: false, id: '' };

/* ---------- suivre ---------- */
/* où le trait finit, tel qu'il est gardé (Infinity = il n'a pas de bout à droite) */
function svEnd(d) {
  if (!d || !vtLn(d)) return Infinity; if (d.type === 'h') return d.t1 ? Math.max(d.t1, d.par ? 0 : d.a.t) : Infinity; if (cvIsBox(d)) return d.ext ? Infinity : Math.max(d.a.t, d.b.t);
  if (d.type === 'tri') { if (d.t1) return d.t1; const E = cvEdges(d); return E.length < 2 || E.tip || d.ext ? Infinity : Math.max(...cvPts(d).map(k => d[k].t)); }
  if (cvExt(d) >= 1) return Infinity; return d.a.t <= d.b.t ? d.a.t + (d.b.t - d.a.t) * Math.max(1, Number(d.kb) || 1) : d.a.t;
}
const svOn = d => !!d && (d.fw !== undefined ? !!d.fw : d.par ? false : svEnd0(d) >= SV0 - SV_NEAR * cvPer(d.ut));
/* même chose sans passer par `cvEdges` (qui demande justement `svOn`) : une figure sans pointe ni coupe a ses points pour bout */
const svEnd0 = d => d.type === 'tri' ? d.t1 || (d.c && d.d ? Math.max(...cvPts(d).map(k => d[k].t)) : 0) : d.type === 'h' || cvIsBox(d) || (d.b && cvExt(d) < 1) ? (Number.isFinite(svEnd(d)) ? svEnd(d) : 0) : 0;
/* le bout qui suit : un peu devant la dernière bougie */
const svX = () => cvX(CV.bars.length - 1) + SV_PX, svT = () => cvTIdx(CV.bars.length - 1 + SV_PX / CV.bw);
/* il vient d'être tracé, ou son bout d'être posé : près du prix = il suit */
function svSet(d) { if (!d || !vtLn(d) || !CV.bars.length) return; const e = svEnd(d); if (!Number.isFinite(e)) { delete d.fw; return; } d.fw = cvIdxT(e) >= CV.bars.length - 1 - SV_NEAR ? 1 : 0; }
/* le doigt a tiré ce qui fixe le bout (et non l'autre extrémité, ni un point d'angle qui ne le touche pas) */
function svGrip(ed) { const { d, orig: o, handle: h } = ed; return ['h1', 'kb', 't1'].includes(h) || (cvIsBox(d) && svEnd(d) !== svEnd(o)) || (!svOn(o) && svEnd(d) !== svEnd(o)); }
/* « il s'arrête ici » : la longueur montrée devient la sienne */
function svStop(d) {
  const t = svT(); d.fw = 0; if (svEnd(d) >= t) return;
  if (d.type === 'h' || (d.type === 'tri' && d.t1)) d.t1 = t; else if (cvIsBox(d)) { const k = d.a.t >= d.b.t ? 'a' : 'b'; d[k] = { ...d[k], t }; }
  else if (d.type !== 'tri') { cvNorm(d); const a = cvIdxT(d.a.t), b = cvIdxT(d.b.t); if (b > a) d.kb = Math.max(1, Number(d.kb) || 1, (cvIdxT(t) - a) / (b - a)); }
}

/* ---------- visible jusqu'en ---------- */
const vsTop = d => d.vs && CV_UTS.includes(d.vs) && CV_UTS.indexOf(d.vs) < CV_UTS.indexOf(d.ut) ? d.vs : d.ut, vsI = d => CV_UTS.indexOf(vsTop(d));
function vsSet(d, u) {
  const L = cvDrList(), was = d.st; if (u === d.ut) delete d.vs; else { d.vs = u; if (d.st === 'b') vtPut(d, ''); } SU.open = false; cvDrSet(L); if (!cvDrVis().includes(d)) CV.sel = null;
  ordVib(12); toast(u === d.ut ? `Visible en ${u}${u === 'M2' ? '' : ' et sur les UT plus petites'}.` : `Ton trait ${d.ut} se voit maintenant jusqu’en ${u}${was === 'b' ? ' : il passe au propre' : ''}.`); cvDrChrome(); cvDirty();
}

/* ---------- la rangée, au-dessus des trois états ---------- */
function suInit() {
  const r = document.createElement('div'); r.id = 'suRow'; r.className = 'su-row hide'; $('cvSelU').prepend(r);
  r.addEventListener('click', e => {
    const b = e.target.closest('[data-su]'), d = CV.sel && cvDrList().find(q => q.id === CV.sel); if (!b || !d || Date.now() - (SU.at || 0) < 220) return; const k = b.dataset.su; SU.at = Date.now(); /* la rangée change sous le doigt : pas deux gestes d'un coup */
    if (k === 'vs') { SU.open = true; ordVib(8); suChrome(); return; }
    if (k === 'fw') { const on = svOn(d); if (on) svStop(d); else d.fw = 1; cvDrSet(cvDrList()); ordVib(on ? 8 : [10, 30, 14]); toast(on ? 'Il s’arrête ici.' : 'Il suit le prix : il s’allonge tout seul.'); cvDrChrome(); cvDirty(); return; }
    vsSet(d, k);
  });
}
function suChrome() {
  const r = $('suRow'); if (!r || CV.shot) return; const d = CV.sel && cvDrList().find(q => q.id === CV.sel), on = d && vtLn(d) && !CV.styOpen && !CV.tool; if (!on || SU.id !== d.id) SU.open = false; if (!on) { SU.id = ''; r.classList.add('hide'); return; } SU.id = d.id;
  const f = Number.isFinite(svEnd(d)) && !d.lock && d.st !== 'a' && !vtBound().has(d.id), U = CV_UTS.slice(0, CV_UTS.indexOf(d.ut) + 1), t = vsTop(d), s = svOn(d);
  const h = SU.open ? `<span class="su-l">Visible<br>jusqu’en</span>${U.map(u => `<button type="button" class="u${u === t ? ' on' : ''}" data-su="${u}" aria-pressed="${u === t}">${u}</button>`).join('')}`
    : (f ? `<button type="button" class="${s ? 'on' : ''}" data-su="fw" aria-pressed="${s}" aria-label="${s ? 'Suit le prix' : 'Suivre le prix'}">${cvIc('fol')}<span>${s ? 'Suit le prix' : 'Suivre le prix'}</span></button>` : '') + (U.length > 1 ? `<button type="button" class="${t !== d.ut ? 'on' : ''}" data-su="vs" aria-label="Visible jusqu’en ${t}">${cvIc('eye')}<span>Visible jusqu’en <b>${t}</b></span></button>` : '');
  if (r._h !== h) { r._h = h; r.innerHTML = h; } r.classList.toggle('hide', !h); r.classList.toggle('op', SU.open); r.style.setProperty('--u', cvCol(d));
}
