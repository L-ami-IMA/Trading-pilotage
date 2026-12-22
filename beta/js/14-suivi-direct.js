/* ==========================================================================
   SUIVI EN DIRECT DES POSITIONS OUVERTES
   Même cœur partout (Préparer, Exécutée, fiche) : où est mon stop, ce que je viens de faire.
   Les positions hors app ajoutent le volet comportement : c'est là que l'impulsion a le plus de chances d'être aux commandes.
   ========================================================================== */
function openPositions(retro) { return trades.filter(t => isExec(t) && !isClosed(t) && (t.source === 'retro') === retro).sort((a, b) => execTsOf(b) - execTsOf(a)); }
/* état du stop : risque ouvert, break even, ou profit verrouillé (en R du risque initial) */
function stopState(t) {
  const d = sgn(t.tDirection), e = num(t.tEntryActual), s = num(t.tStop), s0 = num(stop0(t));
  if (!d || !Number.isFinite(e) || !Number.isFinite(s)) return { k: 'unk', tone: 'warn', label: '⚠ Stop non renseigné' };
  const risk0 = Number.isFinite(s0) && s0 !== e ? Math.abs(e - s0) : NaN, lock = d * (s - e), r = lock / risk0;
  if (Math.abs(lock) <= Math.abs(e) * 1e-9 + 1e-9) return { k: 'be', tone: 'ok', label: '🔒 À break even', r: 0 };
  if (lock > 0) return { k: 'lock', tone: 'ok', label: `🛡 Profit sécurisé${Number.isFinite(r) ? ' ' + rR(r) : ''}`, r };
  return { k: 'open', tone: '', label: `⛔ Risque ouvert${Number.isFinite(r) ? ' ' + rR(r) : ''}`, r };
}
/* break even / stop en gain : uniquement des gestes qui protègent. Éloigner passe par « Stop déplacé » et sa confrontation. */
function secureStopPatch(t, kind, px) {
  const d = sgn(t.tDirection), e = num(t.tEntryActual), cur = num(t.tStop), nowIso = new Date().toISOString();
  const to = kind === 'be' ? String(t.tEntryActual || '').trim() : String(px ?? '').trim(), target = num(to);
  if (!d || !Number.isFinite(e)) return { err: 'Entrée ou direction manquante.' };
  if (!Number.isFinite(target)) return { err: 'Indique le prix de ton nouveau stop.' };
  if (kind === 'lock' && d * (target - e) <= 0) return { err: 'Ce stop n’est pas en gain : il doit être au-delà de ton entrée.' };
  if (Number.isFinite(cur) && Math.abs(target - cur) <= Math.abs(cur) * 1e-9) return { err: 'C’est déjà ton stop actuel.' };
  if (Number.isFinite(cur) && d * (target - cur) < 0) return { err: kind === 'be' ? 'Ton stop protège déjà plus que le break even.' : 'Moins protecteur que ton stop actuel : ce serait l’éloigner. Utilise « Stop déplacé ».' };
  const patch = { tStop: to, tLatent: 'profit', tSecure: kind, stopInit: t.stopInit || t.snapshot?.fields?.tStop || t.tStop, ...stopLogPatch(t, to, nowIso, 'gestion') };
  const st = stopState({ ...t, ...patch });
  return { patch, st, label: `${kind === 'be' ? '🔒 Stop à break even' : '🛡 Stop en gain'} : ${t.tStop || '—'} → ${to}${st.k === 'lock' && Number.isFinite(st.r) ? ` (${sg(st.r)} R sécurisés)` : ''}` };
}
var LV_STATES = [['calm', '😌 Calme', 3, 1, 'ok'], ['tense', '😬 Tendu', 6, 5, 'warn'], ['hot', '🔥 Chaud', 8, 7, 'bad']];
var URGES = [['hold', '🧘 Rien, je laisse travailler', 'pos'], ['cut', '✂️ Couper maintenant', 'neg'], ['widen', '↘ Éloigner le stop', 'neg'], ['add', '➕ Renforcer', 'neg'], ['tp', '🎯 Déplacer mon TP', 'neg']];
function urgeReply(k, t) {
  const plan = t ? planInvalidation(t) : '';
  return {
    hold: ['ok', 'C’est le plan. Ne rien faire, c’est le travail.'],
    cut: ['warn', shock('u-cut', ['Couper hors plan : qu’est-ce qui a changé dans le marché, pas dans ton ventre ? Si rien, laisse ton stop et ton TP travailler.', 'Ton stop est ta limite, ton TP ton objectif. Entre les deux, c’est la peur qui veut sortir. Fait de marché ou émotion ?'])],
    widen: ['bad', shock('u-widen', ['Éloigner le stop, c’est accepter de perdre plus que prévu. Le marché a changé, ou c’est toi ?', 'Ton stop a été posé à froid. Qui décide maintenant : ton plan ou ta peur ? Si le scénario a besoin de plus de marge, il est invalidé : clôture.']) + (plan ? ` Ton invalidation : « ${plan} ».` : '')],
    add: ['bad', shock('u-add', ['Renforcer une position qui ne t’a rien prouvé ? Ton plan en prévoyait-il un, avec son risque ?', 'L’envie de charger, c’est souvent l’ego ou la récupération. Chiffre le risque total avant de toucher quoi que ce soit.'])],
    tp: ['warn', 'Rapprocher ton TP par peur, ou l’éloigner par cupidité ? Ton objectif a été fixé à froid : il reste ta référence.']
  }[k] || ['', ''];
}
function selfgList() { return [...document.querySelectorAll('#xSelfG [data-selfg]')].map(b => [b.dataset.selfg, b.textContent.trim(), b.classList.contains('pos') ? 'pos' : 'neg']); }
function lastEvt(t) { const e = (t.events || []).filter(x => !/^Saisie|^Fiche|^Préparation/.test(x.label)).slice(-1)[0]; return e ? `${esc(e.label.length > 70 ? e.label.slice(0, 68) + '…' : e.label)} · ${esc(ago(e.date))}` : ''; }
/* « Comportement maintenant » = des relevés datés (t.tMoments).
   Chaque toucher s'ajoute au MOMENT PRÉSENT, enregistré tout de suite ; retoucher une bulle allumée l'annule.
   Après 3 min sans toucher, le moment se ferme : les bulles se remettent à zéro pour le prochain relevé,
   rien du passé n'est pré-sélectionné, et le moment rejoint la frise. */
var MOMENT_MS = 3 * 6e4;
const curMoment = t => { const m = (t.tMoments || []).at(-1); return m && Date.now() - toTs(m.last || m.at) < MOMENT_MS ? m : null; };
const sgLbl = k => (selfgList().find(x => x[0] === k) || [k, k])[1];
const urLbl = k => (URGES.find(x => x[0] === k) || [k, k])[1];
const moTone = m => m.st === 'hot' || (m.u || []).some(k => k !== 'hold') ? 'bad' : m.st === 'tense' ? 'warn' : m.st === 'calm' || (m.u || []).includes('hold') ? 'ok' : '';
function momentTxt(m) { const S = LV_STATES.find(x => x[0] === m.st); return [S ? S[1] : '', ...(m.d || []).map(sgLbl), ...(m.u || []).map(k => 'envie : ' + urLbl(k).replace(/^\S+\s/, '').toLowerCase())].filter(Boolean).join(' · ') || '—'; }
function momentStrip(t) {
  const M = (t.tMoments || []).slice(-14); if (!M.length) return '';
  return `<span class="mo-strip" title="tes relevés pendant la position">${M.map(m => `<i class="${moTone(m)}"></i>`).join('')}</span>`;
}
function livePsyHtml(t) {
  const cm = curMoment(t), M = t.tMoments || [], past = (cm ? M.slice(0, -1) : M).slice().reverse();
  const left = cm ? Math.max(1, Math.ceil((MOMENT_MS - (Date.now() - toTs(cm.last || cm.at))) / 6e4)) : 0;
  const on = (arr, k) => cm && (arr || []).includes(k) ? ' on' : '';
  return `<div class="mo">
    <div class="mo-top">${cm ? `<span class="mo-live">● Relevé en cours</span><small class="hint">ajoute ce qui est vrai · se ferme dans ${left} min</small>` : `<b>Là, maintenant ?</b><small class="hint">touche ce qui est vrai, c’est enregistré tout de suite</small>`}</div>
    <div class="lv-states">${LV_STATES.map(([k, l, , , tn]) => `<button type="button" class="qs ${tn}${cm && cm.st === k ? ' on' : ''}" data-lv-act="state" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="mo-sec"><small>Ce qui me pilote</small><div class="chips">${selfgList().map(([k, l, c]) => `<button type="button" class="chip ${c}${on(cm && cm.d, k)}" data-lv-act="drive" data-v="${k}">${esc(l)}</button>`).join('')}</div></div>
    <div class="mo-sec"><small>J’ai envie de…</small><div class="chips">${URGES.map(([k, l, c]) => `<button type="button" class="chip ${c}${on(cm && cm.u, k)}" data-lv-act="urge" data-v="${k}">${l}</button>`).join('')}</div></div>
    <div class="lv-msg"></div>
    ${past.length ? `<div class="mo-tl"><small>Relevés précédents ${momentStrip({ tMoments: M.filter(m => m !== cm) })}</small>${past.slice(0, 3).map(m => `<div class="mo-row ${moTone(m)}"><span>${esc(ago(m.at))}</span><b>${esc(momentTxt(m))}</b></div>`).join('')}${past.length > 3 ? `<details class="mo-more"><summary>${past.length - 3} plus ancien(s)</summary>${past.slice(3).map(m => `<div class="mo-row ${moTone(m)}"><span>${esc(ago(m.at))}</span><b>${esc(momentTxt(m))}</b></div>`).join('')}</details>` : ''}</div>` : ''}
  </div>`;
}
/* enregistre un toucher dans le moment présent (ou en ouvre un) ; garde aussi les champs historiques pour les statistiques */
async function momentTap(t0, kind, k) {
  const nowIso = new Date().toISOString(), M = (t0.tMoments || []).map(m => ({ ...m, d: [...(m.d || [])], u: [...(m.u || [])] }));
  let cm = M.at(-1); if (!cm || Date.now() - toTs(cm.last || cm.at) >= MOMENT_MS) { cm = { at: nowIso, st: '', d: [], u: [] }; M.push(cm); }
  cm.last = nowIso;
  const patch = { tMoments: M }; let label, undo = false;
  if (kind === 'state') {
    undo = cm.st === k; cm.st = undo ? '' : k;
    const S = LV_STATES.find(x => x[0] === k);
    label = undo ? `État retiré du relevé : ${S[1]}` : `État pendant la position : ${S[1]}`;
    if (!undo) { patch.tLiveState = { k, at: nowIso }; await quickAct(S[2], S[3]); }
  } else if (kind === 'drive') {
    undo = cm.d.includes(k); cm.d = undo ? cm.d.filter(x => x !== k) : [...cm.d, k];
    const all = new Set(t0.tSelfG || []); if (undo) { if (!M.some(m => m !== cm && (m.d || []).includes(k))) all.delete(k); } else all.add(k);
    patch.tSelfG = [...all];
    label = undo ? `Retiré du relevé : ${sgLbl(k)}` : `Ce qui me pilote : ${sgLbl(k)}`;
  } else {
    undo = cm.u.includes(k); cm.u = undo ? cm.u.filter(x => x !== k) : [...cm.u, k];
    const U = [...(t0.tUrges || [])];
    if (undo) { const i = U.map(x => x.k).lastIndexOf(k); if (i >= 0 && toTs(U[i].at) >= toTs(cm.at) - 1000) U.splice(i, 1); } else U.push({ at: nowIso, k });
    patch.tUrges = U;
    label = undo ? `Envie retirée du relevé : ${urLbl(k)}` : `Envie : ${urLbl(k)}`;
  }
  if (!cm.st && !cm.d.length && !cm.u.length) { M.pop(); }  /* relevé vidé : il disparaît */
  return { updated: await liveSave(t0, patch, label), undo };
}
const isLiveT = t => !!String(t.tEntryActual || '').trim() && !isClosed(t);
/* gestes de la fiche : allumés selon l'état réel de la position */
function cpChipsHtml(t) {
  const st = stopState(t), part = Number(t.tPart) > 0 || t.tSecure === 'part';
  const LK = typeof opLinked === 'function' && opLinked(t);
  const c0 = (k, cls, on, l) => `<button type="button" class="chip ${cls}${on ? ' on' : ''}" data-cp="${k}">${l}${on ? ' ✓' : ''}</button>`;
  const c = c0;
  if (LK) return `<button type="button" class="chip" data-graph-t="${t.id}">📈 Graph</button>` + c('be', 'pos', st.k === 'be', '🔒 Break even') + c('stop', '', false, '↕ Stop / TP') + c('add', 'neg', false, '➕ Noter un renfort');
  return c('be', 'pos', st.k === 'be', '🔒 Break even') + c('lock', 'pos', st.k === 'lock', '🛡 Stop en gain') + (c('part', 'pos', part, `✂️ Partiel${Number(t.tPart) > 1 ? ' ×' + t.tPart : ''}`)) + c('stop', '', false, '↕ Stop déplacé') + c('add', 'neg', false, '➕ Renfort');
}
const latFmt = (t, v) => { const n = Number(String(v).replace(',', '.')), rk = riskR1(t); return !Number.isFinite(n) ? String(v) : rk ? rR(n / rk) : (n > 0 ? '+' : '') + n; };
function latHistHtml(t) {
  const H = (t.events || []).map(e => /^Latent : ([+-]?[\d.]+)/.exec(e.label || '')).filter(Boolean).map(m => m[1]).slice(-5);
  return H.length > 1 ? 'Évolution : ' + H.map(v => `<b>${esc(latFmt(t, v))}</b>`).join(' → ') : '';
}
/* 1 R = le risque initial (stop d'origine), même si le stop a été remonté depuis */
const riskR1 = t => t ? riskReal(t, { stop: t.stopInit || t.snapshot?.fields?.tStop || t.tStop }) : null;
/* gain latent noté : en R si le risque est connu (le montant reste dans la fiche) */
function latNowTxt(t) {
  const v = Number(String(t.tLatNow ?? '').replace(',', '.')); if (String(t.tLatNow ?? '').trim() === '' || !Number.isFinite(v)) return '';
  const rk = riskR1(t), val = rk ? rR(v / rk) : (v > 0 ? '+' : '') + v;
  return `💰 latent ${val}${t.tLatNowAt ? ' · ' + ago(t.tLatNowAt) : ''}`;
}
document.addEventListener('input', e => {
  if (e.target.id !== 'cLatNow') return;
  { const v = Number(e.target.value.replace(',', '.')), pk = $('cPeak'), t1 = trades.find(x => x.id === window.__curTid);
    if (pk && Number.isFinite(v) && v > 0 && (!Number(pk.value) || v > Number(pk.value))) { pk.value = String(v); if ($('cLatent')) $('cLatent').value = 'profit'; }
    if ($('cPeakShow') && t1) $('cPeakShow').innerHTML = pk && pk.value ? `Pic : <b>${esc(latFmt(t1, pk.value))}</b>` : 'Pic : —'; }
  const t = trades.find(x => x.id === window.__curTid), v = Number(e.target.value.replace(',', '.')), rk = riskR1(t);
  if ($('cLatNowR')) $('cLatNowR').textContent = e.target.value.trim() !== '' && Number.isFinite(v) && rk ? '≈ ' + rR(v / rk) : '';
});
function liveCardHtml(t, psy, compact, psyOpen) {
  const LK = typeof opLinked === 'function' && opLinked(t); /* ouverte chez cTrader : les gestes agissent là-bas, jamais une simple note qui ferait croire à une sortie */
  const st = stopState(t), since = (Date.now() - execTsOf(t)) / 6e4, le = lastEvt(t);
  const px = (ic, v, cls = '') => `<span class="lv-px ${cls}">${ic} <b>${esc(v || '—')}</b></span>`;
  return `<div class="lv-card${compact ? ' compact' : ''} lvs-${st.k}" data-lv="${t.id}">
    <div class="lv-head"><div><b>${esc(t.tInstrument || '—')}</b> ${dirPill(t.tDirection)}</div><span class="badge ${st.tone}">${st.label}</span></div>
    <small class="hint lv-meta">${[since >= 0 ? '⏱ depuis ' + esc(fmtDur(since)) : '', latNowTxt(t), t.tMode ? esc(t.tMode) : '', t.tPrep === 'impulse' ? '⚡ entrée impulsive' : t.tPrep === 'mixed' ? '🫀 entrée au feeling' : ''].filter(Boolean).join(' · ')}</small>
    ${typeof opTag === 'function' ? opTag(t) : ''}
    ${posRuler(t) ? `<div class="lv-ruler" data-lvr="${t.id}">${typeof opRuler === 'function' ? opRuler(t) : posRuler(t)}</div>` : ''}
    <div class="lv-pxs">${px('➜', t.tEntryActual)}${px('⛔', t.tStop, st.k === 'open' || st.k === 'unk' ? '' : 'ok')}${trailOf(t) ? `<span class="lv-px ok"><b>${esc(exitPlanOf(t).label)}</b></span>` : px('🎯', t.tTarget)}${t.tLotActual ? `<span class="lv-px">lot <b>${LK && Number(t.ct.closedLots) > 0 ? `${ctLots(num(t.tLotActual) - t.ct.closedLots).replace('.', ',')} sur ` : ''}${esc(String(t.tLotActual).replace('.', ','))}</b></span>` : ''}</div>
    ${trailOf(t) && t.ct && typeof CT !== 'undefined' && CT && (CT.orPil || {})[t.ct.posId] ? `<div class="lv-trail">🤖 ${esc(exitPlanOf(t).label)} : l’appli pose le break even et active le suiveur pour toi tant qu’elle est ouverte. Ne coupe pas à la main.</div>` : ''}
    ${trailOf(t) && !(t.ct && typeof CT !== 'undefined' && CT && (CT.orPil || {})[t.ct.posId]) ? (() => { const P = exitPlanOf(t); if (LK && (OR.pos[String(t.ct.posId)] || {}).trailingStopLoss) return '<div class="lv-trail">🪜 Suiveur actif chez cTrader. Laisse-le faire, ne coupe pas à la main.</div>'; if (LK) return `<div class="lv-trail">${esc(P.label)} : personne ne l’applique pour l’instant. <button type="button" class="small-btn" data-lv-act="pilot">🤖 Appliquer mon plan</button></div>`; return `<div class="lv-trail">${P.mode === 'betrail' ? `🔒 Break-even programmé à <b>+${frR(P.be)}</b> · 🪜 à <b>+${frR(P.act)}</b> : active le suiveur dans cTrader.` : P.dist > 1 ? `🪜 À <b>+${frR(P.act)}</b> : active le suiveur (${frR(P.dist)}) dans cTrader.` : '🪜 Ton suiveur 1 R est actif dans cTrader.'} Ensuite laisse-le faire, ne coupe pas à la main.</div>`; })() : ''}
    <div class="lv-acts${LK ? ' lk' : ''}">${LK
      ? `<button type="button" class="chip graph" data-graph-t="${t.id}">📈 Graph</button>
      <button type="button" class="chip pos${st.k === 'be' ? ' on' : ''}" data-lv-act="be">🔒 Break even${st.k === 'be' ? ' ✓' : ''}</button>
      <button type="button" class="chip" data-lv-act="stop">↕ Stop / TP</button>`
      : `${typeof ctReady === 'function' && ctReady() ? `<button type="button" class="chip graph" data-graph-t="${t.id}">📈 Graph</button>` : ''}
      <button type="button" class="chip pos${st.k === 'be' ? ' on' : ''}" data-lv-act="be">🔒 Break even${st.k === 'be' ? ' ✓' : ''}</button>
      <button type="button" class="chip pos${st.k === 'lock' ? ' on' : ''}" data-lv-act="lock">🛡 Stop en gain${st.k === 'lock' ? ' ✓' : ''}</button>
      <button type="button" class="chip pos${Number(t.tPart) > 0 || t.tSecure === 'part' ? ' on' : ''}" data-lv-act="part">✂️ Partiel${Number(t.tPart) > 0 || t.tSecure === 'part' ? ' ✓' : ''}${Number(t.tPart) > 1 ? ' ×' + t.tPart : ''}</button>
      <button type="button" class="chip" data-lv-act="stop">↕ Stop</button>
      <button type="button" class="chip neg" data-lv-act="add">➕ Renfort</button>`}
    </div>
    <div class="lv-lock hide"><input inputmode="decimal" autocomplete="off" placeholder="Nouveau stop, au-delà de ${esc(t.tEntryActual || 'l’entrée')}"><button type="button" class="small-btn btn-green" data-lv-act="lockgo">Valider</button><button type="button" class="ghost small-btn" data-lv-act="lockx">✕</button></div>
    ${psy ? `<details class="lv-psy"${psyOpen || curMoment(t) ? ' open' : ''}><summary>🫀 Comportement maintenant ${momentStrip(t)}${(t.tMoments || []).length ? ` <span class="hint">· ${plur((t.tMoments || []).length, 'relevé')}</span>` : ''}</summary>${livePsyHtml(t)}</details>` : '<div class="lv-msg"></div>'}
    <small class="hint lv-last">${le ? 'Dernier geste : ' + le : 'Aucun geste noté pour l’instant.'}</small>
    ${LK ? opCloseHtml(t) : ''}
    ${xcHtml(t)}
  </div>`;
}
function renderLive() {
  const box = (id, retro, title, hint) => {
    const el = $(id); if (!el) return;
    if (OR.hold && el.contains(OR.hold.el)) { OR.homeDirty = true; return; } /* pas de redessin sous le doigt */
    if (el.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
    if (el.querySelector('.xc-panel:not(.hide)')) return; /* clôture express en cours de saisie : on ne l'efface pas */
    const L = openPositions(retro).filter(t => !(typeof opLinked === 'function' && opLinked(t))); /* ouverte chez cTrader : elle se gère sur l'Accueil, à un seul endroit */
    /* replié par défaut : le formulaire reste en haut de page ; un toucher ouvre la gestion */
    const wasOpen = !!el.querySelector('details.lv-wrap[open]'), psyOpen = new Set([...el.querySelectorAll('details.lv-psy[open]')].map(x => x.closest('[data-lv]')?.dataset.lv));
    el.innerHTML = L.length ? `<details class="lv-wrap"${wasOpen ? ' open' : ''}><summary class="lv-title"><b>📡 ${title} · ${L.length}</b><span class="lv-sum">${L.map(t => { const st = stopState(t); return `<span class="badge ${st.tone}">${esc(t.tInstrument || '—')} ${t.tDirection === 'Vente' ? '▼' : '▲'} · ${st.label}</span>`; }).join('')}</span><small class="hint">${hint}</small></summary>${L.map(t => liveCardHtml(t, true, true, psyOpen.has(t.id))).join('')}</details>` : '';
  };
  box('xLive', true, 'Positions sans préparation en cours', 'Note ce que tu fais et ce que tu ressens, au moment où ça arrive.');
  box('pLive', false, 'Positions préparées en cours', 'Ton plan est figé : note juste ta gestion.');
  if ($('pStreak')) $('pStreak').innerHTML = streakHtml(false);
}
async function liveSave(t0, patch, label, more = []) {
  const nowIso = new Date().toISOString();
  const updated = { ...t0, ...patch, events: [...(t0.events || []), { date: nowIso, label }, ...more], updated: nowIso };
  try { await dbPut('trades', updated); upsert(trades, updated); } catch (err) { toast('Erreur : ' + err.message, true); return null; }
  try { navigator.vibrate?.(12); } catch (e) { /* pas de vibreur : sans importance */ }
  renderAll();
  /* la fiche ouverte n'est pas re-rendue par renderAll : on rafraîchit son bloc « comportement maintenant » pour que la sélection se voie */
  document.querySelectorAll(`#tDetail [data-lv="${updated.id}"]`).forEach(el => { if (!el.classList.contains('lv-card')) el.innerHTML = livePsyHtml(updated); });
  if (window.__lvAfter) window.__lvAfter(updated.id);
  return updated;
}
function lvMsg(card, tone, html) { const m = card.querySelector('.lv-msg'); if (m) m.innerHTML = html ? `<div class="cf-ch ${tone}">${html}</div>` : ''; }
function openLiveIn(id, tab, cp) { window.__mgFrom = document.querySelector('.page.active')?.id || ''; go('journal'); showT(id, false, 'edit', tab); if (cp) setTimeout(() => document.querySelector(`#tDetail [data-cp="${cp}"]`)?.click(), 80); }
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-lv-act]'); if (!b) return;
  const card = b.closest('[data-lv]'), t0 = card && trades.find(x => x.id === card.dataset.lv); if (!t0) return;
  const a = b.dataset.lvAct, lockBox = card.querySelector('.lv-lock');
  if (a === 'open') return openLiveIn(t0.id, 's2');
  if (a === 'pilot') { try { await ordC(); if (!OR.pos[t0.ct.posId]) await ordReconcile(); await ordPosAct('pilot', String(t0.ct.posId)); renderAll(); } catch (er) { toast(ordHuman(er), true); } return; }
  if (a === 'close') return openLiveIn(t0.id, 's3');
  if (a === 'stop' && opLinked(t0)) { opEditStop(t0.ct.posId); return; }
  if (a === 'stop' || a === 'add') return openLiveIn(t0.id, 's2', a);
  if (a === 'lock') { if (!lockBox) return openLiveIn(t0.id, 's2', 'lock'); lockBox.classList.toggle('hide'); lockBox.querySelector('input').focus(); return; }
  if (a === 'lockx') { lockBox.classList.add('hide'); return; }
  if (a === 'be' || a === 'lockgo') {
    const r = secureStopPatch(t0, a === 'be' ? 'be' : 'lock', a === 'lockgo' ? lockBox.querySelector('input').value : null);
    if (r.err) { toast(r.err, true); return; }
    /* position passée depuis l'appli (ou reliée) : le stop est d'abord modifié chez cTrader, puis noté */
    const atBroker = typeof ordAmendFromFiche === 'function' ? await ordAmendFromFiche(t0, r.patch.tStop) : null;
    if (atBroker === false) return;
    if (atBroker) r.label += ' · posé chez cTrader';
    if (await liveSave(t0, r.patch, r.label)) toast(r.st.k === 'lock' ? `${atBroker ? '🛡 Stop en gain posé chez cTrader' : 'Profit verrouillé'} : ${r.st.label.replace('🛡 Profit sécurisé ', '')}. Le reste est du bonus.` : (atBroker ? '🔒 Break even posé chez cTrader' : 'Break even noté') + ' : cette position ne peut plus te coûter.');
    return;
  }
  if (a === 'part') {
    const sec = ['be', 'lock'].includes(t0.tSecure) ? t0.tSecure : 'part';
    if (await liveSave(t0, { tSecure: sec, tLatent: 'profit', tPart: (Number(t0.tPart) || 0) + 1 }, '✂️ Profit sécurisé en partie')) toast('Sécurisation partielle notée.');
    return;
  }
  if (a === 'state' || a === 'drive' || a === 'urge') {
    const { updated: u, undo } = await momentTap(t0, a, b.dataset.v);
    if (!u) return;
    const c2 = document.querySelector(`#tDetail [data-lv="${t0.id}"]`) && card.closest('#tDetail') ? card : (document.querySelector(`[data-lv="${t0.id}"]`) || card);
    if (undo) { lvMsg(c2, '', ''); return; }
    if (a === 'urge') { const [tone, txt] = urgeReply(b.dataset.v, t0); lvMsg(c2, tone, esc(txt)); }
    else if (a === 'state' && b.dataset.v === 'hot') lvMsg(c2, 'bad', 'État chaud noté. Aucune décision tant que tu es là-dedans : ton stop et ton TP travaillent pour toi.');
    else lvMsg(c2, 'ok', '✓ Ajouté au relevé.');
    return;
  }
});

if (typeof xTense === 'function') xTense();
/* ---------- Exécutée : barre du bas, incohérences en direct ---------- */
var xPrevIss;
function renderXDock() {
  if (!$('xIssues')) return;
  xPrevIss = xPrevIss || new Set();
  const v = id => $(id).value.trim();
  const e = num(v('xEntry')), st = num(v('xStop')), tp = num(v('xTarget')), x = num(v('xExit')), pnl = num(v('xPnl')), peak = num(v('xPeak'));
  const rr = rrCalc({ dir: v('xDir'), entry: v('xEntry'), stop: v('xStop'), target: v('xTarget'), exit: v('xExit') }), d = rr.d;
  const iss = [];
  const add = (lvl, key, txt, tab) => iss.push([lvl, key, txt, tab]);
  if (!v('xInstrument')) add('miss', 'inst', 'instrument', 'pos');
  if (!d) add('miss', 'dir', 'direction', 'pos');
  if (!v('xEntry')) add('miss', 'entry', 'entrée', 'pos');
  if (!v('xLot')) add('miss', 'lot', 'lot', 'pos');
  if (v('xDate') && toTs(v('xDate')) > Date.now() + 60000) add('bad', 'fut', 'date dans le futur', 'pos');
  if (d && Number.isFinite(e)) {
    if (Number.isFinite(st) && d * (st - e) >= 0) add('bad', 'stopside', 'stop du mauvais côté de l’entrée', 'pos');
    if (Number.isFinite(tp) && d * (tp - e) <= 0) add('bad', 'tpside', 'objectif du mauvais côté de l’entrée', 'pos');
    if (Number.isFinite(x) && Number.isFinite(pnl) && pnl !== 0 && x !== e && Math.sign(d * (x - e)) !== Math.sign(pnl)) add('bad', 'pnlsign', pnl > 0 ? 'résultat positif mais sortie en perte' : 'résultat négatif mais sortie en gain', 'res');
  }
  if (v('xEntry') && !v('xStop')) add('warn', 'nostop', 'aucun stop renseigné', 'pos');
  if (v('xPnl') && !v('xExit')) add('info', 'noexit', 'prix de sortie manquant : R réalisé incalculable', 'res');
  if (v('xLatent') === 'never' && pnl > 0) add('bad', 'never', '« jamais en profit » mais résultat positif', 'mgmt');
  if (v('xLatent') === 'profit' && Number.isFinite(peak) && Number.isFinite(pnl) && pnl > peak) add('warn', 'peak', 'résultat au-dessus du profit latent max', 'mgmt');
  if (v('xSecure') === 'gain' && pnl < 0) add('bad', 'sgain', '« sorti en gain » mais résultat négatif', 'mgmt');
  if (v('xSecure') === 'lost' && pnl > 0) add('bad', 'slost', '« retourné en perte » mais résultat positif', 'mgmt');
  const negOn = !!$('xSelf').querySelector('.chip.neg.on'), posOn = !!$('xSelf').querySelector('.chip.pos.on');
  if (negOn && posOn) add('warn', 'mixself', 'émotion et maîtrise cochées ensemble', 'ctx');
  if (v('xPrep') === 'thought' && negOn) add('warn', 'prepneg', '« préparé » mais entrée dictée par l’émotion', 'ctx');
  if (v('xState') === 'hot' && $('xSelf').querySelector('[data-self=control].on')) add('warn', 'hotctrl', 'état chaud mais « maîtrise »', 'ctx');
  if (v('xPrep') === 'impulse' && v('xProba') === 'high') add('warn', 'imphigh', 'impulsif mais « forte proba » : vraiment ?', 'ctx');
  if (v('xHonest') === 'no') add('warn', 'liar', 'tu admets ne pas être honnête : écris ce que tu ne voulais pas voir', 'ctx');
  if (v('xPrRisk') === 'good' && v('xEntry') && !v('xStop')) add('bad', 'riskgood', 'fier du risque sans stop posé', 'res');
  if (/manuel avant le TP/.test(rr.note)) add('info', 'early', `coupée avant le TP : ${sg(rr.real)} R au lieu de ${frN(rr.planned, 2)} R prévus`, 'res');
  const rank = { miss: 0, bad: 1, warn: 2, info: 3 };
  iss.sort((a, b) => rank[a[0]] - rank[b[0]]);
  const block = iss.filter(i => i[0] === 'miss' || i[0] === 'bad').length, warns = iss.filter(i => i[0] === 'warn').length;
  const cls = { miss: 'm-miss', bad: 'm-bad', warn: 'm-warn', info: '' };
  const prev = xPrevIss;
  xPrevIss = new Set(iss.map(i => i[1]));
  $('xIssues').innerHTML = iss.length ? iss.map(([l, k, txt, tab]) => `<button type="button" class="mchip ${cls[l]}${prev.has(k) ? '' : ' pop'}" data-xgo="${tab}">${l === 'info' ? 'ℹ️ ' : ''}${esc(txt)}</button>`).join('') : '<span class="okline" style="margin:0">Cohérent : rien à signaler.</span>';
  const g = $('xGuard');
  g.innerHTML = block ? `⛔ <b>${block}</b>` : warns ? `⚠ <b>${warns}</b>` : '✅';
  g.className = 'pd-stop ' + (block ? 'bad' : warns ? 'warn' : 'ok');
  const pnlChip = Number.isFinite(pnl) ? `<span class="mchip">Résultat <b>${sg(pnl)}</b></span>` : '';
  const lossChip = v('xLoss') ? `<span class="mchip">🛑 Perte au stop <b>${esc(v('xLoss'))}</b></span>` : '';
  $('xMetrics').innerHTML = rrChips(rr) + lossChip + pnlChip;
  const req = iss.some(i => i[0] === 'miss');
  $('xSave').textContent = req ? 'Enregistrer ⚠' : 'Enregistrer ✓';
  $('xSave').classList.toggle('btn-orange', req);
  $('xSave').classList.toggle('btn-green', !req && !block);
}
$('xIssues').onclick = e => { const b = e.target.closest('[data-xgo]'); if (b) setXTab(b.dataset.xgo, true); };
$('xGuard').onclick = () => { const b = $('xIssues').querySelector('[data-xgo]'); if (b) b.click(); };
renderXDock();
/* ---------- Bulles d'instrument ---------- */
/* tes favoris d'abord, puis les instruments que tu trades vraiment (les plus récents) : la bulle utile est toujours sous le pouce */
function favList() {
  const own = String(settings.favs || '').trim(), split = v => v.split(/[\n;,]+/).map(x => x.trim()).filter(Boolean);
  const rec = [...trades, ...skipped].map(t => [t.created || t.tDate, t.tInstrument]).concat(analyses.map(a => [a.created || a.aDate, a.aInstrument]))
    .sort((x, y) => toTs(y[0]) - toTs(x[0])).map(x => String(x[1] || '').trim()).filter(Boolean);
  const all = [...new Map([...(own ? split(own) : []), ...rec, ...(own ? [] : split('DAX, DJ, NASDAQ, BTC'))].map(x => [x.toUpperCase(), x])).values()];
  return all.slice(0, own ? Math.max(split(own).length, 8) : 6);
}
function fillInst(cid, iid) {
  const el = $(cid), cur = $(iid).value.trim(), favs = favList();
  const list = cur && !favs.some(f => f.toUpperCase() === cur.toUpperCase()) ? [...favs, cur] : favs;
  const key = list.join('|');
  if (el.dataset.k === key) return;
  el.dataset.k = key;
  el.innerHTML = list.map(x => `<button type="button" class="chip" data-v="${esc(x)}">${esc(x)}</button>`).join('') + `<button type="button" class="chip chip-add" data-other="${iid}" title="Autre instrument">＋</button>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-other]');
  if (!b) return;
  const id = b.dataset.other, val = await askInline('Autre instrument', 'Nom de l’instrument (ex. NASDAQ, XAUUSD).', 'Instrument');
  if (!val || !val.trim()) return;
  $(id).value = val.trim().toUpperCase();
  $(id).dispatchEvent(new Event('input', { bubbles: true }));
  syncSeg();
});

/* ---------- Confrontation ---------- */
function setCh(id, cls, html) {
  const el = $(id);
  if (!el) return;
  const k = cls + '|' + html;
  if (el.dataset.k === k) return;
  el.dataset.k = k;
  el.className = 'cf-ch' + (cls ? ' ' + cls : '');
  el.innerHTML = html;
}
function cfStats() {
  const done = trades.filter(isClosed), v = k => $(k).value.trim(), rows = [];
  const add = (label, arr) => {
    if (!arr.length) return;
    const sum = arr.reduce((x, t) => x + (Number(t.close.pnl) || 0), 0), w = arr.filter(t => Number(t.close.pnl) > 0).length;
    rows.push({ label, n: arr.length, avg: sum / arr.length, wr: Math.round(100 * w / arr.length) });
  };
  const pr = v('tProba');
  if (pr) add(`Avantage ${(PROBA[pr] || [])[1] || pr}`, done.filter(t => t.tProba === pr));
  const a = acts[0];
  if (a) { const st = isRed(a) ? 'hot' : stTense(a) ? 'tense' : 'calm'; add(`État ${{ calm: '😌 calme', tense: '😬 tendu', hot: '🔥 chaud' }[st]}`, done.filter(t => stateOf(t) === st)); }
  if (riskContext(Date.now(), '').length) add('🔁 Juste après perte / frustration', done.filter(t => riskContext(entryTs(t), t.id).length));
  [...$('tSelfP').querySelectorAll('.chip.on')].forEach(b => add(b.textContent, done.filter(t => (t.tSelf || []).includes(b.dataset.self))));
  if (v('tInstrument') && v('tDirection')) add(`${v('tInstrument')} · ${v('tDirection').toLowerCase()}`, done.filter(t => String(t.tInstrument || '').toUpperCase() === v('tInstrument').toUpperCase() && t.tDirection === v('tDirection')));
  if (!rows.length) return '<p class="hint" style="margin:0;grid-column:1/-1">Pas encore assez d’historique : remplis la fiche, tes chiffres apparaîtront ici.</p>';
  return rows.map(r => `<div class="cf-stat ${r.avg < 0 ? 'bad' : r.avg > 0 ? 'ok' : ''}"><span>${esc(r.label)}</span><b>${sg(r.avg)}</b><small>moy. · ${plur(r.n, 'trade')} · ${r.wr} % gagnants</small></div>`).join('');
}
function renderConfront() {
  const v = k => $(k).value.trim(), q = x => x ? `<b>${esc(x)}</b>` : '<b class="tc-bad">?</b>';
  const isNew = notExecuted(), pr = v('tProba'), low = ['low', 'casino'].includes(pr);
  const a = acts[0], fresh = actAge() <= cfgN('fresh'), red = isRed(a);
  const ctx = isNew ? riskContext(Date.now(), '') : [];
  const why = ctx.length ? `${[...new Set(ctx.map(c => c.label))].join(' + ')} il y a ${Math.round((Date.now() - ctx[0].ts) / 60000)} min` : '';
  const e = num(v('tEntryPlan')), st = num(v('tStop')), tp = num(v('tTarget'));
  const rr = [e, st, tp].every(Number.isFinite) && e !== st ? frN(Math.abs(tp - e) / Math.abs(e - st), 2).replace(',00', '') + ' R' : '';
  const dirW = v('tDirection') === 'Achat' ? 'acheter' : v('tDirection') === 'Vente' ? 'vendre' : '';
  const loss = v('tLoss') || v('tRisk');
  const selfOn = [...$('tSelfP').querySelectorAll('.chip.on')];
  const negOn = selfOn.filter(b => b.classList.contains('neg'));
  const stTxt = !a ? '' : (red ? '🔥 chaud' : stTense(a) ? '😬 tendu' : '😌 calme') + ' · ' + ago(a.date);
  $('cfMirror').innerHTML = `Tu t’apprêtes à ${q(dirW)} ${plur(q(v('tLotPlan').replace('.', ',')), 'lot')} de ${q(v('tInstrument'))}${v('tEntryType') ? `, en <b>${esc(v('tEntryType').toLowerCase())}</b>` : ''}, en risquant ${q(loss ? fmM(num(loss)) + ' €' : '')} pour viser ${q(rr)}.<br>Avantage : ${q(pr ? (PROBA[pr] || [])[1] : '')}${stTxt || sitsNow({}).length ? ` · État : ${q(stTxt)}` : ''}.${why ? `<br><span class="tc-bad">⚠ Juste après : ${esc(why)}.</span>` : ''}${selfOn.length ? `<br>Moteur : <b>${esc(selfOn.map(b => b.textContent).join(', '))}</b>.` : ''}`;
  { const h = cfStats(); $('cfStats').innerHTML = h; const none = !h.includes('cf-stat'); $('cfStats').classList.toggle('hide', none); $('cfStatsH').classList.toggle('hide', none); }

  const rd = [], or = [], full = !lastFx || lastFx.full;
  { const iss = etIssue(); if (iss) or.push(iss[2]); }
  linkedIds().map(id => analyses.find(a => a.id === id)).filter(Boolean).forEach(a => anaWarnings(a).forEach(([t]) => { if (t === 'bad') or.push('position contraire à ton analyse'); }));
  if (linkedIds().some(id => analyses.find(a => a.id === id)?.aNextKind === 'wait')) or.push('ton analyse disait d’attendre');
  /* 1 */
  const aM = v('tAnsMiss');
  if (aM === 'no') { setCh('cfChMiss', 'bad', shock('miss', ['Alors ce trade n’est pas le tien : c’est la perte qui veut trader. Ferme la fiche.', 'Tu viens de le dire toi-même : sans cette perte, tu ne serais pas là. Ce n’est pas un trade, c’est une revanche. Ferme la fiche.', 'Ce n’est pas le marché qui t’appelle, c’est ce que tu as raté. Ferme la fiche avant qu’elle te coûte.'])); rd.push('tu ne le prendrais pas sans la perte / l’opportunité ratée'); }
  else if (aM === 'yes' && ctx.length) setCh('cfChMiss', 'warn', `Il y a ${Math.round((Date.now() - ctx[0].ts) / 60000)} min : ${esc([...new Set(ctx.map(c => c.label))].join(' + '))}. C’est exactement ce que répond quelqu’un qui veut se refaire. Tu es sûr ?`);
  else setCh('cfChMiss', '', '');
  if (!aM) { if (full) or.push('question 1 sans réponse'); }
  /* 2 */
  const aQ = v('tAnsQual');
  const fq = fxCalc(v('tFx'), false);
  if (fq && fq.done) { if (aQ === 'yes') setCh('cfChQual', 'ok', '✓ Oui : tes faits donnent un avantage fort.'); else { setCh('cfChQual', 'bad', `Non : tes faits donnent « ${esc((PROBA[fq.pr] || [])[1] || fq.pr)} ». Tes meilleurs trades, c’est plus d’éléments, un niveau décisif et la tendance avec toi.`); rd.push('setup sous ton seuil de qualité'); } }
  else if (fq) setCh('cfChQual', 'warn', 'Termine les faits du graphique, juste au-dessus : la réponse s’écrira toute seule.');
  else if (aQ === 'no') { setCh('cfChQual', 'bad', 'Tu connais déjà la réponse : ce n’est pas un trade de ton plan.'); rd.push('setup sous ton seuil de qualité'); }
  else if (aQ === 'yes' && pr && pr !== 'high') { setCh('cfChQual', 'bad', `Contradiction : tu as déclaré un avantage « ${esc((PROBA[pr] || [])[1] || pr)} ». Tes meilleurs trades n’étaient pas « moyens ». Laquelle de tes deux réponses est fausse ?`); rd.push('qualité et avantage se contredisent'); }
  else if (!fq) setCh('cfChQual', 'warn', 'Réponds aux faits du graphique, juste au-dessus : la réponse s’écrira toute seule.');
  if (!aQ) { if (full) or.push('question 2 : les faits du graphique'); }
  /* 3 */
  const aP = v('tAnsPlan');
  const holes = [['entrée', 'tEntryPlan'], ['stop', 'tStop'], ['objectif', 'tTarget'], ['lot', 'tLotPlan'], ['mouvement attendu', 'tAnticip']].filter(([, k]) => !v(k) && !(k === 'tTarget' && isTrailPlan())).map(([l]) => l);
  if (aP === 'yes' && holes.length) { setCh('cfChPlan', 'bad', `Tu as dit « Oui », mais il manque : ${esc(holes.join(', '))}. ${shock('plan', ['Oubli, incohérence, ou tu viens de te mentir ?', 'Distraction, ou tu voulais tellement entrer que tu as répondu sans vérifier ?', 'Simple oubli, ou une partie de toi a déjà décidé d’entrer ?'])} Complète, puis réponds à nouveau.`); rd.push('plan déclaré écrit alors qu’il manque : ' + holes.join(', ')); }
  else if (aP === 'no') { setCh('cfChPlan', 'warn', `Il manque encore : ${esc(holes.join(', '))}. Écris-les : 🧠 Synthèse puis 🎯 Lot & prix.`); or.push('plan pas encore écrit'); }
  else setCh('cfChPlan', aP === 'yes' ? 'ok' : '', aP === 'yes' ? '✓ Noté. Tu la retrouveras dans ton bilan, face à ce qui s’est vraiment passé.' : '');
  if (!aP) { if (full) or.push('question 3 : ton pré-mortem'); }
  /* 4 */
  const reason = v('tReason');
  const whyKey = reason.length < 15 ? 'none' : reason;
  if ($('cfWhy').dataset.k !== whyKey) {
    $('cfWhy').dataset.k = whyKey;
    $('cfWhy').innerHTML = reason.length < 15
      ? `<div class="cf-ch bad">Tu n’as pas écrit pourquoi ce trade mérite ton capital. Sans phrase, pas de trade.</div><button type="button" class="secondary small-btn" style="margin-top:8px" data-pgo="reason">✍️ L’écrire · étape 2 Scénario</button>`
      : `<blockquote class="cf-quote">« ${esc(reason)} »</blockquote><div class="hint" style="margin:6px 0 0">Ça tiendrait devant un trader que tu respectes ?</div>`;
  }
  if (reason.length < 15) or.push('raison non écrite');
  /* 5 */
  const aA = v('tAccept'), amt = v('tAcceptAmt'), exp = expectedLosses();
  if (aA === 'no') { setCh('cfChAccept', 'bad', 'Alors ce risque est trop gros pour toi aujourd’hui. Baisse le lot ou passe ton tour.'); rd.push('perte au stop non acceptée'); }
  else if (aA === 'yes') setCh('cfChAccept', 'ok', amt ? `−${esc(amt)} : c’est le prix de ce trade. Si le stop est touché, c’est fini pour ce scénario.` : 'Perte acceptée.');
  else if (!exp.length) setCh('cfChAccept', 'warn', 'Impossible de vérifier : renseigne entrée, stop et lot (ou la perte au stop) dans 🎯 Lot & prix.');
  else if (amt) setCh('cfChAccept', 'bad', 'Ce n’est pas ce que tu risques. Faute de frappe, ou tu allais entrer sans savoir combien tu peux perdre ? Relis ta fiche.');
  else setCh('cfChAccept', '', '');
  if (!aA) { if (full) or.push('question 5 sans réponse'); }
  /* 6 */
  if (negOn.length) { setCh('cfChSelf', 'bad', `${esc(negOn.map(b => b.textContent).join(', '))} : ${shock('self', ['ce trade n’est pas pour le marché, il est pour toi. Qu’est-ce que tu cherches vraiment à obtenir ?', 'c’est ton émotion qui tient la souris. Qu’est-ce que ce trade est censé réparer ?', 'tu l’as reconnu toi-même. Si tu entres maintenant, tu nourris ce moteur. C’est ce que tu veux ?'])}`); rd.push('moteur émotionnel : ' + negOn.map(b => b.textContent).join(', ')); }
  else if (!selfOn.length) { setCh('cfChSelf', '', '<span class="hint">Choisis au moins un moteur, même s’il ne te plaît pas.</span>'); if (full) or.push('moteur non choisi'); }
  else setCh('cfChSelf', '', '');
  /* 7 */
  const h = v('tHonest');
  if (h === 'no') { setCh('cfChHonest', 'bad', shock('honest', ['Tu viens de l’admettre : tu te racontes une histoire. Qu’est-ce que tu ne veux pas voir ? Pas de position.', 'Tu le sais déjà, tu viens de l’écrire. Qu’est-ce que tu te caches ? Pas de position.', 'Une partie de toi sait que ce n’est pas honnête. Écoute-la : pas de position.'])); rd.push('tu reconnais ne pas être honnête avec toi'); }
  else if (h === 'half') { setCh('cfChHonest', 'warn', 'À moitié, c’est non. Qu’est-ce que tu te caches ? Relis le miroir.'); or.push('honnêteté à moitié'); }
  else setCh('cfChHonest', '', '');
  if (!h) { if (full) or.push('question 7 sans réponse'); }
  /* micro-entonnoir : une question à la fois, la suivante n’apparaît qu’après une réponse */
  const answered = [!!aM, !!aQ, !!aP, reason.length >= 15, !!aA, selfOn.length > 0, !!h];
  const firstOpen = answered.indexOf(false), qs = [...document.querySelectorAll('[data-pp="test"] .cfq')];
  qs.forEach((el, i) => el.classList.toggle('cf-lock', full && firstOpen >= 0 && i > firstOpen));
  const nLock = full && firstOpen >= 0 ? qs.length - firstOpen - 1 : 0;
  $('cfLockNote').textContent = nLock ? `🔒 ${nLock} question${nLock > 1 ? 's' : ''} encore, une à la fois : réponds d’abord à la question ${firstOpen + 1}.` : '';
  /* contexte */
  if (ctx.length && low) rd.push('séquence à risque + avantage faible');
  if (red) rd.push('état chaud');
  if (isNew && lossPauseLeft() > 0) rd.push('pause après perte en cours');
  if ((!a || !fresh) && sitsNow({}).length) or.push('relevé d’état à refaire (situation à risque)');
  if (!pr) or.push('avantage non déclaré');

  const tone = rd.length ? 'red' : or.length ? 'orange' : 'green';
  const title = { red: '🔴 Ne prends pas ce trade', orange: '🟠 Pas encore : travail incomplet', green: full ? '🟢 Feu vert : tu as fait ton travail' : '🟢 Feu vert express : contexte calme, plan écrit, avantage fort' }[tone];
  const list = rd.length ? rd : or;
  /* tant que tu réponds : l'avancement ; le verdict net n'arrive qu'à la fin (le choc garde sa force) */
  const nAns = answered.filter(Boolean).length, isQ = x => /sans réponse|non choisi|non écrite|^question \d|relevé d’état|avantage non déclaré/.test(x); /* déjà dit par la question elle-même ou par la barre du bas */
  if (tone === 'orange' && full && nAns < answered.length) {
    const other = or.filter(x => !isQ(x));
    $('workTest').innerHTML = `<div class="cf-prog"><div class="cfp-dots">${answered.map((x, i) => `<i class="${x ? 'ok' : i === firstOpen ? 'cur' : ''}">${i + 1}</i>`).join('')}</div><span><b>${nAns}/${answered.length}</b> réponses · le verdict tombe à la fin</span>${other.length ? `<div class="cfp-other">${other.map(x => `<div class="warnline">✗ ${esc(x)}</div>`).join('')}</div>` : ''}</div>`;
  } else
  $('workTest').innerHTML = `<div class="cf-verdict v-${tone}"><div class="cf-vic">${tone === 'green' ? '✓' : tone === 'red' ? '✕' : '!'}</div><div class="cf-vt">${title.replace(/^\S+\s/, '')}</div>${tone === 'green' ? `<div class="okline">${v('tEntryType') === 'Anticipation' && typeof ordAvail === 'function' && ordAvail() ? 'Passe l’ordre : il attendra ton prix à ta place.' : 'Tu peux attendre ton signal, sans le forcer.'}</div>` : list.map(x => `<div class="${tone === 'red' ? 'badline' : 'warnline'}">✗ ${esc(x)}</div>`).join('')}</div>`;
  return tone === 'green';
}
document.addEventListener('click', e => { const b = e.target.closest('[data-pgo]'); if (b) { if (b.dataset.pgo === 'reason') prepGoto('raison écrite'); else setPTab(b.dataset.pgo, true); } });
$('tReason').addEventListener('input', updatePrepareStatus);
$('tConfirm').addEventListener('input', renderEtInfo); /* le message signal / niveau suit ce que tu écris, sans bouger le champ */

$('stickyGuardStatus').onclick = () => { const m = (prepViol.length ? prepViol : prepMissing)[0]; if (m) prepGoto(m); else setPTab('go', true); };
$('pdMissing').onclick = e => { const b = e.target.closest('[data-gotol]'); if (b) prepGoto(b.dataset.gotol); };
$('tCheckNotes').onclick = () => $('tCheckNotes').classList.toggle('open');

['x', 't', 'a'].forEach(k => { $(k + 'AddBtn').onclick = () => $(k + 'Files').click(); });

/* ==========================================================================
   32. LECTURE AGRÉABLE : helpers visuels (échelle de prix, UT, texte riche)
   ========================================================================== */
const fmtR = v => rR(v); /* un seul format de R dans toute l'app : +1,5 R · −1 R · 0 R */
const pctTxt = v => Number.isFinite(v) ? Math.round(v) + ' %' : '—';
function fmtDate(s) {
  const ts = toTs(s);
  return ts ? new Date(ts).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '—';
}
function dirPill(d) { return d === 'Achat' ? '<span class="dpill buy">▲ Achat</span>' : d === 'Vente' ? '<span class="dpill sell">▼ Vente</span>' : ''; }
function mtile(l, v, sub = '', tone = '') { return `<div class="mt ${tone}"><small>${l}</small><b>${v}</b>${sub ? `<span>${sub}</span>` : ''}</div>`; }
const STARTERS = {
  'tendance': ['📈', ''], 'tendance grandes ut': ['📈', ''], 'niveaux clés': ['🎯', ''], 'niveau clé': ['🎯', ''], 'niveau clé (support/résistance)': ['🎯', ''],
  'structure': ['🏗', ''], 'ce qui me manque': ['❓', 'warn'], 'scénario principal': ['🧭', 'ok'], 'alternative': ['🔀', 'warn'], 'invalidation': ['⛔', 'bad'],
  'je n’entre que si': ['🔑', 'ok'], "je n'entre que si": ['🔑', 'ok'], 'réaction attendue au niveau': ['↩', ''], 'mouvement attendu depuis ce niveau': ['🧭', 'ok'],
  'mouvement attendu après le signal': ['🧭', 'ok'], 'signal attendu (clôture, rejet, cassure)': ['📡', ''], 'confirmation attendue (clôture, rejet, cassure)': ['📡', ''],
  'anticipation': ['🔮', 'warn'], 'sortie anticipée si': ['🚪', 'warn'], 'pourquoi ce niveau mérite du capital': ['💎', 'ok'], 'aucune': ['∅', '']
};
/* Texte saisi → paragraphes lisibles ; les amorces connues (« Invalidation : … ») deviennent des encadrés colorés. Amorces vides ignorées. */
function richText(s) {
  const out = [];
  String(s || '').split('\n').forEach(l => {
    const L = l.trim();
    if (!L) return;
    const m = L.match(/^([A-Za-zÀ-ÿ’'][^:]{1,48}?)\s*:\s*(.*)$/);
    if (m) {
      const key = m[1].trim().toLowerCase(), st = STARTERS[key], rest = m[2].trim();
      if (st) { if (rest) out.push(`<div class="callout ${st[1]}"><span>${st[0]}</span><div><b>${esc(m[1].trim())}</b><br>${esc(rest)}</div></div>`); return; }
      if (!rest) return;
      if (m[1].length <= 30) { out.push(`<p><b>${esc(m[1].trim())} :</b> ${esc(rest)}</p>`); return; }
    }
    out.push(`<p>${esc(L)}</p>`);
  });
  return out.join('');
}
/* lecture (journal, fiche) : même grille compacte que la saisie : barre d'alignement, une ligne par UT, le détail au toucher */
function utStrip(uts) {
  const u = uts || {}, used = UTS.filter(([k]) => (u[k] && u[k].trend) || rowsOf(u[k]).some(rowFilled));
  if (!used.length) return '';
  return `<div class="ut-seg" style="margin:4px 0 6px">${used.map(([k]) => `<span class="t-${(u[k] && u[k].trend) || 'none'}"><i></i><small>${k}</small></span>`).join('')}</div>`;
}
document.addEventListener('click', e => { if (e.target.closest('.utr-p img')) e.preventDefault(); }, true); /* toucher une miniature l'agrandit sans replier la ligne */
function utReadBlocks(uts, gal) {
  const u = uts || {}, LBL = { up: '▲ Hausse', down: '▼ Baisse', range: '↔ Range', unsure: '? Incertain' };
  return UTS.filter(([k]) => u[k] && (u[k].trend || rowsOf(u[k]).some(rowFilled))).map(([k, l]) => {
    const rows = rowsOf(u[k]).filter(rowFilled), tr = u[k].trend || '', caps = rows.filter(r => r.data);
    const idx = caps.map(r => { gal.push({ data: r.data, name: r.name, note: r.note, label: `${l} · ${k}` }); return gal.length - 1; });
    const { tags, text } = utSplitNote(rows.map(r => r.note || '').join(' · '));
    const pill = tr ? `<span class="utr-t t-${tr}">${LBL[tr] || ''}</span>` : '<span class="utr-t">—</span>';
    const prev = `${caps.length ? `<span class="ut-sth">${idx.slice(0, 3).map(i => `<img src="${gal[i].data}" alt="" loading="lazy" data-gz="${i}">`).join('')}${caps.length > 3 ? `<i>+${caps.length - 3}</i>` : ''}</span>` : ''}<span class="ut-stx">${text ? `<em>« ${esc(text.length > 60 ? text.slice(0, 60) + '…' : text)} »</em>` : ''}${tags.length ? `<span class="ut-stg">${tags.map(t => `<b>${esc(t)}</b>`).join('')}</span>` : ''}</span>`;
    if (!rows.length) return `<div class="utr"><div class="utr-h"><b>${k}</b>${pill}<span class="utr-n">tendance seule</span></div></div>`;
    let ci = 0;
    const body = rows.map(r => { const img = r.data ? `<img src="${r.data}" alt="" loading="lazy" data-gz="${idx[ci++]}">` : ''; const n = richText(r.note); return `<div class="utread-shot">${img}${n ? `<div class="rtext">${n}</div>` : ''}</div>`; }).join('');
    return `<details class="utr"><summary><span class="utr-h"><b>${k}</b>${pill}<span class="utr-c">⌄</span></span><span class="utr-p">${prev}</span></summary><div class="utr-b">${body}</div></details>`;
  }).join('');
}
function galHtml(list, gal, label) {
  const imgs = (list || []).filter(x => x && x.data);
  if (!imgs.length) return '';
  return `<div class="gal">${imgs.map(im => {
    gal.push({ data: im.data, name: im.name, note: im.note, label: label(im) });
    return `<figure data-gz="${gal.length - 1}"><img src="${im.data}" alt="" loading="lazy">${String(im.note || '').trim() ? `<figcaption>${esc(im.note)}</figcaption>` : ''}</figure>`;
  }).join('')}</div>`;
}
/* Échelle de prix verticale : TP, entrée, stop, sortie… à leur vraie place */
function ladderSvg(levels, opts = {}) {
  const L = levels.filter(l => Number.isFinite(l.px));
  if (L.length < 2) return '';
  const W = 360, H = Math.max(150, L.length * 26 + 36), top = 18, bot = H - 18, X1 = 122, X2 = 268;
  let mn = Math.min(...L.map(l => l.px)), mx = Math.max(...L.map(l => l.px));
  if (mx === mn) { mx += Math.abs(mx) * 0.001 || 1; mn -= Math.abs(mn) * 0.001 || 1; }
  const pad = (mx - mn) * 0.06; mn -= pad; mx += pad;
  const y = px => top + (mx - px) / (mx - mn) * (bot - top);
  const it = L.map(l => ({ ...l, y: y(l.px) })).sort((a, b) => a.y - b.y);
  const gap = 17;
  it.forEach((x, i) => { x.ly = i ? Math.max(x.y, it[i - 1].ly + gap) : Math.max(x.y, top); });
  const over = it[it.length - 1].ly - bot;
  if (over > 0) { it[it.length - 1].ly -= over; for (let i = it.length - 2; i >= 0; i--) it[i].ly = Math.min(it[i].ly, it[i + 1].ly - gap); }
  const zone = (a, b, col) => Number.isFinite(a) && Number.isFinite(b) && a !== b ? `<rect x="${X1}" y="${Math.min(y(a), y(b)).toFixed(1)}" width="${X2 - X1}" height="${Math.abs(y(a) - y(b)).toFixed(1)}" fill="${col}" opacity=".14"/>` : '';
  const lines = it.map(x => `<line x1="${X1}" x2="${X2}" y1="${x.y.toFixed(1)}" y2="${x.y.toFixed(1)}" stroke="${x.c}" stroke-width="${x.strong ? 2.6 : 1.6}"${x.dash ? ' stroke-dasharray="5 4"' : ''}/>` +
    (x.dot ? `<circle cx="${(X1 + X2) / 2}" cy="${x.y.toFixed(1)}" r="5" fill="${x.c}" stroke="#0b1626" stroke-width="2"/>` : '') +
    `<path d="M${X1 - 6} ${x.ly.toFixed(1)} L${X1} ${x.y.toFixed(1)} M${X2} ${x.y.toFixed(1)} L${X2 + 6} ${x.ly.toFixed(1)}" stroke="${x.c}" opacity=".55" fill="none"/>` +
    `<text x="${X1 - 10}" y="${(x.ly + 4).toFixed(1)}" text-anchor="end" fill="${x.c}" font-size="12" font-weight="${x.strong ? 700 : 500}">${esc(x.label)}</text>` +
    `<text x="${X2 + 10}" y="${(x.ly + 4).toFixed(1)}" fill="#edf4fc" font-size="12" font-weight="600">${esc(x.raw ?? x.px)}</text>`).join('');
  return `<svg class="ladder" viewBox="0 0 ${W} ${H}" role="img" aria-label="Échelle de prix" font-family="system-ui,sans-serif">${zone(opts.entry, opts.tp, '#3bc78b')}${zone(opts.entry, opts.stop, '#e6535b')}${lines}</svg>`;
}
function posLadder(t) {
  const sf = t.snapshot?.fields || {}, em = t.exitm || {};
  const s = v => String(v ?? '').trim();
  const tp0 = s(sf.tTarget) || s(t.tTarget), tp1 = s(t.tTarget), e0 = s(sf.tEntryPlan) || s(t.tEntryPlan), e1 = s(t.tEntryActual), s0 = s(sf.tStop) || s(t.stopInit) || s(t.tStop), s1 = s(t.tStop);
  const L = [], add = (label, raw, c, o = {}) => { const px = num(raw); if (Number.isFinite(px)) L.push({ label, raw: s(raw), px, c, ...o }); };
  add('Objectif', tp0, '#3bc78b', { strong: 1 });
  if (tp1 && tp1 !== tp0) add('Objectif final', tp1, '#3bc78b', { dash: 1 });
  if (e1 && e0 && e1 !== e0) { add('Entrée prévue', e0, '#4b9af5', { dash: 1 }); add('Entrée réelle', e1, '#4b9af5', { strong: 1 }); }
  else add('Entrée', e1 || e0, '#4b9af5', { strong: 1 });
  const moved = s1 && s0 && s1 !== s0;
  add(moved ? 'Stop initial' : 'Stop', s0, '#e6535b', { strong: 1 });
  if (moved) add('Stop final', s1, '#f0a13b', { dash: 1 });
  if (em.part === 'yes') add('Sortie partielle', em.partPrice, '#6dd5ed', { dot: 1 });
  if (em.trail === 'yes' && em.trailHit === 'yes') add('Stop suiveur', em.trailPrice, '#c4a1ff', { dot: 1 });
  add('Sortie', t.tExitActual, '#f2c14e', { strong: 1, dot: 1 });
  add(pxAfterLabel(em.how === 'tp' ? 'T' : em.how === 'sl' ? 'S' : 'M', t.tDirection, true), em.how === 'tp' ? em.pxT : em.how === 'sl' ? em.pxS : em.pxM, '#9dafc5', { dash: 1 });
  return ladderSvg(L, { entry: num(e1 || e0), tp: num(tp0), stop: num(s0) });
}
function planVsRealHtml(t) {
  const f = t.snapshot?.fields || {}, s = v => String(v ?? '').trim();
  const pv = pvMap()[s(f.tInstrument || t.tInstrument).toUpperCase()];
  const ea = num(f.tEntryPlan), er = num(t.tEntryActual), es = num(f.tStop || t.stopInit), er0 = num(t.tEntryFirst || t.tEntryActual);
  const R = [];
  const row = (l, a, b, chip) => { R.push({ ok: !chip || /dchip (ok|)"/.test(chip), html: `<div class="cmprow"><span class="cl">${l}</span><span class="cv"><small>Prévu</small>${esc(a || '—')}</span><span class="ca">→</span><span class="cv"><small>Réel</small>${esc(b || '—')}</span><span>${chip || ''}</span></div>` }); return ''; };
  const ch = (tone, txt) => `<span class="dchip ${tone}">${esc(txt)}</span>`;
  const moved = s(f.tStop) && s(t.tStop) && s(f.tStop) !== s(t.tStop);
  const lotOver = lotOverPlan(t, f.tLotPlan);
  const realRisk = pv && Number.isFinite(er) && Number.isFinite(es) && Number(t.tLotActual) > 0 ? Math.abs(er - es) * Number(t.tLotActual) * pv : NaN;
  const riskOver = Number.isFinite(realRisk) && Number(f.tRisk) > 0 && realRisk > Number(f.tRisk) * 1.05;
  const slip = Number.isFinite(ea) && Number.isFinite(er0) ? er0 - ea : NaN;
  const _ = '<div class="cmp">' +
    (t.tEntryFirst ? row('PRU', t.tEntryFirst, t.tEntryActual, ch('warn', `${plur(t.tAdds || 1, 'renfort')}`)) : '') +
    row('Entrée', f.tEntryPlan, t.tEntryFirst || t.tEntryActual, Number.isFinite(slip) ? ch(slip === 0 ? 'ok' : '', slip === 0 ? 'pile' : (slip > 0 ? '+' : '') + slip.toFixed(Math.min(5, decOf(t.tEntryActual)))) : '') +
    row('Stop', f.tStop, t.tStop, moved ? (stopWidened(t) ? ch('bad', 'éloigné') : ch('ok', 'rapproché')) : s(t.tStop) ? ch('ok', 'tenu') : ch('bad', 'aucun')) +
    row('Objectif', f.tTarget, t.tTarget, s(f.tTarget) && s(t.tTarget) && s(f.tTarget) !== s(t.tTarget) ? ch('warn', 'modifié') : '') +
    row('Lot', f.tLotPlan, t.tLotActual, lotOver ? ch('bad', '> plan') : Number(t.tLotActual) > 0 && Number(f.tLotPlan) > 0 ? ch('ok', 'conforme') : '') +
    row('Risque', f.tRisk, Number.isFinite(realRisk) ? realRisk.toFixed(2) : '', riskOver ? ch('bad', '> plan') : Number.isFinite(realRisk) && Number(f.tRisk) > 0 ? ch('ok', 'dans le plan') : '') +
    (Number(t.tAdds) > 0 ? row('Renforts', '0', t.tAdds, ch('warn', 'renforcée')) : '') + '</div>',
    bad = R.filter(x => !x.ok), good = R.filter(x => x.ok);
  if (!R.length) return '';
  const head = `<div class="cmpsum ${bad.length ? (bad.length > 1 ? 'bad' : 'warn') : 'ok'}"><b>${good.length}/${R.length}</b> conformes au plan${bad.length ? ` · ${bad.length} écart${bad.length > 1 ? 's' : ''}` : ''}</div>`;
  return head + (bad.length ? `<div class="cmp">${bad.map(x => x.html).join('')}</div>` : '') + (good.length ? `<details class="dt cmpok"><summary>Lignes conformes (${good.length})</summary><div class="cmp">${good.map(x => x.html).join('')}</div></details>` : '');
}
