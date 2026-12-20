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
function cloneUT(u) { const o = emptyUT(); UTS.forEach(([k]) => { const x = u && u[k]; if (x) { o[k].images = rowsOf(x).map(r => ({ ...r })); o[k].trend = x.trend || ''; } }); return o; }
function finalizeUT(u) {
  const o = {};
  UTS.forEach(([k]) => { const rows = (u[k].images || []).filter(rowFilled).map(r => ({ ...r })); o[k] = { v2: true, trend: u[k].trend || '', images: rows, note: rows.map(r => r.note || '').filter(Boolean).join('\n') }; });
  return o;
}
function utLabel(u) { return UTS.filter(([k]) => utHas(u[k])).map(([k]) => k).join(' › '); }
function anaTitle(a) { return a.aName || `${a.aInstrument || 'Sans instrument'}${a.aUT ? ' · ' + a.aUT : ''}`; }
function renderShotRows(el, list, opts = {}) {
  if (opts.countId && $(opts.countId)) $(opts.countId).textContent = list.length ? ' · ' + list.length : '';
  if (!list.length) { el.innerHTML = opts.empty ? `<small class="hint">${opts.empty}</small>` : ''; return; }
  el.innerHTML = list.map((im, i) => `<div class="srow"><span class="tw"><img class="thumb-s" loading="lazy" src="${im.data}" alt="${esc(im.name)}" data-zoom="${i}">${opts.readonly ? '' : `<button type="button" class="thumb-edit" data-ied="${i}" title="Annoter : flèches, droites, points">✏️</button>`}</span><div class="scol">${opts.phases && !opts.readonly ? `<div class="phs">${opts.phases.map(p => `<button type="button" data-ph="${p}" data-i="${i}" class="${im.phase === p ? 'on' : ''}">${PH_SHORT[p]}</button>`).join('')}</div>` : ''}${opts.readonly ? `<div class="annot-view">${esc(im.note || '—')}</div>` : `<textarea class="annot-s" data-i="${i}" placeholder="Annotation sur cette capture…">${esc(im.note || '')}</textarea>`}</div>${opts.onRemove ? `<button type="button" class="ghost small-btn" data-rm="${i}" title="Retirer">✕</button>` : ''}</div>`).join('');
  el.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { list[Number(b.dataset.i)].phase = b.dataset.ph; renderShotRows(el, list, opts); if (opts.onChange) opts.onChange(); });
  el.querySelectorAll('[data-ied]').forEach(b => b.onclick = async () => { if (await editImg(list[Number(b.dataset.ied)])) { renderShotRows(el, list, opts); if (opts.onChange) opts.onChange(); } });
  el.querySelectorAll('[data-zoom]').forEach(img => img.onclick = () => {
    const row = list[Number(img.dataset.zoom)];
    const items = opts.gallery ? opts.gallery() : list.map(x => ({ data: x.data, name: x.name, note: x.note, ref: x }));
    openLightbox(items, Math.max(0, items.findIndex(x => x.ref === row)));
  });
  el.querySelectorAll('textarea[data-i]').forEach(ta => {
    ta.oninput = () => { list[Number(ta.dataset.i)].note = ta.value; };
    ta.onchange = () => { if (opts.onChange) opts.onChange(); };
  });
  el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => {
    list.splice(Number(b.dataset.rm), 1);
    renderShotRows(el, list, opts);
    if (opts.onChange) opts.onChange();
  });
}
function renderUTRows(el, rows, opts = {}) {
  const ph = 'Ce que dit cette UT : structure, niveaux, tendance…';
  el.innerHTML = rows.map((r, i) => `<div class="srow${r.data ? '' : ' note-only'}">${r.data ? `<span class="tw"><img class="thumb-s" loading="lazy" src="${r.data}" alt="" data-zoom="${i}">${opts.readonly ? '' : `<button type="button" class="thumb-edit" data-ied="${i}" title="Annoter : flèches, droites, points">✏️</button>`}</span>` : ''}${opts.readonly ? `<div class="annot-view">${esc(r.note || '—')}</div>` : `<textarea class="annot-s" data-i="${i}" placeholder="${ph}">${esc(r.note || '')}</textarea>`}${!opts.readonly && (rows.length > 1 || r.data || String(r.note || '').trim()) ? `<button type="button" class="ghost small-btn" data-rm="${i}" title="Retirer">✕</button>` : ''}</div>`).join('');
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
  el.querySelectorAll('textarea[data-i]').forEach(ta => {
    ta.oninput = () => { rows[Number(ta.dataset.i)].note = ta.value; };
    ta.onchange = () => { if (opts.onChange) opts.onChange(); };
  });
  el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => {
    rows.splice(Number(b.dataset.rm), 1);
    renderUTRows(el, rows, opts);
    if (opts.onChange) opts.onChange();
  });
}
function addImagesToRows(rows, imgs) {
  imgs.forEach(im => { const blank = rows.find(r => !r.data); if (blank) Object.assign(blank, im, { note: blank.note || '' }); else rows.push(im); });
}
function galleryItems(kind) {
  if (kind === 'x') return newX.filter(r => r.data).map(r => ({ data: r.data, name: r.name, note: r.note, label: PH[r.phase] || 'Capture', ref: r }));
  const uts = kind === 'a' ? newUT : newPUT, extra = kind === 'a' ? newA : newT;
  const mk = (r, label) => ({ data: r.data, name: r.name, note: r.note, label, ref: r });
  return [...UTS.flatMap(([k, l]) => uts[k].images.filter(r => r.data).map(r => mk(r, `${l} · ${k}`))), ...extra.filter(r => r.data).map(r => mk(r, 'Scénario'))];
}
var newUT = emptyUT();
function renderUT(k) {
  const box = document.querySelector(`[data-utshots="${k}"]`);
  if (!box) return;
  const blk = document.querySelector(`.utblock[data-ut="${k}"]`);
  renderUTRows(box, newUT[k].images, { gallery: () => galleryItems('a'), onChange: () => { saveDraftA(); markATabs(); if (blk) blk.classList.toggle('has', utHas(newUT[k])); utSync('a', k); renderUtStrip('a'); } });
  if (blk) blk.classList.toggle('has', utHas(newUT[k]));
  utSync('a', k);
  renderUtStrip('a');
}
function renderAllUT() { UTS.forEach(([k]) => renderUT(k)); syncTrends('a'); markATabs(); }
$('prepAna').addEventListener('click', e => {
  const b = e.target.closest('[data-utadd]');
  if (!b) return;
  const k = b.dataset.utadd;
  pickFiles(async files => {
    const imgs = await processImages(files, '');
    if (!imgs.length) return;
    addImagesToRows(newUT[k].images, imgs);
    utOpen.add('a:' + k);
    renderUT(k);
    markATabs(); saveDraftA();
  });
});
renderAllUT();

/* ==========================================================================
   30. POSITION : unités de temps, test de travail, « C'est exécuté »
   ========================================================================== */
var newPUT = emptyUT();
function renderPUT(k) {
  const box = document.querySelector(`[data-putshots="${k}"]`);
  if (!box) return;
  const blk = document.querySelector(`.utblock[data-put="${k}"]`);
  renderUTRows(box, newPUT[k].images, { gallery: () => galleryItems('p'), onChange: () => { saveDraftT(); markPTabs(); if (blk) blk.classList.toggle('has', utHas(newPUT[k])); utSync('p', k); renderUtStrip('p'); } });
  if (blk) blk.classList.toggle('has', utHas(newPUT[k]));
  utSync('p', k);
  renderUtStrip('p');
}
function renderAllPUT() { UTS.forEach(([k]) => renderPUT(k)); syncTrends('p'); markPTabs(); applyUTFilter(); }
/* UT prioritaires selon le mode : moins de défilement, les autres restent à un geste */
var UT_PRIO = { 'Scalping': ['H1', 'M15', 'M5'], 'Day trading': ['D1', 'H3', 'H1', 'M15'], 'Swing': ['W1', 'D1', 'H3', 'H1'] }, utShowAll = false;
function applyUTFilter() {
  if (!UT_PRIO) return;
  const pri = UT_PRIO[$('tMode').value];
  let hidden = 0;
  UTS.forEach(([k]) => {
    const off = !!pri && !utShowAll && !pri.includes(k) && !utHas(newPUT[k]);
    const blk = document.querySelector(`.utblock[data-put="${k}"]`);
    if (blk) blk.classList.toggle('ut-off', off);
    if (off) hidden++;
  });
  const mb = $('utMore');
  mb.classList.toggle('hide', !pri || (!hidden && !utShowAll));
  mb.textContent = utShowAll ? '− Seulement les UT du mode' : `+ Autres UT (${hidden})`;
  renderUtStrip('p');
  $('utModeHint').textContent = pri ? `${$('tMode').value} : ${pri.join(' › ')} en priorité.` : 'Choisis le mode : seules les UT utiles s’affichent.';
}
$('utMore').onclick = () => { utShowAll = !utShowAll; applyUTFilter(); };
$('tMode').addEventListener('change', applyUTFilter);
$('prepPos').addEventListener('click', e => {
  const b = e.target.closest('[data-putadd]');
  if (!b) return;
  const k = b.dataset.putadd;
  pickFiles(async files => {
    const imgs = await processImages(files, '');
    if (!imgs.length) return;
    addImagesToRows(newPUT[k].images, imgs);
    utOpen.add('p:' + k);
    renderPUT(k);
    markPTabs(); saveDraftT();
  });
});
$('tSelfP').innerHTML = selfChips([]);
$('tTiming').addEventListener('change', updatePrepareStatus);

function renderWork() {
  const v = k => $(k).value.trim();
  const pr = v('tProba'), isNew = notExecuted();
  const fresh = actAge() <= cfgN('fresh'), red = isRed(acts[0]);
  const low = ['low', 'casino'].includes(pr);
  const ctx = isNew ? riskContext(Date.now(), '') : [];
  const workOk = renderConfront();
  const full = !lastFx || lastFx.full, holes = ['tEntryPlan', 'tStop', 'tTarget', 'tLotPlan'].filter(k => !v(k) && !(k === 'tTarget' && isTrailPlan())).length; /* en suiveur, pas de TP : ce n'est pas un trou */
  const gates = [
    ['Fiche complète et conforme à tes règles', !prepMissing.length, prepMissing.length ? `${prepMissing.length} point${prepMissing.length > 1 ? 's' : ''} : touche l’anneau en bas` : ''],
    full ? ['Mon plan est respecté (réponse 3)', $('tPlan').checked, ''] : [isTrailPlan() ? 'Plan écrit : entrée, stop, sortie, lot' : 'Plan écrit : entrée, stop, objectif, lot', !holes, ''],
    full ? ['Mes indicateurs sont au rendez-vous (réponse 2)', $('tQuality').checked, ''] : ['Raison écrite (une vraie phrase)', v('tReason').length >= 15, ''],
    ['Forte probabilité', pr === 'high', pr ? 'avantage déclaré : ' + ((PROBA[pr] || [])[1] || pr) : 'coche les faits du graphique · étape 4'],
    ['La confrontation est passée (feu vert)', workOk, ''],
    [$('tEntryType').value === 'Confirmation' ? 'Le signal de confirmation est apparu (pas avant)' : 'Le timing est là', $('tTiming').checked, ''],
    ['Position pas déjà exécutée', !v('tEntryActual'), 'déjà exécutée']
  ];
  const can = gates.every(g => g[1]);
  const nOk = gates.filter(g => g[1]).length, GI = ['📋', '✍️', '🎯', '📈', '🪞', '⏱', '🔓'];
  /* ce que tu t'apprêtes à faire, en une ligne : le dernier miroir avant l'ordre */
  { const dir = v('tDirection'), lot = v('tLotPlan'), inst = v('tInstrument'), e = num(v('tEntryPlan')), st = num(v('tStop')), tp = num(v('tTarget')), pv = pvMap()[inst.toUpperCase()];
    const risk = pv && Number(lot) > 0 && Number.isFinite(e) && Number.isFinite(st) ? Math.abs(e - st) * Number(lot) * pv : num(v('tRisk'));
    const rr = Number.isFinite(e) && Number.isFinite(st) && Number.isFinite(tp) && e !== st ? Math.abs(tp - e) / Math.abs(e - st) : NaN;
    const q = x => x ? `<b>${esc(String(x))}</b>` : '<b class="tc-bad">?</b>';
    $('goMirror').innerHTML = `<div class="go-mir"><small>Tu t’apprêtes à</small><div>${dir === 'Achat' ? '<span class="dpill buy">▲ acheter</span>' : dir === 'Vente' ? '<span class="dpill sell">▼ vendre</span>' : q('')} ${q(lot)} lot${Number(lot) > 1 ? 's' : ''} de ${q(inst)}</div><div class="go-mir-n"><span>Risque ${q(Number.isFinite(risk) ? Math.round(risk) : '')}</span><span>${isTrailPlan() ? `Sortie <b>${esc(exitPlanOf({ tExitMode: v('tExitMode'), tTrailD: v('tTrailD'), tBeR: v('tBeR'), tTrailAt: v('tTrailAt') }).label)}</b>` : `Visée ${q(Number.isFinite(rr) ? frN(rr, 2) + ' R' : '')}`}</span><span>Stop ${q(v('tStop'))}</span></div><p>N’agis que si tout est réuni. Sinon, tu ne fais rien.</p></div>`; }
  $('gates').innerHTML = `<div class="gprog"><div class="gbar">${gates.map(g => `<i class="${g[1] ? 'ok' : ''}"></i>`).join('')}</div><span><b>${nOk}/${gates.length}</b> feux verts</span></div><div class="gates">` + gates.map(([l, o, why], i) => `<div class="gate ${o ? 'ok' : 'ko'}${!o && i < 6 ? ' tap' : ''}" data-gate="${i}"><span class="g-ic">${o ? '✓' : GI[i] || '•'}</span><div><b>${esc(l)}</b>${!o && why ? `<small>${esc(why)}</small>` : ''}</div>${!o && i < 6 ? `<span class="g-go">${i === 5 ? 'cocher' : 'aller ›'}</span>` : ''}</div>`).join('') + '</div>';
  const bx = $('btnExecuted');
  bx.classList.toggle('off', !can);
  const gb = $('goBtn');
  const OA = typeof ordAvail === 'function' && ordAvail(); /* ordres depuis l'appli : le bouton ouvre le ticket pré-rempli */
  if (gb) { gb.classList.toggle('off', !can); gb.textContent = can ? (OA ? '⚡ Passer l’ordre' : '⚡ J’entre maintenant') : `🔒 Pas encore · ${nOk}/${gates.length} feux verts`;
    const gh = gb.nextElementSibling; if (gh && gh.classList.contains('hint')) gh.textContent = OA ? 'Le ticket s’ouvre pré-rempli avec ta fiche. Rien ne part sans ton appui maintenu ; la fiche passe en exécutée au remplissage.' : 'Passe l’ordre chez ton broker, puis touche le bouton : la fiche est figée à cet instant.'; }
  if (bx.textContent !== (OA ? '⚡ Passer l’ordre' : '⚡ J’entre maintenant')) bx.textContent = OA ? '⚡ Passer l’ordre' : '⚡ J’entre maintenant';
  bx.dataset.why = gates.filter(g => !g[1]).map(g => g[0]).join(' · ');
  $('tGoEntry').placeholder = v('tEntryPlan') || 'Prix d’entrée';
  $('tGoLot').placeholder = v('tLotPlan') || 'Lot';
}
$('goBtn').onclick = () => $('btnExecuted').click();
/* chaque feu rouge mène à l'endroit qui le règle : pas de recherche */
$('gates').addEventListener('click', e => {
  const g = e.target.closest('.gate.tap'); if (!g) return;
  const i = +g.dataset.gate, full = !lastFx || lastFx.full;
  if (i === 0) { prepGoto(prepMissing[0]); return; }
  if (i === 5) { const t = $('tTiming'); t.checked = !t.checked; t.dispatchEvent(new Event('change', { bubbles: true })); return; }
  if (i === 1 && !full) { setPTab('levels', true); return; }
  if (i === 2 && !full) { prepGoto('raison écrite'); return; }
  setPTab('test', true);
});
$('btnExecuted').onclick = async () => {
  try { updatePrepareStatus(); renderWork(); } catch (e) { /* recalcul au clic : les limites ont pu changer depuis l'ouverture de la fiche */ }
  if ($('btnExecuted').classList.contains('off')) { toast('🔒 Pas encore, il manque : ' + $('btnExecuted').dataset.why.split(' · ').map(x => '✗ ' + x).join(' · '), true); setPTab('go', true); return; } /* ✗ devant : ce sont les feux ROUGES, pas une liste de choses faites */
  const entry = $('tGoEntry').value.trim() || $('tEntryPlan').value.trim(), lot = $('tGoLot').value.trim() || $('tLotPlan').value.trim();
  { const g = k => String($(k)?.value ?? '').trim();
    const pre = execBreaches({ ...(trades.find(x => x.id === $('tId').value) || {}), tInstrument: g('tInstrument'), tDirection: g('tDirection'), tStop: g('tStop'), tProba: g('tProba'), tEntryActual: entry, tLotActual: lot, id: $('tId').value || '__new' });
    if (pre.ack && !armOnce($('btnExecuted'))) { toast(`À vérifier : ${pre.notes.join(' ; ')}. Corrige si tu peux. Déjà entré ? Touche à nouveau pour enregistrer quand même.`, true); return; } }
  { const old = trades.find(x => x.id === $('tId').value), g0 = k => String($(k)?.value ?? '').trim();
    const g = await sitGate({ id: $('tId').value || '__new', created: old?.created, tInstrument: g0('tInstrument'), tDirection: g0('tDirection'), tStop: g0('tStop'), tFx: g0('tFx'), tEntryActual: entry, tLotActual: lot, tLotPlan: g0('tLotPlan'), tRisk: g0('tRisk') });
    if (g.v === 'cancel') return;
    if (g.v === 'skip') { await saveTrade({ skip: 'risk', sit: g }); return; }
    window.__sitG = g; }
  if (typeof ordAvail === 'function' && ordAvail()) { ordFromPrep({ entry, lot }); return; } /* l'ordre part du ticket ; la fiche passe en exécutée au remplissage */
  await saveTrade({ executed: { entry, lot } });
};
/* « renderAllPUT(); » : appel de démarrage, déplacé dans 99-demarrage.js */

setTimeout(() => { try { utEnhance(); utSyncAll('p'); utSyncAll('a'); } catch (e) { console.warn(e); } }, 0);
/* ==========================================================================
   31. TENDANCE PAR UT, CALCUL PRIX ↔ $ DANS L'ANALYSE
   ========================================================================== */
var TREND = { up: ['▲', 'Haussier'], down: ['▼', 'Baissier'], range: ['↔', 'Range'], unsure: ['?', 'Incertain'] };
function biasOf(u) {
  for (const [k] of UTS) { const t = u[k] && u[k].trend; if (t) return TREND[t][1]; }
  return '';
}
function syncTrends(scope) {
  const src = scope === 'a' ? newUT : newPUT;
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
  const rows = ((sc === 'a' ? newUT : newPUT)[k] || {}).images || [];
  const notes = rows.map(r => String(r.note || '').trim()).filter(Boolean), caps = rows.filter(r => r.data).length, open = utOpen.has(sc + ':' + k);
  blk.classList.toggle('n-closed', !open);
  const nb = blk.querySelector('[data-utnote]'), cb = blk.querySelector('[data-putadd],[data-utadd]'), pv = blk.querySelector('.ut-prev');
  nb.classList.toggle('on', open); nb.classList.toggle('has-note', !!notes.length);
  nb.innerHTML = open ? '✍️ Replier' : '✍️ Note';
  cb.innerHTML = caps ? `📎 Capture <span class="ut-n">${caps}</span>` : '📎 Capture';
  const txt = notes.join(' · ').replace(/\s+/g, ' ');
  pv.classList.toggle('hide', open || !txt);
  pv.innerHTML = txt ? `<span>✍️</span>${esc(txt.length > 90 ? txt.slice(0, 90) + '…' : txt)}` : '';
  pv.dataset.utprev = sc + ':' + k;
  try { utSumSync(sc, k); } catch {}
}
function utSyncAll(sc) { UTS.forEach(([k]) => utSync(sc, k)); }
document.addEventListener('input', e => {
  const blk = e.target.closest('.utblock[data-put],.utblock[data-ut]');
  if (blk && e.target.matches('textarea')) { const sc = blk.dataset.put ? 'p' : 'a', k = blk.dataset.put || blk.dataset.ut; const nb = blk.querySelector('[data-utnote]'); nb.classList.toggle('has-note', ((sc === 'a' ? newUT : newPUT)[k].images || []).some(r => String(r.note || '').trim())); }
});

/* ---------- UT en grille compacte : une ligne par UT, l'aperçu dessous, une seule UT ouverte à la fois ---------- */
var UT_TAGS = [...new Set([...document.querySelectorAll('[data-uttag]')].map(b => b.dataset.uttag))];
function utSplitNote(txt) {
  const parts = String(txt || '').split(/\s*·\s*|\n/).map(x => x.trim()).filter(Boolean);
  return { tags: parts.filter(p => UT_TAGS.includes(p)), text: parts.filter(p => !UT_TAGS.includes(p)).join(' · ') };
}
function utEnhance() {
  document.querySelectorAll('.utblock[data-put],.utblock[data-ut]').forEach(blk => {
    if (blk.dataset.enh) return; blk.dataset.enh = '1';
    const sc = blk.dataset.put ? 'p' : 'a', k = blk.dataset.put || blk.dataset.ut, h = blk.querySelector('.ut-h');
    const L = { up: '▲ Hausse', down: '▼ Baisse', range: '↔ Range' };
    blk.querySelectorAll('.trends [data-trend]').forEach(b => { if (L[b.dataset.trend]) b.innerHTML = L[b.dataset.trend]; else b.classList.add('ut-unsure'); });
    const ob = document.createElement('button'); ob.type = 'button'; ob.className = 'ut-open'; ob.dataset.utopen = sc + ':' + k; ob.setAttribute('aria-label', `Captures, note et repères ${k}`); h.appendChild(ob);
    const sum = document.createElement('div'); sum.className = 'ut-sum hide'; sum.dataset.utopen = sc + ':' + k; h.after(sum);
    utSumSync(sc, k);
  });
}
function utSumSync(sc, k) {
  const blk = utBlk(sc, k); if (!blk || !blk.dataset.enh) return;
  const u = (sc === 'a' ? newUT : newPUT)[k] || {}, rows = u.images || [], caps = rows.filter(r => r.data), open = utOpen.has(sc + ':' + k);
  const { tags, text } = utSplitNote(rows.map(r => r.note || '').join(' · '));
  const ob = blk.querySelector('.ut-open'); ob.classList.toggle('on', open); ob.classList.toggle('has', !!(caps.length || text || tags.length));
  ob.innerHTML = open ? '⌃' : caps.length || text || tags.length ? `${caps.length ? '📎' + caps.length : ''}${text ? '✍️' : ''}${!caps.length && !text && tags.length ? '🏷' : ''}` : '＋';
  const sum = blk.querySelector('.ut-sum'), show = !open && (caps.length || text || tags.length);
  sum.classList.toggle('hide', !show);
  if (show) sum.innerHTML = `${caps.length ? `<span class="ut-sth">${caps.slice(0, 3).map((r, i) => `<img src="${r.data}" alt="" loading="lazy" data-utz="${sc}:${k}:${i}">`).join('')}${caps.length > 3 ? `<i>+${caps.length - 3}</i>` : ''}</span>` : ''}<span class="ut-stx">${text ? `<em>« ${esc(text.length > 70 ? text.slice(0, 70) + '…' : text)} »</em>` : ''}${tags.length ? `<span class="ut-stg">${tags.map(t => `<b>${esc(t)}</b>`).join('')}</span>` : ''}</span>`;
  blk.classList.toggle('ut-closed', !open);
}
function utToggle(sc, k) {
  const key = sc + ':' + k, src = sc === 'a' ? newUT : newPUT, wasOpen = utOpen.has(key);
  /* une seule UT ouverte : on referme les autres (et on nettoie leurs notes vides) */
  [...utOpen].filter(x => x.startsWith(sc + ':') && x !== key).forEach(x => { const kk = x.split(':')[1], rows = src[kk].images; for (let i = rows.length - 1; i >= 0; i--) if (!rows[i].data && !String(rows[i].note || '').trim()) rows.splice(i, 1); utOpen.delete(x); sc === 'a' ? renderUT(kk) : renderPUT(kk); });
  if (wasOpen) { const rows = src[k].images; for (let i = rows.length - 1; i >= 0; i--) if (!rows[i].data && !String(rows[i].note || '').trim()) rows.splice(i, 1); utOpen.delete(key); }
  else utOpen.add(key);
  sc === 'a' ? renderUT(k) : renderPUT(k);
  if (!wasOpen) { const blk = utBlk(sc, k); setTimeout(() => { const r = blk.getBoundingClientRect(), top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--subtop')) || 56) + 70; if (r.top < top || r.top > innerHeight * 0.55) window.scrollBy({ top: r.top - top, behavior: 'smooth' }); }, 30); }
}
document.addEventListener('click', e => {
  const z = e.target.closest('[data-utz]');
  if (z) { e.stopPropagation(); const [sc, k, i] = z.dataset.utz.split(':'), items = galleryItems(sc), row = ((sc === 'a' ? newUT : newPUT)[k].images.filter(r => r.data))[+i]; openLightbox(items, Math.max(0, items.findIndex(x => x.ref === row))); return; }
  const o = e.target.closest('[data-utopen]');
  if (o) { const [sc, k] = o.dataset.utopen.split(':'); utToggle(sc, k); return; }
  const nm = e.target.closest('.utblock .ut-name');
  if (nm) { const blk = nm.closest('.utblock'); utToggle(blk.dataset.put ? 'p' : 'a', blk.dataset.put || blk.dataset.ut); }
}, true);
/* ---------- bandeau multi-UT : la lecture d’un coup d’œil + alignement avec la direction ---------- */
function utBlk(sc, k) { return document.querySelector(sc === 'a' ? `.utblock[data-ut="${k}"]` : `.utblock[data-put="${k}"]`); }
function utAlignHtml(src, dir) {
  const set = UTS.filter(([k]) => src[k] && src[k].trend).map(([k]) => [k, src[k].trend]);
  if (!set.length) return '<div class="ut-align">Donne une tendance à chaque UT (▲ ▼ ↔ ?) : l’alignement apparaît ici.</div>';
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
    return `<div class="ut-align ok">✅ ${dir} dans le sens de ${lst(with_)}${set.length > dirN ? ` · ${set.length - dirN} en range / incertaine(s)` : ''}.</div>`;
  }
  if (ups.length && downs.length) return `<div class="ut-align warn">⚠ UT en conflit : ▲ ${lst(ups)} · ▼ ${lst(downs)}. Laquelle commande ton scénario ?</div>`;
  if (dirN) return `<div class="ut-align ok">✅ Alignées ${ups.length ? 'à la hausse' : 'à la baisse'} : ${lst(ups.length ? ups : downs)}${set.length > dirN ? ` · ${set.length - dirN} en range / incertaine(s)` : ''}.</div>`;
  return '<div class="ut-align">Aucune UT directionnelle : range ou incertitude partout. Patience, ou trade de range assumé.</div>';
}
function renderUtStrip(sc) {
  const box = $(sc === 'a' ? 'aUtStrip' : 'pUtStrip'); if (!box) return;
  const src = sc === 'a' ? newUT : newPUT, ICON = { up: '▲', down: '▼', range: '↔', unsure: '?' };
  box.innerHTML = UTS.map(([k]) => {
    const u = src[k] || {}, n = (u.images || []).filter(r => r.data).length, notes = (u.images || []).filter(r => String(r.note || '').trim()).length;
    const blk = utBlk(sc, k), off = blk && blk.classList.contains('ut-off');
    return `<button type="button" class="ut-tile${u.trend ? ' t-' + u.trend : ''}${utHas(u) ? ' has' : ''}${off ? ' off' : ''}" data-utgo="${sc}:${k}" aria-label="Aller à ${k}"><span>${k}</span><b>${ICON[u.trend] || '·'}</b><i>${n ? n + '📷' : ''}${notes ? ' ✍️' : ''}</i></button>`;
  }).join('');
  const al = $(sc === 'a' ? 'aUtAlign' : 'pUtAlign');
  const vis = UTS.filter(([k]) => { const b = utBlk(sc, k); return !(b && b.classList.contains('ut-off')); });
  const seg = `<div class="ut-seg">${vis.map(([k]) => { const t = (src[k] || {}).trend || ''; return `<span class="t-${t || 'none'}"><i></i><small>${k}</small></span>`; }).join('')}</div>`;
  if (al) al.innerHTML = seg + utAlignHtml(src, sc === 'p' ? $('tDirection').value : $('aOppDir')?.value || '');
}
document.addEventListener('click', e => {
  const go = e.target.closest('[data-utgo]');
  if (go) {
    const [sc, k] = go.dataset.utgo.split(':'), blk = utBlk(sc, k);
    if (blk && blk.classList.contains('ut-off')) { utShowAll = true; applyUTFilter(); }
    if (blk) { blk.scrollIntoView({ behavior: 'smooth', block: 'start' }); blk.classList.add('flash'); setTimeout(() => blk.classList.remove('flash'), 900); }
    return;
  }
  const nt = e.target.closest('[data-utnote]') || e.target.closest('[data-utprev]');
  if (nt) {
    const [sc, k] = (nt.dataset.utnote || nt.dataset.utprev).split(':'), rows = (sc === 'a' ? newUT : newPUT)[k].images;
    if (utOpen.has(sc + ':' + k) && nt.dataset.utnote) {
      /* deuxième appui : on replie, les notes vides disparaissent */
      for (let i = rows.length - 1; i >= 0; i--) if (!rows[i].data && !String(rows[i].note || '').trim()) rows.splice(i, 1);
      utOpen.delete(sc + ':' + k);
      sc === 'a' ? renderUT(k) : renderPUT(k);
      return;
    }
    utOpen.add(sc + ':' + k);
    let target = rows.find(r => !r.data) || rows[rows.length - 1];
    if (!target) { target = { note: '' }; rows.push(target); }
    sc === 'a' ? renderUT(k) : renderPUT(k);
    const i = rows.indexOf(target), ta = utBlk(sc, k).querySelector(`textarea[data-i="${i}"]`);
    if (ta) { autoGrow(ta); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
    return;
  }
  const tg = e.target.closest('[data-uttagtog]');
  if (tg) { const box = document.querySelector(`[data-uttags="${tg.dataset.uttagtog}"]`); box.classList.toggle('hide'); tg.classList.toggle('on', !box.classList.contains('hide')); return; }
  const tag = e.target.closest('[data-uttag]');
  if (tag) {
    /* repère ajouté à la dernière note (ou nouvelle note) : lecture structurée en un geste, sans clavier */
    const [sc, k] = tag.closest('[data-uttags]').dataset.uttags.split(':'), rows = (sc === 'a' ? newUT : newPUT)[k].images;
    let r = rows[rows.length - 1];
    if (!r) { r = { note: '' }; rows.push(r); }
    const cur = String(r.note || '').trim(), t = tag.dataset.uttag;
    if (new RegExp('(^|· )' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '( ·|$)').test(cur)) { toast(`« ${t} » est déjà noté.`); return; }
    r.note = cur ? `${cur} · ${t}` : t;
    sc === 'a' ? (renderUT(k), markATabs()) : (renderPUT(k), markPTabs());
    const pv = utBlk(sc, k).querySelector('.ut-prev'); pv.classList.remove('flash'); void pv.offsetWidth; pv.classList.add('flash');
    tag.classList.add('on'); setTimeout(() => tag.classList.remove('on'), 400);
  }
});
document.addEventListener('click', e => {
  const b = e.target.closest('.trends [data-trend]');
  if (!b) return;
  const g = b.closest('.trends'), scope = g.dataset.trends, k = g.dataset.ut;
  const obj = (scope === 'a' ? newUT : newPUT)[k];
  obj.trend = obj.trend === b.dataset.trend ? '' : b.dataset.trend;
  syncTrends(scope);
  const blk = document.querySelector(scope === 'a' ? `.utblock[data-ut="${k}"]` : `.utblock[data-put="${k}"]`);
  if (blk) blk.classList.toggle('has', utHas(obj));
  if (scope === 'a') markATabs(); else markPTabs();
});

CTX.ana = { entry: () => num($('aOppEntry').value), lot: () => num($('aOppLot').value), dir: () => $('aOppDir').value, inst: () => $('aInstrument').value.trim(), raw: () => $('aOppEntry').value, hintEl: () => $('aCalcHint'), after: () => markATabs() };
const ANA_PAIRS = [
  { c: 'ana', p: 'aOppStop', m: 'aOppLoss', k: 'stop', last: null },
  { c: 'ana', p: 'aOppTarget', m: 'aOppGain', k: 'target', last: null }
];
PAIRS.push(...ANA_PAIRS);
ANA_PAIRS.forEach(pr => {
  const run = from => syncPairGeneric(pr.k, $(pr.p), $(pr.m), from, CTX[pr.c], false, false);
  $(pr.p).addEventListener('input', e => { if (e.isTrusted) { pr.last = 'p'; run('p'); } });
  $(pr.m).addEventListener('input', e => { if (e.isTrusted) { pr.last = 'm'; run('m'); } });
});
['aOppEntry', 'aOppLot', 'aInstrument'].forEach(id => $(id).addEventListener('input', () => refreshPairs('ana')));
$('aOppDir').addEventListener('change', () => { refreshPairs('ana'); renderUtStrip('a'); });
syncTrends('a');
syncTrends('p');

function secOf(m) {
  return /réponse|raison écrite|honnêteté|justification|contradiction|avantage/.test(m) ? 'test' : /relevé|pause|max positions|série|journée terminée/.test(m) ? 'state' : 'levels';
}
function fitDock() {
  const dk = [$('prepareStickyBar'), $('anaDock'), $('actDock'), $('execDock')].find(x => !x.classList.contains('hide'));
  document.documentElement.style.setProperty('--dockh', (dk ? dk.offsetHeight : 0) + 'px');
}
function syncDock() {
  const pos = curPage === 'prepare' && prepTab === 'pos', ex = curPage === 'exec' && !(typeof $ === 'function' && $('xSas') && !$('xSas').classList.contains('hide'));
  const ana = curPage === 'prepare' && prepTab === 'ana', act = curPage === 'activation';
  $('prepareStickyBar').classList.toggle('hide', !pos);
  $('anaDock').classList.toggle('hide', !ana);
  $('actDock').classList.toggle('hide', !act);
  $('execDock').classList.toggle('hide', !ex);
  document.body.classList.toggle('dock-on', pos || ana || act || ex);
  fitDock();
}
new ResizeObserver(fitDock).observe($('prepareStickyBar'));
/* le bandeau UT colle juste sous la barre d’onglets, quelle que soit sa hauteur */
['pTabs', 'aFormTabs'].forEach(id => { const el = $(id); if (el) new ResizeObserver(() => { const h = el.offsetHeight; if (h) document.documentElement.style.setProperty('--tabh', h + 'px'); }).observe(el); });
new ResizeObserver(fitDock).observe($('execDock'));
new ResizeObserver(fitDock).observe($('anaDock'));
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
    if (Number.isFinite(tp) && eq(x, tp)) note = 'sortie au TP';
    else if (eq(x, s0)) note = 'sortie au stop';
    else if (eq(x, e)) note = 'sortie à break even';
    else if (Number.isFinite(tp) && d * (x - tp) > 0) note = 'sortie au-delà du TP';
    else if (real > 0) note = Number.isFinite(tp) ? 'coupée en manuel avant le TP' : 'sortie manuelle en gain';
    else if (real > -1) note = 'coupée en manuel avant le stop';
    else note = 'perte au-delà du stop initial';
  }
  return { planned, real, note, d };
}
function rrChips(rr) {
  return [
    `<span class="mchip">🎯 R prévu (TP) <b>${Number.isFinite(rr.planned) ? rr.planned.toFixed(2) : '—'}</b></span>`,
    `<span class="mchip${Number.isFinite(rr.real) ? (rr.real > 0 ? ' m-ok' : rr.real < 0 ? ' m-bad' : '') : ''}">📐 R réalisé <b>${Number.isFinite(rr.real) ? sg(rr.real) : '—'}</b></span>`,
    rr.note ? `<span class="mchip${/manuel/.test(rr.note) ? ' m-warn' : ''}">✂️ ${esc(rr.note)}</span>` : ''
  ].join('');
}
/* le PnL saisi et les prix (entrée, stop, sortie) racontent-ils le même résultat ? Sinon l'un des deux est faux. */
function resultMismatch(t) {
  if (!isClosed(t) || Number(t.tAdds) > 0) return null;
  const rr = rrCalc({ dir: t.tDirection, entry: t.tEntryActual || t.snapshot?.fields?.tEntryPlan, stop: t.snapshot?.fields?.tStop || t.stopInit || t.tStop, target: '', exit: t.tExitActual });
  const r = rr.real, pnl = Number(t.close.pnl);
  if (!Number.isFinite(r) || !Number.isFinite(pnl)) return null;
  const bad = (pnl > 0 && r < -0.1) || (pnl < 0 && r > 0.1) || (pnl === 0 && Math.abs(r) > 0.3);
  return bad ? { r, pnl } : null;
}
function rReal(t) {
  if (!isClosed(t)) return null;
  if (!(Number(t.tAdds) > 0)) {
    const rr = rrCalc({ dir: t.tDirection, entry: t.tEntryActual || t.snapshot?.fields?.tEntryPlan, stop: t.snapshot?.fields?.tStop || t.stopInit || t.tStop, target: '', exit: t.tExitActual });
    if (Number.isFinite(rr.real)) return rr.real;
  }
  const den = riskAtEntry(t); /* risque réel à la 1re entrée (prix × lot × valeur du point), sinon le risque déclaré */
  return den > 0 ? Number(t.close.pnl) / den : Number(t.tRisk) > 0 ? Number(t.close.pnl) / Number(t.tRisk) : null;
}
