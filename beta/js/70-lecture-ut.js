/* ==========================================================================
   LIRE UNE UT SUR LE GRAPHIQUE (26/12, 18 h 48 et 19 h 26, sa demande)
   L'appareil photo d'une ligne ouvre le graphique dans CETTE UT. À la place de la rangée des UT : Hausse, Baisse, Range. Puis trois façons de capturer :
   · « écrire » : la photo est rangée, il écrit à côté d'elle pourquoi il lit ça (la note de CETTE photo), puis UT suivante ou retour ;
   · « Capturer » : retour à ses UT ;
   · « puis H3 » : la photo est rangée, le graphique passe aussitôt à la prochaine UT sans photo. Toutes faites : ce bouton disparaît.
   La bulle s'écrit tout de suite dans la fiche (même champ que la ligne), le texte à chaque lettre : « retour » ou fermer ne perd ni l'une ni l'autre. Photo sans bulle : permis.
   ========================================================================== */
const LU_T = [['up', '▲', 'Hausse'], ['down', '▼', 'Baisse'], ['range', '↔', 'Range']];
var LU = { row: null, k: '', solo: null, hold: 0, tags: [] }; /* la photo à côté de laquelle il écrit ; solo = feuille ouverte depuis la fiche, hors du graphique */
const luOn = () => !!(PHO.mode && PHO.mode.read);
const luSeen = k => newPUT[k].images.some(r => r.data);
/* la prochaine capture = la prochaine UT sans photo, en descendant seulement. M5 est toujours la fin : retour à Marché (27/12, sa demande) ; une UT sautée y a son appareil photo allumé (luNext) */
function luAfter(k) { const L = UTS.map(([u]) => u); return L.slice(L.indexOf(k) + 1).find(u => !luSeen(u)) || ''; }
function luOpen(k) { if (phAskInst()) return; phOpen({ sc: 'p', ut: k }); if (PHO.mode) { PHO.mode.read = k; phBar(); } }
document.addEventListener('click', e => { const b = e.target.closest('[data-luadd]'); if (b) { ordVib(8); luOpen(b.dataset.luadd); } }); /* « Ajouter une photo » : même écran, la photo se range à côté des autres */
function luSync() {
  const on = luOn(), el = CV.el; if (!el) return; el.classList.toggle('lu', on); let b = $('cvLu'), c = $('cvLuC');
  if (!b) {
    b = document.createElement('div'); b.id = 'cvLu'; b.className = 'cv-lu'; b.setAttribute('role', 'group'); $('cvUts').before(b); b.addEventListener('click', e => { const q = e.target.closest('[data-lu]'); if (q) luSet(q.dataset.lu); });
    c = document.createElement('div'); c.id = 'cvLuC'; c.className = 'cv-luc'; $('cvKeep').after(c); c.addEventListener('click', e => { const q = e.target.closest('[data-luc]'); if (q) luKeep(q.dataset.luc); });
  }
  if (!on) return; const k = PHO.mode.read, t = newPUT[k].trend || '', n = luAfter(k);
  const h = LU_T.map(([v, i, l]) => `<button type="button" data-lu="${v}" class="${t === v ? 'on' : ''}" aria-pressed="${t === v}"><i>${i}</i>${l}</button>`).join(''); if (b._h !== h) { b._h = h; b.innerHTML = h; } b.setAttribute('aria-label', `Tendance ${k}`);
  const hc = `<button type="button" data-luc="txt">${cvIc('note')}<span><small>Capturer et</small><b>écrire</b></span></button><button type="button" data-luc="end" class="${n ? '' : 'go'}">${cvIc('cam')}<span><b>Capturer</b></span></button>${n ? `<button type="button" data-luc="next" class="go"><span><small>Capturer, puis</small><b>${n}</b></span>${cvIc('next')}</button>` : ''}`;
  if (c._h !== hc) { c._h = hc; c.innerHTML = hc; } c.classList.toggle('two', !n); c.querySelectorAll('button').forEach(q => { q.disabled = !CV.bars.length; });
}
CV_I.note = '<path d="M5 4.500h14v9.500l-5.500 5.500H5z"/><path d="M19 14h-5.500v5.500M8.500 9h7M8.500 12.500h4"/>';
CV_I.next = '<path d="m9 5 7 7-7 7"/>';
function luSet(v) { if (!luOn()) return; const k = PHO.mode.read, o = newPUT[k]; ordVib(10); o.trend = o.trend === v ? '' : v; renderPUT(k); syncTrends('p'); markPTabs(); saveDraftT(); updatePrepareStatus(); luSync(); }
/* le graphique passe à une autre UT sans se fermer */
function luTo(k) { PHO.mode = { ...PHO.mode, read: k, to: { sc: 'p', ut: k } }; cvSet(PHO.mode.inst, k); CV.off = 0; CV.ym = null; cvDrChrome(); cvChrome(); cvDirty(); const s = $('cvPhB').querySelector('span'); if (s) { s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); } }
async function luKeep(how) {
  const m = PHO.mode; if (!luOn() || PHO.busy || !CV.bars.length || CV.bars.ut !== CV.ut) return; PHO.busy = true; const k = m.read, n = luAfter(k);
  try {
    const im = phShot(); phFlash(); const undo = await phAdd({ sc: 'p', ut: k }, [im]);
    if (how === 'txt') { PHO.busy = false; if (PHO.mode === m) luWrite(k, im.id); return; }
    setTimeout(() => { PHO.busy = false; if (PHO.mode === m) { if (how === 'next' && n) luTo(n); else chartClose(); } phToast(`Photo ${k} rangée.`, async () => { await undo(); luSync(); }); }, 220);
  } catch (e) { PHO.busy = false; toast('Photo non enregistrée : ' + e.message, true); }
}

/* les six UT à l'écran, d'un seul tenant ; déjà visibles = rien ne bouge */
function luSix(doux) { const a = utBlk('p', UTS[0][0]), z = utBlk('p', UTS[UTS.length - 1][0]); if (!a || !a.offsetParent) return; const bar = $('prepareStickyBar'), top = kbTop() + 8, bot = (bar && bar.offsetHeight ? bar.getBoundingClientRect().top : innerHeight) - 8, r = a.getBoundingClientRect().top, s = z.getBoundingClientRect().bottom; const d = r < top || s - r > bot - top ? r - top : s > bot ? s - bot : 0; if (Math.abs(d) > 1) scrollTo({ top: Math.max(0, scrollY + d), behavior: doux ? 'smooth' : 'auto' }); }
/* « Terminé », « Mes UT », « Capturer » : retour à la liste, toutes les UT refermées (26/12, 22 h 12), les six à l'écran, celle qu'il vient de faire s'éclaire un instant */
function luHome(k, popped) {
  if (curPage !== 'prepare') go('prepare', true); if (pTab !== 'uts') setPTab('uts');
  UTS.forEach(([u]) => { const L = newPUT[u].images; for (let i = L.length - 1; i >= 0; i--) if (!rowFilled(L[i])) L.splice(i, 1); }); utOpen.clear(); renderAllPUT(); saveDraftT();
  const see = () => luSix();
  const t0 = Math.max(Date.now(), LU.hold); /* un deuxième toucher ignoré n'est pas une reprise en main */
  phThen(!!popped, () => requestAnimationFrame(() => { see(); const b = utBlk('p', k); if (b) { b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 900); } setTimeout(() => { if (kbTouch <= t0) see(); }, 480); })); /* 2e fois : le clavier a fini de se fermer */
}

/* le graphique vient de se fermer : un deuxième toucher au même endroit tombait sur la barre du bas (Accueil, Journal). Il ne compte pas. */
document.addEventListener('click', e => { if (Date.now() < LU.hold) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
/* la page rechargée toute seule (Android vide la mémoire, surtout après des photos) : il retrouve son idée au lieu de l'Accueil.
   Seulement un rechargement (l'historique du navigateur survit, pas à une vraie ouverture) et seulement s'il y était il y a moins de 30 min. */
const LU_VU = 'cranVu' + (IS_BETA ? 'B' : ''); let luVuAt = 0;
document.addEventListener('touchstart', () => { if (Date.now() - luVuAt < 5000) return; luVuAt = Date.now(); try { sessionStorage.setItem(LU_VU, String(luVuAt)); } catch { } }, { passive: true, capture: true });
function luBack(was) {
  let at = 0; try { at = Number(sessionStorage.getItem(LU_VU)) || 0; } catch { }
  if (!was || was.page !== 'prepare' || Date.now() - at > 18e5 || curPage !== 'home' || mnOpen() || !ppDirty()) return;
  go('prepare'); luHome([...UTS].reverse().map(([k]) => k).find(luSeen) || '');
}

/* ---------- les repères ---------- */
/* gardés à la fin de la note (« son texte · Support · Cassure »), comme depuis toujours : rien à convertir. Ici on les sépare de ce qu'il a écrit, retours à la ligne compris. */
function luTags(note) { let x = String(note || '').trim(); const tags = []; for (let hit = true; hit;) { hit = false; for (const t of UT_TAGS) { if (x === t) { tags.unshift(t); x = ''; hit = true; break; } if (x.endsWith(' · ' + t)) { tags.unshift(t); x = x.slice(0, -(t.length + 3)).trimEnd(); hit = true; break; } } } return { text: x, tags }; }
const luJoin = (text, tags) => tags.length ? [String(text).trim(), ...tags].filter(Boolean).join(' · ') : String(text);
/* un dessin par repère, même main que « Où es-tu ? » : vert = appui, rouge doux = plafond, blanc = le prix */
var LU_REP = (() => {
  const w = b => `<svg class="fxsvg" viewBox="0 0 28 22" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`, P = '#e8eef7', G = '#5fd48a', D = '#ff7a8a', B = '#6fb2ff', l = (y, c) => `<line x1="2" y1="${y}" x2="26" y2="${y}" stroke="${c}" stroke-width="2.200"/>`, p = (d, c = P, k = 1.7) => `<polyline points="${d}" stroke="${c}" stroke-width="${k}"/>`;
  return {
    'Tendance claire': w(p('2,19 8,12 11.500,15 18,7 21,9.500 26,3') + p('20.500,3 26,3 26,8.500')),
    'Range': w(l(4, '#8a97ab') + l(18, '#8a97ab') + p('2,14 6,5.500 11,16.500 16,5.500 21,16.500 26,7')),
    'Support': w(l(18, G) + p('2,4 8,16.500 13,8 18,16.500 26,4')),
    'Résistance': w(l(4, D) + p('2,18 8,5.500 13,14 18,5.500 26,18')),
    'Cassure': FX_ICON.cas, 'Retest': FX_ICON.ret,
    'Impulsion': w(p('2,17 8,16 11,17.500') + p('11,17.500 21,3', P, 3) + p('21,3 26,5')),
    'Correction': w(p('2,19 13,3', '#8a97ab') + p('13,3 17,10 19.500,7 24,14', '#f0b44a', 2.400)),
    'Liquidité prise': w(`<line x1="2" y1="8" x2="26" y2="8" stroke="${B}" stroke-width="2" stroke-dasharray="3 2.500"/>` + p('2,18 7,11 10,14 15,2.500 19,13 26,18') + `<circle cx="15" cy="3" r="2.300" fill="${B}" stroke="none"/>`),
    'Ralentissement': w([[4, 3, 16], [9.500, 6, 11], [15, 8, 7.500], [20, 9.500, 4.500], [24.500, 10.500, 2.500]].map(([x, y, h], i) => `<rect x="${x - 1.700}" y="${y}" width="3.400" height="${h}" rx=".8" fill="${P}" fill-opacity="${1 - i * .15}" stroke="none"/>`).join(''))
  };
})();
/* la feuille : sa photo en haut, dix dessins, un toucher = coché, retoucher = enlevé, « Terminé » */
function luRepAt(k) {
  if (LU.row) return; const L = newPUT[k].images; let r = [...L].reverse().find(x => luTags(x.note).tags.length) || L[L.length - 1]; if (!r) { r = { note: '' }; L.push(r); }
  ordVib(8); LU.row = r; LU.k = ''; LU.solo = { rows: L, o: { title: k, redraw: () => renderPUT(k), change: () => { markPTabs(); saveDraftT(); } } };
  const s = luSheet(document.body), T = LU_T.find(x => x[0] === newPUT[k].trend), on = luTags(r.note).tags;
  s.innerHTML = `<div class="le-h"><b>${k}</b><span>Ce que tu y vois</span>${T ? `<em class="t-${T[0]}">${T[1]} ${T[2]}</em>` : ''}</div>${r.data ? `<div class="le-p"><img src="${r.data}" alt="Ta photo"></div>` : '<div class="le-p vide"></div>'}
    <div class="le-t">${UT_TAGS.map(t => `<button type="button" data-le="tag" data-t="${esc(t)}" class="${on.includes(t) ? 'on' : ''}" aria-pressed="${on.includes(t)}">${LU_REP[t]}<b>${esc(t)}</b></button>`).join('')}</div>
    <div class="cv-luc one"><button type="button" class="go" data-le="ok"><span><b>Terminé</b></span></button></div>`;
  s.classList.remove('hide'); document.body.classList.add('lu-lock'); navPush({ ...(history.state || { page: curPage }), lun: 1 });
}
function luRepSet(q) { const r = LU.row; if (!r) return; const n = luTags(r.note), t = q.dataset.t, on = !n.tags.includes(t); r.note = luJoin(n.text, UT_TAGS.filter(x => x === t ? on : n.tags.includes(x))).trim(); q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); saveDraftT(); }

/* ---------- écrire à côté de la photo ---------- */
/* par-dessus le graphique, qui reste ouvert : la suite est immédiate. Le clavier réduit la feuille (interactive-widget) : la photo rétrécit, le texte et les boutons restent au-dessus de lui. */
/* une seule feuille, posée sur le graphique ou sur la fiche */
function luSheet(host) {
  let s = $('cvLe'); if (!s) {
    s = document.createElement('div'); s.id = 'cvLe'; s.className = 'cv-le hide'; s.setAttribute('data-noswipe', ''); /* un glissé sur la photo changeait d'écran derrière la feuille */ s._z = zpBind(s, '.le-p');
    s.addEventListener('mousedown', e => { if (e.target.closest('.le-p')) e.preventDefault(); }); /* toucher la photo ne ferme pas le clavier */
    s.addEventListener('input', e => { if (!LU.row || !e.target.matches('textarea')) return; LU.row.note = luJoin(e.target.value, LU.tags); saveDraftT(); }); /* les repères restent, il n'écrit que son texte ; relevés à l'ouverture : écrire « Range serré » ajoutait le repère « Range » (27/12) */
    s.addEventListener('click', e => {
      const q = e.target.closest('[data-le]'); if (!q) return; ordVib(10); const a = q.dataset.le;
      if (a === 'ok') { luNoteEnd(); return; }
      if (a === 'tag') { luRepSet(q); return; }
      if (a === 'del') { const r = LU.row; luNoteEnd(); phDel(r); return; }
      const k = LU.k, n = luAfter(k); luWriteEnd(); if (a === 'next' && n) luTo(n); else chartClose();
    });
  }
  if (s.parentElement !== host) host.appendChild(s); s._z.reset(); return s;
}
function luWrite(k, id) {
  const r = newPUT[k].images.find(x => x.id === id); if (!r) return; LU.row = r; LU.k = k; LU.tags = luTags(r.note).tags;
  const s = luSheet(CV.el);
  const T = LU_T.find(x => x[0] === newPUT[k].trend), n = luAfter(k);
  s.innerHTML = `<div class="le-h"><b>${k}</b><span>${esc(PHO.mode.inst)}</span>${T ? `<em class="t-${T[0]}">${T[1]} ${T[2]}</em>` : ''}</div><div class="le-p"><img src="${r.data}" alt="Ta photo ${k}"></div>
    <textarea rows="3" aria-label="Ton explication ${k}" placeholder="${T ? `Pourquoi « ${T[2].toLowerCase()} » ? Ce que tu vois.` : 'Ce que tu vois sur cette UT.'}">${esc(luTags(r.note).text)}</textarea>
    <div class="cv-luc${n ? ' two' : ' one'}"><button type="button" data-le="end" class="${n ? '' : 'go'}"><span><b>Mes UT</b></span></button>${n ? `<button type="button" data-le="next" class="go"><span><small>UT suivante</small><b>${n}</b></span>${cvIc('next')}</button>` : ''}</div>`;
  s.classList.remove('hide'); s.querySelector('textarea').focus();
}
function luWriteEnd() { const s = $('cvLe'); if (!s || !LU.row || LU.solo) return; const k = LU.k; LU.row = null; LU.k = ''; document.activeElement?.blur?.(); s.classList.add('hide'); s.innerHTML = ''; renderPUT(k); markPTabs(); saveDraftT(); }
/* ---------- écrire depuis la fiche ---------- */
/* dans la liste, une note se LIT ; la toucher ouvre la même feuille que « Capturer et écrire » : la photo, le texte, et « Terminé » juste au-dessus du clavier.
   Avant (26/12, 21 h 24, sa remarque) : on écrivait dans un petit cadre qui grandissait tout seul, sans rien pour finir, et la croix d'à côté supprimait la photo.
   Supprimer une photo : sur la photo elle-même (coin de la miniature, ou « Supprimer » en grand), jamais caché dans cette feuille (26/12, 23 h 22). */
const luNoteBtn = (r, i) => { const n = luTags(r.note); return `<button type="button" class="lu-n${n.text ? '' : ' vide'}${n.tags.length ? ' tg' : ''}" data-lun="${i}">${n.text ? `<span class="lu-x">${esc(n.text)}</span>` : `<span class="lu-v">${cvIc('note')}<span>${r.data ? 'Écrire ce que tu vois' : 'Écrire une note'}</span></span>`}${n.tags.length ? `<span class="lu-g">${n.tags.map(t => `<i>${LU_REP[t]}${esc(t)}</i>`).join('')}</span>` : ''}</button>`; };
function luNoteBind(el, rows, o) { el._lu = { rows, o }; el.querySelectorAll('[data-lun]').forEach(b => { b.onclick = () => luNoteAt(el, Number(b.dataset.lun)); }); }
function luNoteAt(el, i) {
  const { rows, o } = el._lu || {}, r = rows && rows[i]; if (!r || LU.row) return; ordVib(8);
  LU.row = r; LU.k = ''; LU.tags = luTags(r.note).tags; LU.solo = { rows, o }; const u = UTS.some(([k]) => k === o.title) ? o.title : '', T = u && LU_T.find(x => x[0] === newPUT[u].trend), s = luSheet(document.body);
  s.innerHTML = `<div class="le-h"><b>${esc(o.title)}</b><span>${esc(phInstOf())}</span>${T ? `<em class="t-${T[0]}">${T[1]} ${T[2]}</em>` : ''}</div>${r.data ? `<div class="le-p"><img src="${r.data}" alt="Ta photo"></div>` : ''}
    <textarea rows="3" class="${r.data ? '' : 'seul'}" aria-label="Ton texte" placeholder="${T ? `Pourquoi « ${T[2].toLowerCase()} » ? Ce que tu vois.` : u ? 'Ce que tu vois sur cette UT.' : 'Ce que montre cette image.'}">${esc(luTags(r.note).text)}</textarea>
    <div class="cv-luc one${!r.data && String(r.note || '').trim() ? ' bin' : ''}">${!r.data && String(r.note || '').trim() ? `<button type="button" data-le="del" aria-label="Supprimer la note">${cvIc('del')}</button>` : ''}<button type="button" class="go" data-le="ok"><span><b>Terminé</b></span></button></div>`;
  s.classList.remove('hide'); document.body.classList.add('lu-lock'); navPush({ ...(history.state || { page: curPage }), lun: 1 });
  const t = s.querySelector('textarea'); t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length); autoGrow(t);
}
/* fromPop : le « retour » du téléphone a déjà rendu l'historique */
function luNoteEnd(fromPop) {
  const S = LU.solo; if (!S) return; const r = LU.row; LU.row = null; LU.solo = null; document.activeElement?.blur?.(); const s = $('cvLe'); s.classList.add('hide'); s.innerHTML = ''; document.body.classList.remove('lu-lock');
  r.note = String(r.note || '').trim(); const i = S.rows.indexOf(r); if (i >= 0 && !r.data && !r.note) S.rows.splice(i, 1); /* note seule laissée vide : rien à garder */
  S.o.redraw(); S.o.change(); const pop = !fromPop && history.state && history.state.lun, u = UTS.some(([k]) => k === S.o.title); if (pop) { ignorePop++; history.back(); } if (u) luHome(S.o.title, pop || fromPop);
}
/* dans la liste, une fois commencé, l'appareil de la prochaine UT sans photo ressort */
function luNext() { const L = UTS.map(([k]) => k), n = L.some(k => luSeen(k) || newPUT[k].trend) && ctReady() ? L.find(k => !luSeen(k)) : ''; document.querySelectorAll('[data-utcam]').forEach(b => b.classList.toggle('nx', b.dataset.utcam === n)); }
