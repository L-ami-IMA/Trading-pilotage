/* ==========================================================================
   15. PHOTOGRAPHIE DE PRÉPARATION (figée) ET QUATRE VERDICTS
   ========================================================================== */
const SNAP_LABELS = {
  tInstrument: 'Instrument', tDirection: 'Direction', tMode: 'Mode', tEntryType: "Type d'entrée",
  tUT1: 'UT contexte', tUT2: 'UT configuration', tUT3: 'UT exécution', tActivation: 'Activation', tUrge: 'Envie d’agir',
  tLotPlan: 'Lot prévu', tRisk: 'Risque max', tLoss: 'Perte au stop ($)', tGain: 'Gain visé ($)', tProba: 'Avantage perçu', tConv: 'Convergence déclarée', tEntryPlan: 'Entrée prévue', tStop: 'Stop', tTarget: 'Objectif', tExitMode: 'Sortie prévue', tTrailD: 'Distance du suiveur (R)', tBeR: 'Break even à (R)', tTrailAt: 'Suiveur activé à (R)',
  tContext: 'Contexte', tSetup: 'Configuration', tFractal: 'Lecture fractale', tAnticip: 'Mouvement attendu',
  tReason: 'Pourquoi du capital', tAccept: 'Perte au stop acceptée', tConfirm: 'Signal attendu', tExecution: 'Endroit et moment d’entrée', tManagement: 'Gestion / sortie anticipée', tScale: 'Entrée fractionnée prévue'
};
const SNAP_FIELDS = Object.keys(SNAP_LABELS);
const canon = o => Array.isArray(o) ? '[' + o.map(canon).join(',') + ']'
  : o && typeof o === 'object' ? '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + canon(o[k])).join(',') + '}'
  : JSON.stringify(o);
async function sha256(str) {
  try {
    if (!crypto?.subtle) return null;
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch { return null; }
}
async function makeSnapshot(src, legacy) {
  const fields = {};
  SNAP_FIELDS.forEach(k => fields[k] = String(src[k] ?? ''));
  const snap = {
    takenAt: new Date().toISOString(),
    fields,
    checks: { noMiss: !!src.noMiss, quality: !!src.quality, plan: !!src.plan },
    imgCount: (src.images || []).length,
    uts: Object.fromEntries(Object.entries(src.uts || {}).map(([k, v]) => [k, (v && v.note) || '']).filter(([, n]) => n)),
    preExec: !String(src.tLotActual || '').trim() && !String(src.tEntryActual || '').trim(),
    legacy: !!legacy
  };
  if (src.prepMode) snap.mode = src.prepMode;
  snap.hash = await sha256(canon(snap));
  return snap;
}
async function verifySnap(snap) {
  if (!snap?.hash) return null;
  const { hash, ...rest } = snap;
  const h = await sha256(canon(rest));
  return h === null ? null : h === hash;
}
async function ensureSnapshots() {
  try {
    for (const t of trades.filter(x => !x.snapshot)) {
      t.snapshot = await makeSnapshot(t, true);
      await dbPut('trades', t);
    }
  } catch (err) { console.error('Photographies :', err); }
}
async function renderSnap(t, boxId = 'snapBox', compact = false) {
  const box = $(boxId);
  if (!box) return;
  const sn = t.snapshot;
  if (!sn) { box.innerHTML = '<div class="empty">Aucune photographie pour cette position.</div>'; return; }
  const f = sn.fields, tr = (x, n = 90) => { x = String(x ?? '').trim(); return x.length > n ? x.slice(0, n) + '…' : x; };
  const row = (label, body, cls = '') => `<div class="item ${cls ? 't-' + cls[0] : ''}"><b>${esc(label)}${cls ? ` <span class="badge ${cls[0]}">${esc(cls[1])}</span>` : ''}</b><small>${body}</small></div>`;
  const ea = num(f.tEntryPlan), er = num(t.tEntryFirst || t.tEntryActual);
  const slip = Number.isFinite(ea) && Number.isFinite(er) ? (Math.abs(er - ea) < 1e-9 ? ' · entrée pile au prix prévu' : ` · écart d’entrée ${+(er - ea).toFixed(5)} (${frN(((er - ea) / ea * 100), 2)} %)`) : '';
  const execInfo = t.tExecAt ? ` · exécutée à ${new Date(t.tExecAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} (${Math.round((new Date(t.tExecAt) - new Date(sn.takenAt)) / 60000)} min après la photographie)` : '';
  const moved = f.tStop.trim() && String(t.tStop || '').trim() && f.tStop.trim() !== String(t.tStop).trim();
  const lotOver = lotOverPlan(t, f.tLotPlan);
  const pv = pvMap()[String(f.tInstrument).trim().toUpperCase()], es = num(f.tStop);
  const realRisk = pv && Number.isFinite(er) && Number.isFinite(es) && Number(t.tLotActual) > 0 ? Math.abs(er - es) * Number(t.tLotActual) * pv : NaN;
  const riskOver = Number.isFinite(realRisk) && realRisk > Number(f.tRisk) * 1.05;
  const changed = SNAP_FIELDS.filter(k => String(f[k] ?? '').trim() !== String(t[k] ?? '').trim());
  const kind = sn.legacy ? ['warn', 'reconstituée'] : sn.preExec ? ['ok', 'prise avant exécution'] : ['bad', 'prise après exécution'];
  box.innerHTML =
    `<div class="row" style="margin-top:0"><span class="badge ${kind[0]}">${kind[1]}</span>${compact ? '' : '<span class="badge" id="snapInt">intégrité…</span>'}<small class="hint">figée le ${new Date(sn.takenAt).toLocaleString('fr-FR')}</small></div>` +
    (compact ? '' : posRuler(t) ? `<div class="mg-ruler" style="margin-top:10px">${posRuler(t)}</div>` : '') +
    `<div style="margin-top:8px">${planVsRealHtml(t)}</div>` +
    (execInfo || slip ? `<p class="hint" style="margin:6px 0 0">${esc((slip + execInfo).replace(/^ · /, ''))}</p>` : '') +
    (!compact && changed.length ? `<details class="dt snapchg"><summary>✏️ ${changed.length} champ${changed.length > 1 ? 's' : ''} modifié${changed.length > 1 ? 's' : ''} depuis la photographie</summary>${changed.map(k => `<div class="sc-row"><b>${esc(SNAP_LABELS[k])}</b><span>${esc(tr(f[k]) || '—')}</span><i>→</i><span>${esc(tr(t[k]) || '—')}</span></div>`).join('')}</details>` : '') +
    (compact ? '' : `<details class="dt"><summary>Voir la préparation figée</summary>${SNAP_FIELDS.filter(k => String(f[k] ?? '').trim()).map(k => `<p style="margin:6px 0"><b>${esc(SNAP_LABELS[k])}</b><br>${esc(f[k]).replace(/\n/g, '<br>')}</p>`).join('') || '<p class="hint">Fiche vide au moment de la photographie.</p>'}</details>`);
  if (compact) return;
  const ok = await verifySnap(sn), b = $('snapInt');
  if (b) { b.textContent = ok === null ? 'intégrité non vérifiable' : ok ? 'intégrité vérifiée' : 'altérée'; b.className = 'badge ' + (ok === null ? '' : ok ? 'ok' : 'bad'); }
}


/* ==========================================================================
   16. CLÔTURE EXPRESS, MODE RAPIDE
   ========================================================================== */
var prepMissing = [];
function applyFast() { $('prepare').classList.remove('fast'); }

function passStatus(t, st) {
  if (!st) return true;
  if (st === 'open') return !isClosed(t) && !!String(t.tEntryActual || '').trim();
  if (st === 'prep') return !isClosed(t) && !String(t.tEntryActual || '').trim();
  if (st === 'retro') return t.source === 'retro';
  if (st === 'review') return reviewQueue().some(x => x.id === t.id);
  if (st === 'impulse') return t.tPrep === 'impulse';
  if (st === 'done') return isClosed(t);
  if (st === 'today') { const k = new Date().toLocaleDateString('sv'); return [dayOf(execTsOf(t)), isClosed(t) ? dayOf(closeTsOf(t)) : ''].includes(k); }
  return true;
}

const SKIP_R = [['risk', '⚠️ Situation à risque'], ['signal', '📡 Signal pas venu'], ['gone', '🏃 Prix parti sans moi'], ['doubt', '🤔 J’ai renoncé (doute)'], ['state', '🔥 État pas bon'], ['limit', '🛑 Limite du jour'], ['invalid', '📉 Scénario invalidé / contexte changé'], ['other', '↔ Autre']];
function renderSkipped(q, m) {
  const arr = skipped.filter(t => (t.tInstrument || '').toLowerCase().includes(q) && (!m || t.tMode === m)).sort((a, b) => toTs(b.skip.at) - toTs(a.skip.at));
  const by = SKIP_R.map(([k, l]) => [l, arr.filter(t => t.skip.reason === k).length]).filter(x => x[1]);
  $('jSummary').innerHTML = arr.length ? `<span class="badge">${arr.length} pas prise(s)</span>${by.map(([l, n]) => `<span class="badge">${l} · ${n}</span>`).join('')}` : '';
  $('jJump').innerHTML = '';
  $('tList').innerHTML = arr.map(t => `<div class="skip-card">
      <div class="row"><b>${esc(t.tInstrument || 'Sans instrument')} · ${dirHtml(t)}</b><span class="pills"><span class="badge">${esc((SKIP_R.find(r => r[0] === t.skip.reason) || ['', 'Pas prise'])[1])}</span></span></div>
      <div class="meta"><span>🗓 ${esc(fmtWhen(t.tDate || t.created))}</span><span>entrée ${esc(t.tEntryPlan || '—')}</span><span>stop ${esc(t.tStop || '—')}</span><span>TP ${esc(t.tTarget || '—')}</span></div>
      ${S2(t.skip.note) ? `<small style="display:block;margin-top:4px">${esc(t.skip.note)}</small>` : ''}
      <div class="row" style="justify-content:flex-end;margin-top:6px"><button type="button" class="ghost small-btn" data-unskip="${t.id}">↩ Remettre en préparée</button></div>
    </div>`).join('') || '<div class="empty">Aucune position abandonnée. Quand une position préparée ne se déclenche pas, touche « Pas prise » : tu sauras ensuite pourquoi tu renonces.</div>';
}
$('tList').addEventListener('click', async e => {
  const b = e.target.closest('[data-unskip]');
  if (!b) return;
  const t = skipped.find(x => x.id === b.dataset.unskip);
  if (!t) return;
  const nowIso = new Date().toISOString(), rec = { ...t, events: [...(t.events || []), { date: nowIso, label: 'Remise en préparée' }], updated: nowIso };
  delete rec.skip;
  try { await dbPut('trades', rec); skipped = skipped.filter(x => x.id !== t.id); upsert(trades, rec); renderAll(); toast('Position remise dans les préparées.'); } catch (err) { toast('Erreur : ' + err.message, true); }
});
function xcHtml(t, compact) {
  const noExec = !String(t.tEntryActual || '').trim(), OA = typeof ordAvail === 'function' && ordAvail(), LK = !noExec && typeof opLinked === 'function' && opLinked(t);
  /* ordre déjà chez cTrader : ni « exécuté » (il le dira), ni « pas prise » (l'ordre partirait quand même) → on gère l'ordre d'abord */
  if (noExec && OA && ordPendOf(t)) return `<div class="xc row" style="margin-top:8px"><span class="badge warn">⏳ Ordre en attente${t.ctOrd.price ? ' à ' + esc(t.ctOrd.price) : ''}</span><button type="button" class="ghost small-btn" data-graph-t="${t.id}">📈 Graph</button><button type="button" class="small-btn" data-ord-manage>Gérer l’ordre</button></div>`;
  return `<div class="xc row" style="margin-top:8px">
    ${noExec && OA ? `<button type="button" class="small-btn btn-green" data-ord-go="${t.id}">⚡ Passer l’ordre</button><button type="button" class="ghost small-btn" data-xc-open="sk">🚫 Pas prise</button>` : noExec ? `<button type="button" class="small-btn" data-xc-open="ex">Exécuté</button><button type="button" class="ghost small-btn" data-xc-open="sk">🚫 Pas prise</button>` : `<button type="button" class="small-btn xc-go" data-xc-go="s2" data-id="${t.id}">${LK ? '📋 Voir la fiche' : '🧭 Gérer'}</button>${LK ? '' : `<button type="button" class="small-btn" data-xc-open="cl">${compact ? '🏁 Clôturer' : '🏁 Clôture express'}</button>${compact ? '' : `<button type="button" class="ghost small-btn" data-xc-go="s3" data-id="${t.id}">Clôture complète ›</button>`}`}`}
    ${noExec ? `<div class="xc-panel hide" data-panel="sk" data-id="${t.id}">
      <label>Pourquoi ne l’as-tu pas prise ?</label>
      <div class="sk-r xseg" data-g="skr">${SKIP_R.map(([k, l]) => `<button type="button" data-v="${k}">${l}</button>`).join('')}</div>
      <input data-f="note" placeholder="Précision (facultatif)" autocomplete="off">
      <button type="button" class="small-btn" data-xc-ok="sk" style="margin-top:8px">Enregistrer</button>
    </div>` : ''}
    ${noExec && OA ? '' : `<div class="xc-panel hide" data-panel="ex" data-id="${t.id}">
      <div class="grid">
        <div><label>Entrée réelle</label><input inputmode="decimal" autocomplete="off" data-f="entry" value="${esc(t.tEntryPlan || '')}"></div>
        <div><label>Lot réel</label><input type="number" step="0.01" inputmode="decimal" data-f="lot" value="${esc(t.tLotPlan || '')}"></div>
      </div>
      <button type="button" class="small-btn" data-xc-ok="ex" style="margin-top:8px">Enregistrer l’exécution</button>
    </div>`}
    <div class="xc-panel hide" data-panel="cl" data-id="${t.id}">
      <div class="grid"><div><label>Prix de sortie</label><input inputmode="decimal" autocomplete="off" data-f="exit"></div><div><label>Résultat (€ / $)</label><input type="number" step="0.01" inputmode="decimal" data-f="pnl"></div></div>
      <label style="margin-top:8px">🕒 Heure de sortie</label>
      <input type="datetime-local" data-f="exitat">
      <label style="margin-top:8px">Plan respecté ?</label>
      <div class="xseg" data-g="plan"><button type="button" data-v="yes">Oui</button><button type="button" data-v="partial">Partiellement</button><button type="button" data-v="no">Non</button></div>
      <label>État à la clôture</label>
      <div class="xseg" data-g="emo"><button type="button" data-v="calm">😌 Calme</button><button type="button" data-v="tense">😬 Tendu</button><button type="button" data-v="hot">🔥 Chaud</button></div>
      <label>Comment s’est-elle clôturée ?</label>
      <div class="xseg" data-g="how"><button type="button" data-v="tp">🎯 TP auto</button><button type="button" data-v="sl">🛑 SL auto</button><button type="button" data-v="trail">🪜 Suiveur</button><button type="button" data-v="be">🔒 BE</button><button type="button" data-v="manual">✋ Manuelle</button></div>
      <button type="button" class="small-btn" data-xc-ok="cl">Valider la clôture</button>
    </div>
  </div>`;
}
const xcHandler = async e => {
  const gg = e.target.closest('[data-xc-go]');
  if (gg) { window.__mgFrom = document.querySelector('.page.active')?.id || ''; go('journal'); showT(gg.dataset.id, false, 'edit', gg.dataset.xcGo); return; }
  const op = e.target.closest('[data-xc-open]');
  if (op) {
    op.closest('.xc').querySelectorAll('.xc-panel').forEach(p => p.dataset.panel === op.dataset.xcOpen ? p.classList.toggle('hide') : p.classList.add('hide'));
    const ea = op.closest('.xc').querySelector('[data-panel="cl"]:not(.hide) [data-f=exitat]'); if (ea && !ea.value) ea.value = toLocalInput(new Date().toISOString());
    return;
  }
  const sg = e.target.closest('.xseg button');
  if (sg) { [...sg.parentNode.children].forEach(b => b.classList.toggle('on', b === sg)); return; }
  const ok = e.target.closest('[data-xc-ok]');
  if (!ok) return;
  const panel = ok.closest('.xc-panel');
  const t0 = trades.find(x => x.id === panel.dataset.id);
  if (!t0) return;
  const nowIso = new Date().toISOString();
  let updated, msg;
  if (ok.dataset.xcOk === 'sk') {
    const reason = panel.querySelector('[data-g=skr] .on')?.dataset.v;
    if (!reason) { toast('Choisis une raison.', true); return; }
    const note = panel.querySelector('[data-f=note]').value.trim();
    const rec = { ...t0, skip: { reason, note, at: nowIso }, events: [...(t0.events || []), { date: nowIso, label: 'Pas prise · ' + (SKIP_R.find(r => r[0] === reason) || ['', ''])[1] }], updated: nowIso };
    try {
      await dbPut('trades', rec);
      trades = trades.filter(x => x.id !== t0.id); skipped.push(rec);
      renderAll();
      toast(DISC_SKIP.includes(reason)
        ? `🧘 Bien joué. Ne pas entrer quand ${{ signal: 'le signal ne vient pas', state: 'ton état n’est pas bon', limit: 'ta limite est atteinte', invalid: 'le scénario ne tient plus' }[reason]}, c’est le métier. ${patienceCount() > 1 ? patienceCount() + ' fiches non prises' : patienceCount() + ' fiche non prise'} par discipline ce mois-ci.`
        : `Notée comme pas prise. Tu as ${plur(skipped.length, 'position abandonnée')} dans Journal › 🚫 Pas prises.`);
    } catch (err) { toast('Erreur : ' + err.message, true); }
    return;
  }
  if (ok.dataset.xcOk === 'ex') {
    const entry = panel.querySelector('[data-f=entry]').value.trim(), lot = panel.querySelector('[data-f=lot]').value.trim();
    if (!entry) { toast('Indique l’entrée réelle.', true); return; }
    const br = isExec(t0) ? [] : execBreaches({ ...t0, tEntryActual: entry, tLotActual: lot });
    const sg = isExec(t0) ? { v: 'go', keys: [], q: null } : await sitGate({ ...t0, tEntryActual: entry, tLotActual: lot });
    if (sg.v === 'cancel') return;
    if (sg.v === 'skip') { try { await skipTrade(t0, 'risk'); toast('🧘 Bonne décision : classée « pas prise · situation à risque ».'); } catch (err) { toast('Erreur : ' + err.message, true); } return; }
    if (!execGate(br, ok)) return;
    const bp = breachPatch(br, nowIso), spx = sitPatch(sg, nowIso);
    updated = { ...t0, sits: spx.sits, ...(spx.sitQ ? { sitQ: spx.sitQ } : {}), tEntryActual: entry, tLotActual: lot, tExecAt: nowIso, hot: t0.hot || hotSnap(t0), ...(bp.execBreach ? { execBreach: bp.execBreach } : {}), events: [...(t0.events || []), ...(typeof spx !== 'undefined' ? spx.ev : []), { date: nowIso, label: `Exécuté à ${entry}${lot ? ' · lot ' + lot : ''}` }, ...(bp.events || [])], updated: nowIso };
    msg = br.length ? 'Entrée enregistrée comme violation (hors limites).' : 'Exécution enregistrée.';
  } else {
    const pnl = panel.querySelector('[data-f=pnl]').value.trim();
    const plan = panel.querySelector('[data-g=plan] .on')?.dataset.v || '', emo = panel.querySelector('[data-g=emo] .on')?.dataset.v || '';
    if (pnl === '' || !plan) { toast('Résultat et plan respecté requis.', true); return; }
    const how = panel.querySelector('[data-g=how] .on')?.dataset.v || '';
    const exitPx = panel.querySelector('[data-f=exit]').value.trim(), exitAtV = panel.querySelector('[data-f=exitat]').value;
    const exitAt = exitAtV ? new Date(exitAtV).toISOString() : nowIso;
    if (exitAtV && toTs(exitAt) < execTsOf(t0)) { toast('Heure de sortie avant l’entrée : vérifie-la.', true); return; }
    if (exitAtV && toTs(exitAt) > Date.now() + 5 * 6e4) { toast('Heure de sortie dans le futur : vérifie-la.', true); return; }
    updated = { ...t0, closedAt: exitAt, tExitAt: exitAt, /* clôture express : sortie = maintenant, sauf heure indiquée */ tExitActual: exitPx || t0.tExitActual || '', close: { ...(t0.close || {}), pnl, plan, emo }, exitm: { ...(t0.exitm || {}), ...(how ? { how } : {}) }, events: [...(t0.events || []), { date: nowIso, label: 'Clôture express' + (how ? ' · ' + emHowLabel(how) : '') }], updated: nowIso };
    msg = 'Position clôturée. Plus tard, relis ce qu’a fait le marché : elle t’attend dans Accueil › À traiter (🔍).';
  }
  try {
    await dbPut('trades', updated);
    upsert(trades, updated);
    renderAll();
    toast(msg);
  } catch (err) { toast('Erreur : ' + err.message, true); }
};
$('tList').addEventListener('click', xcHandler);
$('hTodo').addEventListener('click', xcHandler);
['xLive', 'pLive'].forEach(id => $(id).addEventListener('click', xcHandler));

/* --- accueil --- */
function dirHtml(t) {
  const c = t.tDirection === 'Achat' ? 'dir-buy' : t.tDirection === 'Vente' ? 'dir-sell' : '';
  return `<span class="${c}">${t.tDirection === 'Achat' ? '▲ ' : t.tDirection === 'Vente' ? '▼ ' : ''}${esc(t.tDirection || '—')}</span>`;
}
/* étape d'une position : ① entrée · ② gestion en cours · ③ clôture & sortie · ④ bilan */
function phaseOf(t) {
  const ex = !!String(t.tEntryActual || '').trim(), cl = isClosed(t);
  const exitDone = cl && !!(t.exitm || {}).how, pr = t.close?.pride || {};
  const bil = cl && !!t.close?.plan && ['entry', 'flow', 'secure', 'exit', 'risk'].every(k => pr[k]);
  return { done: [ex, cl, exitDone, bil], cur: !ex ? 1 : !cl ? 2 : !exitDone ? 3 : !bil ? 4 : 5, ex, cl };
}
function phaseHtml(t, big) {
  const p = phaseOf(t), L = [p.ex ? 'Entrée' : 'À exécuter', 'Gestion en cours', 'Clôture & sortie', 'Bilan'];
  const steps = L.map((l, i) => `<span class="ph ${p.done[i] ? 'done' : p.cur === i + 1 ? 'cur' + (i >= 2 ? ' warn' : '') : ''}">${p.done[i] ? '✓' : '①②③④'[i]} ${l}</span>`).join('<i></i>');
  if (!big) return `<div class="phase">${steps}</div>`;
  const msg = p.cur === 1 ? 'Préparée, pas encore exécutée : à l’entrée, saisis ton prix réel et touche ⚡.'
    : p.cur === 2 ? `Position ouverte${t.tExecAt ? ' depuis ' + fmtDur((Date.now() - toTs(t.tExecAt)) / 6e4) : ''} : tu es en gestion. Le jour où tu sors, passe à l’étape ③.`
    : p.cur === 3 ? 'Clôturée : il reste la gestion de la sortie (comment tu es sorti, ce qu’a fait le marché).'
    : p.cur === 4 ? 'Il reste ton bilan : plan respecté, fierté, leçon.' : 'Fiche complète.';
  return `<div class="phase-big"><div class="phase">${steps}</div><p>${msg}</p></div>`;
}
function statusBadge(t) {
  return `<span class="pills">${prepBadge(t).trim()}${statusBadgeCore(t)}</span>`;
}
function statusBadgeCore(t) {
  if (isClosed(t)) {
    /* process d'abord : l'étiquette dit si c'était bien fait ; le résultat suit, en neutre */
    const r = rReal(t), v = Number(t.close.pnl);
    return `${procTagHtml(t)}<span class="badge neu">${r !== null ? fmtR(r) : (v > 0 ? '+' : '') + esc(t.close.pnl)}</span>`;
  }
  return String(t.tEntryActual || '').trim() ? '<span class="badge warn">🧭 En gestion</span>' : '<span class="badge">Préparée</span>';
}
function nextAction() {
  const d = dayStats(), left = pauseLeft(), loss = dayStopLine(), mp = dayMaxPos();
  const today = () => { $('jStatus').value = 'today'; renderTrades(); go('journal'); };
  if (loss && dayLoss(d) >= loss) return { tone: 'bad', text: `Limite du jour atteinte (pire cas) : perte ${Math.max(0, -d.pnl).toFixed(0)} + risque ouvert au stop ${d.exposed.toFixed(0)} / ${loss}. Pas de nouvelle entrée.`, btn: 'Relire mes positions du jour', run: today };
  if (d.addViol > 0) return { tone: 'bad', text: 'Renfort hors règle aujourd’hui (moyenne non prévue ou risque dépassé) : la journée est terminée. Le marché t’a donné tort une fois, n’insiste pas.', btn: 'Relire mes positions du jour', run: today };
  if (d.moved > 0) return { tone: 'bad', text: 'Tu as éloigné un stop aujourd’hui : la journée est terminée. Tu as payé plus que prévu une fois, pas deux.', btn: 'Relire mes positions du jour', run: today };
  if (d.breach > 0) return { tone: 'bad', text: 'Entrée prise hors de tes limites aujourd’hui : la journée est terminée. La prochaine serait pour te refaire.', btn: 'Relire mes positions du jour', run: today };
  const ls = lossStreak(), lsMax = cfg0('streak');
  if (lsMax && ls >= lsMax) return { tone: 'bad', text: `${ls} pertes d’affilée aujourd’hui : la journée est finie. Ce n’est pas le marché, c’est ta règle, fixée à froid.`, btn: 'Relire mes positions du jour', run: today };
  if (mp && d.n >= mp) return { tone: 'bad', text: `Maximum de positions atteint (${d.n} / ${mp}). Pas de nouvelle entrée.`, btn: 'Relire mes positions du jour', run: today };
  /* les pauses viennent APRÈS les fins de journée : « pause 10 min » ne doit jamais masquer « ta journée est terminée » */
  if (left > 0) return { tone: 'bad', text: `Pause active : encore ${left} min. Pas d’entrée avant.` };
  const llp = lossPauseLeft();
  if (llp > 0) return { tone: 'bad', text: `Pause après une perte : encore ${llp} min. Relevé d’état, puis seulement un trade à fort avantage.` };
  const toClose = trades.filter(t => !isClosed(t) && String(t.tEntryActual || '').trim());
  if (toClose.length) return { tone: 'warn', text: toClose.length > 1 ? `${toClose.length} positions en cours : gère-les avec ton plan, puis clôture-les.` : '1 position en cours : gère-la avec ton plan, puis clôture-la.', btn: toClose.length > 1 ? 'Gérer mes positions en cours' : 'Gérer ma position en cours', run: () => { const c = $('hTodo').querySelector('[data-lv]'); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); c.classList.remove('lv-new'); void c.offsetWidth; c.classList.add('lv-new'); } } };
  const rcx = riskContext(Date.now(), '');
  if (rcx.length) return { tone: 'warn', text: `Séquence à risque : ${[...new Set(rcx.map(c => c.label))].join(' + ')} récent(e). C’est le moment où le cerveau veut se refaire : pas de trade à faible avantage.` };
  const opp = analyses.find(a => a.aNextKind === 'opp' && ![...trades, ...skipped].some(t => (t.links || []).includes(a.id)));
  if (opp && actAge() <= cfgN('fresh')) return { tone: 'ok', text: `Opportunité à préparer : ${anaTitle(opp)}.`, btn: '＋ Préparer cette position', run: () => positionFromAnalysis(opp.id) };
  const bkD = (Date.now() - toTs(settings.lastExport || 0)) / 864e5;
  if (trades.length + analyses.length >= 3 && bkD >= 7) return { tone: 'ok', text: `💾 ${settings.lastExport ? Math.floor(bkD) + ' jours sans sauvegarde' : 'Aucune sauvegarde encore'} : tes données ne sont que sur ce téléphone.`, btn: 'Sauvegarder en un geste', run: exportBackup };
  const rvN = rvDaily().today.length;
  if (rvN) return { tone: 'ok', text: `🔍 ${plur(rvN, 'sortie')} à relire aujourd’hui : deux touches chacune, et tes stats de sortie se construisent.`, btn: 'Relire maintenant', run: () => { rvOpen = true; renderHome(); setTimeout(() => ($('hTodo').querySelector('[data-rv]') || $('hTodo')).scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); } };
  { const sk = sitsNow({}); if (sk.length) return { tone: 'warn', text: `⚠️ ${SIT_DEF[sk[0]][1]}${sk.length > 1 ? ' + ' + (sk.length - 1) + ' autre(s)' : ''} : prépare seulement un trade de ton plan.`, btn: '＋ Préparer une position', run: newTrade }; }
  return { tone: 'ok', text: 'Tout est en ordre.', btn: '＋ Préparer une position', run: newTrade };
}
function topWeakness() {
  const since = Date.now() - 30 * 864e5;
  const rec = trades.filter(t => closeTsOf(t) >= since);
  const defs = [
    ['trade en séquence à risque (perte, frustration, euphorie)', t => riskContext(entryTs(t), t.id).length > 0],
    ['position à faible proba / casino 50/50', t => ['low', 'casino'].includes(t.tProba)],
    ['pas fier de ma prise de position', t => t.close?.pride?.entry === 'bad'],
    ['pas fier du déroulé de la position', t => t.close?.pride?.flow === 'bad'],
    ['pas fier de la sécurisation du capital', t => t.close?.pride?.secure === 'bad'],
    ['pas fier de ma sortie', t => t.close?.pride?.exit === 'bad'],
    ['pas fier de mon respect du risque', t => t.close?.pride?.risk === 'bad'],
    ['profit latent rendu au marché', t => t.tLatent === 'profit' && ['gave', 'lost'].includes(t.tSecure)],
    ['entrée dictée par revanche / peur / impatience', t => (t.tSelf || []).some(k => ['dominated', 'revenge', 'fomo', 'impatience', 'bored', 'quickgain'].includes(k))],
    ['position saisie après coup', t => t.source === 'retro'],
    ['position impulsive', t => t.tPrep === 'impulse'],
    ['gestion dictée par cupidité / ego / peur', t => (t.tSelfG || []).some(k => ['greed', 'ego', 'fear', 'hope', 'stubborn', 'panic', 'impatience'].includes(k))],
    ['stop éloigné après l’entrée', stopWidened],
    ['plan non respecté', t => t.close?.plan === 'no'],
    ['entrée sans attendre le signal', t => t.close?.confirm === 'skipped'],
    ['lot réel au-dessus du plan', t => lotOverPlan(t)],
    ['renfort hors règle (moyenne non prévue / risque dépassé)', addViolation],
    ['renfort non prévu au-dessus du PRU', addUnplanned],
    ['bonne lecture mais exécution ratée', t => t.close?.read === 'ok' && t.close?.exec && t.close.exec !== 'ok'],
    ['sortie manuelle avec manque à gagner', t => ['manual', 'trail', 'be'].includes(t.exitm?.how) && exitVerdictOf(t) === 'wrong'],
    ['stop chassé puis TP atteint', t => t.exitm?.how === 'sl' && t.exitm?.afterS === 'tp']
  ];
  /* classement en fréquence (pas en nombre brut), sur les seules positions concernées, avec un minimum d’observations */
  let best = null;
  defs.forEach(([label, f]) => {
    const base = rec.filter(weakBase(label)), n = base.filter(f).length;
    if (n >= 2 && base.length >= 3) { const rate = n / base.length; if (!best || rate > best.rate || (rate === best.rate && n > best.n)) best = { label, n, rate, total: base.length }; }
  });
  return best;
}
$('hState').onclick = async e => {
  const b = e.target.closest('[data-l]');
  if (b) await quickAct(+b.dataset.l, +b.dataset.u);
};
$('hTodo').addEventListener('click', e => {
  const it = e.target.closest('[data-open-t]');
  if (it && !e.target.closest('.xc')) { go('journal'); showT(it.dataset.openT); }
  const pa = e.target.closest('[data-prep-a]');
  if (pa) { positionFromAnalysis(pa.dataset.prepA); return; }
  const ia = e.target.closest('[data-open-a]');
  if (ia) { go('analyses'); showA(ia.dataset.openA); }
});
$('hTodo').addEventListener('click', e => { if (e.target.closest('[data-rvextra]')) { rvExtra = true; rvOpen = true; renderHome(); return; } if (e.target.closest('[data-rvopen]')) { rvOpen = true; renderHome(); $('hTodo').querySelector('[data-rv]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
$('hState').addEventListener('click', e => { if (e.target.closest('[data-hqopen]')) { hqOpen = true; renderHome(); } });
$('recent').onclick = e => {
  const it = e.target.closest('[data-rk]');
  if (!it) return;
  if (it.dataset.rk === 'act') go('activation'); else if (it.dataset.rk === 't') { go('journal'); showT(it.dataset.rid); } else { go('analyses'); showA(it.dataset.rid); }
};

/* ==========================================================================
   17. BILAN DES 7 DERNIERS JOURS
   ========================================================================== */
/* dénominateur pertinent : une faiblesse de gestion ne se mesure que sur les positions où elle était possible */
function weakBase(label) {
  if (/^pas fier de (ma prise|mon respect)/.test(label)) return t => !!t.close?.pride?.[/prise/.test(label) ? 'entry' : 'risk'];
  if (/^pas fier du déroulé/.test(label)) return t => !!t.close?.pride?.flow;
  if (/^pas fier de la sécurisation/.test(label)) return t => !!t.close?.pride?.secure;
  if (/^pas fier de ma sortie/.test(label)) return t => !!t.close?.pride?.exit;
  if (/profit latent rendu/.test(label)) return t => t.tLatent === 'profit';
  if (/plan non respecté/.test(label)) return t => !!t.close?.plan;
  if (/sans attendre le signal/.test(label)) return t => !!t.close?.confirm && t.close.confirm !== 'na';
  if (/lot réel au-dessus/.test(label)) return t => Number(t.tLotPlan) > 0 && Number(t.tLotActual) > 0;
  if (/bonne lecture/.test(label)) return t => t.close?.read === 'ok' && !!t.close?.exec;
  if (/clôture en état chaud/.test(label)) return t => !!t.close?.emo;
  if (/sortie manuelle/.test(label)) return t => ['manual', 'trail', 'be'].includes(t.exitm?.how);
  if (/stop chassé/.test(label)) return t => t.exitm?.how === 'sl';
  if (/^renfort/.test(label)) return t => Number(t.tAdds) > 0;
  if (/^pas fier|gestion dictée|stop éloigné/.test(label)) return isClosed;
  return () => true;
}
const WEAK = [
  ['trade en séquence à risque (perte, frustration, euphorie)', t => riskContext(entryTs(t), t.id).length > 0, 'Après une perte ou une frustration : pause, relevé d’état, puis seulement un trade à fort avantage.'],
  ['position à faible proba / casino 50/50', t => ['low', 'casino'].includes(t.tProba), 'N’entrer qu’avec un avantage clair : sinon, passer.'],
  ['pas fier de ma prise de position', t => t.close?.pride?.entry === 'bad', 'Relire la condition d’entrée écrite avant d’entrer.'],
  ['pas fier du déroulé de la position', t => t.close?.pride?.flow === 'bad', 'Décider à l’avance quand je touche (ou pas) à la position.'],
  ['pas fier de la sécurisation du capital', t => t.close?.pride?.secure === 'bad', 'Poser le break even dès que le profit latent le permet.'],
  ['pas fier de ma sortie', t => t.close?.pride?.exit === 'bad', 'Écrire la sortie (objectif, invalidation) avant d’entrer.'],
  ['pas fier de mon respect du risque', t => t.close?.pride?.risk === 'bad', 'Ne pas dépasser le lot suggéré.'],
  ['profit latent rendu au marché', t => t.tLatent === 'profit' && ['gave', 'lost'].includes(t.tSecure), 'Poser le break even dès que le profit latent le permet.'],
  ['entrée dictée par revanche / peur / impatience', t => (t.tSelf || []).some(k => ['dominated', 'revenge', 'fomo', 'impatience', 'bored', 'quickgain'].includes(k)), 'Pas d’entrée en mode casino : relevé d’état avant chaque entrée.'],
  ['position saisie après coup', t => t.source === 'retro', 'Prépare la position avant d’entrer, même 30 secondes de fiche.'],
  ['position impulsive', t => t.tPrep === 'impulse', 'Pause avant toute entrée non écrite : relevé d’état puis fiche.'],
  ['gestion dictée par cupidité / ego / peur', t => (t.tSelfG || []).some(k => ['greed', 'ego', 'fear', 'hope', 'stubborn', 'panic', 'impatience'].includes(k)), 'Fixer à l’avance quand je touche à la position, et m’y tenir.'],
  ['stop éloigné après l’entrée', stopWidened, 'Le stop ne s’éloigne jamais : il se rapproche ou il est touché.'],
  ['plan non respecté', t => t.close?.plan === 'no', 'Relire le plan avant chaque entrée et ne pas entrer s’il n’est pas écrit.'],
  ['entrée sans attendre le signal', t => t.close?.confirm === 'skipped', 'Attendre le signal de confirmation noté dans la fiche avant d’entrer.'],
  ['lot réel au-dessus du plan', t => lotOverPlan(t), 'Appliquer le lot prévu, sans l’augmenter.'],
  ['renfort hors règle (moyenne non prévue / risque dépassé)', addViolation, 'Jamais de moyenne à la baisse hors plan : si le scénario est faux, le stop le dit.'],
  ['renfort non prévu au-dessus du PRU', addUnplanned, 'Si tu veux renforcer, écris les niveaux dans la préparation : sinon, un seul ordre.'],
  ['bonne lecture mais exécution ratée', t => t.close?.read === 'ok' && t.close?.exec && t.close.exec !== 'ok', 'Attendre le niveau et le moment notés avant d’exécuter.'],
  ['clôture en état chaud', t => t.close?.emo === 'hot', 'Ne rien décider en état chaud : relevé d’état avant toute clôture non prévue.'],
  ['sortie manuelle avec manque à gagner', t => ['manual', 'trail', 'be'].includes(t.exitm?.how) && exitVerdictOf(t) === 'wrong', 'Laisse travailler ton TP et ton SL : ne coupe pas sans raison écrite à l’avance.'],
  ['stop chassé puis TP atteint', t => t.exitm?.how === 'sl' && t.exitm?.afterS === 'tp', 'Place le stop derrière la structure qui invalide vraiment le scénario, pas au plus serré.']
];
const inDays = (a, b) => trades.filter(t => { const ts = closeTsOf(t); return ts >= Date.now() - a * 864e5 && ts < Date.now() - b * 864e5; });
const sumPnl = arr => arr.filter(isClosed).reduce((x, t) => x + (Number(t.close.pnl) || 0), 0);
const sumR = arr => arr.filter(isClosed).reduce((x, t) => x + (rReal(t) ?? 0), 0);
const sg = v => Math.abs(v) < 0.005 ? '0' : (v > 0 ? '+' : '−') + Math.abs(v).toFixed(2).replace(/\.00$/, '').replace('.', ',');
const money = () => !!settings.showMoney;

/* ---------- Engagement hebdomadaire : une règle mesurable, suivie position par position ----------
   chaque règle renvoie true (tenue), false (rompue) ou null (pas encore évaluable pour cette position) */
const COMMIT = [
  ['stop', '🧭', 'Ne jamais éloigner mon stop', t => !stopWidened(t)],
  ['adds', '➕', 'Aucun renfort hors règle', t => !addViolation(t)],
  ['limits', '🛑', 'Aucune entrée hors limites', t => !(t.execBreach || []).length],
  ['prep', '📸', 'Préparer avant d’entrer', t => t.source !== 'retro' && !!t.snapshot?.preExec && !t.snapshot?.legacy],
  ['lot', '⚖️', 'Jamais plus que le lot prévu', t => !lotOverPlan(t)],
  ['proba', '📈', 'Seulement mes setups à forte proba', t => t.tProba ? t.tProba === 'high' : null],
  ['seq', '🔁', 'Pas d’entrée juste après une perte ou un coup d’émotion', t => !riskContext(execTsOf(t), t.id).length],
  ['signal', '⏳', 'Attendre mon signal avant d’entrer', t => t.close?.confirm && t.close.confirm !== 'na' ? t.close.confirm !== 'skipped' : null],
  ['plan', '📋', 'Suivre mon plan jusqu’à la sortie', t => t.close?.plan ? t.close.plan === 'yes' : null],
  ['secure', '💰', 'Ne pas rendre un profit latent', t => t.tLatent === 'profit' && t.tSecure ? !['gave', 'lost'].includes(t.tSecure) : null]
];
const ruleOf = k => COMMIT.find(r => r[0] === k);
function commitStatus(c) {
  const R = c && ruleOf(c.rule);
  if (!R) return null;
  const s0 = toTs(c.since), e0 = s0 + 7 * 864e5;
  const ev = trades.filter(t => isExec(t) && execTsOf(t) >= s0 && execTsOf(t) < e0).map(t => [t, R[3](t)]);
  const kept = ev.filter(x => x[1] === true).length, broke = ev.filter(x => x[1] === false).map(x => x[0]), wait = ev.filter(x => x[1] === null).length, of = kept + broke.length;
  const over = Date.now() >= e0;
  return { R, kept, broke, of, wait, over, daysLeft: Math.max(0, Math.ceil((e0 - Date.now()) / 864e5)), tone: broke.length ? 'bad' : of ? 'ok' : '', pct: of ? Math.round(100 * kept / of) : null };
}
/* la règle la moins tenue sur 30 jours (au moins 2 cas) : celle qui mérite l'engagement */
function commitSuggest() {
  const rec = trades.filter(t => isExec(t) && execTsOf(t) >= Date.now() - 30 * 864e5);
  let best = null;
  COMMIT.forEach(R => { const v = rec.map(R[3]).filter(x => x !== null), bad = v.filter(x => !x).length; if (v.length < 2 || !bad) return; const rate = bad / v.length; if (!best || rate > best.rate) best = { R, rate, bad, n: v.length }; });
  return best;
}
function goCommit() { go('evolution'); setTimeout(() => setETab('week'), 60); }
function commitStatusHtml(st, c) {
  const bar = st.of ? `<div class="cm-bar"><i style="width:${100 * st.kept / st.of}%;background:var(--green)"></i><i style="width:${100 * st.broke.length / st.of}%;background:var(--red)"></i></div>` : '';
  const head = st.over ? `Semaine terminée : <b>${st.kept}/${st.of}</b> tenue${st.kept > 1 ? 's' : ''}${st.pct !== null ? ` (${st.pct} %)` : ''}` : st.of ? `<b>${st.kept}/${st.of}</b> tenue${st.kept > 1 ? 's' : ''}` : 'Aucune position évaluée pour l’instant';
  const brk = st.broke.slice(0, 3).map(t => `<button type="button" class="ghost small-btn" data-cm-open="${t.id}">✗ ${esc(t.tInstrument || '—')} · ${esc(new Date(execTsOf(t)).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }))}</button>`).join('');
  return `<div style="font-size:15px;margin-top:2px">${st.R[1]} <b>${esc(st.R[2])}</b></div>${c.text ? `<p class="hint" style="margin:2px 0 0">« ${esc(c.text)} »</p>` : ''}
    ${bar}<div style="font-size:13px">${head}${st.over ? '' : ` · <span class="hint">encore ${st.daysLeft} j</span>`}${st.wait ? ` · <span class="hint">${st.wait} à évaluer au bilan</span>` : ''}</div>
    ${brk ? `<div class="cm-hist">${brk}</div>` : ''}`;
}
function renderWeek() {
  if (document.activeElement && document.activeElement.id === 'weekCommit') return;
  const wk = inDays(7, -1), prev = inDays(14, 7), cl = wk.filter(isClosed);
  const pnl = sumPnl(wk), r = sumR(wk), rPrev = sumR(prev);
  const planSet = cl.filter(t => t.close.plan), planYes = planSet.filter(t => t.close.plan === 'yes').length;
  const planPct = planSet.length ? Math.round(100 * planYes / planSet.length) : null;
  const wkSc = cl.filter(t => !processScore(t).pending), wkOk = wkSc.filter(t => processScore(t).n === 5).length, wkDisc = wkSc.length ? wkSc.reduce((a, t) => a + processScore(t).n, 0) / wkSc.length : null;
  const rates = [['plan respecté', 'plan', 'yes'], ['lecture juste', 'read', 'ok'], ['exécution correcte', 'exec', 'ok'], ['signal donné', 'confirm', 'given']]
    .map(([l, k, g]) => { const rt = cl.filter(t => t.close[k] && t.close[k] !== 'na'); return rt.length >= 2 ? { l, p: rt.filter(t => t.close[k] === g).length / rt.length, n: rt.length, g: rt.filter(t => t.close[k] === g).length } : null; })
    .filter(Boolean);
  const PRS = { entry: 'Prise de position', flow: 'Déroulé', secure: 'Sécurisation', exit: 'Sortie', risk: 'Risque' };
  const pride = PRIDE.map(([k]) => {
    const rt = cl.filter(t => t.close.pride?.[k]);
    if (!rt.length) return { k, l: PRS[k], p: null, n: 0 };
    const g = rt.filter(t => t.close.pride[k] === 'good').length;
    return { k, l: PRS[k], p: Math.round(100 * g / rt.length), n: rt.length, g };
  });
  pride.filter(x => x.p !== null && x.n >= 2).forEach(x => rates.push({ l: 'fier : ' + x.l.toLowerCase(), p: x.p / 100, n: x.n, g: x.g }));
  rates.sort((a, b) => b.p - a.p);
  const goodRate = rates.find(x => x.p >= 0.7);
  const moved = wk.filter(stopWidened).length;
  const good = goodRate ? `${goodRate.l} ${goodRate.g}/${goodRate.n}` : (wk.length && !moved ? 'Aucun stop éloigné' : '');
  let worst = null;
  WEAK.forEach(([label, f, act]) => {
    const base = wk.filter(weakBase(label)), m = base.filter(f);
    if (!m.length) return;
    const rate = m.length / base.length;
    if (!worst || rate > worst.rate || (rate === worst.rate && m.length > worst.n)) worst = { label, act, n: m.length, of: base.length, rate, cost: sumPnl(m) };
  });
  const weakPride = pride.filter(x => x.p !== null && x.p < 70).sort((a, b) => a.p - b.p)[0];
  /* histogramme sur 7 jours */
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5); days.push({ k: d.toLocaleDateString('sv'), w: d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '') }); }
  const byDay = days.map(d => { const ts = cl.filter(t => dayOf(closeTsOf(t)) === d.k), ps = ts.map(processScore); return { ...d, n: ts.length, ok: ps.filter(x => !x.pending && x.n === 5).length, ko: ps.filter(x => !x.pending && x.n < 5).length, pe: ps.filter(x => x.pending).length }; });
  const mx = Math.max(1, ...byDay.map(d => d.n));
  /* chaque jour : combien de positions, et combien conformes (vert), hors règle (rouge), bilan à faire (gris) */
  const hist = `<div class="hist">${byDay.map(d => { const h = n => Math.round(n / mx * 90); return `<div class="hcol"><b class="${d.n && d.ok === d.n ? 'tc-ok' : d.ko ? 'tc-bad' : ''}">${d.n ? `${d.ok}/${d.n}` : ''}</b><div class="hstk" style="height:${d.n ? Math.max(6, h(d.n)) : 3}px">${d.n ? `${d.ko ? `<i class="bg-bad" style="flex:${d.ko}"></i>` : ''}${d.pe ? `<i class="bg-pe" style="flex:${d.pe}"></i>` : ''}${d.ok ? `<i class="bg-ok" style="flex:${d.ok}"></i>` : ''}` : '<i></i>'}</div><span>${esc(d.w)}</span></div>`; }).join('')}</div><div class="hleg"><span><u class="bg-ok"></u>conformes</span><span><u class="bg-bad"></u>hors règle</span><span><u class="bg-pe"></u>bilan à faire</span></div>`;
  const prideBars = pride.filter(x => x.p !== null).map(x => `<div class="brow"><div>${x.l}</div><div class="bt"><i class="${x.p === null ? '' : 'b-' + (x.p >= 70 ? 'ok' : x.p >= 40 ? 'warn' : 'bad')}" style="width:${x.p || 0}%"></i></div><div class="bv">${x.p === null ? '—' : x.p + '%'}</div></div>`).join('');
  const commit = String(settings.weekly || '');
  const ins = (cls, ic, lab, html) => `<div class="insight ${cls}"><span class="ins-ic">${ic}</span><div style="flex:1;min-width:0"><small>${lab}</small><div>${html}</div></div></div>`;
  $('weekCard').innerHTML = `
    <h3 class="sec-title">📅 7 jours</h3>
    <div class="sh-grid wk-tiles">
      <div class="sh-t ${!wkSc.length ? '' : wkOk === wkSc.length ? 'ok' : wkOk / wkSc.length >= 0.7 ? 'warn' : 'bad'}"><small>Dans tes règles</small><b class="${!wkSc.length ? '' : wkOk === wkSc.length ? 'tc-ok' : wkOk / wkSc.length >= 0.7 ? 'tc-warn' : 'tc-bad'}">${wkSc.length ? `${wkOk} sur ${wkSc.length}` : '—'}</b><span>${wkDisc !== null ? `discipline ${wkDisc.toFixed(1).replace('.', ',')}/5` : 'aucun bilan cette semaine'}</span></div>
      <div class="sh-t"><small>Résultat sur 7 jours</small><b class="${r > 0 ? 'tc-ok' : r < 0 ? 'tc-bad' : ''}">${rR(r)}</b><span>${money() ? sg(pnl) + ' · ' : ''}${Number.isFinite(rPrev) && prev.length ? `semaine d’avant : ${rR(rPrev)}` : `${wk.length} position${wk.length > 1 ? 's' : ''}`}</span></div>
    </div>
    ${planPct !== null ? `<div class="xs-pr" style="margin:2px 0 6px"><span>📋 Plan respecté</span><div class="sh-bar"><i class="${planPct >= 70 ? 'ok' : 'bad'}" style="width:${planPct}%"></i></div><b>${planYes} sur ${planSet.length}</b></div>` : ''}
    ${cl.length ? `<div class="esub">Jour par jour</div>${hist}` : '<p class="hint" style="margin:8px 0;text-align:center">Aucune position clôturée ces 7 derniers jours.</p>'}
    ${wk.length ? `
      ${ins('ok', '✅', 'Bien', good ? `<b>${esc(good)}</b>` : '—')}
      ${!worst ? '' : ins(worst ? 'bad' : 'ok', worst ? '⚠️' : '✅', 'Coûte', worst ? `<b>${esc(worst.label)}</b> · ${worst.n}/${worst.of} (${Math.round(worst.rate * 100)} %)${worst.of < 3 ? ' <span class="hint">· trop peu de cas pour conclure</span>' : ''} · ${worst.cost < 0 ? `<span class="tc-bad">${sg(worst.cost)}</span>` : '<span class="hint">rien coûté cette fois : la règle tient quand même</span>'}` : '—')}
      ${ins('info', '🎯', 'Piste', esc(worst ? worst.act : 'Même discipline.'))}
      ${(() => { const c = cl.filter(t => Number(t.close.pnl) < 0 && !processScore(t).pending && processScore(t).n === 5).length; return c ? ins('ok', '🧼', 'Pertes propres', `<b>${c}</b> perte${c > 1 ? 's' : ''} encaissée${c > 1 ? 's' : ''} en respectant tout le plan : c’est de la discipline, pas un échec.`) : ''; })()}
      ${weakPride ? ins('warn', '👎', 'Point faible', `<b>${esc(weakPride.l)}</b> · ${weakPride.p} % de fierté`) : ''}
      ${pride.some(x => x.p !== null) ? `<div class="esub">Fierté</div>${prideBars}` : ''}` : ''}
    ${(() => {
      const c = settings.commit || null, st = commitStatus(c), sug = commitSuggest(), hist = (settings.commitHist || []).slice(-4).reverse();
      const pick = c && st && !st.over ? c.rule : (sug ? sug.R[0] : '');
      const chip = R => `<button type="button" class="chip ${R[0] === pick ? 'on' : ''} ${sug && sug.R[0] === R[0] ? 'sug' : ''}" data-cm="${R[0]}">${R[1]} ${esc(R[2])}</button>`;
      const lead = sug ? sug.R : ruleOf(pick);
      const form = `<div id="cmRules">${lead ? `<div class="cm-rules">${chip(lead)}</div>${sug ? `<p class="hint" style="margin:6px 0 0">⚑ La règle que tu as le moins tenue : rompue ${sug.bad} fois sur ${sug.n} en 30 jours.</p>` : ''}
        <details class="cm-more"><summary class="hint">Autre règle (${COMMIT.length - 1})</summary><div class="cm-rules">${COMMIT.filter(R => R !== lead).map(chip).join('')}</div></details>` : `<div class="cm-rules">${COMMIT.map(chip).join('')}</div>`}</div>
        <label style="margin-top:10px">Comment je vais m’y prendre <span class="hint">(facultatif)</span></label>
        <textarea id="weekCommit" rows="2" placeholder="${esc(worst ? worst.act : 'Ex. : si je veux éloigner mon stop, je clôture et je repars d’une fiche.')}">${esc(c && st && !st.over ? c.text || '' : '')}</textarea>
        <div class="actions" style="margin-top:8px"><button type="button" id="weekSave">${st && !st.over ? 'Changer d’engagement' : 'M’engager pour 7 jours'}</button></div>`;
      const legacy = !st && commit ? `<p style="margin:4px 0 0">« ${esc(commit)} »</p><p class="hint" style="margin:4px 0 0">Pas mesurable tel quel : choisis la règle qui le traduit.</p>` : '';
      const histH = hist.length ? `<div class="cm-hist">${hist.map(h => { const R = ruleOf(h.rule); return R ? `<span class="badge ${h.of ? (h.kept === h.of ? 'ok' : 'bad') : ''}" title="${esc(R[2])} · depuis le ${esc(new Date(h.since).toLocaleDateString('fr-FR'))}">${R[1]} ${h.of ? h.kept + '/' + h.of : '—'}${h.changed ? ' · changé' : ''}</span>` : ''; }).join('')}</div>` : '';
      return `<div class="insight ${st ? (st.over ? (st.broke.length ? 'bad' : st.of ? 'ok' : 'info') : st.broke.length ? 'bad' : 'info') : 'info'}" style="margin-top:12px"><span class="ins-ic">🤝</span><div style="flex:1;min-width:0">
        <small>${st ? (st.over ? 'Engagement · bilan' : 'Engagement en cours') : 'Engagement pour 7 jours'}</small>
        ${st ? commitStatusHtml(st, c) : legacy}
        ${st && !st.over ? `<details class="cm-edit" style="margin-top:8px"><summary class="hint">Modifier l’engagement</summary>${form}</details>` : `<div style="margin-top:${st || legacy ? 10 : 2}px">${st ? '<div class="hint" style="margin-bottom:2px">Nouvel engagement :</div>' : ''}${form}</div>`}
        ${histH ? `<div class="hint" style="margin-top:10px">Précédents</div>${histH}` : ''}
      </div></div>`;
    })()}`;
  { const d = settings.lastExport ? (Date.now() - toTs(settings.lastExport)) / 864e5 : Infinity;
    if ((trades.length || analyses.length) && d >= 7) $('weekCard').querySelector('.sec-title').insertAdjacentHTML('afterend', `<div class="insight warn" style="margin-top:12px"><span class="ins-ic">💾</span><div style="flex:1;min-width:0"><small>Clore la semaine</small><div>${d === Infinity ? 'Aucune sauvegarde' : `Dernière sauvegarde il y a ${Math.floor(d)} j`} : tout ton historique n’est que sur ce téléphone.</div><button type="button" class="small-btn" style="margin-top:8px" onclick="$('export').click()">Exporter maintenant</button></div></div>`); }
  $('cmRules').onclick = e => { const b = e.target.closest('[data-cm]'); if (!b) return; $('cmRules').querySelectorAll('[data-cm]').forEach(x => x.classList.toggle('on', x === b)); };
  $('weekCard').querySelectorAll('[data-cm-open]').forEach(b => b.onclick = () => { go('journal'); showT(b.dataset.cmOpen); });
  $('weekSave').onclick = async () => {
    const rule = $('cmRules').querySelector('.on')?.dataset.cm;
    if (!rule) { toast('Choisis la règle sur laquelle tu t’engages.', true); return; }
    const text = $('weekCommit').value.trim(), prev = settings.commit, st = commitStatus(prev);
    if (st && !st.over && prev.rule === rule && (prev.text || '') === text) { toast('C’est déjà ton engagement en cours.'); return; }
    const hist = [...(settings.commitHist || [])];
    /* l'ancien engagement est archivé avec son score réel, même s'il est changé en cours de route */
    if (st) hist.push({ rule: prev.rule, text: prev.text || '', since: prev.since, kept: st.kept, of: st.of, changed: !st.over });
    try {
      await patchSettings({ commit: { rule, text, since: new Date().toISOString() }, commitHist: hist.slice(-12), weekly: ruleOf(rule)[2] + (text ? ' · ' + text : '') });
      toast('Engagé pour 7 jours : ' + ruleOf(rule)[2].toLowerCase() + '.');
      document.activeElement?.blur();
      renderEvolution(); renderHome();
    } catch (err) { toast('Erreur : ' + err.message, true); }
  };
}

function renderRemind() {
  const now = Date.now(), days = iso => iso ? (now - toTs(iso)) / 864e5 : Infinity, items = [];
  if (inDays(7, -1).length && days(settings.lastReview) >= 7)
    items.push('<div class="todo-row"><span><b>📋 Relecture de la semaine</b><small>Parcours ton bilan, fixe ton engagement.</small></span><button type="button" class="small-btn" id="hReviewBtn">Faire</button></div>');
  if (trades.length + analyses.length && days(settings.lastExport) >= 7)
    items.push(`<div class="todo-row"><span><b>💾 Sauvegarde</b><small>${settings.lastExport ? 'Dernier export il y a ' + Math.floor(days(settings.lastExport)) + ' j' : 'Aucun export'} · données sur cet appareil uniquement</small></span><button type="button" class="small-btn" id="hExportBtn">Exporter</button></div>`);
  const box = $('hRemind');
  box.className = 'tl-list' + (items.length ? '' : ' hide');
  box.style.marginTop = '10px';
  box.innerHTML = items.join('');
  const rb = $('hReviewBtn'), eb = $('hExportBtn');
  if (rb) rb.onclick = async () => {
    try { await patchSettings({ lastReview: new Date().toISOString() }); } catch {}
    go('evolution');
  };
  if (eb) eb.onclick = () => $('export').click();
}

var prepTab = 'pos';
function setPrepTab(tab) {
  if (tab === 'exec') { go('exec'); return; }
  prepTab = tab;
  $('prepPos').classList.toggle('hide', tab !== 'pos');
  $('prepAna').classList.toggle('hide', tab !== 'ana');
  document.querySelectorAll('#prepTabs [data-pt]').forEach(b => b.classList.toggle('on', b.dataset.pt === tab));
  syncDock();
  window.scrollTo(0, 0);
  requestAnimationFrame(growAll);
}
$('prepTabs').onclick = e => {
  const b = e.target.closest('[data-pt]');
  if (b) setPrepTab(b.dataset.pt);
};

/* pertes consécutives du jour (les plus récentes d’abord ; un gain ou un nul casse la série) */
function lossStreak() {
  const k = new Date().toLocaleDateString('sv');
  const cl = trades.filter(t => isClosed(t) && new Date(closedTs(t)).toLocaleDateString('sv') === k).sort((a, b) => closedTs(b) - closedTs(a));
  let n = 0;
  for (const t of cl) { if (Number(t.close.pnl) < 0) n++; else break; }
  return n;
}
function dayLoss(d) { return Math.max(0, -d.pnl) + d.exposed; }

function validateBackup(d) {
  const okRec = x => x && typeof x === 'object' && typeof x.id === 'string' && x.id.length > 0;
  if (!d || !Array.isArray(d.trades) || !d.trades.every(okRec)) throw new Error('Fichier invalide : positions illisibles.');
  if (d.analyses !== undefined && (!Array.isArray(d.analyses) || !d.analyses.every(okRec))) throw new Error('Fichier invalide : analyses illisibles.');
  const a = d.acts || d.activations || [];
  if (!Array.isArray(a)) throw new Error('Fichier invalide : relevés illisibles.');
}
function dbRestore(data) {
  dataRev++;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['trades', 'analyses', 'meta'], 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Écriture impossible'));
    tx.onabort = () => reject(tx.error || new Error('Transaction annulée'));
    const T = tx.objectStore('trades'), A = tx.objectStore('analyses'), M = tx.objectStore('meta');
    T.clear();
    A.clear();
    data.trades.forEach(t => T.put(t));
    (data.analyses || []).forEach(x => A.put(x));
    M.put({ id: 'acts', items: data.acts || data.activations || [] });
    if (data.settings) M.put({ ...data.settings, id: 'settings' });
    if (data.drawings && typeof data.drawings === 'object') { M.put({ id: 'cvDraws', byInst: data.drawings }); if (typeof CV !== 'undefined') CV.drAll = null; }
  });
}
