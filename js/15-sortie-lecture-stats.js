/* ==========================================================================
   33. GESTION DE LA SORTIE : BE, partiel, stop suiveur, type de clôture, après coup
   ========================================================================== */
var EMS = {};
var EM_HOW = [['tp', '🎯 TP auto', 'ok'], ['sl', '🛑 Stop auto', ''], ['trail', '🪜 Stop suiveur', ''], ['be', '🔒 Break even', ''], ['time', '⏱ À l’heure prévue', 'ok'], ['manual', '✋ Manuelle', 'warn']];
/* « À l'heure prévue » n'est proposée que si la position avait une heure de sortie : une touche de plus à lire pour rien sinon */
const emHows = on => EM_HOW.filter(h => h[0] !== 'time' || on);
/* Libellé clair du prix atteint après la sortie : dans ton sens (TP, manuelle) ou contre toi (stop) */
function pxAfterLabel(kind, dir, short) {
  const d = sgn(dir), against = kind === 'S';
  const word = !d ? 'Plus haut (achat) / plus bas (vente)' : (d > 0) !== against ? 'Plus haut' : 'Plus bas';
  if (short) return word.startsWith('Plus haut (') ? 'Après sortie' : word + ' après';
  const after = kind === 'T' ? 'après ton TP' : kind === 'S' ? 'après ton stop' : 'après ta sortie';
  return `${word} atteint ${after}${kind === 'T' ? '' : ' (facultatif)'}`;
}
function emHowLabel(k) { return (EM_HOW.find(h => h[0] === k) || [])[1] || ''; }
/* ce que cTrader et le journal des stops savent déjà : break even posé, sortie partielle, suiveur. Rien d'inventé : inconnu = la question reste. */
function emFacts(t) {
  if (!t || !t.ct || !t.ct.posId || !isClosed(t)) return null;
  const d = sgn(t.tDirection), e = num(t.tEntryActual), s0 = num(stop0(t)), R = Math.abs(e - s0), F = {}; if (!d || !Number.isFinite(e) || !(R > 0)) return null;
  const S = [...(t.stopLog || []).map(x => num(x.to)), num(t.tStop)].filter(Number.isFinite), near = v => Math.abs(v - e) <= 0.05 * R;
  F.be = S.some(near) || t.tSecure === 'be' ? 'yes' : S.some(v => d * (v - e) > 0) ? '' : 'no';
  const ds = CT && CT.deals ? Object.values(CT.deals).filter(x => String(x.positionId) === String(t.ct.posId) && x.closePositionDetail && ctOk(x)).sort((a, b) => a.executionTimestamp - b.executionTimestamp) : [];
  const vol = x => Number(x.filledVolume ?? x.volume) || 0, tot = ds.reduce((a, x) => a + vol(x), 0);
  if (ds.length > 1 && tot > 0) { F.part = 'yes'; F.partPct = String(Math.round(100 * vol(ds[0]) / tot)); F.partPrice = String(+Number(ds[0].executionPrice).toFixed(5)); }
  else F.part = t.ct.partial ? 'yes' : 'no';
  const how = t.exitm && t.exitm.how;
  F.trail = how === 'trail' ? 'yes' : !S.some(v => d * (v - s0) > 0.05 * R) ? 'no' : ''; if (how === 'trail') { F.trailHit = 'yes'; F.trailPrice = String(t.tExitActual || ''); }
  Object.keys(F).forEach(k => { if (!F[k]) delete F[k]; });
  return F;
}
function emDefaults(t) {
  const em = { ...(t.exitm || {}) }, F = emFacts(t);
  if (F) Object.keys(F).forEach(k => { if (em[k] === undefined || em[k] === '') em[k] = F[k]; });
  if (!em.be && t.tSecure === 'be') em.be = 'yes';
  if (!em.part && t.tSecure === 'part') em.part = 'yes';
  return em;
}
function emCtxT(t) {
  const sf = t.snapshot?.fields || {};
  return { dir: t.tDirection, entry: num(t.tEntryActual || sf.tEntryPlan || t.tEntryPlan), stop: num(stop0(t) || t.tStop), tp: num(tp0Of(t)), exit: num(t.tExitActual), pnl: num(t.close?.pnl), lot: num(t.tLotActual || sf.tLotPlan || t.tLotPlan), inst: t.tInstrument, loss: num(sf.tLoss || t.tLoss), risk: num(sf.tRisk || t.tRisk) };
}
function exitCalc(c, st) {
  st = st || {};
  const d = sgn(c.dir), e = c.entry, s0 = c.stop, tp = c.tp;
  const rp = Number.isFinite(e) && Number.isFinite(s0) && e !== s0 ? Math.abs(e - s0) : NaN;
  const R = px => rp > 0 && d && Number.isFinite(px) ? d * (px - e) / rp : NaN;
  const tpD = d && Number.isFinite(tp) && Number.isFinite(e) ? d * (tp - e) : NaN;
  const pTP = px => tpD > 0 && Number.isFinite(px) ? d * (px - e) / tpD * 100 : NaN;
  const pv = pvMap()[String(c.inst || '').trim().toUpperCase()];
  const usdR = pv && c.lot > 0 && rp > 0 ? rp * c.lot * pv : c.loss > 0 ? c.loss : c.risk > 0 ? c.risk : NaN;
  const rTP = rp > 0 && tpD > 0 ? tpD / rp : NaN;
  const exitR = R(c.exit);
  const actR = Number.isFinite(c.pnl) && usdR > 0 ? c.pnl / usdR : exitR;
  const o = { d, rp, R, pTP, usdR, rTP, exitR, actR, exitPctTP: pTP(c.exit), hyp: null, diffR: NaN, verdict: '' };
  o.partR = R(num(st.partPrice)); o.partPct = num(st.partPct);
  const tpx = num(st.trailPrice);
  o.trailR = R(tpx); o.trailPctTP = pTP(tpx); o.trailMove = d && Number.isFinite(e) && e && Number.isFinite(tpx) ? d * (tpx - e) / e * 100 : NaN;
  const how = st.how;
  if (['manual', 'trail', 'be'].includes(how)) {
    if (st.afterM === 'tp' && Number.isFinite(rTP)) o.hyp = { R: rTP, label: 'en laissant courir jusqu’au TP' };
    else if (st.afterM === 'sl' && rp > 0) o.hyp = { R: -1, label: 'en laissant ton stop initial' };
    if (o.hyp && Number.isFinite(actR)) { o.diffR = actR - o.hyp.R; o.verdict = o.diffR > 0.05 ? 'right' : o.diffR < -0.05 ? 'wrong' : 'even'; }
    else if (st.afterM === 'none') o.verdict = 'neutral';
    o.potR = R(num(st.pxM));
  } else if (how === 'tp') {
    if (st.afterT === 'back') o.verdict = 'right';
    else if (st.afterT === 'run') { o.extraR = Number.isFinite(rTP) ? R(num(st.pxT)) - rTP : NaN; o.diffR = Number.isFinite(o.extraR) ? -Math.max(0, o.extraR) : NaN; o.verdict = 'missed'; }
  } else if (how === 'sl') {
    if (st.afterS === 'tp' && Number.isFinite(rTP)) { o.hyp = { R: rTP, label: 'si ton stop n’avait pas été touché' }; o.diffR = (Number.isFinite(actR) ? actR : -1) - rTP; o.verdict = 'wrong'; }
    else if (st.afterS === 'tp') o.verdict = 'wrong';
    else if (st.afterS === 'run') { o.verdict = 'right'; const w = R(num(st.pxS)); o.savedR = Number.isFinite(w) ? Math.max(0, -w - 1) : NaN; }
    else if (st.afterS === 'none') o.verdict = 'neutral';
  }
  o.diffUsd = Number.isFinite(o.diffR) && usdR > 0 ? o.diffR * usdR : NaN;
  return o;
}
function exitVerdictOf(t) { return t.exitm ? exitCalc(emCtxT(t), t.exitm).verdict : ''; }
function emCalcHtml(c, st) {
  const out = { part: '', trail: '', how: '', verdict: '' };
  const u = r => Number.isFinite(r) && c.usdR > 0 ? ' · ' + sg(r * c.usdR) + ' ' + cuS() : '';
  const line = (tone, html) => `<div class="emline ${tone}">${html}</div>`;
  const card = (tone, title, txt) => `<div class="vcard ${tone}"><span class="vt">${title}</span>${txt ? `<p>${txt}</p>` : ''}</div>`;
  if (st.part === 'yes') {
    if (Number.isFinite(c.partR)) {
      const w = c.partPct > 0 ? c.partPct / 100 : NaN, p = c.pTP(num(st.partPrice));
      out.part = line(c.partR > 0 ? 'ok' : 'warn', `✂️ Sortie partielle à <b>${esc(pxTxt(st.partPrice))}</b> : <b>${fmtR(c.partR)}</b>${Number.isFinite(p) ? ` · ${pctTxt(p)} du chemin vers le TP` : ''}${Number.isFinite(w) ? `<br>Sur ${Math.round(c.partPct)} % de la position ≈ <b>${fmtR(c.partR * w)}</b>${u(c.partR * w)} sécurisés` : ''}`);
    } else out.part = line('', 'Indique le prix de la sortie partielle (et le % fermé) pour chiffrer ce que tu as sécurisé.');
  }
  if (st.trail === 'yes') {
    if (st.trailHit === 'yes' && Number.isFinite(c.trailR)) out.trail = line(c.trailR > 0 ? 'ok' : 'warn', `🪜 Déclenché à <b>${esc(pxTxt(st.trailPrice))}</b> : <b>${fmtR(c.trailR)}</b>${u(c.trailR)}<br><b>${pctTxt(c.trailPctTP)}</b> du chemin vers le TP · variation du prix ${Number.isFinite(c.trailMove) ? (c.trailMove > 0 ? '+' : '') + frN(c.trailMove, 2) + ' %' : '—'}${c.trailR <= 0 ? '<br>Déclenché sous ton prix d’entrée : le suiveur n’a rien protégé.' : ''}`);
    else if (st.trailHit === 'yes') out.trail = line('', 'Indique le prix de déclenchement pour calculer le pourcentage.');
    else if (st.trailHit === 'no') out.trail = line('', 'Stop suiveur posé mais pas déclenché : la position s’est clôturée autrement.');
  }
  const how = st.how;
  if (how === 'tp') out.how = line('ok', `🎯 TP auto : plan respecté jusqu’au bout${Number.isFinite(c.rTP) ? ` · <b>${fmtR(c.rTP)}</b>${u(c.rTP)}` : ''}.`);
  else if (how === 'sl' && c.exitR < -1.05) out.how = line('warn', `🛑 Stop touché à <b>${fmtR(c.exitR)}</b>${u(c.exitR)} au lieu de −1 R : il était plus loin que prévu, ou le prix a sauté.`);
  else if (how === 'sl') out.how = line('info', `🛑 Stop auto : perte encaissée comme prévu (−1 R${u(-1)}). Discipline respectée.`);
  else if (how === 'time') out.how = line('ok', `⏱ Fermée à l’heure prévue${Number.isFinite(c.exitR) ? ` à <b>${fmtR(c.exitR)}</b>${u(c.exitR)}` : ''}. C’était décidé avant l’entrée.`);
  else if (how) {
    const pre = emHowLabel(how);
    if (Number.isFinite(c.exitR)) {
      if (c.exitR > 0.02) out.how = line(c.exitPctTP >= 100 ? 'ok' : 'warn', `${pre} : clôturée à <b>${pctTxt(c.exitPctTP)} du chemin vers ton TP</b> · ${fmtR(c.exitR)}${Number.isFinite(c.rTP) ? ` sur ${fmtR(c.rTP)} possibles` : ''}.`);
      else if (c.exitR < -0.02) out.how = line('warn', `${pre} : clôturée à <b>${pctTxt(-c.exitR * 100)} du chemin vers ton stop</b> · ${fmtR(c.exitR)} : perte coupée avant le stop.`);
      else out.how = line('', `${pre} : clôturée à break even (≈ 0 R).`);
    } else out.how = line('', 'Renseigne le prix de sortie pour calculer la part du chemin faite vers ton TP ou ton stop.');
  } else if (Number.isFinite(c.exitR)) {
    const near = (a, b) => Number.isFinite(b) && Math.abs(a - b) <= 0.03;
    const sug = near(c.exitR, c.rTP) ? 'tp' : near(c.exitR, -1) ? 'sl' : near(c.exitR, 0) ? 'be' : 'manual';
    out.how = `<div class="emline">💡 D’après ton prix de sortie : <button type="button" class="linkbtn" data-emset="how:${sug}">${emHowLabel(sug)}</button></div>`;
  }
  /* verdict après coup */
  const v = c.verdict;
  if (['manual', 'trail', 'be'].includes(how)) {
    if (st[afterKeyOf(how)] === 'wait') out.verdict = card('info', '⏳ Trop tôt pour juger', 'Aucun verdict pour l’instant : elle revient demain dans « À relire ». Rien n’est compté d’ici là.');
    else if (v === 'right') out.verdict = card('ok', c.hyp.R === -1 ? (c.actR >= 0 ? '✅ Tu as eu raison : gains sécurisés' : '✅ Tu as eu raison : perte réduite') : '✅ Tu as eu raison', `<b>${fmtR(c.diffR)}</b>${u(c.diffR)} par rapport au résultat ${c.hyp.label} (${fmtR(c.hyp.R)}).`);
    else if (v === 'wrong') out.verdict = card('bad', '❌ Manque à gagner', `<b>${fmtR(c.diffR)}</b>${u(c.diffR)} : ${c.hyp.label}, tu aurais fait ${fmtR(c.hyp.R)} au lieu de ${fmtR(c.actR)}.`);
    else if (v === 'even') out.verdict = card('info', '⚖️ Même résultat que si tu avais laissé faire', '');
    else if (v === 'neutral') out.verdict = card('info', '↔ Ni TP ni stop touchés ensuite', Number.isFinite(c.potR) ? `Le prix est allé jusqu’à ${fmtR(c.potR)} (${pctTxt(c.pTP(num(st.pxM)))} du TP)${Number.isFinite(c.actR) && c.potR > c.actR + 0.05 ? ` : potentiel non capté ${fmtR(c.potR - c.actR)}${u(c.potR - c.actR)}.` : ' : ta sortie était proche du meilleur.'}` : 'Le marché ne valide ni n’invalide ta décision.');
    else if (st.afterM) out.verdict = line('warn', 'Il manque l’entrée, le stop initial, le TP ou le résultat pour chiffrer ce verdict.');
    else out.verdict = line('warn', '🔍 Relève ce qu’a fait le marché après ta sortie pour savoir si tu as eu raison.');
  } else if (how === 'tp') {
    if (st[afterKeyOf(how)] === 'wait') out.verdict = card('info', '⏳ Trop tôt pour juger', 'Aucun verdict pour l’instant : elle revient demain dans « À relire ». Rien n’est compté d’ici là.');
    else if (v === 'right') out.verdict = card('ok', '✅ TP bien placé', 'Le marché s’est retourné après ton objectif : gains encaissés au bon endroit.');
    else if (v === 'missed') out.verdict = card('warn', '🚀 Le marché a continué après ton TP', Number.isFinite(c.extraR) ? `<b>${fmtR(Math.max(0, c.extraR))}</b>${u(Math.max(0, c.extraR))} de potentiel au-delà (${pctTxt(c.pTP(num(st.pxT)))} de la distance du TP). Plan respecté : à toi de voir si ton TP était trop court.` : 'Indique jusqu’à quel prix pour chiffrer le potentiel laissé.');
  } else if (how === 'sl') {
    if (st[afterKeyOf(how)] === 'wait') out.verdict = card('info', '⏳ Trop tôt pour juger', 'Aucun verdict pour l’instant : elle revient demain dans « À relire ». Rien n’est compté d’ici là.');
    else if (v === 'wrong') out.verdict = card('bad', '🎯 Stop chassé : le scénario était juste', Number.isFinite(c.diffR) ? `Le TP a été atteint ensuite : manque à gagner <b>${fmtR(c.diffR)}</b>${u(c.diffR)}. Ton stop était peut-être trop serré.` : 'Le TP a été atteint ensuite.');
    else if (v === 'right') out.verdict = card('ok', '🛡 Ton stop t’a protégé', c.savedR > 0 ? `Le prix est allé encore ${fmtR(-c.savedR)} plus loin : <b>${fmtR(c.savedR)}</b>${u(c.savedR)} évités.` : 'Le marché a continué contre toi : ton stop a fait son travail.');
    else if (v === 'neutral') out.verdict = card('info', '↔ Ni TP ni continuation nette', 'Le marché ne tranche pas sur ce stop.');
  }
  return out;
}
function emSeg(k, opts, st) { return `<div class="eseg" data-emk="${k}">${opts.map(([v, l, tn]) => `<button type="button" data-v="${v}"${tn ? ` data-tone="${tn}"` : ''} class="${st[k] === v ? 'on' : ''}">${l}</button>`).join('')}</div>`; }
function emInp(k, label, st, ph = '') { return `<div class="fld"><label>${label}</label><input inputmode="decimal" autocomplete="off" data-emk="${k}" value="${esc(st[k] ?? '')}" placeholder="${esc(ph)}"></div>`; }
function emHtml(st, F) {
  const YN = [['yes', 'Oui', 'ok'], ['no', 'Non', '']], known = F && F.be && F.part && F.trail;
  const say = known ? [st.be === 'yes' ? '🔒 break even posé' : 'pas de break even', st.part === 'yes' ? `✂️ ${st.partPct ? st.partPct + ' % sortis avant' : 'sortie partielle'}` : 'pas de partiel', st.trail === 'yes' ? '🪜 suiveur' : 'pas de suiveur'].join(' · ') : '';
  return `${known ? `<details class="ct-facts"><summary>🤖 ${esc(say)}<span>corriger</span></summary>` : ''}
  <div class="emq"><div class="emq-q">🔒 J’ai sécurisé à <b>break even</b> ?</div>${emSeg('be', YN, st)}</div>
  <div class="emq"><div class="emq-q">✂️ J’ai sécurisé <b>une partie</b> de mes gains ?</div>${emSeg('part', YN, st)}
    <div class="emsub" data-show="part=yes"><div class="duo">${emInp('partPct', '% de la position fermée', st, '50')}${emInp('partPrice', 'Prix de la sortie partielle', st)}</div><div data-calc="part"></div></div></div>
  <div class="emq"><div class="emq-q">🪜 J’ai utilisé un <b>stop suiveur</b> ?</div>${emSeg('trail', YN, st)}
    <div class="emsub" data-show="trail=yes"><div class="emq-q">A-t-il été <b>déclenché</b> ?</div>${emSeg('trailHit', YN, st)}
      <div data-show="trailHit=yes" style="margin-top:8px">${emInp('trailPrice', 'Prix de déclenchement', st)}</div><div data-calc="trail"></div></div></div>${known ? '</details>' : ''}
  <div class="emq"><div class="emq-q">🏁 Comment la position s’est <b>clôturée</b> ?</div>${emSeg('how', emHows(st.how === 'time' || (st.howAuto || {}).v === 'time'), st)}<div data-calc="how"></div>
    <div class="emsub em-aft" data-show="how=manual,trail,be"><div class="emq-q">🔍 <b>Après coup</b>, avec les données du marché : après ma sortie, le prix a d’abord touché…</div>${emSeg('afterM', [['tp', '🎯 Mon TP'], ['sl', '🛑 Mon stop initial'], ['none', '↔ Aucun des deux'], ['wait', '⏳ Trop tôt']], st)}<div style="margin-top:8px">${emInp('pxM', pxAfterLabel('M', ''), st)}</div></div>
    <div class="emsub em-aft" data-show="how=tp"><div class="emq-q">🔍 <b>Après coup</b> (facultatif) : après mon TP, le prix…</div>${emSeg('afterT', [['run', '🚀 A continué'], ['back', '↩ S’est retourné'], ['wait', '⏳ Trop tôt']], st)}<div style="margin-top:8px" data-show="afterT=run">${emInp('pxT', pxAfterLabel('T', ''), st)}</div></div>
    <div class="emsub em-aft" data-show="how=sl"><div class="emq-q">🔍 <b>Après coup</b> (facultatif) : après mon stop, le prix…</div>${emSeg('afterS', [['tp', '🎯 A atteint mon TP'], ['run', '📉 A continué contre moi'], ['none', '↔ Ni l’un ni l’autre'], ['wait', '⏳ Trop tôt']], st)}<div style="margin-top:8px">${emInp('pxS', pxAfterLabel('S', ''), st)}</div></div>
  </div>
  <div class="emq"><div class="emq-q">🌿 Ce trade t’a-t-il <b>pollué</b> ?</div>${emSeg('pol', [['no', '🌿 Non, je l’ai oublié', 'ok'], ['yes', '😣 Oui, il m’a occupé l’esprit', 'bad']], st)}</div>
  <div class="emq"><div class="emq-q">👀 Combien de fois l’as-tu <b>regardé</b> ?</div>${emSeg('looks', [['few', '0–2 fois', 'ok'], ['some', '3–10 fois', 'warn'], ['lots', '🔁 Sans arrêt', 'bad']], st)}</div>
  <div data-calc="verdict"></div>`;
}
function emMount(p, em, ctx, F) {
  const box = $(p + 'Em');
  if (!box) return;
  const st = { ...(em || {}) };
  EMS[p] = { st, ctx };
  box.innerHTML = emHtml(st, F);
  const syncBtns = k => box.querySelectorAll(`.eseg[data-emk="${k}"] button`).forEach(x => x.classList.toggle('on', st[k] === x.dataset.v));
  box.onclick = e => {
    const s = e.target.closest('[data-emset]');
    if (s) { const [k, v] = s.dataset.emset.split(':'); st[k] = v; syncBtns(k); emUpdate(p); box.dispatchEvent(new Event('change', { bubbles: true })); return; }
    const b = e.target.closest('.eseg button');
    if (!b) return;
    const k = b.parentNode.dataset.emk;
    st[k] = st[k] === b.dataset.v ? '' : b.dataset.v;
    syncBtns(k);
    if (k === 'trailHit' && st.trailHit === 'yes' && !st.how) { st.how = 'trail'; syncBtns('how'); }
    if (k === 'be' && st.be === 'yes' && !st.how && Number.isFinite(exitCalc(ctx(), st).exitR) && Math.abs(exitCalc(ctx(), st).exitR) <= 0.03) { st.how = 'be'; syncBtns('how'); }
    emUpdate(p);
    box.dispatchEvent(new Event('change', { bubbles: true }));
  };
  box.oninput = e => { const i = e.target.closest('input[data-emk]'); if (i) { st[i.dataset.emk] = i.value.trim(); emUpdate(p); } };
  emUpdate(p);
}
function emUpdate(p) {
  const S = EMS[p], box = $(p + 'Em');
  if (!S || !box) return;
  const st = S.st;
  const dir = S.ctx().dir;
  [['pxM', 'M'], ['pxT', 'T'], ['pxS', 'S']].forEach(([k, kind]) => { const lb = box.querySelector(`input[data-emk="${k}"]`)?.previousElementSibling; if (lb) lb.textContent = pxAfterLabel(kind, dir); });
  box.querySelectorAll('[data-show]').forEach(el => { const [k, vs] = el.dataset.show.split('='); el.classList.toggle('hide', !vs.split(',').includes(st[k] || '')); });
  const H = emCalcHtml(exitCalc(S.ctx(), st), st);
  ['part', 'trail', 'how', 'verdict'].forEach(k => { const el = box.querySelector(`[data-calc="${k}"]`); if (el && el._h !== H[k]) { el._h = H[k]; el.innerHTML = H[k]; } });
}
function emReadHtml(t) {
  const st = t.exitm || {};
  if (!Object.values(st).some(v => v !== '' && v != null)) return '';
  const c = exitCalc(emCtxT(t), st), H = emCalcHtml(c, st);
  const yn = (v, yes, no) => v === 'yes' ? `<span class="vchip ok">${yes}</span>` : v === 'no' ? `<span class="vchip">${no}</span>` : '';
  return `<div class="vchips">${st.how ? `<span class="vchip strong">${emHowLabel(st.how)}</span>` : ''}${yn(st.be, '🔒 Break even posé', '🔓 Pas de break even')}${yn(st.part, '✂️ Gains sécurisés en partie', 'Pas de sécurisation partielle')}${yn(st.trail, st.trailHit === 'yes' ? '🪜 Stop suiveur déclenché' : '🪜 Stop suiveur posé', 'Pas de stop suiveur')}</div>` +
    [H.how, H.part, H.trail].filter(Boolean).join('') + (trailOf(t) ? '' : H.verdict || '');
}
/* ==========================================================================
   34. FICHE POSITION EN MODE LECTURE
   ========================================================================== */
var STATE_L = { calm: ['ok', '😌 Calme'], tense: ['warn', '😬 Tendu'], hot: ['bad', '🔥 Chaud'] };
var HONEST_L = { yes: ['ok', '🪞 Franc avec moi-même'], half: ['warn', '🤔 À moitié honnête'], no: ['bad', '🙈 Je me mentais'] };
var PLAN_L = { yes: ['ok', '✅ Plan respecté'], partial: ['warn', '◐ Plan respecté en partie'], no: ['bad', '❌ Plan non respecté'] };
var SECURE_L = { be: ['ok', '🔒 Stop à break even'], lock: ['ok', '🛡 Stop en gain'], part: ['ok', '✂️ Sécurisé en partie'], gain: ['ok', '🏁 Sorti en gain'], gave: ['warn', '😬 Rendu au marché'], lost: ['bad', '💔 Retourné en perte'] };
var VERD_L = {
  read: ['Lecture', { ok: 'Juste', partial: 'Partiellement juste', ko: 'Fausse', na: 'Non évaluable' }],
  anticip: ['Anticipation', { ok: 'Juste et bien timée', early: 'Juste mais trop tôt', late: 'Juste mais trop tard', ko: 'Fausse' }],
  confirm: ['Confirmation', { given: 'Signal donné', notgiven: 'Signal non donné', skipped: 'Entrée sans attendre le signal', na: 'Sans objet' }],
  exec: ['Exécution', { ok: 'Bon endroit, bon moment', early: 'Trop tôt', late: 'Trop tard', level: 'Mauvais niveau', plan: 'Plan non suivi' }]
};
/* --- Lecture visuelle : outils partagés (en-tête, parcours en R, quadrant, résumé, avant/après) --- */
function firstLine(s, max = 150) {
  const L = String(s || '').split('\n').map(x => {
    const l = x.trim(), m = l.match(/^([A-Za-zÀ-ÿ’'][^:]{1,48}?)\s*:\s*(.*)$/);
    return m && (STARTERS[m[1].trim().toLowerCase()] || (m[1].length <= 32 && !/\d/.test(m[1]))) ? m[2].trim() : l;
  }).filter(Boolean)[0] || '';
  return L.length > max ? L.slice(0, max - 1) + '…' : L;
}
/* Phrase-verdict : ce qu'il faut retenir de la position en une ligne */
function posVerdict(t) {
  if (!isClosed(t)) return null;
  const c = t.exitm ? exitCalc(emCtxT(t), t.exitm) : null, cl = t.close || {}, pnl = Number(cl.pnl);
  const read = { ok: 'Bonne lecture', partial: 'Lecture en partie juste', ko: 'Lecture fausse' }[cl.read] || (pnl > 0 ? 'Position gagnante' : pnl < 0 ? 'Position perdante' : 'Position nulle');
  const P1 = processScore(t);
  let ex = '', tone = cl.read === 'ko' ? 'bad' : !P1.pending && P1.n < 5 ? 'warn' : cl.read === 'ok' ? 'ok' : '';
  if (c && c.verdict) {
    const how = t.exitm.how;
    if (c.verdict === 'wrong' && how === 'sl') { ex = Number.isFinite(c.diffR) ? `stop chassé puis TP atteint : ${fmtR(-c.diffR).replace('+', '')} de manque à gagner` : 'stop chassé puis TP atteint'; tone = 'warn'; }
    else if (c.verdict === 'wrong') { ex = `sortie trop tôt : ${fmtR(-c.diffR).replace('+', '')} laissés au marché`; tone = 'warn'; }
    else if (c.verdict === 'right' && how === 'sl') { ex = 'ton stop t’a protégé'; tone = tone || 'ok'; }
    else if (c.verdict === 'right') { ex = how === 'tp' ? 'TP bien placé' : `bonne sortie (${fmtR(c.diffR)} vs laisser faire)`; tone = 'ok'; }
    else if (c.verdict === 'missed') { ex = Number.isFinite(c.extraR) && c.extraR > 0 ? `le marché a continué ${fmtR(c.extraR)} après ton TP` : 'le marché a continué après ton TP'; tone = 'warn'; }
    else if (c.verdict === 'even') ex = 'même résultat que si tu avais laissé faire';
  }
  if (!ex) { const P = processScore(t); if (P.tag) { ex = P.tag[1].replace(/^\S+\s/, '').replace(' ✓', '').toLowerCase(); tone = P.tag[0]; } }
  if (!ex && Number(t.tAdds) > 0) ex = `${plur(t.tAdds, 'renfort')}`;
  return { txt: read + (ex ? ', ' + ex : ''), tone };
}
/* Règle horizontale en R : stop (−1R), entrée (0), TP, sortie, pic, prix après la sortie */
/* o.live : carte « En cours » → le prix du moment (o.now, en R) sur la barre, sans répéter dessous ce que la barre montre déjà */
function posRuler(t, o = {}) {
  const em = t.exitm || {}, ctx = emCtxT(t), c = exitCalc(ctx, em);
  if (!(c.rp > 0) || !c.d) return '';
  const closed = isClosed(t), M = [];
  const add = (r, o) => { if (Number.isFinite(r)) M.push({ r, ...o }); };
  add(-1, { k: 'stop', l: 'Stop', s: '−1\u00a0R' });
  add(0, { k: 'entry', l: 'Entrée', s: '0' });
  if (Number.isFinite(c.rTP)) add(c.rTP, { k: 'tp', l: 'TP', s: fmtR(c.rTP).replace(' R', 'R') });
  const s1 = c.R(num(t.tStop));
  if (Number.isFinite(s1) && Math.abs(s1 + 1) > 0.02) add(s1, { k: 'stop2', l: closed ? 'Stop final' : 'Stop actuel', s: fmtR(s1).replace(' R', 'R') });
  const ex = closed ? (Number.isFinite(c.exitR) ? c.exitR : c.actR) : NaN;
  add(ex, { k: 'exit', l: 'Sortie', s: Number.isFinite(ex) ? fmtR(ex).replace(' R', 'R') : '' });
  const pk = num(t.tPeak), pkR = t.tLatent === 'profit' && pk > 0 && c.usdR > 0 ? pk / c.usdR : NaN;
  if (Number.isFinite(pkR) && !(Number.isFinite(ex) && pkR <= ex + 0.02)) add(pkR, { k: 'peak', l: 'Pic', s: fmtR(pkR).replace(' R', 'R') });
  const after = em.how === 'tp' ? num(em.pxT) : em.how === 'sl' ? num(em.pxS) : num(em.pxM), afR = c.R(after);
  if (closed && Number.isFinite(afR)) add(afR, { k: 'after', l: 'Après', s: fmtR(afR).replace(' R', 'R') });
  if (em.part === 'yes') add(c.partR, { k: 'part', l: 'Partiel', s: Number.isFinite(c.partR) ? fmtR(c.partR).replace(' R', 'R') : '' });
  const now = o.live && Number.isFinite(o.now) ? o.now : NaN;
  const rs = [...M.map(m => m.r), ...(Number.isFinite(now) ? [now] : [])], lo = Math.min(...rs), hi = Math.max(...rs);
  const W = 340, X0 = 16, X1 = W - 16, span = (hi - lo) || 1, x = r => X0 + (r - lo) / span * (X1 - X0);
  const col = { stop: '#e6535b', entry: '#4b9af5', tp: '#3bc78b', stop2: '#f0a13b', exit: '#f2c14e', peak: '#f0a13b', after: '#9dafc5', part: '#6dd5ed' };
  /* la barre ne porte que des repères (pas de texte qui se chevauche) ; l'histoire se lit dessous, dans l'ordre */
  const Y = o.live ? 40 : 24, zone = (a, b, fill, op) => `<rect x="${Math.min(x(a), x(b)).toFixed(1)}" y="${Y - 6}" width="${Math.abs(x(a) - x(b)).toFixed(1)}" height="12" rx="3" fill="${fill}" opacity="${op}"/>`;
  let g = zone(-1, 0, '#e6535b', .28) + (Number.isFinite(c.rTP) ? zone(0, c.rTP, '#3bc78b', .2) : '');
  if (Number.isFinite(ex)) g += `<rect class="rl-fill" x="${Math.min(x(0), x(ex)).toFixed(1)}" y="${Y - 6}" width="${Math.abs(x(ex) - x(0)).toFixed(1)}" height="12" rx="3" fill="${ex >= 0 ? '#3bc78b' : '#e6535b'}"/>`;
  const best = Math.max(Number.isFinite(pkR) ? pkR : -Infinity, Number.isFinite(afR) && em.how !== 'sl' ? afR : -Infinity);
  if (Number.isFinite(ex) && Number.isFinite(best) && best > ex + 0.05) g += `<line x1="${x(ex).toFixed(1)}" x2="${x(best).toFixed(1)}" y1="${Y}" y2="${Y}" stroke="#f0a13b" stroke-width="2.5" stroke-dasharray="4 3"/>`;
  const order = { stop: 0, tp: 1, entry: 2, stop2: 3, part: 4, peak: 5, after: 7, exit: 6 };
  [...M].sort((a, b) => (order[a.k] ?? 0) - (order[b.k] ?? 0)).forEach(m => {
    const X = x(m.r).toFixed(1), C = col[m.k];
    if (m.k === 'exit') g += `<circle cx="${X}" cy="${Y}" r="7" fill="${C}" stroke="#0b1626" stroke-width="2.5"/>`;
    else if (m.k === 'peak' || m.k === 'after') g += `<path d="M${X} ${Y - 9} l-5 -8 h10z" fill="${C}"/>`;
    else if (m.k === 'part') g += `<circle cx="${X}" cy="${Y}" r="4.5" fill="${C}" stroke="#0b1626" stroke-width="2"/>`;
    else g += `<line x1="${X}" x2="${X}" y1="${Y - 11}" y2="${Y + 11}" stroke="${C}" stroke-width="2.5"${m.k === 'stop2' ? ' stroke-dasharray="3 2"' : ''}/>`;
  });
  if (Number.isFinite(now)) { /* prix en direct : du départ jusqu'à maintenant, puis un curseur avec sa valeur en R */
    const C = now >= 0 ? '#3bc78b' : '#e6535b', X = x(now), tx = Math.max(X0 + 22, Math.min(X1 - 22, X));
    g += `<rect x="${Math.min(x(0), X).toFixed(1)}" y="${Y - 6}" width="${Math.abs(X - x(0)).toFixed(1)}" height="12" rx="3" fill="${C}"/><circle cx="${X.toFixed(1)}" cy="${Y}" r="8" fill="#fff" stroke="${C}" stroke-width="3.5"/><text x="${tx.toFixed(1)}" y="${Y - 17}" text-anchor="middle" fill="#fff" font-size="16" font-weight="800">${rL(now)}</text>`;
  }
  /* trois graduations courtes sous la barre : stop, entrée, objectif (l'entrée s'efface si elle colle au stop) */
  const tick = (r, t, anc) => `<text x="${x(r).toFixed(1)}" y="${Y + 26}" text-anchor="${anc}" fill="#a9bad0" font-size="12">${t}</text>`;
  g += tick(-1, '−1\u00a0R', 'start') + (x(0) - x(-1) >= 34 && (!Number.isFinite(c.rTP) || x(c.rTP) - x(0) >= 40) ? tick(0, '0', 'middle') : '') + (Number.isFinite(c.rTP) ? tick(c.rTP, rS(c.rTP), 'end') : '');
  const svg = `<svg class="rruler" viewBox="0 0 ${W} ${Y + 32}" role="img" aria-label="Parcours de la position en R" font-family="system-ui,sans-serif">${g}</svg>`;
  const extra = ['part', 'peak', 'stop2'].map(k => M.find(m => m.k === k)).filter(Boolean);
  /* l'histoire, dans l'ordre où elle s'est passée */
  const sw = m => `<i class="sw sw-${m.k === 'exit' || m.k === 'part' ? 'dot' : m.k === 'peak' || m.k === 'after' ? 'tri' : m.k === 'stop2' ? 'dash' : 'tick'}" style="--c:${col[m.k]}"></i>`;
  const chip = m => `<span class="rs-i${m.k === 'exit' ? ' main' : ''}">${sw(m)}${esc(m.l)} <b>${rS(m.r)}</b></span>`;
  if (o.live) return `<div class="rstory-w">${svg}${extra.length ? `<div class="rl-leg">${extra.map(chip).join('')}</div>` : ''}</div>`;
  const story = ['entry', 'part', 'peak', 'stop2', 'exit', 'after'].map(k => M.find(m => m.k === k)).filter(Boolean);
  const plan = ['stop', 'tp'].map(k => M.find(m => m.k === k)).filter(Boolean);
  return `<div class="rstory-w">${svg}<div class="rl-leg">${story.map(chip).join('<span class="rs-ar">›</span>')}</div><div class="rl-plan">Plan : ${plan.map(chip).join('')}</div></div>`;
}
/* R d'une position ouverte : une seule décimale, la même sur tous les écrans (29/12) ; la deuxième ne faisait que trembler */
function rL(v) { if (!Number.isFinite(v)) return '—'; const x = Math.round(v * 10) / 10; return `${x < 0 ? '−' : '+'}${frN(Math.abs(x), 1)}\u00a0R`; }
/* R court et lisible : « 0 », « −1R », « +0.86R », « +1.5R » */
function rR(v) { const t = rS(v); return t === '0' ? '0 R' : t; }
function rS(v) {
  if (!Number.isFinite(v)) return '—';
  if (Math.abs(v) < 0.005) return '0';
  return (v > 0 ? '+' : '−') + Math.abs(v).toFixed(2).replace(/\.?0+$/, '').replace('.', ',') + '\u00a0R';
}
function prideBar(t) {
  const pr = t.close?.pride || {};
  if (!PRIDE.some(([k]) => pr[k])) return '';
  const L = { entry: 'Prise', flow: 'Déroulé', secure: 'Sécu', exit: 'Sortie', risk: 'Risque' };
  return `<div class="pbar">${PRIDE.map(([k, l]) => `<div><i class="${TONES[pr[k]] || ''}" title="${esc(l)}"></i><small>${L[k]}</small></div>`).join('')}</div>`;
}
/* Prévu / Réel / Leçon en trois lignes */
function storyHtml(t) {
  const sf = t.snapshot?.fields || {}, cl = t.close || {};
  const plan = firstLine(sf.tAnticip || t.tAnticip) || firstLine(sf.tContext || t.tContext);
  const rr = rrCalc({ dir: t.tDirection, entry: t.tEntryActual || sf.tEntryPlan, stop: stop0(t) || t.tStop, target: tp0Of(t), exit: t.tExitActual, how: t.exitm?.how });
  const real = firstLine(cl.compare) || firstLine(cl.deviation) || (rr.note ? rr.note.charAt(0).toUpperCase() + rr.note.slice(1) : '');
  const les = firstLine(cl.lesson, 180);
  if (!plan && !real && !les) return '';
  return `<div class="rstory">${plan ? `<div><span>Prévu</span>${esc(plan)}</div>` : ''}${real ? `<div><span>Réel</span>${esc(real)}</div>` : ''}${les ? `<div class="rlesson">💡 ${esc(les)}</div>` : ''}</div>`;
}
/* Comparateur avant / après : on fait glisser pour voir si le scénario s'est réalisé */
function baCompare(beforeIm, afterIm, gal, labels = ['Avant', 'Après']) {
  if (!beforeIm?.data || !afterIm?.data) return '';
  gal.push({ data: beforeIm.data, name: beforeIm.name, note: beforeIm.note, cv: beforeIm.cv, label: labels[0] }); const i0 = gal.length - 1;
  gal.push({ data: afterIm.data, name: afterIm.name, note: afterIm.note, cv: afterIm.cv, label: labels[1] }); const i1 = gal.length - 1;
  return `<div class="bacmp" style="--x:50%"><img src="${afterIm.data}" alt="" data-gz="${i1}"><img class="ba-top" src="${beforeIm.data}" alt="" data-gz="${i0}">
    <button type="button" class="ba-zoom" data-gz="${i0}" aria-label="Agrandir">⤢</button><span class="ba-l">${esc(labels[0])}</span><span class="ba-r">${esc(labels[1])}</span><i class="ba-bar"></i>
    <input type="range" min="0" max="100" value="50" aria-label="Comparer ${esc(labels[0])} et ${esc(labels[1])}" oninput="this.parentNode.style.setProperty('--x',this.value+'%')"></div>`;
}
/* Alignement des UT : combien vont dans le même sens */
function utAlignBar(uts) {
  const u = uts || {}, tr = UTS.map(([k]) => (u[k] && u[k].trend) || '').filter(Boolean);
  if (tr.length < 2) return '';
  const cnt = { up: 0, down: 0, range: 0, unsure: 0 }; tr.forEach(x => cnt[x]++);
  const dom = cnt.up >= cnt.down ? 'up' : 'down', n = cnt[dom];
  if (!n) return `<div class="utalign"><span>${tr.length} UT lues, aucune tendance directionnelle</span></div>`;
  const ratio = n / tr.length, lvl = ratio >= .8 ? ['ok', 'alignement fort'] : ratio >= .6 ? ['warn', 'alignement moyen'] : ['bad', 'UT en conflit'];
  const word = dom === 'up' ? (n > 1 ? 'haussières' : 'haussière') : (n > 1 ? 'baissières' : 'baissière');
  return `<div class="utalign"><div class="ua-bar">${UTS.map(([k]) => { const x = (u[k] && u[k].trend) || ''; return `<i class="${x || 'off'}" title="${k}"></i>`; }).join('')}</div><span><b>${n} UT sur ${tr.length}</b> ${word} · <b class="tc-${lvl[0]}">${lvl[1]}</b></span></div>`;
}
function posReadView(t) {
  const gal = [], sf = t.snapshot?.fields || {}, closed = isClosed(t), exec = !!String(t.tEntryActual || '').trim();
  const pnl = Number(t.close?.pnl), r = rReal(t), S = v => String(v ?? '').trim();
  const vc = (tone, txt) => `<span class="vchip ${tone || ''}">${/\bcx\b/.test(tone || '') ? `<s>${txt}</s><em class="cxl">🪞 faux à froid</em>` : txt}</span>`;
  const stat = closed ? (pnl > 0 ? ['ok', 'Gagnante'] : pnl < 0 ? ['bad', 'Perdante'] : ['', 'Nulle']) : exec ? ['warn', '⏱ En cours'] : ['', '🔵 Préparée'];
  /* groupes d'onglets : chaque section appartient à un groupe, l'onglet mène à la première section du groupe */
  const GROUPS = [['sum', 'Résumé'], ['plan', 'Plan et exécution'], ['psy', 'Psychologie'], ['media', 'Captures et historique']];
  const secs = [];
  /* chaque section se replie : la fiche se lit comme un sommaire, on ouvre ce qu'on veut voir */
  const sec = (grp, phase, title, body, right = '') => { if (body) secs.push({ grp, html: `<details class="rsec rfold ph-${phase}" data-r="${grp}"><summary class="rsec-h"><i class="rph"></i>${title}${right ? `<small>${right}</small>` : ''}<span class="rchev">⌄</span></summary>${body}</details>` }); };
  const imgs = t.images || [];

  /* en-tête : un seul point focal (le résultat), une phrase-verdict, le parcours, le quadrant, le résumé */
  const tm = d => d ? new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  const fd = fmtDate(t.tExecAt || t.tDate || t.created), when = `${esc(fd.charAt(0).toUpperCase() + fd.slice(1))}${t.tExecAt && closed && t.closedAt ? ` → ${tm(t.closedAt)}` : ''}`;
  /* clôturée : le tracé de la position, un mot, puis les 5 règles ; la couleur dit la règle, jamais le gain (30-journal.js) */
  const V = posVerdict(t), ruler = closed ? '' : posRuler(t), story = storyHtml(t), jt = closed ? jTone(t) : 'live', dq = decisionScore(t);
  const shotsOf = ph => imgs.filter(im => im && im.data && im.phase === ph && !apOf(im));
  const ba = baCompare(shotsOf('before')[0], shotsOf('after')[0], gal, ['Avant', 'Après']);
  const hero = `<section class="rsec rsec-bare" data-r="sum">${ogCardHtml(t)}<div class="rhero jh ${jt}">
    <div class="rh-top"><div style="min-width:0"><div class="rh-inst">${esc(t.tInstrument || 'Sans instrument')} ${dirPill(t.tDirection)}</div>
      <small class="rh-when">${when}</small></div>
      ${closed ? `<div class="jh-r"><b>${jRes(t)}</b>${r !== null && money() ? `<small>${sg(pnl)} ${cuS()}</small>` : ''}</div>` : `<span class="badge ${stat[0]}">${stat[1]}</span>`}</div>
    ${closed ? `${filmBox(t)}<div class="jh-w"><i class="jd-o ${jt}"></i><b>${esc(jWord(t))}</b>${dq.pending ? '' : `<span>Décision ${fmt5(dq.n)}</span>`}</div>${jRulesHtml(t)}${jMiseHtml(t)}` : ''}
    ${V && !closed ? `<div class="rverdict ${V.tone}">${esc(V.txt)}</div>` : ''}
    ${(() => { const m = closed && resultMismatch(t); return m ? `<div class="cf-ch warn" style="margin-top:8px">⚠ Résultat incohérent : tu as saisi un résultat de <b>${esc(sg(Number(t.close.pnl)))} ${cuS()}</b>, mais tes prix (entrée ${esc(pxTxt(t.tEntryActual) || '—')}, sortie ${esc(pxTxt(t.tExitActual) || '—')}) donnent <b>${rR(m.r)}</b>. L’un des deux est faux : corrige-le dans le bilan, sinon tes statistiques mentent.</div>` : ''; })()}
    ${ruler ? `<div class="rruler-w">${ruler}</div>` : ''}${closed ? '' : flBox(t)}
    ${story}
    ${closed ? ruleCardHtml(t) : ''}
    ${exec && t.ct && t.ct.posId && t.source !== 'retro' && !ogWrong(t) ? `<div class="og-l" data-og="${t.id}"><button type="button" class="linkbtn" data-og-do="ask">Ce n’est pas cette position ?</button></div>` : ''}
  </div>${ba ? `<div class="rsub">Avant / après · fais glisser</div>${ba}` : ''}</section>`;

  /* 1. prise de position */
  const rr = rrCalc({ dir: t.tDirection, entry: t.tEntryActual || sf.tEntryPlan || t.tEntryPlan, stop: stop0(t) || t.tStop, target: tp0Of(t), exit: t.tExitActual, how: t.exitm?.how });
  const lotP = sf.tLotPlan || t.tLotPlan, RT = t.source === 'retro', lt = v => esc(String(v || '—').replace('.', ','));
  /* perte au stop, gain visé : écrits dans la fiche, sinon calculés (lot, distance, valeur du point) ; jamais « — » quand l'appli sait */
  const pvt = pvMap()[String(t.tInstrument || '').trim().toUpperCase()], e0 = num((!RT && !t.stopLn && sf.tEntryPlan) || t.tEntryFirst || t.tEntryActual || t.tEntryPlan), lq = num((!RT && lotP) || t.tLotFirst || t.tLotActual), amt = (own, lvl) => { const w = num(own), d = Math.abs(num(lvl) - e0) * lq * pvt; return w > 0 ? opEur(w) : d > 0 ? opEur(d) : '—'; };
  const lossT = amt(sf.tLoss || t.tLoss, stop0(t) || t.tStop), gainT = amt(sf.tGain || t.tGain, tp0Of(t)), rkP = num(sf.tRisk || t.tRisk);
  const lad = posLadder(t);
  const tags = [t.tMode ? `<span class="badge">${esc(t.tMode)}</span>` : '', t.tEntryType ? `<span class="badge">${esc(t.tEntryType)}</span>` : '', prepBadge(t), styleBadge(t)].join('');
  sec('plan', 'exec', 'Prise de position',
    (tags.trim() ? `<div class="rh-meta" style="margin:0 0 12px">${tags}</div>` : '') +
    `<div class="mtiles">${mtile('R prévu', Number.isFinite(rr.planned) ? fmM(rr.planned) + ' R' : '—', 'si objectif atteint')}${mtile('R réalisé', r !== null ? fmtR(r) : '—', rr.note || '')}${RT ? `${mtile('Perte au stop', lossT, t.auto && !t.stopInit ? 'dernier stop vu' : 'à l’entrée')}${mtile('Gain visé', gainT, 'si objectif atteint')}${mtile('Lot', lt(t.tLotActual))}` : `${mtile('Lot', `${lt(lotP)} → ${lt(t.tLotActual)}`, 'prévu → réel', Number(lotP) > 0 && Number(t.tLotActual) > Number(lotP) ? 'bad' : '')}${mtile('Risque max', rkP > 0 ? opEur(rkP) : '—')}${mtile('Perte au stop', lossT)}${mtile('Gain visé', gainT)}`}</div>` +
    (t.snapshot ? `<div class="rsub">${RT ? `Tes niveaux, de l’entrée ${closed ? 'à la fin' : 'à maintenant'}` : 'Prévu → réel'}</div>${planVsRealHtml(t)}` : '') +
    (lad ? `<details class="dt rlad"><summary>Échelle des prix</summary><div class="ladwrap">${lad}</div></details>` : '') +
    (exec ? `<div class="rsub">Cadre de style</div>${styleBoxHtml(t, {}, '⏱ Style')}` : ''),
    t.tExecAt ? 'exécutée ' + tm(t.tExecAt) : '');

  /* 2. préparation figée */
  if (t.source !== 'retro') {
    const kind = !t.snapshot ? null : t.snapshot.legacy ? ['warn', 'photographie reconstituée'] : t.snapshot.preExec ? ['ok', '📸 prise avant exécution'] : ['bad', 'prise après exécution'];
    const TXT = [['tContext', 'Ce que disent les UT ensemble'], ['tAnticip', 'Scénario'], ['tReason', 'Pourquoi ce trade mérite mon capital', 1], ['tConfirm', 'Signal attendu'], ['tExecution', 'Endroit et moment d’entrée'], ['tManagement', 'Gestion et sortie anticipée'], ['tConv', 'Convergence déclarée']];
    const blocks = TXT.map(([k, l, q]) => {
      const v = S(t.snapshot ? sf[k] : t[k]), h = richText(v);
      if (!h) return '';
      const fk = k === 'tAnticip' ? scenarioFork(v) : null;
      return `<div class="rblock"><small>${l}</small>${fk ? `<div class="rtext">${fk}</div>` : q ? `<div class="rquote">${esc(v.replace(/^pourquoi ce niveau mérite du capital\s*:\s*/i, '')).replace(/\n/g, '<br>')}</div>` : `<div class="rtext">${h}</div>`}</div>`;
    }).join('');
    const hasUT = UTS.some(([k]) => t.uts && t.uts[k] && (t.uts[k].trend || rowsOf(t.uts[k]).some(rowFilled)));
    const utB = utReadBlocks(t.uts, gal);
    const changed = t.snapshot ? SNAP_FIELDS.filter(k => S(sf[k]) !== S(t[k]) && !['tStop', 'tTarget', 'tLotPlan'].includes(k)) : [];
    const body = (kind ? `<div class="row" style="margin:0 0 12px"><span class="badge ${kind[0]}">${kind[1]}</span>${t.prepMode ? `<span class="badge" title="${esc((t.prepWhy || []).join(' · '))}">${t.prepMode === 'express' ? '⚡ fiche express' : '🧪 confrontation complète'}</span>` : ''}<span class="badge" id="rSnapInt">intégrité…</span><small class="hint">${toTs(t.snapshot.takenAt) ? 'figée le ' + evWhen(t.snapshot.takenAt) : ''}</small></div>` : '') +
      (hasUT ? `${utStrip(t.uts)}${utAlignBar(t.uts)}` : '') +
      (blocks ? `<div class="rsub">Mon scénario</div>${blocks}` : '') +
      (utB ? `<div class="rsub">Lecture par UT</div>${utB}` : '') +
      (changed.length ? `<details class="dt snapchg"><summary>✏️ ${changed.length} champ${changed.length > 1 ? 's' : ''} modifié${changed.length > 1 ? 's' : ''} depuis la photographie</summary>${changed.map(k => `<div class="sc-row"><b>${esc(SNAP_LABELS[k])}</b><span>${esc(S(sf[k]).slice(0, 80) || '—')}</span><i>→</i><span>${esc(S(t[k]).slice(0, 80) || '—')}</span></div>`).join('')}</details>` : '');
    if (hasUT || blocks || kind) sec('plan', 'prep', 'Préparation figée', body, t.snapshot ? 'avant l’entrée' : 'après coup');
  }

  /* 3. sortie */
  const exH = emReadHtml(t);
  if (exH) sec('plan', 'exit', 'Gestion de la sortie', exH + `<div class="actions"><button type="button" class="ghost small-btn" data-rtab="exitm">✏️ Modifier la gestion de sortie</button></div>`, ({ tp: '🎯 objectif atteint', sl: '🛑 stop touché', manual: '✋ à la main', be: '🔒 break even', trail: '🪜 stop suiveur', time: '⏱ à l’heure prévue' })[t.exitm?.how] || '');
  else if (closed) sec('plan', 'exit', 'Gestion de la sortie', `<div class="callout warn"><span>📝</span><div><b>À compléter</b><br>Break even, sécurisation, stop suiveur, type de clôture et ce qu’a fait le marché après coup : c’est ce qui alimente tes statistiques de sortie.</div></div><div class="actions"><button type="button" class="btn-green" data-rtab="exitm">🏁 Remplir la gestion de sortie</button></div>`);

  /* 4. à l'entrée */
  const st = stateOf(t), ent = [], cx = (k, on) => on && coldWrong(t, k) ? ' cx' : '';
  if (t.source === 'retro' && t.tPrep) { const m = { thought: ['ok', '🧠 Préparé (hors app)'], mixed: ['warn', '🫀 Au feeling'], impulse: ['bad', '⚡ Impulsif'] }[t.tPrep]; if (m) ent.push(vc(m[0] + cx('prep', t.tPrep === 'thought'), m[1])); }
  if (st && STATE_L[st]) ent.push(vc(STATE_L[st][0] + cx('calm', st === 'calm'), 'État ' + STATE_L[st][1]));
  if (t.tProba && probaOf(t)) ent.push(vc(probaOf(t)[0] + cx('proba', t.tProba === 'high'), probaOf(t)[1] + (fxCalc(t.tFx, t.source === 'retro')?.done && fxParse(t.tFx).v !== 2 ? ' · calculé' : '')));
  { const fs = fxSumTxt(t); if (fs) ent.push(vc('', fs)); const pn = fxPolN(t.tFx); if (pn) ent.push(vc('bad', `🗑 ${pn} ${pn > 1 ? 'signaux' : 'signal'} de pollution avant d’entrer`)); }
  if (t.tHonest && HONEST_L[t.tHonest]) ent.push(vc(HONEST_L[t.tHonest][0] + cx('honest', t.tHonest === 'yes'), HONEST_L[t.tHonest][1]));
  const selfs = SELF.filter(([k]) => (t.tSelf || []).includes(k)).map(([k, l, tn]) => vc((tn === 'neg' ? 'bad' : tn === 'pos' ? 'ok' : '') + cx(k, true), l)).join('');
  const C = t.cold && !t.cold.skip ? t.cold : null, cw = C ? C.wrong || [] : [];
  const coldH = C ? `<div class="callout ${cw.length ? 'warn' : 'ok'}" style="margin-bottom:10px"><span>🪞</span><div><b>Relu à froid le ${esc(new Date(C.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }))}</b><br>${cw.length ? `Faux, vu le lendemain : ${esc(cw.map(k => claimL(k).replace(/^\S+\s/, '')).join(', '))}. Barré ci-dessous : ta déclaration d’entrée reste visible, mais elle ne compte plus comme vraie dans tes statistiques.` : 'Tes déclarations d’entrée tiennent le lendemain.'}</div></div>` : '';
  const QA = [['tAnsMiss', 'Sans la perte ni l’opportunité ratée, je le prends'], ['tAnsQual', 'Aussi propre que mes meilleurs trades'], ['tAnsPlan', 'Entrée, stop, objectif et lot écrits'], ['tAccept', 'Perte au stop acceptée, sans revanche']];
  const qa = QA.filter(([k]) => t[k]).map(([k, l]) => `<div class="qrow"><i>${t[k] === 'yes' ? '✅' : '❌'}</i><span>${l}</span></div>`).join('');
  const ctx = riskContext(entryTs(t), t.id);
  const rx = ctx.length ? `<div class="callout bad"><span>🔁</span><div><b>Contexte à risque à l’entrée</b><br>Prise ${Math.round((entryTs(t) - ctx[0].ts) / 60000)} min après : ${esc([...new Set(ctx.map(c => c.label))].join(' + '))}.</div></div>` : '';
  const why = t.source === 'retro' && S(t.tReason) ? `<div class="rblock" style="margin-top:12px"><small>Pourquoi j’ai pris cette position</small><div class="rtext">${richText(t.tReason)}</div></div>` : '';
  const stR = ({ calm: '😌 calme', tense: '😬 tendu', hot: '🔥 chaud' })[stateOf(t)] || '';
  sec('psy', 'entry', 'Mon état à l’entrée',
    coldH + (ent.length ? `<div class="vchips">${ent.join('')}</div>` : '') + (selfs ? `<div class="rsub">Ce qui m’a poussé</div><div class="vchips">${selfs}</div>` : '') + (qa ? `<div class="rsub">Confrontation</div>${qa}` : '') + rx + why, stR);

  /* 5. gestion */
  const gs = SELFG.filter(([k]) => (t.tSelfG || []).includes(k)).map(([, l, tn]) => vc(tn === 'neg' ? 'bad' : 'ok', l)).join('');
  const lat = [];
  if (t.tLatent === 'profit') lat.push(vc('ok', `💰 Passée en profit${S(t.tPeak) ? ' · pic +' + esc(t.tPeak) : ''}`));
  if (t.tLatent === 'never') lat.push(vc('', '🚫 Jamais en profit'));
  if (t.tSecure && SECURE_L[t.tSecure]) lat.push(vc(SECURE_L[t.tSecure][0], SECURE_L[t.tSecure][1]));
  if (Number(t.tAdds) > 0) lat.push(vc('warn', `➕ ${plur(esc(t.tAdds), 'renfort')}`));
  const pk = num(t.tPeak);
  const latTxt = t.tLatent === 'profit' && pk > 0 && Number.isFinite(pnl) && closed ? (pnl >= pk ? `<div class="emline ok">Tu as encaissé ${sg(pnl)} pour un pic de +${fmM(pk)}.</div>` : `<div class="emline ${pnl < 0 ? 'bad' : 'warn'}">Pic à +${fmM(pk)}, clôture à ${sg(pnl)} : ${fmM(pk - pnl)} rendus (${Math.round((pk - pnl) / pk * 100)} % du pic).</div>`) : '';
  const moves = (t.events || []).filter(e => /^Stop (déplacé|éloigné|rapproché)|^Break even|^Profit sécurisé|^Renfort|^État pendant/.test(e.label)).map(e => `<div>${esc(e.label)}<small>${evWhen(e.date)}</small></div>`).join('');
  sec('psy', 'mgmt', 'Gestion pendant la position', (gs ? `<div class="rsub" style="margin-top:0">Ce qui a dirigé mes décisions</div><div class="vchips">${gs}</div>` : '') + (lat.length ? `<div class="rsub">Profit et protection</div><div class="vchips">${lat.join('')}</div>${latTxt}` : '') + (moves ? `<div class="rsub">Actions notées</div><div class="rtl">${moves}</div>` : ''));

  /* 6. bilan */
  const pb = prideBar(t);
  const verd = Object.entries(VERD_L).filter(([k]) => t.close?.[k]).map(([k, [l, m]]) => `<div class="kv"><span>${l}</span><span class="vchip ${t.close[k] === 'na' ? '' : TONES[t.close[k]] || ''}">${esc(m[t.close[k]] || t.close[k])}</span></div>`).join('');
  const top = [t.close?.plan && PLAN_L[t.close.plan] ? vc(PLAN_L[t.close.plan][0], PLAN_L[t.close.plan][1]) : '', t.close?.emo && STATE_L[t.close.emo] ? vc(STATE_L[t.close.emo][0], 'Clôture ' + STATE_L[t.close.emo][1]) : ''].join('');
  sec('psy', 'bilan', 'Bilan', (top ? `<div class="vchips">${top}</div>` : '') + (pb ? `<div class="rsub">Suis-je fier ?</div>${pb}` : '') + (verd ? `<div class="rsub">Verdicts</div>${verd}` : ''), closed ? (decisionScore(t).pending ? `${decisionScore(t).done ? `${decisionScore(t).done} avis sur 5` : ''}` : 'complet ✓') : '');

  /* 7. leçon */
  const c = t.close || {};
  const les = (richText(c.lesson) ? `<div class="callout ok"><span>💡</span><div><b>Point à retenir</b><div class="rtext" style="font-size:15px">${richText(c.lesson)}</div></div></div>` : '') +
    (richText(c.compare) ? `<div class="rblock" style="margin-top:12px"><small>Anticipation vs réalité</small><div class="rtext">${richText(c.compare)}</div></div>` : '') +
    (richText(c.deviation) ? `<div class="rblock"><small>Écart au plan / raison</small><div class="rtext">${richText(c.deviation)}</div></div>` : '');
  sec('psy', 'notes', 'Notes et leçon', les);

  /* 8. captures */
  const shots = apPairHtml(imgs, gal) + ['before', 'during', 'after', ''].map(ph => {
    const l = imgs.filter(im => !apOf(im) && (['before', 'during', 'after'].includes(im.phase) ? im.phase : '') === ph);
    const h = galHtml(l, gal, () => ph ? PH[ph] : 'Capture');
    return h ? `<div class="rsub">${ph ? PH[ph] : 'Non classées'} · ${l.filter(x => x.data).length}</div>${h}` : '';
  }).join('');
  sec('media', 'media', 'Captures', shots, (() => { const n = (t.images || []).filter(x => x && x.data).length; return n ? `${n} capture${n > 1 ? 's' : ''}` : ''; })());

  /* 9. historique */
  const linked = analyses.filter(a => (t.links || []).includes(a.id)).map(a => `<div class="item t-ok" role="button" tabindex="0" data-goa="${a.id}"><b>🔎 ${esc(anaTitle(a))}</b><small>${esc(String(a.aReading || '').slice(0, 120))}</small></div>`).join('');
  const tl = (t.events || []).slice().sort((a, b) => toTs(a.date) - toTs(b.date)).map(e => `<div>${esc(e.label)}<small>${evWhen(e.date)}</small></div>`).join('');
  sec('media', 'media', 'Historique', (linked ? `<div class="rsub" style="margin-top:0">Idée de départ</div>${linked}` : '') + (tl ? `<div class="rsub">Chronologie</div><div class="rtl">${tl}</div>` : ''));

  const used = new Set(['sum', ...secs.map(s => s.grp)]);
  const tabs = `<div class="tabbar" id="rTabs">${GROUPS.filter(([g]) => used.has(g)).map(([g, l]) => `<button type="button" data-r="${g}">${l}</button>`).join('')}</div>`;
  const foot = `<div class="actions rfoot" style="margin:4px 0 8px"><button type="button" data-rtab="close">✏️ ${closed ? 'Modifier le bilan' : 'Compléter le bilan'}</button><button type="button" class="secondary" data-reditprep>Modifier la préparation</button></div>`;
  return { html: hero + tabs + secs.map(s => s.html).join('') + foot, gal };
}

/* ==========================================================================
   35. ÉVOLUTION : statistiques de sortie
   ========================================================================== */
function exitStatsHtml(done) {
  const E = done.filter(t => t.exitm && Object.values(t.exitm).some(v => v !== '' && v != null)).map(t => ({ t, st: t.exitm, c: exitCalc(emCtxT(t), t.exitm) }));
  if (!E.length) return `<p class="hint" style="margin:0">Aucune sortie renseignée sur la période (onglet 🏁 Sortie de la clôture).</p>`;
  const pct = (n, d) => d ? Math.round(100 * n / d) : null;
  const tone3 = p => p === null ? '' : p >= 70 ? 'ok' : p >= 40 ? 'warn' : 'bad';
  const ring = (p, label, sub, tone) => { const Rr = 26, C = 2 * Math.PI * Rr; return `<div class="ring ${tone ? 'r-' + tone : ''}"><svg viewBox="0 0 64 64" width="72" height="72"><circle cx="32" cy="32" r="${Rr}" class="rbg"/><circle cx="32" cy="32" r="${Rr}" class="rfg" stroke-dasharray="${(C * (p || 0) / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle" class="rtx">${p === null ? '—' : p + '%'}</text></svg><b>${label}</b><small>${sub}</small></div>`; };
  const kpi = (l, v, sub, tone) => `<div class="kpi ${tone ? 'k-' + tone : ''}"><small>${l}</small><b>${v}</b><span>${sub || ''}</span></div>`;
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
  const sum = a => a.reduce((x, y) => x + y, 0);
  const amt = (rs, us) => `${rs.length ? fmtR(sum(rs)) : '—'}${money() && us.length ? ' · ' + sg(sum(us)) + ' ' + cuS() : ''}`;
  /* répartition */
  const H = k => E.filter(x => x.st.how === k);
  const tn = { tp: 'ok', sl: 'bad', trail: 'info', be: 'warn', time: 'time', manual: 'mut' };
  const parts = emHows(H('time').length).map(([k, l]) => [l, H(k).length, tn[k]]);
  const tot = sum(parts.map(p => p[1]));
  const stack = tot ? `<div class="stack">${parts.filter(q => q[1]).map(([l, n, c]) => `<i class="bg-${c}" style="flex:${n}" title="${esc(l)}">${n}</i>`).join('')}</div><div class="stack-leg">${parts.map(([l, n, c]) => `<span><u class="bg-${c}"></u>${l} ${n}</span>`).join('')}</div>` : '<p class="hint">Type de clôture non renseigné.</p>';
  /* protection */
  const ans = k => E.filter(x => x.st[k]), yes = k => E.filter(x => x.st[k] === 'yes');
  const trY = yes('trail'), trH = trY.filter(x => x.st.trailHit), trHY = trH.filter(x => x.st.trailHit === 'yes');
  const rings1 = [
    [yes('be').length, ans('be').length, 'Break even'], [yes('part').length, ans('part').length, 'Partiel'],
    [trY.length, ans('trail').length, 'Suiveur posé'], [trHY.length, trH.length, 'Suiveur déclenché']
  ].filter(x => x[1]).map(([a, b, l]) => ring(pct(a, b), l, `${a}/${b}`, '')).join('');
  /* décisions de sortie (manuelle / suiveur / BE) */
  const D = E.filter(x => ['manual', 'trail', 'be'].includes(x.st.how));
  const rated = D.filter(x => ['right', 'wrong', 'even'].includes(x.c.verdict)), right = rated.filter(x => x.c.verdict === 'right');
  const sec = D.filter(x => x.c.diffR > 0), mis = D.filter(x => x.c.diffR < 0);
  const fin = (a, f) => a.map(f).filter(Number.isFinite);
  const secR = fin(sec, x => x.c.diffR), secU = fin(sec, x => x.c.diffUsd), misR = fin(mis, x => x.c.diffR), misU = fin(mis, x => x.c.diffUsd);
  const netR = sum(secR) + sum(misR), netU = sum(secU) + sum(misU);
  /* l'argent n'est qu'une traduction du R : chaque position a son propre risque en argent, donc la somme en argent
     peut avoir un autre signe que la somme en R. Le verdict se lit en R ; l'argent n'apparaît que si demandé, et l'écart est expliqué. */
  const hasU = money() && (secU.length || misU.length), uSplit = hasU && Math.abs(netU) >= 0.5 && Math.sign(netU) !== Math.sign(netR);
  const uIn = hasU && !uSplit ? ' (' + sg(netU) + ' ' + cuS() + ')' : '';
  const uNote = uSplit ? `<br><small class="hint">En argent : ${sg(netU)}. Le signe diffère parce qu’un R ne vaut pas la même somme d’une position à l’autre : les interventions qui t’ont coûté portaient sur des positions plus grosses en argent.</small>` : '';
  const head = rated.length ? `<div class="headline ${netR > 0.05 ? 'ok' : netR < -0.05 ? 'bad' : ''}">${netR > 0.05 ? `✅ Tes interventions sur les sorties t’ont <b>rapporté ${fmtR(netR)}</b>${uIn} par rapport à laisser faire ton stop et ton TP.` : netR < -0.05 ? `❌ Tes interventions sur les sorties t’ont <b>coûté ${fmtR(netR)}</b>${uIn} : laisse davantage travailler ton plan.` : '⚖️ Tes interventions sur les sorties sont neutres : ni gain ni perte nette par rapport au plan.'}<br><small class="hint">Sur ${plur(rated.length, 'sortie relue')} après coup · ${right.length} fois raison.</small>${uNote}</div>` : '';
  const gainEx = D.filter(x => x.c.exitR > 0.02), lossEx = D.filter(x => x.c.exitR < -0.02);
  const aPctTP = avg(fin(gainEx, x => x.c.exitPctTP)), aPctSL = avg(fin(lossEx, x => -x.c.exitR * 100));
  /* suiveur */
  const trP = fin(trHY, x => x.c.trailPctTP), trR = fin(trHY, x => x.c.trailR);
  /* auto */
  const slA = H('sl'), slHunt = slA.filter(x => x.st.afterS === 'tp'), slOk = slA.filter(x => x.st.afterS === 'run');
  const tpA = H('tp'), tpRun = tpA.filter(x => x.st.afterT === 'run'), tpBack = tpA.filter(x => x.st.afterT === 'back');
  const tpExtra = fin(tpRun, x => x.c.extraR);
  /* résultat moyen par type */
  const byHow = EM_HOW.map(([k, l]) => { const T = H(k).map(x => x.t), a = T.map(t => Number(t.close.pnl) || 0), q = T.map(jR).filter(Number.isFinite); return T.length ? `<div class="kv"><span>${l}</span><span><b>${q.length ? rR(avg(q)) : '—'}</b> <small class="hint">en moyenne · ${plur(T.length, 'position')}${q.length > 1 ? ` · ${rR(sum(q))} au total` : ''}${money() ? ` (${sg(+sum(a).toFixed(0))} ${cuS()})` : ''}</small></span></div>` : ''; }).join('');
  /* dernières */
  const VL = { right: ['ok', '✅ raison'], wrong: ['bad', '❌ manque à gagner'], missed: ['warn', '🚀 TP dépassé'], neutral: ['', '↔ neutre'], even: ['', '⚖️ égal'] };
  const last = E.slice().sort((a, b) => closedTs(b.t) - closedTs(a.t)).slice(0, 6).map(x => {
    const v = VL[x.c.verdict], p = Number(x.t.close.pnl);
    return `<div class="item ${itemCls(x.t)}" role="button" tabindex="0" data-eopen="${x.t.id}"><div class="row" style="margin-top:0;justify-content:space-between"><b>${esc(x.t.tInstrument || '—')} · ${dirHtml(x.t)}</b><span class="badge">${jRes(x.t)}${money() && Number.isFinite(jR(x.t)) ? ` · ${sg(+p.toFixed(0))} ${cuS()}` : ''}</span></div><small>${esc(emHowLabel(x.st.how) || 'Clôture ?')}${Number.isFinite(x.c.exitPctTP) && ['manual', 'trail', 'be'].includes(x.st.how) && x.c.exitR > 0 ? ' · ' + pctTxt(x.c.exitPctTP) + ' du TP' : ''}${v ? ` · <span class="tc-${v[0] || ''}">${v[1]}</span>` : ''}${Number.isFinite(x.c.diffR) ? ' · ' + fmtR(x.c.diffR) : ''}</small></div>`;
  }).join('');
  const r1 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1).replace('.', ',') + ' R';
  const cutTP = D.filter(x => x.st.afterM === 'tp').length, cutSL = D.filter(x => x.st.afterM === 'sl').length, reread = D.filter(x => x.st.afterM).length;
  const sR = sum(secR), mR = sum(misR), mxD = Math.max(sR, -mR, 0.1);
  const hero = rated.length ? `<div class="xs-hero ${netR > 0.05 ? 'ok' : netR < -0.05 ? 'bad' : ''}"><small>Tes sorties à la main · bilan</small><b>${netR > 0.05 || netR < -0.05 ? r1(netR) : '≈ 0 R'}</b><span>${netR > 0.05 ? `Tes interventions t’ont <b>rapporté</b> par rapport à laisser faire ton stop et ton TP${uIn}.` : netR < -0.05 ? `Tes interventions t’ont <b>coûté</b> par rapport à laisser faire ton stop et ton TP${uIn}. Laisse davantage travailler ton plan.` : 'Tes interventions n’ont presque rien changé : autant laisser travailler ton plan.'}</span>
      <div class="xs-dv"><div class="xs-side ok"><em>sécurisé</em><div class="sh-bar"><i class="ok" style="width:${Math.round(100 * sR / mxD)}%"></i></div><b class="tc-ok">${secR.length ? r1(sR) : '—'}</b><small>${sec.length} fois</small></div>
      <div class="xs-side bad"><em>manque à gagner</em><div class="sh-bar"><i class="bad" style="width:${Math.round(100 * -mR / mxD)}%"></i></div><b class="tc-bad">${misR.length ? r1(mR) : '—'}</b><small>${mis.length} fois</small></div></div>${uNote}</div>` : head;
  const prot = [[yes('be').length, ans('be').length, '🔒 Break even posé'], [yes('part').length, ans('part').length, '✂️ Gains partiels pris'], [trY.length, ans('trail').length, '🪜 Stop suiveur posé'], [trHY.length, trH.length, '🪜 Suiveur déclenché']].filter(x => x[1]);
  const pRow = ([a2, b2, l]) => `<div class="xs-pr"><span>${l}</span><div class="sh-bar"><i class="ok" style="width:${pct(a2, b2)}%"></i></div><b>${a2} sur ${b2}</b></div>`;
  return hero +
    `<div class="esub">Comment tu clôtures</div>${stack}` +
    (D.length ? `<div class="esub">Quand tu sors à la main</div><div class="sh-grid">
      <div class="sh-t ${rated.length ? tone3(pct(right.length, rated.length)) : ''}"><small>Le marché t’a donné raison</small><b>${rated.length ? `${right.length} fois sur ${rated.length}` : '—'}</b><span>${reread} sur ${D.length} relues après coup</span></div>
      <div class="sh-t"><small>Coupées, puis objectif atteint</small><b class="${cutTP ? 'tc-bad' : 'tc-ok'}">${cutTP}</b><span>${cutTP ? `${cutTP > 1 ? 'positions gagnantes écourtées' : 'position gagnante écourtée'}` : 'aucune écourtée'}</span></div>
      <div class="sh-t"><small>Coupées, puis stop touché</small><b class="${cutSL ? 'tc-ok' : ''}">${cutSL}</b><span>${cutSL ? `bonne${cutSL > 1 ? 's' : ''} sortie${cutSL > 1 ? 's' : ''} : la perte évitée` : 'pas encore arrivé'}</span></div>
      <div class="sh-t"><small>En gain, tu sors à</small><b>${Number.isFinite(aPctTP) ? pctTxt(aPctTP) : '—'}</b><div class="sh-bar"><i class="${Number.isFinite(aPctTP) && aPctTP >= 80 ? 'ok' : 'bad'}" style="width:${Number.isFinite(aPctTP) ? Math.min(100, Math.round(aPctTP)) : 0}%"></i></div><span>de ton TP, en moyenne${Number.isFinite(aPctSL) ? ` · en perte : ${pctTxt(aPctSL)} du chemin vers ton stop` : ''}</span></div>
    </div>` : '') +
    (prot.length ? `<div class="esub">Protection de tes gains</div><div class="xs-prs">${prot.map(pRow).join('')}</div>` : '') +
    '<details class="ev-more"><summary>Détail des sorties : suiveur, stop et TP auto, par type, dernières</summary>' + (trHY.length ? `<div class="esub">Stop suiveur</div><div class="kpis">${kpi('Déclenché en moyenne à', trP.length ? pctTxt(avg(trP)) + ' du TP' : '—', trR.length ? 'soit ' + fmtR(avg(trR)) : '', trP.length ? (avg(trP) >= 60 ? 'ok' : 'warn') : '')}${kpi('Déclenchés', `${trHY.length}/${trY.length}`, 'parmi les suiveurs posés', '')}</div>` : '') +
    (slA.length || tpA.length ? `<div class="esub">Stop et TP automatiques</div><div class="kpis">${slA.length ? kpi('Stops chassés', `${slHunt.length} sur ${slA.length}`, 'objectif atteint après le stop', slHunt.length ? 'bad' : 'ok') + kpi('Stops justifiés', `${slOk.length} sur ${slA.length}`, 'le prix a continué contre moi', '') : ''}${tpA.length ? kpi('TP dépassés ensuite', `${tpRun.length} sur ${tpA.length}`, tpExtra.length ? 'potentiel moy. ' + fmtR(avg(tpExtra)) : '', tpRun.length > tpBack.length ? 'warn' : '') + kpi('TP bien placés', `${tpBack.length} sur ${tpA.length}`, 'retournement après le TP', tpBack.length ? 'ok' : '') : ''}</div>` : '') +
    (byHow ? `<div class="esub">Résultat moyen par type de clôture</div>${byHow}` : '') +
    (last ? `<div class="esub">Dernières sorties</div>${last}` : '') + '</details>';
}
$('eExit').addEventListener('click', e => { const it = e.target.closest('[data-eopen]'); if (it) { go('journal'); showT(it.dataset.eopen); } });
