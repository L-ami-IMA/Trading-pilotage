/* ==========================================================================
   8. MODULE PRÉPARATION DE POSITION
   ========================================================================== */
bindSliderPair('tActivationRange', 'tActivation');
bindSliderPair('tUrgeRange', 'tUrge');

/* « 24 310,5 » comme l'appli l'affiche, « 24.310,50 » ou « 24310.5 » : le même nombre. Avant (24/12), l'espace coupait tout : 24 310 valait 24, donc risque et lot faux. */
const num = v => {
  let s = String(v ?? '').trim().replace(/(\d)[\s\u00a0\u202f'’](?=\d{3}(?!\d))/g, '$1');
  if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '') : s.replace(/,/g, '');
  const n = parseFloat(s.replace(',', '.')); return Number.isFinite(n) ? n : NaN;
};
/* Question 5 : la perte acceptée se tape en chiffres (reconnecte le cortex préfrontal), elle ne se coche pas. */
function expectedLosses() {
  const v = k => $(k).value.trim(), out = [];
  const e = num(v('tEntryPlan')), s = num(v('tStop')), lp = num(v('tLotPlan')), pv = pvMap()[v('tInstrument').toUpperCase()];
  if (pv && [e, s, lp].every(Number.isFinite) && e !== s && lp > 0) out.push(lp * Math.abs(e - s) * pv);
  const l = num(v('tLoss'));
  if (Number.isFinite(l) && l > 0) out.push(l);
  return out;
}
function syncAccept() {
  const amt = $('tAcceptAmt').value.trim();
  if ($('tAccept').value === 'no') return;
  if (!amt) { if (!$('tId').value) $('tAccept').value = ''; return; }
  const a = num(amt), exp = expectedLosses();
  $('tAccept').value = Number.isFinite(a) && exp.some(x => Math.abs(Math.abs(a) - x) <= Math.max(1, x * 0.03)) ? 'yes' : '';
}
$('tAcceptAmt').addEventListener('input', () => { if ($('tAccept').value === 'no') $('tAccept').value = ''; updatePrepareStatus(); });
$('tAcceptNo').onclick = () => { const no = $('tAccept').value !== 'no'; $('tAccept').value = no ? 'no' : ''; if (no) $('tAcceptAmt').value = ''; updatePrepareStatus(); };
/* sortie prévue : TP fixe (par défaut), suiveur, ou BE puis suiveur. Sans TP, la fiche reste complète : tes droits et stats intacts.
   Les R se choisissent en bulles (0,5 à 6) ; tes derniers réglages sont proposés par défaut. */
const isTrailPlan = () => $('tExitMode') && ['trail', 'betrail'].includes($('tExitMode').value);
function rpickHtml(id, min, cur, max = 6) { return R_STEPS.filter(x => x >= min && x <= max).map(x => `<button type="button" data-rv="${x}" class="${Number(cur) === x ? 'on' : ''}">${String(x).replace('.', ',')}</button>`).join(''); }
function applyExitMode() {
  const m = $('tExitMode').value, tr = isTrailPlan(), def = settings.exitDef || {};
  if (m === 'trail' && !$('tTrailD').value) $('tTrailD').value = def.d || 1;
  if (m === 'betrail') { if (!$('tBeR').value) $('tBeR').value = def.be || 1; if (!$('tTrailAt').value || Number($('tTrailAt').value) <= Number($('tBeR').value)) $('tTrailAt').value = Math.max(def.at || 2, Number($('tBeR').value) + 0.5); }
  $('xmTrail').classList.toggle('hide', m !== 'trail'); $('xmBe').classList.toggle('hide', m !== 'betrail');
  if (m === 'trail') document.querySelector('[data-rp="tTrailD"]').innerHTML = rpickHtml('tTrailD', 1, $('tTrailD').value);
  if (m === 'betrail') { if (Number($('tBeR').value) > 5.5) $('tBeR').value = 5.5; document.querySelector('[data-rp="tBeR"]').innerHTML = rpickHtml('tBeR', 0.5, $('tBeR').value, 5.5); /* il faut toujours un « suiveur » au-dessus */ document.querySelector('[data-rp="tTrailAt"]').innerHTML = rpickHtml('tTrailAt', Number($('tBeR').value) + 0.5, $('tTrailAt').value); }
  const P = exitPlanOf({ tExitMode: m, tTrailD: $('tTrailD').value, tBeR: $('tBeR').value, tTrailAt: $('tTrailAt').value });
  const OA = typeof ordAvail === 'function' && ordAvail(), who = OA ? (ordRobotAlive() ? 'le robot, même appli fermée' : 'l’appli, tant qu’elle est ouverte') : '';
  $('tTrailHint').innerHTML = OA ? (m === 'trail' ? (P.dist === 1 ? '🪜 Le suiveur part <b>avec ton ordre</b>. Rien à faire ensuite.' : `🪜 À <b>+${frR(P.act)}</b>, le suiveur est activé par ${who}. Rien à faire dans cTrader.`) : m === 'betrail' ? `🔒 Break even à <b>+${frR(P.be)}</b>, puis 🪜 suiveur à <b>+${frR(P.act)}</b> : posés par ${who}. Rien à faire dans cTrader.` : '') : m === 'trail' ? (P.dist === 1 ? '🪜 <b>Dans cTrader :</b> active le stop suiveur dès l’entrée (distance = ton stop). Puis ne touche plus à rien.' : `🪜 <b>Dans cTrader :</b> entre avec ton stop normal. À <b>+${frR(P.act)}</b>, active le suiveur : il part pile sur ton stop initial, à ${frR(P.dist)} du prix.`)
    : m === 'betrail' ? `🔒 <b>Dans cTrader :</b> programme le break-even à <b>+${frR(P.be)}</b> dès l’entrée. À <b>+${frR(P.act)}</b>, active le suiveur : il part de ton break even, à ${frR(P.dist)} du prix.` : '';
  $('tPxGrid').classList.toggle('trail', tr); $('tTrailHint').classList.toggle('hide', !tr);
  document.querySelector('[data-rrctx="pos"]')?.closest('.full')?.classList.toggle('hide', tr);
  if (tr && $('tTarget').value) { $('tTarget').dataset.keep = $('tTarget').value; $('tTarget').value = ''; $('tGain').value = ''; } /* un TP resté là contredirait ton plan ; gardé de côté */
  if (!tr && !$('tTarget').value && $('tTarget').dataset.keep) { $('tTarget').value = $('tTarget').dataset.keep; $('tTarget').dispatchEvent(new Event('input', { bubbles: true })); } /* retour au TP fixe : ton TP revient */
  if (!tr) delete $('tTarget').dataset.keep;
}
document.addEventListener('click', e => {
  const b = e.target.closest('.rpick [data-rv]'); if (!b) return;
  const id = b.closest('.rpick').dataset.rp; $(id).value = b.dataset.rv;
  b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  try { navigator.vibrate?.(8); } catch (er) { }
  $(id).dispatchEvent(new Event('change', { bubbles: true })); updatePrepareStatus();
});
function updatePrepareStatus() {
  applyExitMode();
  requestAnimationFrame(growAll);
  fpJudge(); rbSync(); fxTurnSync(); fxSync('t');
  if (tplReady) { clearStubs(); applyTplHints(); renderEtInfo(); renderBridge(); renderLadderPos(); }
  syncAccept();
  $('tAcceptNo').classList.toggle('on', $('tAccept').value === 'no');
  /* question 3 : le plan écrit se vérifie tout seul (niveaux remplis) ; ta réponse, c'est le pré-mortem */
  /* question 2 : plus d'avis, les faits du graphique répondent */
  { const c = fxCalc($('tFx').value, false); if (c && c.v2) { $('tAnsQual').value = !c.done ? '' : c.ok ? 'yes' : c.vd === 'r' ? 'no' : ''; $('tQuality').checked = $('tAnsQual').value === 'yes'; } else if (c) $('tAnsQual').value = c.done ? (c.pr === 'high' ? 'yes' : 'no') : ''; }
  { const H = [['tEntryPlan'], ['tStop'], ['tTarget'], ['tLotPlan'], ['tAnticip']].filter(([k]) => !$(k).value.trim() && !(k === 'tTarget' && isTrailPlan())).length; $('tAnsPlan').value = ($('tPremortem').value.trim().length >= 10) ? (H ? 'no' : 'yes') : ''; }
  [['tAnsMiss', 'tNoMiss'], ['tAnsQual', 'tQuality'], ['tAnsPlan', 'tPlan']].forEach(([a, c]) => { if (!$(a).value && $(c).checked) $(a).value = 'yes'; $(c).checked = $(a).value === 'yes'; });
  const v = id => $(id).value.trim();
  const isNew = !$('tId').value;
  /* Toutes les protections s’appliquent tant que la position n’est pas exécutée : une fiche préparée le matin
     ne doit pas servir à contourner une pause, une limite ou une série de pertes survenue depuis. */
  const oldT = isNew ? null : trades.find(t => t.id === $('tId').value);
  const gate = isNew || !String(oldT?.tEntryActual || '').trim();
  /* plafond de risque fixé à froid : dans une fiche non exécutée, le risque ne peut que baisser */
  { const cap = riskCap(), r0 = num(v('tRisk'));
    if (gate && cap > 0 && Number.isFinite(r0) && r0 > cap + 1e-9) { $('tRisk').value = cap; toast(`Risque plafonné à ${cap} : ${pgCap() && riskCap() < riskCapFree() - .005 ? `${pgCapWhy()}, ta ligne d’arrêt du jour est resserrée` : riskCapFromExpo() ? 'c’est ton droit d’exposition, gagné par ta discipline' : 'fixé à froid dans tes réglages'}. Ici, il ne peut que baisser.`, true); } }
  { const XC = expoForCandidate({ id: v('tId'), tFx: v('tFx'), tInstrument: v('tInstrument'), tLotPlan: v('tLotPlan'), tEntryPlan: v('tEntryPlan'), tStop: v('tStop'), tDirection: v('tDirection') }), r0 = num(v('tRisk'));
    if (XC && XC.f > 0 && XC.f < 1 && notExecuted() && (!Number.isFinite(r0) || r0 > XC.eurT + 1e-9)) { $('tRisk').value = XC.eurT; if (window.__expoHalfT !== XC.why.join() && $('prepare').classList.contains('active') && (v('tInstrument') || v('tEntryPlan'))) { window.__expoHalfT = XC.why.join(); toast(XC.f ? `🎚 Risque ramené à ${Math.round(XC.eurT)} ${cuS()} : moitié de ton droit (${XC.why.join(', ')}).` : `🎚 Faits « casino » : pas de droit d’exposition pour ce trade.`, !XC.f); } } } /* info utile, pas une erreur : rouge seulement si le trade n'a plus aucun droit */
  if (gate) lotFill('tLotPlan', v('tInstrument'), num(v('tEntryPlan')), num(v('tStop')), num(v('tRisk')));
  /* friction adaptative : fiche express si le contexte est calme, confrontation complète s'il est à risque */
  const fx = lastFx = frictionMode(gate);
  /* deux familles : ce qui reste À REMPLIR (neutre, bleu) et ce qui VIOLE une règle (rouge) */
  const todo = [], viol = [];
  let reqT = 0;
  const need = (ok, label) => { reqT++; if (!ok) todo.push(label); };
  const ans = (id, cbId, label, badLabel) => { reqT++; const x = $(id).value; if (x === 'no') viol.push(badLabel); else if (!$(cbId).checked) todo.push(label); };
  need(v('tInstrument'), 'instrument');
  need(v('tDirection'), 'direction');
  need(v('tEntryPlan'), 'entrée');
  need(v('tStop'), 'stop');
  need(v('tTarget') || isTrailPlan(), 'objectif');
  need(v('tLotPlan'), 'lot prévu');
  need(v('tRisk'), 'risque max');
  need(v('tReason').length >= RAISON_MIN, 'raison écrite');
  need($('tProba').value, 'faits du graphique');
  if (fx.mid) ans('tAnsMiss', 'tNoMiss', 'réponse 1 : sans la perte', 'réponse 1 : c’est la perte qui veut trader');
  if (fx.full) {
    ans('tAnsMiss', 'tNoMiss', 'réponse 1 : sans la perte', 'réponse 1 : c’est la perte qui veut trader');
    { const c = fxCalc($('tFx').value, false); if (!(c && c.v2)) ans('tAnsQual', 'tQuality', 'réponse 2 : qualité', 'réponse 2 : setup sous ton seuil'); } /* v2 : le verdict (vert, orange, rouge) s'en charge */
    reqT++; if ($('tPremortem').value.trim().length < 10) todo.push('réponse 3 : pré-mortem'); else if ($('tAnsPlan').value === 'no') todo.push('niveaux à écrire (entrée, stop, objectif, lot, mouvement)');
    reqT++; if ($('tAccept').value === 'no') viol.push('réponse 5 : perte au stop refusée'); else if ($('tAccept').value !== 'yes') todo.push('réponse 5 : perte acceptée');
    need($('tHonest').value, 'honnêteté');
  }
  if (gate && fuWait()) need(false, 'ce que tu attends');
  const left = pauseLeft(), ds = dayStats();
  if (left > 0) viol.push(`pause ${left} min`);
  else if (gate && sitLive(sitsNow({})).length) need(actAge() <= cfgN('fresh'), 'relevé d’état (situation à risque)');
  if (gate && dayStopLine() && dayLoss(ds) >= dayStopLine()) viol.push(pgHit(ds.pnl) ? pgBlock(ds.pnl).replace(/^L/, 'l').replace('touchée', 'atteinte') : pgDayF() !== null ? `plus de place avant ta ligne d’arrêt (${dayLineTxt()}) tant que ta position en cours peut perdre` : 'ligne d’arrêt du jour atteinte (perte + risque ouvert)');
  if (gate && dayMaxPos() && ds.n >= dayMaxPos()) viol.push('max positions du jour');
  if (gate && cfg0('streak') && lossStreak() >= cfg0('streak')) viol.push(`série de ${lossStreak()} pertes : stop pour aujourd’hui`);
  if (gate && ds.moved > 0) viol.push('stop éloigné aujourd’hui : journée terminée');
  if (gate && ds.addViol > 0) viol.push('renfort hors règle aujourd’hui : journée terminée');
  if (gate && ds.breach > 0) viol.push('entrée hors limites aujourd’hui : journée terminée');
  if (gate && (settings.dayLog || {})[todayKey()]) viol.push(`${dayVol() ? 'journée arrêtée par toi' : 'journée close (protocole)'} : plus aucune position aujourd’hui`);
  const _e = num(v('tEntryPlan')), _s = num(v('tStop')), _lp = num(v('tLotPlan')), _rk = num(v('tRisk')), _pv = pvMap()[v('tInstrument').toUpperCase()];
  if (_pv && [_e, _s, _lp, _rk].every(Number.isFinite) && _lp * Math.abs(_e - _s) * _pv > _rk * 1.05) viol.push('risque du lot > max');
  if (gate && dayStopLine() && Number.isFinite(_rk) && dayLoss(ds) + _rk > dayStopLine() + 0.5 && dayLoss(ds) < dayStopLine()) viol.push(`ce trade dépasserait ta ligne d’arrêt du jour${pgDayF() !== null || pgCap() ? ` (${dayLineTxt()}) : ${opEur(Math.max(0, dayStopLine() - dayLoss(ds)))} au plus` : ''}`);
  const sc = scaleRisk();
  if (sc && sc.unknown) todo.push('risque total du fractionnement incalculable (valeur du point, entrée, stop, lot)');
  if (sc && !sc.unknown) {
    if (sc.beyond.length) viol.push('niveau fractionné au-delà du stop');
    if (Number.isFinite(_rk) && sc.total > _rk * 1.05) viol.push('risque total du fractionnement > max');
  }
  const rk = riskLogic(gate);
  rk.missing.forEach(m => (/justification/.test(m) ? todo : viol).push(m));
  /* contrôle minimal, express comme complet : pas de fiche conforme avec un stop incohérent ou un risque impossible à chiffrer */
  { const d1 = sgn(v('tDirection'));
    if (d1 && Number.isFinite(_e) && Number.isFinite(_s) && d1 * (_e - _s) <= 0) viol.push('stop du mauvais côté de l’entrée');
    const t1 = num(v('tTarget'));
    if (d1 && Number.isFinite(_e) && Number.isFinite(t1) && d1 * (t1 - _e) <= 0) viol.push('objectif du mauvais côté de l’entrée');
    if (v('tInstrument')) { reqT++; if (!_pv) todo.push('valeur du point : risque réel incalculable'); } }
  const missing = [...viol, ...todo];
  const badge = $('tStatusBadge');
  badge.textContent = viol.length ? `${viol.length} hors règle${viol.length > 1 ? 's' : ''}` : todo.length ? `${todo.length} à remplir` : 'Conforme';
  badge.className = 'badge ' + (viol.length ? 'bad' : todo.length ? '' : 'ok');

  const lines = [], mets = [];
  const e = num(v('tEntryPlan')), st = num(v('tStop')), t = num(v('tTarget')), dir = v('tDirection');
  if (left > 0) lines.push(['warn', `Pause active : encore ${left} min. Pas d’entrée avant.`]);
  { const A = pvAudit().find(a => a.bad && a.k === String(v('tInstrument')).trim().toUpperCase()); if (A) mets.push(['bad', `⚠️ <b>Risque affiché faux ?</b> Tes stops ${esc(A.k)} coûtent ${String(+A.med.toFixed(2)).replace('.', ',')} × le risque affiché : corrige la valeur du point (Réglages)`]); }
  if (isTrailPlan()) mets.push(['ok', `<b>${esc(exitPlanOf({ tExitMode: v('tExitMode'), tTrailD: v('tTrailD'), tBeR: v('tBeR'), tTrailAt: v('tTrailAt') }).label)}</b> · pas de TP`]);
  else if ([e, st, t].every(Number.isFinite) && e !== st) {
    const wrong = dir === 'Achat' ? !(st < e && t > e) : dir === 'Vente' ? !(st > e && t < e) : false;
    mets.push(wrong ? ['bad', '📐 Stop / objectif du mauvais côté'] : ['ok', `📐 Ratio <b>${frN((Math.abs(t - e) / Math.abs(e - st)), 2)} R</b>`]);
  } else mets.push(['', '📐 Ratio —']);
  const risk = num(v('tRisk')), lp = num(v('tLotPlan')), la = num(v('tLotActual'));
  const inst = v('tInstrument'), pv = pvMap()[inst.toUpperCase()];
  const geo = Number.isFinite(e) && Number.isFinite(st) && e !== st;
  if (geo && pv && lp > 0) {
    const rl = lp * Math.abs(e - st) * pv;
    mets.push([risk > 0 && rl > risk * 1.001 ? 'bad' : 'ok', `💲 Risque prévu <b>${fmM(rl)}</b>${risk > 0 ? ' / ' + fmM(risk) : ''}`]);
    { const XC = expoForCandidate({ id: v('tId'), tFx: v('tFx'), tInstrument: inst, tLotPlan: v('tLotPlan'), tEntryPlan: v('tEntryPlan'), tStop: v('tStop'), tDirection: dir });
      if (XC) { mets.push([rl > XC.eurT * 1.001 ? 'bad' : 'ok', `<span data-exi>🎚 Droit <b>${Math.round(XC.eurT)} ${cuS()}</b> ⓘ</span>${XC.f < 1 ? ` <small>(${XC.f ? 'moitié' : 'aucun'} : ${esc(XC.why[0])})</small>` : ''}`]);
        if (rl > XC.eurT * 1.001) lines.push(['bad', XC.f === 0 ? `Faits « casino » : pas de droit d’exposition pour ce trade.` : `Ton risque (${rl.toFixed(0)} ${cuS()}) dépasse ton droit pour ce trade (${Math.round(XC.eurT)} ${cuS()})${XC.f < 1 ? ' : ' + XC.why.join(', ') + ', donc moitié' : ''}. Réduis le lot.`]); } }
  } else mets.push(['', `💲 Risque prévu —${risk > 0 ? ' / ' + fmM(risk) : ''}`]);
  { /* cadre de style : le R visé doit correspondre au mode annoncé */
    const md = v('tMode'), c = md ? styCfg(md) : null;
    if (!md) { /* demandé à l'étape Marché (ppSync) */ }
    else if (c) {
      const rp = [e, st, t].every(Number.isFinite) && e !== st ? Math.abs(t - e) / Math.abs(e - st) : NaN;
      const out = Number.isFinite(rp) && ((Number.isFinite(c.rmax) && rp > c.rmax + 1e-9) || (Number.isFinite(c.rmin) && rp < c.rmin - 1e-9));
      mets.push([out ? 'warn' : Number.isFinite(rp) ? 'ok' : '', `⏱ ${STY_TAG[md]} <b>${esc(styFrameTxt(md))}</b>`, 'Cadre réglable dans Réglages']);
      if (out) { const like = styOfR(rp); lines.push(['warn', `R ${fmM(rp)} hors du cadre ${md.toLowerCase()} (${styFrameTxt(md)})${like ? ` : c’est un objectif de ${STY_SHORT[like]}` : ''}. Soit le mode est faux, soit le TP l’est. Décide-le maintenant, pas pendant le trade.`]); }
      const snapMode = oldT?.snapshot?.fields?.tMode;
      if (!gate && snapMode && md !== snapMode) lines.push(['bad', `Mode changé après l’entrée : ${snapMode} → ${md}. Requalifier un trade en cours, c’est la dérive à éviter : le contrôle restera sur ${snapMode}.`]);
    }
  }
  const attached = [...$('tLinks').selectedOptions].map(o => o.textContent);
  if (attached.length) lines.push(['hint', '🔗 Née de l’idée : ' + attached.join(' ; ')]);
  if (!isNew) {
    const old = trades.find(x => x.id === $('tId').value);
    if (old?.stopInit && v('tStop') && old.stopInit.trim() !== v('tStop')) lines.push([stopWidened({ ...old, tStop: v('tStop') }) ? 'warn' : 'hint', `Stop ${stopWidened({ ...old, tStop: v('tStop') }) ? 'éloigné' : 'rapproché'} : ${old.stopInit} → ${v('tStop')}.`]);
  }
  if (Number.isFinite(lp) && Number.isFinite(la) && la > lp) lines.push(['warn', `Lot réel (${la}) supérieur au lot prévu (${lp}).`]);
  const last = acts[0];
  if (!left && last && Date.now() - toTs(last.date) < 3 * 3600e3 && (last.level >= 8 || last.urge >= 8))
    lines.push(['warn', `Dernier relevé élevé (${last.level}/10, envie ${last.urge}/10) : relis ton plan avant d’entrer.`]);
  { const xi = exposureInfo(num(v('tRisk')));
    if (gate && xi && xi.high && v('tEntryPlan') && v('tStop')) lines.push(['warn', `Risque ${v('tRisk')} au-dessus de ta médiane sur 30 jours (${xi.med}) : ${xi.winDays >= 2 ? `tu gagnes depuis ${xi.winDays} jours, et c’est exactement là que tu montes l’exposition d’habitude.` : 'pourquoi ce trade-ci mériterait plus que les autres ?'}`]); }
  lines.unshift(...rk.lines);
  const OA = typeof ordAvail === 'function' && ordAvail(); /* ordre envoyé d'ici : la fiche s'enregistre et se fige toute seule */
  if (!missing.length && isNew && !OA) lines.push(['hint', 'Enregistre la fiche avant d’entrer : la préparation sera figée (photographie).']);
  $('tCheck').innerHTML = mets.filter(m => m[0] === 'bad').map( /* le reste se lit déjà en haut de la fiche (ppSum) et à l'étape Trade */
    ([k, h, tip]) => `<span class="mchip${k ? ' m-' + k : ''}"${tip ? ` title="${esc(tip)}"` : ''}>${h}</span>`).join('');
  const rankL = { bad: 0, warn: 1, ok: 2, hint: 3 };
  lines.sort((x, y) => (rankL[x[0]] ?? 3) - (rankL[y[0]] ?? 3));
  for (let i = lines.length - 1; i >= 0; i--) if (lines[i][0] === 'hint') lines.splice(i, 1); /* une info sans action n'a pas sa place dans la barre du pouce */
  const nb = $('tCheckNotes');
  nb.classList.toggle('hide', !lines.length);
  if (!lines.length) nb.classList.remove('open');
  nb.innerHTML = (lines.length > 1 ? `<span class="pd-more">${lines.length} ▾</span>` : '') + lines.map(([k, m]) => `<div class="${k}line">${esc(m)}</div>`).join('');
  prepLines = lines.slice();
  prepMissing = missing; prepViol = viol;
  const fqG = fxCalc($('tFx').value, false), gk = viol.length ? 'bad' : todo.length ? 'todo' : fqG && fqG.v2 && fqG.done && !fqG.ok ? (fqG.vd === 'r' ? 'bad' : 'warn') : 'ok'; /* tout est rempli mais les faits contredisent le plan : pas de coche verte (27/12) */
  const gs = $('stickyGuardStatus'), nMiss = missing.length;
  gs.innerHTML = ringSvg(reqT - todo.length, reqT, gk) + `<b>${viol.length ? '⛔ ' + viol.length : todo.length ? `${reqT - todo.length}/${reqT}` : gk === 'ok' ? '✓' : '!'}</b>`;
  gs.className = 'pd-stop ' + gk;
  gs.title = viol.length ? 'Hors règles : ' + viol.join(', ') : todo.length ? 'À remplir : ' + todo.join(', ') : gk === 'ok' ? 'Conforme à tes règles' : 'Un fait contredit ton plan';
  /* les violations restent toutes visibles ; pour le reste, une seule chose : la prochaine à faire */
  prepTodo = todo; /* ce qui manque à l'étape affichée : ppSync */
  document.querySelectorAll('.btn-save-pos').forEach(sb => {
    sb.textContent = !isNew ? 'Mettre à jour' : viol.length ? '🔒 Hors règles' : todo.length ? 'Compléter' : OA ? 'Garder' : 'Enregistrer la fiche';
    sb.classList.toggle('btn-orange', isNew && viol.length > 0);
  });
  renderFxUI(fx, gate);
  syncSeg();
  applyFast();
  refreshFolds();
  renderRiskChips();
  renderScale();
  { const sc = scaleRisk(), el = $('scaleRisk');
    el.innerHTML = !sc ? '' : sc.unknown ? '<div class="cf-ch warn" style="margin-top:8px">Renseigne direction, instrument (valeur du point), entrée, stop et lot pour vérifier le risque total.</div>'
      : `<div class="cf-ch ${sc.beyond.length || sc.total > num($('tRisk').value) * 1.05 ? 'bad' : 'ok'}" style="margin-top:8px">Si tout est exécuté : <b>${+sc.lotT.toFixed(4)} lot</b>, PRU <b>${+sc.pru.toFixed(5)}</b>, risque total au stop <b>${fmM(sc.total)}</b>${num($('tRisk').value) > 0 ? ` / max ${num($('tRisk').value)}` : ''}.${sc.beyond.length ? ' Un niveau est au-delà du stop : impossible.' : ''}</div>`; }
  { const cap = riskCap(), rt = riskTodayVal();
    /* plafond connu : il est déjà écrit à côté du risque (« ≤ … »), pas la peine de le redire */
    $('riskFrame').classList.toggle('hide', cap > 0);
    $('riskFrame').innerHTML = cap > 0 ? '' : `<div class="frame"><span>🧱 Cadre de ce trade</span><b>${$('tRisk').value.trim() ? esc($('tRisk').value.trim()) + ' max' : 'risque non fixé'}</b>${cap ? `<span class="badge">${riskCapFromExpo() ? '🎚 droit' : '🔒 plafond'} ${cap}${rt ? ' (réduit aujourd’hui)' : ''}</span>` : '<button type="button" class="linkbtn" onclick="go(\'backup\')">Fixer mon risque</button>'}</div><p class="hint" style="margin:4px 0 10px">${cap ? 'Plafond fixé à froid dans tes réglages : ici, il ne peut que baisser. Le monter prend 24 h.' : 'Sans risque par défaut, rien n’empêche ton exposition de grimper après une bonne série : fixe-le à froid dans Réglages.'} Le lot se déduit de ton stop, pas l’inverse.</p>`; }
  markPTabs();
  renderWork();
  refreshPairs('pos', true);
  if (typeof ppSync === 'function') ppSync();
}

['tInstrument', 'tDirection', 'tMode', 'tRisk', 'tPlan', 'tNoMiss', 'tQuality', 'tConv', 'tStop', 'tEntryPlan', 'tTarget', 'tLotPlan', 'tLotActual', 'tPremortem', 'tAnticip'].forEach(id => {
  $(id).addEventListener('input', updatePrepareStatus);
  $(id).addEventListener('change', updatePrepareStatus);
});


function clearT() {
  delete $('tTarget').dataset.keep;
  setPTab('state');
  bridgeQ = ''; bridgeAll = false; bridgeOpen = {}; bridgeKey = ''; cfReset();
  if (utOpen) [...utOpen].forEach(x => x.startsWith('p:') && utOpen.delete(x));
  cfSeed = Math.floor(Math.random() * 1e6);
  resetPairs('pos');
  $('tSelfP').innerHTML = selfChips([], true);
  newPUT = emptyUT();
  renderAllPUT();
  $('tTiming').checked = false; goWait = false; lotAuto.tLotPlan = NaN;
  $('tGoEntry').value = '';
  $('tGoLot').value = '';
  if (typeof opPrepClear === 'function') { opPrepClear(); const b = $('lnPrepBan'); if (b) b.innerHTML = ''; }
  clearTimeout(dTimer); dGoT = null;
  if (db) dbDel('meta', 'draftT').catch(() => {});
  $('tId').value = '';
  TF.forEach(k => $(k).value = '');
  $('tDate').value = now();
  if (riskCap()) $('tRisk').value = riskCap();
  fxForce = false;
  $('tActivationRange').value = 5;
  $('tUrgeRange').value = 2;
  ['tNoMiss', 'tQuality', 'tPlan'].forEach(k => $(k).checked = false);
  [...$('tLinks').options].forEach(o => o.selected = false);
  newT = [];
  renderUploadPreview('tPreview', newT);
  $('tHeading').textContent = 'Nouvelle idée';
  updatePrepareStatus();
}

function newTrade() {
  window.__prepOpenedAt = Date.now();
  const cur = !$('tId').value && ppDirty(); /* une fiche commencée n'est jamais effacée par « Préparer » : on la reprend (« Vider » est à côté du titre) */
  if (cur) toast('Ton idée en cours est reprise.'); else clearT();
  go('prepare');
  prepShow();
  if (!cur) setPTab('state');
}

async function saveTrade(opts = {}) {
  updatePrepareStatus();
  { const m = $('tExitMode').value; if (m === 'trail' || m === 'betrail') { const D = { ...(settings.exitDef || {}) }; if (m === 'trail') D.d = Number($('tTrailD').value) || 1; else { D.be = Number($('tBeR').value) || 1; D.at = Number($('tTrailAt').value) || 2; } patchSettings({ exitDef: D }).catch(() => { }); } }
  /* Pas de forçage : une fiche non conforme ne devient jamais une « position préparée ».
     Déjà entré sans cadre ? cTrader la fait apparaître seule sur l'Accueil ; prise ailleurs : bas du Journal (32-position-ailleurs.js). Le brouillon reste sauvegardé. */
  const old0 = trades.find(t => t.id === $('tId').value);
  /* un ordre déjà parti chez cTrader est un fait : la fiche l'enregistre toujours (les feux étaient verts à l'ouverture du ticket) */
  if ((!old0 || !isExec(old0)) && prepMissing.length && !(opts.executed && opts.executed.ct) && !opts.ordered && !opts.skip) { /* « je ne la prends pas » passe toujours, même fiche à moitié remplie */
    const hard = prepViol.length > 0;
    toast(`${hard ? (old0 ? 'Modification hors règles' : 'Fiche hors règles') : (old0 ? 'Modification incomplète' : 'Fiche incomplète')} (${prepMissing.length}) : ${prepMissing.slice(0, 3).join(', ')}${prepMissing.length > 3 ? '…' : '.'} ${old0 ? 'La préparation garde sa version précédente.' : hard ? 'Pas de position préparée hors de tes règles.' : 'Encore un effort : c’est ça, le travail.'} ${typeof ordAvail === 'function' && ordAvail() ? '' : 'Déjà entré ? Note-la en bas du Journal.'}`, hard);
    setPTab(secOf(prepMissing[0]), true);
    return;
  }
  const id = $('tId').value || crypto.randomUUID();
  const old = trades.find(t => t.id === id);
  /* repartir de la position existante : une modification de la fiche ne doit rien effacer de ce qui a été noté ailleurs
     (envies, état en direct, gestion de la sortie, gain latent, relecture à froid…) */
  const record = { ...(old || {}), id };
  /* champ pas touché alors que la fiche a changé entre-temps (son ordre vient d'être rempli) : la valeur récente reste. Avant (24/12), l'exécution s'effaçait. */
  TF.forEach(k => { const v = $(k).value; record[k] = old && EDT && EDT.id === id && EDT.v[k] === v && String(old[k] ?? '') !== v ? old[k] : v; });
  if (!(old && isExec(old)) && record.tEntryType === 'Anticipation' && !sigReal(record.tConfirm)) record.tConfirm = ''; /* sur un niveau : pas de signal à attendre */
  record.noMiss = $('tNoMiss').checked;
  record.quality = $('tQuality').checked;
  record.plan = $('tPlan').checked;
  record.images = [...(old?.images || []), ...newT];
  record.links = [...$('tLinks').selectedOptions].map(o => o.value);
  record.events = [...(old?.events || []), { date: new Date().toISOString(), label: old ? 'Préparation mise à jour' : 'Fiche créée' }];
  record.close = old?.close ? { ...old.close } : {};
  record.created = old?.created || new Date().toISOString();
  record.tExecAt = old?.tExecAt || '';
  record.tEntryFirst = old?.tEntryFirst || '';
  record.tLotFirst = old?.tLotFirst || '';
  if (old?.hot) record.hot = old.hot; if (old?.cold) record.cold = old.cold;
  record.tAddType = old?.tAddType || '';
  record.addsLog = old?.addsLog || [];
  record.stopLog = old?.stopLog || [];
  if (old?.execBreach) record.execBreach = old.execBreach;
  record.source = old?.source || '';
  record.tSelf = [...$('tSelfP').querySelectorAll('.on')].map(b => b.dataset.self);
  record.prepMode = old?.prepMode || (lastFx && lastFx.full ? 'full' : 'express');
  record.prepWhy = old?.prepWhy || (lastFx ? lastFx.why.slice() : []);
  silStamp(newPUT); record.uts = finalizeUT(newPUT);
  record.tLatent = old?.tLatent || '';
  record.tPeak = old?.tPeak || '';
  record.tSecure = old?.tSecure || '';
  record.tSelfG = old?.tSelfG || [];
  record.tPrep = old?.tPrep || '';
  record.closedAt = old?.closedAt || '';
  record.stopInit = old?.stopInit || old?.tStop || record.tStop;
  if (old?.tStop && record.tStop && old.tStop !== record.tStop) {
    const sp = isExec(old) ? stopLogPatch(old, record.tStop, new Date().toISOString(), 'fiche') : {}, w = !!sp.stopLog?.at(-1)?.widened;
    if (sp.stopLog) record.stopLog = sp.stopLog;
    record.events.push({ date: new Date().toISOString(), label: `Stop ${w ? 'éloigné · VIOLATION' : 'déplacé'} : ${old.tStop} → ${record.tStop}` });
  }
  if (old && String(old.tEntryActual || '').trim() && (old.tMode || '') !== (record.tMode || '')) record.events.push({ date: new Date().toISOString(), label: `Mode changé après exécution : ${old.tMode || '—'} → ${record.tMode || '—'}` });
  record.tExitAt = old?.tExitAt || '';
  record.styleAl = old?.styleAl || {};
  if (old?.ct) record.ct = old.ct;
  record.updated = new Date().toISOString();
  if (old && !isExec(old) && rcKey(idAs(old)) !== rcKey(idAs(record))) { record.lvAt = record.updated; if (old.rd) { record.rdOld = [...(old.rdOld || []), old.rd]; delete record.rd; } } /* nouveaux niveaux : nouvelle lecture (55-lectures.js) */
  record.snapshot = old?.snapshot || await makeSnapshot(old || record, !!old);
  /* ticket d'ordre : ce qui est réellement parti (stop, objectif, sortie) remplace le plan, la photographie garde la préparation */
  const ordApply = O => {
    if (O.stop && O.stop !== String(record.tStop || '')) { record.events.push({ date: record.updated, label: `Stop à l’envoi de l’ordre : ${record.tStop || '—'} → ${O.stop}` }); record.tStop = O.stop; }
    if (O.stop) record.stopInit = O.stop;
    if (O.exit) {
      const m = O.exit.m || 'tp', was = exitPlanOf(record).label;
      record.tExitMode = m; if (m === 'trail') record.tTrailD = String(O.exit.d || 1); if (m === 'betrail') { record.tBeR = String(O.exit.be || 1); record.tTrailAt = String(O.exit.at || 2); }
      const now0 = exitPlanOf(record).label; if (now0 !== was) record.events.push({ date: record.updated, label: `Sortie à l’envoi de l’ordre : ${was} → ${now0}` });
    }
    if (O.target !== undefined && (record.tExitMode || 'tp') === 'tp' && O.target !== String(record.tTarget || '')) { record.events.push({ date: record.updated, label: `Objectif à l’envoi de l’ordre : ${record.tTarget || '—'} → ${O.target || 'aucun'}` }); record.tTarget = O.target; }
  };
  if (opts.ordered) {
    const O = opts.ordered; ordApply(O);
    record.ctOrd = { orderId: O.orderId, cid: O.cid, kind: O.kind, price: O.price, lot: O.lot, at: O.at, status: O.status || 'pending', ...(O.ln ? { ln: O.ln } : {}) };
    record.ord = { app: true, cid: O.cid, at: O.at, kind: O.kind };
    record.events.push({ date: record.updated, label: O.kind === 'res' ? 'Mise en réserve : pas assez de place sous ta ligne d’arrêt. Elle s’armera seule quand la place reviendra' : O.kind === 'line'
      ? `🎯 Entrée sur ligne armée depuis l’appli : ${({ touch: 'au contact', break: 'cassure clôturée ' + O.ln.ut, retest: 'cassure puis retour ' + O.ln.ut })[O.ln.kind]}${O.ln.kind === 'touch' && O.ln.minN ? ` (${O.ln.minN}ᵉ passage)` : ''} · lot ${O.lot}`
      : `📤 Ordre posé chez cTrader depuis l’appli : ${O.kind === 'limit' ? 'limite' : 'stop'} à ${O.price} · lot ${O.lot}` });
  }
  if ((opts.executed || opts.ordered) && !record.ag) record.ag = agSnap(OT && OT.t0); /* faits relevés en silence (37-apprendre.js) */
  if (opts.executed) {
    if (opts.executed.ct) {
      ordApply(opts.executed);
      record.ct = opts.executed.ct; record.ord = opts.executed.ord || { app: true };
      record.events.push({ date: record.updated, label: `📤 Ordre passé depuis l’appli · position cTrader ${opts.executed.ct.posId}` });
    }
    const br = execBreaches({ ...record, tEntryActual: opts.executed.entry, tLotActual: opts.executed.lot });
    const bp = breachPatch(br, record.updated);
    if (bp.execBreach) record.execBreach = bp.execBreach;
    record.events.push(...(bp.events || []));
    record.tEntryActual = opts.executed.entry;
    record.tLotActual = opts.executed.lot;
    record.tExecAt = record.updated;
    record.hot = record.hot || hotSnap(record);
    record.events.push({ date: record.updated, label: `Exécutée à ${opts.executed.entry}${opts.executed.lot ? ' · lot ' + opts.executed.lot : ''}` });
    { const g = window.__sitG || { keys: sitsNow({ ...record, forEntry: true, tEntryActual: opts.executed.entry, tLotActual: opts.executed.lot }), q: null }; window.__sitG = null; const sp = sitPatch(g, record.updated); record.sits = sp.sits; if (sp.sitQ) record.sitQ = sp.sitQ; record.events.push(...sp.ev); }
  }

  try {
    /* fiche écrite pour une entrée déjà armée sur une ligne : reliée à elle, ou fondue dans la fiche « non préparée » si elle a déjà déclenché */
    const pl = !old && !opts.skip && !opts.executed && !opts.ordered && typeof opPrepSave === 'function' ? await opPrepSave(record) : null;
    if (pl && pl.merged) { clearT(); renderAll(); toast('⚡ La ligne a déclenché avant ta fiche : ton contexte est gardé, la position compte non préparée.', true); goHomeTo(pl.merged.id); return; }
    await dbPut('trades', record);
    upsert(trades, record);
    if (pl && pl.armed) { await opPrepLinked(pl.armed, record.id); clearT(); renderAll(); toast(pl.diff.length ? `🎯 Fiche reliée. Attention, c’est l’ordre armé qui partira : ${pl.diff.join(', ')}.` : '🎯 Fiche reliée à ton entrée armée : au déclenchement, la position comptera préparée.', pl.diff.length > 0); goHomeTo(record.id); return; }
    if (opts.skip) { await skipTrade(record, opts.skip); clearT(); fwPassed('Rangée dans « Pas prises »'); goHomeTo(''); return; }
    if (opts.executed) { clearT(); renderAll(); toast(opts.executed.ct ? '✅ Ordre exécuté chez cTrader : ta fiche suit la position.' : 'Position exécutée : suivi en cours.'); goHomeTo(record.id); return; }
    if (opts.ordered) { clearT(); closeDetail($('tDetail')); renderAll(); toast(opts.ordered.kind === 'res' ? 'En réserve : elle s’armera seule dès qu’il y a la place.' : opts.ordered.kind === 'line' ? '🎯 Elle attend ta ligne : ta fiche passera en exécutée au déclenchement.' : 'Ordre posé, il attend son prix : ta fiche passera en exécutée au déclenchement.'); goHomeTo(record.id); return; }
    clearT();
    closeDetail($('tDetail'));
    renderAll();
    toast(old ? 'Position enregistrée dans le journal.' : 'Position enregistrée. Préparation figée (photographie).');
    if (old) { go('journal'); showT(record.id, false, 'read'); } else goHomeTo(record.id);
  } catch (err) {
    toast('Erreur sauvegarde position : ' + err.message, true);
  }
}
