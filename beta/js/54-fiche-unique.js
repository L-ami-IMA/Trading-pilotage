/* ==========================================================================
   UNE SEULE FICHE QUI MÛRIT (24/12, son accord)
   Avant : deux formulaires presque jumeaux, « Analyse » et « Position », avec les mêmes tendances, le même scénario et les mêmes niveaux à deux endroits.
   Maintenant : Marché · Scénario · Trade · Confrontation, et « Garder » à tout moment.
   · Pas finie = une idée (enregistrée dans `analyses`, avec tout ce qui est écrit : a.f). Finie = une fiche, prête à partir (`trades`), reliée à son idée.
   · Étape Trade : « J'ai mes niveaux » ou « J'attends » (53-attentes.js). Une attente ne part jamais en ordre : c'est son choix, pas un blocage de plus.
   · Rouvrir une idée ramène à la première chose qui manque. Rien n'est redemandé.
   · Ouvrir une autre idée ne perd plus celle en cours : elle est gardée toute seule.
   Le chemin rapide (ordre sans fiche depuis le graphique) n'a pas changé.
   ========================================================================== */
/* ce qui se répond « maintenant » ne se garde pas d'un jour à l'autre : ton état, ta tête, ta franchise */
const FU_NOW = ['tDate', 'tActivation', 'tUrge', 'tProba', 'tConv', 'tHonest', 'tAnsMiss', 'tAnsQual', 'tAnsPlan', 'tAccept', 'tAcceptAmt', 'tAnaOk', 'tLotActual', 'tEntryActual', 'tExitActual', 'tAdds'];
const FU_FRESH = 36e5; /* gardée il y a moins d'une heure : « toujours vraie ? » ne se pose pas */
const fuLvK = o => [o.aOppDir, o.aOppEntry, o.aOppStop, o.aOppTarget].map(idS).join('|');
const fuWait = () => $('tKind').value === 'wait' && !$('tId').value;
/* le formulaire → l'idée (sans rien écrire) */
function fuRecord() {
  const g = k => idS($(k).value), o = analyses.find(a => a.id === linkedIds()[0]), old = o && !idTaken().has(o.id) ? o : null, at = new Date().toISOString(), wait = fuWait(), W = wait ? wtForm() : null;
  const lv = !wait && !!(g('tDirection') && g('tEntryPlan') && g('tStop')), scn = brParse(g('tAnticip'), ['main', 'alt', 'inv']), sig = sigReal(g('tConfirm')) ? g('tConfirm') : '';
  const r = { ...(old || {}), aDate: old?.aDate || now(), id: old ? old.id : crypto.randomUUID(), aName: g('tName'), aInstrument: g('tInstrument'), aUT: utLabel(newPUT), aType: 'Multi-UT', aBias: biasOf(newPUT), aReading: g('tContext'), aNote: old?.aNote || '',
    aScenario: brCompose({ ...scn, cond: sig }, ['main', 'alt', 'inv', 'cond'], scn.extra), aNextKind: wait ? 'wait' : lv ? 'opp' : '', aOppDir: g('tDirection'), aOppType: g('tEntryType'), aOppEntry: g('tEntryPlan'), aOppStop: g('tStop'), aOppTarget: g('tTarget'),
    aOppLot: g('tLotPlan'), aOppRisk: g('tRisk'), aOppLoss: g('tLoss'), aOppGain: g('tGain'), aOppCond: sig, aWaitWhat: g('tWaitWhat'), aWaitUntil: g('tWaitUntil'), aWaitScenario: g('tWaitScn'), aLnE: $('tLnE').value, aLnS: $('tLnS').value, aLnT: $('tLnT').value };
  r.f = Object.fromEntries(TF.filter(k => !FU_NOW.includes(k) && $(k).value !== '').map(k => [k, $(k).value]));
  silStamp(newPUT); r.uts = finalizeUT(newPUT); r.images = newT.map(i => ({ ...i })); r.created = old?.created || at; r.updated = at; r.link = old?.link || '';
  r.aState = old?.aState || (acts[0] && actAge() <= cfgN('fresh') ? { level: acts[0].level, urge: acts[0].urge } : null);
  r.updates = [...(old?.updates || []), { date: at, label: old ? 'Mise à jour' : 'Création', kind: r.aNextKind }];
  const same = old && old.watch && W && ['k', 'ut', 'did', 'p', 'at'].every(k => (old.watch[k] ?? '') === (W[k] ?? '')); r.watch = W; r.hit = same ? old.hit || null : null; delete r.end;
  /* niveaux changés : le compte de la lecture repart de maintenant ; celle d'avant, déjà jugée, reste comptée (55-lectures.js) */
  if (lv) { const keep = old && old.aNextKind === 'opp' && fuLvK(old) === fuLvK(r); r.lvAt = keep ? old.lvAt || old.updated || old.created : at; if (!keep && old && old.rd) { r.rdOld = [...(old.rdOld || []), old.rd]; delete r.rd; } }
  return r;
}
async function fuPut(r) { await dbPut('analyses', r); upsert(analyses, r); }
/* l'idée en cours laisse la place à une autre : gardée sans rien demander (elle a au moins un instrument), et c'est dit */
function fuPark() {
  if ($('tId').value || !ppDirty() || !idS($('tInstrument').value)) return false; const r = fuRecord();
  fuPut(r).then(() => { renderAll(); toast(`Ton idée ${r.aInstrument} en cours est gardée.`); }).catch(e => toast('Idée en cours pas gardée : ' + e.message, true)); return true;
}
/* une fiche déjà enregistrée, modifiée à la main et pas enregistrée : on le dit avant de la quitter (elle n'a pas de brouillon) */
const FU_TYPED = ['tInstrument', 'tDirection', 'tMode', 'tEntryPlan', 'tStop', 'tTarget', 'tContext', 'tAnticip', 'tReason', 'tConfirm', 'tEntryType', 'tName'];
let fuAskAt = 0;
function fuFree(id) {
  const cur = $('tId').value; if (cur && cur !== id && EDT && EDT.id === cur && FU_TYPED.some(k => EDT.v[k] !== $(k).value) && Date.now() - fuAskAt > 6000) { fuAskAt = Date.now(); ordVib(20); toast('Ta fiche modifiée n’est pas enregistrée. Touche encore pour la laisser.', true); return false; }
  fuAskAt = 0; if (!cur) fuPark(); return true;
}
let fuBusy = false;
async function fuKeep() {
  if (fuBusy) return; if (!idS($('tInstrument').value)) { toast('Choisis d’abord l’instrument.', true); prepGoto('instrument'); return; }
  fuBusy = true; ordVib(12); const r = fuRecord();
  try { await fuPut(r); clearT(); renderAll(); goHomeTo(r.id); toast(r.watch ? `Gardée. Je surveille : ${wtTxt(r.watch)}.` : r.aNextKind === 'wait' ? 'Gardée : tu attends.' : 'Gardée dans tes idées.'); wtTick(); }
  catch (e) { toast('Idée pas gardée : ' + e.message, true); } finally { fuBusy = false; }
}
/* la première chose qui manque, dans l'ordre du parcours */
function fuFirst() {
  const v = k => idS($(k).value); if (fuWait()) return 'levels'; if (!v('tInstrument')) return 'uts'; if (!v('tEntryType') || !v('tAnticip') || v('tReason').length < RAISON_MIN) return 'read';
  return !v('tDirection') || !v('tEntryPlan') || !v('tStop') || !(v('tTarget') || isTrailPlan()) || !v('tMode') || !v('tLotPlan') ? 'levels' : 'test';
}
/* ---------- rouvrir une idée (depuis l'Accueil, le graphique, le Journal ou la porte d'entrée) ---------- */
function positionFromAnalysis(id, merge, step) {
  const a = analyses.find(x => x.id === id); if (!a) return;
  if (!merge && !$('tId').value && ppDirty()) { if (linkedIds()[0] === id) { go('prepare'); prepShow(); setPTab(step || fuFirst(), true); return; } }
  if (!merge) { if (!fuFree()) return; clearT(); }
  /* fusion : on ne remplace jamais ce que tu as déjà saisi */
  const set = (k, v) => { if (v && !(merge && $(k).value.trim())) $(k).value = v; }, wait = a.aNextKind === 'wait' && !a.hit;
  set('tInstrument', a.aInstrument); set('tDirection', a.aOppDir); set('tEntryType', a.aOppType); set('tName', a.aName);
  set('tEntryPlan', a.aOppEntry); set('tStop', a.aOppStop); set('tTarget', a.aOppTarget); set('tLnE', a.aLnE); set('tLnS', a.aLnS); set('tLnT', a.aLnT);
  set('tLotPlan', a.aOppLot); set('tRisk', a.aOppRisk); set('tLoss', a.aOppLoss); set('tGain', a.aOppGain);
  set('tWaitWhat', a.aWaitWhat); set('tWaitUntil', a.aWaitUntil); set('tWaitScn', a.aWaitScenario);
  if (utOpen) [...utOpen].forEach(x => x.startsWith('p:') && utOpen.delete(x));
  if (!merge) newPUT = cloneUT(null);
  UTS.forEach(([k]) => { const x = (a.uts || {})[k]; if (merge && utHas(newPUT[k])) return; newPUT[k].images = rowsOf(x).filter(rowFilled).map(r => ({ ...r })); newPUT[k].trend = (x && x.trend) || ''; });
  const im = (a.images || []).map(i => ({ ...i, phase: i.phase || 'before' })); newT = merge ? [...newT, ...im] : im; renderUploadPreview('tPreview', newT, ['before', 'during', 'after']);
  if (!$('tEntryType').value && sigReal(a.aOppCond || brParse(a.aScenario, ['cond']).cond)) $('tEntryType').value = 'Confirmation'; /* l'analyse pose une condition : tu entres après un signal */
  /* le scénario de l'analyse arrive branche par branche ; « Je n’entre que si » devient le signal attendu */
  const scn = brParse(a.aScenario, ['main', 'alt', 'inv', 'cond']);
  set('tContext', a.aReading); set('tAnticip', brCompose(scn, ['main', 'alt', 'inv'], scn.extra)); set('tConfirm', a.aOppCond || scn.cond);
  if (a.f && !merge) Object.entries(a.f).forEach(([k, v]) => { if (TF.includes(k) && $(k)) $(k).value = v; }); /* tout le reste, tel qu'il l'avait laissé */
  if (a.f && merge) Object.entries(a.f).forEach(([k, v]) => { if (TF.includes(k) && $(k)) set(k, v); });
  $('tKind').value = wait ? 'wait' : ''; $('tWatch').value = wait && a.watch ? JSON.stringify(a.watch) : '';
  lotAuto.tLotPlan = NaN; renderAllPUT();
  [...$('tLinks').options].forEach(o => { if (o.value === a.id) o.selected = true; else if (!merge) o.selected = false; });
  if (a.hit) $('tAnaOk').value = `${a.id}|ok|${new Date(a.hit.at).toISOString()}`; /* l'appli l'a vu arriver : pas la peine de demander */
  else if (!wait && Date.now() - paTs(a) < FU_FRESH && paState(a)[0] !== 'bad') $('tAnaOk').value = `${a.id}|ok|${a.updated || a.created}|auto`;
  saveDraftT(); syncSeg(); go('prepare'); prepShow();
  const ask = !anaAns(a.id) && !(wait && a.watch) || sitLive(sitsNow({})).length > 0; /* une question à lui poser : elle est en tête de l'étape Marché */
  setTimeout(() => setPTab(step || (ask ? 'state' : fuFirst()), true), 80);
  updatePrepareStatus();
}
function aEdit(a) { if (a) positionFromAnalysis(a.id); }
/* idée dépassée par le prix : la lecture reste, les niveaux se refont */
function fuRedo(id) {
  ['tEntryPlan', 'tStop', 'tTarget', 'tLnE', 'tLnS', 'tLnT', 'tLoss', 'tGain', 'tLotPlan', 'tFx', 'tProba'].forEach(k => { $(k).value = ''; }); lotAuto.tLotPlan = NaN; resetPairs('pos');
  $('tAnaOk').value = `${id}|chg|${new Date().toISOString()}`; updatePrepareStatus(); saveDraftT(); toast('Niveaux effacés. Relis tes tendances, puis repose-les.');
}

/* ---------- étape Trade : « J'ai mes niveaux » ou « J'attends » ---------- */
function fuKind() {
  const w = fuWait(), pn = $('prepPos').querySelector('[data-pp=levels]'); if (!pn) return; pn.classList.toggle('wait', w); $('fuWait').classList.toggle('hide', !w); $('fuKindBox').classList.toggle('hide', !!$('tId').value);
  $('fuKindBox').querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === $('tKind').value)); if (!w) return;
  const W = wtForm(), can = typeof ctReady === 'function' && ctReady(), g = W && wtGeo(W);
  setHtml($('fuWatch'), W ? `<div class="fu-w">${hmIc('wait')}<span><b>${esc(wtTxt({ ...W, geo: null, p: wtAt(W, Date.now()) }))}</b><small>${g ? esc(wtLn(g).replace(/^./, c => c.toUpperCase())) + '. ' : ''}Je regarde, et je te dis quand c’est arrivé.</small></span><button type="button" data-fu="watch">Changer</button><button type="button" class="x" data-fu="unwatch" aria-label="Ne plus surveiller">${cvIc('x')}</button></div>`
    : can ? `<button type="button" class="place-btn" data-fu="watch">Surveiller une ligne ou un prix<small>L’appli te dit quand le prix y arrive</small></button>` : '');
  $('fuWaitH').textContent = W ? 'facultatif' : ''; if (idS($('tWaitUntil').value) || idS($('tWaitScn').value)) $('fuWaitMore').open = true;
}
$('fuWait').addEventListener('click', e => { const b = e.target.closest('[data-fu]'); if (!b) return; ordVib(8); if (b.dataset.fu === 'watch') { wtStart(); return; } $('tWatch').value = ''; fuKind(); updatePrepareStatus(); saveDraftT(); });
$('tKind').addEventListener('change', () => { fuKind(); updatePrepareStatus(); });
$('ppKeep').onclick = fuKeep;

/* un brouillon de l'ancien formulaire « Analyse » : rangé dans les idées, une fois */
async function fuOldDraft() {
  const d = await dbGet('meta', 'draftA'); if (!d) return; h3Mig(d);
  if (d.aInstrument || d.aReading || d.aScenario || d.aNote || (d.imgsA || []).length || Object.values(d.uts || {}).some(v => (v || []).length)) {
    const now = new Date().toISOString(), u = emptyUT(); UTS.forEach(([k]) => { u[k].trend = (d.trends || {})[k] || ''; u[k].images = ((d.uts || {})[k] || []).map(n => n && typeof n === 'object' ? n : { note: n || '' }); });
    const r = { ...Object.fromEntries(AF.map(k => [k, d[k] || ''])), id: crypto.randomUUID(), uts: finalizeUT(u), images: d.imgsA || [], created: now, updated: now, link: '', aState: null, updates: [{ date: now, label: 'Création', kind: d.aNextKind || '' }] }; r.aUT = utLabel(u); r.aBias = biasOf(u);
    await fuPut(r); renderAll(); toast('Ton brouillon d’analyse est rangé dans tes idées.');
  }
  await dbDel('meta', 'draftA').catch(() => { });
}
