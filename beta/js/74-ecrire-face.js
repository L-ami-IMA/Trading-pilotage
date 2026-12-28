/* ==========================================================================
   ÉCRIRE SON SCÉNARIO FACE AU GRAPHIQUE (28/12, 11 h, sa demande : « je n'ai plus rien en visuel, je dois tout faire de tête »)
   « Ton scénario » ouvre une feuille : son graphique et ses lignes en haut, principal / alternative / invalidation dessous, un à la fois.
   · Toucher le graphique ÉCRIT le prix : sa ligne la plus proche d'abord (avec son nom si elle penche), sinon le creux ou le sommet, sinon le prix sous le doigt.
   · Les mots courants sont des touches : un scénario entier s'écrit sans clavier. Le clavier ne s'ouvre que s'il touche le texte.
   · Chaque prix écrit se dessine sur le graphique, dans la couleur de sa branche.
   Rien de nouveau dans la fiche : tout passe par les champs de la page (brWrite), enregistrés à chaque lettre.
   Ni cTrader ni photo : la feuille ne s'ouvre pas, les trois champs de la page servent comme avant.
   ========================================================================== */
var EG = { on: false, k: 'main', ut: '', pic: false, x: null, box: null, t: 0, no: false }; /* x = visée en cours ; no = feuille coupée (essais des trois champs de la page) */
const EG_K = ['main', 'alt', 'inv'], EG_L = { main: 'Principal', alt: 'Alternative', inv: 'Invalidation' }, EG_C = { main: '#3bc78b', alt: '#f0a13b', inv: '#e6535b' };
const EG_PH = { main: 'Le mouvement que tu attends.', alt: 'Si ça ne part pas comme prévu.', inv: 'Ce qui annule tout.' };
const EG_W = { main: () => ['Rebond sur', 'Cassure de', 'puis retour vers'], alt: () => ['Cassure de', 'Retour vers', 'puis'], inv: u => [`Clôture ${u} sous`, `Clôture ${u} au-dessus de`] };
const EG_T = { up: ['▲', 'Hausse'], down: ['▼', 'Baisse'], range: ['↔', 'Range'], unsure: ['?', 'Incertain'] };
const egInst = () => $('tInstrument').value.trim(), egPics = u => ((newPUT[u] || {}).images || []).filter(r => r.data);
const egCan = () => !EG.no && !!egInst() && (ctReady() || UTS.some(([u]) => egPics(u).length > 0));
const egIn = k => brBox('tAnticip').querySelector(`.br-in[data-k="${k}"]`);
const egQ = s => EG.box.querySelector(s);

/* ---------- ouvrir, fermer ---------- */
function egOpen(k) {
  if (EG.on) return true; if (!egCan()) return false;
  if (!EG.box) egMake(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  brRead('tAnticip'); EG.on = true; EG.x = null; EG.k = k || EG_K.find(q => !egIn(q).value.trim()) || 'main'; if (!EG.ut) EG.ut = 'H1'; EG.pic = !ctReady(); if (EG.pic && !egPics(EG.ut).length) EG.ut = (UTS.find(([u]) => egPics(u).length) || ['H1'])[0];
  EG.box.classList.remove('hide'); document.body.classList.add('lu-lock', 'eg-on'); navPush({ ...(history.state || { page: curPage }), eg: 1 });
  egTab(EG.k); egDraw(); clearInterval(EG.t); EG.t = setInterval(() => { if (EG.on && !document.hidden && !EG.x) egDraw(); }, 15000); return true;
}
/* fromPop : le « retour » du téléphone a déjà rendu l'historique */
function egClose(fromPop) {
  if (!EG.on) return; EG.on = false; EG.x = null; clearInterval(EG.t); egQ('textarea').blur(); EG.box.classList.add('hide'); document.body.classList.remove('lu-lock', 'eg-on');
  refreshFold(document.querySelector('[data-fold="tAnticip"]')); saveDraftT(); updatePrepareStatus(); if (!fromPop && history.state && history.state.eg) { ignorePop++; history.back(); }
}
/* branche suivante ; après la dernière, la question suivante de la page, comme avant */
function egNext() {
  const n = EG_K[EG_K.indexOf(EG.k) + 1]; if (n) { egTab(n); egDraw(); return; }
  egClose(); const w = document.querySelector('[data-fold="tAnticip"]'), nx = foldNextOf(w); if (nx) toggleFold(nx.dataset.fold, true); else foldAfter(w);
}

/* ---------- la feuille ---------- */
function egMake() {
  const s = EG.box = document.createElement('div'); s.id = 'egS'; s.className = 'cv-le eg hide'; s.setAttribute('data-noswipe', ''); s.setAttribute('role', 'dialog'); s.setAttribute('aria-label', 'Ton scénario, face au graphique');
  s.innerHTML = '<div class="eg-u" role="group" aria-label="Unité de temps"></div><div class="eg-g"></div><div class="eg-n hide"></div><div class="eg-t" role="tablist"></div><textarea rows="2" enterkeyhint="next"></textarea><div class="eg-w"></div><div class="cv-luc"><button type="button" data-eg="end"><span><b>Fermer</b></span></button><button type="button" data-eg="next" class="go"></button></div>';
  document.body.appendChild(s); const ta = egQ('textarea');
  s.addEventListener('mousedown', e => { if (!e.target.closest('textarea')) e.preventDefault(); }); /* toucher le graphique ou un mot ne ferme pas le clavier, ne l'ouvre pas non plus */
  ta.addEventListener('input', () => egSet(ta.value));
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!e.repeat) egNext(); } });
  ta.addEventListener('beforeinput', e => { if (/^insert(LineBreak|Paragraph)$/.test(e.inputType)) { e.preventDefault(); egNext(); } }); /* claviers qui n'envoient pas la touche */
  s.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const D = b.dataset; ordVib(8);
    if (D.egu) { EG.ut = D.egu; if (EG.pic && !egPics(EG.ut).length && ctReady()) EG.pic = false; egTab(EG.k); egDraw(); }
    else if (D.egk) { egTab(D.egk); egDraw(); } else if (D.egw) egPut(D.egw); else if (D.eg === 'pic') { EG.pic = !EG.pic; egDraw(); } else if (D.eg === 'end') egClose(); else if (D.eg === 'next') egNext();
  });
  /* viser : le trait suit le doigt et dit le prix au-dessus de lui ; il s'écrit au lâcher. Deux doigts, ou un geste interrompu = rien */
  const g = egQ('.eg-g'); let id = null;
  const at = e => { const r = g.getBoundingClientRect(), was = EG.x && EG.x.t; EG.x = egSnap(e.clientX - r.left, e.clientY - r.top); if (EG.x && was && was !== EG.x.t && EG.x.on) ordVib(4); egAim(); };
  g.addEventListener('pointerdown', e => { if (EG.pic || !EG.v || e.target.closest('button') || e.button > 0) return; if (id !== null) { id = -1; EG.x = null; egAim(); return; } id = e.pointerId; try { g.setPointerCapture(id); } catch { } at(e); });
  g.addEventListener('pointermove', e => { if (e.pointerId === id) at(e); });
  const up = e => { if (id === -1) { id = null; return; } if (e.pointerId !== id) return; id = null; const x = EG.x; EG.x = null; egAim(); if (e.type === 'pointerup' && x) { const r = g.getBoundingClientRect(); if (e.clientY > r.top - 24 && e.clientY < r.bottom + 24) { ordVib([10, 30, 10]); egPut(x.t); } } };
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  new ResizeObserver(() => { if (EG.on) egDraw(); }).observe(g); /* clavier ouvert, fermé, téléphone tourné */
}
function egTab(k) {
  EG.k = k; const ta = egQ('textarea'), v = egIn(k).value; if (ta.value !== v) { ta.value = v; ta.setSelectionRange(v.length, v.length); } ta.placeholder = EG_PH[k]; ta.setAttribute('aria-label', BR_DEF[k][0]); EG.box.style.setProperty('--egc', EG_C[k]);
  setHtml(egQ('.eg-w'), EG_W[k](EG.ut).map(w => `<button type="button" data-egw="${esc(w)}">${esc(w)}</button>`).join('')); const n = EG_K[EG_K.indexOf(k) + 1]; setHtml(egQ('[data-eg=next]'), n ? `<span><b>${EG_L[n]}</b></span>${cvIc('next')}` : '<span><b>C’est noté</b></span>'); egTabs();
}
function egTabs() {
  setHtml(egQ('.eg-t'), EG_K.map(k => `<button type="button" role="tab" data-egk="${k}" class="${k === EG.k ? 'on' : ''}" aria-selected="${k === EG.k}" style="--c:${EG_C[k]}"><i class="${egIn(k).value.trim() ? 'ok' : ''}"></i>${EG_L[k]}</button>`).join(''));
}
/* une seule écriture : le champ de la page, donc la fiche et son brouillon */
function egSet(v) { egIn(EG.k).value = v; brWrite('tAnticip'); egTabs(); egDraw(); }
/* des mots ou un prix, à l'endroit du curseur, avec les espaces et les accords (« de le » devient « du ») */
function egPut(t) {
  const ta = egQ('textarea'), v = ta.value, foc = document.activeElement === ta, a = foc ? ta.selectionStart : v.length, b = foc ? ta.selectionEnd : v.length; let L = v.slice(0, a).replace(/\s+$/, ''), R = v.slice(b).replace(/^\s+/, ''); t = String(t);
  if (/^le /.test(t) && /(^|\s)de$/i.test(L)) { L = L.replace(/de$/i, 'du'); t = t.slice(3); }
  if (!L || /[.!?]$/.test(L)) t = t.replace(/^./, c => c.toUpperCase()); else if (/^[A-ZÉ][a-zé]/.test(t)) t = t.replace(/^./, c => c.toLowerCase());
  L = (L ? L + ' ' : '') + t; ta.value = L + (R && !/^[.,;:)]/.test(R) ? ' ' : '') + R; ta.setSelectionRange(L.length, L.length); ta.scrollTop = ta.scrollHeight; egSet(ta.value);
}

/* ---------- le graphique ---------- */
const EG_NUM = /\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d+)?|\d{3,6}(?:[.,]\d+)?|\d+[.,]\d+/g;
/* un espace qui ne se coupe pas en bout de ligne */
const egTxt = v => rdNum(v, v).replace(/[ \u202f]/g, '\u00a0');
/* les prix écrits dans une branche ; ce qui est loin du marché n'en est pas un (« 100 points ») */
const egNums = (s, px) => [...new Set((String(s || '').match(EG_NUM) || []).map(x => Number(x.replace(/[ \u00a0\u202f]/g, '').replace(',', '.'))).filter(x => x > px * .75 && x < px * 1.25))];
/* ses lignes visibles sur cette UT (même règle que le graphique) et leur prix de maintenant */
function egLines(inst, ut, now) {
  const L = [], r = CV_UTS.indexOf(ut); (rdDraws(inst) || []).filter(d => d.st !== 'a' && (d.st !== 'b' || d.ut === ut) && CV_UTS.indexOf(d.ut) <= r).forEach(d => cvEdges(d, inst).forEach(e => { L.push({ d, e, p: lnAt(e, now, inst) }); })); return L;
}
/* « le bas du canal H1 (24 310) » ; une horizontale : son prix suffit */
function egName(e, p) {
  const m = /^(canal|triangle|biseau) (haut|bas)$/.exec(e.nm || ''), n = m ? `le ${m[2]} du ${m[1]}` : e.nm ? 'le ' + e.nm : lnOblique(e) ? 'l’oblique' : ''; return n ? `${n} ${e.ut} (${egTxt(p)})` : egTxt(p);
}
/* comme setHtml, sans recopier la photo ou le dessin dans la page */
const egHtml = (g, h) => { if (g._h !== h) { g._h = h; g.innerHTML = h; } };
function egDraw() {
  if (!EG.on) return; const g = egQ('.eg-g'), ut = EG.ut, inst = egInst(), P = egPics(ut), u = newPUT[ut] || {}, can = ctReady();
  setHtml(egQ('.eg-u'), UTS.map(([k]) => { const t = (newPUT[k] || {}).trend || ''; return `<button type="button" data-egu="${k}" class="${k === ut ? 'on' : ''}" aria-pressed="${k === ut}" ${!can && !egPics(k).length ? 'disabled' : ''}><b>${k}</b><i class="${t}">${t ? EG_T[t][0] : '·'}</i></button>`; }).join(''));
  const say = [...new Set((u.images || []).map(r => luTags(r.note)).flatMap(n => [n.text, ...n.tags]).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean))].join(' · '); { const n = egQ('.eg-n'); setHtml(n, say ? `<b>${ut}</b> ${esc(say)}` : ''); n.classList.toggle('hide', !say); } /* ce qu'il a déjà écrit de cette UT à l'étape Marché */
  const sw = P.length && can ? `<button type="button" class="eg-p" data-eg="pic">${EG.pic ? 'Graphique' : 'Ma photo'}</button>` : '';
  if (EG.pic && P.length) { EG.v = null; egHtml(g, `<img src="${P[P.length - 1].data}" alt="Ta photo ${ut}">${sw}`); return; }
  const all = rdBars(inst, ut), W = Math.round(g.clientWidth), H = Math.round(g.clientHeight); if (W < 80 || H < 40) return;
  if (!all || all.length < 10) { EG.v = null; const X = RD.C[inst.toUpperCase() + '|' + ut]; egHtml(g, `<p>${X && X.err && !X.busy ? 'Bougies pas reçues. Tu peux écrire quand même.' : `Je lis tes bougies ${ut}…`}</p>${sw}`); return; }
  const AX = 64, FUT = .13, PW = W - AX, N = Math.max(36, Math.min(110, Math.round(PW * (1 - FUT) / 5.4))), B = all.slice(-N), n = B.length, last = B[n - 1], per = cvPer(ut), bw = PW * (1 - FUT) / n, now = Date.now(), LN = egLines(inst, ut, now), MK = EG_K.flatMap(k => egNums(egIn(k).value, last.c).map(p => ({ k, p })));
  let lo = Math.min(...B.map(b => b.l)), hi = Math.max(...B.map(b => b.h)); const span = hi - lo || 1, a0 = lo, b0 = hi;
  /* la ligne la plus proche au-dessus et au-dessous entre dans l'image, et les prix qu'il a écrits, sans écraser les bougies */
  const V = LN.map(l => l.p).filter(Number.isFinite), hiL = Math.min(...V.filter(p => p > b0)), loL = Math.max(...V.filter(p => p < a0)); [hiL, loL, ...MK.map(m => m.p)].forEach(p => { if (Number.isFinite(p) && p > a0 - .8 * span && p < b0 + .8 * span) { lo = Math.min(lo, p); hi = Math.max(hi, p); } }); { const q = (hi - lo) * .06; lo -= q; hi += q; }
  const f = v => v.toFixed(1), X = i => (i + .5) * bw, Y = v => 4 + (hi - v) / (hi - lo) * (H - 8), T = x => { const i = Math.max(0, x / bw - .5), j = Math.floor(i); return (i >= n - 1 ? last.t + (i - n + 1) * per : B[j].t + (i - j) * (B[j + 1].t - B[j].t)) + per / 2; };
  let s = B.map((b, i) => `<path class="${b.c >= b.o ? 'u' : 'd'}" d="M${f(X(i))} ${f(Y(b.h))}V${f(Y(b.l))}"/><rect class="${b.c >= b.o ? 'u' : 'd'}" x="${f(X(i) - bw * .34)}" width="${f(bw * .68)}" y="${f(Y(Math.max(b.o, b.c)))}" height="${f(Math.max(1, Math.abs(Y(b.o) - Y(b.c))))}"/>`).join('');
  LN.forEach(({ d, e }) => { let p = '', on = false; const M = lnOblique(e) ? Math.ceil(PW / 6) : 1; for (let i = 0; i <= M; i++) { const x = i * PW / M, v = lnAt(e, T(x), inst); if (!Number.isFinite(v)) { on = false; continue; } p += `${on ? 'L' : 'M'}${f(x)} ${f(Y(v))}`; on = true; } if (p) s += `<path class="ln" style="stroke:${cvCol(d)};stroke-width:${CV_UTW[d.ut] || 1.4}" d="${p}"/>`; });
  s += MK.map(m => `<path class="mk" style="stroke:${EG_C[m.k]}" d="M0 ${f(Y(m.p))}H${PW}"/>`).join('') + `<circle class="px" cx="${f(X(n - 1))}" cy="${f(Y(last.c))}" r="3.500"/>`;
  /* étiquettes : ce qu'il a écrit d'abord, puis le prix du moment, puis ses lignes ; une étiquette qui en cacherait une autre n'est pas mise */
  const tg = []; [...MK.map(m => ({ p: m.p, c: EG_C[m.k], w: 1 })), { p: last.c, c: '#e8eef7', w: 1 }, ...LN.filter(l => Number.isFinite(l.p)).sort((a, b) => Math.abs(a.p - last.c) - Math.abs(b.p - last.c)).map(l => ({ p: l.p, c: cvCol(l.d) }))].forEach(q => { const y = Y(q.p); if (y < 0 || y > H) return; q.y = Math.max(10, Math.min(H - 10, y)); if (!tg.some(z => Math.abs(z.y - q.y) < 20)) tg.push(q); });
  s += tg.map(q => `<rect x="${PW + 4}" y="${f(q.y - 10)}" width="${AX - 4}" height="20" rx="6" style="${q.w ? `fill:${q.c}` : `fill:#101c2e;stroke:${q.c}`}"/><text class="${q.w ? 'w' : ''}" x="${PW + 2 + AX / 2}" y="${f(q.y + 4.2)}">${rdNum(q.p, q.p)}</text>`).join('');
  EG.v = { W, H, PW, lo, hi, B, bw, LN, Y, T, X, inst, P: v => hi - (v - 4) / (H - 8) * (hi - lo) };
  egHtml(g, `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-label="Graphique ${esc(inst)} ${ut}">${s}</svg><div class="eg-x hide"><i></i><b></b></div>${sw}${EG.hint ? '' : '<em>Touche un prix : il s’écrit</em>'}`); egAim();
}
/* ce que vise le doigt. on = accroché à quelque chose de réel */
function egSnap(x, y) {
  const v = EG.v; if (!v) return null; x = Math.max(0, Math.min(v.PW, x)); y = Math.max(4, Math.min(v.H - 4, y)); const t = v.T(x), c = [];
  v.LN.forEach(l => { if (!Number.isFinite(l.p)) return; const h = lnAt(l.e, t, v.inst), d = Math.min(Math.abs(v.Y(l.p) - y), Number.isFinite(h) ? Math.abs(v.Y(h) - y) : 1e9); if (d <= 16) c.push({ d, p: l.p, t: egName(l.e, l.p), on: 1 }); });
  if (c.length) return c.sort((a, b) => a.d - b.d)[0];
  const i = Math.round(x / v.bw - .5); for (let j = Math.max(0, i - 3); j <= Math.min(v.B.length - 1, i + 3); j++) [['h', Math.max], ['l', Math.min]].forEach(([k, m]) => { const p = v.B[j][k]; if (m(...v.B.slice(Math.max(0, j - 3), j + 4).map(b => b[k])) !== p) return; const d = Math.hypot(v.Y(p) - y, (v.X(j) - x) / 2); if (d <= 16) c.push({ d, p, t: egTxt(p), on: 1 }); }); /* seulement un vrai creux ou sommet : le plus haut ou le plus bas de ses voisines */
  if (c.length) return c.sort((a, b) => a.d - b.d)[0];
  const st = lnNice((v.hi - v.lo) / v.H * 2), p = Math.round(v.P(y) / st) * st; return { p, t: egTxt(p), on: 0 };
}
function egAim() {
  const q = egQ('.eg-x'), x = EG.x; if (!q) return; q.classList.toggle('hide', !x); if (!x) return; if (!EG.hint) { EG.hint = true; egQ('.eg-g em')?.remove(); }
  const y = Math.max(1, Math.min(EG.v.H - 1, EG.v.Y(x.p))); q.style.transform = `translateY(${y.toFixed(1)}px)`; q.classList.toggle('on', !!x.on); q.classList.toggle('bas', y < 64); q.lastElementChild.textContent = x.t;
}

/* les trois champs de la page mènent à la feuille : jamais deux endroits où écrire la même chose */
document.addEventListener('mousedown', e => { if (e.target.closest?.('.brx[data-br="tAnticip"] .brx-r') && egCan()) e.preventDefault(); }, true);
document.addEventListener('click', e => { const r = e.target.closest?.('.brx[data-br="tAnticip"] .brx-r'); if (r && egCan()) { e.preventDefault(); ordVib(8); egOpen(r.querySelector('.br-in').dataset.k); } });
