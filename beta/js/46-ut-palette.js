/* ==========================================================================
   46 — LES UT SOUS LE POUCE ET LA PALETTE DES TRAITS (24/12, sa demande : « essaie de trouver mieux »)
   1. Le pouce glisse sur la ligne des UT : le graphique change dessous, le nom s'affiche au-dessus du doigt.
      Levé = on y reste ; doigt remonté sur le graphique = retour à l'UT de départ.
   1 bis. Le pouce glisse sur l'instrument : marché suivant ou précédent (`uiInit`).
   2. Les bougies déjà vues reviennent tout de suite (gardées en mémoire tant que le graphique est ouvert, puis rafraîchies),
      et l'endroit regardé dans le passé reste le même d'une UT à l'autre.
   3. La palette : un seul champ (gauche → droite = la couleur, haut → bas = la nuance), le trait se colore pendant que le doigt glisse.
   ========================================================================== */
const UP = { bars: {}, sl: null, keep: null };
const UP_AGE = 20 * 6e4; /* au-delà, on attend les vraies bougies : jamais un vieux graphique qui a l'air vivant */

/* ---------- 1. glisser d'une UT à l'autre ---------- */
function upInit() {
  const box = $('cvUts'), b = document.createElement('div'); b.id = 'cvUtB'; b.className = 'cv-utb hide'; b.setAttribute('aria-hidden', 'true'); $('cvWrap').appendChild(b);
  const at = x => [...box.querySelectorAll('[data-cvut]')].reduce((a, q) => { const r = q.getBoundingClientRect(), d = Math.abs(x - (r.left + r.right) / 2); return !a || d < a[1] ? [q.dataset.cvut, d, (r.left + r.right) / 2] : a; }, null);
  const show = () => { const S = UP.sl, on = !!S && S.moved; b.classList.toggle('hide', !on); if (!on) { box.querySelectorAll('.hov').forEach(q => q.classList.remove('hov')); return; }
    b.classList.toggle('out', S.out); b.textContent = S.out ? `Rester en ${S.from}` : S.ut; const w = b.offsetWidth / 2 + 6; b.style.left = Math.max(w, Math.min(innerWidth - w, S.x)) + 'px'; box.querySelectorAll('[data-cvut]').forEach(q => q.classList.toggle('hov', !S.out && q.dataset.cvut === S.ut)); };
  const go = u => { clearTimeout(UP.t); if (u === CV.ut) return; if (upHas(CV.inst, u)) { cvSet(CV.inst, u); return; } UP.t = setTimeout(() => { if (UP.sl && UP.sl.ut === u && !UP.sl.out) cvSet(CV.inst, u); }, 170); }; /* pas encore chargée : seulement si le doigt s'arrête dessus */
  box.addEventListener('pointerdown', e => { if (UP.sl || CV.ed) return; UP.sl = { id: e.pointerId, x0: e.clientX, x: e.clientX, ut: CV.ut, from: CV.ut, moved: false, out: false }; });
  box.addEventListener('pointermove', e => {
    const S = UP.sl; if (!S || e.pointerId !== S.id) return;
    if (!S.moved) { if (Math.abs(e.clientX - S.x0) < 14) return; S.moved = true; try { box.setPointerCapture(e.pointerId); } catch { } }
    const r = box.getBoundingClientRect(), h = at(e.clientX), out = e.clientY < r.top - 70; S.x = h[2];
    if (out !== S.out) { S.out = out; navigator.vibrate?.(out ? 16 : 8); if (out) { clearTimeout(UP.t); cvSet(CV.inst, S.from); } else S.ut = ''; }
    if (!out && h[0] !== S.ut) { S.ut = h[0]; navigator.vibrate?.(6); go(h[0]); }
    show();
  });
  const end = e => {
    const S = UP.sl; if (!S || e.pointerId !== S.id) return; UP.sl = null; clearTimeout(UP.t); show(); if (!S.moved) return;
    UP.at = Date.now(); const u = S.out || e.type === 'pointercancel' ? S.from : S.ut; if (u !== CV.ut) cvSet(CV.inst, u); if (u !== S.from && typeof agAdd === 'function') agAdd('ut'); /* compté comme un seul changement */
  };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  box.addEventListener('click', e => { if (Date.now() - (UP.at || 0) < 350) { e.stopPropagation(); e.preventDefault(); } }, true); /* le « clic » qui suit un glissé ne choisit rien */
}
/* ---------- 1 bis. glisser d'un marché à l'autre (28/12, 23 h 49, son « Fais le numéro 3 ») ----------
   Le pouce glisse sur « DAX » : tes instruments s'affichent au-dessus, un cran tous les 44 px, dans l'ordre de la liste. Levé = on y va ; doigt remonté sur le graphique = on reste.
   Le graphique ne change qu'au LEVER (pas pendant, comme les UT) : changer de marché emmène aussi le ticket ouvert, il ne doit pas défiler d'un marché à l'autre. Un simple toucher ouvre toujours la liste. */
const UI_ST = 44;
function uiInit() {
  const b = $('cvIb'), o = document.createElement('div'); o.id = 'cvInB'; o.className = 'cv-inb hide'; o.setAttribute('aria-hidden', 'true'); $('cvWrap').appendChild(o); let S = null;
  const show = () => { const on = !!S && S.moved; o.classList.toggle('hide', !on); if (!on) return; const h = S.out ? `<b>Rester sur ${esc(S.from)}</b>` : S.L.map(i => `<span class="${i === S.to ? 'on' : ''}">${esc(i)}</span>`).join(''); if (o._h !== h) { o._h = h; o.innerHTML = h; const q = o.querySelector('.on'); if (q) o.scrollLeft = q.offsetLeft - (o.clientWidth - q.offsetWidth) / 2; } };
  b.addEventListener('pointerdown', e => { if (S || b.disabled || CV.ed || !e.isPrimary) return; const L = cvInsts(); if (!L.includes(CV.inst)) L.unshift(CV.inst); if (L.length < 2) return; S = { id: e.pointerId, x0: e.clientX, L, from: CV.inst, to: CV.inst, moved: false, out: false }; });
  b.addEventListener('pointermove', e => {
    if (!S || e.pointerId !== S.id) return; const dx = e.clientX - S.x0;
    if (!S.moved) { if (Math.abs(dx) < 14) return; S.moved = true; try { b.setPointerCapture(e.pointerId); } catch { } if (CV.instOpen) { CV.instOpen = false; cvChrome(); } }
    const out = e.clientY < b.getBoundingClientRect().top - 70 && !document.body.classList.contains('or-on') || CV.inst !== S.from, k = Math.abs(dx) < 14 ? 0 : Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / UI_ST)), to = S.L[Math.max(0, Math.min(S.L.length - 1, S.L.indexOf(S.from) + k))];
    if (out !== S.out) { S.out = out; navigator.vibrate?.(out ? 16 : 8); } if (to !== S.to) { S.to = to; if (!out) navigator.vibrate?.(6); } show();
  });
  const end = e => { if (!S || e.pointerId !== S.id) return; const Q = S; S = null; show(); if (!Q.moved) return; UP.iat = Date.now(); if (e.type === 'pointerup' && !Q.out && Q.to !== CV.inst && CV.on && !(PHO.mode && !PHO.mode.free)) { navigator.vibrate?.(12); cvSet(Q.to, CV.ut); } };
  b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
  b.addEventListener('click', e => { if (Date.now() - (UP.iat || 0) < 350) { e.stopPropagation(); e.preventDefault(); } }, true); /* le « clic » qui suit un glissé n'ouvre pas la liste */
}
/* sous chaque UT : son trait s'il y en a sur cet instrument, à peine visible sinon */
function upDots() { if (!CV.el || !CV.drAll) return; const L = cvDrList(); CV.el.querySelectorAll('.cv-uts [data-cvut]').forEach(b => b.classList.toggle('none', !L.some(d => d.ut === b.dataset.cvut && d.type !== 'arr'))); }

/* ---------- 2. bougies gardées, même endroit ---------- */
const upKey = (i, u) => i + '|' + u;
const upHas = (i, u) => { const q = UP.bars[upKey(i, u)]; return !!q && Date.now() - q.at < UP_AGE && q.b.length > 20; };
function upLeave() { /* juste avant de changer d'UT ou d'instrument */
  if (CV.live && CV.bars.length && CV.bars.inst === CV.inst && CV.bars.ut === CV.ut) UP.bars[upKey(CV.inst, CV.ut)] = { b: CV.bars, at: Date.now(), more: CV.more, why: CV.endWhy };
  UP.keep = CV.bars.length && CV.off > 6 && cvX(CV.bars.length - 1) > cvPW() ? { inst: CV.inst, t: cvTIdx(cvIdx(cvPW() * .6)) } : null; /* il regardait le passé (la dernière bougie n'est plus à l'écran) */
}
function upEnter() { /* juste après : ce qu'on a déjà s'affiche tout de suite, cvLoad complète derrière */
  const k = upKey(CV.inst, CV.ut); if (upHas(CV.inst, CV.ut) && UP.last === CV.inst) { const q = UP.bars[k]; CV.bars = Object.assign(q.b, { inst: CV.inst, ut: CV.ut }); CV.more = q.more; CV.endWhy = q.why; upPlace(true); }
  UP.last = CV.inst;
}
/* remettre sous les yeux la date regardée ; si cette UT ne remonte pas jusque-là, le dire et rester au présent */
async function upPlace(now) {
  const K = UP.keep; if (!K || K.inst !== CV.inst || !CV.bars.length || CV.bars.ut !== CV.ut) return;
  const ut = CV.ut, put = () => { const i = cvIdxT(K.t); CV.off = CV.bars.length - 1 - i + cvRm() - cvPW() * .4 / CV.bw; cvClamp(); cvDirty(); };
  if (CV.bars[0].t <= K.t) { put(); UP.keep = null; return; }
  if (now || CV.loading) return; UP.keep = null; /* pas encore là : cvLoad rappellera */
  for (let n = 0; n < 5 && CV.more && CV.ut === ut && CV.on && CV.bars[0].t > K.t; n++) await cvMore();
  if (CV.ut !== ut || CV.off > .5 || CV.drag) return; /* il a déjà repris la main */
  if (CV.bars[0].t <= K.t) put(); else toast(`Trop loin pour ${ut} : retour au présent.`);
}
function upReset() { UP.bars = {}; UP.keep = null; UP.last = ''; UP.sl = null; const b = $('cvUtB'); if (b) b.classList.add('hide'); }

/* ---------- 3. le champ de couleurs ---------- */
const upCols = () => [...CV_PAL.map(c => [c, cvNus(c).slice().reverse()]), [CV_GREY[0], CV_GREY.slice()]]; /* clair en haut, sombre en bas */
const upField = () => `<div class="cvs-fld" id="cvsFld" role="listbox" aria-label="Couleur et nuance">${upCols().map(([b, L]) => `<span>${L.map(c => `<i data-cvpx="${c}" data-b="${b}" style="background:${c}"></i>`).join('')}</span>`).join('')}</div>`;
function upFieldInit(sp, apply) { /* apply(couleur, fini) : pendant le glissé seulement à l'écran, au lever c'est enregistré */
  const f = sp.querySelector('#cvsFld'), b = document.createElement('div'); b.className = 'cvs-lp hide'; b.setAttribute('aria-hidden', 'true'); sp.appendChild(b); let id = null, c = '';
  const pick = e => { const S = [...f.children], r = f.getBoundingClientRect(), i = Math.max(0, Math.min(S.length - 1, Math.floor((e.clientX - r.left) / r.width * S.length))), q = S[i].children, n = Math.max(0, Math.min(q.length - 1, Math.floor((e.clientY - r.top) / r.height * q.length))), k = q[n].dataset.cvpx, p = sp.getBoundingClientRect();
    b.style.left = Math.max(26, Math.min(p.width - 26, e.clientX - p.left)) + 'px'; b.style.top = r.top - p.top - 58 + 'px'; b.style.background = k; f.querySelectorAll('.hov').forEach(x => x.classList.remove('hov')); q[n].classList.add('hov'); if (k !== c) { c = k; navigator.vibrate?.(4); apply(k, false); } };
  f.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; c = ''; try { f.setPointerCapture(id); } catch { } pick(e); });
  f.addEventListener('pointermove', e => { if (e.pointerId !== id) return; b.classList.remove('hide'); pick(e); });
  const end = e => { if (e.pointerId !== id) return; id = null; b.classList.add('hide'); f.querySelectorAll('.hov').forEach(x => x.classList.remove('hov')); apply(c, true); };
  f.addEventListener('pointerup', end); f.addEventListener('pointercancel', end);
}
