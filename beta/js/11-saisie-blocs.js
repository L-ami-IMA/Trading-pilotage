/* ==========================================================================
   18. GLISSÉ DU POUCE : sous-onglet d'abord, onglet du bas ensuite
   ========================================================================== */
const SCREENS = [ /* Exécutée hors du balayage : on n'y arrive pas par un glissé accidentel */
  { page: 'prepare', tab: 'ana' },
  { page: 'prepare', tab: 'pos' },
  { page: 'home' },
  { page: 'journal' },
  { page: 'analyses' },
  { page: 'evolution', etab: 'week' },
  { page: 'evolution', etab: 'disc' },
  { page: 'evolution', etab: 'stats' },
  { page: 'evolution', etab: 'mind' }
];
function curScreen() {
  if (curPage === 'prepare') return SCREENS.findIndex(x => x.page === 'prepare' && x.tab === prepTab); /* calculé, jamais en dur : la liste peut changer */
  if (curPage === 'evolution') { const k = $('eTabs').querySelector('.on')?.dataset.etab || 'week'; return SCREENS.findIndex(x => x.etab === k); }
  return SCREENS.findIndex(x => x.page === curPage);
}
/* ce qui bouge sous le doigt : le sous-écran si on reste sur la même page, sinon la page entière */
function swipePart(page) {
  if (page === 'evolution') return $('evolution').querySelector('.epanel.on');
  if (page === 'prepare') return $(prepTab === 'ana' ? 'prepAna' : 'prepPos');
  return null;
}
function swipeTarget(n) {
  const sc = SCREENS[n], pg = document.querySelector('.page.active');
  return (sc && sc.page === curPage && swipePart(curPage)) || pg;
}
function gotoScreen(i, dir) {
  const sc = SCREENS[i], same = sc.page === curPage;
  if (!same) go(sc.page);
  if (sc.tab) setPrepTab(sc.tab);
  if (sc.etab) setETab(sc.etab);
  const el = (same && swipePart(sc.page)) || $(sc.page);
  el.classList.remove('slide-l', 'slide-r');
  void el.offsetWidth;
  el.classList.add(dir > 0 ? 'slide-l' : 'slide-r');
}
/* zone qui défile horizontalement sous le doigt (barre d'onglets, puces, carrousel) : renvoyée, plus bloquante */
function hScrollable(el) {
  for (; el && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 2 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX)) return el;
  }
  return null;
}
let swX = 0, swY = 0, swT = 0, swEl = null, swOK = false, swDrag = false, swSc = null, swSc0 = 0;
/* le geste a-t-il fait défiler la zone sous le doigt ? si oui, c'était pour elle ; sinon, il change d'écran */
const swScrolled = () => !!swSc && Math.abs(swSc.scrollLeft - swSc0) > 2;
function swipeAllowed(el, x) {
  if (x < 24 || x > innerWidth - 24) return false;
  const f = el.closest('input, textarea, select');
  if (f && (f.type === 'range' || f === document.activeElement)) return false;
  if (el.closest('canvas, .lb, .ie, .sess, nav, [data-noswipe]')) return false;
  if (!$('tDetail').classList.contains('hide') || !$('aDetail').classList.contains('hide')) return false;
  return curScreen() >= 0;
}
let swPg = null; /* élément réellement déplacé pendant le glissé */
function resetDrag(animate) {
  const pg = swPg || document.querySelector('.page.active');
  swPg = null;
  if (!pg) return;
  pg.style.transition = animate ? 'transform .15s ease-out, opacity .15s ease-out' : 'none';
  pg.style.transform = '';
  pg.style.opacity = '';
  setTimeout(() => { pg.style.transition = ''; }, 170);
}
document.addEventListener('touchstart', e => {
  swDrag = false;
  if (e.touches.length !== 1) { swEl = null; return; }
  const t = e.touches[0];
  swX = t.clientX; swY = t.clientY; swT = Date.now(); swEl = e.target;
  swOK = swipeAllowed(swEl, swX);
  swSc = swOK ? hScrollable(swEl) : null; swSc0 = swSc ? swSc.scrollLeft : 0;
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!swEl || !swOK) return;
  const t = e.touches[0], dx = t.clientX - swX, dy = t.clientY - swY;
  if (swScrolled()) { if (swDrag) resetDrag(true); swOK = false; return; }
  if (!swDrag) {
    if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.5) swDrag = true; else return;
  }
  if (swSc) return; /* sur une zone défilante, pas d'aperçu : on attend de savoir si elle a bougé */
  const n = curScreen() + (dx < 0 ? 1 : -1);
  const pg = swipeTarget(n);
  if (!pg) return;
  if (swPg && swPg !== pg) { swPg.style.transform = ''; swPg.style.opacity = ''; }
  swPg = pg;
  const k = n < 0 || n >= SCREENS.length ? 0.12 : 0.4;
  pg.style.transition = 'none';
  pg.style.transform = `translateX(${dx * k}px)`;
  pg.style.opacity = String(1 - Math.min(Math.abs(dx) / 500, 0.35));
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!swEl) return;
  const t = e.changedTouches[0], dx = t.clientX - swX, dy = t.clientY - swY, dur = Date.now() - swT;
  const ok = swOK && !swScrolled(), dragged = swDrag;
  swEl = null; swDrag = false; swSc = null;
  if (!ok) { if (dragged) resetDrag(true); return; }
  const far = Math.abs(dx) >= 56 || (Math.abs(dx) >= 36 && dur < 250);
  const n = curScreen() + (dx < 0 ? 1 : -1);
  if (!far || Math.abs(dx) < Math.abs(dy) * 1.5 || dur > 900 || n < 0 || n >= SCREENS.length || String(getSelection()).length) {
    if (dragged) resetDrag(true);
    return;
  }
  resetDrag(false);
  gotoScreen(n, dx < 0 ? 1 : -1);
}, { passive: true });
document.addEventListener('touchcancel', () => { if (swDrag) resetDrag(true); swEl = null; swDrag = false; }, { passive: true });

/* ==========================================================================
   19. ANALYSE → OPPORTUNITÉ / ATTENTE → POSITIONS RATTACHÉES
   ========================================================================== */
function syncNext() {
  const k = $('aNextKind').value;
  $('aOpp').classList.toggle('hide', k !== 'opp');
  $('aWait').classList.toggle('hide', k !== 'wait');
}
$('aNextKind').addEventListener('change', syncNext);

const posOf = a => trades.filter(t => (t.links || []).includes(a.id));
function nextHtml(a) {
  const dir = a.aOppDir === 'Achat' ? '▲ Achat' : a.aOppDir === 'Vente' ? '▼ Vente' : '';
  let box = '';
  if (a.aNextKind === 'opp') {
    const rr = rrCalc({ dir: a.aOppDir, entry: a.aOppEntry, stop: a.aOppStop, target: a.aOppTarget });
    const lad = planRuler({ d: sgn(a.aOppDir), e: num(a.aOppEntry), sl: num(a.aOppStop), tp: num(a.aOppTarget) });
    box = `<div class="callout ok" style="margin-top:0"><span>🟢</span><div><b>Opportunité proche</b> ${dirPill(a.aOppDir)} ${a.aOppType ? `<span class="badge">${esc(a.aOppType)}</span>` : ''}</div></div>
      ${lad ? `<div style="margin-top:10px">${lad}</div>` : ''}
      <div class="mtiles">${[['Ratio', Number.isFinite(rr.planned) ? frN(rr.planned, 2) + ' R' : '', 'au TP', ''], ['Lot', a.aOppLot, '', ''], ['Risque max', a.aOppRisk, '', ''], ['Perte au stop', a.aOppLoss, '', 'bad'], ['Gain visé', a.aOppGain, '', 'ok']].filter(x => String(x[1] || '').trim()).map(([l, v, sub, tn]) => mtile(l, esc(v), sub, tn)).join('')}</div>
      ${richText(a.aOppCond) ? `<div class="rblock" style="margin-top:14px"><small>🔑 Condition de déclenchement</small><div class="rtext">${richText(a.aOppCond)}</div></div>` : ''}
      <div class="actions"><button type="button" id="aToPos" class="btn-green">＋ Préparer une position depuis cette analyse</button></div>`;
  } else if (a.aNextKind === 'wait') {
    const co = (cls, ic, l, v) => richText(v) ? `<div class="callout ${cls}"><span>${ic}</span><div><b>${l}</b><div class="rtext" style="font-size:14.5px">${richText(v)}</div></div></div>` : '';
    box = `<div class="callout warn" style="margin-top:0"><span>🟠</span><div><b>Attente / lecture incomplète</b></div></div>
      ${co('', '❓', 'Ce que j’attends / ce que je ne comprends pas', a.aWaitWhat)}
      ${co('', '⏳', 'Jusqu’où j’attends', a.aWaitUntil)}
      ${co('ok', '💡', 'Scénario qui lèverait le doute', a.aWaitScenario)}
      <div class="actions"><button type="button" id="aUpd" class="secondary">Mettre à jour l’analyse</button></div>`;
  } else {
    box = `<div class="empty">Aucune suite définie : opportunité ou attente ?</div><div class="actions"><button type="button" id="aUpd" class="secondary">Mettre à jour l’analyse</button></div>`;
  }
  const ps = posOf(a);
  const posHtml = `<div class="rsub">Positions issues de cette analyse (${ps.length})</div>` + (ps.length ? ps.map(t => `
    <div class="item ${itemCls(t)}" tabindex="0" role="button" data-pos="${t.id}">
      <div class="row" style="margin-top:0;justify-content:space-between"><b>${esc(t.tInstrument || 'Sans instrument')} · ${dirHtml(t)}</b>${statusBadge(t)}</div>
      <small>${esc(fmtWhen(t.tDate))}</small>
    </div>`).join('') : '<div class="empty">Aucune position rattachée pour l’instant.</div>');
  const ups = (a.updates || []);
  const upHtml = ups.length > 1 ? `<details class="dt"><summary>Mises à jour (${ups.length})</summary>${ups.slice().reverse().map(u => `<small>${new Date(u.date).toLocaleString('fr-FR')} · ${esc(u.label)}${u.kind === 'opp' ? ' · 🟢 opportunité' : u.kind === 'wait' ? ' · 🟠 attente' : ''}</small>`).join('')}</details>` : '';
  return box + posHtml + upHtml;
}
function positionFromAnalysis(id, merge) {
  const a = analyses.find(x => x.id === id);
  if (!a) return;
  if (!merge) clearT();
  /* fusion : on ne remplace jamais ce que tu as déjà saisi */
  const set = (k, v) => { if (v && !(merge && $(k).value.trim())) $(k).value = v; };
  set('tInstrument', a.aInstrument); set('tDirection', a.aOppDir); set('tEntryType', a.aOppType);
  set('tEntryPlan', a.aOppEntry); set('tStop', a.aOppStop); set('tTarget', a.aOppTarget); set('tLnE', a.aLnE); set('tLnS', a.aLnS); set('tLnT', a.aLnT);
  set('tLotPlan', a.aOppLot); set('tRisk', a.aOppRisk); set('tLoss', a.aOppLoss); set('tGain', a.aOppGain);
  if (utOpen) [...utOpen].forEach(x => x.startsWith('p:') && utOpen.delete(x));
  if (!merge) newPUT = cloneUT(null);
  UTS.forEach(([k]) => { const x = (a.uts || {})[k]; if (merge && utHas(newPUT[k])) return; newPUT[k].images = rowsOf(x).filter(rowFilled).map(r => ({ ...r })); newPUT[k].trend = (x && x.trend) || ''; });
  newT = merge ? [...newT, ...(a.images || []).map(i => ({ ...i, phase: 'before' }))] : (a.images || []).map(i => ({ ...i, phase: 'before' }));
  renderUploadPreview('tPreview', newT);
  renderAllPUT();
  if (!$('tEntryType').value && sigReal(a.aOppCond || brParse(a.aScenario, ['cond']).cond)) $('tEntryType').value = 'Confirmation'; /* l'analyse pose une condition : tu entres après un signal */
  /* le scénario de l'analyse arrive branche par branche ; « Je n’entre que si » devient le signal attendu */
  const scn = brParse(a.aScenario, ['main', 'alt', 'inv', 'cond']);
  set('tContext', a.aReading); set('tAnticip', brCompose(scn, ['main', 'alt', 'inv'], scn.extra)); set('tConfirm', a.aOppCond || scn.cond);
  [...$('tLinks').options].forEach(o => { if (o.value === a.id) o.selected = true; else if (!merge) o.selected = false; });
  saveDraftT();
  go('prepare');
  setPrepTab('pos');
  /* l’état passe avant le graphique : sans relevé frais, on commence par 🫀 État */
  setTimeout(() => setPTab(actAge() > cfgN('fresh') && sitsNow({}).length ? 'state' : 'levels', true), 80);
  updatePrepareStatus();
  toast(`Analyse importée : ${anaTitle(a)}. Vérifie qu’elle est toujours vraie, puis complète.`);
}

/* ==========================================================================
   20. POSITION DÉJÀ EXÉCUTÉE (saisie rapide, non préparée)
   ========================================================================== */
var newX = [];
function clearExec() {
  ['xInstrument', 'xLot', 'xEntry', 'xStop', 'xTarget', 'xExit', 'xPnl', 'xNote', 'xDir', 'xMode', 'xState', 'xLoss', 'xGain', 'xLatent', 'xPeak', 'xSecure', 'xHonest', 'xEmo', 'xAdds', 'xPrep', 'xProba', 'xFx', 'xPrEntry', 'xPrFlow', 'xPrSecure', 'xPrExit', 'xPrRisk', 'xAddType', 'xEntryFirst'].forEach(k => $(k).value = '');
  $('xDate').value = now();
  if ($('xAddBox')) $('xAddBox').classList.add('hide');
  newX.length = 0;
  $('xPreview').innerHTML = '';
  document.querySelectorAll('#xSelf .on, #xSelfG .on').forEach(b => b.classList.remove('on'));
  $('xLatentBox').classList.add('hide');
  $('xLatentMsg').innerHTML = '';
  $('xPreviewCount').textContent = '';
  resetPairs('exec');
  fxSync('x');
  if (window.__emReady) emMount('x', {}, emCtxX);
  xHints();
  $('xStatus').value = 'open'; $('xRedo').value = ''; /* le cas le plus fréquent : je viens d'entrer, la position vit */
  $('xNowState').value = ''; $('xStopNow').value = ''; $('xUrgeMsg').innerHTML = ''; $('xUrge').querySelectorAll('.on').forEach(b => b.classList.remove('on'));
  if (typeof xTense === 'function') xTense();
  $('xExitAt').value = ''; xLinks = []; xAnaPick = false; ctXPos = null;
  setXTab('s1');
  markXTabs();
  syncSeg();
  renderXAna();
}
function newExecuted() {
  setTimeout(() => pgridSync($('prepExec') || document), 50);
  clearExec();
  go('exec');
}
$('xInstChips').onclick = e => {
  const b = e.target.closest('[data-v]');
  if (b) { $('xInstrument').value = b.dataset.v; $('xInstrument').dispatchEvent(new Event('input', { bubbles: true })); }
};
async function saveExecuted() {
  const v = id => xOpen() && ['xPnl', 'xExit', 'xEmo', 'xRedo'].includes(id) ? '' : $(id).value.trim();
  if (!v('xInstrument') || !v('xDir') || !v('xEntry') || !v('xLot')) { toast('Instrument, direction, entrée et lot sont requis.', true); return; }
  /* la saisie hors app ne doit pas devenir la sortie sans friction */
  if (!v('xPrep')) { toast('Dis honnêtement comment tu es entré : c’est le prix d’une entrée hors app.', true); setXTab('ctx', true); return; }
  if (Number(v('xAdds')) > 0 && !v('xAddType')) { toast('Indique le type de renfort : c’est ce qui décide s’il était dans les règles.', true); return; }
  if (v('xPnl') === '' && !v('xLoss') && !v('xStop')) { toast('Position ouverte sans stop ni perte au stop : ton exposition est inconnue. Renseigne au moins l’un des deux.', true); setXTab('pos', true); return; }
  const nowIso = new Date().toISOString();
  const execAt = v('xDate') ? new Date(v('xDate')).toISOString() : nowIso;
  /* dates cohérentes : jamais d'heure de sortie inventée (une sortie = entrée fausserait durée, style et jour du résultat) */
  { const eTs = toTs(execAt), xTs = v('xExitAt') ? new Date(v('xExitAt')).getTime() : NaN, soon = Date.now() + 5 * 6e4, closedX = v('xPnl') !== '';
    if (eTs > soon) { toast('Heure d’entrée dans le futur : vérifie la date.', true); setXTab('pos', true); $('xDate').focus(); return; }
    if (closedX && Number.isFinite(xTs) && xTs < eTs) { toast('Heure de sortie avant l’heure d’entrée : vérifie les deux.', true); setXTab('res', true); $('xExitAt').focus(); return; }
    if (closedX && Number.isFinite(xTs) && xTs > soon) { toast('Heure de sortie dans le futur : vérifie la date.', true); setXTab('res', true); $('xExitAt').focus(); return; }
    if (closedX && !Number.isFinite(xTs) && Date.now() - eTs > 36e5) { toast('Position clôturée, entrée il y a plus d’une heure : indique l’heure de sortie, même approximative. Sans elle, durée, style et jour du résultat seraient faux.', true); setXTab('res', true); $('xExitAt').focus(); return; } }
  const e = num(v('xEntry')), st = num(v('xStop')), lot = num(v('xLot')), pv = pvMap()[v('xInstrument').toUpperCase()];
  const rec = {};
  TF.forEach(k => rec[k] = '');
  Object.assign(rec, {
    id: crypto.randomUUID(), source: 'retro',
    tDate: v('xDate') || now(), tInstrument: v('xInstrument'), tDirection: v('xDir'), tMode: v('xMode'),
    tEntryActual: v('xEntry'), tLotActual: v('xLot'), tStop: v('xStop'), tTarget: v('xTarget'), tExitActual: v('xExit'),
    tReason: v('xNote'), tExecAt: execAt,
    tLoss: v('xLoss'), tGain: v('xGain'), tLatent: v('xLatent'), tPeak: v('xPeak'), tSecure: v('xSecure'), tHonest: v('xHonest'),
    tSelf: [...$('xSelf').querySelectorAll('.on')].map(b => b.dataset.self),
    tSelfG: [...$('xSelfG').querySelectorAll('.on')].map(b => b.dataset.selfg),
    tPrep: v('xPrep'),
    tProba: v('xProba'), tFx: v('xFx'),
    tAdds: v('xAdds'),
    tAddType: Number(v('xAdds')) > 0 ? v('xAddType') : '',
    tEntryFirst: Number(v('xAdds')) > 0 ? v('xEntryFirst') : '',
    tRisk: v('xLoss') || (pv && Number.isFinite(e) && Number.isFinite(st) ? (Math.abs(e - st) * lot * pv).toFixed(2) : '')
  });
  const sm = STATE_LU()[v('xState')];
  if (sm) { rec.tActivation = String(sm[0]); rec.tUrge = String(sm[1]); rec.tState = v('xState'); }
  rec.hot = hotSnap(rec);
  rec.sits = sitsAt(toTs(rec.tExecAt) || Date.now(), { retro: true, risk: riskAtEntry(rec), excludeId: rec.id, instr: rec.tInstrument || '', pol: fxPolN(rec.tFx) > 0, now: true });
  Object.assign(rec, {
    noMiss: false, quality: false, plan: false, images: newX.slice(), links: xLinks.slice(),
    events: [{ date: nowIso, label: 'Saisie après exécution (hors app)' }],
    close: v('xPnl') !== '' ? { pnl: v('xPnl'), plan: '', redo: v('xRedo'), emo: v('xEmo'), pride: { entry: v('xPrEntry'), flow: v('xPrFlow'), secure: v('xPrSecure'), exit: v('xPrExit'), risk: v('xPrRisk') } } : {},
    exitm: emStamp({ ...((EMS.x && EMS.x.st) || {}) }),
    tExitAt: v('xPnl') !== '' && v('xExitAt') ? new Date(v('xExitAt')).toISOString() : '',
    created: nowIso, updated: nowIso, closedAt: v('xPnl') !== '' ? (v('xExitAt') ? new Date(v('xExitAt')).toISOString() : nowIso) : '', closedApprox: v('xPnl') !== '' && !v('xExitAt'), stopInit: v('xStop')
  });
  if (ctXPos) {
    const p = ctPositions().find(x => x.id === ctXPos);
    if (p) { rec.ct = ctSummary(p); rec.events.push({ date: nowIso, label: `🔗 Créée depuis cTrader (position ${p.id}) · trade non préparé` }); if (p.closed) ctHowApply(rec, p); }
  }
  rec.snapshot = await makeSnapshot(rec, false);
  const xBr = execBreaches(rec, toTs(rec.tExecAt) || Date.now(), false), xBp = breachPatch(xBr, nowIso);
  if (xBp.execBreach) rec.execBreach = xBp.execBreach;
  rec.events.push(...(xBp.events || []));
  const isOpen = v('xPnl') === '';
  const nowS = isOpen ? LV_STATES.find(x => x[0] === $('xNowState').value) : null, urges = isOpen ? [...$('xUrge').querySelectorAll('.on')].map(b => URGES.find(u => u[0] === b.dataset.urge)).filter(Boolean) : [];
  if (isOpen && ['be', 'lock'].includes(rec.tSecure)) {
    const r = secureStopPatch(rec, rec.tSecure, rec.tSecure === 'lock' ? $('xStopNow').value : null);
    if (r.err) { toast(r.err, true); setXTab('mgmt', true); return; }
    Object.assign(rec, r.patch); rec.events.push({ date: nowIso, label: r.label });
  } else if (isOpen && rec.tSecure === 'lock') { toast('Indique le prix de ton stop en gain.', true); setXTab('mgmt', true); return; }
  if (nowS) rec.events.push({ date: nowIso, label: `État pendant la position : ${nowS[1]}` });
  if (urges.length) { rec.tUrges = urges.map(u => ({ at: nowIso, k: u[0] })); urges.forEach(u => rec.events.push({ date: nowIso, label: `Envie : ${u[1]}` })); }
  try {
    await dbPut('trades', rec);
    upsert(trades, rec);
    if (nowS) await quickAct(nowS[2], nowS[3]);
    clearExec();
    renderAll();
    const wk = trades.filter(t => t.source === 'retro' && toTs(t.tExecAt || t.tDate) >= Date.now() - 7 * 864e5), wkD = wk.filter(isClosed);
    const avg = wkD.length ? wkD.reduce((a, t) => a + (Number(t.close.pnl) || 0), 0) / wkD.length : NaN;
    { const r = prepRate(); toast(`Écart enregistré honnêtement : ton journal reste vrai. ${wk.length === 1 ? '1ʳᵉ' : wk.length + 'ᵉ'} position hors app sur 7 jours${Number.isFinite(avg) ? ` · résultat moyen ${sg(avg)}` : ''} · préparées : ${r.prep}/${r.n}.${isOpen ? ' Elle est ici, à suivre en direct.' : ''}`, wk.length >= 3); }
    goHomeTo(rec.id);
  } catch (err) { toast('Erreur sauvegarde position : ' + err.message, true); }
}
$('xSave').onclick = saveExecuted;
$('xAdds').addEventListener('input', () => $('xAddBox').classList.toggle('hide', !(Number($('xAdds').value) > 0)));
document.querySelectorAll('[data-xsave]').forEach(b => { b.onclick = saveExecuted; });
$('xClear').onclick = clearExec;
/* « clearExec(); » : appel de démarrage, déplacé dans 99-demarrage.js */

/* ==========================================================================
   21. FLUIDITÉ : puces, phrases de départ, brouillon d'analyse
   ========================================================================== */
$('aInstChips').onclick = e => {
  const b = e.target.closest('[data-v]');
  if (b) { $('aInstrument').value = b.dataset.v; $('aInstrument').dispatchEvent(new Event('input', { bubbles: true })); syncSeg(); }
};
$('xInstChips').addEventListener('click', syncSeg);
$('aInstrument').addEventListener('input', syncSeg);
$('xInstrument').addEventListener('input', syncSeg);
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fill-to]');
  if (f) {
    const el = $(f.dataset.fillTo);
    el.value = f.dataset.val;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    [...f.parentNode.children].forEach(x => x.classList.toggle('on', x === f));
    return;
  }
  const t = e.target.closest('[data-starter-to]');
  if (t) {
    const el = $(t.dataset.starterTo);
    el.value += (el.value && !el.value.endsWith('\n') ? '\n' : '') + t.dataset.text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }
});
var aDraftT;
const saveDraftA = () => {
  if ($('aId').value) return;
  clearTimeout(aDraftT);
  aDraftT = setTimeout(() => {
    if (!db) return;
    const d = { id: 'draftA' };
    AF.forEach(k => d[k] = $(k).value);
    d.uts = Object.fromEntries(UTS.map(([k]) => [k, newUT[k].images.map(r => ({ ...r }))]));
    d.imgsA = newA.map(r => ({ ...r }));
    d.trends = Object.fromEntries(UTS.map(([k]) => [k, newUT[k].trend]));
    dbPut('meta', d).catch(() => {});
  }, 600);
};
$('prepAna').addEventListener('input', saveDraftA);
$('prepAna').addEventListener('change', saveDraftA);
async function restoreDraftA() {
  const d = await dbGet('meta', 'draftA');
  if (d && h3Mig(d)) dbPut('meta', d).catch(() => {});
  if (!d || !(d.aInstrument || d.aReading || d.aScenario || d.aNote || (d.imgsA || []).length || Object.values(d.uts || {}).some(v => Array.isArray(v) ? v.some(r => r && (typeof r === 'object' ? r.data || r.note : r)) : !!v))) return;
  AF.forEach(k => $(k).value = d[k] ?? '');
  if (d.trends) UTS.forEach(([k]) => { newUT[k].trend = d.trends[k] || ''; });
  if (d.uts) UTS.forEach(([k]) => { const v = d.uts[k]; newUT[k].images = (Array.isArray(v) ? v : v ? [v] : []).map(n => n && typeof n === 'object' ? n : { note: n || '' }); });
  if (Array.isArray(d.imgsA)) { newA = d.imgsA; if ($('aPreview')) renderUploadPreview('aPreview', newA); }
  renderAllUT();
  syncNext();
  syncSeg();
  toast('Brouillon d’analyse restauré (Préparer › Analyse).');
}

function bindDetailSegs(root) {
  const sync = () => root.querySelectorAll('.seg[data-for]').forEach(g => [...g.children].forEach(b => b.classList.toggle('on', $(g.dataset.for).value === b.dataset.v)));
  root.querySelectorAll('.seg[data-for]').forEach(g => {
    [...g.children].forEach(b => { b.dataset.tone = TONES[b.dataset.v] || ''; });
    g.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      const sel = $(g.dataset.for);
      sel.value = sel.value === b.dataset.v ? '' : b.dataset.v;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      sync();
    };
  });
  sync();
}

/* ==========================================================================
   22. BULLES DE SECTION : Position et Analyse
   ========================================================================== */
var pTab = 'uts', aTab = 'uts';
/* Préparer = un parcours en étapes : une seule étape à l'écran, « Suivant » pour avancer. La situation reste au-dessus, repliable. */
function setPTab(tab, scroll) {
  const box = $('pSitBox');
  if (tab === 'go') { setPTab('test'); if (scroll) setTimeout(() => { const z = $('goZone'); if (z) z.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60); return; }
  if (tab === 'state') {
    const urgent = (typeof pauseLeft === 'function' && pauseLeft() > 0) || (typeof lossPauseLeft === 'function' && lossPauseLeft() > 0);
    if (box && (scroll || urgent)) { box.open = true; setTimeout(() => box.scrollIntoView({ block: 'start', behavior: 'smooth' }), 30); }
    tab = scroll ? (pTab && pTab !== 'state' ? pTab : 'uts') : 'uts'; scroll = false;
  }
  pTab = tab; document.body.dataset.pt = tab;
  $('pTabs').querySelectorAll('[data-ptab]').forEach(b => b.classList.toggle('on', b.dataset.ptab === tab));
  $('prepPos').querySelectorAll('.ppanel[data-pp]').forEach(p => p.classList.toggle('cur', p.dataset.pp === tab));
  { const b = $('pTabs').querySelector(`[data-ptab="${tab}"]`); if (b) b.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  if (scroll) scrollToPanel($('prepPos').querySelector(`[data-pp="${tab}"]`), $('pTabs'));
}
function setATab(tab, scroll) {
  aTab = tab;
  $('aFormTabs').querySelectorAll('[data-atab]').forEach(b => b.classList.toggle('on', b.dataset.atab === tab));
  $('prepAna').querySelectorAll('.apanel[data-pa]').forEach(p => p.classList.toggle('cur', p.dataset.pa === tab));
  { const b = $('aFormTabs').querySelector(`[data-atab="${tab}"]`); if (b) b.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  if (scroll) scrollToPanel($('prepAna').querySelector(`[data-pa="${tab}"]`), $('aFormTabs'));
}
function markPTabs() {
  const v = k => $(k).value.trim();
  const ok = {
    state: actAge() <= cfgN('fresh') && pauseLeft() <= 0,
    levels: ['tInstrument', 'tDirection', 'tEntryPlan', 'tStop', 'tLotPlan', 'tRisk'].every(v) && (!!v('tTarget') || isTrailPlan()),
    uts: UTS.some(([k]) => utHas(newPUT[k])),
    read: ['tEntryType', 'tAnticip', 'tReason'].every(v) && (v('tEntryType') !== 'Confirmation' || !!v('tConfirm')),
    test: lastFx && !lastFx.full ? v('tProba') === 'high' && v('tReason').length >= 15 : !!v('tProba') && ['tNoMiss', 'tQuality', 'tPlan'].every(k => $(k).checked) && v('tAccept') === 'yes' && v('tHonest') === 'yes',
    go: !!v('tEntryActual')
  };
  $('pTabs').querySelectorAll('[data-ptab]').forEach(b => b.classList.toggle('done', !!ok[b.dataset.ptab]));
}
function markATabs() {
  const v = k => $(k).value.trim();
  refreshFolds();
  const ok = { uts: UTS.some(([k]) => utHas(newUT[k])), scen: !!v('aScenario') || !!v('aReading'), next: !!v('aNextKind') };
  $('aFormTabs').querySelectorAll('[data-atab]').forEach(b => b.classList.toggle('done', !!ok[b.dataset.atab]));
  renderLadderAna();
  anaStatus();
}
/* avancement de l'analyse : ce qu'il reste à faire, le prochain point, et ce qui est incohérent */
var anaTodo = [], anaViol = [];
function anaStatus() {
  if (!$('aGuard')) return;
  const v = k => $(k).value.trim(), todo = [], viol = [];
  let tot = 0;
  const need = (ok, l) => { tot++; if (!ok) todo.push(l); };
  need(v('aInstrument'), 'instrument');
  need(UTS.some(([k]) => newUT[k] && newUT[k].trend), 'tendance des UT');
  need(v('aScenario'), 'scénario');
  need(v('aNextKind'), 'suite : opportunité ou attente');
  if (v('aNextKind') === 'opp') {
    need(v('aOppDir'), 'direction'); need(v('aOppEntry'), 'entrée'); need(v('aOppStop'), 'stop'); need(v('aOppTarget'), 'objectif'); need(v('aOppRisk'), 'risque max'); need(v('aOppLot'), 'lot');
    const d = sgn(v('aOppDir')), e = num(v('aOppEntry')), st = num(v('aOppStop')), tp = num(v('aOppTarget'));
    if (d && Number.isFinite(e) && Number.isFinite(st) && d * (e - st) <= 0) viol.push('stop du mauvais côté');
    if (d && Number.isFinite(e) && Number.isFinite(tp) && d * (tp - e) <= 0) viol.push('objectif du mauvais côté');
  } else if (v('aNextKind') === 'wait') need(v('aWaitWhat'), 'ce que j’attends');
  anaTodo = todo; anaViol = viol;
  const g = $('aGuard');
  g.innerHTML = ringSvg(tot - todo.length, tot, viol.length ? 'bad' : todo.length ? 'todo' : 'ok') + `<b>${viol.length ? '⛔ ' + viol.length : todo.length ? `${tot - todo.length}/${tot}` : '✓'}</b>`;
  g.className = 'pd-stop ' + (viol.length ? 'bad' : todo.length ? 'todo' : 'ok');
  $('aMissing').innerHTML = viol.map(m => `<button type="button" class="mchip m-miss" data-agoto="${esc(m)}">⛔ ${esc(m)}</button>`).join('') +
    (todo.length ? `<button type="button" class="mchip m-todo m-next" data-agoto="${esc(todo[0])}">Prochain : <b>${esc(todo[0])}</b> ›</button>${todo.length > 1 ? `<span class="pd-left">+${todo.length - 1}</span>` : ''}` : viol.length ? '' : '<span class="okline" style="margin:0">Analyse complète : tu peux enregistrer.</span>');
}
var AGOTO = { 'instrument': ['', 'aInstChips'], 'tendance des UT': ['uts', ''], 'scénario': ['scen', ''], 'suite : opportunité ou attente': ['next', ''], 'direction': ['next', 'aOppDir'], 'entrée': ['next', 'aOppEntry'], 'stop': ['next', 'aOppStop'], 'objectif': ['next', 'aOppTarget'], 'risque max': ['next', 'aOppRisk'], 'lot': ['next', 'aOppLot'], 'ce que j’attends': ['next', 'aWaitWhat'], 'stop du mauvais côté': ['next', 'aOppStop'], 'objectif du mauvais côté': ['next', 'aOppTarget'] };
function anaGoto(l) {
  const [tab, id] = AGOTO[l] || ['', ''];
  if (tab === 'scen') { setATab('scen', true); toggleFold('aScenario', true); return; }
  if (tab) setATab(tab, true);
  const el = id && $(id);
  if (el) setTimeout(() => { const tgt = el.type === 'hidden' || el.classList.contains('hide') ? (el.parentNode.querySelector(`.seg[data-for="${id}"]`) || el.parentNode) : el; tgt.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA') tgt.focus({ preventScroll: true }); }, tab ? 350 : 0);
  else if (!tab) window.scrollTo({ top: 0, behavior: 'smooth' });
}
$('aMissing').onclick = e => { const b = e.target.closest('[data-agoto]'); if (b) anaGoto(b.dataset.agoto); };
$('aGuard').onclick = () => { const m = (anaViol.length ? anaViol : anaTodo)[0]; if (m) anaGoto(m); };
$('aSaveDock').onclick = () => $('saveA').click();
$('pTabs').onclick = e => { const b = e.target.closest('[data-ptab]'); if (b) { setPTab(b.dataset.ptab, true); if (b.dataset.ptab === 'read') openFirstFold('[data-pp="read"]'); } };
$('aFormTabs').onclick = e => { const b = e.target.closest('[data-atab]'); if (b) { setATab(b.dataset.atab, true); if (b.dataset.atab === 'scen') openFirstFold('[data-pa="scen"]'); } };
/* ==========================================================================
   BLOCS COMMUNS DE SAISIE (position et analyse)
   1. Scénario en branches : principal / alternative / invalidation (/ condition), stocké en lignes « Libellé : texte »
   2. Règle en R du plan : stop −1R, entrée 0, TP, niveaux fractionnés, sortie
   3. Anneau de progression
   ========================================================================== */
var BR_KIND = { 'scénario principal': 'main', 'mouvement attendu': 'main', 'alternative': 'alt', 'invalidation': 'inv', 'je n’entre que si': 'cond', "je n'entre que si": 'cond' };
var BR_DEF = { main: ['Scénario principal', 'Ce que j’anticipe'], alt: ['Alternative', 'Si ça ne part pas comme prévu'], inv: ['Invalidation', 'Ce qui annule tout (prix, clôture)'], cond: ['Je n’entre que si', 'La condition pour agir'] };
/* texte → branches ; une ligne sans libellé prolonge la branche précédente (le principal par défaut) ;
   une branche que ce formulaire n'affiche pas est gardée telle quelle (extra) : rien n'est perdu */
function brParse(txt, kinds) {
  const b = { main: '', alt: '', inv: '', cond: '', extra: [] };
  let last = 'main';
  String(txt || '').split('\n').forEach(l => {
    const L = l.trim(); if (!L) return;
    const m = L.match(/^([A-Za-zÀ-ÿ’'][^:]{1,48}?)\s*:\s*(.*)$/), k = m && BR_KIND[m[1].trim().toLowerCase()];
    if (k && !kinds.includes(k)) { b.extra.push(L); return; }
    if (k) { last = k; const r = m[2].trim(); if (r) b[k] = b[k] ? b[k] + ' ' + r : r; return; }
    b[last] = b[last] ? b[last] + ' ' + L : L;
  });
  return b;
}
function brCompose(b, kinds, extra) {
  return [...kinds.filter(k => String(b[k] || '').trim()).map(k => `${BR_DEF[k][0]} : ${String(b[k]).replace(/\s*\n\s*/g, ' ').trim()}`), ...(extra || [])].join('\n');
}
function brBox(id) { return document.querySelector(`.brx[data-br="${id}"]`); }
function brMount(id, kinds, ph = {}) {
  const ta = $(id); if (!ta || brBox(id)) return;
  ta.classList.add('hide');
  const box = document.createElement('div');
  box.className = 'brx'; box.dataset.br = id; box._kinds = kinds; box._extra = [];
  box.innerHTML = kinds.map(k => `<div class="brx-r br-${k}"><label>${BR_DEF[k][0]}</label><textarea rows="1" class="br-in" data-k="${k}" enterkeyhint="next" placeholder="${esc(ph[k] || BR_DEF[k][1])}"></textarea></div>`).join('');
  ta.insertAdjacentElement('afterend', box);
  box.addEventListener('input', e => { const i = e.target.closest('.br-in'); if (!i) return; e.stopPropagation(); autoGrow(i); brWrite(id); });
  box.addEventListener('keydown', e => {
    const i = e.target.closest('.br-in'); if (!i || e.key !== 'Enter' || e.shiftKey) return;
    e.preventDefault();
    const ins = [...box.querySelectorAll('.br-in')], nx = ins[ins.indexOf(i) + 1];
    if (nx) { nx.focus({ preventScroll: true }); kbFocus(nx, 'kb'); }
    else box.closest('.fold-b')?.querySelector('[data-foldnext]')?.click();
  });
}
function brWrite(id) {
  const box = brBox(id), b = {};
  box.querySelectorAll('.br-in').forEach(i => { b[i.dataset.k] = i.value; });
  const ta = $(id);
  ta.value = brCompose(b, box._kinds, box._extra);
  ta.dispatchEvent(new Event('input', { bubbles: true }));
}
function brRead(id) {
  const box = brBox(id); if (!box) return;
  const p = brParse($(id).value, box._kinds);
  box._extra = p.extra;
  box.querySelectorAll('.br-in').forEach(i => { if (document.activeElement !== i && i.value !== p[i.dataset.k]) { i.value = p[i.dataset.k] || ''; autoGrow(i); } });
}

/* Règle en R du plan, à l'horizontale : la même lecture que dans la fiche */
/* étiquettes sur deux couloirs : on mesure la largeur de chaque texte pour qu'aucun ne chevauche */
function rulerLanes(list, X, ys, W, txt) {
  const right = ys.map(() => -1e9);
  list.slice().sort((a, b) => X(a) - X(b)).forEach(m => {
    const x = X(m), w = txt(m).length * 7.3 + 4, a = x < 34 ? 'start' : x > W - 34 ? 'end' : 'middle';
    const L = a === 'start' ? x : a === 'end' ? x - w : x - w / 2;
    let i = right.findIndex(r => L >= r + 6), tx = null;
    /* aucun couloir libre : on décale l'étiquette juste après la précédente plutôt que de la superposer */
    if (i < 0) { i = right.indexOf(Math.min(...right)); tx = Math.min(right[i] + 6, W - w); }
    right[i] = (tx ?? L) + w; m.lane = i; m.ly = ys[i]; m.anc = tx === null ? a : 'start'; m.tx = tx;
  });
}
function planRuler(o) {
  const e = o.e, sl = o.sl, dist = Math.abs(e - sl);
  if (!(dist > 0)) return '';
  const dd = o.d || (sl < e ? 1 : -1), R = p => dd * (p - e) / dist, f = o.f || (p => p);
  const M = [{ k: 'sl', r: -1, l: 'SL', px: sl, c: '#e6535b' }, { k: 'e', r: 0, l: 'E', px: e, c: '#e6edf7' }];
  if (Number.isFinite(o.tp)) M.push({ k: 'tp', r: R(o.tp), l: 'TP', px: o.tp, c: '#3bc78b' });
  (o.scale || []).forEach((s, i) => { if (Number.isFinite(s.px)) M.push({ k: 'sc', r: R(s.px), l: '+' + (i + 1), px: s.px, c: '#8fb3e0' }); });
  if (Number.isFinite(o.exit)) M.push({ k: 'x', r: R(o.exit), l: 'Sortie', px: o.exit, c: '#f2c14e' });
  const rs = M.map(m => m.r), lo = Math.min(...rs), hi = Math.max(...rs, 0.5);
  const W = 340, X0 = 24, X1 = W - 24, X = m => X0 + (m.r - lo) / ((hi - lo) || 1) * (X1 - X0);
  const rTxtOf = m => m.k === 'e' ? '0' : rS(m.r);
  const top = M.map(m => ({ ...m })), bot = M.map(m => ({ ...m }));
  rulerLanes(top, X, [24, 11], W, rTxtOf); rulerLanes(bot, X, [58, 73], W, m => m.l + ' ' + f(m.px));
  const Y = 37, H = bot.some(m => m.lane) ? 80 : 66;
  const zone = (a, b, col, op) => `<rect x="${Math.min(a, b).toFixed(1)}" y="${Y - 5}" width="${Math.abs(a - b).toFixed(1)}" height="10" rx="3" fill="${col}" opacity="${op}"/>`;
  const xr = r => X({ r });
  let g = zone(xr(-1), xr(0), '#e6535b', .3) + (Number.isFinite(o.tp) ? zone(xr(0), xr(R(o.tp)), '#3bc78b', .28) : '');
  M.forEach((m, i) => {
    const x = X(m).toFixed(1);
    g += m.k === 'x' ? `<circle cx="${x}" cy="${Y}" r="6" fill="${m.c}" stroke="#0b1626" stroke-width="2.5"/>`
      : `<line x1="${x}" x2="${x}" y1="${Y - 9}" y2="${Y + 9}" stroke="${m.c}" stroke-width="${m.k === 'sc' ? 1.6 : 2.5}"${m.k === 'sc' ? ' stroke-dasharray="3 2"' : ''}/>`;
    const t = top[i], b = bot[i];
    if (t.lane) g += `<line x1="${x}" x2="${x}" y1="${t.ly + 3}" y2="${Y - 10}" stroke="#9dafc5" opacity=".3"/>`;
    if (b.lane) g += `<line x1="${x}" x2="${x}" y1="${Y + 10}" y2="${b.ly - 10}" stroke="${m.c}" opacity=".35"/>`;
    g += `<text x="${t.tx ?? x}" y="${t.ly}" text-anchor="${t.anc}" fill="#9dafc5" font-size="11">${rTxtOf(m)}</text>`;
    g += `<text x="${b.tx ?? x}" y="${b.ly}" text-anchor="${b.anc}" fill="${m.c}" font-size="11.5" font-weight="600">${esc(m.l)} <tspan fill="#cfdcec" font-weight="500">${esc(f(m.px))}</tspan></text>`;
  });
  return `<svg class="pruler" viewBox="0 0 ${W} ${H}" role="img" aria-label="Plan du trade en R" font-family="system-ui,sans-serif">${g}</svg>`;
}

/* Anneau de progression : n / total, rouge s'il y a une violation */
function ringSvg(n, tot, tone) {
  const p = tot ? n / tot : 0, Rr = 15, C = 2 * Math.PI * Rr;
  return `<svg class="pring ${tone}" viewBox="0 0 38 38" width="38" height="38" aria-hidden="true"><circle cx="19" cy="19" r="${Rr}" class="pr-bg"/><circle cx="19" cy="19" r="${Rr}" class="pr-fg" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 19 19)"/></svg>`;
}
/* va au prochain champ manquant : la bonne section, et le bon champ ouvert */
var GOTO_FIELD = { 'instrument': 'instChips', 'direction': 'tDirection', 'entrée': 'tEntryPlan', 'stop': 'tStop', 'objectif': 'tTarget', 'lot prévu': 'tLotPlan', 'risque max': 'tRisk' };
function prepGoto(label) {
  if (!label) return;
  if (label === 'raison écrite') { setPTab('read', true); toggleFold('tReason', true); return; }
  const sec = label === 'instrument' ? 'uts' : secOf(label);
  setPTab(sec, true);
  const id = GOTO_FIELD[label], el = id && $(id);
  if (el) setTimeout(() => { const tgt = el.classList.contains('hide') ? (el.parentNode.querySelector('.seg') || el.parentNode) : el; tgt.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (tgt.tagName === 'INPUT') tgt.focus({ preventScroll: true }); }, 350);
}
/* ---------- Synthèse et scénario : cartes repliables (titre + aperçu fermé, champ ouvert, « Suivant ») ---------- */
function foldify(ids, req, progId) {
  ids.forEach((id, i) => {
    const ta = $(id), wrap = ta && ta.closest('.full'); if (!wrap || wrap.classList.contains('fold')) return;
    const lab = wrap.querySelector('label');
    wrap.classList.add('fold'); wrap.dataset.fold = id; if (req.includes(id)) wrap.dataset.req = '1'; if (progId) wrap.dataset.prog = progId;
    const h = document.createElement('button'); h.type = 'button'; h.className = 'fold-h'; h.setAttribute('aria-expanded', 'false');
    h.innerHTML = `<span class="fold-st"></span><span class="fold-tx"><span class="fold-l">${lab ? lab.innerHTML : ''}</span><span class="fold-p"></span></span><span class="fold-c">›</span>`;
    if (lab) lab.classList.add('hide');
    const body = document.createElement('div'); body.className = 'fold-b';
    [...wrap.childNodes].filter(n => n !== lab).forEach(n => body.appendChild(n));
    wrap.append(h, body);
    body.insertAdjacentHTML('beforeend', `<div class="fold-nav"><button type="button" class="small-btn" data-foldnext="${id}">✓ C’est noté</button></div>`);
    h.onclick = () => toggleFold(id);
    ta.addEventListener('input', () => refreshFold(wrap));
  });
}
/* « Suivant » n'ouvre que la prochaine question INDISPENSABLE encore vide. S'il n'y en a pas, le bouton ferme la carte et rien d'autre :
   la suite (plus de détails, capture, étape suivante) est à toi de choisir. */
function foldNextOf(w) {
  const L = [...w.parentElement.querySelectorAll('.fold')], i = L.indexOf(w);
  return L.slice(i + 1).find(x => x.dataset.req && !x.classList.contains('hide') && !x.closest('details:not([open])') && !$(x.dataset.fold).value.trim()) || null;
}
function toggleFold(id, force) {
  const w = document.querySelector(`[data-fold="${id}"]`); if (!w) return;
  const open = force ?? !w.classList.contains('open');
  w.parentElement.querySelectorAll('.fold.open').forEach(x => { if (x !== w) { x.classList.remove('open'); x.querySelector('.fold-h').setAttribute('aria-expanded', 'false'); refreshFold(x); } });
  w.classList.toggle('open', open); w.querySelector('.fold-h').setAttribute('aria-expanded', String(open));
  refreshFold(w);
  if (open) { const bi = [...w.querySelectorAll('.br-in')], ta = bi.find(i => !i.value.trim()) || bi[0] || $(id); autoGrow(ta); ta.focus({ preventScroll: true }); kbFocus(ta, 'kb'); }
}
function refreshFold(w) {
  brRead(w.dataset.fold);
  const v = $(w.dataset.fold).value.trim(), open = w.classList.contains('open');
  w.classList.toggle('filled', !!v);
  w.querySelector('.fold-st').textContent = v ? '✓' : w.dataset.req ? '!' : '+';
  { const nb = w.querySelector('[data-foldnext]'), nt = open && foldNextOf(w) ? 'Suivant ›' : '✓ C’est noté'; if (nb && nb.textContent !== nt) nb.textContent = nt; }
  w.querySelector('.fold-p').textContent = open ? '' : v ? (v.length > 80 ? v.replace(/\s+/g, ' ').slice(0, 80) + '…' : v.replace(/\s+/g, ' ')) : (w.dataset.req ? 'à écrire · indispensable' : 'facultatif');
  if (w.dataset.prog) {
    const all = [...document.querySelectorAll(`.fold[data-req][data-prog="${w.dataset.prog}"]`)].filter(x => !x.classList.contains('hide')), n = all.filter(x => x.classList.contains('filled')).length, el = $(w.dataset.prog);
    if (el) { el.textContent = `${n}/${all.length}`; el.className = 'fold-prog' + (n === all.length ? ' ok' : ''); }
  }
}
function refreshFolds() {
  /* le signal ne se demande que si tu entres « après un signal » ; sur un niveau, il n'y en a pas */
  const sw = $('tConfirm').closest('.fold'), cf = $('tEntryType').value === 'Confirmation';
  if (sw) { if (cf) sw.dataset.req = '1'; else delete sw.dataset.req; sw.classList.toggle('hide', !cf && !sigReal($('tConfirm').value)); }
  $('pMore')?.classList.toggle('hide', !$('tExecution').value.trim() && !$('tManagement').value.trim());
  document.querySelectorAll('.fold').forEach(refreshFold); }
function openFirstFold(panelSel) {
  const p = document.querySelector(panelSel); if (!p || p.querySelector('.fold.open')) return;
  const f = [...p.querySelectorAll('.fold[data-req]')].find(x => !x.classList.contains('filled') && !x.classList.contains('hide'));
  if (f) toggleFold(f.dataset.fold, true);
}
document.addEventListener('click', e => {
  const n = e.target.closest('[data-foldnext]'); if (!n) return;
  const w = n.closest('.fold'), nx = foldNextOf(w);
  if (nx) { toggleFold(nx.dataset.fold, true); return; }
  if (document.activeElement && w.contains(document.activeElement)) document.activeElement.blur(); /* le clavier se range avec la carte */
  toggleFold(w.dataset.fold, false); try { navigator.vibrate?.(8); } catch (er) { }
});
foldify(['tContext', 'tAnticip', 'tReason', 'tConfirm', 'tExecution', 'tManagement'], ['tAnticip', 'tReason'], 'tFoldProg');
foldify(['aReading', 'aScenario'], ['aScenario'], 'aFoldProg');
/* ---------- le parcours en étapes ---------- */
var P_STEPS = [['uts', '🔭', 'Marché'], ['read', '🧠', 'Scénario'], ['levels', '🎯', 'Trade'], ['test', '🪞', 'Confrontation']]; /* le déclenchement est à la fin de la confrontation : une seule étape pour décider */
var A_STEPS = [['uts', '🔭', 'Lecture'], ['scen', '🧭', 'Scénario'], ['next', '➡️', 'Suite']];
function stepperInit(root, attr, tabsId, tabAttr, steps, setFn) {
  root.classList.add('stepper');
  const tb = $(tabsId);
  tb.querySelectorAll(`[data-${tabAttr}]`).forEach(b => { const i = steps.findIndex(x => x[0] === b.dataset[tabAttr]); if (i < 0) b.classList.add('hide'); else b.innerHTML = `<span class="stn">${i + 1}</span>${steps[i][1]} ${steps[i][2]}`; });
  steps.forEach(([k], i) => {
    const p = root.querySelector(`[data-${attr}="${k}"]`); if (!p || p.querySelector(':scope > .pstep-nav')) return;
    const prev = steps[i - 1], next = steps[i + 1];
    p.insertAdjacentHTML('beforeend', `<div class="pstep-nav">${prev ? `<button type="button" class="ghost pstep-prev" data-stepgo="${prev[0]}">← ${prev[2]}</button>` : '<span></span>'}${next ? `<button type="button" class="pstep-next" data-stepgo="${next[0]}">Suivant · ${next[1]} ${next[2]} →</button>` : ''}</div>`);
  });
  root.addEventListener('click', e => { const b = e.target.closest('[data-stepgo]'); if (b) { e.preventDefault(); setFn(b.dataset.stepgo, true); } });
}
(() => {
  const root = $('prepPos');
  const sp = root.querySelector('[data-pp="state"]');
  if (sp && !$('pSitBox')) {
    const det = document.createElement('details'); det.id = 'pSitBox'; det.className = 'psit';
    const sum = document.createElement('summary'); sum.id = 'pSitSum'; sum.textContent = '🧭 Ta situation'; det.open = false;
    det.appendChild(sum);
    [...sp.childNodes].filter(n => !(n.matches && n.matches('h3.sec-title'))).forEach(n => det.appendChild(n));
    sp.querySelector('h3.sec-title')?.remove(); sp.appendChild(det); sp.classList.add('psit-wrap');
    det.querySelector(':scope > p.hint')?.remove();
  }
  const rf = $('riskFrame'), lv = root.querySelector('[data-pp="levels"] .grid'); if (rf && lv) { lv.prepend(rf); rf.style.marginTop = '0'; rf.classList.add('full'); }
  const rd = root.querySelector('[data-pp="read"] .grid'), more = document.createElement('details');
  /* « moment d'entrée » et « gestion » : le ticket (au marché, à un prix, sur ligne) et la sortie choisie le disent déjà. Ces deux champs ne s'affichent plus que s'ils contiennent un ancien texte. */
  more.id = 'pMore'; more.className = 'full pmore hide'; more.innerHTML = '<summary>📄 Anciennes notes <span class="hint">· moment d’entrée, gestion</span></summary>';
  ['tExecution', 'tManagement'].forEach(id => { const w = $(id)?.closest('.fold'); if (w) more.appendChild(w); });
  const capl = rd && rd.querySelector('.capline'); if (rd && capl) { const cx = $('tContext')?.closest('.fold'); if (cx) rd.insertBefore(cx, capl); rd.insertBefore(more, capl); }
  /* déclenchement : rangé à la fin de la confrontation */
  const gp = root.querySelector('[data-pp="go"]'), tp = root.querySelector('[data-pp="test"]');
  if (gp && tp) { const z = document.createElement('div'); z.id = 'goZone'; gp.querySelector('h3.sec-title')?.remove(); [...gp.childNodes].forEach(n => z.appendChild(n)); tp.appendChild(z); gp.remove(); }
  stepperInit(root, 'pp', 'pTabs', 'ptab', P_STEPS, setPTab);
  stepperInit($('prepAna'), 'pa', 'aFormTabs', 'atab', A_STEPS, setATab);
  setATab(typeof aTab !== 'undefined' && aTab ? aTab : 'uts');
})();
function pSitSync() {
  const sm = $('pSitSum'), box = $('pSitBox'); if (!sm || !box) return;
  const ks = sitsNow({ id: $('tId').value, tLotPlan: $('tLotPlan').value, tRisk: $('tRisk').value, tEntryPlan: $('tEntryPlan').value, tStop: $('tStop').value, tInstrument: $('tInstrument').value, tDirection: $('tDirection').value }), left = pauseLeft();
  sm.innerHTML = left > 0 ? `<b class="tc-bad">⏸ Pause : encore ${left} min</b>` : ks.length ? `<b class="tc-warn">⚠️ Prudence</b> · ${ks.length > 1 ? ks.length + ' situations à risque' : esc(SIT_DEF[ks[0]][1].toLowerCase())}` : '<b class="tc-ok">✅ Feu vert</b> · aucune situation à risque';
  box.classList.toggle('warn', !!ks.length || left > 0);
  const plan = !!box.querySelector('.dplan'), key = $('tId').value + '|' + (ks.length ? 1 : 0) + (plan ? 'p' : '');
  if (plan && !ks.length && left <= 0) sm.innerHTML = '<b class="tc-info">🗓 D’abord : ton plan du jour</b> · 20 s';
  if (box.dataset.auto !== key) { box.dataset.auto = key; box.open = ks.length > 0 || left > 0 || plan; }
}
brMount('tAnticip', ['main', 'alt', 'inv'], { main: 'Ex. Rebond sur 43 700 puis retour vers 44 000.', alt: 'Ex. Cassure de 43 700 : retour vers 43 400.', inv: 'Ex. Clôture H1 sous 43 650.' });
brMount('aScenario', ['main', 'alt', 'inv', 'cond'], { main: 'Ex. Rejet du 2 640 puis extension vers 2 668.', alt: 'Ex. Cassure du 2 640 : retour vers 2 615.', inv: 'Ex. Clôture H3 sous 2 626.', cond: 'Ex. Mèche de rejet en H1.' });
['input', 'change'].forEach(ev => {
  $('prepPos').addEventListener(ev, () => setTimeout(markPTabs, ev === 'change' ? 400 : 0));
  $('prepAna').addEventListener(ev, () => setTimeout(markATabs, ev === 'change' ? 400 : 0));
});
/* « setPTab('state'); » : appel de démarrage, déplacé dans 99-demarrage.js */
/* « setATab('uts'); » : appel de démarrage, déplacé dans 99-demarrage.js */
function scrollToPanel(el, bar) {
  if (!el || !bar) return;
  const stack = (parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight + 10;
  window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - stack, behavior: 'smooth' });
}
function centerTab(bar) {
  const b = bar.querySelector('.on');
  if (b) bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
}
function spyPanels(sel, attr, bar, battr) {
  const ps = [...document.querySelectorAll(sel)];
  if (!ps.length) return;
  let cur = ps[0];
  const lim = (parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight + 24;
  ps.forEach(p => { if (p.getBoundingClientRect().top <= lim) cur = p; });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = ps[ps.length - 1];
  bar.querySelectorAll('[data-' + battr + ']').forEach(b => b.classList.toggle('on', b.dataset[battr] === cur.dataset[attr]));
  if (bar._cur !== cur) { bar._cur = cur; centerTab(bar); }
}
let spyBusy = false;
addEventListener('scroll', () => {
  if (spyBusy) return;
  spyBusy = true;
  requestAnimationFrame(() => {
    spyBusy = false;
    if ($('home').classList.contains('active')) { spyPanels('#home .hpanel', 'ph', $('hTabs'), 'htab'); return; }
    if ($('evolution').classList.contains('active')) return; /* onglets réels : pas de suivi au défilement */
    if ($('journal').classList.contains('active') && !$('tDetail').classList.contains('hide')) { if ($('tDetail').classList.contains('m-read')) { if ($('rTabs')) spyPanels('#tDetail .rsec', 'r', $('rTabs'), 'r'); } return; }
    if ($('analyses').classList.contains('active') && !$('aDetail').classList.contains('hide')) { spyPanels('#aDetail .tpanel', 'p', $('aTabs'), 'tab'); return; }
    if ($('journal').classList.contains('active') && !$('jListCard').classList.contains('hide')) {
      const heads = [...document.querySelectorAll('#tList .dayh')];
      if (heads.length) {
        let cur = heads[0];
        const lim = (parseFloat(getComputedStyle($('jJump')).top) || 0) + $('jJump').offsetHeight + 24;
        heads.forEach(h => { if (h.getBoundingClientRect().top <= lim) cur = h; });
        $('jJump').querySelectorAll('[data-jb]').forEach(b => b.classList.toggle('on', b.dataset.jb === cur.dataset.bucket));
      }
      return;
    }
    if ($('exec').classList.contains('active')) return; /* étapes affichées une à une : pas de suivi au défilement */
    if (!$('prepare').classList.contains('active')) return; /* Préparer : étapes une à une, pas de suivi au défilement */
  });
}, { passive: true });

/* ==========================================================================
   23. LISTES : filtres en bulles
   ========================================================================== */
const toggleFilter = (inputId, chipVal, render) => {
  const el = $(inputId);
  el.value = el.value.trim().toUpperCase() === chipVal.toUpperCase() ? '' : chipVal;
  render();
  syncSeg();
};
$('jInstChips').onclick = e => { const b = e.target.closest('[data-v]'); if (b) toggleFilter('jSearch', b.dataset.v, renderTrades); };
$('aListInstChips').onclick = e => { const b = e.target.closest('[data-v]'); if (b) toggleFilter('aSearch', b.dataset.v, renderAnalyses); };

/* ==========================================================================
   24. POSITION DÉJÀ EXÉCUTÉE : même logique de bulles
   ========================================================================== */
/* Exécutée en 3 étapes, une seule affichée à la fois : Entrée · Gestion · Clôture */
var XSTEP = { ana: 's1', pos: 's1', ctx: 's1', shots: 's1', mgmt: 's2', res: 's3', exitm: 's3', bil: 's4', s1: 's1', s2: 's2', s3: 's3', s4: 's4' };
var xStep = 's1';
function xOpen() { return $('xStatus').value === 'open'; }
function setXTab(tab, scroll) {
  const MAP = XSTEP || { pos: 's1', ctx: 's1', shots: 's1', mgmt: 's2', res: 's3', s1: 's1', s2: 's2', s3: 's3' };
  let st = MAP[tab] || 's1';
  if ((st === 's3' || st === 's4') && xOpen()) st = 's2';
  xStep = st;
  $('xTabs').querySelectorAll('[data-xtab]').forEach(b => { b.classList.toggle('on', b.dataset.xtab === st); b.classList.toggle('hide', (b.dataset.xtab === 's3' || b.dataset.xtab === 's4') && xOpen()); });
  $('prepExec').querySelectorAll('[data-xs]').forEach(el => el.classList.toggle('xs-on', el.dataset.xs === st));
  $('xNext2').classList.toggle('hide', xOpen());
  $('prepExec').querySelectorAll('.xopen-note').forEach(el => el.classList.toggle('hide', !xOpen()));
  renderLadderExec();
  if (scroll) {
    const el = $('prepExec').querySelector(`[data-px="${tab}"]`) || $('xTabs');
    scrollToPanel(el === $('xTabs') ? $('prepExec').querySelector(`.xpanel[data-xs="${st}"]`) : el, $('xTabs'));
  }
}
$('prepExec').addEventListener('click', e => {
  const g = e.target.closest('[data-xgo]'); if (g) { setXTab(g.dataset.xgo, true); return; }
  const q = e.target.closest('[data-xexit]');
  if (q) {
    const src = { tp: 'xTarget', be: 'xEntry', sl: 'xStop' }[q.dataset.xexit], val = $(src).value.trim();
    if (!val) { toast(q.dataset.xexit === 'tp' ? 'Pas de TP saisi à l’étape Entrée.' : q.dataset.xexit === 'sl' ? 'Pas de stop saisi à l’étape Entrée.' : 'Pas d’entrée saisie.', true); return; }
    $('xExit').value = val;
    const pr = PAIRS.find(x => x.c === 'exec' && x.k === 'exit'); if (pr) pr.last = 'p';
    refreshPairs('exec', true); markXTabs(); renderLadderExec();
  }
});
/* position encore ouverte : l'étape ② parle au présent, propose les gestes de gestion réels et le volet comportement */
function xTense() {
  const o = xOpen();
  $('xMgmtT').textContent = o ? '📡 Où en est la position, maintenant' : '🧭 Gestion pendant la position';
  $('xMgmtH').textContent = o ? 'La position vit : note où en est ton stop et ce qui se passe en toi. Ensuite, tu la suis en haut de cette page.' : 'Ce qui s’est passé pendant que la position vivait. La sortie se traite à l’étape ③.';
  $('xSelfGL').textContent = o ? 'Qu’est-ce qui me pilote en ce moment ?' : 'Qu’est-ce qui a dirigé mes décisions pendant la position ?';
  $('xLatentL').textContent = o ? 'Est-elle en profit, ou l’a-t-elle été ?' : 'A-t-elle été en profit à un moment ?';
  $('xNeverB').textContent = o ? '⏳ Pas encore' : '🚫 Jamais en profit';
  $('xPeakL').textContent = o ? 'Profit latent max jusqu’ici ($)' : 'Profit latent maximum ($)';
  $('xSecureL').textContent = o ? 'Où est mon stop maintenant ?' : 'Qu’ai-je fait de ce profit ?';
  document.querySelectorAll('#prepExec .xnow').forEach(el => el.classList.toggle('hide', !o));
  document.querySelectorAll('[data-for="xSecure"] .xpast').forEach(el => el.classList.toggle('hide', o));
  if (o && ['gain', 'gave', 'lost'].includes($('xSecure').value)) { $('xSecure').value = ''; syncSeg(); }
  $('xLockBox').classList.toggle('hide', $('xSecure').value !== 'lock');
  if (!$('xUrge').children.length && URGES) $('xUrge').innerHTML = URGES.map(([k, l, c]) => `<button type="button" class="chip ${c}" data-urge="${k}">${l}</button>`).join('');
}
$('xUrge').addEventListener('click', e => {
  const b = e.target.closest('[data-urge]'); if (!b) return;
  b.classList.toggle('on');
  const last = [...$('xUrge').querySelectorAll('.on')].pop();
  const [tone, txt] = last ? urgeReply(last.dataset.urge, null) : ['', ''];
  $('xUrgeMsg').innerHTML = txt ? `<div class="cf-ch ${tone}">${esc(txt)}</div>` : '';
});
document.querySelector('[data-for="xSecure"]').addEventListener('click', () => setTimeout(() => $('xLockBox').classList.toggle('hide', $('xSecure').value !== 'lock'), 0));
$('xStatus').addEventListener('change', xTense);
$('xStatus').addEventListener('change', () => { setXTab((xStep === 's3' || xStep === 's4') && xOpen() ? 's2' : xStep); markXTabs(); });
function markXTabs() {
  const v = k => $(k).value.trim();
  const ok = {
    s1: ['xInstrument', 'xDir', 'xEntry', 'xLot', 'xPrep', 'xState'].every(v),
    s2: !!v('xLatent') || !!$('xSelfG').querySelector('.on') || Number(v('xAdds')) > 0,
    s3: v('xPnl') !== '' && !!((EMS || {}).x && EMS.x.st.how),
    s4: ['xPrEntry', 'xPrFlow', 'xPrSecure', 'xPrExit', 'xPrRisk'].every(v)
  };
  $('xTabs').querySelectorAll('[data-xtab]').forEach(b => b.classList.toggle('done', !!ok[b.dataset.xtab]));
  renderXDock();
  renderXStyle();
}
$('xTabs').onclick = e => { const b = e.target.closest('[data-xtab]'); if (b) setXTab(b.dataset.xtab, true); };
function xLiveTrade() {
  const v = k => $(k).value.trim(), iso = k => v(k) ? new Date(v(k)).toISOString() : '';
  return { tMode: v('xMode'), tDirection: v('xDir'), tEntryActual: v('xEntry'), tEntryPlan: v('xEntry'), tStop: v('xStop'), tTarget: v('xTarget'), tExitActual: v('xExit'), tExecAt: iso('xDate'), tExitAt: iso('xExitAt'), close: { pnl: xOpen() ? '' : v('xPnl') }, exitm: ((EMS || {}).x && EMS.x.st) || {} };
}
function renderXStyle() {
  if (!$('xStyle')) return;
  const t = xLiveTrade();
  $('xStyle').innerHTML = t.close.pnl !== '' && t.tMode ? styleBoxHtml(t, { closedAt: t.tExitAt || new Date().toISOString() }) : '';
}
$('xExitNow').onclick = () => { $('xExitAt').value = toLocalInput(new Date().toISOString()); markXTabs(); };
/* analyse liée à une position saisie après coup */
var xLinks = [], xAnaPick = false;
function renderXAna() {
  const box = $('xAnaBox'); if (!box) return;
  const inst = $('xInstrument').value.trim(), used = new Set([...trades, ...skipped].flatMap(t => t.links || []));
  const linked = xLinks.map(id => analyses.find(a => a.id === id)).filter(Boolean);
  let html = linked.map(a => `<div class="alinked"><div class="alinked-h"><span>🔗</span><div style="flex:1;min-width:0"><b>${esc(anaTitle(a))}</b> ${a.aOppDir ? dirPill(a.aOppDir) : ''}<small class="hint" style="display:block">${esc(ago(a.updated || a.created))}${KIND_L[a.aNextKind] ? ' · ' + KIND_L[a.aNextKind][1] : ''}</small></div><button type="button" class="ghost small-btn" data-xaun="${a.id}" aria-label="Délier">✕</button></div>${miniUt(a.uts)}${a.aOppDir && $('xDir').value && a.aOppDir !== $('xDir').value ? `<div class="cf-ch bad" style="margin-top:6px">Ton analyse prévoyait ${a.aOppDir === 'Achat' ? 'un achat' : 'une vente'}, ta position est ${$('xDir').value === 'Achat' ? 'un achat' : 'une vente'}.</div>` : ''}</div>`).join('');
  if (!analyses.length) html += '<p class="hint" style="margin:0">Aucune analyse enregistrée pour l’instant.</p>';
  else if (xAnaPick || !linked.length) {
    const list = analyses.filter(a => !xLinks.includes(a.id)).map(a => ({ a, sc: (inst && a.aInstrument === inst ? 1e13 : 0) - (used.has(a.id) ? 8e12 : 0) + toTs(a.updated || a.created) })).sort((x, y) => y.sc - x.sc).slice(0, 10).map(x => x.a);
    html += !linked.length && !xAnaPick ? `<button type="button" class="linkbtn" data-xapick style="margin:0">🔗 Lier l’analyse qui a motivé cette position</button>`
      : `<div class="acarousel">${list.map(a => `<div class="acard${inst && a.aInstrument === inst ? ' same' : ''}"><div class="acard-h"><b>${esc(a.aInstrument || '—')}</b>${a.aOppDir ? dirPill(a.aOppDir) : ''}<span class="hint">${esc(ago(a.updated || a.created))}</span></div><small class="acard-t">${esc(a.aName || (a.aReading || a.aScenario || '').slice(0, 60) || 'Analyse')}</small>${miniUt(a.uts)}<div class="acard-m">${KIND_L[a.aNextKind] ? `<span class="badge ${KIND_L[a.aNextKind][0]}">${KIND_L[a.aNextKind][1]}</span>` : ''}${used.has(a.id) ? '<span class="badge">déjà utilisée</span>' : ''}</div><div class="acard-b"><button type="button" class="small-btn" data-xalink="${a.id}">🔗 Lier</button></div></div>`).join('')}</div><button type="button" class="linkbtn" data-xapick style="margin:6px 0 0">− Fermer la liste</button>`;
  } else html += `<button type="button" class="linkbtn" data-xapick style="margin:2px 0 0">＋ Lier une autre analyse</button>`;
  box.innerHTML = html;
  box.closest('.xpanel')?.classList.toggle('xp-empty', !analyses.length); /* rien à lier : le bloc s'efface */
}
$('xAnaBox').addEventListener('click', e => {
  const l = e.target.closest('[data-xalink]'), u = e.target.closest('[data-xaun]'), p = e.target.closest('[data-xapick]');
  if (l) {
    xLinks.push(l.dataset.xalink); xAnaPick = false;
    const a = analyses.find(x => x.id === l.dataset.xalink);
    if (a && !$('xInstrument').value.trim() && a.aInstrument) { $('xInstrument').value = a.aInstrument; $('xInstrument').dispatchEvent(new Event('input', { bubbles: true })); }
    if (a && !$('xDir').value && a.aOppDir) { $('xDir').value = a.aOppDir; syncSeg(); }
    toast('Analyse liée.');
  }
  if (u) xLinks = xLinks.filter(id => id !== u.dataset.xaun);
  if (p) xAnaPick = !xAnaPick;
  if (l || u || p) renderXAna();
});
['xInstrument', 'xDir'].forEach(i => { $(i).addEventListener('change', renderXAna); $(i).addEventListener('input', renderXAna); });
$('xDir').closest('.grid').addEventListener('click', () => setTimeout(renderXAna, 0));
['input', 'change'].forEach(ev => $('prepExec').addEventListener(ev, () => setTimeout(markXTabs, 0)));
$('xFiles').onchange = async () => {
  const files = [...$('xFiles').files];
  if (!files.length) return;
  newX.push(...await processImages(files, 'during'));
  $('xFiles').value = '';
  renderUploadPreview('xPreview', newX, ['before', 'during', 'after']);
  markXTabs();
};
/* « setXTab('pos'); » : appel de démarrage, déplacé dans 99-demarrage.js */
/* « markXTabs(); » : appel de démarrage, déplacé dans 99-demarrage.js */

/* ==========================================================================
   25. ÉVOLUTION ET JOURNAL : bulles de saut
   ========================================================================== */
$('ePer').onclick = e => {
  const b = e.target.closest('[data-days]');
  if (!b) return;
  ePer = Number(b.dataset.days);
  $('ePer').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  renderEvolution();
};
/* vrais onglets : une seule section affichée, la page reste courte */
function setETab(k) {
  $('eTabs').querySelectorAll('[data-etab]').forEach(x => x.classList.toggle('on', x.dataset.etab === k));
  $('evolution').querySelectorAll('.epanel').forEach(x => x.classList.toggle('on', x.dataset.pe === k));
  const top = $('eTabs').getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle($('eTabs')).top) || 0);
  if (scrollY > top) scrollTo({ top, behavior: 'smooth' });
}
$('eTabs').onclick = e => { const b = e.target.closest('[data-etab]'); if (b) setETab(b.dataset.etab); };
$('eVerdict').addEventListener('click', e => {
  const b = e.target.closest('[data-vd]'); if (!b) return;
  try { navigator.vibrate?.(10); } catch (er) { }
  setETab(b.dataset.vd);
  /* tuile du haut : on descend directement sur le bloc qui l'explique, surligné un instant */
  const a = b.dataset.vda, el = a && ($(a)?.innerHTML.trim() ? $(a) : a === 'eDec' && $('eDisc')?.innerHTML.trim() ? $('eDisc') : null);
  if (el) setTimeout(() => { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); el.classList.add('hflash'); setTimeout(() => el.classList.remove('hflash'), 1800); }, 60);
});
$('jJump').onclick = e => {
  const b = e.target.closest('[data-jb]');
  if (!b) return;
  const h = [...document.querySelectorAll('#tList .dayh')].find(x => x.dataset.bucket === b.dataset.jb);
  if (h) scrollToPanel(h, $('jJump'));
};
