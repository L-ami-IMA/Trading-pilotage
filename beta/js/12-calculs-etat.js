/* ==========================================================================
   26. CALCUL PRIX ↔ $ (valeur du point), ÉTAT D'ESPRIT, PROFIT LATENT
   ========================================================================== */
var PH = { before: 'Avant position', during: 'Pendant la position', after: 'Après la position' };
var PH_SHORT = { before: 'Avant', during: 'Pendant', after: 'Après' };
var SELF = [['revenge', '🔁 Revanche', 'neg'], ['fomo', '😨 Peur de rater', 'neg'], ['dominated', '😤 Dominé par l’émotion', 'neg'], ['impatience', '🕐 Impatience', 'neg'], ['bored', '😴 Ennui', 'neg'], ['quickgain', '🤑 Envie de gagner vite', 'neg'], ['anticipation', '🔮 J’ai anticipé, sans confirmation', 'neu'], ['control', '🎯 Maîtrise', 'pos'], ['patient', '🧘 Patient', 'pos'], ['plan', '📋 Je suivais mon plan', 'pos']];
function selfChips(list) {
  return SELF.map(([k, l, t]) => `<button type="button" class="chip ${t}${(list || []).includes(k) ? ' on' : ''}" data-self="${k}">${l}</button>`).join('');
}
var SELFG = [['greed', '🤑 Cupidité', 'neg'], ['ego', '🦚 Ego', 'neg'], ['fear', '😰 Peur de perdre', 'neg'], ['hope', '🙏 Espoir', 'neg'], ['stubborn', '🧱 Entêtement', 'neg'], ['panic', '😱 Panique', 'neg'], ['impatience', '🕐 Impatience', 'neg'], ['discipline', '🔒 Discipline', 'pos'], ['cool', '🧊 Sang-froid', 'pos'], ['patience', '⏳ Patience', 'pos']];
function selfGChips(list) {
  return SELFG.map(([k, l, t]) => `<button type="button" class="chip ${t}${(list || []).includes(k) ? ' on' : ''}" data-selfg="${k}">${l}</button>`).join('');
}
/* UNE seule échelle d'état partout (thermomètre, pauses, statistiques, badges) :
   chaud = activation ou envie ≥ seuil rouge · tendu = ≥ 6 · calme sinon (froid ≤ 2 compte comme calme dans les stats) */
function stateKey(level, urge) {
  const l = Number(level), u = Number(urge) || 0, red = cfgN('red');
  if (!Number.isFinite(l)) return '';
  if (l >= red || u >= red) return 'hot';
  if (l >= 6 || u >= 6) return 'tense';
  return l <= 2 && u <= 2 ? 'cold' : 'calm';
}
function stateOf(t) {
  if (['calm', 'tense', 'hot'].includes(t.tState)) return t.tState;
  if (t.tActivation === undefined || t.tActivation === '' || !Number.isFinite(Number(t.tActivation))) return '';
  const k = stateKey(t.tActivation, t.tUrge);
  return k === 'cold' ? 'calm' : k;
}
const STATE_LU = () => ({ calm: [2, 1], tense: [6, 5], hot: [Math.max(8, cfgN('red')), 7] });
var PROBA = { high: ['ok', '📈 Forte proba'], mid: ['', '⚖️ Proba moyenne'], low: ['warn', '📉 Faible proba'], casino: ['bad', '🎲 Casino 50/50'] };
function prepBadge(t) {
  let out = '';
  if (t.source === 'retro') {
    const m = { thought: ['ok', '🧠 Préparé · hors app'], mixed: ['warn', '🫀 Feeling · hors app'], impulse: ['bad', '⚡ Impulsif · hors app'] }[t.tPrep] || ['warn', t.auto ? '⚡ Non préparée' : 'Saisie après coup'];
    if (t.auto && t.auto.from !== 'ext') m[1] = m[1].replace('hors app', 'sans fiche');
    out += `<span class="badge ${m[0]}">${m[1]}</span> `;
  }
  const pm = PROBA[t.tProba];
  if (pm && t.tProba !== 'mid') out += `<span class="badge ${pm[0]}">${pm[1]}</span> `;
  return out;
}
async function migrateEntry() {
  let changed = false;
  for (const t of trades) {
    let ch = false;
    const tags = Array.isArray(t.tPrepTags) ? t.tPrepTags : [], sf = t.tSelf || [];
    if (!t.tProba) {
      const pr = tags.includes('casino') || sf.includes('casino') ? 'casino' : tags.includes('low') ? 'low' : tags.includes('high') ? 'high' : '';
      if (pr) { t.tProba = pr; ch = true; }
    }
    if (t.source === 'retro' && !t.tPrep) {
      const q = sf.includes('impulse') ? 'impulse' : sf.includes('think') ? 'thought' : '';
      if (q) { t.tPrep = q; ch = true; }
    }
    /* ancienne échelle (tendu = 5/4, chaud = 8/7) : on fige l'état déclaré pour qu'il ne change pas de case avec la nouvelle échelle */
    if (!t.tState) { const pair = `${t.tActivation}/${t.tUrge}`, m = { '2/1': 'calm', '5/4': 'tense', '8/7': 'hot' }[pair]; if (m) { t.tState = m; ch = true; } }
    const clean = sf.filter(k => !['casino', 'think', 'impulse'].includes(k));
    if (clean.length !== sf.length) { t.tSelf = clean; ch = true; }
    if (tags.length) { t.tPrepTags = []; ch = true; }
    if (ch) { await dbPut('trades', t); changed = true; }
  }
  if (changed) renderAll();
}
function showPrideHint(id, sug) {
  const el = $(id);
  if (el) el.textContent = sug ? `💡 Suggéré : ${sug[0] === 'good' ? '👍' : '👎'} · ${sug[1]}` : '';
}
function prideSuggest(x) {
  const out = {};
  if (x.hasPlan) {
    const why = [];
    if (Number.isFinite(x.lot) && Number.isFinite(x.lotPlan) && x.lot > x.lotPlan) why.push(`lot ${x.lot} au-dessus du prévu ${x.lotPlan}`);
    if (x.stopPlan && x.stop && x.stopPlan.trim() !== x.stop.trim() && stopWidened({ snapshot: { fields: { tStop: x.stopPlan } }, tStop: x.stop, tDirection: x.dir })) why.push('stop éloigné');
    if (x.addViol) why.push('renfort hors règle');
    if (why.length) out.risk = ['bad', why.join(', ')];
    else if (Number.isFinite(x.lot) && Number.isFinite(x.lotPlan)) out.risk = ['good', 'lot et stop conformes au plan'];
  } else if (x.entered) {
    out.risk = x.stop ? ['good', 'stop posé'] : ['bad', 'aucun stop posé'];
  }
  if (x.latent === 'profit') {
    if (['be', 'lock', 'part', 'gain'].includes(x.secure)) out.secure = ['good', { be: 'break even posé', lock: 'stop placé en gain', part: 'profit sécurisé en partie', gain: 'sorti en gain' }[x.secure]];
    else if (['gave', 'lost'].includes(x.secure)) out.secure = ['bad', x.secure === 'gave' ? 'profit rendu au marché' : 'retourné en perte'];
  }
  return out;
}
function xHints() {
  const sug = prideSuggest({ hasPlan: false, stop: $('xStop').value.trim(), entered: !!$('xEntry').value.trim() && !!$('xLot').value.trim(), latent: $('xLatent').value, secure: $('xSecure').value });
  showPrideHint('xPrRiskHint', sug.risk);
  showPrideHint('xPrSecureHint', sug.secure);
}
['xStop', 'xEntry', 'xLot'].forEach(i => $(i).addEventListener('input', xHints));
['xLatent', 'xSecure'].forEach(i => $(i).addEventListener('change', xHints));
/* stop et objectif de départ : ceux de la fiche figée ; pour une entrée sur ligne (stop en points, qui suit la ligne), ceux de l'ordre réellement rempli */
const stop0 = t => t.stopLn ? t.stopInit : (t.snapshot?.fields?.tStop || t.stopInit);
const tp0Of = t => t.stopLn || t.tpLn ? t.tTarget : (t.snapshot?.fields?.tTarget || t.tTarget);
const sgn = d => d === 'Achat' ? 1 : d === 'Vente' ? -1 : 0;
const decOf = v => Math.max((String(v).trim().split(/[.,]/)[1] || '').length, 2);

function syncPairGeneric(k, P, M, from, ctx, onlyEmpty, silent) {
  const inst = ctx.inst(), pv = pvMap()[inst.toUpperCase()], hint = ctx.hintEl && ctx.hintEl();
  if (hint) hint.innerHTML = inst && !pv ? `<div class="hintline">Valeur du point inconnue pour ${esc(inst)} : <button type="button" class="linkbtn" data-setpv="${esc(inst)}">Renseigner</button> pour calculer prix ↔ $ automatiquement.</div>` : '';
  const e = ctx.entry(), lot = ctx.lot(), s = sgn(ctx.dir());
  if (!pv || !Number.isFinite(e) || !Number.isFinite(lot) || lot <= 0) return;
  if (from === 'p') {
    const price = num(P.value);
    if (!P.value.trim() || !Number.isFinite(price) || (onlyEmpty && M.value.trim())) return;
    if (k === 'exit' && !s) return;
    const d = k === 'exit' ? s * (price - e) : Math.abs(price - e);
    M.value = (d * lot * pv).toFixed(2);
  } else {
    const m = num(M.value);
    if (!M.value.trim() || !Number.isFinite(m) || (onlyEmpty && P.value.trim()) || !s) return;
    const dist = m / (lot * pv);
    P.value = (k === 'stop' ? e - s * dist : e + s * dist).toFixed(decOf(ctx.raw()));
  }
  if (!silent && ctx.after) ctx.after();
}
var CTX = {
  pos: { entry: () => num($('tEntryPlan').value), lot: () => num($('tLotPlan').value), dir: () => $('tDirection').value, inst: () => $('tInstrument').value.trim(), raw: () => $('tEntryPlan').value, hintEl: () => $('tCalcHint'), after: () => updatePrepareStatus() },
  exec: { entry: () => num($('xEntry').value), lot: () => num($('xLot').value), dir: () => $('xDir').value, inst: () => $('xInstrument').value.trim(), raw: () => $('xEntry').value, hintEl: () => $('xCalcHint'), after: () => markXTabs() }
};
var PAIRS = [
  { c: 'pos', p: 'tStop', m: 'tLoss', k: 'stop', last: null }, { c: 'pos', p: 'tTarget', m: 'tGain', k: 'target', last: null },
  { c: 'exec', p: 'xStop', m: 'xLoss', k: 'stop', last: null }, { c: 'exec', p: 'xTarget', m: 'xGain', k: 'target', last: null }, { c: 'exec', p: 'xExit', m: 'xPnl', k: 'exit', last: null }
];
function resetPairs(c) { (PAIRS || []).filter(p => p.c === c).forEach(p => { p.last = null; }); }
function refreshPairs(c, silent) {
  (PAIRS || []).filter(p => p.c === c).forEach(pr => {
    const f = (from, onlyEmpty) => syncPairGeneric(pr.k, $(pr.p), $(pr.m), from, CTX[pr.c], onlyEmpty, silent);
    if (pr.last) f(pr.last, false); else { f('p', true); f('m', true); }
  });
}
PAIRS.forEach(pr => {
  const run = from => syncPairGeneric(pr.k, $(pr.p), $(pr.m), from, CTX[pr.c], false, false);
  $(pr.p).addEventListener('input', e => { if (e.isTrusted) { pr.last = 'p'; run('p'); } });
  $(pr.m).addEventListener('input', e => { if (e.isTrusted) { pr.last = 'm'; run('m'); } });
});
['xEntry', 'xLot', 'xInstrument'].forEach(id => $(id).addEventListener('input', () => refreshPairs('exec')));
$('xDir').addEventListener('change', () => refreshPairs('exec'));

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-setpv]');
  if (!b) return;
  const inst = b.dataset.setpv;
  const v = num(await askInline(`Valeur du point · ${inst}`, `Valeur d’1 point de prix pour 1,00 lot (€ / $). Vérifie-la auprès de ton courtier (contrat, devise).`, 'ex. 1', 'decimal'));
  if (!Number.isFinite(v) || v <= 0) return;
  try { await patchSettings(b => { const lines = String(b.pv || '').split('\n').filter(l => l.trim() && l.split('=')[0].trim().toUpperCase() !== inst.toUpperCase()); lines.push(`${inst.toUpperCase()}=${v}`); return { pv: lines.join('\n') }; }); } catch {}
  $('sPv').value = settings.pv;
  renderPvTable();
  refreshPairs('pos');
  refreshPairs('exec');
  refreshPairs('ana');
  updatePrepareStatus();
  toast(`Valeur du point enregistrée pour ${inst}.`);
});

document.addEventListener('click', e => {
  const c = e.target.closest('[data-self], [data-selfg]');
  if (!c) return;
  c.classList.toggle('on');
  if (c.closest('#xSelf, #xSelfG')) markXTabs();
  if (c.closest('#tSelfP')) updatePrepareStatus();
});
function latentMsg(peakId, pnlId, msgId) {
  const pk = num($(peakId).value), pn = num($(pnlId).value), el = $(msgId);
  if (!Number.isFinite(pk) || pk <= 0 || !Number.isFinite(pn)) { el.innerHTML = ''; return; }
  const back = pk - pn, pct = Math.round(back / pk * 100);
  el.innerHTML = back <= 0 ? `<div class="okline">Tu as encaissé ${fmM(pn)} pour un pic de ${fmM(pk)}.</div>`
    : pn < 0 ? `<div class="badline">Tu étais à +${fmM(pk)} et tu finis à ${fmM(pn)} : ${fmM(back)} rendus (${pct} % du pic).</div>`
    : `<div class="warnline">Tu as rendu ${fmM(back)} sur ${fmM(pk)} de profit latent (${pct} %).</div>`;
}
$('xLatent').addEventListener('change', () => $('xLatentBox').classList.toggle('hide', $('xLatent').value !== 'profit'));
['xPeak', 'xPnl'].forEach(i => $(i).addEventListener('input', () => latentMsg('xPeak', 'xPnl', 'xLatentMsg')));

var PRIDE = [['entry', 'prise de position'], ['flow', 'déroulé de la position'], ['secure', 'sécurisation du capital'], ['exit', 'sortie'], ['risk', 'respect du risque (lot et stop)']];

$('hTabs').onclick = e => {
  const b = e.target.closest('[data-htab]');
  if (!b) return;
  $('hTabs').querySelectorAll('[data-htab]').forEach(x => x.classList.toggle('on', x === b));
  scrollToPanel($('home').querySelector(`[data-ph="${b.dataset.htab}"]`), $('hTabs'));
};
$('hTabs').firstElementChild.classList.add('on');
$('hTilePos').onclick = newTrade;
$('hTileAna').onclick = newAnalysis;
$('hTileExe').onclick = newExecuted;

/* ==========================================================================
   27. RELEVÉ EN DEUX TEMPS : état en un geste, puis détail facultatif (surtout pendant la pause)
   ========================================================================== */
var relDetail = null;
function detailPending() {
  const a = acts[0];
  return !!a && ((relDetail && a.date === relDetail) || (pauseLeft() > 0 && !((a.triggers || []).length || a.note)));
}
/* ---------- Check-in après un relevé : adapté à l'état déclaré, visuel, et qui dit à quoi sert chaque réponse ---------- */
var TAG_UI = {
  'Euphorie / gains': ['🤑', 'Euphorie, gains', 'C’est ton schéma : après les gains, l’exposition monte. Ton risque reste celui fixé à froid.'],
  'Perte / frustration': ['😤', 'Perte, frustration', 'Le cerveau veut se refaire. Si tu entres, c’est sur ton meilleur setup, pas pour récupérer.'],
  'Opportunité manquée': ['🏃', 'Opportunité manquée', 'Le marché ne te doit rien : la prochaine entrée vient d’une fiche, pas d’un rattrapage.'],
  "Ennui / envie d'agir": ['🥱', 'Ennui, envie d’agir', 'L’ennui fabrique des setups qui n’existent pas. Pas de fiche, pas d’entrée.'],
  'Fatigue': ['😴', 'Fatigue', 'Fatigué, on rate ses signaux et on sort trop tôt. Arrêter là est une décision de trader.'],
  'Accumulation': ['🧱', 'Accumulation', 'Tout s’empile : une vraie pause avant toute nouvelle fiche.']
};
var CK_STATE = {
  cold: ['🧊', 'Froid', 'Peu d’engagement : gare aux signaux ratés et aux sorties trop tôt.', 'Qu’est-ce qui pèse ?'],
  calm: ['😌', 'Calme', 'Feu vert pour préparer, pas pour improviser.', 'Calme… vraiment ? Coche ce qui est là quand même.'],
  tense: ['😬', 'Tendu', 'Prudence : tu acceptes moins bien l’incertitude.', 'Qu’est-ce qui te tend ?'],
  hot: ['🔥', 'Chaud', 'Pas de position. Ton seul travail : redescendre.', 'Mets un mot sur ce qui se passe.']
};
/* miroir du process : comment se sont passées tes positions prises juste après ce déclencheur */
function trigStats(tag) {
  const win = (Number(settings.recMin) || 120) * 6e4, at = acts.filter(a => (a.triggers || []).includes(tag)).map(a => toTs(a.date));
  if (!at.length) return null;
  const hit = trades.filter(t => isClosed(t) && at.some(x => entryTs(t) >= x && entryTs(t) - x <= win)).filter(t => !processScore(t).pending).sort((a, b) => entryTs(b) - entryTs(a)).slice(0, 10);
  return hit.length >= 2 ? { n: hit.length, ok: hit.filter(t => processScore(t).n === 5).length } : null;
}
function ckTilesHtml(on, attr) {
  return TAGS.map(t => { const u = TAG_UI[t] || ['•', t]; return `<button type="button" class="ck-t${on.includes(t) ? ' on' : ''}${TRIG_RISK.includes(t) ? ' risk' : ''}" ${attr}="${esc(t)}" aria-pressed="${on.includes(t)}"><i>${u[0]}</i><span>${esc(u[1])}</span></button>`; }).join('');
}
function ckWhyHtml(on) {
  const why = on.map(t => { const u = TAG_UI[t]; if (!u) return ''; const st = trigStats(t); return `<div class="ck-why${TRIG_RISK.includes(t) ? ' risk' : ''}"><b>${u[0]} ${esc(u[1])}</b><span>${esc(u[2])}</span>${st ? `<small>Après « ${esc(u[1].toLowerCase())} », tes ${st.n} dernières positions : <b class="${st.ok === st.n ? 'tc-ok' : 'tc-bad'}">${st.ok}/${st.n} conformes</b>.</small>` : ''}</div>`; }).join('');
  const seq = on.some(t => TRIG_RISK.includes(t)) ? `<div class="ck-seq">🛡 Séquence à risque pendant ${cfgN('recMin')} min : l’app exigera un avantage fort et refusera les trades « faible avantage » sans justification écrite.</div>` : '';
  return why + seq;
}
function relDetailHtml() {
  const a = acts[0];
  if (!a || !detailPending()) return '';
  const left = pauseLeft(), k = left > 0 ? 'hot' : (stateKey(a.level, a.urge) || 'calm'), S = CK_STATE[k], on = a.triggers || [];
  const foot = left > 0 ? '' : on.length || a.note ? '<button type="button" class="small-btn" data-rdone>C’est noté</button>'
    : (k === 'calm' || k === 'cold') ? '<button type="button" class="small-btn ck-clear" data-rclear>✓ Rien de tout ça</button><button type="button" class="ghost small-btn" data-rpass>Plus tard</button>'
    : '<button type="button" class="ghost small-btn" data-rpass>Plus tard</button>';
  return `<div class="ckin ck-${k}">
    <div class="ck-h"><span class="ck-e">${S[0]}</span><div><b>${S[1]}${left > 0 ? ` · pause ${left} min` : ''}</b><small>${S[2]}</small></div></div>
    <div class="ck-q">${S[3]}</div>
    <div class="ck-grid">${ckTilesHtml(on, 'data-rtag')}</div>
    ${ckWhyHtml(on)}
    <input data-rnote class="ck-note" placeholder="${left > 0 ? 'Ce qui se passe, en une ligne' : 'En une ligne (facultatif)'}" value="${esc(a.note || '')}" autocomplete="off">
    ${foot ? `<div class="ck-foot">${foot}</div>` : ''}
  </div>`;
}
function renderRelDetail() {
  ['relDetailH', 'relDetailP'].forEach(id => {
    const el = $(id);
    if (!el) return;
    const ae = document.activeElement;
    if (ae && ae.tagName === 'INPUT' && el.contains(ae)) return;
    el.innerHTML = relDetailHtml();
  });
}
async function updateLastAct(patch) {
  const a0 = acts[0];
  if (!a0) return;
  const merged = { ...a0, ...patch };
  if (!isRed(a0) && isRed(merged)) {
    merged.date = new Date().toISOString();
    if (relDetail === a0.date) relDetail = merged.date;
  }
  const next = [merged, ...acts.slice(1)];
  try { await dbPut('meta', { id: 'acts', items: next }); acts = next; } catch (err) { toast('Erreur : ' + err.message, true); return; }
  renderActs(); updateHeaderBadge(); renderQA(); renderSession(); renderHome();
}
document.addEventListener('click', e => {
  const tg = e.target.closest('[data-rtag]');
  if (tg) {
    const cur = (acts[0]?.triggers) || [], t = tg.dataset.rtag;
    updateLastAct({ triggers: cur.includes(t) ? cur.filter(x => x !== t) : [...cur, t] });
    return;
  }
  const ug = e.target.closest('[data-rurge]');
  if (ug) { updateLastAct({ urge: Number(ug.dataset.rurge) }); return; }
  if (e.target.closest('[data-rpass]')) { relDetail = null; renderQA(); renderHome(); return; }
  if (e.target.closest('[data-rdone]')) { relDetail = null; renderQA(); renderHome(); toast('C’est noté : garde-le en tête en préparant.'); return; }
  if (e.target.closest('[data-rclear]')) { relDetail = null; updateLastAct({ checked: true }); toast('Noté : rien ne te pousse. Calme vérifié.'); }
});
document.addEventListener('change', e => {
  const n = e.target.closest('[data-rnote]');
  if (n) updateLastAct({ note: n.value.trim() });
});

/* ==========================================================================
   28. SÉQUENCE À RISQUE : frustration, perte, profit rendu, puis trade à faible avantage
   ========================================================================== */
var TRIG_RISK = ['Opportunité manquée', 'Perte / frustration', 'Euphorie / gains'];
const closedTs = t => toTs(t.closedAt || t.tExecAt || t.tDate || t.created);
const entryTs = t => toTs(t.tExecAt || t.tDate || t.created);
function riskContext(atTs, excludeId) {
  const win = (Number(settings.recMin) || 120) * 60000, out = [];
  acts.forEach(a => {
    const ts = toTs(a.date), hit = (a.triggers || []).filter(x => TRIG_RISK.includes(x));
    if (hit.length && ts <= atTs && atTs - ts <= win) out.push({ k: 'act', ts, label: hit.join(' + ').toLowerCase() });
  });
  trades.forEach(t => {
    if (t.id === excludeId || !isClosed(t)) return;
    const ts = closedTs(t);
    if (ts > atTs || atTs - ts > win) return;
    const gave = ['gave', 'lost'].includes(t.tSecure);
    if (Number(t.close.pnl) < 0 || gave) out.push({ k: 'trade', ts, label: gave ? 'profit rendu au marché' : 'perte' });
  });
  /* euphorie : au moins 2 gains d’affilée clôturés dans la fenêtre (le plus récent d’abord) */
  const recent = trades.filter(t => t.id !== excludeId && isClosed(t) && closedTs(t) <= atTs && atTs - closedTs(t) <= win).sort((a, b) => closedTs(b) - closedTs(a));
  let w = 0;
  for (const t of recent) { if (Number(t.close.pnl) > 0) w++; else break; }
  if (w >= 2) out.push({ k: 'trade', ts: closedTs(recent[0]), label: `${w} gains d’affilée (euphorie)` });
  return out.sort((a, b) => b.ts - a.ts);
}
function lossPauseLeft() {
  const mins = cfgN('lossPause');
  let last = 0;
  trades.forEach(t => { if (isClosed(t) && Number(t.close.pnl) < 0) last = Math.max(last, closedTs(t)); });
  return last ? Math.max(0, Math.ceil(mins - (Date.now() - last) / 60000)) : 0;
}
function riskLogic(isNew) {
  const out = { missing: [], lines: [] };
  const pr = $('tProba').value, low = ['low', 'casino'].includes(pr);
  const ctx = isNew ? riskContext(Date.now(), '') : [];
  const ll = isNew ? lossPauseLeft() : 0;
  if (ll > 0) { out.missing.push(`pause après perte ${ll} min`); out.lines.push(['bad', `Pause après une perte : encore ${ll} min. Fais un relevé d’état avant la prochaine entrée.`]); }
  if (ctx.length) {
    const why = [...new Set(ctx.map(c => c.label))].join(' + ');
    out.lines.push(['bad', `Séquence à risque détectée : ${why} récent(e). C’est le moment exact où le cerveau veut se refaire : est-ce le marché qui t’appelle, ou ta perte ? Exigence maximale : aucun trade à faible avantage.`]);
    if (low) {
      out.missing.push('avantage faible après séquence à risque');
      if (($('tConv').value || '').trim().length < 15) out.missing.push('justification écrite');
    } else if (pr === 'mid') out.lines.push(['warn', 'Avantage « moyen » juste après une séquence à risque : est-ce vraiment un trade de ton plan ?']);
  }
  $('convBox').classList.toggle('hide', !(ctx.length && low));
  if ($('tQuality').checked && ['mid', 'low', 'casino'].includes(pr)) {
    out.missing.push('contradiction qualité / avantage');
    out.lines.push(['bad', 'Contradiction : « aussi propre que mes meilleurs trades » avec un avantage moyen, faible ou 50/50.']);
  }
  if ($('tNoMiss').checked && ctx.some(c => c.k === 'act' && /opportunité/i.test(c.label))) out.lines.push(['warn', 'Tu réponds « je le prendrais sans la perte » alors qu’un relevé récent mentionne une opportunité manquée.']);
  const lows = trades.filter(t => isClosed(t) && ['low', 'casino'].includes(t.tProba));
  const sum = lows.reduce((a, t) => a + (Number(t.close.pnl) || 0), 0);
  $('ctrlStats').innerHTML = lows.length ? `<div class="${sum < 0 ? 'badline' : 'okline'}" style="margin:0 0 8px">📊 Tes trades à faible avantage ou casino : ${lows.length} · résultat total ${sg(sum)} · moyenne ${sg(sum / lows.length)}</div>` : '';
  return out;
}
