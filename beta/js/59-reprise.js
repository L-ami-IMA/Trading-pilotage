/* ==========================================================================
   59. REPRENDRE L'ANALYSE GRAPHIQUE DE LA BÊTA (25/12, son accord : l'analyse graphique, sans les trades)
   Réglages → Sauvegarde et appli, dans la version en service seulement (la bêta a sa propre base, sur le même téléphone).
   · Trois choses, chacune à cocher : les traits, les idées avec leurs photos, les couleurs d'UT. JAMAIS une position ni une fiche préparée.
   · AJOUTE ce qui manque. Un trait ou une idée déjà ici (même numéro, ou même trait au même endroit) reste comme il est ici.
     Seules les couleurs remplacent : décochées si des couleurs sont déjà réglées ici.
   · La bêta est LUE, jamais créée ni modifiée (keDb). Tout s'écrit d'un seul coup (traits et idées) : tout ou rien. Copie de l'appli juste avant, et « Annuler la reprise ».
   · Une idée suivie d'un trade dans la bêta arrive rangée (`end.k` = 'beta', « déjà tradée ») : ni à préparer, ni comptée dans « Tes lectures ».
   · Ce qui a été repris est noté (meta `repris`) : effacé ici ensuite, ce n'est plus reproposé.
   ========================================================================== */
const BT = { o: null, P: null, on: {}, st: '', undo: null, err: '' };
const btUp = v => String(v || '').trim().toUpperCase(), btN = (n, a, b) => `${n} ${n > 1 ? b || a + 's' : a}`;
/* même trait au même endroit, quel que soit son numéro */
const btShape = d => JSON.stringify([d.type, d.ut, ...['a', 'b', 'c', 'd'].map(k => d[k] ? [Math.round(d[k].t / 6e4), +Number(d[k].p).toFixed(6)] : 0), d.dp ? +Number(d.dp).toFixed(6) : 0]);
const btSty = o => JSON.stringify(Object.keys(o || {}).sort().map(u => [u, Object.keys(o[u] || {}).sort().map(k => [k, o[u][k]])]).filter(x => x[1].length));
const btPics = a => [...(a.images || []), ...Object.values(a.uts || {}).flatMap(u => u && u.images || [])].filter(x => x && x.data);

/* ce que la bêta contient ; des trades on ne lit que les idées qu'ils ont suivies */
function btRead() {
  return keDb((d, end) => {
    const S = ['meta', 'analyses', 'trades'].filter(s => d.objectStoreNames.contains(s)), t = d.transaction(S), M = t.objectStore('meta'), o = { A: [], dr: {}, set: {}, used: new Set(), draft: '' };
    M.get('cvDraws').onsuccess = e => { o.dr = (e.target.result || {}).byInst || {}; };
    M.get('settings').onsuccess = e => { o.set = e.target.result || {}; };
    M.get('draftT').onsuccess = e => { const x = e.target.result; if (x && String(x.tInstrument || '').trim()) o.draft = String(x.tInstrument).trim(); };
    if (S.includes('analyses')) t.objectStore('analyses').getAll().onsuccess = e => { o.A = (e.target.result || []).filter(a => a && a.id); };
    if (S.includes('trades')) t.objectStore('trades').openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; ((c.value || {}).links || []).forEach(id => o.used.add(id)); c.continue(); };
    t.oncomplete = () => end(o); t.onabort = t.onerror = () => end(null);
  });
}
/* ce qui manque ici ; relu au moment d'écrire, jamais d'après l'écran */
async function btPlan(o) {
  const rec = (await dbGet('meta', 'cvDraws')) || {}, here = rec.byInst || {}, done = (await dbGet('meta', 'repris')) || { d: [], a: [] }, P = { dr: [], nd: 0, diff: 0, A: [], pics: 0, sty: null, styHere: false, here, rec, done };
  for (const [inst, L] of Object.entries(o.dr)) {
    const key = Object.keys(here).find(k => btUp(k) === btUp(inst)) || cvInsts().find(k => btUp(k) === btUp(inst)) || inst, H = here[key] || [], ids = new Map(H.map(d => [d.id, d])), sh = new Set(H.map(btShape)), add = [];
    for (const d of L || []) {
      if (!d || !d.id || !d.type || !d.a || !Number.isFinite(Number(d.a.p)) || done.d.includes(d.id)) continue;
      if (ids.has(d.id)) { if (btShape(ids.get(d.id)) !== btShape(d)) P.diff++; continue; }
      if (sh.has(btShape(d))) continue; sh.add(btShape(d)); add.push(d);
    }
    if (add.length) { P.dr.push({ key, add }); P.nd += add.length; }
  }
  P.dr.sort((x, y) => y.add.length - x.add.length);
  const mine = new Set(analyses.map(a => a.id)); P.A = o.A.filter(a => !mine.has(a.id) && !done.a.includes(a.id)); P.pics = P.A.reduce((n, a) => n + btPics(a).length, 0);
  const s = o.set.utSty; if (btSty(s) !== '[]' && btSty(s) !== btSty(settings.utSty)) { P.sty = s; P.styHere = btSty(settings.utSty) !== '[]'; }
  return P;
}
async function btOpen() {
  if (document.querySelector('.nxs')) return; Object.assign(BT, { o: null, P: null, on: {}, st: 'load', undo: null, err: '' });
  const el = document.createElement('div'); el.className = 'nxs bt-sh'; el.setAttribute('data-noswipe', '');
  el.innerHTML = '<div class="nx-scrim" data-bt="x"></div><div class="nx-p" role="dialog" aria-modal="true" aria-label="Reprendre de la bêta"></div>';
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); navPush({ ...(history.state || { page: curPage }), nx: 1 }); btDraw();
  try { BT.o = await btRead(); if (BT.o) { secData({ trades: [], analyses: BT.o.A }); ['A', 'dr', 'set'].forEach(k => { BT.o[k] = secDeep(BT.o[k], ''); }); } BT.P = BT.o && await btPlan(BT.o); const P = BT.P; if (P) BT.on = { d: P.nd > 0, a: P.A.length > 0, s: !!P.sty && !P.styHere }; BT.st = !P ? 'none' : P.nd || P.A.length || P.sty ? 'plan' : 'same'; }
  catch (e) { BT.st = 'err'; BT.err = e.message || 'lecture impossible'; }
  btDraw();
}
const btLine = (u, s) => { const c = CV_SOFT[s.col] || s.col || CV_DCOL[u] || '#cbd5e1', w = CV_W[s.w] || CV_UTW[u] || 2, d = s.dash !== undefined ? cvDshOf(s.dash) : CV_UTD[u] || []; return `<span class="bt-u"><svg viewBox="0 0 34 10" aria-hidden="true"><path d="M2 5h30" stroke="${esc(c)}" stroke-width="${w}" stroke-dasharray="${d.join(' ')}" fill="none"/></svg>${esc(u)}</span>`; };
function btDraw() {
  const p = document.querySelector('.bt-sh .nx-p'); if (!p) return; const P = BT.P, S = BT.st, head = t => `<div class="nx-h"><b>${t}</b><button type="button" class="or-x" data-bt="x" aria-label="Fermer">${cvIc('x')}</button></div>`;
  const row = (k, t, sub) => `<button type="button" class="bt-r${BT.on[k] ? ' on' : ''}" role="checkbox" aria-checked="${!!BT.on[k]}" data-bt="t" data-k="${k}"${S === 'busy' ? ' disabled' : ''}><i>${cvIc('ok')}</i><span><b>${t}</b>${sub}</span></button>`;
  const draft = BT.o && BT.o.draft ? `<p class="bt-n">Ton idée ${esc(BT.o.draft)} commencée dans la bêta n’y est pas gardée. Pour l’avoir ici : ouvre la bêta, touche « Garder », puis reviens.</p>` : '';
  if (S === 'load') { p.innerHTML = head('Reprendre de la bêta') + '<p class="bt-w">Je regarde ce qu’il y a dans la bêta…</p>'; return; }
  if (S === 'none') { p.innerHTML = head('Bêta introuvable') + '<p>Je ne la trouve pas ici. Ouvre la bêta une fois sur ce téléphone, dans le même navigateur que cette appli, puis reviens.</p><button type="button" class="nx-go" data-bt="open">Regarder à nouveau</button>'; return; }
  if (S === 'err') { p.innerHTML = head('Lecture impossible') + `<p>${esc(BT.err)}. Rien n’a changé ici.</p><button type="button" class="nx-go" data-bt="open">Réessayer</button>`; return; }
  if (S === 'same') { p.innerHTML = head('Tout est déjà ici') + `<p>Il n’y a rien de nouveau à reprendre dans la bêta.</p>${draft}<button type="button" class="nx-go" data-bt="x">Fermer</button>`; return; }
  if (S === 'done') {
    const U = BT.undo, L = [U.nd && btN(U.nd, 'trait'), U.na && btN(U.na, 'idée') + (U.pics ? `, avec ${btN(U.pics, 'photo')}` : ''), U.sty && 'Tes couleurs d’UT'].filter(Boolean);
    p.innerHTML = head('C’est repris') + `<ul class="bt-ok">${L.map(x => `<li>${cvIc('ok')}${x}</li>`).join('')}</ul>${U.miss.length ? `<p class="bt-n">${esc(U.miss.join(', '))} : pour voir ces traits, mets cet instrument parmi les six premiers de Réglages, Instruments.</p>` : ''}
      <button type="button" class="nx-go" data-bt="see">${U.nd ? 'Voir le graphique' : U.na ? 'Voir mes idées' : 'Fermer'}</button><button type="button" class="st-lo" data-bt="undo">Annuler la reprise</button>`; return;
  }
  const any = BT.on.d || BT.on.a || BT.on.s, thumbs = P.A.flatMap(btPics).slice(0, 4);
  p.innerHTML = head('Reprendre de la bêta') + `<p>Tes trades restent dans la bêta. Ici, rien n’est effacé.</p>
    ${P.nd ? row('d', btN(P.nd, 'trait'), `<em class="bt-c">${P.dr.map(x => `<u>${esc(x.key)}<s>${x.add.length}</s></u>`).join('')}</em>`) : ''}
    ${P.A.length ? row('a', btN(P.A.length, 'idée') + (P.pics ? `, ${btN(P.pics, 'photo')}` : ''), thumbs.length ? `<em class="bt-i">${thumbs.map(x => `<img src="${esc(x.data)}" alt="">`).join('')}</em>` : `<em class="bt-c">${[...new Set(P.A.map(a => String(a.aInstrument || '').trim()).filter(Boolean))].slice(0, 6).map(x => `<u>${esc(x)}</u>`).join('')}</em>`) : ''}
    ${P.sty ? row('s', 'Tes couleurs d’UT', `<em class="bt-c">${CV_UTS.filter(u => P.sty[u]).map(u => btLine(u, P.sty[u])).join('')}</em>${P.styHere ? '<small>Elles remplaceraient celles réglées ici.</small>' : ''}`) : ''}
    ${P.diff ? `<p class="bt-n">${P.diff > 1 ? `${P.diff} traits sont déjà ici, placés autrement : ils ne bougent pas.` : 'Un trait est déjà ici, placé autrement : il ne bouge pas.'}</p>` : ''}${draft}${BT.err ? `<p class="bt-n bad">${esc(BT.err)}</p>` : ''}
    <button type="button" class="nx-go${any ? '' : ' off'}" data-bt="go"${any && S !== 'busy' ? '' : ' disabled'}>${S === 'busy' ? 'Je reprends…' : any ? 'Reprendre' : 'Coche ce que tu veux'}</button>`;
}
/* traits et idées en une seule écriture : si le téléphone la refuse, rien n'a changé */
const btWrite = fn => { if (WIN.off) return Promise.reject(new Error('l’appli est ouverte dans une autre fenêtre')); dataRev++; return dbSafe(() => new Promise((ok, no) => { const t = db.transaction(['meta', 'analyses'], 'readwrite'); fn(t.objectStore('meta'), t.objectStore('analyses')); t.oncomplete = () => ok(); t.onabort = t.onerror = () => no(t.error || new Error('écriture annulée')); })); };
const btCopy = o => JSON.parse(JSON.stringify(o));
async function btGo() {
  if (BT.st !== 'plan' || !(BT.on.d || BT.on.a || BT.on.s)) return; BT.st = 'busy'; BT.err = ''; BT.undo = null; ordVib(12); btDraw();
  const U = { d: [], a: [], nd: 0, na: 0, pics: 0, sty: null, set: {}, miss: [], inst: '' };
  try {
    await bkCopy('reprise').catch(() => { }); const P = await btPlan(BT.o), by = btCopy(P.here), at = new Date().toISOString();
    if (BT.on.d) for (const x of P.dr) { by[x.key] = [...(by[x.key] || []), ...btCopy(x.add)]; x.add.forEach(d => U.d.push(d.id)); }
    const A = BT.on.a ? P.A.map(a => { const r = recFix(btCopy(a)); h3Mig(r); if (BT.o.used.has(a.id) && !r.end) r.end = { k: 'beta', at }; return r; }) : [];
    U.a = A.map(a => a.id); U.nd = U.d.length; U.na = A.length; U.pics = A.reduce((n, a) => n + btPics(a).length, 0); U.inst = U.nd ? P.dr[0].key : '';
    if (U.nd || U.na) await btWrite((M, S) => { if (U.nd) M.put({ ...P.rec, id: 'cvDraws', byInst: by }); A.forEach(a => S.put(a)); M.put({ id: 'repris', d: [...P.done.d, ...U.d], a: [...P.done.a, ...U.a], at }); });
    if (U.nd) { CV.drAll = null; await cvDrLoad(); }
    BT.undo = U; const form = setDirty();
    if (BT.on.s && P.sty) { const was = settings.utSty; await patchSettings(() => ({ utSty: btCopy(P.sty) })); U.sty = { was }; CV.us = null; }
    await refresh(); if (U.nd) await btInst(P.dr.map(x => x.key), BT.o.set.pv, U, form); if (!form) await loadSettings(); BT.st = 'done'; ordVib([20, 40, 20]);
  } catch (e) { BT.st = BT.undo && (U.nd || U.na) ? 'done' : 'plan'; BT.err = `Rien n’a été repris : ${e.message}.`; if (BT.st === 'done') toast('Repris, sauf les réglages : ' + e.message, true); }
  cvDirty(); btDraw();
}
/* un instrument tracé ailleurs et absent du graphique d'ici : ajouté aux favoris s'il reste de la place, avec sa valeur du point ; sinon c'est dit */
async function btInst(keys, pvTxt, U, form) {
  for (const key of keys) {
    const L = cvInsts(); if (L.some(k => btUp(k) === btUp(key))) continue; if (form || L.length >= 6) { U.miss.push(key); continue; }
    const pv = pvParse(pvTxt)[btUp(key)], old = { favs: settings.favs, pv: settings.pv }; if (!('favs' in U.set)) U.set = old;
    await patchSettings(s => ({ favs: [...L, key].join(', '), ...(pv && !pvParse(s.pv)[btUp(key)] ? { pv: [String(s.pv || '').trim(), `${btUp(key)}=${pv}`].filter(Boolean).join('\n') } : {}) }));
  }
}
async function btUndo() {
  const U = BT.undo; if (!U || BT.st !== 'done') return; BT.st = 'busy'; ordVib(10);
  try {
    const rec = (await dbGet('meta', 'cvDraws')) || {}, by = btCopy(rec.byInst || {}), D = new Set(U.d), A = new Set(U.a), done = (await dbGet('meta', 'repris')) || { d: [], a: [] };
    for (const k of Object.keys(by)) { by[k] = (by[k] || []).filter(d => !d || !D.has(d.id)); if (!by[k].length) delete by[k]; }
    await btWrite((M, S) => { if (U.nd) M.put({ ...rec, id: 'cvDraws', byInst: by }); A.forEach(id => S.delete(id)); M.put({ ...done, id: 'repris', d: done.d.filter(x => !D.has(x)), a: done.a.filter(x => !A.has(x)) }); });
    if (U.nd) { CV.drAll = null; await cvDrLoad(); } const form = setDirty(), back = { ...(U.sty ? { utSty: U.sty.was || {} } : {}), ...U.set }; if (Object.keys(back).length) { await patchSettings(() => back); CV.us = null; }
    await refresh(); if (!form) await loadSettings(); cvDirty(); nxClose(); toast('Reprise annulée : l’appli est comme avant.');
  } catch (e) { BT.st = 'done'; toast('Pas annulée : ' + e.message, true); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-bt]'); if (!b) return; const k = b.dataset.bt, U = BT.undo;
  if (k === 'x') { if (BT.st !== 'busy') nxClose(); return; }
  if (k === 'open') { ordVib(8); if (document.querySelector('.bt-sh')) { document.querySelector('.bt-sh').remove(); history.state && history.state.nx && (ignorePop++, history.back()); setTimeout(btOpen, 60); } else btOpen(); return; }
  if (k === 't') { ordVib(8); BT.on[b.dataset.k] = !BT.on[b.dataset.k]; btDraw(); return; }
  if (k === 'go') { btGo(); return; }
  if (k === 'undo') { btUndo(); return; }
  if (k === 'see') { ordVib(8); nxClose(); if (U.nd) setTimeout(() => { const i = cvInsts().find(x => btUp(x) === btUp(U.inst)); chartOpen(); if (i && i !== CV.inst) cvSet(i, CV.ut); }, 60); else if (U.na) setTimeout(() => go('analyses'), 60); }
});
if (!IS_BETA) $('btRow').innerHTML = '<div class="sr"><span><b>Reprendre de la bêta</b><small>Tes traits, tes idées et tes couleurs, sans les trades</small></span><button type="button" class="st-m" data-bt="open">Regarder</button></div>';
