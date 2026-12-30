/* ==========================================================================
   69 — LA VIE D'UN TRAIT (26/12, sa demande : « gérer l'organisation… beaucoup de traits brouillon avant qu'une forme claire se dessine »)
   La couleur dit l'UT, le dessin dit où en est le trait. Rien ici ne juge un niveau ni ne dit comment lire.
   · BROUILLON (`st:'b'`) : petits points, sans nom, visible sur SON UT seulement. Tout trait tracé en H3 et plus petit commence ainsi.
   · AU PROPRE (pas de `st`) : trait net, visible aussi sur les UT plus petites. C'est l'état de tous les traits d'avant, et de W1, D1, 4H.
   · ANCIEN (`st:'a'`) : en veille = un repère au bord droit, à son prix du jour. Le prix s'approche : il se réveille seul, en longs tirets.
   · Caché (`st:'r'`) : un brouillon mis de côté par « Cacher » (« Ranger » jusqu'au 26/12 au soir : il croyait que ça restait visible). Jamais effacé, « Montrer » le ramène.
   · HALO des W1 et D1 au propre, vus d'une UT plus petite (`settings.halo`, false = coupé). LIGNE DU MILIEU d'un canal (`mid`) : un dessin, jamais une ligne d'ordre.
   SÉCURITÉ : un trait dont dépend un ordre est toujours montré au propre, et le redevient pour de bon (`vtReal`). Pendant qu'on choisit une ligne, aucun ancien ne se cache.
   Rien n'est jamais changé de place : ni les points, ni les prix. Seule exception, dite dans `vtPut` : un ancien trop court est prolongé à droite, et retrouve sa longueur.
   ========================================================================== */
const VT = { on: new Set(), k: '', at: 0, tick: [], q: null, qk: '', h: '' };
const VT_NM = { b: 'Brouillon', '': 'Au propre', a: 'Ancien' };
const VT_IN = .35, VT_OUT = .6; /* réveil et retour en veille, en part d'une journée moyenne : l'écart évite qu'il clignote */
const vtDraftUt = u => CV_UTS.indexOf(u) >= CV_UTS.indexOf('H3');
const vtLn = d => cvIsLine(d) || cvIsZone(d) || cvIsBox(d); /* ni flèche ni note */
/* un trait tracé maintenant : brouillon, sauf en grande UT ou quand le ticket (ou « J'attends ») attend cette ligne */
const vtNew = t => ['h', 'seg', 'chan', 'tri', 'box'].includes(t) && vtDraftUt(CV.ut) && !vtPick() ? { st: 'b' } : {};
const vtPick = () => !!WT.on || !!OR.drag || (typeof ordPicking === 'function' && !!ordPicking());

/* ---------- ce dont dépend un ordre ---------- */
/* `cvBound`, plus ce qui attend en réserve : un trait choisi pour une entrée ne se cache pas */
function vtBound(all) {
  const S = all ? new Set() : cvBound(), up = x => String(x || '').toUpperCase(), add = k => { if (k && k.did) S.add(String(k.did).split('#')[0]); }, ln = s => { if (!s) return; add(s); if (s.lk) { add(s.lk.sl); add(s.lk.tp); } };
  if (typeof CT === 'undefined' || !CT) return S;
  for (const r of rsList()) if (all || up(r.inst) === up(CV.inst)) { ln(r.ln); if (r.lk) { add(r.lk.sl); add(r.lk.tp); } if (r.fol) { add(r.fol.sl); add(r.fol.tp); } }
  if (all) { for (const s of Object.values(CT.orLines || {})) if (lnActive(s)) ln(s); for (const o of [...Object.values(OR.pos || {}), ...Object.values(OR.ord || {})]) { const F = folOf(o); if (F) { add(F.f.sl); add(F.f.tp); add(F.s.ln); } } }
  return S;
}
/* l'état à montrer. Photo d'un moment passé : ce qui a été rangé ou archivé APRÈS y est encore comme avant. */
function vtSt(d, K) {
  const s = d.st; if (!s || !vtLn(d) || (K && K.has(d.id))) return ''; if (CV.shotT && d.sa > CV.shotT) return s === 'r' ? 'b' : '';
  return s === 'b' || s === 'a' || s === 'r' ? s : '';
}
/* tout de suite après l'envoi d'un ordre ou l'armement d'une ligne : l'état s'écrit pour de bon */
function vtReal() {
  if (!CV.drAll || CV.ed || CV.shot) return; let K = null, n = 0;
  for (const L of Object.values(CV.drAll)) for (const d of L || []) if (d && d.st && (K = K || vtBound(true)).has(d.id)) { delete d.st; delete d.sa; delete d.x0; n++; }
  if (n) { cvDrSave(); if (CV.on) { cvDrChrome(); cvDirty(); } }
}
setInterval(vtReal, 2500);

/* ---------- les anciens : en veille ou réveillés ---------- */
/* amplitude moyenne d'une journée, tirée des bougies affichées : la même idée de « près » en W1 et en M5 */
function vtDay() { const B = CV.bars, n = Math.min(300, B.length); if (n < 2) return 0; let s = 0; for (let i = B.length - n; i < B.length; i++) s += B[i].h - B[i].l; const P = cvPer(CV.ut); return s / n * Math.sqrt(P >= 7 * 864e5 ? .2 : 864e5 / P); }
const vtPx = () => CV.shot || !Number.isFinite(CV.last) ? (CV.bars.length ? CV.bars[CV.bars.length - 1].c : NaN) : CV.last;
const vtNow = () => CV.shotT || Date.now();
const vtAt = d => cvIsBox(d) ? [bxNear(d, vtPx())] : cvEdges(d).map(e => lnAt(e, vtNow(), CV.inst));
function vtAwake() {
  const L = cvDrList().filter(d => vtSt(d) === 'a'); if (!L.length) { if (!CV.shot) { VT.on.clear(); VT.k = ''; } return VT.on.size ? new Set() : VT.on; }
  const px = vtPx(), day = vtDay(), near = (d, q) => day > 0 && Number.isFinite(px) && vtAt(d).some(p => Math.abs(p - px) <= q * day);
  if (CV.shot) return new Set(L.filter(d => near(d, VT_IN)).map(d => d.id));
  const k = [CV.inst, CV.ut, CV.bars.length, L.map(d => d.id).join()].join('|'); if (k === VT.k && Date.now() - VT.at < 400) return VT.on;
  if (!CV.bars.length) return VT.on; if (VT.i !== CV.inst) { VT.i = CV.inst; VT.on = new Set(); } VT.k = k; VT.at = Date.now();
  const was = [...VT.on].join(); VT.on = new Set(L.filter(d => near(d, VT.on.has(d.id) ? VT_OUT : VT_IN)).map(d => d.id)); if ([...VT.on].join() !== was) setTimeout(() => { if (CV.on) { vtChrome(); cvDirty(); } }, 0); /* la bande du bas le dit aussitôt */ return VT.on;
}
const vtAll = () => CV.vtAll === CV.inst || vtPick();
/* un trait se voit-il sur cette UT ? `raw` = aussi les anciens en veille (« Second regard » ne propose pas ce qui existe déjà) */
function vtSee(d, K, raw) { const s = vtSt(d, K); return !s || (s === 'b' ? d.ut === CV.ut : s === 'a' && (raw || d.id === CV.sel || vtAll() || vtAwake().has(d.id))); }

/* ---------- le dessin ---------- */
function vtLook(d, st, sel, k) {
  if (st === 'b') return { col: sel ? k.col : cvMix(k.col, CV_COL.bg, .18), lw: Math.min(k.lw, 1.35), dash: [2, 4] };
  if (st === 'a') return { ...k, lw: Math.max(1.2, k.lw * .85), dash: [12, 7] };
  return k;
}
const vtMid0 = () => { try { return localStorage.getItem('cvMid') === '1'; } catch { return false; } }; /* le dernier choix vaut pour le canal suivant */
const vtHaloOn = () => settings.halo !== false;
/* sous les bougies : la route des grandes UT, et le canal dont l'appli te parle en bas */
function vtHalo(x, PW, PH) {
  const pick = vtPick(), i = CV_UTS.indexOf(CV.ut), q = !CV.shot && VT.q, big = vtHaloOn() && !pick && i > 0; if (!big && !q) return;
  const V = cvDrVis(), K = V.some(d => d.st) ? vtBound() : null; x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip(); x.lineCap = 'butt';
  for (const d of V) {
    const me = q && q.id === d.id; if (!vtLn(d) || cvIsBox(d) || !(me || (big && ['W1', 'D1'].includes(d.ut) && i > CV_UTS.indexOf(d.ut) && !vtSt(d, K)))) continue;
    x.strokeStyle = me ? '#cfe0f5' : cvCol(d); x.globalAlpha = me ? .2 : .27; x.lineWidth = Math.max(9, cvWd(d) * 3.6);
    for (const l of cvEdges(d)) { x.beginPath(); if (l.type === 'h') { const [a, b] = cvHx(l), y = Math.round(cvYp(l.a.p)) + .5; x.moveTo(a, y); x.lineTo(b, y); } else { const g = cvSegPx(l); x.moveTo(...g.s0); x.lineTo(...g.s1); } x.stroke(); }
  }
  x.restore();
}
/* ligne du milieu : entre les deux bords, fine */
function vtMid(x, d, lw) { const E = cvEdges(d); if (!d.mid || d.type !== 'chan' || E.length < 2) return; const g = cvSegPx(E[0]), h = cvSegPx(E[1]), m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; x.save(); x.lineWidth = Math.max(.8, lw * .5); x.globalAlpha = .85; x.beginPath(); x.moveTo(...m(g.s0, h.s0)); x.lineTo(...m(g.s1, h.s1)); x.stroke(); x.restore(); }
/* les repères des anciens en veille */
function vtTicks(x, PW, PH) {
  VT.tick = []; if (CV.shot || vtAll()) return; const r = CV_UTS.indexOf(CV.ut), K = cvDrList().some(d => d.st === 'a') ? vtBound() : null; if (!K) return;
  x.save(); for (const d of cvDrList()) if (vtSt(d, K) === 'a' && vsI(d) <= r && !vtSee(d, K)) vtAt(d).forEach((p, n) => { const y = cvYp(p); if (!(y > 3 && y < PH - 3)) return; VT.tick.push({ d, edge: n, y }); x.fillStyle = cvCol(d); cvRR(x, PW - 14, y - 1.5, 14, 3, 1.5); x.fill(); }); x.restore();
}
/* un repère se touche : son trait se montre et se règle */
function vtHit(px, py) { if (px < cvPW() - 30 || CV.tool) return null; const q = VT.tick.filter(t => Math.abs(t.y - py) < 15).sort((a, b) => Math.abs(a.y - py) - Math.abs(b.y - py))[0]; return q ? { d: q.d, dist: 0, handle: null, edge: q.edge } : null; }

/* ---------- changer d'état ---------- */
function vtToast(msg, lab, fn) { toast(msg); const t = $('toastBox').lastElementChild; if (!t || !lab) return; const b = document.createElement('button'); b.type = 'button'; b.className = 't-act'; b.textContent = lab; b.onclick = () => { t.remove(); fn(); }; t.insertBefore(b, t.querySelector('.t-x')); }
function vtPut(d, st) {
  if (st === 'b') delete d.vs; /* un brouillon reste sur son UT */
  if (st !== 'a' && d.st === 'a' && d.x0 !== undefined) { if (d.ext === 1 && !vtBound().has(d.id)) d.ext = d.x0; delete d.x0; } /* il retrouve sa longueur, sauf si un ordre s'en sert : une ligne d'ordre ne raccourcit jamais */
  if (st) d.st = st; else delete d.st; if (st === 'a' || st === 'r') d.sa = Date.now(); else delete d.sa;
  if (st === 'a') { delete d.ok; if ((d.type === 'seg' || d.type === 'chan') && cvExt(d) === 0) { d.x0 = 0; d.ext = 1; } } /* il s'arrêtait dans le passé : sans ça, il n'aurait pas de prix aujourd'hui, donc rien à réveiller */
}
const vtDrafts = st => { const K = vtBound(); return cvDrList().filter(d => d.ut === CV.ut && vtSt(d, K) === st); };
function vtSet(id, st) {
  const L = cvDrList(), d = L.find(q => q.id === id), inst = CV.inst; if (!d || !vtLn(d) || (d.st || '') === st) return; if (st && vtBound().has(id)) { toast('Un ordre se sert de ce trait : il reste au propre.', true); return; }
  const was = JSON.stringify(d), wasB = d.st === 'b'; vtPut(d, st); if (st === 'a') { CV.sel = null; VT.k = ''; VT.on.delete(id); } cvDrSet(L); navigator.vibrate?.(st === '' ? [10, 40, 14] : 10); cvDrChrome(); cvDirty();
  const back = () => { const o = ((CV.drAll || {})[inst] || []).find(q => q.id === id); if (!o) return; for (const k of Object.keys(o)) delete o[k]; Object.assign(o, JSON.parse(was)); cvDrSave(); cvDrChrome(); cvDirty(); };
  if (st === 'a') vtToast(vtAwake().has(id) ? 'Ancien. Le prix est tout près : il reste visible jusqu’à ce qu’il s’éloigne.' : 'En veille. Il revient seul quand le prix s’en approche.', 'Remettre', back);
  else if (!st && wasB) { const n = vtDrafts('b').length; if (n) vtToast(`Au propre. ${n > 1 ? `Il reste ${n} brouillons` : 'Il reste un brouillon'} en ${CV.ut}.`, n > 1 ? 'Les cacher' : 'Le cacher', () => { if (CV.inst === inst) vtStow(true); }); }
}
function vtStow(on) { const L = vtDrafts(on ? 'b' : 'r'); if (!L.length) return; L.forEach(d => vtPut(d, on ? 'r' : 'b')); if (L.some(d => d.id === CV.sel)) CV.sel = null; cvDrSet(cvDrList()); navigator.vibrate?.(12); cvDrChrome(); cvDirty(); }

/* ---------- « ce canal est quitté » : proposé, jamais fait seul ---------- */
/* trois bougies closes de SON UT, franchement dehors du même côté ; ou un triangle dont la pointe est passée. Une à la fois, et « Garder » se retient. */
function vtLeft() {
  const B = CV.bars, n = B.length, P = cvPer(CV.ut), now = Date.now(); if (n < 30 || !CV.live && !CV.xf || CV.ed) return VT.q && VT.q.at === CV.inst + CV.ut ? VT.q : (VT.q = null); const k = [CV.inst, CV.ut, n, B[n - 1].t, CV.drJ && CV.drJ.size, VT.n || 0].join('|'); if (k === VT.qk && Date.now() - (VT.qt || 0) < 4000) return VT.q; VT.qk = k; VT.qt = Date.now(); VT.q = null;
  const C = B.slice(-5).filter(b => b.t + P <= now).slice(-3), m = .5 * B.slice(-40).reduce((s, b) => s + b.h - b.l, 0) / Math.min(40, n), K = vtBound(); if (C.length < 3) return null;
  for (const d of cvDrList()) {
    if (!cvIsZone(d) || d.ut !== CV.ut || d.st || d.ok || d.lock || K.has(d.id) || now - (toTs(d.at) || 0) < 3 * P) continue; const E = cvEdges(d); if (E.length < 2) continue;
    const S = C.map(b => { const v = E.map(e => lnAt(e, b.t + P, CV.inst)); if (v.some(q => !Number.isFinite(q))) return NaN; return b.c > Math.max(...v) + m ? 1 : b.c < Math.min(...v) - m ? -1 : 0; });
    const tip = d.type === 'tri' && S.every(Number.isNaN) && E.every(e => e.b.t < C[0].t); if (tip || (S[0] && S.every(s => s === S[0]))) { VT.q = { id: d.id, at: CV.inst + CV.ut, t: `${cvFig(d).replace(/^./, c => c.toUpperCase())} ${d.ut} ${tip ? 'terminé' : 'quitté'}` }; break; }
  }
  return VT.q;
}

/* ---------- les deux bandes ---------- */
const VT_I = { b: '<i class="b"></i>', '': '<i class="n"></i>', a: '<i class="a"></i>' };
function vtInit() {
  const bar = document.createElement('div'); bar.id = 'vtBar'; bar.className = 'vt-bar hide'; CV.el.querySelector('.cv-top').before(bar);
  const seg = document.createElement('div'); seg.id = 'vtSeg'; seg.className = 'vt-seg hide'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'État du trait'); $('cvSelU').prepend(seg);
  const h = document.createElement('div'); h.id = 'vtHaloR'; h.className = 'cvs-row vt-hl hide'; h.innerHTML = '<button type="button" data-vt-halo role="switch"><i></i><span>Halo de mes W1 et D1<small>vus d’une UT plus petite</small></span><em></em></button>'; $('cvStyle').appendChild(h);
  h.addEventListener('click', e => { e.stopPropagation(); if (!e.target.closest('[data-vt-halo]')) return; const v = !vtHaloOn(); settings.halo = v; patchSettings(() => ({ halo: v })).catch(() => toast('Réglage non enregistré (stockage).', true)); navigator.vibrate?.(8); vtChrome(); cvDirty(); });
  seg.addEventListener('click', e => { const b = e.target.closest('[data-vt]'); if (b && CV.sel) vtSet(CV.sel, b.dataset.vt); });
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-vtb]'); if (!b || Date.now() - (VT.bt || 0) < 250) return; const k = b.dataset.vtb, q = VT.q; VT.bt = Date.now(); /* la bande change sous le doigt : pas deux gestes d'un coup */
    if (k === 'in' || k === 'out') { vtStow(k === 'in'); return; }
    if (k === 'all') { CV.vtAll = vtAll() ? '' : CV.inst; if (!CV.vtAll) VT.k = ''; navigator.vibrate?.(8); vtChrome(); cvDirty(); return; }
    if (!q) return; VT.n = (VT.n || 0) + 1; VT.q = null;
    if (k === 'old') vtSet(q.id, 'a'); else { const L = cvDrList(), d = L.find(x => x.id === q.id); if (d) { d.ok = true; cvDrSet(L); } navigator.vibrate?.(8); } vtChrome(); cvDirty();
  });
}
function vtChrome() {
  const bar = $('vtBar'), seg = $('vtSeg'); if (!bar || CV.shot) return; const d = CV.sel && cvDrList().find(q => q.id === CV.sel), h0 = $('vtHaloR');
  /* le trait touché : ses trois états */
  const S = d && vtLn(d) && !CV.styOpen && !CV.tool; seg.classList.toggle('hide', !S);
  if (S) {
    const K = vtBound().has(d.id), s = vtSt(d, K ? new Set([d.id]) : null), low = d.ut !== CV_UTS[CV_UTS.length - 1], h = [['b', `en ${d.ut} seulement`], ['', vsTop(d) !== d.ut ? `jusqu’en ${vsTop(d)}` : low ? 'et UT plus petites' : `en ${d.ut}`], ['a', 'en veille']].map(([k, t]) => `<button type="button" data-vt="${k}" class="${s === k ? 'on' : ''}" aria-pressed="${s === k}"${K && k ? ' disabled' : ''}><b>${VT_I[k]}${VT_NM[k]}</b><small>${K && k ? 'un ordre s’en sert' : t}</small></button>`).join('');
    if (seg._h !== h) { seg._h = h; seg.innerHTML = h; } seg.style.setProperty('--u', cvCol(d));
  }
  const hu = d && CV.styOpen && ['W1', 'D1'].includes(cvStyAll(d) ? CV.styU || d.ut : d.ut); h0.classList.toggle('hide', !hu); if (hu) { const b = h0.firstChild; b.classList.toggle('on', vtHaloOn()); b.setAttribute('aria-checked', vtHaloOn()); b.style.setProperty('--u', cvCol({ ut: cvStyAll(d) ? CV.styU || d.ut : d.ut, type: 'h' })); }
  /* ce qui est de côté ou en construction, sur cet instrument */
  const L = CV.drAll && CV.bars.length ? cvDrList() : [], K = L.some(q => q.st) ? vtBound() : null, r = CV_UTS.indexOf(CV.ut), of = (s, f) => L.filter(q => vtSt(q, K) === s && f(q)), nb = of('b', q => q.ut === CV.ut).length, nr = of('r', q => q.ut === CV.ut).length, A = of('a', q => vsI(q) <= r), on = A.length ? vtAwake() : null, W = A.filter(q => on.has(q.id)), q = L.length ? vtLeft() : (VT.q = null);
  const one = (k, ic, t, act, off) => `<button type="button" data-vtb="${k}"><span>${ic}${t}</span>${off ? '' : `<b>${act}</b>`}</button>`, two = (nb || nr) && A.length, all = CV.vtAll === CV.inst;
  let h = '';
  if (q) h = `<div class="q"><span>${VT_I['']}${q.t}</span><button type="button" data-vtb="ok">Garder</button><button type="button" class="go" data-vtb="old">Mettre en ancien</button></div>`;
  else {
    if (nb) h += one('in', VT_I.b, `${nb} brouillon${nb > 1 ? 's' : ''}${two ? '' : ` <s>${CV.ut}${nr ? `, ${nr} caché${nr > 1 ? 's' : ''}` : ''}</s>`}`, 'Cacher'); else if (nr) h += one('out', VT_I.b, `${nr} caché${nr > 1 ? 's' : ''}${two ? '' : ` <s>${CV.ut}</s>`}`, 'Montrer');
    if (A.length) { const w = !all && W[0], nm = w && (cvFig(w) || 'trait').replace(/^./, c => c.toUpperCase()) + ' ' + w.ut; h += one('all', w ? VT_I.a : '<i class="t"></i>', w && W.length === 1 ? (two ? `${w.ut} <s>réveillé</s>` : `${nm.startsWith('Zone') ? 'Ancienne' : 'Ancien'} ${nm.toLowerCase().replace(w.ut.toLowerCase(), w.ut)} <s>réveillé</s>`) : w ? `${W.length} anciens <s>réveillés</s>` : `${A.length} ancien${A.length > 1 ? 's' : ''}${two ? '' : all ? ' <s>affichés</s>' : ' <s>en veille</s>'}`, all ? 'En veille' : two ? 'Voir' : 'Voir tout', !all && W.length === A.length); }
  }
  bar.style.setProperty('--u', cvCol({ ut: CV.ut, type: 'h' })); bar.style.setProperty('--w', W[0] ? cvCol(W[0]) : '#8fa9c9'); if (bar._h !== h) { bar._h = h; bar.innerHTML = h; bar.classList.toggle('two', !!two && !q); VT.bt = Date.now(); } bar.classList.toggle('hide', !h);
}
function vtReset() { CV.vtAll = ''; VT.on = new Set(); VT.k = VT.qk = ''; VT.q = null; VT.tick = []; }
