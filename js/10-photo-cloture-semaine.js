/* ==========================================================================
   15. PHOTOGRAPHIE DE PRÉPARATION (figée) ET QUATRE VERDICTS
   ========================================================================== */
const SNAP_LABELS = {
  tInstrument: 'Instrument', tDirection: 'Direction', tMode: 'Mode', tScZ: 'Zone de scalp', tEntryType: "Type d'entrée",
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
  if (t.source === 'retro') { box.innerHTML = '<p class="hint" style="margin:0">Prise sans fiche : pas de préparation à comparer.</p>'; return; } /* rien n'avait été prévu : ni « conforme », ni « écart » */
  if (!sn) { box.innerHTML = '<div class="empty">Aucune photographie pour cette position.</div>'; return; }
  const f = sn.fields, tr = (x, n = 90) => { x = String(x ?? '').trim(); return x.length > n ? x.slice(0, n) + '…' : x; };
  const row = (label, body, cls = '') => `<div class="item ${cls ? 't-' + cls[0] : ''}"><b>${esc(label)}${cls ? ` <span class="badge ${cls[0]}">${esc(cls[1])}</span>` : ''}</b><small>${body}</small></div>`;
  const ea = num(f.tEntryPlan), er = num(t.tEntryFirst || t.tEntryActual);
  const slip = Number.isFinite(ea) && Number.isFinite(er) ? (Math.abs(er - ea) < 1e-9 ? ' · entrée pile au prix prévu' : ` · écart d’entrée ${+(er - ea).toFixed(5)} (${frN(((er - ea) / ea * 100), 2)} %)`) : '';
  const execInfo = t.tExecAt ? ` · exécutée à ${new Date(t.tExecAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}${toTs(sn.takenAt) ? ` (${Math.round((new Date(t.tExecAt) - new Date(sn.takenAt)) / 60000)} min après la photographie)` : ''}` : '';
  const moved = f.tStop.trim() && String(t.tStop || '').trim() && f.tStop.trim() !== String(t.tStop).trim();
  const lotOver = lotOverPlan(t, f.tLotPlan);
  const pv = pvMap()[String(f.tInstrument).trim().toUpperCase()], es = num(stop0(t));
  const realRisk = pv && Number.isFinite(er) && Number.isFinite(es) && Number(t.tLotActual) > 0 ? Math.abs(er - es) * Number(t.tLotActual) * pv : NaN;
  const riskOver = Number.isFinite(realRisk) && realRisk > Number(f.tRisk) * 1.05;
  const changed = SNAP_FIELDS.filter(k => String(f[k] ?? '').trim() !== String(t[k] ?? '').trim());
  const kind = sn.legacy ? ['warn', 'reconstituée'] : sn.preExec ? ['ok', 'prise avant exécution'] : ['bad', 'prise après exécution'];
  box.innerHTML =
    (compact && kind[0] === 'ok' ? '' : `<div class="row" style="margin-top:0"><span class="badge ${kind[0]}">${kind[1]}</span>${compact ? '' : '<span class="badge" id="snapInt">intégrité…</span>'}<small class="hint">${toTs(sn.takenAt) ? `figée le ${evWhen(sn.takenAt)}` : ''}</small></div>`) +
    (compact ? '' : posRuler(t) ? `<div class="mg-ruler" style="margin-top:10px">${posRuler(t)}</div>` : '') +
    `<div style="margin-top:8px">${planVsRealHtml(t)}</div>` +
    (!compact && (execInfo || slip) ? `<p class="hint" style="margin:6px 0 0">${esc((slip + execInfo).replace(/^ · /, ''))}</p>` : '') +
    (!compact && changed.length ? `<details class="dt snapchg"><summary>✏️ ${changed.length} champ${changed.length > 1 ? 's' : ''} modifié${changed.length > 1 ? 's' : ''} depuis la photographie</summary>${changed.map(k => `<div class="sc-row"><b>${esc(SNAP_LABELS[k])}</b><span>${esc(tr(f[k]) || '—')}</span><i>→</i><span>${esc(tr(t[k]) || '—')}</span></div>`).join('')}</details>` : '') +
    (compact ? '' : `<details class="dt"><summary>Voir la préparation figée</summary>${SNAP_FIELDS.filter(k => String(f[k] ?? '').trim()).map(k => `<p style="margin:6px 0"><b>${esc(SNAP_LABELS[k])}</b><br>${esc(f[k]).replace(/\n/g, '<br>')}</p>`).join('') || '<p class="hint">Fiche vide au moment de la photographie.</p>'}</details>`);
  if (compact) return;
  const ok = await verifySnap(sn), b = $('snapInt');
  if (b) { b.textContent = ok === null ? 'intégrité non vérifiable' : ok ? 'intégrité vérifiée' : 'altérée'; b.className = 'badge ' + (ok === null ? '' : ok ? 'ok' : 'bad'); }
}


/* ==========================================================================
   16. CLÔTURE EXPRESS, MODE RAPIDE
   ========================================================================== */
var prepMissing = [], prepTodo = [];
function applyFast() { $('prepare').classList.remove('fast'); }

function passStatus(t, st) {
  if (!st) return true;
  if (st === 'open') return !isClosed(t) && !!String(t.tEntryActual || '').trim();
  if (st === 'prep') return !isClosed(t) && !String(t.tEntryActual || '').trim();
  if (st === 'retro') return t.source === 'retro';
  if (st === 'review') return reviewQueue().some(x => x.id === t.id);
  if (st === 'impulse') return t.tPrep === 'impulse';
  if (st === 'done') return isClosed(t);
  if (st === 'skip') return false; /* rangées à part (skipped) */
  if (st === 'ok' || st === 'ko' || st === 'bil') return isClosed(t) && jTone(t) === { ok: 'ok', ko: 'bad', bil: 'wait' }[st]; /* couleurs du Journal */
  if (st === 'today') { const k = new Date().toLocaleDateString('sv'); return [dayOf(execTsOf(t)), isClosed(t) ? dayOf(closeTsOf(t)) : ''].includes(k); }
  return true;
}

const SKIP_R = [['risk', '⚠️ Situation à risque'], ['signal', '📡 Signal pas venu'], ['gone', '🏃 Prix parti sans moi'], ['chart', '🤔 Le graphique me fait douter'], ['fear', '✋ J’ai eu peur d’y aller'], ['doubt', '🤔 J’ai renoncé (doute)'], ['state', '🔥 État pas bon'], ['limit', '🛑 Limite du jour'], ['invalid', '📉 Scénario invalidé / contexte changé'], ['other', '↔ Autre']];
const SKIP_OLD = ['doubt']; /* mélangeait le graphique et la peur : plus proposée depuis le 28/12, les anciennes fiches gardent leur mot */
function xcHtml(t, compact) {
  const noExec = !String(t.tEntryActual || '').trim(), OA = typeof ordAvail === 'function' && ordAvail(), LK = !noExec && typeof opLinked === 'function' && opLinked(t);
  /* ordre déjà chez cTrader : ni « exécuté » (il le dira), ni « pas prise » (l'ordre partirait quand même) → on gère l'ordre d'abord */
  if (noExec && OA && ordPendOf(t)) return `<div class="xc row" style="margin-top:8px"><span class="badge warn">${t.ctOrd.status === 'reserve' ? 'En réserve' : t.ctOrd.kind === 'line' ? 'Attend ta ligne' : `Attend ${t.ctOrd.price ? esc(pxTxt(t.ctOrd.price)) : 'un prix'}`}</span><button type="button" class="ghost small-btn" data-graph-t="${t.id}">📈 Graph</button><button type="button" class="small-btn" data-ord-manage="${t.id}">${t.ctOrd.status === 'reserve' ? 'La voir' : 'Gérer l’ordre'}</button></div>`;
  const dead = noExec && paState(idAs(t))[0] === 'bad'; /* le prix est parti sans lui : ce qu'on lui tend d'abord, c'est « Pas prise » (01/01) */
  return `<div class="xc row" style="margin-top:8px">
    ${noExec && OA ? `<button type="button" class="small-btn ${dead ? 'ghost' : 'btn-green'}" data-ord-go="${t.id}">⚡ Passer l’ordre</button><button type="button" class="${dead ? '' : 'ghost '}small-btn" data-xc-open="sk">🚫 Pas prise</button>` : noExec ? `<button type="button" class="small-btn" data-xc-open="ex">Exécuté</button><button type="button" class="ghost small-btn" data-xc-open="sk">🚫 Pas prise</button>` : `<button type="button" class="small-btn xc-go" data-xc-go="s2" data-id="${t.id}">${LK ? '📋 Voir la fiche' : '🧭 Gérer'}</button>${LK ? '' : `<button type="button" class="small-btn" data-xc-open="cl">${compact ? '🏁 Clôturer' : '🏁 Clôture express'}</button>${compact ? '' : `<button type="button" class="ghost small-btn" data-xc-go="s3" data-id="${t.id}">Clôture complète ›</button>`}`}`}
    ${noExec ? `<div class="xc-panel hide" data-panel="sk" data-id="${t.id}">
      <label>Pourquoi ne l’as-tu pas prise ?</label>
      <div class="sk-r xseg" data-g="skr">${SKIP_R.filter(([k]) => !SKIP_OLD.includes(k)).map(([k, l]) => `<button type="button" data-v="${k}">${l}</button>`).join('')}</div>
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
      <div class="xseg" data-g="plan"><button type="button" data-v="yes">Oui</button><button type="button" data-v="partial">En partie</button><button type="button" data-v="no">Non</button></div>
      <label>État à la clôture</label>
      <div class="xseg" data-g="emo"><button type="button" data-v="calm">😌 Calme</button><button type="button" data-v="tense">😬 Tendu</button><button type="button" data-v="hot">🔥 Chaud</button></div>
      <label>Comment s’est-elle clôturée ?</label>
      <div class="xseg" data-g="how"><button type="button" data-v="tp">🎯 TP auto</button><button type="button" data-v="sl">🛑 Stop auto</button><button type="button" data-v="trail">🪜 Suiveur</button><button type="button" data-v="be">🔒 BE</button><button type="button" data-v="manual">✋ Manuelle</button></div>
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
      if (DISC_SKIP.includes(reason)) fwPassed({ signal: 'Le signal n’est pas venu', state: 'Ton état n’était pas bon', limit: 'Ta limite était atteinte', invalid: 'Le scénario ne tenait plus' }[reason] || 'Rangée dans « Pas prises »');
      else if (reason === 'fear') toast(sitGreen(rec) ? 'Noté. Elle était au feu vert : la prochaine, à la taille prévue.' : 'Noté. Elle n’était pas au feu vert : la laisser ne t’a rien fait rater de ton plan.');
      else toast(`Notée comme pas prise. Tu as ${plur(skipped.length, 'position abandonnée')} dans Journal, Finies.`);
    } catch (err) { toast('Erreur : ' + err.message, true); }
    return;
  }
  if (ok.dataset.xcOk === 'ex') {
    const entry = panel.querySelector('[data-f=entry]').value.trim(), lot = panel.querySelector('[data-f=lot]').value.trim();
    if (!entry) { toast('Indique l’entrée réelle.', true); return; }
    const br = isExec(t0) ? [] : execBreaches({ ...t0, tEntryActual: entry, tLotActual: lot });
    const sg = isExec(t0) ? { v: 'go', keys: [], q: null } : await sitGate({ ...t0, tEntryActual: entry, tLotActual: lot });
    if (sg.v === 'cancel') return;
    if (sg.v === 'skip') { try { await skipTrade(t0, 'risk'); fwPassed('Rangée dans « Pas prises »'); } catch (err) { toast('Erreur : ' + err.message, true); } return; }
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
    msg = 'Position clôturée. Plus tard, relis ce qu’a fait le marché : elle t’attend sur l’Accueil, dans « À faire ».';
  }
  try {
    await dbPut('trades', updated);
    upsert(trades, updated);
    renderAll();
    toast(msg);
  } catch (err) { toast('Erreur : ' + err.message, true); }
};
$('jWait').addEventListener('click', xcHandler);
$('hTodo').addEventListener('click', xcHandler);

/* --- accueil --- */
function dirHtml(t) {
  const c = t.tDirection === 'Achat' ? 'dir-buy' : t.tDirection === 'Vente' ? 'dir-sell' : '';
  return `<span class="${c}">${t.tDirection === 'Achat' ? '▲ ' : t.tDirection === 'Vente' ? '▼ ' : ''}${esc(t.tDirection || '—')}</span>`;
}
/* étape d'une position : ① entrée · ② gestion en cours · ③ clôture & sortie · ④ bilan */
function phaseOf(t) {
  const ex = !!String(t.tEntryActual || '').trim(), cl = isClosed(t);
  const exitDone = cl && !!(t.exitm || {}).how;
  const bil = cl && !!t.close?.plan; /* une seule réponse obligatoire ; le reste est facultatif */
  return { done: [ex, cl, exitDone, bil], cur: !ex ? 1 : !cl ? 2 : !exitDone ? 3 : !bil ? 4 : 5, ex, cl };
}
function phaseHtml(t, big) {
  const p = phaseOf(t), L = [p.ex ? 'Entrée' : 'À exécuter', 'Gestion en cours', 'Clôture & sortie', 'Bilan'];
  const steps = L.map((l, i) => `<span class="ph ${p.done[i] ? 'done' : p.cur === i + 1 ? 'cur' + (i >= 2 ? ' warn' : '') : ''}">${p.done[i] ? '✓' : '①②③④'[i]} ${l}</span>`).join('<i></i>');
  if (!big) return `<div class="phase">${steps}</div>`;
  const msg = p.cur === 1 ? 'Préparée, pas encore exécutée : à l’entrée, saisis ton prix réel et touche ⚡.'
    : p.cur === 2 ? `Position ouverte${t.tExecAt ? ' depuis ' + fmtDur((Date.now() - toTs(t.tExecAt)) / 6e4) : ''} : tu es en gestion. Le jour où tu sors, passe à l’étape « Sortie ».`
    : p.cur === 3 ? 'Clôturée : il reste la gestion de la sortie (comment tu es sorti, ce qu’a fait le marché).'
    : p.cur === 4 ? 'Il reste ton bilan : deux questions.' : 'Fiche complète.';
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
  const today = jToday;
  if (pgHit(d.pnl)) return { tone: 'bad', text: `${pgBlock(d.pnl)}.`, btn: 'Relire mes positions du jour', run: today };
  const tight = pgDayF() !== null || !!pgCap(); /* ligne montée ou resserrée par ses gains : une seule position peut la remplir. Ce n'est pas « fini » tant que rien n'est perdu : si elle finit bien, la place revient */
  if (loss && tight && Math.max(0, -d.pnl) >= loss - .004) return { tone: 'bad', text: `Ligne d’arrêt du jour touchée (−${Math.round(loss)} ${cuS()}) : elle était resserrée, ${pgCapWhy() || 'par tes gains'}. Pas de nouvelle entrée.`, btn: 'Relire mes positions du jour', run: today };
  if (loss && !tight && dayLoss(d) >= loss) return { tone: 'bad', text: `Ligne d’arrêt du jour atteinte (pire cas) : perte ${Math.max(0, -d.pnl).toFixed(0)} + risque ouvert au stop ${d.exposed.toFixed(0)} / ${loss}. Pas de nouvelle entrée.`, btn: 'Relire mes positions du jour', run: today };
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
  if (toClose.length) return { tone: 'warn', text: toClose.length > 1 ? `${toClose.length} positions en cours : gère-les avec ton plan, puis clôture-les.` : '1 position en cours : gère-la avec ton plan, puis clôture-la.', btn: 'Gérer', run: () => hmGo('live') };
  const rcx = riskContext(Date.now(), '');
  if (rcx.length) return { tone: 'warn', text: `Séquence à risque : ${[...new Set(rcx.map(c => c.label))].join(' + ')} récent(e). C’est le moment où le cerveau veut se refaire : pas de trade à faible avantage.` };
  const opp = (idLive().find(o => (o.st === 'came' || o.st === 'opp') && !o.dead) || {}).a;
  if (opp && actAge() <= cfgN('fresh')) return { tone: 'ok', text: `Idée à préparer : ${anaTitle(opp)}.`, btn: '＋ Préparer cette position', run: () => positionFromAnalysis(opp.id) };
  { const D = bkDue(); if (trades.length + analyses.length >= 3 && D.due) return { tone: 'ok', text: `💾 ${D.txt}.`, btn: 'Sauvegarder en un geste', run: exportBackup }; }
  const rvN = rvDaily().today.length;
  if (rvN) return { tone: 'ok', text: `🔍 ${plur(rvN, 'sortie')} à relire aujourd’hui : deux touches chacune, et tes stats de sortie se construisent.`, btn: 'Relire maintenant', run: () => { rvOpen = true; renderHome(); setTimeout(() => ($('hTodo').querySelector('[data-rv]') || $('hTodo')).scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); } };
  { const sk = sitsNow({}); if (sk.length) return { tone: 'warn', text: `⚠️ ${SIT_DEF[sk[0]][1]}${sk.length > 1 ? ' + ' + plur(sk.length - 1, 'autre') : ''} : prépare seulement un trade de ton plan.`, btn: '＋ Préparer une position', run: newTrade }; }
  return { tone: 'ok', text: 'Tout est en ordre.', btn: '＋ Préparer une position', run: newTrade };
}
function topWeakness(days = 30) {
  const since = days ? Date.now() - days * 864e5 : -Infinity;
  const rec = trades.filter(t => closeTsOf(t) >= since);
  const defs = [
    ['trade en séquence à risque (perte, frustration, euphorie)', t => riskContext(entryTs(t), t.id).length > 0],
    ['position à faible avantage', t => ['low', 'casino'].includes(t.tProba)],
    ['pas fier de ma prise de position', t => t.close?.pride?.entry === 'bad'],
    ['pas fier du déroulé de la position', t => t.close?.pride?.flow === 'bad'],
    ['pas fier de la sécurisation du capital', t => t.close?.pride?.secure === 'bad'],
    ['pas fier de ma sortie', t => t.close?.pride?.exit === 'bad'],
    ['pas fier de mon respect du risque', t => t.close?.pride?.risk === 'bad'],
    ['profit latent rendu au marché', t => t.tLatent === 'profit' && ['gave', 'lost'].includes(t.tSecure)],
    ['entrée dictée par revanche / peur / impatience', t => (t.tSelf || []).some(k => ['dominated', 'revenge', 'fomo', 'impatience', 'bored', 'quickgain'].includes(k))],
    ['position saisie après coup', t => t.source === 'retro' && !t.scalp],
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
  ['position à faible avantage', t => ['low', 'casino'].includes(t.tProba), 'N’entrer qu’avec un avantage clair : sinon, passer.'],
  ['pas fier de ma prise de position', t => t.close?.pride?.entry === 'bad', 'Relire la condition d’entrée écrite avant d’entrer.'],
  ['pas fier du déroulé de la position', t => t.close?.pride?.flow === 'bad', 'Décider à l’avance quand je touche (ou pas) à la position.'],
  ['pas fier de la sécurisation du capital', t => t.close?.pride?.secure === 'bad', 'Poser le break even dès que le profit latent le permet.'],
  ['pas fier de ma sortie', t => t.close?.pride?.exit === 'bad', 'Écrire la sortie (objectif, invalidation) avant d’entrer.'],
  ['pas fier de mon respect du risque', t => t.close?.pride?.risk === 'bad', 'Ne pas dépasser le lot suggéré.'],
  ['profit latent rendu au marché', t => t.tLatent === 'profit' && ['gave', 'lost'].includes(t.tSecure), 'Poser le break even dès que le profit latent le permet.'],
  ['entrée dictée par revanche / peur / impatience', t => (t.tSelf || []).some(k => ['dominated', 'revenge', 'fomo', 'impatience', 'bored', 'quickgain'].includes(k)), 'Pas d’entrée en mode casino : relevé d’état avant chaque entrée.'],
  ['position saisie après coup', t => t.source === 'retro' && !t.scalp, 'Prépare la position avant d’entrer, même 30 secondes de fiche.'],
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
  ['sortie manuelle avec manque à gagner', t => ['manual', 'trail', 'be'].includes(t.exitm?.how) && exitVerdictOf(t) === 'wrong', 'Laisse travailler ton TP et ton stop : ne coupe pas sans raison écrite à l’avance.'],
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
  ['prep', '📸', 'Préparer avant d’entrer', t => t.scalp ? null : t.source !== 'retro' && !!t.snapshot?.preExec && !t.snapshot?.legacy],
  ['lot', '⚖️', 'Jamais plus que le lot prévu', t => !lotOverPlan(t)],
  ['proba', '📈', 'Seulement mes setups à fort avantage', t => t.tProba ? t.tProba === 'high' : null],
  ['seq', '🔁', 'Pas d’entrée juste après une perte ou un coup d’émotion', t => !riskContext(execTsOf(t), t.id).length],
  ['signal', '⏳', 'Attendre mon signal avant d’entrer', t => t.close?.confirm && t.close.confirm !== 'na' ? t.close.confirm !== 'skipped' : null],
  ['plan', '📋', 'Suivre mon plan jusqu’à la sortie', t => t.close?.plan ? t.close.plan === 'yes' : null],
  ['secure', '💰', 'Ne pas rendre un profit latent', t => t.tLatent === 'profit' && t.tSecure ? !['gave', 'lost'].includes(t.tSecure) : null]
];
const ruleOf = k => COMMIT.find(r => r[0] === k);
function commitStatus(c) {
  const R = c && ruleOf(c.rule);
  if (!R) return null;
  const J = glJudged(R, toTs(c.since)), A = J.filter(x => x[1] !== null), L = A.slice(-GOAL_N), W = L.map(x => x[1]); /* des occasions, pas des jours : une semaine sans trade ne fait ni avancer ni reculer (37-apprendre.js) */
  const kept = W.filter(Boolean).length, broke = L.filter(x => !x[1]).map(x => x[0]), over = glDone(W);
  return { R, W, kept, broke, of: W.length, wait: J.length - A.length, over, left: glLeft(W), all: A.length, tone: broke.length ? 'bad' : W.length ? 'ok' : '', pct: W.length ? Math.round(100 * kept / W.length) : null };
}
/* la règle la moins tenue sur 30 jours (au moins 2 cas) : celle qui mérite l'engagement */
function commitSuggest() {
  const rec = trades.filter(t => isExec(t) && execTsOf(t) >= Date.now() - 30 * 864e5);
  let best = null;
  COMMIT.filter(R => !ruleAcq(R[0])).forEach(R => { const v = rec.map(R[3]).filter(x => x !== null), bad = v.filter(x => !x).length; if (v.length < 2 || !bad) return; const rate = bad / v.length; if (!best || rate > best.rate) best = { R, rate, bad, n: v.length }; });
  return best;
}
function renderRemind() {
  const now = Date.now(), days = iso => iso ? (now - toTs(iso)) / 864e5 : Infinity, items = [];
  if (inDays(7, -1).length && days(settings.lastReview) >= 7)
    items.push(`<div class="todo-row"><i class="hl-i">${hmIc('eye')}</i><span><b>Relecture de la semaine</b><small>Parcours ton bilan, regarde où en est ta règle.</small></span><button type="button" class="small-btn" id="hReviewBtn">Faire</button></div>`);
  const bd = bkDue(), bs = bkSt();
  if (BK.dir && bs.perm && bs.perm !== 'granted' && bd.fil >= 3) items.push(`<div class="todo-row"><i class="hl-i">${hmIc('save')}</i><span><b>Ta copie du jour</b><small>Ton téléphone redemande ton accord pour écrire dans ton dossier</small></span><button type="button" class="small-btn" data-bk="ok">Autoriser</button></div>`);
  else if (trades.length + analyses.length && bd.due)
    items.push(`<div class="todo-row"><i class="hl-i">${hmIc('save')}</i><span><b>Sauvegarde</b><small>${bd.txt}</small></span><button type="button" class="small-btn" id="hExportBtn">Exporter</button></div>`);
  const box = $('hRemind');
  box.innerHTML = items.join('');
  const rb = $('hReviewBtn'), eb = $('hExportBtn');
  if (rb) rb.onclick = async () => {
    try { await patchSettings({ lastReview: new Date().toISOString() }); } catch {}
    go('evolution');
  };
  if (eb) eb.onclick = () => $('export').click();
  hmTodoTop();
}

/* l'écran Préparer à l'écran : barre du pouce à jour, en haut */
function prepShow() { syncDock(); if (dataLoaded) ppSync(); window.scrollTo(0, 0); requestAnimationFrame(growAll); }

/* pertes consécutives du jour (les plus récentes d’abord ; un gain ou un nul casse la série) */
function lossStreak() {
  const k = new Date().toLocaleDateString('sv');
  const cl = trades.filter(t => isClosed(t) && new Date(closedTs(t)).toLocaleDateString('sv') === k).sort((a, b) => closedTs(b) - closedTs(a));
  let n = 0;
  for (const t of cl) { if (Number(t.close.pnl) < 0) n++; else break; }
  return n;
}
/* ce qui est déjà pris sur la ligne d'arrêt du jour : perdu, fermé par ses gains protégés (89), exposé */
function dayLoss(d) { return Math.max(0, -d.pnl) + pgLock(d.pnl) + d.exposed; }

function validateBackup(d) {
  const okRec = x => x && typeof x === 'object' && typeof x.id === 'string' && x.id.length > 0;
  if (!d || !Array.isArray(d.trades) || !d.trades.every(okRec)) throw new Error('Fichier invalide : positions illisibles.');
  if (d.analyses !== undefined && (!Array.isArray(d.analyses) || !d.analyses.every(okRec))) throw new Error('Fichier invalide : analyses illisibles.');
  const a = d.acts || d.activations || [];
  if (!Array.isArray(a)) throw new Error('Fichier invalide : relevés illisibles.');
}
function dbRestore(data) {
  dataRev++; if (WIN.off) return Promise.reject(new Error('l’appli est ouverte dans une autre fenêtre'));
  return dbSafe(() => new Promise((resolve, reject) => {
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
    if (data.drawings && typeof data.drawings === 'object') { { const m = data.drawMeta || {}; M.put({ byInst: data.drawings, up: m.up || {}, del: m.del || {}, id: 'cvDraws' }); } /* trois champs, pas un de plus : tout recopier laissait un fichier choisir la fiche écrite */; if (typeof CV !== 'undefined') CV.drAll = null; }
  }));
}
