/* ==========================================================================
   9. JOURNAL & BILAN POST-TRADE
   ========================================================================== */
$('jSearch').oninput = renderTrades;
$('jFiltBtn').onclick = () => $('jFilt').classList.toggle('hide');
$('jFiltReset').onclick = () => { $('jSearch').value = ''; $('jMode').value = ''; renderTrades(); };
$('jMode').onchange = renderTrades;
$('jStatus').onchange = renderTrades;

var jShowAll = false;
document.addEventListener('click', e => { if (e.target.closest('[data-jmore]')) { jShowAll = true; renderTrades(); } });
/* positions ouvertes en tête du Journal ; sous un filtre, seulement celles qui attendent ta réponse */
const jTop = () => ['', 'today'].includes($('jStatus').value) && !$('jSearch').value && !$('jMode').value;
function jOpenRender() { const el = $('jOpen'); if (el) el.innerHTML = typeof opHeadHtml === 'function' && (jTop() || $('jStatus').value === 'open') ? opHeadHtml(jTop()) : ''; }
/* entrées armées en tête du Journal (elles n'ont pas forcément de fiche) */
function jArmedRender() {
  const st = $('jStatus').value, A = ['', 'open', 'today', 'prep'].includes(st) && typeof lnList === 'function' && typeof CT !== 'undefined' && CT ? lnList() : [];
  $('jArmed').innerHTML = A.length ? `<div class="grp-h warn"><span>📌 Entrées armées · elles attendent le prix</span><b>${A.length}</b></div>${lnHomeHtml()}` : '';
}
function renderTrades() {
  syncSeg();
  const q = $('jSearch').value.toLowerCase();
  const m = $('jMode').value, st = $('jStatus').value;
  const nf = (q ? 1 : 0) + (m ? 1 : 0);
  $('jFiltBtn').textContent = '⚙︎ Filtres' + (nf ? ' · ' + nf : '');
  $('jFiltBtn').classList.toggle('on', !!nf);
  document.querySelector('#journal .seg.jrow button.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  jOpenRender(); jArmedRender();
  if (st === 'skip') { renderSkipped(q, m); return; }
  const arr = trades
    .filter(t => (t.tInstrument || '').toLowerCase().includes(q) && (!m || t.tMode === m) && passStatus(t, st) && !(jTop() && isExec(t) && !isClosed(t)))
    .sort((a, b) => execTsOf(b) - execTsOf(a));

  const cl = arr.filter(isClosed);
  const sum = cl.reduce((a, t) => a + (Number(t.close.pnl) || 0), 0);
  const rSum = cl.reduce((a, t) => a + (rReal(t) ?? 0), 0);
  const wins = cl.filter(t => Number(t.close.pnl) > 0).length;
  { const sc = cl.filter(t => !processScore(t).pending), m = sc.length ? sc.reduce((a, t) => a + processScore(t).n, 0) / sc.length : null, clean = sc.filter(t => processScore(t).n === 5).length;
    const dz = cl.map(decisionScore).filter(x => !x.pending), dm = dz.length ? dz.reduce((a, x) => a + x.n, 0) / dz.length : null;
    $('jSummary').innerHTML = arr.length ? `<div class="jsum">
      <div class="js-c ${m === null ? '' : m >= 4.5 ? 'ok' : m >= 3 ? 'warn' : 'bad'}"><small>Process · ${cl.length} clôturée${cl.length > 1 ? 's' : ''}</small><b>${sc.length ? `${clean}/${sc.length} conformes` : '—'}</b><span>${m !== null ? `discipline ${m.toFixed(1).replace('.', ',')}/5` : 'bilans à faire'}${dm !== null ? ` · décision ${dm.toFixed(1).replace('.', ',')}/5` : ''}</span></div>
    </div>${cl.length ? `<div class="js-res">Résultat <b>${rR(rSum)}</b>${money() ? ` · ${sum > 0 ? '+' : ''}${sum.toFixed(0)}` : ''} · ${wins}/${cl.length} gagnantes</div>` : ''}` : ''; }
  const byDay = {};
  arr.forEach(t => { const k = dayOf(execTsOf(t)); const b = byDay[k] = byDay[k] || { n: 0, pnl: 0, r: 0, cl: 0, ok: 0, sc: 0 }; b.n++; if (isClosed(t)) { b.cl++; b.pnl += Number(t.close.pnl) || 0; b.r += rReal(t) ?? 0; const P = processScore(t); if (!P.pending) { b.sc++; if (P.n === 5) b.ok++; } } });
  let lastDay = null;
  const todayK = new Date().toLocaleDateString('sv'), yestK = new Date(Date.now() - 864e5).toLocaleDateString('sv'), weekT = Date.now() - 7 * 864e5;
  const bucketOf = k => k === todayK ? "Aujourd'hui" : k === yestK ? 'Hier' : (k && new Date(k + 'T12:00').getTime() >= weekT) ? 'Cette semaine' : 'Plus ancien';
  const buckets = [...new Set(Object.keys(byDay).map(bucketOf))];
  $('jJump').innerHTML = ''; /* les en-têtes de jour suffisent ; « Aujourd'hui » reste un filtre */
  const dayHead = t => {
    const k = dayOf(execTsOf(t));
    if (k === lastDay) return '';
    lastDay = k;
    const b = byDay[k];
    const label = k ? (k === todayK ? 'Aujourd’hui' : k === yestK ? 'Hier' : new Date(k + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })) : 'Sans date';
    const lab = label.charAt(0).toUpperCase() + label.slice(1);
    /* une ligne, lisible d'un coup d'œil : règles tenues (✓/✗) puis résultat du jour */
    const bits = [b.n > 1 ? `${b.n} pos.` : '', b.sc ? `<b class="${b.ok === b.sc ? 'tc-ok' : b.ok ? 'tc-warn' : 'tc-bad'}">${b.ok === b.sc ? '✓' : '✗'} ${b.ok}/${b.sc} dans les règles</b>` : '', b.cl ? `<b class="${b.r < -0.005 ? 'tc-bad' : b.r > 0.005 && b.sc && b.ok === b.sc ? 'tc-ok' : ''}">${rR(b.r)}</b>` : ''].filter(Boolean);
    return `<div class="dayh" data-bucket="${bucketOf(k)}"><b>${esc(lab)}</b><span>${bits.join(' · ')}</span></div>`;
  };
  const rvIds = new Set(reviewQueue().map(x => x.id));
  /* les 15 plus récentes ; le reste à la demande (la synthèse du haut porte déjà sur tout) */
  const JMAX = 15, shownArr = jShowAll ? arr : arr.slice(0, JMAX), moreN = arr.length - shownArr.length;
  $('tList').innerHTML = shownArr.map(t => {
    const hasPnl = t.close?.pnl !== undefined && t.close.pnl !== '';
    const pnlVal = Number(t.close?.pnl);
    const badgeHtml = hasPnl
      ? `${rvIds.has(t.id) ? '<span class="badge warn">🔍 à relire</span> ' : ''}${procBadge(t)}<span class="badge ${pnlVal > 0 ? 'ok' : pnlVal < 0 ? 'bad' : ''}">PnL : ${esc(t.close.pnl)}${rReal(t) !== null ? ' · ' + frN(rReal(t), 1) + ' R' : ''}</span>`
      : String(t.tEntryActual || '').trim() ? `<span class="badge ${stopState(t).tone || 'warn'}">${stopState(t).label}</span><span class="badge warn">À clôturer</span>` : t.ctOrd && ['armed', 'pending'].includes(t.ctOrd.status) ? `<span class="badge warn">${t.ctOrd.kind === 'line' ? '📌 Armée sur ligne' : '📌 Ordre posé'}</span>` : `<span class="badge">Préparée</span>`;
    const pnlB = hasPnl ? `<span class="badge ${pnlVal > 0 ? 'ok' : pnlVal < 0 ? 'bad' : ''} jpnl">${pnlVal > 0 ? '+' : ''}${esc(t.close.pnl)}${rReal(t) !== null ? ' · ' + frN(rReal(t), 1) + ' R' : ''}</span>` : '';
    const nImg = (t.images || []).length;
    return `${dayHead(t)}
      <div class="item ${itemCls(t)}${hasPnl ? ' jc' : ''}" tabindex="0" role="button" data-t="${t.id}">
        ${hasPnl ? jcTopHtml(t) : ''}
        <div class="row" style="margin-top:0;justify-content:space-between${hasPnl ? ';display:none' : ''}">
          <b>${esc(t.tInstrument || 'Sans instrument')} · <span class="${t.tDirection === 'Achat' ? 'dir-buy' : t.tDirection === 'Vente' ? 'dir-sell' : ''}">${t.tDirection === 'Achat' ? '▲ ' : t.tDirection === 'Vente' ? '▼ ' : ''}${esc(t.tDirection || '—')}</span>${t.tMode ? ' · <span class="hint" style="font-weight:400">' + esc(t.tMode) + '</span>' : ''}</b>
          ${hasPnl ? procTagHtml(t) : ''}
        </div>
        ${hasPnl ? jcBodyHtml(t) : ''}
        <div class="jbadges">${t.cold && (t.cold.wrong || []).length ? '<span class="badge warn">🪞 corrigé à froid</span>' : ''}${resultMismatch(t) ? '<span class="badge warn">⚠ résultat à vérifier</span>' : ''}${rvIds.has(t.id) ? '<span class="badge warn">🔍 à relire</span>' : ''}<span data-stylive="${t.id}">${styleBadge(t)}</span>${hasPnl ? '' : badgeHtml}${t.auto ? opTag(t) : t.source === 'retro' ? '<span class="badge">⏱ hors app</span>' : ''}</div>
        <small class="jmeta">${hasPnl ? (money() ? `${sg(pnlVal)} · ` : '') : ''}${hasPnl ? '' : esc(fmtWhen(isExec(t) ? t.tExecAt || t.tDate : t.tDate)) + ' · '}lot ${esc(t.tLotActual || t.tLotPlan || '—')}${t.tLotActual && t.tLotPlan && t.tLotActual !== t.tLotPlan ? ` <span class="tc-bad">(prévu ${esc(t.tLotPlan)})</span>` : ''} · risque ${esc(t.tRisk || '—')}${nImg ? ` · 📸 ${nImg}` : ''}${t.tActivation ? ` · 🌡 ${esc(t.tActivation)}/10` : ''}</small>
        ${isClosed(t) ? '' : xcHtml(t, true)}
      </div>
    `;
  }).join('') + (moreN > 0 ? `<button type="button" class="ghost jmore" data-jmore>${moreN > 1 ? `Voir les ${moreN} positions plus anciennes` : 'Voir la position plus ancienne'}</button>` : '') || ($('jOpen')?.innerHTML || $('jArmed').innerHTML ? '' : trades.length ? '<div class="empty">Aucune position ne correspond à ce filtre.</div>' : '<div class="empty big"><i>🎯</i><b>Ton journal commence ici</b><span>Chaque position part d’une fiche préparée avant l’entrée.</span><button type="button" class="btn-green" onclick="newTrade()">Préparer ma première position</button></div>');

  document.querySelectorAll('[data-t]').forEach(el => {
    el.onclick = e => { if (e.target.closest('.xc')) return; showT(el.dataset.t); };
  });
}

function editT(t, tab) {
  $('tId').value = t.id; goWait = false; lotAuto.tLotPlan = NaN; $('tTiming').checked = false; /* « le signal est là » se dit à chaque fois, jamais repris d'une autre fiche */
  TF.forEach(k => $(k).value = t[k] || '');
  $('tActivationRange').value = t.tActivation !== '' && t.tActivation !== undefined ? t.tActivation : 5;
  $('tUrgeRange').value = t.tUrge !== '' && t.tUrge !== undefined ? t.tUrge : 2;
  $('tNoMiss').checked = Boolean(t.noMiss);
  $('tQuality').checked = Boolean(t.quality);
  $('tPlan').checked = Boolean(t.plan);
  newT = [];
  renderUploadPreview('tPreview', newT);
  [...$('tLinks').options].forEach(o => o.selected = (t.links || []).includes(o.value));
  $('tHeading').textContent = 'Modifier une position';
  $('tSelfP').innerHTML = selfChips(t.tSelf || []);
  if (utOpen) [...utOpen].forEach(x => x.startsWith('p:') && utOpen.delete(x));
  newPUT = cloneUT(t.uts);
  renderAllPUT();
  updatePrepareStatus();
  go('prepare');
  setPrepTab('pos');
  setTimeout(() => setPTab(tab || 'levels', true), 80);
}

/* phrase d'invalidation écrite dans la photographie (sinon la gestion prévue) */
/* stop éloigné de l’entrée (risque augmenté) ; un stop rapproché (break even, protection) n’est pas une faute */
/* vrai tant que la fiche ouverte n’est pas une position déjà exécutée : les protections s’appliquent */
function notExecuted() {
  const id = $('tId').value;
  return !id || !String(trades.find(t => t.id === id)?.tEntryActual || '').trim();
}
function stopWidened(t) {
  if ((t.stopLog || []).some(x => x.widened)) return true; /* éloigné à un moment, même s'il a été resserré ensuite */
  const s0 = num(stop0(t)), s1 = num(t.tStop), d = sgn(t.tDirection);
  return Number.isFinite(s0) && Number.isFinite(s1) && !!d && d * (s1 - s0) < 0;
}
/* Journal daté des stops : la réalité du broker est toujours enregistrée, l'éloignement est toujours une violation,
   quel que soit le chemin (gestion, renfort, bilan). Renvoie le morceau à fusionner dans la position, ou {} si rien ne change. */
function stopLogPatch(t, newStop, at, src) {
  const to = String(newStop ?? '').trim(), from = String(t.tStop ?? '').trim();
  if (!to || to === from) return {};
  const ref = num(from || stop0(t)), nv = num(to), d = sgn(t.tDirection);
  const widened = Number.isFinite(ref) && Number.isFinite(nv) && !!d && d * (nv - ref) < 0;
  return { stopLog: [...(t.stopLog || []), { at, from, to, widened, src }] };
}
/* Messages de confrontation : le choc s’use s’il se répète mot pour mot.
   Variante stable pendant une même préparation (graine tirée à chaque nouvelle fiche), différente d’un trade à l’autre. */
var cfSeed = Math.floor(Math.random() * 1e6);
function shock(key, variants) {
  let h = cfSeed || 7;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return variants[h % variants.length];
}
/* ---------- Entrée fractionnée et renforts ---------- */
function parseScale(str) {
  return String(str || '').split('|').map(x => x.trim()).filter(Boolean).map(x => {
    const m = x.match(/(-?[\d.,]+)\s*[×x*@]\s*([\d.,]+)/i);
    return m ? { px: num(m[1]), lot: num(m[2]), raw: m[1] } : null;
  }).filter(l => l && Number.isFinite(l.px) && Number.isFinite(l.lot) && l.lot > 0);
}
function scaleRowsVal() {
  return [...document.querySelectorAll('#scaleRows .sc-row')].map(r => [r.querySelector('[data-scpx]').value.trim(), r.querySelector('[data-sclot]').value.trim()]).filter(([a, b]) => a || b).map(([a, b]) => `${a} × ${b}`).join(' | ');
}
function renderScale(force) {
  const box = $('scaleRows'), cur = $('tScale').value.trim();
  if (!force && scaleRowsVal() === cur && box.children.length) return;
  const rows = cur ? cur.split('|').map(x => x.split(/[×x*@]/i).map(y => y.trim())) : [];
  box.innerHTML = rows.map(([a, b]) => scaleRowHtml(a, b)).join('');
  $('scaleAdd').classList.toggle('hide', rows.length >= 3);
  if (cur) $('scaleBox').open = true;
}
function scaleRowHtml(a = '', b = '') {
  return `<div class="sc-row duo"><div><label>Prix</label><input data-scpx inputmode="decimal" autocomplete="off" value="${esc(a)}"></div><div><label>Lot</label><div style="display:flex;gap:6px"><input data-sclot inputmode="decimal" autocomplete="off" value="${esc(b)}"><button type="button" class="ghost small-btn" data-scdel aria-label="Retirer ce niveau">✕</button></div></div></div>`;
}
$('scaleAdd').onclick = () => { if (document.querySelectorAll('#scaleRows .sc-row').length >= 3) return; $('scaleRows').insertAdjacentHTML('beforeend', scaleRowHtml()); $('scaleAdd').classList.toggle('hide', document.querySelectorAll('#scaleRows .sc-row').length >= 3); $('scaleRows').lastElementChild.querySelector('input').focus(); };
$('scaleRows').addEventListener('input', () => { $('tScale').value = scaleRowsVal(); updatePrepareStatus(); });
$('scaleRows').addEventListener('click', e => { const b = e.target.closest('[data-scdel]'); if (!b) return; b.closest('.sc-row').remove(); $('tScale').value = scaleRowsVal(); $('scaleAdd').classList.remove('hide'); updatePrepareStatus(); });
/* risque si tout le plan fractionné est exécuté, au stop commun */
function scaleRisk() {
  const v = k => $(k).value.trim(), d = sgn(v('tDirection')), pv = pvMap()[v('tInstrument').toUpperCase()];
  const e = num(v('tEntryPlan')), st = num(v('tStop')), lp = num(v('tLotPlan')), lv = parseScale(v('tScale'));
  if (!lv.length) return null;
  if (!d || !pv || ![e, st, lp].every(Number.isFinite)) return { lv, unknown: true };
  const beyond = lv.filter(l => d * (l.px - st) <= 0);
  const total = Math.max(0, d * (e - st)) * lp * pv + lv.reduce((a, l) => a + Math.max(0, d * (l.px - st)) * l.lot * pv, 0);
  const lotT = lp + lv.reduce((a, l) => a + l.lot, 0), pru = (e * lp + lv.reduce((a, l) => a + l.px * l.lot, 0)) / lotT;
  return { lv, total, lotT, pru, beyond };
}
const ADD_L = { plan: '✅ fractionné prévu', up: '🟡 non prévu, au PRU ou au-dessus', avg: '🔴 moyenne non prévue (sous le PRU)' };
function addViolation(t) { return (t.addsLog || []).some(a => a.violation) || ['avg', 'over'].includes(t.tAddType); }
function addUnplanned(t) { return (t.addsLog || []).some(a => a.kind === 'up' && !a.violation) || t.tAddType === 'up'; }
function addsConform(t) {
  if (!(Number(t.tAdds) > 0)) return true;
  if ((t.addsLog || []).length || t.tAddType) return !addViolation(t);
  return false; /* ancien renfort sans détail : considéré non conforme, comme avant */
}
function lotOverPlan(t, lotPlan) { const lp = Number(lotPlan ?? t.tLotPlan), la = Number(t.tLotFirst || t.tLotActual); return lp > 0 && la > lp; }
/* classe un renfort à partir de la position telle qu’elle est maintenant et de son plan figé */
function classifyAdd(t, a) {
  const sf = t.snapshot?.fields || {}, d = sgn(t.tDirection), pv = pvMap()[String(t.tInstrument || '').trim().toUpperCase()];
  const pru0 = num(t.tEntryActual), lot0 = num(t.tLotActual || t.tLotPlan), maxR = num(sf.tRisk || t.tRisk), st0 = num(t.tStop);
  if (!d || ![pru0, lot0, a.lot, a.px, a.stop].every(Number.isFinite) || a.lot <= 0) return { ready: false, pru0, lot0 };
  const lotT = lot0 + a.lot, pru1 = (pru0 * lot0 + a.px * a.lot) / lotT;
  const used = new Set((t.addsLog || []).filter(x => x.planIdx >= 0).map(x => x.planIdx));
  const tol = scaleTolV() / 100, sStop = num(sf.tStop);
  const planIdx = parseScale(sf.tScale).findIndex((l, i) => !used.has(i) && Math.abs(a.px - l.px) <= Math.abs(l.px) * tol + 1e-9 && a.lot <= l.lot + 1e-9 && (!Number.isFinite(sStop) || d * (a.stop - sStop) >= -1e-9));
  const kind = planIdx >= 0 ? 'plan' : d * (a.px - pru0) >= 0 ? 'up' : 'avg';
  const prot = d * (a.stop - pru1) >= 0;
  const riskNet = pv ? Math.max(0, d * (pru1 - a.stop)) * lotT * pv : NaN, riskAdd = pv ? Math.max(0, d * (a.px - a.stop)) * a.lot * pv : NaN;
  const known = Number.isFinite(riskNet) && Number.isFinite(maxR) && maxR > 0;
  const over = known && (riskNet > maxR * 1.02 || riskAdd > maxR * 1.02);
  const widened = Number.isFinite(st0) && d * (a.stop - st0) < 0;
  /* augmenter l'exposition sans pouvoir chiffrer le risque, ou en éloignant le stop commun, est une violation au même titre qu'une moyenne à la baisse */
  const why = [kind === 'avg' && 'moyenne sous le PRU', over && 'risque dépassé', widened && 'stop éloigné', !known && 'risque incalculable'].filter(Boolean);
  return { ready: true, d, pru0, lot0, lotT, pru1, planIdx, kind, prot, riskNet, riskAdd, maxR, known, over, widened, why, violation: why.length > 0 };
}
/* Score de processus /5 : la qualité d'exécution, indépendante du résultat (contre le biais de résultat) */
function processScore(t) {
  const sf = t.snapshot?.fields || {}, d = sgn(t.tDirection), S = v => String(v ?? '').trim();
  const s0 = num(stop0(t)), s1 = num(t.tStop), lotP = num(sf.tLotPlan || t.tLotPlan), lotA = num(t.tLotFirst || t.tLotActual);
  const items = [
    ['Préparée avant l’entrée, dans tes limites', t.source !== 'retro' && !!t.snapshot && !t.snapshot.legacy && !!t.snapshot.preExec && !(t.execBreach || []).length],
    ['Stop jamais éloigné', !stopWidened(t)],
    ['Lot ≤ lot prévu', !(Number.isFinite(lotP) && Number.isFinite(lotA) && lotA > lotP + 1e-9)],
    ['Renforts conformes', addsConform(t)],
    ['Plan respecté (bilan)', t.close?.plan === 'yes']
  ];
  /* stop éloigné = violation majeure : le processus est plafonné à 2/5, quoi qu’il arrive ensuite */
  const n = Math.min(items.filter(x => x[1]).length, stopWidened(t) || addViolation(t) || (t.execBreach || []).length ? 2 : 5), pending = !S(t.close?.plan);
  const pnl = Number(t.close?.pnl), closed = isClosed(t);
  const tag = !closed || pending ? '' : pnl < 0 && n === 5 ? ['ok', '🧼 Perte propre ✓'] : pnl > 0 && n <= 2 ? ['warn', '🎲 Gain hors process'] : pnl > 0 && n === 5 ? ['ok', '🏅 Gain mérité'] : '';
  return { n, items, pending, tone: pending ? '' : n === 5 ? 'ok' : n >= 3 ? 'warn' : 'bad', tag };
}
/* Qualité décisionnelle /5 : ma lecture, mon timing, mon exécution étaient-ils bons ?
   Séparée de la discipline (ai-je respecté mes règles ?) : on peut tenir ses règles sur une mauvaise lecture, et l'inverse. */
const DQ = {
  read: ['Lecture', { ok: 1, partial: .5, ko: 0 }],
  anticip: ['Anticipation', { ok: 1, early: .5, late: .5, ko: 0 }],
  confirm: ['Confirmation', { given: 1, notgiven: 0, skipped: 0, na: null }],
  exec: ['Exécution', { ok: 1, early: .5, late: .5, level: 0, plan: 0 }],
  redo: ['Je referais', { yes: 1, adjust: .5, no: 0 }]
};
function decisionScore(t) {
  const c = t.close || {}, ans = Object.entries(DQ).map(([k, [l, m]]) => [l, m[c[k]]]).filter(([, v]) => v !== undefined), done = ans.length;
  const items = ans.filter(([, v]) => v !== null);
  if (done < 5 || !items.length) return { n: null, items, done, pending: true, tone: '' };
  const n = Math.round(items.reduce((a, [, v]) => a + v, 0) / items.length * 10) / 2;
  return { n, items, done, pending: false, tone: n >= 4 ? 'ok' : n >= 2.5 ? 'warn' : 'bad' };
}
const fmt5 = n => (Number.isInteger(n) ? n : n.toFixed(1).replace('.', ',')) + '/5';
/* les deux axes croisés : dit quoi travailler (technique ou comportement) */
const QUAD = {
  both: ['ok', '🎯', 'Règles tenues · bonne décision', 'À reproduire.'],
  tech: ['warn', '📚', 'Règles tenues · lecture à travailler', 'Ta discipline a fait son travail : le chantier est technique (lecture, timing).'],
  behav: ['bad', '🧠', 'Bonne lecture · règles cassées', 'Ta lecture était là : c’est le comportement qui a coûté.'],
  none: ['bad', '🔧', 'Règles et lecture à reprendre', 'Reviens à une position préparée, à risque fixé, sur ton meilleur setup.']
};
function quadOf(t) {
  const P = processScore(t), D = decisionScore(t);
  if (P.pending || D.pending) return null;
  const k = P.n === 5 ? (D.n >= 4 ? 'both' : 'tech') : (D.n >= 4 ? 'behav' : 'none');
  return { k, q: QUAD[k], P, D };
}
/* deux graphiques qui parlent : ta discipline trade par trade, et où va ton argent selon que tu tiens tes règles ou non */
function procCurvesHtml(done) {
  const sc = done.filter(t => !processScore(t).pending).sort((a, b) => execTsOf(a) - execTsOf(b));
  if (sc.length < 2) return '<p class="hint" style="margin:8px 0 0">Graphiques : il faut au moins 2 positions clôturées avec « plan respecté ? » renseigné.</p>';
  const n = sc.length, W = 340, L = 26, Rm = 44, H = 150, T = 10, B = 22, pw = W - L - Rm, x = i => L + (n === 1 ? pw / 2 : i * pw / (n - 1));
  const fr = d => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const ps = sc.map(t => processScore(t).n), roll = ps.map((_, i) => { const w = ps.slice(Math.max(0, i - 4), i + 1); return w.reduce((a, b) => a + b, 0) / w.length; });
  const dq = sc.map(t => decisionScore(t).n), dRoll = dq.map((_, i) => { const w = dq.slice(Math.max(0, i - 4), i + 1).filter(v => v !== null); return w.length ? w.reduce((a, b) => a + b, 0) / w.length : null; });
  const yS = v => T + (5 - v) / 5 * (H - T - B), path = (pts) => pts.map(([i, v], j) => `${j ? 'L' : 'M'}${x(i).toFixed(1)},${yS(v).toFixed(1)}`).join('');
  const col = v => v === 5 ? '#4fbf7a' : v >= 3 ? '#e0a640' : '#e0606f';
  const last = roll[n - 1], dPts = dRoll.map((v, i) => [i, v]).filter(([, v]) => v !== null), dLast = dPts.length ? dPts[dPts.length - 1][1] : null;
  const prev = n >= 6 ? roll[n - 6] : roll[0], trendD = last - prev;
  const tone = v => v >= 4.5 ? 'ok' : v >= 3 ? 'warn' : 'bad', f1 = v => v.toFixed(1).replace('.', ',');
  const lab = (v, y, c, txt) => `<g><rect x="${W - Rm + 4}" y="${(y - 9).toFixed(1)}" width="${Rm - 6}" height="18" rx="5" fill="${c}"/><text x="${W - Rm / 2 + 1}" y="${(y + 4).toFixed(1)}" text-anchor="middle" class="pcv-l">${txt}</text></g>`;
  let ly1 = yS(last), ly2 = dLast !== null ? yS(dLast) : null; if (ly2 !== null && Math.abs(ly1 - ly2) < 19) { if (ly1 <= ly2) ly2 = ly1 + 19; else ly1 = ly2 + 19; }
  const g1 = `<svg class="pcv" viewBox="0 0 ${W} ${H}" role="img" aria-label="Discipline trade par trade">
    <rect x="${L}" y="${yS(5)}" width="${pw}" height="${yS(4.5) - yS(5)}" fill="#4fbf7a" opacity=".13"/><rect x="${L}" y="${yS(4.5)}" width="${pw}" height="${yS(3) - yS(4.5)}" fill="#e0a640" opacity=".08"/><rect x="${L}" y="${yS(3)}" width="${pw}" height="${yS(0) - yS(3)}" fill="#e0606f" opacity=".08"/>
    ${[5, 3, 0].map(v => `<text x="${L - 6}" y="${yS(v) + 4}" text-anchor="end" class="pcv-a">${v}</text>`).join('')}
    <text x="${L + 4}" y="${yS(5) + 11}" class="pcv-z ok">règles tenues</text><text x="${L + 4}" y="${yS(0) - 5}" class="pcv-z bad">règles cassées</text>
    ${ps.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${yS(v).toFixed(1)}" r="3.4" fill="${col(v)}"/>`).join('')}
    ${dPts.length > 1 ? `<path d="${path(dPts)}" fill="none" stroke="#b79cf5" stroke-width="2" stroke-dasharray="5 4"/>` : ''}
    <path d="${path(roll.map((v, i) => [i, v]))}" fill="none" stroke="#e8eef7" stroke-width="2.6" stroke-linejoin="round"/>
    ${lab(last, ly1, col(last >= 4.5 ? 5 : last >= 3 ? 4 : 1), f1(last))}${dLast !== null ? lab(dLast, ly2, '#6b55b0', f1(dLast)) : ''}
    <text x="${L}" y="${H - 6}" class="pcv-a">${fr(execTsOf(sc[0]))}</text><text x="${W - Rm}" y="${H - 6}" text-anchor="end" class="pcv-a">${fr(execTsOf(sc[n - 1]))}</text></svg>`;
  /* où va l'argent : R cumulé des trades à règles tenues vs cassées */
  const rOf = t => { const r = rReal(t); return Number.isFinite(r) ? r : 0; };
  let cg = 0, cb = 0; const G = [[ -0.5, 0 ]], Bd = [[ -0.5, 0 ]];
  sc.forEach((t, i) => { if (processScore(t).n === 5) { cg += rOf(t); G.push([i, cg]); } else { cb += rOf(t); Bd.push([i, cb]); } });
  G.push([n - 1, cg]); Bd.push([n - 1, cb]);
  const all = [0, ...G.map(p => p[1]), ...Bd.map(p => p[1])], lo = Math.min(...all), hi = Math.max(...all), H2 = 150;
  const yR = v => T + (hi - v) / ((hi - lo) || 1) * (H2 - T - B), xs = i => i < 0 ? L : x(i);
  const step = P => P.map(([i, v], j) => j ? `L${xs(i).toFixed(1)},${yR(P[j - 1][1]).toFixed(1)}L${xs(i).toFixed(1)},${yR(v).toFixed(1)}` : `M${xs(i).toFixed(1)},${yR(v).toFixed(1)}`).join('');
  let gy = yR(cg), by = yR(cb); if (Math.abs(gy - by) < 19) { if (gy <= by) by = gy + 19; else gy = by + 19; }
  const r2 = v => (v > 0 ? '+' : '') + v.toFixed(1).replace('.', ',');
  const g2 = `<svg class="pcv" viewBox="0 0 ${W} ${H2}" role="img" aria-label="R cumulé selon les règles">
    <line x1="${L}" x2="${W - Rm}" y1="${yR(0)}" y2="${yR(0)}" stroke="#5c6b82" stroke-dasharray="3 3"/><text x="${L - 6}" y="${yR(0) + 4}" text-anchor="end" class="pcv-a">0</text>
    <path d="${step(G)}" fill="none" stroke="#4fbf7a" stroke-width="2.6"/><path d="${step(Bd)}" fill="none" stroke="#e0606f" stroke-width="2.6"/>
    ${lab(cg, gy, '#2f8a54', r2(cg))}${lab(cb, by, '#a83a48', r2(cb))}
    <text x="${L}" y="${H2 - 6}" class="pcv-a">${fr(execTsOf(sc[0]))}</text><text x="${W - Rm}" y="${H2 - 6}" text-anchor="end" class="pcv-a">${fr(execTsOf(sc[n - 1]))}</text></svg>`;
  const nG = sc.filter(t => processScore(t).n === 5).length, nB = n - nG, tot = cg + cb;
  const msg1 = trendD < -0.3 ? `<b class="tc-bad">↘ Ta discipline baisse</b> sur tes derniers trades (${f1(prev)} → ${f1(last)}).` : trendD > 0.3 ? `<b class="tc-ok">↗ Ta discipline remonte</b> (${f1(prev)} → ${f1(last)}).` : `Ta discipline est <b>stable</b> autour de ${f1(last)}/5.`;
  const msg2 = cb < -0.2 ? `Sans tes trades hors règles, tu serais à <b class="tc-ok">${rR(cg)}</b> au lieu de <b>${rR(tot)}</b>.` : cb > 0.2 ? `<b class="tc-warn">Attention</b> : tes trades hors règles sont positifs (${rR(cb)}). C’est de la chance, elle finira par se payer.` : '';
  const clean = sc.filter(t => processScore(t).n === 5 && Number(t.close.pnl) < 0).length, luck = sc.filter(t => processScore(t).n < 5 && Number(t.close.pnl) > 0).length;
  return `<div class="esub">⚙ Ta discipline, trade par trade</div>
    <div class="pcv-msg">${msg1}</div>${g1}
    <div class="pc-leg"><span><i class="pcv-dot" style="background:#4fbf7a"></i>un trade (couleur = sa note)</span><span><i class="pc-key" style="border-color:#e8eef7"></i>moyenne sur 5</span>${dPts.length > 1 ? '<span><i class="pc-key dq"></i>décision</span>' : ''}</div>
    <div class="esub">💰 Où va ton argent</div>
    <div class="pcv-duo"><div class="ok"><small>Règles tenues · ${nG} trade${nG > 1 ? 's' : ''}</small><b>${rR(cg)}</b></div><div class="${cb < 0 ? 'bad' : 'warn'}"><small>Règles cassées · ${nB} trade${nB > 1 ? 's' : ''}</small><b>${rR(cb)}</b></div></div>
    ${g2}${msg2 ? `<div class="pcv-msg">${msg2}</div>` : ''}
    <div class="pc-leg"><span>🧼 Pertes propres <b>${clean}</b> <small>(perdu en respectant toutes tes règles)</small></span><span>🎲 Gains de chance <b class="${luck ? 'tc-warn' : ''}">${luck}</b> <small>(gagné en cassant une règle)</small></span></div>`;
}
/* matrice discipline × décision : où va l'argent, et donc quoi travailler */
function quadMatrixHtml(done) {
  const qs = done.map(t => [t, quadOf(t)]).filter(([, q]) => q);
  if (qs.length < 2) return '<p class="hint" style="margin:0 0 8px">Matrice discipline × décision : renseigne « plan respecté ? » et au moins 3 verdicts sur 2 positions clôturées.</p>';
  const cell = k => { const L = qs.filter(([, q]) => q.k === k).map(([t]) => t), Q = QUAD[k], pn = sumPnl(L), rr = sumR(L);
    return `<div class="dq-cell ${L.length ? 'k-' + Q[0] : ''}"><small>${Q[1]} ${Q[2]}</small><b>${L.length}</b><span class="dq-r">${L.length ? `${rR(rr)}${money() ? ' · ' + sg(pn) : ''}` : '—'}</span>${(k === 'behav' || k === 'none') && L.length >= CMP_MIN && rr > 0 ? '<span class="dq-luck">gain hors règles : la règle tient quand même</span>' : ''}</div>`; };
  const top = ['behav', 'none', 'tech'].map(k => [k, qs.filter(([, q]) => q.k === k).length]).sort((a, b) => b[1] - a[1])[0];
  return `<div class="esub" style="margin-top:0">Discipline × décision</div>
    <div class="dq-axes"><span></span><small>Décision ≥ 4/5</small><small>Décision &lt; 4/5</small>
      <small class="dq-y">Règles tenues</small>${cell('both')}${cell('tech')}
      <small class="dq-y">Règles cassées</small>${cell('behav')}${cell('none')}</div>
    ${top && top[1] ? `<p class="hint" style="margin:6px 2px 0">Chantier principal : <b>${QUAD[top[0]][2].toLowerCase()}</b> (${top[1]}/${qs.length}). ${QUAD[top[0]][3]}</p>` : `<p class="hint" style="margin:6px 2px 0">Toutes tes positions évaluées sont dans la bonne case. Continue.</p>`}`;
}
function procBadge(t, big) {
  if (!isClosed(t)) return '';
  const p = processScore(t);
  const rd = t.close?.redo, pnl = Number(t.close?.pnl);
  const redoB = rd === 'yes' && pnl < 0 ? '<span class="badge ok">♻️ Je referais</span>' : rd === 'no' && pnl > 0 ? '<span class="badge warn">🚫 À ne pas refaire</span>' : '';
  const dq = decisionScore(t);
  return redoB + `<span class="badge proc ${p.tone}" title="Discipline · ${esc(p.items.map(([l, o]) => (o ? '✓ ' : '✗ ') + l).join(' · '))}">⚙ Discipline ${p.n}/5${p.pending ? ' · bilan ?' : ''}</span>${dq.pending ? (dq.done && isClosed(t) ? `<span class="badge proc" title="Le score de décision s’affiche quand les 5 verdicts sont renseignés">🧠 ${dq.done}/5 verdicts</span>` : '') : `<span class="badge proc ${dq.tone}" title="Décision · ${esc(dq.items.map(([l, v]) => l + ' ' + (v === 1 ? '✓' : v ? '◐' : '✗')).join(' · '))}">🧠 Décision ${fmt5(dq.n)}</span>`}${p.tag ? `<span class="badge ${p.tag[0]}">${p.tag[1]}</span>` : ''}`;
}
function planInvalidation(t) {
  const f = t.snapshot?.fields || t;
  const txt = ['tExecution', 'tManagement', 'tContext', 'tAnticip'].map(k => String(f[k] || '')).join('\n');
  const line = txt.split('\n').map(x => x.trim()).find(x => /invalid/i.test(x) && x.replace(/^invalidation\s*:\s*/i, '').length > 2);
  return line || String(f.tManagement || '').trim();
}
function showT(id, fromPop, mode, tab0) {
  const t = trades.find(x => x.id === id);
  if (!t) return;
  const d = $('tDetail'); d.dataset.tid = id;
  const RV = posReadView(t), LK = opLinked(t), ctF = !!(t.ct && t.ct.posId && isExec(t)); /* cTrader donne déjà entrée, lot, heures, sortie, résultat : montrés comme des faits, corrigeables d'une touche */
  d.classList.remove('hide');
  $(d.id === 'aDetail' ? 'aListCard' : 'jListCard').classList.add('hide');
  $(d.id === 'aDetail' ? 'analyses' : 'journal').classList.add('detail-open');
  if (!fromPop) navPush({ page: d.id === 'aDetail' ? 'analyses' : 'journal', detail: { k: d.id === 'aDetail' ? 'a' : 't', id } });
  window.scrollTo(0, 0);
  d.innerHTML = `
    <div class="row" style="justify-content:space-between;margin-top:0">
      <b style="font-size:16px">${esc(t.tInstrument || 'Sans instrument')} · ${dirHtml(t)}</b>
      <button type="button" class="ghost small-btn" id="closeTD">← Retour à la liste</button>
    </div>
    <div id="tPhase">${phaseHtml(t, true)}</div>
    ${ctWatchHtml(t)}
    <div class="modebar"><button type="button" data-mode="read">📖 Lecture</button><button type="button" data-mode="edit">${String(t.tEntryActual || '').trim() && !isClosed(t) ? '🧭 Gérer &amp; clôturer' : '✏️ Bilan &amp; modification'}</button></div>
    <div class="rview">${RV.html}</div>

    <div class="tabbar xsteps" id="tTabs">
      <button type="button" data-tab="s1"><i>1</i>Entrée</button>
      <button type="button" data-tab="s2"><i>2</i>Gestion en cours</button>
      <button type="button" data-tab="s3"><i>3</i>Clôture &amp; sortie</button>
      <button type="button" data-tab="s4"><i>4</i>Bilan</button>
      <button type="button" data-tab="history">🕘</button>
    </div>

    <!-- ① ENTRÉE -->
    <div class="tpanel" data-p="exec" data-ts="s1"><h3 class="sec-title">🎯 Prise de position</h3>
      <div class="grid">
        <div class="full" id="cMirror"></div>
        ${ctF ? `<details class="full ct-facts"><summary>🔗 <b>${esc(String(t.tEntryActual))}</b> · ${esc(String(t.tLotActual || '—').replace('.', ','))} lot · ${esc(fmtWhen(t.tExecAt))}<span>corriger</span></summary><div class="grid">` : ''}<div><label>${t.tEntryFirst ? 'PRU (entrée moyenne)' : 'Entrée réelle'}</label><input id="cEntry" inputmode="decimal" autocomplete="off" value="${esc(t.tEntryActual ?? '')}"></div>
        <div><label>Lot réel</label><input id="cLot" type="number" step="0.01" inputmode="decimal" value="${esc(t.tLotActual ?? '')}"></div>
        <div class="full"><label>🕒 Heure d’entrée</label><div class="dt-now"><input id="cExecAt" type="datetime-local" value="${toLocalInput(t.tExecAt)}"><button type="button" class="secondary small-btn" id="execNow" title="J’ai exécuté maintenant">⚡ Maintenant</button></div><small class="hint" id="execAtInfo" style="display:block;margin-top:4px">${t.tExecAt ? 'Exécutée le ' + new Date(t.tExecAt).toLocaleString('fr-FR') : 'Pas encore exécutée : saisis l’entrée réelle et touche ⚡ au moment où tu entres.'}</small></div>${ctF ? '</div></details>' : ''}
        <div class="full" id="cmpLive"></div>
      </div>
    </div>
    <div class="tpanel" data-p="entry" data-ts="s1"><h3 class="sec-title">🧠 À l’entrée</h3>
      <div class="grid">
        ${t.source === 'retro' ? `<div class="full"><label>Comment suis-je entré ?</label><select id="cPrep" class="hide"><option value="">-</option><option value="thought">thought</option><option value="mixed">mixed</option><option value="impulse">impulse</option></select><div class="seg bub" data-for="cPrep"><button type="button" data-v="thought">🧠 Préparé</button><button type="button" data-v="mixed">🫀 Feeling</button><button type="button" data-v="impulse">⚡ Impulsif</button></div></div>` : ''}
        <div class="full"><label>Ai-je un vrai avantage ?</label><select id="cProba" class="hide"><option value="">-</option><option value="high">high</option><option value="mid">mid</option><option value="low">low</option><option value="casino">casino</option></select><div class="seg wide" data-for="cProba"><button type="button" data-v="high">📈 Forte proba</button><button type="button" data-v="mid">⚖️ Moyenne</button><button type="button" data-v="low">📉 Faible proba</button><button type="button" data-v="casino">🎲 Casino 50/50</button></div></div>
        <div class="full"><label>Mon état à l’entrée</label><select id="cState" class="hide"><option value="">-</option><option value="calm">calm</option><option value="tense">tense</option><option value="hot">hot</option></select><div class="seg " data-for="cState"><button type="button" data-v="calm">😌 Calme</button><button type="button" data-v="tense">😬 Tendu</button><button type="button" data-v="hot">🔥 Chaud</button></div></div>
        <div class="full"><label>Qu’est-ce qui m’a poussé à entrer ?</label><div class="chips" id="cSelf">${selfChips(t.tSelf || [])}</div></div>
        <div class="full"><label>Suis-je honnête avec moi-même ?</label><select id="cHonest" class="hide"><option value="">-</option><option value="yes">yes</option><option value="half">half</option><option value="no">no</option></select><div class="seg " data-for="cHonest"><button type="button" data-v="yes">🪞 Franc</button><button type="button" data-v="half">🤔 À moitié</button><button type="button" data-v="no">🙈 Je me mens</button></div></div>
      </div>
    </div>
    <div class="tpanel" data-p="shots" data-ts="s1"><h3 class="sec-title">📎 Captures<span id="tImgsCount"></span></h3>
      <div class="row" style="margin:-4px 0 8px;justify-content:flex-end"><button type="button" id="addTI" class="secondary small-btn">📎 Ajouter une capture</button></div>
      <div class="grid" id="tImgs"></div>
    </div>
    <div class="xnav" data-ts="s1"><button type="button" class="ghost" data-save="1">Enregistrer</button><button type="button" data-tgo="s2" class="xnext">Suivant : ② Gestion en cours ›</button></div>

    <!-- ② GESTION EN COURS -->
    <div class="tpanel" data-p="mgmt" data-ts="s2"><h3 class="sec-title">🧭 Gestion en cours</h3>${posRuler(t) ? (LK ? `<div class="mg-ruler" data-lvr="${t.id}">${opRuler(t)}</div>` : `<div class="mg-ruler"><small>Où en est ton stop</small>${posRuler(t)}</div>`) : ''}
      ${isLiveT(t) ? '' : '<p class="hint" style="margin:-4px 0 8px">Pendant que la position vit : ton cadre de temps, ton suivi en direct, ton stop et ton objectif actuels. La sortie se traite à l’étape ③.</p>'}
      <div id="cStyleM"></div>
${String(t.tEntryActual || '').trim() && !isClosed(t) ? `<div class="live-box"><div class="esub" style="margin-top:0">📡 Suivi en direct · ce que je viens de faire <span id="cStopState" class="badge ${stopState(t).tone}" style="margin-left:6px">${stopState(t).label}</span></div><div class="chips">${cpChipsHtml(t)}</div><div id="cpBox"></div>
      <div class="mg-vals${LK ? ' lk' : ''}"${opLinked(t) ? ` data-op-edit="${t.ct.posId}"` : ''}><label><small>Stop</small><input id="cStopF" ${opLinked(t) ? 'readonly ' : ''}inputmode="decimal" autocomplete="off" value="${esc(t.tStop ?? '')}"></label><label><small>TP</small><input id="cTargetF" ${opLinked(t) ? 'readonly ' : ''}inputmode="decimal" autocomplete="off" value="${esc(t.tTarget ?? '')}"></label><label><small>Renforts</small><input id="cAdds" type="number" min="0" inputmode="numeric" placeholder="0" value="${esc(t.tAdds ?? '')}"></label></div><small class="hint tc-bad" id="cStopWarn" style="display:block"></small>
      <div class="mg-lat${LK ? ' hide' : ''}"><div class="mg-lat-h"><b>💰 Latent maintenant</b><span class="hint" id="cLatNowR"></span></div>
        <input id="cLatNow" inputmode="decimal" autocomplete="off" placeholder="ce que tu vois dans cTrader · ex. 120 ou -40" value="${esc(t.tLatNow ?? '')}">
        <div class="mg-lat-f"><span>${latHistHtml(t)}</span><span id="cPeakShow">${t.tPeak ? `Pic : <b>${esc(latFmt(t, t.tPeak))}</b>` : 'Pic : —'}</span></div></div>
      ${LK ? '' : '<small class="hint" style="display:block;margin-top:8px">Chaque geste et chaque latent sont datés dans l’historique. Éloigner le stop ou renforcer hors plan te demande une raison écrite.</small>'}</div>
      <details class="mg-mo-d"${curMoment(t) ? ' open' : ''}><summary>🫀 Noter mon état maintenant <span class="hint">· facultatif</span> ${momentStrip(t)}</summary><div class="mg-mo" data-lv="${t.id}">${livePsyHtml(t)}</div></details>` : ''}
      ${isLiveT(t) ? '' : `<div class="grid" style="margin-top:10px">
        <div><label>Stop actuel</label><input id="cStopF" inputmode="decimal" autocomplete="off" value="${esc(t.tStop ?? '')}"><small class="hint tc-bad" id="cStopWarn" style="display:block;margin-top:4px"></small></div>
        <div><label>Objectif actuel (TP)</label><input id="cTargetF" inputmode="decimal" autocomplete="off" value="${esc(t.tTarget ?? '')}"></div>
        <div class="full"><label>Renforcements (nombre)</label><input id="cAdds" type="number" min="0" inputmode="numeric" value="${esc(t.tAdds ?? '')}"></div>
        <div class="full hint" style="margin-top:-2px">Stop et lot prévus restent figés dans la photographie : la comparaison prévu → réel est à l’étape ①.</div>
      </div>`}
    </div>
    <div class="tpanel${isLiveT(t) ? ' hide' : ''}" data-p="mgmtpsy" data-ts="s2"><h3 class="sec-title">🧠 Pendant la position</h3>
      <div class="grid">
        <div class="full"><label>Qu’est-ce qui a dirigé mes décisions pendant la position ?</label><div class="chips" id="cSelfG">${selfGChips(t.tSelfG || [])}</div></div>
        <div class="full"><label>A-t-elle été en profit à un moment ?</label><select id="cLatent" class="hide"><option value="">-</option><option value="profit">profit</option><option value="never">never</option></select><div class="seg " data-for="cLatent"><button type="button" data-v="profit">💰 Oui, en profit</button><button type="button" data-v="never">🚫 Jamais en profit</button></div></div>
        <div class="full ${t.tLatent === 'profit' ? '' : 'hide'}" id="cLatentBox"><label>Profit latent maximum ($)</label><input id="cPeak" type="number" step="0.01" inputmode="decimal" value="${esc(t.tPeak ?? '')}"><label style="margin-top:8px">Qu’ai-je fait de ce profit ?</label><select id="cSecure" class="hide"><option value="">-</option><option value="be">be</option><option value="lock">lock</option><option value="part">part</option><option value="gain">gain</option><option value="gave">gave</option><option value="lost">lost</option></select><div class="seg wide" data-for="cSecure"><button type="button" data-v="be">🔒 Stop à break even</button><button type="button" data-v="lock">🛡 Stop en gain</button><button type="button" data-v="part">✂️ Sécurisé en partie</button><button type="button" data-v="gain">🏁 Sorti en gain</button><button type="button" data-v="gave">😬 Rendu au marché</button><button type="button" data-v="lost">💔 Retourné en perte</button></div><div id="cLatentMsg"></div></div>
      </div>
    </div>
    <div class="xnav" data-ts="s2">${String(t.tEntryActual || '').trim() && !isClosed(t)
      ? `<button type="button" class="ghost" data-tgo="s1">‹ ① Entrée</button>`
      : `<button type="button" class="ghost" data-tgo="s1">‹ ①</button><button type="button" class="ghost" data-save="1">Enregistrer</button><button type="button" data-tgo="s3" class="xnext">Suivant : ③ Clôture ›</button>`}</div>

    <!-- ③ CLÔTURE & SORTIE -->
    <div class="tpanel" data-p="close" data-ts="s3"><h3 class="sec-title">📊 Clôture</h3>
      ${opLinked(t) ? `<div class="op-ban"><b>📡 Encore ouverte chez cTrader</b><span>Ferme-la ici : la sortie, l’heure et le résultat se remplissent seuls.</span>${opCloseHtml(t)}</div><details class="op-man"><summary>✍️ Saisir la sortie à la main (ne ferme rien chez cTrader)</summary>` : ''}
      ${ctF && isClosed(t) ? `<details class="ct-facts"><summary>🏁 <b>${esc(String(t.tExitActual || '—'))}</b> · <b class="${Number(t.close.pnl) >= 0 ? 'tc-ok' : 'tc-bad'}">${sg(Number(t.close.pnl) || 0)}</b> · ${esc(fmtWhen(t.tExitAt || t.closedAt))}<span>corriger</span></summary>` : ''}<div class="grid">
        <div class="full pxgrid"><div class="pxrow pr-x"><span class="pxlab">🏁 Sortie</span><input id="cExit" inputmode="decimal" autocomplete="off" placeholder="prix" value="${esc(t.tExitActual ?? '')}"><div class="fld-usd pxusd"><input id="cPnl" type="number" step="0.01" inputmode="decimal" placeholder="💲 résultat" value="${esc(t.close?.pnl ?? '')}"></div></div></div>
        <div class="full rrq" id="cExitQuick"><small>Sortie</small><button type="button" data-cexit="tp">🎯 au TP</button><button type="button" data-cexit="be">⚖️ break even</button><button type="button" data-cexit="sl">⛔ au stop</button></div>
        <div class="full"><label>🕒 Heure de sortie</label><div class="dt-now"><input id="cExitAt" type="datetime-local" value="${toLocalInput(t.tExitAt)}"><button type="button" class="secondary small-btn" id="cExitNow">⏱ Maintenant</button></div><small class="hint" style="display:block;margin-top:4px">L’heure réelle, même si tu remplis le bilan plus tard : elle mesure la durée et contrôle ton style.</small></div>
        <div class="full" id="cCalcHint"></div>
      ${ctF && isClosed(t) ? '</div></details><div class="grid">' : ''}
        <div class="full" id="cRR"></div>
        <div class="full" id="cStyle"></div>
      </div>${opLinked(t) ? '</details>' : ''}
    </div>
    <div class="tpanel" data-p="exitm" data-ts="s3"><h3 class="sec-title">🏁 Gestion de la sortie</h3>
      <p class="hint" style="margin:-4px 0 6px">Comment tu es sorti (BE, sécurisation, suiveur, type de clôture), puis ce qu’a fait le marché après coup.</p>
      <div id="cEm"></div>
      <div class="grid" style="margin-top:6px">
        <div class="full"><label>Mon état à la clôture</label><select id="cEmo" class="hide"><option value="">Non renseigné</option><option value="calm">Calme</option><option value="tense">Tendu</option><option value="hot">Chaud</option></select><div class="seg " data-for="cEmo"><button type="button" data-v="calm">😌 Calme</button><button type="button" data-v="tense">😬 Tendu</button><button type="button" data-v="hot">🔥 Chaud</button></div></div>
      </div>
    </div>
    <div class="xnav" data-ts="s3"><button type="button" class="ghost" data-tgo="s2">‹ ②</button><button type="button" class="ghost" data-save="1">Enregistrer</button><button type="button" data-tgo="s4" class="xnext">Suivant : ④ Bilan ›</button></div>

    <!-- ④ BILAN -->
    <div class="tpanel" data-p="bilan" data-ts="s4"><h3 class="sec-title">🪞 Bilan</h3>
      <div class="grid">
        <div class="full"><label>J’ai respecté mon plan ?</label><select id="cPlan" class="hide"><option value="">Non renseigné</option><option value="yes">Oui</option><option value="partial">Partiellement</option><option value="no">Non</option></select><div class="seg " data-for="cPlan"><button type="button" data-v="yes">✅ Oui</button><button type="button" data-v="partial">🟠 Partiellement</button><button type="button" data-v="no">❌ Non</button></div>${trailOf(t) ? `<p class="xm-hint">Ta sortie prévue : <b>${esc(exitPlanOf(t).label)}</b> (${esc(exitPlanOf(t).how)}). Sortie par ton stop, ton break even ou ton suiveur = plan respecté. Clôture à la main avant = écart.</p>` : ''}</div>
        ${t.close?.proud && !t.close?.pride ? `<div class="full hint">Ancienne réponse « fier de mes décisions » : ${t.close.proud === 'yes' ? 'Oui' : 'Non'}</div>` : ''}
        <div class="full"><label>Suis-je fier… ?</label><div class="pgrid"><div class="prow"><div><span class="pq">Ma prise de position</span></div><select id="cPrEntry" class="hide"><option value="">-</option><option value="good">good</option><option value="mid">mid</option><option value="bad">bad</option></select><div class="seg" data-for="cPrEntry"><button type="button" data-v="good" data-tone="ok" title="Fier">👍</button><button type="button" data-v="mid" data-tone="warn" title="Moyen">😐</button><button type="button" data-v="bad" data-tone="bad" title="Pas fier">👎</button></div></div><div class="prow"><div><span class="pq">Le déroulé de la position</span></div><select id="cPrFlow" class="hide"><option value="">-</option><option value="good">good</option><option value="mid">mid</option><option value="bad">bad</option></select><div class="seg" data-for="cPrFlow"><button type="button" data-v="good" data-tone="ok" title="Fier">👍</button><button type="button" data-v="mid" data-tone="warn" title="Moyen">😐</button><button type="button" data-v="bad" data-tone="bad" title="Pas fier">👎</button></div></div><div class="prow"><div><span class="pq">La sécurisation du capital</span><small class="psug" id="cPrSecureHint"></small></div><select id="cPrSecure" class="hide"><option value="">-</option><option value="good">good</option><option value="mid">mid</option><option value="bad">bad</option></select><div class="seg" data-for="cPrSecure"><button type="button" data-v="good" data-tone="ok" title="Fier">👍</button><button type="button" data-v="mid" data-tone="warn" title="Moyen">😐</button><button type="button" data-v="bad" data-tone="bad" title="Pas fier">👎</button></div></div><div class="prow"><div><span class="pq">Ma sortie</span></div><select id="cPrExit" class="hide"><option value="">-</option><option value="good">good</option><option value="mid">mid</option><option value="bad">bad</option></select><div class="seg" data-for="cPrExit"><button type="button" data-v="good" data-tone="ok" title="Fier">👍</button><button type="button" data-v="mid" data-tone="warn" title="Moyen">😐</button><button type="button" data-v="bad" data-tone="bad" title="Pas fier">👎</button></div></div><div class="prow"><div><span class="pq">Mon respect du risque (lot et stop)</span><small class="psug" id="cPrRiskHint"></small></div><select id="cPrRisk" class="hide"><option value="">-</option><option value="good">good</option><option value="mid">mid</option><option value="bad">bad</option></select><div class="seg" data-for="cPrRisk"><button type="button" data-v="good" data-tone="ok" title="Fier">👍</button><button type="button" data-v="mid" data-tone="warn" title="Moyen">😐</button><button type="button" data-v="bad" data-tone="bad" title="Pas fier">👎</button></div></div></div></div>
        <div class="full"><label>Avec les mêmes infos qu’à l’entrée, referais-je les mêmes décisions ?</label><select id="cRedo" class="hide"><option value="">-</option><option value="yes">yes</option><option value="adjust">adjust</option><option value="no">no</option></select><div class="seg" data-for="cRedo"><button type="button" data-v="yes">♻️ Oui, tout</button><button type="button" data-v="adjust">🔧 Avec ajustements</button><button type="button" data-v="no">🚫 Non</button></div><div class="hint" id="cRedoHint" style="margin-top:6px"></div></div>
      </div>
    </div>
    <div class="tpanel" data-p="verdict" data-ts="s4"><h3 class="sec-title">🔎 Verdicts</h3>${String(t.tPremortem || '').trim() ? `<div class="sit-quote" style="margin:0 0 12px">« ${esc(t.tPremortem)} »<small>ton pré-mortem, écrit avant d’entrer : est-ce ce qui s’est passé ?</small></div>` : ''}
      <div class="grid">
        <div class="full"><label>Verdict · lecture globale</label><select id="cRead" class="hide"><option value="">Non renseigné</option><option value="ok">Juste</option><option value="partial">Partiellement juste</option><option value="ko">Fausse</option><option value="na">Non évaluable</option></select><div class="seg wide" data-for="cRead"><button type="button" data-v="ok">✅ Juste</button><button type="button" data-v="partial">🟠 Partiellement juste</button><button type="button" data-v="ko">❌ Fausse</button><button type="button" data-v="na">➖ Non évaluable</button></div></div>
        <div class="full"><label>Verdict · anticipation du mouvement</label><select id="cAnticip" class="hide"><option value="">Non renseigné</option><option value="ok">Juste et bien timée</option><option value="early">Juste mais trop tôt</option><option value="late">Juste mais trop tard</option><option value="ko">Fausse</option></select><div class="seg wide" data-for="cAnticip"><button type="button" data-v="ok">🎯 Juste et bien timée</button><button type="button" data-v="early">⏩ Juste mais trop tôt</button><button type="button" data-v="late">⏪ Juste mais trop tard</button><button type="button" data-v="ko">❌ Fausse</button></div></div>
        <div class="full"><label>Verdict · confirmation</label><select id="cConfirm" class="hide"><option value="">Non renseigné</option><option value="given">Signal donné</option><option value="notgiven">Signal non donné</option><option value="skipped">Entrée sans attendre le signal</option><option value="na">Sans objet</option></select><div class="seg wide" data-for="cConfirm"><button type="button" data-v="given">✅ Signal donné</button><button type="button" data-v="notgiven">⏳ Signal non donné</button><button type="button" data-v="skipped">⚡ Entrée sans attendre le signal</button><button type="button" data-v="na">➖ Sans objet</button></div></div>
        <div class="full"><label>Verdict · exécution (endroit et moment)</label><select id="cExec" class="hide"><option value="">Non renseigné</option><option value="ok">Bon endroit, bon moment</option><option value="early">Trop tôt</option><option value="late">Trop tard</option><option value="level">Mauvais niveau</option><option value="plan">Plan non suivi</option></select><div class="seg wide" data-for="cExec"><button type="button" data-v="ok">🎯 Bon endroit, bon moment</button><button type="button" data-v="early">⏩ Trop tôt</button><button type="button" data-v="late">⏪ Trop tard</button><button type="button" data-v="level">📍 Mauvais niveau</button><button type="button" data-v="plan">📋 Plan non suivi (lot / stop)</button></div></div>
      </div>
    </div>
    <div class="tpanel" data-p="notes" data-ts="s4"><h3 class="sec-title">✍️ Notes et leçon</h3>
      <div class="grid">
        ${t.close?.anticipation ? `<div class="full hint">Ancien champ « Anticipation / exécution » : ${esc(t.close.anticipation)}</div>` : ''}
        <div class="full"><label>Anticipation vs réalité</label><textarea id="cCompare">${esc(t.close?.compare || '')}</textarea></div>
        <div class="full"><label>Écart au plan / raison</label><textarea id="cDeviation">${esc(t.close?.deviation || '')}</textarea></div>
        <div class="full"><label>Point à retenir</label><textarea id="cLesson">${esc(t.close?.lesson || '')}</textarea></div>
        <div class="full"><label>Ajouter une note chronologique</label><textarea id="cNote" placeholder="Ex: Sortie anticipée sur signal H1..."></textarea></div>
      </div>
    </div>
    <div class="xnav" data-ts="s4"><button type="button" class="ghost" data-tgo="s3">‹ ③</button><button type="button" class="xnext" id="saveClose">✅ Enregistrer le bilan</button></div>

    <div class="tpanel" data-p="history" data-ts="history"><h3 class="sec-title">🕘 Historique</h3>
      <h3>Préparation initiale vs exécution</h3>
      <div id="snapBox"></div>
      <h3>Analyses liées</h3>
      <div id="linked"></div>
      <h3>Chronologie</h3>
      <div id="timeline" class="timeline"></div>
      <div class="actions" style="margin-top:14px">
        <button type="button" id="editTrade" class="secondary">Modifier la préparation</button>
        <button type="button" id="deleteT" class="danger">Supprimer la position</button>
      </div>
      <div id="tDeleteConfirm"></div>
    </div>
  `;

  $('cPlan').value = t.close?.plan || '';
  /* suiveur prévu + sortie autrement : les données disent « non ». Présélectionné, modifiable, mais un « oui » contraire reste visible. */
  { const how = t.exitm?.how, A = t.exitm?.howAuto, dataNo = trailOf(t) && (['manual', 'tp'].includes(how) || !!(A && A.off && A.v === how));
    $('cPlan').dataset.auto = dataNo ? 'no' : '';
    if (dataNo && !t.close?.plan) $('cPlan').value = 'no';
    $('cPlanAuto')?.remove();
    if (dataNo) $('cPlan').closest('.full')?.insertAdjacentHTML('beforeend', `<p class="xm-hint warn-h" id="cPlanAuto">🤖 Plan ${esc(exitPlanOf(t).label)}, sortie ${esc(emHowLabel(how).replace(/^\S+\s/, '').toLowerCase())} détectée : « ❌ Non » présélectionné. Tu peux changer, mais un « Oui » restera signalé sur la fiche.</p>`); }
  $('cRedo').value = t.close?.redo || '';
  const redoHint = () => { const r = $('cRedo').value, p = Number($('cPnl').value); $('cRedoHint').textContent = !r ? 'Juge la décision, pas le résultat : regret émotionnel ou vraie leçon ?' : r === 'yes' && p < 0 ? 'Alors cette perte est un coût normal de ton métier. Rien à corriger, tout à accepter.' : r === 'no' && p > 0 ? 'Ce gain ne valide rien : ne le laisse pas t’apprendre la mauvaise leçon.' : r === 'yes' ? 'Décision à reproduire.' : r === 'adjust' ? 'Note l’ajustement dans tes enseignements : c’est là qu’est le progrès.' : 'Écris ce que tu changerais : c’est la vraie leçon de ce trade.'; };
  $('cRedo').addEventListener('change', redoHint); $('cPnl').addEventListener('input', redoHint); redoHint();
  const pr = t.close?.pride || {};
  $('cPrEntry').value = pr.entry || '';
  $('cPrFlow').value = pr.flow || '';
  $('cPrSecure').value = pr.secure || '';
  $('cPrExit').value = pr.exit || '';
  $('cPrRisk').value = pr.risk || '';
  $('cRead').value = t.close?.read || '';
  $('cAnticip').value = t.close?.anticip || '';
  $('cConfirm').value = t.close?.confirm || ((t.snapshot?.fields || t).tEntryType === 'Anticipation' ? 'na' : ''); /* entrée sur un niveau : aucun signal à juger */
  $('cExec').value = t.close?.exec || '';
  $('cEmo').value = t.close?.emo || '';
  $('cLatent').value = t.tLatent || '';
  $('cSecure').value = t.tSecure || '';
  $('cHonest').value = t.tHonest || '';
  $('cState').value = stateOf(t);
  $('cProba').value = t.tProba || '';
  if ($('cPrep')) $('cPrep').value = t.tPrep || '';

  tintSelects();
  bindDetailSegs(d);

  $('closeTD').onclick = () => closeDetail(d);
  $('bilanStickyBar').classList.remove('hide');
  renderSnap(t);
  $('editTrade').onclick = () => editT(t);

  const cur = () => trades.find(x => x.id === id) || t;
  const withNotes = list => (list || []).map((im, i) => { const el = d.querySelector(`[data-img-note="${i}"]`); return el ? { ...im, note: el.value } : im; });

  const saveBilan = async () => {
    const t0 = cur();
    const noteText = $('cNote').value.trim();
    if (opLinked(cur())) { $('cStopF').value = cur().tStop || ''; $('cTargetF').value = cur().tTarget || ''; } /* stop et objectif viennent de cTrader : une fiche ouverte depuis un moment ne les ramène pas en arrière */
    const stopNew = $('cStopF').value.trim(), entNew = $('cEntry').value.trim(), nowIso = new Date().toISOString();
    { const eT = $('cExecAt').value ? new Date($('cExecAt').value).getTime() : execTsOf(t0), xT = $('cExitAt').value ? new Date($('cExitAt').value).getTime() : NaN, soon = Date.now() + 5 * 6e4;
      if ($('cExecAt').value && eT > soon) { toast('Heure d’entrée dans le futur : vérifie-la.', true); $('cExecAt').focus(); return; }
      if (Number.isFinite(xT) && xT > soon) { toast('Heure de sortie dans le futur : vérifie-la.', true); $('cExitAt').focus(); return; }
      if (Number.isFinite(xT) && entNew && xT < eT) { toast('Heure de sortie avant l’heure d’entrée : vérifie les deux.', true); $('cExitAt').focus(); return; } }
    const execEvents = [];
    const stopP = stopLogPatch(t0, stopNew, nowIso, 'bilan'), stopW = !!stopP.stopLog?.at(-1)?.widened;
    if (stopP.stopLog) execEvents.push({ date: nowIso, label: `Stop ${stopW ? 'éloigné (saisi au bilan) · VIOLATION' : 'déplacé'} : ${t0.tStop || '—'} → ${stopNew}` });
    { const sc = styleCheck(t0, styleLive()), was = styleCheck(t0); if (sc.drift && sc.tag !== was.tag && sc.closed) execEvents.push({ date: nowIso, label: `Dérive de style : ${sc.tag}` }); }
    if (entNew && entNew !== String(t0.tEntryActual || '').trim()) execEvents.push({ date: nowIso, label: `Entrée réelle : ${entNew}` });
    /* gain latent : chaque nouvelle valeur datée ; un nouveau plus haut met à jour le profit latent maximum */
    const latP = {};
    { const lv = $('cLatNow') ? $('cLatNow').value.trim().replace(',', '.') : ''; const ln = Number(lv);
      if ($('cLatNow') && lv !== String(t0.tLatNow ?? '')) {
        latP.tLatNow = lv;
        if (lv !== '' && Number.isFinite(ln)) {
          const rk = riskR1(t0), rTxt = rk ? ` (${rR(ln / rk)})` : '';
          execEvents.push({ date: nowIso, label: `Latent : ${ln > 0 ? '+' : ''}${lv}${rTxt}` });
          const pk = Number($('cPeak').value || t0.tPeak); if (ln > 0 && (!Number.isFinite(pk) || ln > pk)) { latP.tPeak = String(ln); latP.tLatent = 'profit'; }
        }
      } }
    const execAtB = $('cExecAt').value ? new Date($('cExecAt').value).getTime() : Date.now();
    const brB = !isExec(t0) && entNew ? execBreaches({ ...t0, tEntryActual: entNew, tLotActual: $('cLot').value.trim(), tStop: stopNew || t0.tStop }, execAtB, !$('cExecAt').value) : [];
    execEvents.push(...(breachPatch(brB, nowIso).events || []));
    const updated = {
      ...t0,
      ...(isExec(t0) && !t0.hot ? { hot: hotSnap(t0) } : {}),
      tEntryActual: entNew,
      tExitActual: $('cExit').value.trim(),
      tLotActual: $('cLot').value.trim(),
      tStop: stopNew || t0.tStop,
      ...stopP,
      ...(brB.length ? { execBreach: brB } : {}),
      tTarget: $('cTargetF').value.trim(),
      tAdds: $('cAdds').value.trim(),
      tExecAt: $('cExecAt').value ? new Date($('cExecAt').value).toISOString() : t0.tExecAt,
      tExitAt: $('cExitAt').value ? new Date($('cExitAt').value).toISOString() : (t0.tExitAt || ''),
      closedAt: $('cPnl').value.trim() === '' ? '' : $('cExitAt').value ? new Date($('cExitAt').value).toISOString() : (t0.closedAt || nowIso),
      closedApprox: $('cPnl').value.trim() !== '' && !$('cExitAt').value && (!t0.closedAt || !!t0.closedApprox || (!t0.tExitAt && toTs(t0.closedAt) === toTs(t0.tExecAt))),
      tLatent: latP.tLatent ?? $('cLatent').value,
      tPeak: latP.tPeak ?? $('cPeak').value.trim(),
      ...(latP.tLatNow !== undefined ? { tLatNow: latP.tLatNow, tLatNowAt: nowIso } : {}),
      tSecure: $('cSecure').value,
      tHonest: $('cHonest').value,
      tSelf: [...$('cSelf').querySelectorAll('.on')].map(b => b.dataset.self),
      tSelfG: [...$('cSelfG').querySelectorAll('.on')].map(b => b.dataset.selfg),
      tPrep: $('cPrep') ? $('cPrep').value : (t0.tPrep || ''),
      tProba: $('cProba').value,
      tActivation: $('cState').value && $('cState').value !== stateOf(t0) ? String(STATE_LU()[$('cState').value][0]) : t0.tActivation,
      tUrge: $('cState').value && $('cState').value !== stateOf(t0) ? String(STATE_LU()[$('cState').value][1]) : t0.tUrge,
      tState: $('cState').value || t0.tState || '',
      stopInit: t0.stopInit || t0.snapshot?.fields?.tStop || t0.tStop,
      close: {
        pnl: $('cPnl').value,
        plan: $('cPlan').value,
        planVsData: $('cPlan').dataset.auto === 'no' && $('cPlan').value === 'yes' ? 'override' : '',
        redo: $('cRedo').value,
        proud: t0.close?.proud || '',
        pride: { entry: $('cPrEntry').value, flow: $('cPrFlow').value, secure: $('cPrSecure').value, exit: $('cPrExit').value, risk: $('cPrRisk').value },
        anticipation: t0.close?.anticipation || '',
        read: $('cRead').value,
        anticip: $('cAnticip').value,
        confirm: $('cConfirm').value,
        exec: $('cExec').value,
        emo: $('cEmo').value,
        compare: $('cCompare').value,
        deviation: $('cDeviation').value,
        lesson: $('cLesson').value
      },
      exitm: emStamp({ ...((EMS.c && EMS.c.st) || t0.exitm || {}) }, t0.exitm || {}),
      images: withNotes(t0.images),
      events: [...(t0.events || []), ...execEvents, ...(EMS.c && EMS.c.st.how && EMS.c.st.how !== (t0.exitm || {}).how ? [{ date: nowIso, label: 'Clôture : ' + emHowLabel(EMS.c.st.how) }] : []), { date: nowIso, label: noteText || (isExec(t0) && $('cPnl').value.trim() === '' ? 'Gestion mise à jour' : 'Bilan mis à jour') }],
      updated: new Date().toISOString()
    };
    try {
      await dbPut('trades', updated);
      upsert(trades, updated);
      renderAll();
      const stillOpen = isExec(updated) && !isClosed(updated), from = window.__mgFrom; window.__mgFrom = '';
      if (stillOpen && from && from !== 'journal' && !stopW) {
        closeDetail($('tDetail')); go(from);
        setTimeout(() => { const el = $(from)?.querySelector(`[data-lv="${id}"],[data-open-t="${id}"]`); if (el) { el.closest('details')?.setAttribute('open', ''); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('hflash'); setTimeout(() => el.classList.remove('hflash'), 1800); } }, 180);
        toast('Gestion à jour · position toujours en cours.');
        return;
      }
      showT(id, true, 'read');
      window.scrollTo(0, 0);
      toast(stopW ? 'Bilan enregistré. Stop éloigné : violation, journée terminée.' : stillOpen ? 'Gestion à jour · position toujours en cours.' : 'Bilan enregistré.', stopW);
    } catch (err) {
      toast('Erreur sauvegarde bilan : ' + err.message, true);
    }
  };
  saveBilanFn = saveBilan;
  $('saveClose').onclick = saveBilan;
  d.querySelectorAll('[data-save]').forEach(b => b.onclick = saveBilan);

  const dctx = { entry: () => num($('cEntry').value), lot: () => num($('cLot').value), dir: () => cur().tDirection, inst: () => String(cur().tInstrument || '').trim(), raw: () => $('cEntry').value, hintEl: () => $('cCalcHint'), after: () => markTabs() };
  let dLast = null;
  const dSync = (from, silent) => syncPairGeneric('exit', $('cExit'), $('cPnl'), from, dctx, false, silent);
  $('cExit').addEventListener('input', e => { if (e.isTrusted) { dLast = 'p'; dSync('p'); latentMsg('cPeak', 'cPnl', 'cLatentMsg'); } });
  $('cPnl').addEventListener('input', e => { if (e.isTrusted) { dLast = 'm'; dSync('m'); } });
  ['cEntry', 'cLot'].forEach(i => $(i).addEventListener('input', () => { if (dLast) { dSync(dLast); latentMsg('cPeak', 'cPnl', 'cLatentMsg'); } }));
  const syncLat = () => $('cLatentBox').classList.toggle('hide', $('cLatent').value !== 'profit');
  $('cLatent').addEventListener('change', syncLat);
  ['cPeak', 'cPnl'].forEach(i => $(i).addEventListener('input', () => latentMsg('cPeak', 'cPnl', 'cLatentMsg')));
  syncLat();
  latentMsg('cPeak', 'cPnl', 'cLatentMsg');
  const updHints = () => {
    const t0 = cur(), sf = t0.snapshot?.fields || {};
    const sug = prideSuggest({ hasPlan: t0.source !== 'retro', dir: t0.tDirection, addViol: addViolation(t0), lot: num(t0.tLotFirst || $('cLot').value), lotPlan: num(sf.tLotPlan), stop: $('cStopF').value.trim(), stopPlan: String(sf.tStop || ''), adds: Number($('cAdds').value) || 0, latent: $('cLatent').value, secure: $('cSecure').value, entered: !!$('cEntry').value.trim() && !!$('cLot').value.trim() });
    showPrideHint('cPrRiskHint', sug.risk);
    showPrideHint('cPrSecureHint', sug.secure);
  };
  ['cLot', 'cStopF', 'cAdds', 'cEntry'].forEach(i => $(i).addEventListener('input', updHints));
  $('cStopF').addEventListener('input', () => {
    const w = stopLogPatch(cur(), $('cStopF').value, '', 'bilan').stopLog?.at(-1)?.widened;
    $('cStopWarn').textContent = w ? '↘ Plus éloigné que ton stop actuel. Il sera enregistré tel quel (c’est la réalité du broker), mais compté comme violation : processus plafonné à 2/5, journée terminée.' : '';
  });
  ['cLatent', 'cSecure'].forEach(i => $(i).addEventListener('change', updHints));
  updHints();
  const mirror = () => {
    const ts = toTs(t.tExecAt || t.tDate || t.created), ctx = riskContext(ts, t.id), pr = $('cProba').value, low = ['low', 'casino'].includes(pr);
    if (!ctx.length) { $('cMirror').innerHTML = ''; return; }
    const mins = Math.round((ts - ctx[0].ts) / 60000), why = [...new Set(ctx.map(c => c.label))].join(' + ');
    $('cMirror').innerHTML = `<div class="note-box s-${low ? 'bad' : 'warn'}"><b>Contexte réel à l’entrée</b><p style="margin:6px 0 0">Prise ${mins} min après ${esc(why)}${low ? ` avec un avantage ${pr === 'casino' ? '50/50' : 'faible'}. Ce n’est pas un échec de lecture : c’est une baisse de sélectivité.` : '.'}</p></div>`;
  };
  $('cProba').addEventListener('change', mirror);
  mirror();

  const markTabs = () => {
    const closedNow = $('cPnl').value.trim() !== '';
    const ok = {
      s1: !!$('cEntry').value.trim() && !!$('cLot').value.trim() && (!!$('cHonest').value || !!$('cState').value || !!d.querySelector('#cSelf .on') || !!$('cProba').value),
      s2: closedNow ? (!!$('cLatent').value || !!d.querySelector('#cSelfG .on')) : false,
      s3: closedNow && !!$('cExit').value.trim() && !!(EMS.c && EMS.c.st.how),
      s4: !!$('cPlan').value && ['cPrEntry', 'cPrFlow', 'cPrSecure', 'cPrExit', 'cPrRisk'].every(k => !!$(k).value)
    };
    d.querySelectorAll('#tTabs [data-tab]').forEach(b => b.classList.toggle('done', !!ok[b.dataset.tab]));
    const ph = $('tPhase'); if (ph) ph.innerHTML = phaseHtml({ ...cur(), tEntryActual: $('cEntry').value, tExitActual: $('cExit').value, close: { ...(cur().close || {}), pnl: $('cPnl').value, plan: $('cPlan').value, pride: { entry: $('cPrEntry').value, flow: $('cPrFlow').value, secure: $('cPrSecure').value, exit: $('cPrExit').value, risk: $('cPrRisk').value } }, exitm: (EMS.c && EMS.c.st) || cur().exitm }, true);
  };
  const TSTEP = { exec: 's1', shots: 's1', entry: 's1', mgmt: 's2', mgmtpsy: 's2', close: 's3', exitm: 's3', bilan: 's4', verdict: 's4', notes: 's4', history: 'history' };
  const setTTab = (tab, scroll) => {
    const st = TSTEP[tab] || tab; curStep = st; stickySync();
    d.querySelectorAll('#tTabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === st));
    d.querySelectorAll('[data-ts]').forEach(el => el.classList.toggle('ts-on', el.dataset.ts === st));
    centerTab($('tTabs'));
    if (scroll) {
      const target = TSTEP[tab] ? d.querySelector(`.tpanel[data-p="${tab}"]`) : d.querySelector(`.tpanel[data-ts="${st}"]`);
      if (TSTEP[tab] && target !== d.querySelector(`.tpanel[data-ts="${st}"]`)) scrollToPanel(target, $('tTabs'));
      else window.scrollTo({ top: Math.max(0, $('tTabs').getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle($('tTabs')).top) || 0) - 4), behavior: 'smooth' });
    }
  };
  $('tTabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) setTTab(b.dataset.tab, true); };
  d.addEventListener('click', e => {
    const g = e.target.closest('[data-tgo]'); if (g) { setTTab(g.dataset.tgo, true); return; }
    const q = e.target.closest('[data-cexit]');
    if (q) {
      const t0 = cur(), sf = t0.snapshot?.fields || {};
      const val = String({ tp: $('cTargetF').value || sf.tTarget, be: $('cEntry').value || sf.tEntryPlan, sl: $('cStopF').value || sf.tStop }[q.dataset.cexit] || '').trim();
      if (!val) { toast('Prix manquant pour cette sortie.', true); return; }
      $('cExit').value = val; dLast = 'p'; dSync('p'); latentMsg('cPeak', 'cPnl', 'cLatentMsg');
      ['cExit', 'cPnl'].forEach(i => $(i).dispatchEvent(new Event('input', { bubbles: true })));
      if (!$('cExitAt').value) { $('cExitAt').value = toLocalInput(new Date().toISOString()); drawStyle(); toast('Heure de sortie mise à maintenant : corrige-la si tu es sorti plus tôt.'); }
    }
  });
  d.oninput = markTabs;
  d.onchange = markTabs;

  /* gestion de la sortie (formulaire) */
  const ctxC = () => {
    const t0 = cur(), sf = t0.snapshot?.fields || {};
    return { dir: t0.tDirection, entry: num($('cEntry').value || sf.tEntryPlan || t0.tEntryPlan), stop: num(sf.tStop || t0.stopInit || $('cStopF').value), tp: num(sf.tTarget || $('cTargetF').value), exit: num($('cExit').value), pnl: num($('cPnl').value), lot: num($('cLot').value || sf.tLotPlan), inst: t0.tInstrument, loss: num(sf.tLoss || t0.tLoss), risk: num(sf.tRisk || t0.tRisk) };
  };
  emMount('c', emDefaults(t), ctxC, emFacts(t));
  $('cEm')?.classList.toggle('em-trail', trailOf(t)); /* suiveur prévu : l'après coup se calcule avec cTrader, pas de question à la main */
  ['cExit', 'cPnl', 'cEntry', 'cLot', 'cStopF', 'cTargetF'].forEach(i => $(i).addEventListener('input', () => emUpdate('c')));

  /* mode lecture / bilan */
  const isOpenExec = String(t.tEntryActual || '').trim() && !isClosed(t);
  let curStep = '';
  /* barre du bas : en lecture, un seul bouton ; position en cours aux étapes ①② = « Enregistrer · en cours » et « Clôturer », à égalité */
  const stickySync = () => {
    const rd = detailMode === 'read', two = isOpenExec && !rd && !['s3', 's4'].includes(curStep);
    $('bilanStickySave').textContent = isOpenExec ? (rd ? '🧭 Mettre à jour la gestion' : two ? '💾 Enregistrer · en cours' : '💾 Enregistrer') : rd ? (processScore(t).pending || decisionScore(t).pending ? '✏️ Compléter le bilan' : '✏️ Modifier le bilan') : 'Enregistrer le bilan';
    $('bilanStickyClose').classList.toggle('hide', !two);
    $('bilanStickyBack').classList.toggle('hide', two);
  };
  const setMode = (m, tab) => {
    detailMode = m;
    d.classList.toggle('m-read', m === 'read');
    d.classList.toggle('m-edit', m !== 'read');
    d.querySelectorAll('.modebar [data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    stickySync();
    if (m === 'read') { window.scrollTo(0, 0); return; }
    { const tb = tab || 's' + Math.min(4, phaseOf(cur()).cur); setTTab(tb); setTimeout(() => setTTab(tb, true), 60); }
  };
  setModeFn = setMode;
  window.__curTid = id;
  d.querySelector('.modebar').onclick = e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); };
  d.querySelector('.rview').onclick = e => {
    const z = e.target.closest('[data-gz]');
    if (z) { openLightbox(RV.gal, Number(z.dataset.gz)); return; }
    const m = e.target.closest('[data-rtab]');
    if (m) { setMode('edit', m.dataset.rtab); return; }
    const ga = e.target.closest('[data-goa]');
    if (ga) { go('analyses'); showA(ga.dataset.goa); return; }
    const rb = e.target.closest('#rTabs [data-r]');
    if (rb) { const el = d.querySelector(`.rsec[data-r="${rb.dataset.r}"]`); if (el && el.tagName === 'DETAILS') el.open = true; scrollToPanel(el, $('rTabs')); return; }
    if (e.target.closest('[data-reditprep]')) editT(cur());
  };
  if (t.snapshot) verifySnap(t.snapshot).then(ok => { const b = d.querySelector('#rSnapInt'); if (b) { b.textContent = ok === null ? 'intégrité non vérifiable' : ok ? '🔐 intégrité vérifiée' : '⚠ altérée'; b.className = 'badge ' + (ok === null ? '' : ok ? 'ok' : 'bad'); } });
  const m0 = mode || (isOpenExec ? 'edit' : 'read');
  setMode(m0, tab0 || (m0 === 'edit' ? 's' + Math.min(4, phaseOf(t).cur) : null));
  markTabs();
  bilanGuide(d, t);
  pgridSync(d);

  $('execNow').onclick = async () => {
    const t0 = cur(), nowIso = new Date().toISOString();
    if (!$('cEntry').value.trim()) $('cEntry').value = t0.snapshot?.fields?.tEntryPlan || t0.tEntryPlan || '';
    if (!$('cLot').value.trim()) $('cLot').value = t0.snapshot?.fields?.tLotPlan || t0.tLotPlan || '';
    const entry = $('cEntry').value.trim(), lot = $('cLot').value.trim();
    if (!entry) { toast('Indique l’entrée réelle.', true); return; }
    const br = isExec(t0) ? [] : execBreaches({ ...t0, tEntryActual: entry, tLotActual: lot });
    const sg = isExec(t0) ? { v: 'go', keys: [], q: null } : await sitGate({ ...t0, tEntryActual: entry, tLotActual: lot });
    if (sg.v === 'cancel') return;
    if (sg.v === 'skip') { try { await skipTrade(t0, 'risk'); closeDetail($('tDetail')); toast('🧘 Bonne décision : classée « pas prise · situation à risque ».'); goHomeTo(''); } catch (err) { toast('Erreur : ' + err.message, true); } return; }
    if (!execGate(br, $('execNow'))) return;
    const bp = breachPatch(br, nowIso), spx = sitPatch(sg, nowIso);
    const updated = { ...t0, sits: spx.sits, ...(spx.sitQ ? { sitQ: spx.sitQ } : {}), tEntryActual: entry, tLotActual: lot, tExecAt: nowIso, hot: t0.hot || hotSnap(t0), ...(bp.execBreach ? { execBreach: bp.execBreach } : {}), events: [...(t0.events || []), ...(typeof spx !== 'undefined' ? spx.ev : []), { date: nowIso, label: `Exécuté à ${entry}${lot ? ' · lot ' + lot : ''}` }, ...(bp.events || [])], updated: nowIso };
    try {
      await dbPut('trades', updated);
      upsert(trades, updated);
      $('execAtInfo').textContent = 'Exécutée le ' + new Date(nowIso).toLocaleString('fr-FR');
      $('cExecAt').value = toLocalInput(nowIso); drawStyle();
      drawLive();
      toast(br.length ? 'Entrée enregistrée comme violation (hors limites).' : 'Exécution enregistrée.', !!br.length);
      if (br.length) renderAll();
    } catch (err) { toast('Erreur : ' + err.message, true); }
  };

  const liveView = () => ({ ...cur(), tEntryActual: $('cEntry').value, tExitActual: $('cExit').value, tLotActual: $('cLot').value, tStop: $('cStopF').value, tTarget: $('cTargetF').value, tAdds: $('cAdds').value });
  const drawLive = () => renderSnap(liveView(), 'cmpLive', true);
  ['cEntry', 'cExit', 'cLot', 'cStopF', 'cTargetF', 'cAdds'].forEach(i => $(i).oninput = drawLive);
  drawLive();
  const drawRR = () => {
    const t0 = cur(), sf = t0.snapshot?.fields || {};
    const rr = rrCalc({ dir: t0.tDirection, entry: $('cEntry').value || sf.tEntryPlan, stop: sf.tStop || t0.stopInit || $('cStopF').value, target: sf.tTarget || $('cTargetF').value, exit: $('cExit').value });
    $('cRR').innerHTML = `<div class="pd-metrics" style="flex-wrap:wrap">${rrChips(rr)}</div>${Number(t0.tAdds) > 0 || Number($('cAdds').value) > 0 ? '<p class="hint" style="margin:6px 0 0">Position renforcée : le R du bilan se base sur le résultat / risque max.</p>' : ''}`;
  };
  ['cEntry', 'cExit', 'cStopF', 'cTargetF', 'cAdds'].forEach(i => $(i).addEventListener('input', drawRR));
  drawRR();
  /* cadre de style : durée et R comparés au mode annoncé, en direct */
  function styleLive() {
    const pn = $('cPnl').value.trim();
    return { entry: $('cEntry').value, exit: $('cExit').value, target: $('cTargetF').value, closed: pn !== '' || isClosed(cur()), execAt: $('cExecAt').value ? new Date($('cExecAt').value).toISOString() : (cur().tExecAt || ''), exitAt: $('cExitAt').value ? new Date($('cExitAt').value).toISOString() : '', closedAt: cur().closedAt || new Date().toISOString(), how: (EMS.c && EMS.c.st.how) || cur().exitm?.how || '' };
  }
  const drawStyle = () => {
    if (!$('cStyle')) return;
    const o = styleLive();
    $('cStyle').innerHTML = styleBoxHtml(cur(), o);
    $('cStyleM').innerHTML = o.closed ? '' : styleBoxHtml(cur(), o, '⏱ Cadre en cours');
  };
  drawStyleFn = drawStyle;
  ['cEntry', 'cExit', 'cTargetF', 'cPnl', 'cExecAt', 'cExitAt'].forEach(i => { $(i).addEventListener('input', drawStyle); $(i).addEventListener('change', drawStyle); });
  $('cEm').addEventListener('click', () => setTimeout(drawStyle, 0));
  $('cExitNow').onclick = () => { $('cExitAt').value = toLocalInput(new Date().toISOString()); drawStyle(); };
  drawStyle();

  const saveNote = async (idx, noteVal) => {
    const t0 = cur();
    const updated = { ...t0, images: (t0.images || []).map((im, i) => i === idx ? { ...im, note: noteVal } : im), updated: new Date().toISOString() };
    try {
      await dbPut('trades', updated);
      upsert(trades, updated);
      return true;
    } catch (err) {
      toast('Erreur annotation : ' + err.message, true);
      return false;
    }
  };
  const savePhase = async (idx, phase) => {
    const t0 = cur();
    const updated = { ...t0, images: withNotes(t0.images).map((im, i) => i === idx ? { ...im, phase } : im), updated: new Date().toISOString() };
    try { await dbPut('trades', updated); upsert(trades, updated); return true; } catch (err) { toast('Erreur : ' + err.message, true); return false; }
  };
  const drawImgs = () => {
    renderAnnotatedGallery($('tImgs'), cur().images || [], saveNote, { phases: ['before', 'during', 'after'], onPhase: savePhase, redraw: drawImgs });
    $('tImgsCount').textContent = (cur().images || []).length ? ' · ' + cur().images.length : '';
    markTabs();
  };

  $('addTI').onclick = () => pickFiles(async files => {
    const imgs = await processImages(files, !String(cur().tEntryActual || '').trim() ? 'before' : isClosed(cur()) ? 'after' : 'during');
    if (!imgs.length) return;
    const t0 = cur();
    const updated = {
      ...t0,
      images: [...withNotes(t0.images), ...imgs],
      events: [...(t0.events || []), { date: new Date().toISOString(), label: imgs.length + ' capture(s) ajoutée(s)' }],
      updated: new Date().toISOString()
    };
    await dbPut('trades', updated);
    upsert(trades, updated);
    drawImgs();
    toast(imgs.length + ' capture(s) ajoutée(s).');
  });

  $('deleteT').onclick = () => {
    $('tDeleteConfirm').innerHTML = `
      <div class="confirm-box">
        <p>Supprimer définitivement cette position et ses captures ?</p>
        <div class="actions" style="margin-top:6px">
          <button type="button" class="danger small-btn" id="confirmDelT">Oui, supprimer</button>
          <button type="button" class="ghost small-btn" id="cancelDelT">Annuler</button>
        </div>
      </div>
    `;
    $('cancelDelT').onclick = () => $('tDeleteConfirm').innerHTML = '';
    $('confirmDelT').onclick = async () => {
      await dbDel('trades', id);
      closeDetail(d);
      await refresh();
      toast('Position supprimée.');
    };
  };

  drawImgs();

  $('linked').innerHTML = analyses
    .filter(a => (t.links || []).includes(a.id))
    .map(a => `<div class="item"><b>${esc(anaTitle(a))}</b><small>${esc(a.aReading)}</small></div>`)
    .join('') || '<p class="hint">Aucune analyse liée.</p>';

  const drawTimeline = () => {
    $('timeline').innerHTML = (cur().events || []).slice().sort((a, b) => toTs(a.date) - toTs(b.date))
      .map(e => `<div class="event"><b>${esc(e.label)}</b><small>${new Date(e.date).toLocaleString('fr-FR')}</small></div>`).join('');
  };
  drawTimeline();

  window.__lvAfter = id2 => { if (id2 === id && document.body.contains(d)) drawTimeline(); };
  const patchTrade = async (patch, label) => {
    const t0 = cur(), nowIso = new Date().toISOString();
    const updated = { ...t0, ...patch, events: [...(t0.events || []), { date: nowIso, label }], updated: nowIso };
    try { await dbPut('trades', updated); upsert(trades, updated); } catch (err) { toast('Erreur : ' + err.message, true); return false; }
    { const ss = $('cStopState'), st = stopState(updated); if (ss) { ss.className = 'badge ' + st.tone; ss.textContent = st.label; } }
    { const ch = d.querySelector('.live-box > .chips'); if (ch && d.querySelector('[data-cp]')) { ch.innerHTML = cpChipsHtml(updated); bindCp(); } }
    drawTimeline();
    renderAll();
    return true;
  };
  d.querySelectorAll('[data-fl]').forEach(b => b.onclick = async () => {
    const [l, u] = b.dataset.fl.split(',').map(Number), k = { '3,1': 'calm', '6,5': 'tense', '8,7': 'hot' }[b.dataset.fl];
    await quickAct(l, u);
    if (await patchTrade({ tLiveState: { k, at: new Date().toISOString() } }, `État pendant la position : ${b.dataset.lbl}`)) {
      d.querySelectorAll('[data-fl]').forEach(x => x.classList.toggle('on', x === b));
      toast('État noté dans la chronologie.');
    }
  });
  const bindCp = () => d.querySelectorAll('[data-cp]').forEach(b => b.onclick = cpClick);
  const cpClick = async function () { const b = this;
    const k = b.dataset.cp, t0 = cur();
    if (k === 'be' || k === 'part') {
      if (k === 'be') {
        const r = secureStopPatch(t0, 'be');
        if (r.err) { toast(r.err, true); return; }
        const ab = await ordAmendFromFiche(t0, r.patch.tStop); if (ab === false) return; if (ab) r.label += ' · posé chez cTrader'; /* d'abord chez cTrader, puis dans la fiche */
        if (await patchTrade(r.patch, r.label)) { $('cLatent').value = 'profit'; $('cSecure').value = 'be'; $('cStopF').value = r.patch.tStop; bindDetailSegs(d); syncLat(); updHints(); toast((ab ? '🔒 Break even posé chez cTrader' : 'Break even noté') + ' : cette position ne peut plus te coûter.'); }
        return;
      }
      const sec = ['be', 'lock'].includes(t0.tSecure) ? t0.tSecure : 'part';
      if (await patchTrade({ tSecure: sec, tLatent: 'profit', tPart: (Number(t0.tPart) || 0) + 1 }, '✂️ Profit sécurisé en partie')) { $('cLatent').value = 'profit'; $('cSecure').value = sec; bindDetailSegs(d); syncLat(); updHints(); toast('Noté dans la chronologie.'); }
    } else if (k === 'lock') {
      const box = $('cpBox');
      box.innerHTML = `<div class="cp-box"><label>🛡 Nouveau stop, en gain (prix)</label><input data-lkpx inputmode="decimal" autocomplete="off" placeholder="au-delà de ${esc(t0.tEntryActual || 'ton entrée')}"><div data-lkres></div><div class="actions"><button type="button" class="small-btn btn-green" data-lkgo disabled>Valider</button><button type="button" class="ghost small-btn" data-lkx>Annuler</button></div></div>`;
      const inp = box.querySelector('[data-lkpx]'), go2 = box.querySelector('[data-lkgo]'), res = box.querySelector('[data-lkres]');
      inp.oninput = () => { const r = secureStopPatch(cur(), 'lock', inp.value); go2.disabled = !!r.err; res.innerHTML = inp.value.trim() ? `<div class="cf-ch ${r.err ? 'warn' : 'ok'}">${esc(r.err || r.st.label)}</div>` : ''; };
      box.querySelector('[data-lkx]').onclick = () => { box.innerHTML = ''; };
      go2.onclick = async () => { const r = secureStopPatch(cur(), 'lock', inp.value); if (r.err) return toast(r.err, true); go2.disabled = true; const ab = await ordAmendFromFiche(cur(), r.patch.tStop); if (ab === false) { go2.disabled = false; return; } if (ab) r.label += ' · posé chez cTrader'; if (await patchTrade(r.patch, r.label)) { $('cLatent').value = 'profit'; $('cSecure').value = 'lock'; $('cStopF').value = r.patch.tStop; bindDetailSegs(d); syncLat(); updHints(); box.innerHTML = ''; toast(`${ab ? '🛡 Stop en gain posé chez cTrader' : 'Profit verrouillé'} : ${r.st.label.replace('🛡 Profit sécurisé ', '')}.`); } };
      inp.focus();
    } else if (k === 'stop' && opLinked(t0)) { opEditStop(t0.ct.posId);
    } else if (k === 'stop' || k === 'add') {
      /* friction asymétrique : protéger = 1 geste ; augmenter le risque = confrontation au plan figé + raison écrite */
      const box = $('cpBox'), sf = t0.snapshot?.fields || {}, plan = planInvalidation(t0);
      const planHtml = `<div class="cp-plan"><small>📸 Ton plan figé disait</small>${plan ? `<blockquote class="cf-quote">« ${esc(plan)} »</blockquote>` : '<p class="hint" style="margin:4px 0 0">Aucune invalidation écrite : c’est déjà un signal.</p>'}${S2(sf.tStop) ? `<small>Stop initial : <b>${esc(sf.tStop)}</b>${S2(t0.tStop) && S2(t0.tStop) !== S2(sf.tStop) ? ` · actuel : <b>${esc(t0.tStop)}</b>` : ''}</small>` : ''}</div>`;
      const why = `<label style="margin-top:10px">Pourquoi changes-tu d’avis maintenant ? (une vraie phrase)</label><textarea data-cpwhy rows="2" placeholder="Ce qui a changé dans le marché, pas dans ton ressenti…"></textarea>`;
      if (k === 'add') {
        const sc = parseScale(sf.tScale), used = new Set((t0.addsLog || []).filter(x => x.planIdx >= 0).map(x => x.planIdx));
        const planLine = sc.length ? `<p class="hint" style="margin:6px 0 0">📸 Niveaux prévus : ${sc.map((l, i) => `<b class="${used.has(i) ? 'tc-x' : ''}">${esc(l.raw)} × ${l.lot}${used.has(i) ? ' (fait)' : ''}</b>`).join(' · ')}</p>` : '<p class="hint" style="margin:6px 0 0">📸 Aucun renfort prévu dans ta préparation : tout renfort sera « non prévu ».</p>';
        box.innerHTML = `<div class="cp-box"><b>➕ Renfort</b>${planLine}
          <div class="duo" style="margin-top:10px"><div><label>Lot ajouté</label><input data-addlot inputmode="decimal" autocomplete="off"></div><div><label>Prix d’entrée du renfort</label><input data-addpx inputmode="decimal" autocomplete="off"></div></div>
          <div class="duo"><div><label>SL commun après renfort</label><input data-addsl inputmode="decimal" autocomplete="off" value="${esc(t0.tStop || '')}"></div><div><label>TP commun</label><input data-addtp inputmode="decimal" autocomplete="off" value="${esc(t0.tTarget || '')}"></div></div>
          <div data-addrisk></div>
          <div data-addwhyb class="hide">${planHtml}${why}</div>
          <div class="actions"><button type="button" class="small-btn" data-cpgo disabled>Enregistrer</button><button type="button" class="ghost small-btn" data-cpx>Annuler</button></div></div>`;
      } else {
        box.innerHTML = `<div class="cp-box"><label>Nouveau stop (prix)</label><input data-cpstop inputmode="decimal" autocomplete="off" placeholder="${esc(t0.tStop || '')}"><div data-cpres></div><div class="actions"><button type="button" class="small-btn" data-cpgo disabled>Valider</button><button type="button" class="ghost small-btn" data-cpx>Annuler</button></div></div>`;
      }
      const go = box.querySelector('[data-cpgo]');
      const refresh = () => {
        const reason = (box.querySelector('[data-cpwhy]')?.value || '').trim();
        if (k === 'add') {
          const t1 = cur(), q = sel => num(box.querySelector(sel).value);
          const c = classifyAdd(t1, { lot: q('[data-addlot]'), px: q('[data-addpx]'), stop: q('[data-addsl]') });
          const out = box.querySelector('[data-addrisk]'), wb = box.querySelector('[data-addwhyb]'), cb = box.querySelector('.cp-box');
          if (!c.ready) { out.innerHTML = '<div class="cf-ch warn" style="margin-top:8px">Renseigne le lot, le prix et le SL commun : l’app classe ton renfort et calcule ton risque.</div>'; wb.classList.add('hide'); go.disabled = true; cb.classList.remove('bad'); return; }
          const needWhy = c.kind !== 'plan' || c.over || c.widened || !c.known;
          const cons = c.violation ? `<b>Violation de règle</b> (${c.why.join(', ')}) : tu peux l’enregistrer (ton journal doit dire la vérité), mais processus plafonné à 2/5 et <b>journée terminée</b>.`
            : c.kind === 'up' ? 'Non prévu : pas de sanction au score, mais il sera signalé dans tes statistiques. Explique-toi.'
            : 'Conforme à ton plan figé : aucune pénalité.';
          out.innerHTML = `<div class="cf-ch ${c.violation ? 'bad' : c.kind === 'up' ? 'warn' : 'ok'}" style="margin-top:8px">
            <b>${ADD_L[c.kind]}</b>${c.kind === 'plan' ? ` (niveau ${c.planIdx + 1})` : ''}<br>
            PRU ${t1.tEntryActual} → <b>${+c.pru1.toFixed(Math.max(decOf(t1.tEntryActual), 2))}</b> · ${+c.lotT.toFixed(4)} lot · ${c.prot ? '🛡 total protégé au stop' : 'perte possible au stop'}<br>
            ${c.known ? `Risque net au stop <b>${fmM(c.riskNet)}</b> · renfort seul <b>${fmM(c.riskAdd)}</b> · max <b>${c.maxR}</b>${c.over ? ' → <b>dépassé</b>' : ''}` : 'Risque incalculable (valeur du point ou risque max manquant) : tu augmentes une exposition que tu ne sais pas chiffrer.'}
            ${c.widened ? '<br>↘ Ce SL est plus éloigné que l’actuel : c’est aussi un <b>stop éloigné</b>.' : ''}
            <br>${cons}</div>`;
          wb.classList.toggle('hide', !needWhy);
          cb.classList.toggle('bad', c.violation);
          go.disabled = needWhy && reason.length < 15;
          go.className = c.violation ? 'danger small-btn' : 'small-btn';
          go.textContent = c.violation ? 'Enregistrer (violation)' : c.kind === 'plan' && !needWhy ? 'Enregistrer le renfort prévu' : 'Enregistrer';
          return;
        }
        const nv = num(box.querySelector('[data-cpstop]').value), cur0 = num(t0.tStop || sf.tStop), d = sgn(t0.tDirection);
        const res = box.querySelector('[data-cpres]');
        if (!Number.isFinite(nv)) { res.innerHTML = ''; go.disabled = true; return; }
        const away = Number.isFinite(cur0) && d ? d * (nv - cur0) < 0 : false;
        box.querySelector('.cp-box').classList.toggle('bad', away);
        if (away) {
          if (!res.querySelector('[data-cpwhy]')) res.innerHTML = `<div class="cf-ch bad">↘ Tu éloignes ton stop : tu acceptes de perdre plus que prévu. Conséquence fixée à froid : <b>violation de règle</b>, processus plafonné à 2/5 et <b>journée terminée</b> après cette position.</div>${planHtml}${why}`;
          const r2 = (res.querySelector('[data-cpwhy]').value || '').trim();
          go.disabled = r2.length < 15; go.className = 'danger small-btn'; go.textContent = 'Éloigner quand même';
        } else {
          res.innerHTML = `<div class="cf-ch ok">↗ Stop rapproché : tu réduis ton risque.</div>`;
          go.disabled = false; go.className = 'small-btn'; go.textContent = 'Valider';
        }
      };
      box.oninput = refresh;
      if (k === 'add') refresh();
      box.querySelector('[data-cpx]').onclick = () => { box.innerHTML = ''; toast('Plan conservé.'); };
      go.onclick = async () => {
        if (go.disabled) return;
        const reason = (box.querySelector('[data-cpwhy]')?.value || '').trim(), t1 = cur();
        if (k === 'add') {
          const raw = sel => box.querySelector(sel).value.trim();
          const a0 = { lot: num(raw('[data-addlot]')), px: num(raw('[data-addpx]')), stop: num(raw('[data-addsl]')) }, c = classifyAdd(t1, a0);
          if (!c.ready) return;
          const n = (Number(t1.tAdds) || 0) + 1, dec = Math.max(decOf(t1.tEntryActual), decOf(raw('[data-addpx]')), 2);
          const pru = String(+c.pru1.toFixed(dec)), lotT = String(+c.lotT.toFixed(4)), tp = raw('[data-addtp]');
          const rec = { at: new Date().toISOString(), lot: a0.lot, px: raw('[data-addpx]'), stop: raw('[data-addsl]'), tp, pruBefore: t1.tEntryActual, pruAfter: pru, lotAfter: lotT, kind: c.kind, planIdx: c.planIdx, prot: c.prot, riskNet: c.known ? +c.riskNet.toFixed(2) : null, riskAdd: c.known ? +c.riskAdd.toFixed(2) : null, known: c.known, over: c.over, widened: c.widened, why: c.why, violation: c.violation, reason };
          const patch = { tAdds: String(n), tLotActual: lotT, tEntryActual: pru, tEntryFirst: t1.tEntryFirst || t1.tEntryActual, tLotFirst: t1.tLotFirst || t1.tLotActual, tStop: raw('[data-addsl]'), tTarget: tp || t1.tTarget, addsLog: [...(t1.addsLog || []), rec], ...stopLogPatch(t1, raw('[data-addsl]'), rec.at, 'renfort') };
          const label = `Renfort n°${n} (${ADD_L[c.kind].replace(/^\S+ /, '')}${c.why.length ? ', ' + c.why.join(', ') : ''}) : +${a0.lot} lot à ${rec.px} · SL ${rec.stop}${tp ? ' · TP ' + tp : ''} · PRU ${t1.tEntryActual} → ${pru}${c.violation ? ' · VIOLATION' : ''}${reason ? ' · raison : ' + reason : ''}`;
          if (await patchTrade(patch, label)) {
            $('cAdds').value = String(n); $('cLot').value = lotT; $('cEntry').value = pru; $('cStopF').value = rec.stop; if (tp) $('cTargetF').value = tp;
            updHints(); box.innerHTML = '';
            toast(c.violation ? 'Renfort enregistré comme violation : journée terminée.' : `Renfort enregistré : PRU ${pru}, ${lotT} lot.`, c.violation);
            if (c.violation) renderAll();
          }
        } else {
          const v = box.querySelector('[data-cpstop]').value.trim(), away = box.querySelector('.cp-box').classList.contains('bad');
          if (await patchTrade({ tStop: v, ...stopLogPatch(t1, v, new Date().toISOString(), 'gestion') }, `Stop ${away ? 'éloigné · VIOLATION' : 'rapproché'} : ${t1.tStop || '—'} → ${v}${reason ? ' · raison : ' + reason : ''}`)) { $('cStopF').value = v; updHints(); box.innerHTML = ''; toast(away ? 'Stop éloigné enregistré comme violation : journée terminée.' : 'Stop rapproché noté.', away); if (away) renderAll(); }
        }
      };
      box.querySelector('input,textarea')?.focus();
    } else if (k === 'peak') {
      if (await patchTrade({ tLatent: 'profit' }, 'Position passée en profit')) { $('cLatent').value = 'profit'; bindDetailSegs(d); syncLat(); toast('Profit latent noté.'); }
    }
  };
  bindCp();
}
