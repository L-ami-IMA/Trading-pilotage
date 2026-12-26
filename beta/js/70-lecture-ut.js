/* ==========================================================================
   LIRE UNE UT SUR LE GRAPHIQUE (26/12, 18 h 48 et 19 h 26, sa demande)
   L'appareil photo d'une ligne ouvre le graphique dans CETTE UT. À la place de la rangée des UT : Hausse, Baisse, Range. Puis trois façons de capturer :
   · « écrire » : la photo est rangée, il écrit à côté d'elle pourquoi il lit ça (la note de CETTE photo), puis UT suivante ou retour ;
   · « Capturer » : retour à ses UT ;
   · « puis H3 » : la photo est rangée, le graphique passe aussitôt à la prochaine UT sans photo. Toutes faites : ce bouton disparaît.
   La bulle s'écrit tout de suite dans la fiche (même champ que la ligne), le texte à chaque lettre : « retour » ou fermer ne perd ni l'une ni l'autre. Photo sans bulle : permis.
   ========================================================================== */
const LU_T = [['up', '▲', 'Hausse'], ['down', '▼', 'Baisse'], ['range', '↔', 'Range']];
var LU = { row: null, k: '', solo: null }; /* la photo à côté de laquelle il écrit ; solo = feuille ouverte depuis la fiche, hors du graphique */
const luOn = () => !!(PHO.mode && PHO.mode.read);
const luSeen = k => newPUT[k].images.some(r => r.data);
/* la prochaine capture = la prochaine UT sans photo : d'abord en descendant, sinon celle qu'il a sautée */
function luAfter(k) { const L = UTS.map(([u]) => u), i = L.indexOf(k); return [...L.slice(i + 1), ...L.slice(0, i)].find(u => !luSeen(u)) || ''; }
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
    setTimeout(() => { PHO.busy = false; if (PHO.mode === m) { if (how === 'next' && n) luTo(n); else { chartClose(); luHome(k, true); } } phToast(`Photo ${k} rangée.`, async () => { await undo(); luSync(); }); }, 220);
  } catch (e) { PHO.busy = false; toast('Photo non enregistrée : ' + e.message, true); }
}

/* « Terminé », « Mes UT », « Capturer » : retour à la liste, toutes les UT refermées (26/12, 22 h 12), les six à l'écran, celle qu'il vient de faire s'éclaire un instant */
function luHome(k, popped) {
  UTS.forEach(([u]) => { const L = newPUT[u].images; for (let i = L.length - 1; i >= 0; i--) if (!rowFilled(L[i])) L.splice(i, 1); }); utOpen.clear(); renderAllPUT(); saveDraftT();
  const see = () => { const a = utBlk('p', UTS[0][0]), z = utBlk('p', UTS[UTS.length - 1][0]); if (!a || !a.offsetParent) return; const bar = $('prepareStickyBar'), top = kbTop() + 8, bot = (bar && bar.offsetHeight ? bar.getBoundingClientRect().top : innerHeight) - 8, r = a.getBoundingClientRect().top, s = z.getBoundingClientRect().bottom; const d = r < top || s - r > bot - top ? r - top : s > bot ? s - bot : 0; if (Math.abs(d) > 1) scrollTo(0, Math.max(0, scrollY + d)); };
  phThen(!!popped, () => requestAnimationFrame(() => { see(); const b = utBlk('p', k); if (b) { b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 900); } setTimeout(() => { if (Date.now() - kbTouch > 380) see(); }, 380); })); /* 2e fois : le clavier a fini de se fermer */
}

/* ---------- écrire à côté de la photo ---------- */
/* par-dessus le graphique, qui reste ouvert : la suite est immédiate. Le clavier réduit la feuille (interactive-widget) : la photo rétrécit, le texte et les boutons restent au-dessus de lui. */
/* une seule feuille, posée sur le graphique ou sur la fiche */
function luSheet(host) {
  let s = $('cvLe'); if (!s) {
    s = document.createElement('div'); s.id = 'cvLe'; s.className = 'cv-le hide'; s.setAttribute('data-noswipe', ''); /* un glissé sur la photo changeait d'écran derrière la feuille */ s._z = zpBind(s, '.le-p');
    s.addEventListener('mousedown', e => { if (e.target.closest('.le-p')) e.preventDefault(); }); /* toucher la photo ne ferme pas le clavier */
    s.addEventListener('input', e => { if (!LU.row || !e.target.matches('textarea')) return; LU.row.note = e.target.value; saveDraftT(); });
    s.addEventListener('click', e => {
      const q = e.target.closest('[data-le]'); if (!q) return; ordVib(10); const a = q.dataset.le;
      if (a === 'ok') { luNoteEnd(); return; }
      if (a === 'del') { if (q.classList.contains('sure')) luNoteDel(); else { q.classList.add('sure'); q.innerHTML = `${cvIc('del')}<b>Supprimer ?</b>`; setTimeout(() => { if (q.isConnected) { q.classList.remove('sure'); q.innerHTML = cvIc('del'); } }, 3500); } return; }
      const k = LU.k, n = luAfter(k); luWriteEnd(); if (a === 'next' && n) luTo(n); else { chartClose(); luHome(k, true); }
    });
  }
  if (s.parentElement !== host) host.appendChild(s); s._z.reset(); return s;
}
function luWrite(k, id) {
  const r = newPUT[k].images.find(x => x.id === id); if (!r) return; LU.row = r; LU.k = k;
  const s = luSheet(CV.el);
  const T = LU_T.find(x => x[0] === newPUT[k].trend), n = luAfter(k);
  s.innerHTML = `<div class="le-h"><b>${k}</b><span>${esc(PHO.mode.inst)}</span>${T ? `<em class="t-${T[0]}">${T[1]} ${T[2]}</em>` : ''}</div><div class="le-p"><img src="${r.data}" alt="Ta photo ${k}"></div>
    <textarea rows="3" aria-label="Ton explication ${k}" placeholder="${T ? `Pourquoi « ${T[2].toLowerCase()} » ? Ce que tu vois.` : 'Ce que tu vois sur cette UT.'}">${esc(r.note || '')}</textarea>
    <div class="cv-luc${n ? ' two' : ' one'}"><button type="button" data-le="end" class="${n ? '' : 'go'}"><span><b>Mes UT</b></span></button>${n ? `<button type="button" data-le="next" class="go"><span><small>UT suivante</small><b>${n}</b></span>${cvIc('next')}</button>` : ''}</div>`;
  s.classList.remove('hide'); s.querySelector('textarea').focus();
}
function luWriteEnd() { const s = $('cvLe'); if (!s || !LU.row || LU.solo) return; const k = LU.k; LU.row = null; LU.k = ''; document.activeElement?.blur?.(); s.classList.add('hide'); s.innerHTML = ''; renderPUT(k); markPTabs(); saveDraftT(); }
/* ---------- écrire depuis la fiche ---------- */
/* dans la liste, une note se LIT ; la toucher ouvre la même feuille que « Capturer et écrire » : la photo, le texte, et « Terminé » juste au-dessus du clavier.
   Avant (26/12, 21 h 24, sa remarque) : on écrivait dans un petit cadre qui grandissait tout seul, sans rien pour finir, et la croix d'à côté supprimait la photo. */
const luNoteBtn = (r, i) => `<button type="button" class="lu-n${String(r.note || '').trim() ? '' : ' vide'}" data-lun="${i}">${String(r.note || '').trim() ? esc(r.note) : `${cvIc('note')}<span>${r.data ? 'Écrire ce que tu vois' : 'Écrire une note'}</span>`}</button>`;
function luNoteBind(el, rows, o) { el._lu = { rows, o }; el.querySelectorAll('[data-lun]').forEach(b => { b.onclick = () => luNoteAt(el, Number(b.dataset.lun)); }); }
function luNoteAt(el, i) {
  const { rows, o } = el._lu || {}, r = rows && rows[i]; if (!r || LU.row) return; ordVib(8);
  LU.row = r; LU.k = ''; LU.solo = { rows, o }; const u = UTS.some(([k]) => k === o.title) ? o.title : '', T = u && LU_T.find(x => x[0] === newPUT[u].trend), s = luSheet(document.body);
  s.innerHTML = `<div class="le-h"><b>${esc(o.title)}</b><span>${esc(phInstOf())}</span>${T ? `<em class="t-${T[0]}">${T[1]} ${T[2]}</em>` : ''}${r.data || String(r.note || '').trim() ? `<button type="button" class="le-x" data-le="del" aria-label="Supprimer ${r.data ? 'la photo et son texte' : 'la note'}">${cvIc('del')}</button>` : ''}</div>${r.data ? `<div class="le-p"><img src="${r.data}" alt="Ta photo"></div>` : ''}
    <textarea rows="3" class="${r.data ? '' : 'seul'}" aria-label="Ton texte" placeholder="${T ? `Pourquoi « ${T[2].toLowerCase()} » ? Ce que tu vois.` : u ? 'Ce que tu vois sur cette UT.' : 'Ce que montre cette image.'}">${esc(r.note || '')}</textarea>
    <div class="cv-luc one"><button type="button" class="go" data-le="ok"><span><b>Terminé</b></span></button></div>`;
  s.classList.remove('hide'); document.body.classList.add('lu-lock'); navPush({ ...(history.state || { page: curPage }), lun: 1 });
  const t = s.querySelector('textarea'); t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length); autoGrow(t);
}
/* fromPop : le « retour » du téléphone a déjà rendu l'historique */
function luNoteEnd(fromPop) {
  const S = LU.solo; if (!S) return; const r = LU.row; LU.row = null; LU.solo = null; document.activeElement?.blur?.(); const s = $('cvLe'); s.classList.add('hide'); s.innerHTML = ''; document.body.classList.remove('lu-lock');
  r.note = String(r.note || '').trim(); const i = S.rows.indexOf(r); if (i >= 0 && !r.data && !r.note) S.rows.splice(i, 1); /* note seule laissée vide : rien à garder */
  S.o.redraw(); S.o.change(); const pop = !fromPop && history.state && history.state.lun, u = UTS.some(([k]) => k === S.o.title); if (pop) { ignorePop++; history.back(); } if (u) luHome(S.o.title, pop || fromPop);
}
function luNoteDel() {
  const S = LU.solo, r = LU.row; if (!S || !r) return; const i = S.rows.indexOf(r); if (i < 0) return; S.rows.splice(i, 1); luNoteEnd();
  phToast(r.data ? 'Photo et texte supprimés.' : 'Note supprimée.', async () => { S.o.put(L => L.splice(Math.min(i, L.length), 0, r)); }, null, 'Remis.'); /* la liste a pu être refaite entre-temps : on remet dans celle d'aujourd'hui */
}
/* dans la liste, une fois commencé, l'appareil de la prochaine UT sans photo ressort */
function luNext() { const L = UTS.map(([k]) => k), n = L.some(k => luSeen(k) || newPUT[k].trend) && ctReady() ? L.find(k => !luSeen(k)) : ''; document.querySelectorAll('[data-utcam]').forEach(b => b.classList.toggle('nx', b.dataset.utcam === n)); }
