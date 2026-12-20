/* ==========================================================================
   6. MODULE ACTIVATION
   ========================================================================== */
/* carte d’état réutilisable (Préparer : position et analyse) */
function stateCardHtml(kind) {
  const a = acts[0], left = pauseLeft(), stale = actAge() > cfgN('fresh'), z = a ? stZone(a.level, a.urge) : null;
  const word = !a ? 'Aucun relevé' : isRed(a) ? 'Chaud' : stTense(a) ? 'Tendu' : stCold(a) ? 'Froid' : 'Calme';
  const emoji = !a ? '❔' : isRed(a) ? '🔥' : stTense(a) ? '😬' : stCold(a) ? '🧊' : '😌';
  const fresh = cfgN('fresh'), age = actAge(), fLeft = Math.max(0, Math.round(fresh - age)), fPct = a ? Math.max(0, Math.min(100, Math.round((1 - age / fresh) * 100))) : 0;
  const tone = left > 0 || isRed(a) ? 'bad' : !a || stale ? 'warn' : stTense(a) ? 'warn' : 'ok';
  const freshHtml = left > 0 ? `<div class="hfresh stale"><span>⏸ Pause : encore ${left} min</span></div>` : !a ? '<div class="hfresh stale"><span>Dans quel état es-tu, là ?</span></div>'
    : stale ? `<div class="hfresh stale"><span>⌛ Périmé (${ago(a.date)}) : refais-le.</span></div>`
    : `<div class="hfresh"><div class="bt"><i class="b-${tone === 'bad' ? 'bad' : tone === 'warn' || fLeft <= 10 ? 'warn' : 'ok'}" style="width:${fPct}%"></i></div><span>Valable encore <b>${fLeft} min</b></span></div>`;
  let note = '';
  if (kind === 'a' && a && !stale && stTense(a)) note = `<div class="cf-ch ${isRed(a) ? 'bad' : 'warn'}" style="margin-top:10px">Analyse en état ${isRed(a) ? 'chaud' : 'tendu'} : tu vas voir ce que tu as envie de voir. Écris aussi ce qui invaliderait ton idée, et relis-la à froid avant d’en faire une opportunité. Elle sera marquée « faite ${isRed(a) ? 'chaud' : 'tendu'} ».</div>`;
  else if (kind === 'a' && (!a || stale)) note = '<p class="hint" style="margin:8px 0 0">Une analyse faite tendu se relit autrement : note ton état, elle s’en souviendra.</p>';
  const compact = kind === 'a' && a && !stale && !left && !stTense(a) && !stateCardExpanded;
  return `<div class="scard s-${tone}${compact ? ' compact' : ''}">
    <div class="hstate">
      <button type="button" class="hgauge${!a || stale ? ' dim' : ''}" data-goact aria-label="Ouvrir le thermomètre">${miniGaugeSvg(a ? a.level : null, a ? a.urge : null)}</button>
      <div class="hstate-txt">
        <div class="hero-word" style="color:${a && !stale ? z.c : 'inherit'}">${emoji} ${esc(word)}</div>
        ${a ? `<div class="hstate-sub"><small class="hint">${z.n.replace(/^\S+ /, '')} · envie ${a.urge}/10</small></div>` : ''}
        ${freshHtml}
        ${compact ? '<button type="button" class="linkbtn" data-scexp style="margin:6px 0 0">↻ Mon état a changé</button>' : ''}
      </div>
    </div>
    <div class="qa-states sm hq4${!a || stale ? ' pulse-b' : ''}" style="margin-top:10px">
      <button type="button" class="qs ok" data-l="3" data-u="1"><i>😌</i>Calme</button>
      <button type="button" class="qs warn" data-l="6" data-u="5"><i>😬</i>Tendu</button>
      <button type="button" class="qs bad" data-l="8" data-u="7"><i>🔥</i>Chaud</button>
      <button type="button" class="qs hq-more" data-goact><i>🌡️</i>Précis</button>
    </div>${note}
  </div>`;
}
var stateCardExpanded = false;
function renderStateCards() {
  [['pStateCard', 'p'], ['aStateCard', 'a']].forEach(([id, k]) => { const el = $(id); if (!el) return; const h = (k === 'p' ? gageBannerHtml() + (dayPlan() ? '' : `<div data-dplan>${dayPlanHtml()}</div>`) + sitPanelHtml(sitsNow({ id: $('tId').value, created: trades.find(x => x.id === $('tId').value)?.created, tLotPlan: $('tLotPlan').value, tRisk: $('tRisk').value, tEntryPlan: $('tEntryPlan').value, tStop: $('tStop').value, tInstrument: $('tInstrument').value, tDirection: $('tDirection').value })) + gainsBannerHtml() : '') + (stateCardExpanded || pauseLeft() > 0 ? stateCardHtml(k) : `<button type="button" class="hq-link" data-scexp>🌡️ Noter mon état <b>· facultatif ›</b></button>`); if (el.dataset.k !== h) { el.dataset.k = h; el.innerHTML = h; } });
  try { pSitSync(); } catch {}
  const fz = $('pFrozen');
  if (fz) { const l = $('tActivation').value, u = $('tUrge').value; fz.innerHTML = l !== '' ? `📸 Figé dans ta fiche à l’enregistrement : activation <b>${esc(l)}/10</b> · envie <b>${esc(u || '—')}/10</b>` : '📸 Ton état sera figé dans la fiche à l’enregistrement.'; }
}
['pStateCard', 'aStateCard'].forEach(id => $(id).addEventListener('click', async e => {
  if (e.target.closest('[data-goact]')) { go('activation'); return; }
  if (e.target.closest('[data-scexp]')) { stateCardExpanded = true; renderStateCards(); return; }
  const b = e.target.closest('[data-l]');
  if (b) { await quickAct(+b.dataset.l, +b.dataset.u); stateCardExpanded = false; renderStateCards(); }
}));
/* jauge compacte de l'accueil (aiguille = activation, point = envie d'agir) */
function miniGaugeSvg(l, u) {
  const cx = 60, cy = 58, r = 46, red = cfgN('red'), P = (v, rr = r) => { const t = Math.PI * (1 - v / 10); return [cx + rr * Math.cos(t), cy - rr * Math.sin(t)]; };
  const arc = (a, b, col, op) => { const [x0, y0] = P(a), [x1, y1] = P(b); return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${col}" stroke-width="10" fill="none" opacity="${op}"/>`; };
  const zones = [[0, 2.9, 'var(--blue)'], [2.9, 5.9, 'var(--green)'], [5.9, red - .1, 'var(--amber)'], [red - .1, 10, 'var(--red)']].filter(z => z[1] > z[0]);
  let out = zones.map(([a, b, c]) => arc(a + .08, b - .08, c, .3)).join('');
  if (l == null) return `<svg viewBox="0 0 120 74">${out}<text x="${cx}" y="${cy + 2}" text-anchor="middle" font-size="26" font-weight="700" fill="var(--muted)">?</text><text x="${cx}" y="${cy + 15}" text-anchor="middle" font-size="9" fill="var(--muted)">touche-moi</text></svg>`;
  const z = actZone(l), [nx, ny] = P(l, r - 14), [ux, uy] = P(u, r + 9);
  out += arc(0, Math.max(.05, l), z.c, 1);
  return `<svg viewBox="0 0 120 74">${out}<line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#e6edf7" stroke-width="3" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="4.5" fill="#e6edf7"/><circle cx="${ux.toFixed(1)}" cy="${uy.toFixed(1)}" r="3.6" fill="#0b1220" stroke="${u >= red ? 'var(--red)' : u >= 6 ? 'var(--amber)' : '#8fb3e0'}" stroke-width="2"/><text x="${cx}" y="${cy + 15}" text-anchor="middle" font-size="13" font-weight="700" fill="${z.c}">${l}/10</text></svg>`;
}
/* mini-courbe du jour, touche = thermomètre complet */
function hDaySpark() {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const ta = acts.filter(a => toTs(a.date) >= +d0).sort((a, b) => toTs(a.date) - toTs(b.date));
  if (!ta.length) return '';
  const W = 200, H = 28, t0 = toTs(ta[0].date) - 10 * 6e4, t1 = Date.now() + 2 * 6e4, X = ts => 2 + (ts - t0) / (t1 - t0) * (W - 4), Y = v => H - 3 - v / 10 * (H - 6);
  let p = ''; ta.forEach((a, i) => { const x = X(toTs(a.date)).toFixed(1), y = Y(a.level).toFixed(1); p += i ? ` H${x} V${y}` : `M${x} ${y}`; }); p += ` H${X(Date.now()).toFixed(1)}`;
  const hi = ta.reduce((m, a) => Math.max(m, a.level), 0), last = ta[ta.length - 1], red = cfgN('red');
  return `<button type="button" class="hspark" id="hSpark" aria-label="Voir ma journée"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><rect x="0" y="0" width="${W}" height="${Y(red)}" fill="var(--red)" opacity=".12"/><path d="${p}" fill="none" stroke="${actZone(last.level).c}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><span>Aujourd’hui · ${ta.length} relevé${ta.length > 1 ? 's' : ''} · pic <b style="color:${actZone(hi).c}">${hi}/10</b> ›</span></button>`;
}
/* Zones d'activation : le seuil rouge suit tes réglages */
function actZone(l) {
  const red = cfgN('red');
  if (l >= red) return { k: 'bad', c: 'var(--red)', n: '🔴 Zone dangereuse', d: 'Impulsivité, perte de recul, envie de se refaire ou euphorie : c’est l’émotion qui décide, pas ton plan.' };
  if (l >= 6) return { k: 'warn', c: 'var(--amber)', n: '🟠 Vigilance', d: 'Agitation, impatience, excitation ou frustration : tu acceptes moins bien l’incertitude.' };
  if (l >= 3) return { k: 'ok', c: 'var(--green)', n: '🟢 Zone optimale', d: 'Tu analyses sans être paralysé et tu exécutes sans précipitation.' };
  return { k: 'cold', c: 'var(--blue)', n: '🔵 Zone froide', d: 'Peu d’engagement, hésitation : tu risques de rater tes signaux ou de sortir trop tôt.' };
}
/* zone globale : celle de la mesure la plus haute (activation OU envie d'agir), exactement comme stateKey.
   Les deux mesures restent affichées séparément ; le verdict, lui, est le même partout. */
function stZone(l, u) { return actZone(Math.max(Number(l) || 0, Number(u) || 0)); }
function stTense(a) { return !!a && ['tense', 'hot'].includes(stateKey(a.level, a.urge)); }
function stCold(a) { return !!a && stateKey(a.level, a.urge) === 'cold'; }
/* lecture combinée activation × envie d'agir */
function actDiag(l, u) {
  const red = cfgN('red'), k = stateKey(l, u);
  if (k === 'hot') return ['bad', `<b>Pas de position.</b> En enregistrant ce relevé, une pause de ${cfgN('pause')} min démarre. Ton seul travail maintenant : redescendre.`];
  if (k === 'tense' && u >= 6 && u - l >= 3) return ['warn', '<b>Envie d’agir plus forte que ton état.</b> Tu n’es pas agité, mais tu veux cliquer : c’est souvent l’ennui ou une opportunité manquée qui parle. Ton avantage doit être évident, sinon rien.'];
  if (k === 'tense' && l >= 6) return ['warn', '<b>Vigilance.</b> Uniquement tes meilleures configurations, lot prévu, aucune improvisation. Si tu hésites, c’est non.'];
  if (k === 'tense') return ['warn', `<b>Envie d’agir élevée (${u}/10).</b> Ton activation est correcte, mais l’envie de cliquer te classe en état tendu : confrontation complète, uniquement tes meilleures configurations.`];
  if (k === 'cold') return ['cold', '<b>Froid.</b> Ne te force pas à trader : la passivité n’est pas un problème, l’entrée forcée oui. Si un signal propre arrive, exécute-le tel qu’écrit.'];
  return ['ok', '<b>Bonne disposition.</b> Tu peux préparer une position. Garde le même calme si le marché te contrarie.'];
}
function actGaugeSvg(l, u) {
  const cx = 120, cy = 120, r = 96, red = cfgN('red'), P = v => { const t = Math.PI * (1 - v / 10); return [cx + r * Math.cos(t), cy - r * Math.sin(t)]; };
  const arc = (a, b, col, w = 16, op = 1) => { const [x0, y0] = P(a), [x1, y1] = P(b); return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="butt" opacity="${op}"/>`;};
  const zones = [[0, 2.9, 'var(--blue)'], [2.9, 5.9, 'var(--green)'], [5.9, red - .1, 'var(--amber)'], [red - .1, 10, 'var(--red)']].filter(z => z[1] > z[0]);
  const z = actZone(l), t = Math.PI * (1 - l / 10), nx = cx + (r - 30) * Math.cos(t), ny = cy - (r - 30) * Math.sin(t);
  const ut = Math.PI * (1 - u / 10), ux = cx + (r + 16) * Math.cos(ut), uy = cy - (r + 16) * Math.sin(ut);
  return zones.map(([a, b, c]) => arc(a + .06, b - .06, c, 16, .32)).join('') + arc(0, Math.max(.05, l), z.c, 16, 1) +
    [0, 5, 10].map(v => { const [x, y] = P(v); return `<text x="${x.toFixed(1)}" y="${(y + (v === 5 ? -14 : 18)).toFixed(1)}" text-anchor="middle" font-size="10" fill="var(--muted)">${v}</text>`; }).join('') +
    `<line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#e6edf7" stroke-width="4" stroke-linecap="round" style="transition:all .25s"/><circle cx="${cx}" cy="${cy}" r="8" fill="#e6edf7"/>` +
    `<circle cx="${ux.toFixed(1)}" cy="${uy.toFixed(1)}" r="6" fill="#0b1220" stroke="${u >= red ? 'var(--red)' : u >= 6 ? 'var(--amber)' : '#8fb3e0'}" stroke-width="3"><title>Envie d’agir ${u}/10</title></circle>` +
    `<text x="${cx}" y="${cy + 42}" text-anchor="middle" font-size="34" font-weight="700" fill="${z.c}">${l}<tspan font-size="14" fill="var(--muted)" font-weight="400">/10</tspan></text><text x="${cx}" y="${cy + 49 + 9}" text-anchor="middle" font-size="10.5" fill="var(--muted)">aiguille : activation · ◯ : envie d’agir ${u}</text>`;
}
var TRIG_EMO = { 'Opportunité manquée': '🏃', 'Perte / frustration': '😤', 'Euphorie / gains': '🤑', "Ennui / envie d'agir": '🥱', 'Fatigue': '😴', 'Accumulation': '🧱' }; /* mêmes emojis que le check-in */
function actSel(box, attr) { return [...$(box).querySelectorAll(`.on[${attr}]`)].map(b => b.getAttribute(attr)); }
function renderActLive() {
  const l = Number($('actRange').value) || 0, u = Number($('actUrgeRange').value) || 0, z = actZone(l), zg = stZone(l, u), [dk, dt] = actDiag(l, u);
  $('actUrge').value = u;
  $('actValue').textContent = l + '/10'; $('actValue').style.color = z.c;
  $('actUrgeV').textContent = u + '/10'; $('actUrgeV').style.color = actZone(u).c;
  $('actGauge').innerHTML = actGaugeSvg(l, u);
  $('actZone').innerHTML = `<b style="color:${zg.c}">${zg.n}</b><small>${zg.k !== z.k ? `Portée par ton envie d’agir (${u}/10), pas par ton activation (${l}/10). ` : ''}${zg.d}</small>`;
  $('actDiag').innerHTML = `<div class="act-diag ${dk}">${dt}</div>`;
  /* même check-in que les boutons rapides : question adaptée à l'état, tuiles, ce que chaque réponse déclenche */
  const sk = stateKey(l, u) || 'calm', CS = CK_STATE[sk];
  $('actCk').className = 'card ckin act-ck ck-' + sk;
  $('actQ').textContent = CS[3];
  if (!$('actTrig').children.length) $('actTrig').innerHTML = ckTilesHtml([], 'data-trig');
  const tr = actSel('actTrig', 'data-trig'), risky = tr.filter(t => TRIG_RISK.includes(t));
  $('actTrig').querySelectorAll('[data-trig]').forEach(b => b.setAttribute('aria-pressed', b.classList.contains('on')));
  $('actTrigInfo').innerHTML = ckWhyHtml(tr);
  /* ce que l'enregistrement va déclencher, juste au-dessus du bouton */
  const will = [];
  if (isRed({ level: l, urge: u })) will.push(['bad', `⏸ Pause de ${cfgN('pause')} min, aucune position`]);
  if (risky.length) will.push(['warn', `🛡 Séquence à risque ${cfgN('recMin')} min`]);
  if (l < 5 && (lossPauseLeft() > 0 || riskContext(Date.now(), '').length)) will.push(['warn', '🫁 30 s de respiration avant de valider']);
  $('actWill').innerHTML = will.length ? `<div class="act-will">${will.map(([k, w]) => `<span class="aw ${k}">${w}</span>`).join('')}</div>` : '';
  const sb = $('saveAct');
  sb.className = 'act-save z-' + (isRed({ level: l, urge: u }) ? 'bad' : zg.k);
  sb.textContent = `${CS[0]} Enregistrer · ${CS[1]} · ${l}/10 · envie ${u}/10`;
}
['actRange', 'actUrgeRange'].forEach(id => $(id).addEventListener('input', () => { $('actDone').innerHTML = ''; renderActLive(); }));
$('actTrig').onclick = e => { const b = e.target.closest('[data-trig]'); if (!b) return; b.classList.toggle('on'); renderActLive(); };
$('actCk').querySelector('.act-ctx').classList.add('sm');
$('actCtx').onclick = e => { const b = e.target.closest('[data-ctx]'); if (b) b.classList.toggle('on'); };
function openActPage() {
  const a = acts[0];
  if (a && !$('actDone').innerHTML) { $('actRange').value = a.level; $('actUrgeRange').value = a.urge; }
  $('actLast').textContent = a ? `dernier : ${a.level}/10 · ${ago(a.date)}` : 'premier relevé';
  $('actSas').innerHTML = pauseSasHtml();
  renderActLive(); renderActDay(); renderActInsight();
}

$('saveAct').onclick = async () => {
  const pl = pauseLeft(), level = Number($('actRange').value) || 0, urge = Number($('actUrgeRange').value) || 0;
  if (pl > 0 && level < cfgN('red')) { toast(`Pause en cours : encore ${pl} min avant un relevé plus bas.`, true); return; }
  /* même règle que les boutons rapides : se déclarer apaisé juste après une perte ou en séquence à risque se mérite */
  if (level < 5) {
    const ll = lossPauseLeft(), rc = riskContext(Date.now(), '');
    if (ll > 0 || rc.length) {
      const why = ll > 0 ? `Une perte vient d’être clôturée (pause encore ${ll} min). Un relevé bas ne se coche pas en un réflexe.` : `Séquence à risque en cours : ${[...new Set(rc.map(c => c.label))].join(' + ')}. Vérifie ton calme avant de le déclarer.`;
      if (!await breatheGate(why)) { toast('Relevé annulé.'); return; }
    }
  }
  const entry = { date: new Date().toISOString(), level, urge, triggers: actSel('actTrig', 'data-trig'), ctx: actSel('actCtx', 'data-ctx'), note: $('actNote').value.trim() };
  const nextActs = [entry, ...acts];
  try {
    await dbPut('meta', { id: 'acts', items: nextActs });
    acts = nextActs;
    $('actNote').value = '';
    document.querySelectorAll('#actTrig .on, #actCtx .chip').forEach(b => b.classList.remove('on'));
    renderActs(); renderQA(); renderSession(); renderHome();
    const red = isRed(entry);
    $('actDone').innerHTML = `<div class="act-diag ${red ? 'bad' : 'ok'}" style="margin-top:12px">✓ Relevé enregistré.${red ? ` Pause de ${cfgN('pause')} min : éloigne-toi des graphiques.` : ''}<div class="actions" style="margin-top:8px">${red ? '<button type="button" class="ghost small-btn" onclick="go(\'home\')">🏠 Accueil</button>' : '<button type="button" class="small-btn" onclick="go(\'prepare\');setPrepTab(\'pos\')">🎯 Préparer une position</button><button type="button" class="ghost small-btn" onclick="go(\'home\')">🏠 Accueil</button>'}</div></div>`;
    openActPage();
    toast('Relevé enregistré.');
  } catch (err) {
    toast('Erreur lors de l’enregistrement : ' + err.message, true);
  }
};

/* courbe de la journée : activation (plein), envie (pointillé), entrées en position (repères) */
function renderActDay() {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const ta = acts.filter(a => toTs(a.date) >= +d0).sort((a, b) => toTs(a.date) - toTs(b.date));
  const ent = trades.filter(t => String(t.tEntryActual || '').trim() && toTs(t.tExecAt || t.tDate) >= +d0);
  if (!ta.length) { $('actDay').innerHTML = '<p class="hint" style="margin:0">Aucun relevé aujourd’hui. Fais-en un avant ta session, puis à chaque changement : tu verras ta courbe et tes entrées dessus.</p>'; return; }
  const W = 300, H = 120, t0 = Math.min(toTs(ta[0].date), ...ent.map(t => toTs(t.tExecAt || t.tDate))) - 15 * 6e4, t1 = Date.now() + 5 * 6e4;
  const X = ts => 8 + (ts - t0) / (t1 - t0) * (W - 16), Y = v => H - 10 - v / 10 * (H - 20), red = cfgN('red');
  const step = (k) => { let p = ''; ta.forEach((a, i) => { const x = X(toTs(a.date)).toFixed(1), y = Y(a[k]).toFixed(1); p += i ? ` H${x} V${y}` : `M${x} ${y}`; }); return p + ` H${X(Date.now()).toFixed(1)}`; };
  const markCol = t => { if (!isClosed(t)) return '#8fb3e0'; const P = processScore(t); return P.pending ? '#7d8796' : P.n === 5 ? 'var(--green)' : 'var(--red)'; };
  const marks = ent.map(t => { const x = X(toTs(t.tExecAt || t.tDate)).toFixed(1); return `<line x1="${x}" x2="${x}" y1="6" y2="${H - 6}" stroke="${markCol(t)}" stroke-width="2" opacity=".75"/><text x="${x}" y="14" font-size="10" text-anchor="middle" fill="#e6edf7">▼</text>`; }).join('');
  const hrs = []; for (let h = new Date(t0).getHours() + 1; h <= new Date(t1).getHours(); h++) { const ts = new Date(d0).setHours(h); if (ts > t0 && ts < t1) hrs.push(`<text x="${X(ts).toFixed(1)}" y="${H - 1}" font-size="9" text-anchor="middle" fill="var(--muted)">${h}h</text>`); }
  const hi = ta.reduce((m, a) => Math.max(m, a.level), 0), last = ta[ta.length - 1];
  $('actDay').innerHTML = `<svg class="act-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><rect x="0" y="${Y(10)}" width="${W}" height="${Y(red) - Y(10)}" fill="var(--red)" opacity=".10"/><rect x="0" y="${Y(red)}" width="${W}" height="${Y(6) - Y(red)}" fill="var(--amber)" opacity=".07"/>${hrs.join('')}${marks}<path d="${step('urge')}" fill="none" stroke="#8fb3e0" stroke-width="1.6" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/><path d="${step('level')}" fill="none" stroke="${actZone(last.level).c}" stroke-width="2.6" vector-effect="non-scaling-stroke"/></svg>
    <div class="act-leg"><span>━ activation</span><span>┅ envie d’agir</span><span>▼ entrée : vert conforme, rouge hors règle, bleu en cours, gris bilan à faire</span></div>
    <p class="hint" style="margin:8px 0 0">${ta.length} relevé${ta.length > 1 ? 's' : ''} · pic à <b>${hi}/10</b>${ent.length ? ` · ${ent.length} entrée${ent.length > 1 ? 's' : ''}` : ''}${ent.some(t => Number(t.tActivation) >= 6) ? ' · <b class="tc-warn">au moins une entrée prise en vigilance ou plus</b>' : ''}</p>`;
}
/* ce que l'état coûte vraiment, d'après tes positions clôturées */
function renderActInsight() {
  /* pour chaque état déclaré à l'entrée : la discipline, pas l'argent ; en dessous de CMP_MIN positions, on ne conclut pas */
  const cl = trades.filter(t => isClosed(t) && stateTrue(t) && !processScore(t).pending);
  const grp = { calm: ['😌 Calme', []], tense: ['😬 Tendu', []], hot: ['🔥 Chaud', []] };
  cl.forEach(t => grp[stateTrue(t)] && grp[stateTrue(t)][1].push(t));
  const card = ([lab, ts]) => {
    if (!ts.length) return `<div class="act-st"><small>${lab}</small><b>—</b><span>aucune position</span></div>`;
    const ok = ts.filter(t => processScore(t).n === 5).length, disc = ts.reduce((a, t) => a + processScore(t).n, 0) / ts.length;
    const rs = ts.map(rReal).filter(Number.isFinite), r = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : NaN;
    if (ts.length < CMP_MIN) return `<div class="act-st"><small>${lab}</small><b>${ok}/${ts.length}</b><span>conformes · trop peu pour conclure</span></div>`;
    return `<div class="act-st ${ok / ts.length >= 0.8 ? 'ok' : ok / ts.length >= 0.5 ? 'warn' : 'bad'}"><small>${lab}</small><b>${ok}/${ts.length}</b><span>conformes · discipline ${disc.toFixed(1).replace('.', ',')}/5${Number.isFinite(r) ? `<br><i class="act-r-n">${fmtR(r)} moy.</i>` : ''}</span></div>`;
  };
  const wk = acts.filter(a => toTs(a.date) >= Date.now() - 7 * 864e5), cnt = {};
  wk.forEach(a => (a.triggers || []).forEach(t => cnt[t] = (cnt[t] || 0) + 1));
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const reds = wk.filter(isRed).length, checked = wk.filter(a => a.checked).length;
  $('actInsight').innerHTML = `${cl.length ? `<div class="act-stats">${Object.values(grp).map(card).join('')}</div>` : '<p class="hint" style="margin:0 0 4px">😌 😬 🔥 Pas encore de position clôturée avec un état noté à l’entrée.</p>'}
    <p class="hint" style="margin:8px 0 0">Positions conformes selon ton état déclaré à l’entrée (${cl.length} position${cl.length > 1 ? 's' : ''} avec bilan). C’est ici que tu vois si un état tendu te fait casser tes règles. Le relevé étant facultatif, ces chiffres se remplissent plus lentement ; tes situations à risque (Évolution › Discipline) sont calculées sur toutes tes positions.</p>
    <div class="act-hday">7 derniers jours</div>
    <div class="act-wk"><span><b>${wk.length}</b> relevé${wk.length > 1 ? 's' : ''}</span><span class="${reds ? 'tc-bad' : ''}"><b>${reds}</b> en zone rouge</span>${checked ? `<span class="tc-ok"><b>${checked}</b> calme vérifié</span>` : ''}</div>
    ${top.length ? `<div class="act-tops">${top.map(([k, n]) => `<span class="ck-mini${TRIG_RISK.includes(k) ? ' risk' : ''}">${TRIG_EMO[k] || ''} ${esc((TAG_UI[k] || [, k])[1])} <b>${n}×</b></span>`).join('')}</div>` : ''}`;
}

/* « auj. 12:18 », « hier 14:18 », « mer. 10 déc. 09:00 » */
function fmtWhen(v) {
  const ts = toTs(v);
  if (!Number.isFinite(ts) || !ts) return String(v || '—');
  const d = new Date(ts), t = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const day = x => new Date(x).toDateString(), today = Date.now();
  if (day(ts) === day(today)) return 'auj. ' + t;
  if (day(ts) === day(today - 864e5)) return 'hier ' + t;
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' ' + t;
}
function dayLabel(ts) {
  const day = x => new Date(x).toDateString();
  if (day(ts) === day(Date.now())) return 'Aujourd’hui';
  if (day(ts) === day(Date.now() - 864e5)) return 'Hier';
  const s = new Date(ts).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function ago(iso) {
  const m = Math.round((Date.now() - toTs(iso)) / 60000);
  return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`;
}
function updateHeaderBadge() {
  const badge = $('headerActBadge');
  { const sk = sitsNow({}), pl = pauseLeft();
    if (pl > 0) { badge.textContent = `⏸ ${pl} min`; badge.className = 'badge bad'; badge.title = 'Pause en cours'; }
    else if (sk.length && curPage !== 'home') { badge.textContent = `⚠️ ${sk.length > 1 ? sk.length + ' situations' : SIT_DEF[sk[0]][1].replace(/ (du jour ou plus|au-dessus de ton habitude)$/, '')}`; badge.className = 'badge warn'; badge.title = sk.map(k => SIT_DEF[k][1]).join(' · '); }
    else { badge.textContent = '🌡️'; badge.className = 'badge hb-quiet'; badge.title = 'Thermomètre (facultatif)'; }
    if (curPage === 'prepare') updatePrepareStatus();
    return; }
  if (!acts.length) {
    badge.textContent = '⚡ Relevé à faire';
    badge.className = 'badge';
  } else {
    const last = acts[0], sk = stateKey(last.level, last.urge), fresh = cfgN('fresh'), age = actAge(), stale = age > fresh;
    const p = stale ? 0 : Math.max(0, Math.min(1, 1 - age / fresh)), Rr = 8, C = 2 * Math.PI * Rr, em = pauseLeft() > 0 ? '⏸' : { hot: '🔥', tense: '😬', cold: '🧊', calm: '😌' }[sk] || '😌';
    badge.innerHTML = `<svg class="hb-ring" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="${Rr}" class="hb-bg"/><circle cx="10" cy="10" r="${Rr}" class="hb-fg" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 10 10)"/></svg><span class="hb-em">${em}</span><b>${last.level}/10</b><small>${stale ? 'à refaire' : 'envie ' + last.urge}</small>`;
    badge.title = `Activation ${last.level}/10 · envie ${last.urge}/10 · ${ago(last.date)}${stale ? ' · relevé périmé' : ''}`;
    badge.className = 'badge hbadge ' + (stale ? 'warn stale' : sk === 'hot' ? 'bad' : sk === 'tense' ? 'warn' : 'ok');
  }
  if (curPage === 'prepare') updatePrepareStatus();
}

function renderActs() {
  updateHeaderBadge();
  let lastDay = '', opened = false;
  const todayL = dayLabel(Date.now());
  $('actHistory').innerHTML = acts.slice(0, 30).map(a => {
    const ts = toTs(a.date), dl = dayLabel(ts), z = stZone(a.level, a.urge);
    let head = '';
    if (dl !== lastDay) { head = (dl !== todayL && !opened ? (opened = true, `<details class="act-old"><summary>Jours précédents</summary>`) : '') + `<div class="act-hday">${dl}</div>`; }
    lastDay = dl;
    const tags = [...(a.triggers || []).map(t => (TRIG_EMO[t] || '') + ' ' + t), ...(a.ctx || [])];
    return `${head}<div class="act-hi"><div class="act-dot" style="background:${z.c}">${a.level}</div><div style="flex:1;min-width:0"><b>${z.n.replace(/^\S+ /, '')}</b> · envie ${a.urge}/10 <span class="hint">${new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>${tags.length ? `<small>${esc(tags.join(' · '))}</small>` : ''}${a.note ? `<small>« ${esc(a.note)} »</small>` : ''}</div></div>`;
  }).join('') + (opened ? '</details>' : '') || '<div class="empty">Aucun relevé.</div>';
  if ($('activation').classList.contains('active')) { renderActDay(); renderActInsight(); }
}
