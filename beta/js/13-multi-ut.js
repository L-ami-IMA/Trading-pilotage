/* ==========================================================================
   29. ANALYSE MULTI-UT : six unités de temps, miniatures et annotations à côté
   ========================================================================== */
var UTS = [['W1', '📅 Hebdo'], ['D1', '📆 Journalier'], ['H3', '🕒 H3'], ['H1', '🕐 H1'], ['M15', '⏱ 15 min'], ['M5', '⚡ 5 min']];
function rowFilled(r) { return !!(r && (r.data || String(r.note || '').trim())); }
function utHas(u) { return !!u && (!!u.trend || (u.images || []).some(rowFilled)); }
function legacyRows(x) {
  const imgs = (x.images || []).map(i => ({ ...i })), n = String(x.note || '').trim();
  if (!n) return imgs;
  if (!imgs.length) return [{ note: n }];
  imgs[0].note = [n, imgs[0].note].filter(Boolean).join('\n');
  return imgs;
}
function rowsOf(x) { return x ? (x.v2 ? (x.images || []) : legacyRows(x)) : []; }
function emptyUT() { const o = {}; UTS.forEach(([k]) => { o[k] = { v2: true, note: '', trend: '', images: [] }; }); return o; }
function cloneUT(u) { const o = emptyUT(); UTS.forEach(([k]) => { const x = u && u[k]; if (x) { o[k].images = rowsOf(x).map(r => ({ ...r })); o[k].trend = x.trend || ''; if (x.sh) o[k].sh = x.sh; } }); return o; }
function finalizeUT(u) {
  const o = {};
  UTS.forEach(([k]) => { const rows = (u[k].images || []).filter(rowFilled).map(r => ({ ...r })); o[k] = { v2: true, trend: u[k].trend || '', images: rows, note: rows.map(r => r.note || '').filter(Boolean).join('\n'), ...(u[k].sh ? { sh: u[k].sh } : {}) }; });
  return o;
}
function utLabel(u) { return UTS.filter(([k]) => utHas(u[k])).map(([k]) => k).join(' › '); }
function anaTitle(a) { return a.aName || `${a.aInstrument || 'Sans instrument'}${a.aUT ? ' · ' + a.aUT : ''}`; }
function renderShotRows(el, list, opts = {}) {
  if (opts.countId && $(opts.countId)) $(opts.countId).textContent = list.length ? ' · ' + list.length : '';
  if (!list.length) { el.innerHTML = opts.empty ? `<small class="hint">${opts.empty}</small>` : ''; return; }
  el.innerHTML = list.map((im, i) => `<div class="srow"><span class="tw"><img class="thumb-s" loading="lazy" src="${im.data}" alt="${esc(im.name)}" data-zoom="${i}">${opts.readonly ? '' : `<button type="button" class="thumb-edit" data-ied="${i}" aria-label="Annoter la capture">${cvIc('pen')}</button><button type="button" class="thumb-edit thumb-del" data-tdel="${i}" aria-label="Supprimer la photo">${cvIc('del')}</button>`}</span><div class="scol">${opts.phases && !opts.readonly ? `<div class="phs">${opts.phases.map(p => `<button type="button" data-ph="${p}" data-i="${i}" class="${im.phase === p ? 'on' : ''}">${PH_SHORT[p]}</button>`).join('')}</div>` : ''}${opts.readonly ? `<div class="annot-view">${esc(im.note || '—')}</div>` : luNoteBtn(im, i)}</div></div>`).join('');
  el.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { list[Number(b.dataset.i)].phase = b.dataset.ph; renderShotRows(el, list, opts); if (opts.onChange) opts.onChange(); });
  el.querySelectorAll('[data-ied]').forEach(b => b.onclick = async () => { if (await editImg(list[Number(b.dataset.ied)])) { renderShotRows(el, list, opts); if (opts.onChange) opts.onChange(); } });
  el.querySelectorAll('[data-zoom]').forEach(img => img.onclick = () => {
    const row = list[Number(img.dataset.zoom)];
    const items = opts.gallery ? opts.gallery() : list.map(x => ({ data: x.data, name: x.name, note: x.note, ref: x }));
    openLightbox(items, Math.max(0, items.findIndex(x => x.ref === row)));
  });
  el.querySelectorAll('[data-tdel]').forEach(b => { b.onclick = () => phDel(list[Number(b.dataset.tdel)]); });
  luNoteBind(el, list, { title: 'Scénario', redraw: () => renderShotRows(el, list, opts), change: () => { saveDraftT(); if (opts.onChange) opts.onChange(); } });
}
function renderUTRows(el, rows, opts = {}) {
  el.innerHTML = rows.map((r, i) => `<div class="srow${r.data ? '' : ' note-only'}">${r.data ? `<span class="tw"><img class="thumb-s" loading="lazy" src="${r.data}" alt="" data-zoom="${i}">${opts.readonly ? '' : `<button type="button" class="thumb-edit" data-ied="${i}" aria-label="Annoter la capture">${cvIc('pen')}</button><button type="button" class="thumb-edit thumb-del" data-tdel="${i}" aria-label="Supprimer la photo">${cvIc('del')}</button>`}</span>` : ''}${opts.readonly ? `<div class="annot-view">${esc(r.note || '—')}</div>` : luNoteBtn(r, i)}</div>`).join('');
  el.querySelectorAll('[data-zoom]').forEach(img => img.onclick = () => {
    const row = rows[Number(img.dataset.zoom)];
    const items = opts.gallery ? opts.gallery() : rows.filter(x => x.data).map(x => ({ data: x.data, name: x.name, note: x.note, ref: x }));
    openLightbox(items, Math.max(0, items.findIndex(x => x.ref === row)));
  });
  el.querySelectorAll('[data-ied]').forEach(b => b.onclick = async () => { if (await editImg(rows[Number(b.dataset.ied)])) { renderUTRows(el, rows, opts); if (opts.onChange) opts.onChange(); } });
  el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => pickFiles(async files => {
    const imgs = await processImages(files, '');
    if (!imgs.length) return;
    const i = Number(b.dataset.pick);
    rows[i] = { ...rows[i], ...imgs[0], note: rows[i].note || '' };
    rows.splice(i + 1, 0, ...imgs.slice(1));
    renderUTRows(el, rows, opts);
    if (opts.onChange) opts.onChange();
  }));
  el.querySelectorAll('[data-tdel]').forEach(b => { b.onclick = () => phDel(rows[Number(b.dataset.tdel)]); });
  luNoteBind(el, rows, { title: opts.k || '', redraw: () => renderUTRows(el, rows, opts), change: () => { if (opts.onChange) opts.onChange(); } });
}
function addImagesToRows(rows, imgs) {
  imgs.forEach(im => { const blank = rows.find(r => !r.data); if (blank) Object.assign(blank, im, { note: blank.note || '' }); else rows.push(im); });
}
function galleryItems(kind) {
  const uts = newPUT, extra = newT;
  const mk = (r, label) => ({ data: r.data, name: r.name, note: r.note, label, ref: r, del: true });
  return [...UTS.flatMap(([k, l]) => uts[k].images.filter(r => r.data).map(r => mk(r, `${l} · ${k}`))), ...extra.filter(r => r.data).map(r => mk(r, 'Scénario'))];
}
/* ==========================================================================
   30. POSITION : unités de temps, test de travail, « C'est exécuté »
   ========================================================================== */
var newPUT = emptyUT();
function renderPUT(k) {
  const box = document.querySelector(`[data-putshots="${k}"]`);
  if (!box) return;
  const blk = document.querySelector(`.utblock[data-put="${k}"]`);
  renderUTRows(box, newPUT[k].images, { k, gallery: () => galleryItems('p'), onChange: () => { saveDraftT(); markPTabs(); if (blk) blk.classList.toggle('has', utHas(newPUT[k])); utSync('p', k); renderUtStrip('p'); } });
  if (blk) blk.classList.toggle('has', utHas(newPUT[k]));
  utSync('p', k);
  renderUtStrip('p');
}
function renderAllPUT() { UTS.forEach(([k]) => renderPUT(k)); syncTrends('p'); markPTabs(); }
/* UT que demande chaque mode (rappel à l'étape Trade, 29-preparer.js). Depuis le 26/12 les six UT sont toujours là : le mode se choisit après la lecture. */
var UT_PRIO = { 'Scalping': ['H1', 'M15', 'M5'], 'Day trading': ['D1', 'H3', 'H1', 'M15'], 'Swing': ['W1', 'D1', 'H3', 'H1'] };
$('tSelfP').innerHTML = selfChips([], true);
$('tTiming').addEventListener('change', updatePrepareStatus);

var goWait = false; /* « l'appli attend le signal pour moi » : entrée armée sur une ligne (cassure ou retour) */
function renderWork() {
  const v = k => $(k).value.trim(), et = v('tEntryType'), OA = typeof ordAvail === 'function' && ordAvail(); /* ordres depuis l'appli */
  const pr = v('tProba'), isNew = notExecuted();
  const fresh = actAge() <= cfgN('fresh'), red = isRed(acts[0]);
  const low = ['low', 'casino'].includes(pr);
  const ctx = isNew ? riskContext(Date.now(), '') : [];
  const workOk = renderConfront();
  const full = !lastFx || lastFx.full, holes = ['tEntryPlan', 'tStop', 'tTarget', 'tLotPlan'].filter(k => !v(k) && !(k === 'tTarget' && isTrailPlan())).length; /* en suiveur, pas de TP : ce n'est pas un trou */
  const gates = [
    ['Fiche complète et conforme à tes règles', !prepMissing.length, prepMissing.length ? `${prepMissing[0]}${prepMissing.length > 1 ? ` · +${prepMissing.length - 1}` : ''}` : ''],
    full ? ['« Si ça tourne mal » est rempli', $('tPlan').checked, ''] : [isTrailPlan() ? 'Plan écrit : entrée, stop, sortie, lot' : 'Plan écrit : entrée, stop, objectif, lot', !holes, ''],
    full ? ['Avantage assez fort sur le graphique', $('tQuality').checked, ''] : ['Raison écrite (une vraie phrase)', v('tReason').length >= RAISON_MIN, ''],
    fxGet('t').v === 2 ? ['Les faits vont avec ton plan, ou tu as dit pourquoi', fpPass(), ''] : ['Avantage fort', pr === 'high', pr ? 'déclaré : ' + ((PROBA[pr] || [])[1] || pr) : 'réponds au graphique, étape 4'],
    ['La confrontation est passée (feu vert)', workOk, ''],
    /* sur un niveau : l'ordre attend ton prix tout seul (limite, ou au marché si le prix y est déjà), rien à déclarer */
    [et === 'Confirmation' ? 'Le signal de confirmation est apparu (pas avant)' : 'Le timing est là : j’entre maintenant', $('tTiming').checked || (OA && (et === 'Anticipation' || (et === 'Confirmation' && goWait))), ''],
    ['Position pas déjà exécutée', !v('tEntryActual'), 'déjà exécutée']
  ];
  const can = gates.every(g => g[1]), GI = ['📋', '✍️', '🎯', '📈', '🪞', '⏱'];
  /* seulement ce qui bloque encore : la confrontation dit déjà son verdict juste au-dessus, et les points manquants ne sont pas comptés deux fois */
  const left = gates.map((g, i) => [g, i]).filter(([g, i]) => !g[1] && i !== 0 && !(fxGet('t').v === 2 && (i === 3 || (full && i === 2))) && i !== 4 && i !== 6 && /* 0 : ce qui manque à la fiche est déjà dans la barre du bas */ !(prepMissing.length && i >= 1 && i <= 3) && !(i === 5 && et === 'Confirmation'));
  const sigTxt = v('tConfirm').slice(0, 90);
  const sigBox = et !== 'Confirmation' ? '' : `<div class="go-sig"><b>${sigTxt ? `Ton signal : « ${esc(sigTxt)} »` : 'Ton signal'}</b><div class="go-sg"><button type="button" data-gosig="now" class="${$('tTiming').checked ? 'on' : ''}">✅ ${(fxGet('t').tn === 'fig' || (fxGet('t').v === 2 && fxGet('t').play === 'cas')) ? 'Clôturé dehors' : 'Il est là, maintenant'}</button>${OA ? `<button type="button" data-gosig="wait" class="${goWait ? 'on' : ''}">📏 L’appli l’attend pour moi</button>` : ''}</div>${goWait ? '<small>Tu choisis ta ligne sur le graphique : l’ordre part à la cassure ou au retour, pas avant.</small>' : ''}</div>`;
  setHtml($('gates'), sigBox + (left.length ? `<div class="gates">${left.map(([[l, , why], i]) => `<div class="gate ko tap" data-gate="${i}"><span class="g-ic">${GI[i]}</span><div><b>${esc(l)}</b>${why ? `<small>${esc(why)}</small>` : ''}</div><span class="g-go">${i === 5 ? 'cocher' : 'aller ›'}</span></div>`).join('')}</div>` : ''));
  document.querySelectorAll('#goZone .go-man').forEach(el => el.classList.toggle('hide', OA)); /* prix et lot réels : c'est le ticket, puis cTrader, qui les donnent */
  const bx = $('btnExecuted');
  bx.classList.toggle('off', !can);
  const gb = $('goBtn');
  if (gb) { gb.classList.toggle('hide', OA); gb.classList.toggle('off', !can); gb.textContent = can ? '⚡ J’entre maintenant' : '🔒 Pas encore'; }
  { const l = !OA ? '⚡ J’entre maintenant' : goWait && et === 'Confirmation' ? '📏 Attendre le signal' : '⚡ Passer l’ordre'; if (bx.textContent !== l) bx.textContent = l; }
  bx.dataset.why = gates.filter(g => !g[1]).map(g => g[0]).join(' · ');
  $('tGoEntry').placeholder = v('tEntryPlan') || 'Prix d’entrée';
  $('tGoLot').placeholder = v('tLotPlan') || 'Lot';
}
$('goBtn').onclick = () => $('btnExecuted').click();
/* chaque feu rouge mène à l'endroit qui le règle : pas de recherche */
$('gates').addEventListener('click', e => {
  const sg = e.target.closest('[data-gosig]');
  if (sg) { const w = sg.dataset.gosig === 'wait', on = sg.classList.contains('on'); goWait = w && !on; $('tTiming').checked = !w && !on; ordVib(8); updatePrepareStatus(); return; }
  const g = e.target.closest('.gate.tap'); if (!g) return;
  const i = +g.dataset.gate, full = !lastFx || lastFx.full;
  if (i === 0) { prepGoto(prepMissing[0]); return; }
  if (i === 5) { const t = $('tTiming'); t.checked = !t.checked; t.dispatchEvent(new Event('change', { bubbles: true })); return; }
  if (i === 1 && !full) { setPTab('levels', true); return; }
  if (i === 2 && !full) { prepGoto('raison écrite'); return; }
  setPTab('test', true);
});
/* « Passer l'ordre » éteint (27/12, sa capture : un pavé rouge qui disait cinq fois la même chose, par-dessus l'écran). Plus de message : on montre l'endroit qui bloque, il s'éclaire.
   Un refus → le verdict ; quelque chose à remplir → la liste « Avant de passer l'ordre » ; plus que le signal → ses deux boutons. L'ordre reste bloqué exactement comme avant. */
function goWhy() {
  ordVib([10, 40, 10]); if (pTab !== 'test') setPTab('test', true);
  const w = $('workTest'), sig = document.querySelector('#gates .go-sig'), see = x => !!x && !!x.offsetParent && !!x.firstElementChild;
  const el = see(w) && w.querySelector('.vdt.bad') || see($('cfExc')) && $('cfExc') || see(w) && w.querySelector('.vdt.warn') || ($('tEntryType').value === 'Confirmation' && !$('tTiming').checked && !goWait && see(sig) ? sig : null) || document.querySelector('#gates .gate.ko') || [...document.querySelectorAll('#cfCards .cq:not(.done)')].find(see);
  if (!el) { toast($('tEntryActual').value.trim() ? 'Position déjà exécutée.' : 'Il reste : ' + (prepMissing[0] || $('btnExecuted').dataset.why.split(' · ')[0] || 'un point à revoir') + '.', true); return; }
  requestAnimationFrame(() => { const r = el.getBoundingClientRect(), t = $('pTabs'), top = (parseFloat(getComputedStyle(t).top) || 0) + t.offsetHeight + 10, bot = bottomObstacle() - 12, d = r.height > bot - top || r.top < top ? r.top - top : r.bottom > bot ? r.bottom - bot : 0; if (Math.abs(d) > 2) scrollTo({ top: scrollY + d, behavior: 'smooth' }); ppFlash(el); });
}
$('btnExecuted').onclick = async () => {
  try { updatePrepareStatus(); renderWork(); } catch (e) { /* recalcul au clic : les limites ont pu changer depuis l'ouverture de la fiche */ }
  if ($('btnExecuted').classList.contains('off')) { goWhy(); return; }
  const entry = $('tGoEntry').value.trim() || $('tEntryPlan').value.trim(), lot = $('tGoLot').value.trim() || $('tLotPlan').value.trim();
  { const g = k => String($(k)?.value ?? '').trim();
    const pre = execBreaches({ ...(trades.find(x => x.id === $('tId').value) || {}), tInstrument: g('tInstrument'), tDirection: g('tDirection'), tStop: g('tStop'), tProba: g('tProba'), tEntryActual: entry, tLotActual: lot, id: $('tId').value || '__new' });
    if (pre.ack && !armOnce($('btnExecuted'))) { toast(`À vérifier : ${pre.notes.join(' ; ')}. Corrige si tu peux. ${typeof ordAvail === 'function' && ordAvail() ? 'Touche à nouveau pour ouvrir le ticket quand même.' : 'Déjà entré ? Touche à nouveau pour enregistrer quand même.'}`, true); return; } }
  { const old = trades.find(x => x.id === $('tId').value), g0 = k => String($(k)?.value ?? '').trim();
    const g = await sitGate({ id: $('tId').value || '__new', created: old?.created, links: linkedIds(), tInstrument: g0('tInstrument'), tDirection: g0('tDirection'), tStop: g0('tStop'), tFx: g0('tFx'), tEntryActual: entry, tLotActual: lot, tLotPlan: g0('tLotPlan'), tRisk: g0('tRisk') });
    if (g.v === 'cancel') return;
    if (g.v === 'skip') { await saveTrade({ skip: 'risk', sit: g }); return; }
    window.__sitG = g; }
  if (typeof ordAvail === 'function' && ordAvail()) { ordFromPrep({ lot, wait: goWait && $('tEntryType').value === 'Confirmation' }); return; } /* l'ordre part du ticket ; la fiche passe en exécutée au remplissage */
  await saveTrade({ executed: { entry, lot } });
};
/* « renderAllPUT(); » : appel de démarrage, déplacé dans 99-demarrage.js */

setTimeout(() => { try { utEnhance(); utSyncAll('p'); } catch (e) { console.warn(e); } }, 0);
/* ==========================================================================
   31. TENDANCE PAR UT, CALCUL PRIX ↔ $ DANS L'ANALYSE
   ========================================================================== */
var TREND = { up: ['▲', 'Haussier'], down: ['▼', 'Baissier'], range: ['↔', 'Range'], unsure: ['?', 'Incertain'] };
function biasOf(u) {
  for (const [k] of UTS) { const t = u[k] && u[k].trend; if (t) return TREND[t][1]; }
  return '';
}
function syncTrends(scope) {
  const src = newPUT;
  document.querySelectorAll(`.trends[data-trends="${scope}"]`).forEach(g => {
    const cur = (src[g.dataset.ut] || {}).trend || '';
    g.querySelectorAll('[data-trend]').forEach(b => b.classList.toggle('on', b.dataset.trend === cur));
    const blk = g.closest('.utblock'); if (blk) blk.dataset.tr = cur;
  });
  renderUtStrip(scope);
}
/* ---------- notes UT repliables : ouvertes pour écrire, repliées avec un aperçu ---------- */
var utOpen = new Set();
function utSync(sc, k) {
  if (!utOpen) return;
  const blk = utBlk(sc, k); if (!blk) return;
  const rows = (newPUT[k] || {}).images || [];
  const notes = rows.map(r => String(r.note || '').trim()).filter(Boolean), caps = rows.filter(r => r.data).length, open = utOpen.has(sc + ':' + k);
  blk.classList.toggle('n-closed', !open);
  const nb = blk.querySelector('[data-utnote]'), pv = blk.querySelector('.ut-prev');
  nb.classList.toggle('hide', caps > 0); /* une photo a déjà son cadre pour écrire : pas deux entrées pour la même note */
  if (!nb._h) { nb._h = 1; nb.innerHTML = '✍️ Écrire une note'; }
  phTool(blk);
  const txt = notes.join(' · ').replace(/\s+/g, ' ');
  pv.classList.toggle('hide', open || !txt);
  pv.innerHTML = txt ? `<span>✍️</span>${esc(txt.length > 90 ? txt.slice(0, 90) + '…' : txt)}` : '';
  pv.dataset.utprev = sc + ':' + k;
  try { utSumSync(sc, k); } catch {}
}
function utSyncAll(sc) { UTS.forEach(([k]) => utSync(sc, k)); }

/* ---------- UT en grille compacte : une ligne par UT, l'aperçu dessous, une seule UT ouverte à la fois ---------- */
var UT_TAGS = ['Tendance claire', 'Range', 'Support', 'Résistance', 'Cassure', 'Retest', 'Impulsion', 'Correction', 'Liquidité prise', 'Ralentissement']; /* leurs dessins : LU_REP, 70-lecture-ut.js */
function utSplitNote(txt) {
  const parts = String(txt || '').split(/\s*·\s*|\n/).map(x => x.trim()).filter(Boolean);
  return { tags: parts.filter(p => UT_TAGS.includes(p)), text: parts.filter(p => !UT_TAGS.includes(p)).join(' · ') };
}
function utEnhance() {
  document.querySelectorAll('.utblock[data-put],.utblock[data-ut]').forEach(blk => {
    if (blk.dataset.enh) return; blk.dataset.enh = '1';
    const sc = 'p', k = blk.dataset.put, h = blk.querySelector('.ut-h');
    const L = { up: '<i>▲</i>Hausse', down: '<i>▼</i>Baisse', range: '<i>↔</i>Range' };
    blk.querySelectorAll('.trends [data-trend]').forEach(b => { if (L[b.dataset.trend]) b.innerHTML = L[b.dataset.trend]; else b.classList.add('ut-unsure'); });
    const ob = document.createElement('button'); ob.type = 'button'; ob.className = 'ut-open'; ob.dataset.utopen = sc + ':' + k; ob.setAttribute('aria-label', `Note, repères et images ${k}`); { const c = document.createElement('button'); c.type = 'button'; c.className = 'ut-cam'; c.dataset.utcam = k; h.appendChild(c); } h.appendChild(ob);
    const sum = document.createElement('div'); sum.className = 'ut-sum hide'; sum.dataset.utopen = sc + ':' + k; h.after(sum);
    utSumSync(sc, k);
  });
}
function utSumSync(sc, k) {
  const blk = utBlk(sc, k); if (!blk || !blk.dataset.enh) return;
  const u = newPUT[k] || {}, rows = u.images || [], caps = rows.filter(r => r.data), open = utOpen.has(sc + ':' + k);
  const { tags, text } = utSplitNote(rows.map(r => r.note || '').join(' · '));
  const ob = blk.querySelector('.ut-open'); ob.classList.toggle('on', open); ob.classList.toggle('has', !!(text || tags.length)); if (typeof phRow === 'function') phRow(k); /* 43-photo.js, chargé après */
  ob.innerHTML = open ? '⌃' : text ? '✍️' : tags.length ? '🏷' : '＋';
  const sum = blk.querySelector('.ut-sum'), show = !open && (text || tags.length);
  sum.classList.toggle('hide', !show);
  if (show) sum.innerHTML = `<span class="ut-stx">${text ? `<em>« ${esc(text.length > 70 ? text.slice(0, 70) + '…' : text)} »</em>` : ''}${tags.length ? `<span class="ut-stg">${tags.map(t => `<b>${esc(t)}</b>`).join('')}</span>` : ''}</span>`;
  blk.classList.toggle('ut-closed', !open);
}
function utToggle(sc, k) {
  const key = sc + ':' + k, src = newPUT, wasOpen = utOpen.has(key);
  /* une seule UT ouverte : on referme les autres (et on nettoie leurs notes vides) */
  [...utOpen].filter(x => x.startsWith(sc + ':') && x !== key).forEach(x => { const kk = x.split(':')[1], rows = src[kk].images; for (let i = rows.length - 1; i >= 0; i--) if (!rows[i].data && !String(rows[i].note || '').trim()) rows.splice(i, 1); utOpen.delete(x); renderPUT(kk); });
  if (wasOpen) { const rows = src[k].images; for (let i = rows.length - 1; i >= 0; i--) if (!rows[i].data && !String(rows[i].note || '').trim()) rows.splice(i, 1); utOpen.delete(key); }
  else utOpen.add(key);
  renderPUT(k);
  if (!wasOpen) { const blk = utBlk(sc, k); setTimeout(() => { const r = blk.getBoundingClientRect(), top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--subtop')) || 56) + 70; if (r.top < top || r.top > innerHeight * 0.55) window.scrollBy({ top: r.top - top, behavior: 'smooth' }); }, 30); }
}
document.addEventListener('click', e => {
  const z = e.target.closest('[data-utz]');
  if (z) { e.stopPropagation(); const [sc, k, i] = z.dataset.utz.split(':'), items = galleryItems(sc), row = (newPUT[k].images.filter(r => r.data))[+i]; openLightbox(items, Math.max(0, items.findIndex(x => x.ref === row))); return; }
  /* le texte sous la ligne : le toucher, c'est le modifier (plusieurs textes : la ligne s'ouvre, il choisit) */
  const sm = e.target.closest('.ut-sum[data-utopen]'); if (sm) { const k = sm.dataset.utopen.split(':')[1], R = newPUT[k].images, W = R.map((r, i) => String(r.note || '').trim() ? i : -1).filter(i => i >= 0); if (W.length === 1) { luNoteAt(utBlk('p', k).querySelector('.srows'), W[0]); return; } }
  const o = e.target.closest('[data-utopen]');
  if (o) { const [sc, k] = o.dataset.utopen.split(':'); utToggle(sc, k); return; }
  const nm = e.target.closest('.utblock .ut-name');
  if (nm) { const blk = nm.closest('.utblock'); utToggle('p', blk.dataset.put); }
}, true);
/* ---------- bandeau multi-UT : la lecture d’un coup d’œil + alignement avec la direction ---------- */
function utBlk(sc, k) { return document.querySelector(`.utblock[data-put="${k}"]`); }
function utAlignHtml(src, dir) {
  const set = UTS.filter(([k]) => src[k] && src[k].trend).map(([k]) => [k, src[k].trend]);
  if (!set.length) return '<div class="ut-align none">Touche une tendance : son UT prend sa couleur.</div>';
  const ups = set.filter(x => x[1] === 'up'), downs = set.filter(x => x[1] === 'down'), dirN = ups.length + downs.length;
  const lst = a => a.map(x => x[0]).join(', ');
  const d = dir === 'Achat' ? 'up' : dir === 'Vente' ? 'down' : '';
  if (d && dirN) {
    /* la plus grande UT directionnelle commande ; les petites UT opposées = repli à attendre, pas un veto */
    const dset = set.filter(x => x[1] === 'up' || x[1] === 'down'), boss = dset[0], against = d === 'up' ? downs : ups, with_ = d === 'up' ? ups : downs;
    if (boss[1] !== d) {
      return against.length > with_.length
        ? `<div class="ut-align bad">⛔ Tu ${d === 'up' ? 'achètes' : 'vends'} contre <b>${boss[0]}</b> et contre la majorité (${lst(against)}). Quel avantage justifie d’aller à contre-courant ?</div>`
        : `<div class="ut-align warn">⚠ Contre-tendance : <b>${boss[0]}</b> est ${boss[1] === 'up' ? 'haussière' : 'baissière'}. Objectif court, taille réduite, ou attendre.</div>`;
    }
    if (against.length) return `<div class="ut-align warn">↩ Dans le sens de <b>${boss[0]}</b>, mais ${lst(against)} en repli. C’est un pullback : ton entrée attend-elle que la petite UT se retourne dans ton sens ?</div>`;
    return `<div class="ut-align ok">✅ ${dir} dans le sens de ${lst(with_)}${set.length > dirN ? ` · ${set.length - dirN} en range ou incertaine${set.length - dirN > 1 ? 's' : ''}` : ''}.</div>`;
  }
  if (ups.length && downs.length) return `<div class="ut-align warn">⚠ UT en conflit : ▲ ${lst(ups)} · ▼ ${lst(downs)}. Laquelle commande ton scénario ?</div>`;
  if (dirN) return `<div class="ut-align ok">✅ Alignées ${ups.length ? 'à la hausse' : 'à la baisse'} : ${lst(ups.length ? ups : downs)}${set.length > dirN ? ` · ${set.length - dirN} en range ou incertaine${set.length - dirN > 1 ? 's' : ''}` : ''}.</div>`;
  return '<div class="ut-align">Aucune UT directionnelle : range ou incertitude partout. Patience, ou trade de range assumé.</div>';
}
function renderUtStrip(sc) {
  const box = $('pUtStrip'); if (!box) return;
  const src = newPUT, ICON = { up: '▲', down: '▼', range: '↔', unsure: '?' };
  box.innerHTML = UTS.map(([k]) => {
    const u = src[k] || {}, n = (u.images || []).filter(r => r.data).length, notes = (u.images || []).filter(r => String(r.note || '').trim()).length;
    const blk = utBlk(sc, k), off = blk && blk.classList.contains('ut-off');
    return `<button type="button" class="ut-tile${u.trend ? ' t-' + u.trend : ''}${utHas(u) ? ' has' : ''}${off ? ' off' : ''}" data-utgo="${sc}:${k}" aria-label="Aller à ${k}"><span>${k}</span><b>${ICON[u.trend] || '·'}</b><i>${n ? n + '📷' : ''}${notes ? ' ✍️' : ''}</i></button>`;
  }).join('');
  if (typeof phSoon === 'function') phSoon();
  const al = $('pUtAlign');
  const vis = UTS.filter(([k]) => { const b = utBlk(sc, k); return !(b && b.classList.contains('ut-off')); });
  const seg = typeof silBox === 'function' ? silBox(src, vis.map(([k]) => k)) : ''; /* la structure, de la plus grande UT à la plus petite */
  if (al) al.innerHTML = seg + utAlignHtml(src, $('tDirection').value);
}
document.addEventListener('click', e => {
  const go = e.target.closest('[data-utgo]');
  if (go) {
    const [sc, k] = go.dataset.utgo.split(':'), blk = utBlk(sc, k);
    if (blk) { blk.scrollIntoView({ behavior: 'smooth', block: 'start' }); blk.classList.add('flash'); setTimeout(() => blk.classList.remove('flash'), 900); }
    return;
  }
  const nt = e.target.closest('[data-utnote]') || e.target.closest('[data-utprev]');
  if (nt) {
    const [sc, k] = (nt.dataset.utnote || nt.dataset.utprev).split(':'), rows = newPUT[k].images;
    /* toujours écrire, dans la feuille : la note seule de cette UT, sinon celle de sa dernière photo */
    utOpen.add(sc + ':' + k); renderPUT(k);
    let i = rows.findIndex(r => !r.data); if (i < 0) i = rows.length - 1;
    if (i < 0) { rows.push({ note: '' }); i = 0; }
    luNoteAt(utBlk(sc, k).querySelector('.srows'), i);
    return;
  }
  const rp = e.target.closest('[data-lurep]'); if (rp) luRepAt(rp.dataset.lurep);
});
document.addEventListener('click', e => {
  const b = e.target.closest('.trends [data-trend]');
  if (!b) return;
  const g = b.closest('.trends'), scope = g.dataset.trends, k = g.dataset.ut;
  const obj = newPUT[k];
  obj.trend = obj.trend === b.dataset.trend ? '' : b.dataset.trend;
  syncTrends(scope);
  const blk = document.querySelector(`.utblock[data-put="${k}"]`);
  if (blk) blk.classList.toggle('has', utHas(obj));
  markPTabs();
});

syncTrends('p');

function secOf(m) {
  return /réponse|raison écrite|honnêteté|justification|contradiction|avantage|faits du graphique/.test(m) ? 'test' : /relevé|pause|max positions|série|journée|ligne d’arrêt du jour atteinte/.test(m) ? 'state' : 'levels';
}
function fitDock() {
  const dk = [$('prepareStickyBar'), $('actDock'), $('setDock')].find(x => !x.classList.contains('hide'));
  document.documentElement.style.setProperty('--dockh', (dk ? dk.offsetHeight : 0) + 'px');
}
function syncDock() {
  const pos = curPage === 'prepare', act = curPage === 'activation' && actV === 'now';
  $('prepareStickyBar').classList.toggle('hide', !pos);
  $('actDock').classList.toggle('hide', !act); $('setDock').classList.add('hide'); /* 45-reglages.js : seulement si quelque chose attend */
  document.body.classList.toggle('dock-on', pos || act);
  fitDock();
}
new ResizeObserver(fitDock).observe($('prepareStickyBar'));
/* le bandeau UT colle juste sous la barre d’onglets, quelle que soit sa hauteur */
['pTabs'].forEach(id => { const el = $(id); if (el) new ResizeObserver(() => { const h = el.offsetHeight; if (h) document.documentElement.style.setProperty('--tabh', h + 'px'); }).observe(el); });
new ResizeObserver(fitDock).observe($('actDock'));

/* ---------- R prévu (TP) vs R réalisé (sortie réelle) ---------- */
function rrCalc(o) {
  const d = o.dir === 'Achat' ? 1 : o.dir === 'Vente' ? -1 : 0;
  const e = num(o.entry), s0 = num(o.stop), tp = num(o.target), x = num(o.exit);
  const risk = Number.isFinite(e) && Number.isFinite(s0) && e !== s0 ? Math.abs(e - s0) : NaN;
  const planned = risk > 0 && Number.isFinite(tp) ? Math.abs(tp - e) / risk : NaN;
  const real = risk > 0 && Number.isFinite(x) && d ? d * (x - e) / risk : NaN;
  let note = '';
  if (Number.isFinite(real)) {
    const eq = (a, b) => Math.abs(a - b) <= Math.abs(b) * 1e-9 + 1e-9;
    if (Number.isFinite(tp) && eq(x, tp)) note = 'sortie à ton objectif';
    else if (eq(x, s0)) note = 'sortie à ton stop';
    else if (eq(x, e)) note = 'sortie à break even';
    else if (Number.isFinite(tp) && d * (x - tp) > 0) note = 'sortie au-delà du TP';
    else if (real > 0) note = Number.isFinite(tp) ? 'coupée en manuel avant le TP' : 'sortie manuelle en gain';
    else if (real > -1) note = 'coupée en manuel avant le stop';
    else note = real >= -1.1 ? 'au stop, prix un peu glissé' : 'perte au-delà du stop initial';
    /* le prix seul ne dit pas qui a fermé : « en manuel » seulement si ce n'est ni l'heure prévue, ni un de ses niveaux (o.how) */
    if (/manuel/.test(note)) note = { time: 'fermée à l’heure prévue', trail: 'sortie à ton stop suiveur', be: 'sortie à ton stop remonté à l’entrée', sl: 'sortie à ton stop', tp: 'sortie à ton objectif' }[o.how] || note;
  }
  return { planned, real, note, d };
}
function rrChips(rr) {
  return [
    `<span class="mchip">🎯 R prévu (TP) <b>${Number.isFinite(rr.planned) ? fmM(rr.planned) : '—'}</b></span>`,
    `<span class="mchip">📐 R réalisé <b>${Number.isFinite(rr.real) ? fmtR(rr.real) : '—'}</b></span>`,
    rr.note ? `<span class="mchip${/manuel/.test(rr.note) ? ' m-warn' : ''}">✂️ ${esc(rr.note)}</span>` : ''
  ].join('');
}
/* le PnL saisi et les prix (entrée, stop, sortie) racontent-ils le même résultat ? Sinon l'un des deux est faux. */
function resultMismatch(t) {
  if (!isClosed(t) || Number(t.tAdds) > 0) return null;
  const rr = rrCalc({ dir: t.tDirection, entry: t.tEntryActual || t.snapshot?.fields?.tEntryPlan, stop: stop0(t) || t.tStop, target: '', exit: t.tExitActual });
  const r = rr.real, pnl = Number(t.close.pnl);
  if (!Number.isFinite(r) || !Number.isFinite(pnl)) return null;
  const bad = (pnl > 0 && r < -0.1) || (pnl < 0 && r > 0.1) || (pnl === 0 && Math.abs(r) > 0.3);
  return bad ? { r, pnl } : null;
}
function rReal(t) {
  if (!isClosed(t)) return null;
  if (!(Number(t.tAdds) > 0)) {
    const rr = rrCalc({ dir: t.tDirection, entry: t.tEntryActual || t.snapshot?.fields?.tEntryPlan, stop: stop0(t) || t.tStop, target: '', exit: t.tExitActual });
    if (Number.isFinite(rr.real)) return rr.real;
  }
  const den = riskAtEntry(t); /* risque réel à la 1re entrée (prix × lot × valeur du point), sinon le risque déclaré */
  return den > 0 ? Number(t.close.pnl) / den : Number(t.tRisk) > 0 ? Number(t.close.pnl) / Number(t.tRisk) : null;
}
