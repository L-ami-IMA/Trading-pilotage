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
      <button type="button" class="qs ok" data-l="3" data-u="1"><i class="qd"></i>Calme</button>
      <button type="button" class="qs warn" data-l="6" data-u="5"><i class="qd"></i>Tendu</button>
      <button type="button" class="qs bad" data-l="8" data-u="7"><i class="qd"></i>Chaud</button>
      <button type="button" class="qs hq-more" data-goact><i>${hmIc('temp')}</i>Précis</button>
    </div>${note}
  </div>`;
}
var stateCardExpanded = false;
function renderStateCards() {
  [['pStateCard', 'p'], ['aStateCard', 'a']].forEach(([id, k]) => { const el = $(id); if (!el) return; const h = k === 'p' ? ppSitHtml() : stateCardExpanded || pauseLeft() > 0 ? stateCardHtml(k) : ''; if (el.dataset.k !== h) { el.dataset.k = h; el.innerHTML = h; if (k === 'p') renderDayPlan(); } });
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
function actSel(box, attr) { return [...$(box).querySelectorAll(`.on[${attr}]`)].map(b => b.getAttribute(attr)); }
/* ---------- « Mon état » (refait le 24/12) : deux colonnes qui se remplissent sous le doigt, un mot, une phrase ----------
   Même relevé qu'avant (activation, envie d'agir, déclencheurs, contexte, note), mêmes seuils, mêmes pauses. Trois vues : Maintenant, Ma journée, Mes chiffres. */
var actV = 'now';
const ACT_N = { bad: 'zone dangereuse', warn: 'vigilance', ok: 'zone optimale', cold: 'zone froide' };
function actShow(v) {
  actV = v; document.querySelectorAll('[data-actv]').forEach(b => { b.classList.toggle('on', b.dataset.actv === v); b.setAttribute('aria-selected', b.dataset.actv === v); });
  document.querySelectorAll('[data-actp]').forEach(p => p.classList.toggle('hide', p.dataset.actp !== v)); syncDock(); if (v === 'day') renderActDay();
}
$('actTabs').addEventListener('click', e => { const b = e.target.closest('[data-actv]'); if (!b) return; ordVib(8); actShow(b.dataset.actv); window.scrollTo(0, 0); });
/* le doigt règle la colonne, n'importe où dessus ; un petit choc à chaque cran, un plus fort au seuil rouge */
{ let cur = null, r = null; /* la colonne est mesurée au toucher : rien ne la déplace pendant le geste */
  const at = (c, y) => { const v = Math.max(0, Math.min(10, Math.round((r.bottom - y) / r.height * 10))), i = $(c.dataset.en); if (Number(i.value) === v) return; const red = cfgN('red'), x = (Number(i.value) >= red) !== (v >= red); i.value = v; ordVib(x ? [18, 30, 18] : 6); i.dispatchEvent(new Event('input', { bubbles: true })); };
  $('actCols').addEventListener('pointerdown', e => { const c = e.target.closest('[data-en]'); if (!c) return; cur = c; r = c.querySelector('.en-b').getBoundingClientRect(); try { c.setPointerCapture(e.pointerId); } catch { } c.classList.add('hold'); at(c, e.clientY); });
  $('actCols').addEventListener('pointermove', e => { if (cur) at(cur, e.clientY); });
  ['pointerup', 'pointercancel'].forEach(n => $('actCols').addEventListener(n, () => { if (cur) cur.classList.remove('hold'); cur = null; })); }
function renderActLive() {
  const l = Number($('actRange').value) || 0, u = Number($('actUrgeRange').value) || 0, z = actZone(l), zg = stZone(l, u), [dk, dt] = actDiag(l, u), red = cfgN('red'), sk = stateKey(l, u) || 'calm', CS = CK_STATE[sk];
  $('actUrge').value = u; $('actValue').textContent = l; $('actUrgeV').textContent = u;
  [['actRange', l], ['actUrgeRange', u]].forEach(([id, v]) => {
    const c = $('actCols').querySelector(`[data-en="${id}"]`); c.style.setProperty('--v', v * 10 + '%'); c.style.setProperty('--r', red * 10 + '%'); c.style.setProperty('--z', actZone(v).c); c.classList.toggle('low', v < 2);
    const K = c.querySelectorAll('.en-k span'); K.forEach((x, i) => x.classList.toggle('on', i === (v >= red ? 0 : v >= 6 || (id === 'actUrgeRange' && v >= 4) ? 1 : v <= 3 ? 2 : -1)));
  });
  $('activation').style.setProperty('--z', zg.c);
  $('actWord').textContent = CS[1];
  $('actZone').innerHTML = `${zg.k !== z.k ? `<b>C’est ton envie de cliquer (${u}/10) qui te met là, pas ce que tu ressens (${l}/10).</b> ` : ''}${zg.d}`;
  $('actDiag').innerHTML = `<div class="act-diag ${dk}">${dt}</div>`;
  /* même check-in que les boutons rapides : question adaptée à l'état, tuiles, ce que chaque réponse déclenche */
  $('actCk').className = 'ckin act-ck ck-' + sk; $('actQ').textContent = CS[3];
  if (!$('actTrig').children.length) $('actTrig').innerHTML = ckTilesHtml([], 'data-trig');
  const tr = actSel('actTrig', 'data-trig'), risky = tr.filter(t => TRIG_RISK.includes(t));
  $('actTrig').querySelectorAll('[data-trig]').forEach(b => b.setAttribute('aria-pressed', b.classList.contains('on')));
  $('actTrigInfo').innerHTML = ckWhyHtml(tr);
  /* ce que l'enregistrement va déclencher, juste au-dessus du bouton */
  const will = [];
  if (isRed({ level: l, urge: u })) will.push(['bad', 'wait', `Pause de ${cfgN('pause')} min, aucune position`]);
  if (risky.length) will.push(['warn', 'alert', `Séquence à risque ${cfgN('recMin')} min`]);
  if (l < 5 && (lossPauseLeft() > 0 || riskContext(Date.now(), '').length)) will.push(['warn', 'wave', '30 s de respiration avant de valider']);
  $('actWill').innerHTML = will.length ? `<div class="act-will">${will.map(([k, ic, w]) => `<span class="aw ${k}">${hmIc(ic)}${w}</span>`).join('')}</div>` : '';
  const sb = $('saveAct'); sb.className = 'act-save z-' + (isRed({ level: l, urge: u }) ? 'bad' : zg.k); sb.innerHTML = `Noter : ${CS[1].toLowerCase()}<small>ressenti ${l}, envie ${u}</small>`;
}
['actRange', 'actUrgeRange'].forEach(id => $(id).addEventListener('input', () => { $('actDone').innerHTML = ''; renderActLive(); }));
$('actTrig').onclick = e => { const b = e.target.closest('[data-trig]'); if (!b) return; ordVib(8); b.classList.toggle('on'); renderActLive(); };
$('actCtx').onclick = e => { const b = e.target.closest('[data-ctx]'); if (b) { ordVib(8); b.classList.toggle('on'); } };
function openActPage() {
  const a = acts[0];
  if (a && !$('actDone').innerHTML) { $('actRange').value = a.level; $('actUrgeRange').value = a.urge; }
  $('actLast').textContent = a ? `Dernier relevé ${ago(a.date)} : ${a.level}/10` : 'Ton premier relevé';
  $('actSas').innerHTML = pauseSasHtml();
  const sk = sitsNow({}); $('actSit').innerHTML = sk.length ? `<div class="en-sit">${hmIc('alert')}<span><b>${sk.length > 1 ? `${sk.length} situations à risque en ce moment` : 'Une situation à risque en ce moment'}</b>${sk.map(k => esc(SIT_DEF[k][1])).join(', ')}</span></div>` : '';
  renderActLive(); renderActInsight(); actShow(actV); if (actV !== 'now') actV = 'now'; /* la prochaine ouverture repart de « Maintenant » */
}
/* ouvrir directement une vue (courbe de l'Accueil, relevé dans « Ma journée ») */
function goAct(v) { actV = v || 'now'; go('activation'); }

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
    $('actDone').innerHTML = `<div class="en-ok ${red ? 'bad' : 'ok'}"><b>${red ? `C’est noté. Pause de ${cfgN('pause')} min` : 'C’est noté'}</b>${red ? '<p>Éloigne-toi des graphiques.</p>' : ''}<div>${red ? '' : '<button type="button" class="go" onclick="go(\'prepare\');setPrepTab(\'pos\')">Préparer une position</button>'}<button type="button" onclick="go(\'home\')">Accueil</button></div></div>`;
    ordVib([20, 40, 20]); openActPage(); window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    toast('Erreur lors de l’enregistrement : ' + err.message, true);
  }
};

/* ta journée : ce que tu ressens (plein), ton envie d'entrer (tirets), tes entrées en haut (un point = une position, on la touche pour l'ouvrir) */
function renderActDay() {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const box = $('actDay');
  const ta = acts.filter(a => toTs(a.date) >= +d0).sort((a, b) => toTs(a.date) - toTs(b.date)), ent = trades.filter(t => String(t.tEntryActual || '').trim() && toTs(t.tExecAt || t.tDate) >= +d0);
  if (!ta.length) { box.innerHTML = '<div class="en-0"><b>Pas encore de relevé aujourd’hui</b><p>Un avant ta session, puis à chaque changement : ta courbe se dessine ici, avec tes entrées dessus.</p></div>'; return; }
  const W = Math.max(280, box.clientWidth || Math.min(innerWidth - 24, 600)), H = 210, top = 30, bot = H - 24, t0 = Math.min(toTs(ta[0].date), ...ent.map(t => toTs(t.tExecAt || t.tDate))) - 15 * 6e4, t1 = Date.now() + 5 * 6e4, red = cfgN('red');
  const X = ts => 12 + (ts - t0) / (t1 - t0) * (W - 24), Y = v => bot - v / 10 * (bot - top), f = v => v.toFixed(1);
  const step = k => ta.map((a, i) => i ? ` H${f(X(toTs(a.date)))} V${f(Y(a[k]))}` : `M${f(X(toTs(a.date)))} ${f(Y(a[k]))}`).join('') + ` H${f(X(Date.now()))}`;
  const tone = t => ({ ok: 'var(--green)', bad: 'var(--red)', wait: '#7fb2ff', live: '#fff' })[hmTone(t)];
  const marks = ent.map(t => { const x = f(X(toTs(t.tExecAt || t.tDate))); return `<g data-act-t="${esc(t.id)}" role="button" tabindex="0" aria-label="Ouvrir ${esc(t.tInstrument || 'la position')}"><path d="M${x} 18V${bot}" stroke="${tone(t)}" stroke-width="1.5" opacity=".5"/><circle cx="${x}" cy="13" r="7" fill="${tone(t)}"/><rect x="${f(x - 20)}" y="0" width="40" height="${bot}" fill="transparent"/></g>`; }).join('');
  let hrs = '', lx = -99; for (let h = new Date(t0).getHours() + 1; h <= new Date(t1).getHours(); h++) { const ts = new Date(d0).setHours(h), x = X(ts); if (ts > t0 && ts < t1 && x - lx > 44 && x < W - 14) { hrs += `<text x="${f(x)}" y="${H - 6}" text-anchor="middle">${h} h</text>`; lx = x; } }
  const hi = ta.reduce((m, a) => Math.max(m, a.level), 0), last = ta[ta.length - 1], hot = ent.filter(t => Number(t.tActivation) >= 6).length, z = actZone(hi);
  const head = hot ? `${hot > 1 ? `${hot} entrées prises` : 'Une entrée prise'} en vigilance ou plus` : hi >= red ? 'Tu es passé dans le rouge aujourd’hui' : hi >= 6 ? 'Une montée aujourd’hui, sans aller au rouge' : 'Journée calme';
  box.innerHTML = `<h2 class="eh">${head}</h2><p class="es">${plur(ta.length, 'relevé')}, au plus haut <b style="color:${z.c}">${hi}/10</b>${ent.length ? `, ${plur(ent.length, 'entrée')}` : ''}.</p>
    <div class="en-d"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Ta journée"><rect x="0" y="${f(Y(10))}" width="${W}" height="${f(Y(red) - Y(10))}" fill="var(--red)" opacity=".13"/><rect x="0" y="${f(Y(red))}" width="${W}" height="${f(Math.max(0, Y(6) - Y(red)))}" fill="var(--amber)" opacity=".08"/>${hrs}<path d="${step('urge')}" fill="none" stroke="#8fb3e0" stroke-width="2" stroke-dasharray="5 4"/><path d="${step('level')}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cx="${f(X(Date.now()))}" cy="${f(Y(last.level))}" r="5" fill="${actZone(last.level).c}"/>${marks}</svg>
      <div class="en-l"><span><i class="a"></i>ressenti</span><span><i class="b"></i>envie de cliquer</span></div>${ent.length ? '<div class="en-l"><span><i class="p" style="background:var(--green)"></i>règles tenues</span><span><i class="p" style="background:var(--red)"></i>écart</span><span><i class="p" style="background:#7fb2ff"></i>bilan à faire</span><span><i class="p" style="background:#fff"></i>en cours</span></div>' : ''}</div>`;
}
$('actDay').addEventListener('click', e => { const g = e.target.closest('[data-act-t]'); if (!g) return; ordVib(8); go('journal'); showT(g.dataset.actT); });
/* ce que l'état coûte vraiment, d'après tes positions clôturées : la discipline, pas l'argent ; sous CMP_MIN positions, on ne conclut pas */
function renderActInsight() {
  const cl = trades.filter(t => isClosed(t) && stateTrue(t) && !processScore(t).pending), G = { calm: [], tense: [], hot: [] }; cl.forEach(t => G[stateTrue(t)] && G[stateTrue(t)].push(t));
  const NM = { calm: 'Calme', tense: 'Tendu', hot: 'Chaud' }, S = Object.entries(G).map(([k, ts]) => { const ok = ts.filter(t => processScore(t).n === 5).length, rs = ts.map(rReal).filter(Number.isFinite); return { k, n: ts.length, ok, p: ts.length ? ok / ts.length : 0, d: ts.length ? ts.reduce((a, t) => a + processScore(t).n, 0) / ts.length : 0, r: rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : NaN, big: ts.length >= CMP_MIN }; });
  const c = S[0], w = S.slice(1).filter(x => x.big).sort((a, b) => a.p - b.p)[0];
  const head = !cl.length ? 'Ton état change-t-il ta discipline ?' : c.big && w ? c.p - w.p >= .15 ? `${NM[w.k]}, tu tiens moins tes règles` : 'Tendu ou calme, tu tiens tes règles pareil' : 'Trop tôt pour conclure';
  const sub = !cl.length ? 'Pas encore de position clôturée avec un état noté à l’entrée.' : c.big && w ? `Règles tenues : ${Math.round(100 * w.p)} % ${NM[w.k].toLowerCase()}, ${Math.round(100 * c.p)} % calme.` : `Il faut ${CMP_MIN} positions dans deux états pour comparer.`;
  const row = x => `<div class="en-s ${x.k}${x.n ? '' : ' z'}"><b>${NM[x.k]}</b><div><i style="width:${Math.round(100 * x.p)}%"></i></div><span>${x.n ? `${x.ok} sur ${x.n}` : 'aucune'}</span>${x.n ? `<small>${x.big ? `${x.d.toFixed(1).replace('.', ',')} règles sur 5 en moyenne${Number.isFinite(x.r) ? `, ${fmtR(x.r)}` : ''}` : 'trop peu pour conclure'}</small>` : ''}</div>`;
  const wk = acts.filter(a => toTs(a.date) >= Date.now() - 7 * 864e5), cnt = {}; wk.forEach(a => (a.triggers || []).forEach(t => cnt[t] = (cnt[t] || 0) + 1));
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3), mx = top.length ? top[0][1] : 1, reds = wk.filter(isRed).length, checked = wk.filter(a => a.checked).length;
  $('actInsight').innerHTML = `<h2 class="eh">${head}</h2><p class="es">${sub}</p>
    ${cl.length ? `<div class="ev-c"><div class="en-sh">Positions où tes 5 règles ont tenu, selon ton état à l’entrée</div>${S.map(row).join('')}</div>` : ''}
    <h3 class="en-t">Tes 7 derniers jours</h3>
    <div class="ev-c"><div class="en-w"><span><b>${wk.length}</b>relevé${wk.length > 1 ? 's' : ''}</span><span class="${reds ? 'r' : ''}"><b>${reds}</b>dans le rouge</span><span><b>${checked}</b>calme vérifié</span></div>
      ${top.length ? `<div class="en-sh">Ce qui revient le plus</div>${top.map(([k, n]) => `<div class="en-s${TRIG_RISK.includes(k) ? ' hot' : ''}"><b class="ic">${trigIc(k)}${esc((TAG_UI[k] || [, k])[1])}</b><div><i style="width:${Math.round(100 * n / mx)}%"></i></div><span>${n} fois</span></div>`).join('')}` : ''}</div>
    <p class="en">Le relevé est facultatif : ces chiffres se remplissent lentement. Tes situations à risque, elles, sont calculées sur toutes tes positions (Évolution, Règles).</p>`;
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
    if (pl > 0) { badge.innerHTML = `${hmIc('wait')}Pause ${pl} min`; badge.className = 'badge bad'; badge.title = 'Pause en cours'; }
    else if (sk.length && curPage !== 'home') { badge.innerHTML = `${hmIc('alert')}${sk.length > 1 ? sk.length + ' situations' : esc(SIT_DEF[sk[0]][1].replace(/ (du jour ou plus|au-dessus de ton habitude)$/, ''))}`; badge.className = 'badge warn'; badge.title = sk.map(k => SIT_DEF[k][1]).join(' · '); }
    else { badge.innerHTML = hmIc('temp'); badge.className = 'badge hb-quiet'; badge.title = 'Thermomètre (facultatif)'; }
    if (curPage === 'prepare') updatePrepareStatus(); }
}

function renderActs() {
  updateHeaderBadge();
  let lastDay = '', opened = false; const todayL = dayLabel(Date.now());
  $('actHistory').innerHTML = acts.slice(0, 30).map(a => {
    const ts = toTs(a.date), dl = dayLabel(ts), z = stZone(a.level, a.urge); let head = '';
    if (dl !== lastDay) head = (dl !== todayL && !opened ? (opened = true, '<details class="act-old"><summary>Jours précédents</summary>') : '') + `<div class="act-hday">${dl}</div>`;
    lastDay = dl; const tags = [...(a.triggers || []).map(t => (TAG_UI[t] || [, t])[1]), ...(a.ctx || [])], h = new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return `${head}<div class="act-hi" style="--z:${z.c}"><em>${h}</em><i>${a.level}</i><div><b>${CK_STATE[stateKey(a.level, a.urge) || 'calm'][1]}<span>envie ${a.urge}${a.checked ? ', calme vérifié' : ''}</span></b>${tags.length ? `<small>${tags.map(esc).join(', ')}</small>` : ''}${a.note ? `<small class="q">« ${esc(a.note)} »</small>` : ''}</div></div>`;
  }).join('') + (opened ? '</details>' : '') || '<div class="en-0"><p>Aucun relevé.</p></div>';
  if ($('activation').classList.contains('active')) { renderActDay(); renderActInsight(); }
}
