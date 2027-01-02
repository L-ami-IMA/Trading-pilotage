/* ==========================================================================
   STOP SUIVEUR · REJOUÉ SUR TES VRAIS TRADES
   Avant d'adopter une règle de suiveur, on la rejoue sur tes positions clôturées avec les bougies M1 de cTrader :
   même entrée, même stop initial, seule la gestion de sortie change. Résultats en R, comparés à ce que tu as fait.
   Prudence intégrée : dans une bougie, le stop est testé AVANT de profiter du plus haut (jamais d'optimisme sur l'ordre).
   ========================================================================== */
var TRAIL_RULES = [
  { k: 'plan', ic: '🎯', l: 'Plan pur', d: 'Stop initial et TP fixes, aucune intervention' },
  { k: 'be1', ic: '🔒', l: 'BE à +1 R puis TP', d: 'stop à l’entrée dès +1 R, TP inchangé' },
  { k: 'tr1', ic: '🪜', l: 'Suiveur 1 R', d: 'le stop suit le meilleur prix à 1 R de distance, sans TP' },
  { k: 'tr05', ic: '🪜', l: 'Suiveur serré 0,5 R dès +1 R', d: 'Stop initial jusqu’à +1 R, puis suit à 0,5 R, sans TP' }
];
var TRAIL_H = 72; /* heures max rejouées après l'entrée */
var trailRun = null; /* { done, total } pendant le calcul */
function trailInputs(t) {
  const sf = t.snapshot?.fields || {}, d = sgn(t.tDirection), e = num(t.tEntryActual) || num(sf.tEntryPlan);
  const sl0 = num(stop0(t) || t.tStop), tp = num(tp0Of(t)), R = Math.abs(e - sl0), t0 = execTsOf(t);
  if (!d || !Number.isFinite(e) || !(R > 0) || !Number.isFinite(t0) || !Number.isFinite(rReal(t))) return null;
  const mode = String(sf.tMode || t.tMode || '').trim(), dm = mode ? styCfg(mode)?.dmax : NaN;
  const XP = exitPlanOf(t);
  return { d, e, sl0, tp: Number.isFinite(tp) && d * (tp - e) > 0 ? tp : NaN, R, t0, mode, trail: XP.mode !== 'tp', plan: XP.mode !== 'tp' ? { be: XP.be, act: XP.act, dist: XP.dist } : null, capTs: Number.isFinite(dm) && dm > 0 ? t0 + dm * 6e4 : Infinity };
}
/* niveau du stop selon une règle paramétrée, après le meilleur prix « best » (en prix) : jamais en arrière */
function planStopStep(I, P, stop, best) {
  const { d, e, R } = I, gain = d * (best - e) / R, up = s => d > 0 ? Math.max(stop, s) : Math.min(stop, s);
  if (Number.isFinite(P.be) && gain >= P.be) stop = up(e);
  if (Number.isFinite(P.act) && gain >= P.act) stop = up(best - d * P.dist * R);
  return stop;
}
/* stop qu'aurait eu ton plan au moment de la sortie (bougies jusqu'à la sortie) : sert à reconnaître comment tu es sorti */
function planStopAt(I, P, bars, xT) {
  let stop = I.sl0, best = I.e;
  for (const b of bars) { if (b.ts > xT) break; const f = I.d > 0 ? b.hi : b.lo; if (I.d * (f - best) > 0) best = f; stop = planStopStep(I, P, stop, best); }
  return stop;
}
function trailSimOne(I, bars, rule, endTs = Infinity, out = {}) {
  if (rule === 'plan' && I.trail) rule = I.plan; /* pour un trade prévu en suiveur, « ton plan » = son propre réglage */
  if (rule === 'tr1') rule = { act: 0, dist: 1 };
  if (rule === 'tr05') rule = { act: 1, dist: 0.5 };
  const { d, e, sl0, tp, R } = I, toR = px => d * (px - e) / R;
  out.done = true;
  let stop = sl0, best = e, last = null;
  for (const b of bars) {
    if (b.ts > endTs) break; /* durée max du style atteinte : on sort au prix du moment, comme ta règle de style l'exige */
    last = b;
    const adv = d > 0 ? b.lo : b.hi, fav = d > 0 ? b.hi : b.lo;
    if (d * (adv - stop) <= 0) return toR(stop); /* stop touché (testé en premier : prudent) */
    if ((rule === 'plan' || rule === 'be1') && Number.isFinite(tp) && d * (fav - tp) >= 0) return toR(tp);
    if (d * (fav - best) > 0) best = fav;
    const gain = toR(best);
    if (rule === 'be1' && gain >= 1) stop = d > 0 ? Math.max(stop, e) : Math.min(stop, e);
    if (rule && typeof rule === 'object') stop = planStopStep(I, rule, stop, best);
  }
  out.done = false; /* pas encore sortie : la valeur dépend du dernier prix connu */
  return last ? toR(last.cl) : NaN; /* toujours ouverte à la fin de la fenêtre : valeur au dernier prix */
}
async function trailBars(c, t, I) {
  const sym = ctSymOf(t); if (!sym) return null;
  const end = Math.min(Date.now(), I.t0 + TRAIL_H * 36e5), out = [];
  for (let from = I.t0 - 6e4; from < end; from += 24 * 36e5) {
    const to = Math.min(end, from + 24 * 36e5);
    const br = await c.send(CT_PT.BARS, { ctidTraderAccountId: Number(CT.acc), symbolId: sym, period: 1, fromTimestamp: Math.floor(from), toTimestamp: Math.floor(to) });
    (br.trendbar || []).forEach(b => { const lo = Number(b.low) / 1e5; out.push({ ts: b.utcTimestampInMinutes * 6e4, lo, hi: lo + Number(b.deltaHigh || 0) / 1e5, cl: lo + Number(b.deltaClose || 0) / 1e5 }); });
    await new Promise(r => setTimeout(r, 200)); /* on ménage le serveur cTrader */
  }
  return out.filter(b => b.ts >= I.t0 - 6e4).sort((a, b) => a.ts - b.ts);
}
function trailRulesNow() {
  const D = settings.exitDef || {}, out = [...TRAIL_RULES];
  if (D.d && D.d !== 1) out.push({ k: 'myT', ic: '⭐', l: `Ton suiveur ${frR(D.d)}`, d: exitPlanOf({ tExitMode: 'trail', tTrailD: D.d }).how, P: { act: D.d - 1, dist: D.d } });
  if (D.be && D.at) out.push({ k: 'myB', ic: '⭐', l: `Ton BE +${frR(D.be)} ➜ suiveur +${frR(D.at)}`, d: exitPlanOf({ tExitMode: 'betrail', tBeR: D.be, tTrailAt: D.at }).how, P: { be: D.be, act: D.at, dist: D.at } });
  return out;
}
async function trailSimRun(all) {
  if (typeof ctReady !== 'function' || !ctReady()) { toast('Connecte d’abord cTrader : Réglages → cTrader.', true); return; }
  if (trailRun) return;
  const prev = (await dbGet('meta', 'trailSim').catch(() => null)) || { id: 'trailSim', rows: {} };
  if (all) prev.rows = {}; /* « tout rejouer » : on repart de zéro (fiches modifiées, nouveaux réglages de style…) */
  const rkNow = trailRulesNow().map(r => r.k).join(',');
  const todo = trades.filter(t => isClosed(t) && trailInputs(t) && ctSymOf(t) && !(prev.rows[t.id + '|' + (t.updated || '')]?.cap && prev.rows[t.id + '|' + (t.updated || '')]?.rk === rkNow))
    .sort((a, b) => execTsOf(b) - execTsOf(a)).slice(0, 60);
  trailRun = { done: 0, total: todo.length }; renderTrail();
  let c, err = '';
  try {
    if (todo.length) c = await ctSession();
    for (const t of todo) {
      const I = trailInputs(t), bars = await trailBars(c, t, I);
      const RU = trailRulesNow();
      if (bars && bars.length) prev.rows[t.id + '|' + (t.updated || '')] = { id: t.id, real: rReal(t), mode: I.mode, rk: RU.map(r => r.k).join(','), ...Object.fromEntries(RU.map(r => [r.k, trailSimOne(I, bars, r.P || r.k)])),
        cap: Object.fromEntries(RU.map(r => [r.k, trailSimOne(I, bars, r.P || r.k, I.capTs)])) };
      trailRun.done++; renderTrail();
    }
  } catch (e) { err = e.message || 'cTrader injoignable'; }
  try { c && c.close(); } catch { }
  prev.at = new Date().toISOString(); await dbPut('meta', prev).catch(() => { });
  trailRun = null; renderTrail();
  toast(err ? 'Stop suiveur : ' + err : `🪜 ${plur(todo.length, 'position')} rejouée${todo.length > 1 ? 's' : ''}.`, !!err);
}
async function renderTrail() {
  const box = $('eTrail'); if (!box) return;
  const ct = typeof ctReady === 'function' && ctReady();
  const S = (await dbGet('meta', 'trailSim').catch(() => null)) || { rows: {} };
  const live = new Map(trades.filter(isClosed).map(t => [t.id + '|' + (t.updated || ''), t]));
  const rows = Object.entries(S.rows).filter(([k]) => live.has(k)).map(([, v]) => v).filter(v => Number.isFinite(v.real));
  const eligible = trades.filter(t => isClosed(t) && trailInputs(t)).length;
  const head = ''; /* le titre est sur la ligne repliable (31-evolution.js) */
  if (trailRun) { box.innerHTML = `${head}<div class="ts-run"><span class="sx-spin"></span><span>Rejeu avec cTrader… <b>${trailRun.done}/${trailRun.total}</b></span><div class="sh-bar"><i class="ok" style="width:${trailRun.total ? Math.round(100 * trailRun.done / trailRun.total) : 0}%"></i></div></div>`; return; }
  if (!ct) { box.innerHTML = `${head}<div class="ctw warn"><div><b>🔌 cTrader n’est pas connecté sur cette appli</b><span>${rows.length ? `Tes derniers résultats (${plur(rows.length, 'position')}) sont gardés, mais rejouer demande cTrader. ` : ''}Tes accès cTrader ne sont jamais copiés dans les sauvegardes : après une restauration ou sur une nouvelle version ouverte ailleurs, il faut te reconnecter une fois.</span></div><button type="button" class="small-btn" data-go-ct>Connecter ›</button></div>`; return; }
  const btn = (txt) => `<button type="button" class="small-btn" data-trail-run>${txt}</button>`;
  if (!rows.length) { box.innerHTML = `${head}<p class="hint">Même entrée, même stop initial : seule la sortie change. ${eligible ? `${plur(eligible, 'position')} ${eligible > 1 ? 'peuvent' : 'peut'} être rejouée${eligible > 1 ? 's' : ''} (60 max).` : 'Aucune position avec entrée, stop initial et sortie renseignés.'}</p>${eligible ? btn('▶ Rejouer mes positions') : ''}`; return; }
  /* contrôles de robustesse, activables par toi (mémorisés) */
  const hasCap = rows.every(r => r.cap), O = { cap: false, top: false, sty: false, ...(settings.trailOpts || {}) };
  if (!hasCap) O.cap = false; /* pas de données « durée du style » : l'interrupteur reste éteint tant que le rejeu n'est pas refait */
  const val = (r, k) => k === 'real' ? r.real : O.cap && r.cap ? r.cap[k] : r[k];
  const RN = trailRulesNow(), RULES = [{ k: 'real', ic: '✋', l: 'Ce que tu as fait', d: 'tes sorties réelles' }, ...RN.filter(r => rows.every(x => r.k in x))];
  const mineMissing = RN.some(r => r.k.startsWith('my') && !rows.every(x => r.k in x)); /* ta règle a changé : pas encore rejouée */
  const total = (list, k) => { let v = list.map(r => val(r, k)).filter(Number.isFinite); if (O.top) v = v.sort((a, b) => b - a).slice(2); return v.reduce((a, b) => a + b, 0); };
  const n = rows.length, nUsed = O.top ? Math.max(0, n - 2) : n;
  const L = RULES.map(r => ({ ...r, tot: total(rows, r.k), win: rows.filter(x => val(x, r.k) > 0.02).length }));
  const real = L[0].tot, best = [...L].sort((a, b) => b.tot - a.tot)[0], mx = Math.max(...L.map(r => Math.abs(r.tot)), 0.01);
  const few = n < 20, diff = best.tot - real, per = nUsed ? diff / nUsed : 0;
  const ctx = [O.cap ? 'durée du style respectée' : '', O.top ? 'sans les 2 meilleures positions de chaque façon' : ''].filter(Boolean).join(' · ');
  const verdict = best.k === 'real' ? ['ok', `<b>Tes sorties actuelles font mieux</b> que chaque règle testée${ctx ? ` (${ctx})` : ''} : pas de raison d’ajouter un suiveur pour l’instant.`]
    : per < 0.1 ? ['', `<b>Écart trop faible</b>${ctx ? ` (${ctx})` : ''} : ${rR(diff)} sur ${plur(nUsed, 'position')}, soit ${rR(per)} par position. Un suiveur ne changerait presque rien.`]
    : [few ? 'warn' : 'ok', `<b>${best.ic} ${best.l}</b> aurait fait <b>${rR(diff)}</b> de plus que toi sur ${plur(nUsed, 'position')} (${rR(per)} par position)${ctx ? `, ${ctx}` : ''}.${few ? ' Échantillon encore petit : attends 20 positions avant d’en faire une règle.' : ''}`];
  const sw = (k, ic, l, dis) => `<button type="button" class="ts-sw${O[k] ? ' on' : ''}" data-trail-opt="${k}"${dis ? ' disabled' : ''}><i></i>${ic} ${l}</button>`;
  /* par style : une ligne par style, la meilleure façon de sortir surlignée */
  const styHtml = !O.sty ? '' : (() => {
    const G = STY_ORDER.map(m => [m, rows.filter(r => r.mode === m)]).concat([['', rows.filter(r => !STY_ORDER.includes(r.mode))]]).filter(([, g]) => g.length);
    return `<div class="ts-sty" style="--nc:${RULES.length}"><div class="ts-sh"><span></span>${RULES.map(r => `<b title="${esc(r.l)}">${r.ic}${r.k === 'tr05' ? '½' : ''}</b>`).join('')}</div>${G.map(([m, g]) => {
      /* trop peu de trades une fois les 2 meilleurs retirés : on n'affiche pas des « 0 » trompeurs */
      if (O.top && g.length <= 2) return `<div class="ts-sr"><span><b>${m ? STY_TAG[m] : 'Sans style'}</b><small>${plur(g.length, 'position')}</small></span><em class="ts-na">trop peu une fois les 2 meilleures retirées</em></div>`;
      const tots = RULES.map(r => total(g, r.k)), hi = Math.max(...tots), bi = tots.filter(v => Math.abs(v - hi) < 0.005).length > 1 ? -1 : tots.indexOf(hi);
      return `<div class="ts-sr${g.length < 5 ? ' few' : ''}"><span><b>${m ? STY_TAG[m] : 'Sans style'}</b><small>${plur(g.length, 'position')}</small></span>${tots.map((v, i) => `<em class="${i === bi && g.length >= 5 ? 'best' : ''}">${(v > 0.05 ? '+' : v < -0.05 ? '−' : '') + String(Math.abs(+v.toFixed(1))).replace('.', ',')}</em>`).join('')}</div>`;
    }).join('')}<small class="hint">En R. ✋ toi · 🎯 plan pur · 🔒 BE puis TP · 🪜 suiveur 1 R · 🪜½ suiveur serré${RULES.some(r => r.k.startsWith('my')) ? ' · ⭐ ta règle' : ''}. Sous 5 positions, un style ne dit encore rien.</small></div>`;
  })();
  box.innerHTML = `${head}
    <div class="ts-sws">${sw('cap', '⏱', 'Durée du style', !hasCap)}${sw('top', '✂️', 'Sans les 2 meilleurs')}${sw('sty', '🧩', 'Par style')}</div>
    ${!hasCap ? `<p class="hint" style="margin:0 0 8px">⏱ demande un nouveau rejeu (la durée du style n’existait pas lors du premier calcul).</p>` : ''}
    ${mineMissing ? `<div class="ctw info" style="margin:0 0 8px"><div><b>⭐ Ta règle n’est pas encore rejouée</b><span>Touche « Tout rejouer » en bas pour la comparer sur tes positions.</span></div></div>` : ''}
    <div class="ts-v ${verdict[0]}">${verdict[1]}</div>
    ${styHtml}
    <div class="ts-list">${L.map(r => `<div class="ts-r${r === best ? ' best' : ''}${r.k === 'real' ? ' me' : ''}"><div class="ts-l"><b>${r.ic} ${r.l}</b><small>${r.d} · ${Math.round(100 * r.win / n)} % gagnants</small></div><div class="ts-bar"><i class="${r.tot >= 0 ? 'p' : 'n'}" style="width:${Math.max(2, Math.round(100 * Math.abs(r.tot) / mx))}%"></i></div><b class="ts-t ${r.tot >= 0 ? 'tc-ok' : 'tc-bad'}">${rR(r.tot)}</b></div>`).join('')}</div>
    <p class="hint" style="margin:6px 0">Rejoué sur ${plur(n, 'position')} avec les bougies M1 cTrader (prix bid, spread non compté), jusqu’à ${O.cap ? 'la durée max de ton style (sinon ' + TRAIL_H + ' h)' : TRAIL_H + ' h après l’entrée'}. Dans une bougie, le stop est testé avant le plus haut : les chiffres sont plutôt pessimistes pour les suiveurs.${S.at ? ` Calculé le ${new Date(S.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.` : ''}</p>
    <div class="ts-acts">${!hasCap ? btn('🔄 Rejouer avec la durée du style') : eligible > n ? btn(`▶ Rejouer les ${eligible - n > 1 ? eligible - n + ' nouveaux' : 'nouveau'}`) : ''}<button type="button" class="ghost small-btn" data-trail-run="all">🔄 Tout rejouer</button></div>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-trail-opt]'); if (!b || b.disabled) return;
  try { navigator.vibrate?.(10); } catch (er) { }
  const O = { ...(settings.trailOpts || {}) }; O[b.dataset.trailOpt] = !O[b.dataset.trailOpt];
  b.classList.toggle('on', O[b.dataset.trailOpt]); /* retour visuel immédiat */
  try { await patchSettings({ trailOpts: O }); } catch (err) { }
  renderTrail();
});
document.addEventListener('click', e => { if (e.target.closest('[data-go-ct]')) { go('backup'); setGo('ct'); return; } if (e.target.closest('[data-trail-run]')) { try { navigator.vibrate?.(10); } catch (er) { } trailSimRun(e.target.closest('[data-trail-run]').dataset.trailRun === 'all'); } });

/* ---------- interface : carte Réglages ---------- */
function ctRender() {
  if (typeof hmSyncDraw === 'function') hmSyncDraw(); /* pastille cTrader de l'Accueil */
  const box = $('ctBox'); if (!box) return;
  const ok = ctReady(), edit = !ok || box.dataset.edit === '1';
  const left = keLeft(), ks = keState();
  const syms = CT && CT.syms ? Object.entries(CT.syms).filter(([, s]) => s.name) : [];
  const jet = left !== null ? Math.max(0, left) : null, row = (t, d, b) => `<div class="sr"><span><b>${t}</b><small>${d}</small></span>${b || ''}</div>`;
  box.innerHTML = `
    ${ok ? `<div class="st-age ${CT.lastErr ? 'bad' : 'ok'}"><b>${CT.lastErr ? 'Erreur à la dernière synchro' : 'Connecté, compte ' + esc(CT.acc)}</b><small>${ctBusy ? '<span class="ct-spin">◌</span> ' + esc(ctMsg) : CT.lastSync ? 'Synchronisé ' + esc(ago(CT.lastSync)) : 'Pas encore synchronisé'}</small>${CT.lastErr ? `<small>${esc(CT.lastErr)}</small>` : ''}</div>
      <button type="button" class="hl-do" data-ct-sync ${ctBusy ? 'disabled' : ''}>Synchroniser</button>
      ${jet !== null || CT.tokErr ? `<div class="sr col"><span><b>Clé d’accès</b><small>${jet !== null ? `${jet ? `Valable encore ${jet} j` : 'Finie'}${ks && ks.k === 'both' ? '. La même que dans l’autre version de l’appli' : CT.rtok && CT.keBad !== CT.rtok ? '. L’appli la renouvelle seule' : '. Sans « refresh token », elle ne se renouvelle pas'}` : ''}</small></span>${jet !== null ? `<div class="st-jet ${jet <= 5 ? 'bad' : ''}"><i style="width:${Math.min(100, Math.round(jet / 30 * 100))}%"></i></div>` : ''}${CT.tokErr ? `<small class="tc-bad">Renouvellement refusé : ${esc(CT.tokErr)}. Colle une clé neuve ${left > 0 ? `d’ici ${left} j` : 'maintenant'}.</small>` : ks && ks.k === 'both' ? '<button type="button" class="hl-do" data-ke="renew">Renouveler pour les deux</button>' : ''}</div>` : ''}
      ${typeof ordSettingsHtml === 'function' ? ordSettingsHtml() : ''}
      ${CT.matchFrom ? row('Début de ton suivi', `positions importées depuis le ${esc(new Date(CT.matchFrom).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }))}`, '<button type="button" class="st-m" data-ct-cutopen2>Modifier</button>') : ''}` : '<p class="st-n">Une fois branché : positions importées seules, graphique en direct et ordres depuis l’appli. Tes clés restent dans ce téléphone et ne vont dans aucune sauvegarde.</p>'}
    ${secOther()}
    ${ok && syms.length ? `<details class="ct-map"${Object.keys(CT.map || {}).length < syms.length ? ' open' : ''}><summary>Noms des instruments <span>${syms.length}</span></summary><p class="st-n">Nom chez ton courtier, puis ton nom dans le journal. C’est ce qui relie tes positions à tes fiches : vérifie une fois.</p>
      ${syms.map(([id, s]) => `<div class="ct-mrow"><span>${esc(s.name)}</span>${hmIc('go')}<input data-ct-map="${esc(s.name)}" value="${esc(ctInstr(s.name))}" aria-label="Ton nom pour ${esc(s.name)}"></div>`).join('')}
      <button type="button" class="hl-do" data-ct-mapsave>Valider ces noms</button></details>` : ''}
    ${ok ? `<button type="button" class="st-lo" data-ct-edit>${edit ? 'Fermer les accès' : 'Modifier les accès'}</button>` : ''}
    ${edit ? `<div class="st-keys">
      <label><b>Client ID</b><small>Spotware → Applications → Credentials</small><input id="ctCid" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(CT?.cid || '')}"></label>
      <label><b>Client Secret</b><input id="ctCsec" type="password" autocomplete="off" value="${esc(CT?.csec || '')}"></label>
      <label><b>Access token</b><small>Sandbox → Get token. Accès « Trading » pour passer des ordres, « Account info » pour la lecture seule</small><input id="ctTok" type="password" autocomplete="off" value="${esc(CT?.tok || '')}"></label>
      <label><b>Refresh token</b><small>Même page : il renouvelle la clé tout seul</small><input id="ctRtok" type="password" autocomplete="off" value="${esc(CT?.rtok || '')}"></label>
      <label><b>Compte (accountId)</b><input id="ctAcc" inputmode="numeric" value="${esc(CT?.acc || '')}" placeholder="Numéro du compte"></label>
      <label><b>Type de compte</b><select id="ctLive"><option value="">Démo / challenge</option><option value="1" ${CT?.live ? 'selected' : ''}>Réel</option></select></label>
      <button type="button" class="st-save" data-ct-save>Enregistrer et synchroniser</button>${ok ? '<button type="button" class="st-lo bad" data-ct-forget>Oublier ces accès</button>' : ''}
    </div>` : ''}`;
  if (curPage === 'backup') setSync();
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-ct-sync],[data-ct-edit],[data-ct-save],[data-ct-forget],[data-ct-mapsave]'); if (!b) return;
  const box = $('ctBox');
  if (b.hasAttribute('data-ct-sync')) {
    const det = b.closest('#tDetail'), tid = det && det.dataset.tid;
    /* la touche ronde garde sa taille, son dessin tourne et c'est le texte à gauche qui le dit ; les autres le disent elles-mêmes */
    const row = b.classList.contains('ct-now') ? b.closest('.ctl-h') : null, say = row ? row.querySelector('small') : b, was = say.innerHTML;
    if (typeof ordVib === 'function') ordVib(8);
    b.disabled = true; if (row) row.classList.add('busy'); say.textContent = 'Vérification…';
    try { await ctSyncNow(true); } finally { if (b.isConnected) { b.disabled = false; if (row) row.classList.remove('busy'); if (say.textContent === 'Vérification…') say.innerHTML = was; } } /* sans réseau, rien n'est redessiné : elle restait bloquée (30/12) */
    if (tid && !$('tDetail').classList.contains('hide')) showT(tid); /* la fiche ouverte montre tout de suite le nouvel état */
    return;
  }
  if (b.hasAttribute('data-ct-edit')) { box.dataset.edit = box.dataset.edit === '1' ? '' : '1'; ctRender(); return; }
  if (b.hasAttribute('data-ct-forget')) { if (!armOnce(b)) { toast('Touche à nouveau pour oublier tes accès cTrader (tes fiches restent intactes).'); return; } await ctSave({ cid: '', csec: '', tok: '', rtok: '', tokAt: '' }); secCut(); await keOther(); box.dataset.edit = ''; ctRender(); renderHome(); toast('Accès cTrader oubliés.'); return; }
  if (b.hasAttribute('data-ct-mapsave')) {
    const m = { ...((CT && CT.map) || {}) };
    box.querySelectorAll('[data-ct-map]').forEach(i => { const v = i.value.trim(); if (v) m[i.dataset.ctMap] = v.toUpperCase(); });
    await ctSave({ map: m }); ctRender(); renderHome(); toast('Noms enregistrés.'); return;
  }
  if (b.hasAttribute('data-ct-save')) {
    const v = id => ($(id) ? $(id).value.trim() : '');
    if (!v('ctCid') || !v('ctCsec') || !v('ctTok') || !v('ctAcc')) { toast('Il faut le Client ID, le Client Secret, l’access token et le compte.', true); return; }
    const tokChanged = !CT || CT.tok !== v('ctTok'), sw = ctSwitch(v('ctAcc')), left = sw ? lnList().length : 0, net = sw ? flAmt() : 0;
    ordDraftFlush(); await ctSave({ ...(sw || {}), cid: v('ctCid'), csec: v('ctCsec'), tok: v('ctTok'), rtok: v('ctRtok'), acc: v('ctAcc'), live: v('ctLive') === '1', ...(tokChanged ? { tokAt: new Date().toISOString(), tokErr: '', tokLife: 0 } : {}), ...(!CT || CT.rtok !== v('ctRtok') || tokChanged ? { keBad: '' } : {}) }); KE.dead = false; keOther();
    box.dataset.edit = ''; ctFreshStart(); ctRender();
    if (sw) { renderAll(); toast(`Compte ${v('ctAcc') || CT.acc} branché.${left ? ` ${left > 1 ? 'Tes ' + left + ' entrées armées restent' : 'Ton entrée armée reste'} sur l’ancien : l’appli ne les surveille plus.` : ''} ${net && !flAmt() ? 'Ton filet est éteint sur ce compte : choisis son montant dans Réglages.' : ''}`.trim(), left > 0 || !!net); }
    ctSync(true);
  }
});

/* ---------- interface : cartes « À rapprocher » de l'accueil ---------- */
function ctCardHtml(p) {
  const cands = ctCandidates(p), sel = ctOpenCard[p.id] && trades.find(t => t.id === ctOpenCard[p.id]) || cands[0] || null;
  const dur = p.closeTs ? fmtDur((p.closeTs - p.openTs) / 6e4) : 'en cours';
  const diffs = sel ? ctDiffs(sel, p) : [];
  const tLabel = t => `${esc(t.tInstrument || '—')} ${t.tDirection === 'Achat' ? '▲' : t.tDirection === 'Vente' ? '▼' : ''} · ${isExec(t) ? 'exécutée ' + esc(fmtHM(execTsOf(t))) + ' à ' + esc(pxTxt(t.tEntryActual)) : 'préparée ' + esc(fmtHM(toTs(t.created || t.tDate))) + (t.tEntryPlan ? ' · entrée prévue ' + esc(pxTxt(t.tEntryPlan)) : '')}`;
  const others = trades.filter(t => !(t.ct && t.ct.posId) && t !== sel && Math.abs(toTs(t.tExecAt || t.created || t.tDate) - p.openTs) < 3 * 864e5).slice(0, 12);
  return `<div class="ctc ${p.closed ? '' : 'live'}" data-ctpos="${p.id}">
    <div class="ctc-h"><b>${esc(p.instr || p.symName)} ${p.dir === 'Achat' ? '<span class="dir-buy">▲ Achat</span>' : '<span class="dir-sell">▼ Vente</span>'}</b><span class="ctc-r">${p.closed ? `<b>${sg(p.net)}</b>` : '<span class="badge warn">❓ quelle fiche ?</span>'}</span></div>
    <div class="ctc-m"><span>🕒 ${esc(fmtHM(p.openTs))}${p.closeTs ? ' → ' + esc(new Date(p.closeTs).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })) : ''} · ${esc(dur)}</span><span>${pxTxt(+p.entry.toFixed(p.digits))}${p.closed ? ' → ' + pxTxt(+p.exit.toFixed(p.digits)) : ''}</span><span>${ctLots(p.lots).replace('.', ',')} lot${p.lots >= 2 ? 's' : ''}${p.adds ? ` · ${p.adds} renfort${p.adds > 1 ? 's' : ''}` : ''}${p.partial ? ' · sorties partielles' : ''}</span>${p.closed || !('stop' in p) ? `<small>${esc(p.symName)}</small>` : `<span>⛔ ${Number.isFinite(p.stop) ? pxTxt(+p.stop.toFixed(p.digits)) : 'aucun stop vu'}</span><span>${opRiskBadge(opRisk(p))}</span>`}</div>
    ${sel ? `<div class="ctc-f"><small>C’est cette fiche ?</small><b>${tLabel(sel)}</b>
      ${diffs.length ? `<div class="ctc-d"><small>Ta fiche et cTrader diffèrent : coche ce que tu corriges avec cTrader</small>${diffs.map(x => `<label class="check"><input type="checkbox" data-ctfix="${x.k}" checked> ${esc(x.lab)} : <s>${esc(x.mine)}</s> → <b>${esc(x.show)}</b></label>`).join('')}</div>` : ''}</div>`
      : '<div class="ctc-f none"><small>Aucune fiche ne correspond</small><b>Tu as pris cette position sans fiche dans l’appli.</b></div>'}
    <div class="ctc-a">
      ${sel ? `<button type="button" class="small-btn ctc-yes" data-ct-link="${sel.id}">✅ Oui, c’est ma fiche</button>` : ''}
      ${p.closed ? `<button type="button" class="small-btn ${sel ? 'ghost' : ''}" data-ct-retro>${sel ? '⚡ Non, prise sans fiche' : '⚡ Créer sa fiche'}</button>` : `<button type="button" class="small-btn ${sel ? 'ghost' : ''}" data-op-none>⚡ Non, prise sans fiche</button>`}
      ${others.length || (sel && cands.length > 1) ? `<select data-ct-pick aria-label="Choisir une autre fiche"><option value="">Une autre fiche…</option>${[...new Set([...cands.filter(t => t !== sel), ...others])].map(t => `<option value="${t.id}">${tLabel(t).replace(/<[^>]+>/g, '')}</option>`).join('')}</select>` : ''}
    </div>
    ${sel ? '' : '<p class="hint" style="margin:6px 0 0">Elle comptera comme une position <b>non préparée</b> : c’est la réalité de ta journée.</p>'}
  </div>`;
}
document.addEventListener('change', e => {
  const s = e.target.closest('[data-ct-pick]'); if (!s) return;
  const card = s.closest('[data-ctpos]'); ctOpenCard[card.dataset.ctpos] = s.value || null;
  renderHome();
});
document.addEventListener('click', async e => {
  const l = e.target.closest('[data-ct-link]'), r = e.target.closest('[data-ct-retro]');
  if (!l && !r) return;
  const card = e.target.closest('[data-ctpos]'), p = opById(card.dataset.ctpos); if (!p) return;
  if (l) {
    const t0 = trades.find(t => t.id === l.dataset.ctLink); if (!t0) return;
    const accept = [...card.querySelectorAll('[data-ctfix]:checked')].map(i => i.dataset.ctfix);
    const u = ctApplyPatch(t0, p, accept);
    if (!p.closed && p.cmt && opCid(p.cmt)) u.ord = { ...(u.ord || {}), app: true }; /* ordre parti de l'appli : le stop de la fiche suit cTrader */
    try { await dbPut('trades', u); upsert(trades, u); delete ctOpenCard[p.id]; } catch (err) { toast('Erreur : ' + err.message, true); return; }
    card.classList.add('ctc-done');
    toast(`🔗 ${u.tInstrument} rapprochée${accept.length ? ` · ${accept.length} correction${accept.length > 1 ? 's' : ''}` : ''}${p.closed && !isClosed(t0) ? ' · clôture importée : fais ton bilan' : ''}.`);
    setTimeout(() => { renderAll(); if (CT) ctSync(false); }, 350);
    return;
  }
  /* clôturée, sans fiche : la fiche se crée seule avec les faits, il ne te reste qu'à dire comment tu es entré */
  r.disabled = true; r.textContent = 'Création…'; await nxFromCt(p);
});
/* début du suivi : les positions d'avant l'app ne se rapprochent pas (pas de contexte à inventer, stats de discipline intactes) */
var ctCutOpen = false;
const ctDayStart = k => new Date(k + 'T00:00').getTime();
function ctCutDefault() {
  const own = [...trades, ...skipped].filter(t => t.source !== 'retro').map(t => toTs(t.created || t.tDate)).filter(Number.isFinite);
  return new Date(own.length ? Math.min(...own) : Date.now()).toLocaleDateString('sv');
}
function ctCutHtml() {
  const k = ctCutDraft || ctCutDefault(), from = ctDayStart(k), L = ctLinkedIds(), cur0 = toTs(CT && CT.matchFrom || 0);
  const free = ctPositions().filter(p => !L.has(p.id));
  const n = free.filter(p => p.openTs >= cur0 && p.openTs < from).length, back = free.filter(p => p.openTs >= from && p.openTs < cur0).length;
  return `<div class="ctcut"><b>📦 Positions d’avant l’appli</b><p>Ce qui précède ton suivi n’a pas de fiche à rapprocher : on ne te demande pas d’inventer un contexte, et tes stats de discipline restent justes. Ces positions ne sont pas supprimées chez cTrader, juste pas importées.</p>
    <label>Je suis mon trading dans l’appli depuis le</label><input type="date" data-ct-cutdate value="${esc(k)}" max="${new Date().toLocaleDateString('sv')}">
    <div class="actions"><button type="button" class="small-btn" data-ct-cutgo ${n || back ? '' : 'disabled'}>${n ? `✅ Ne pas importer ${n} position${n > 1 ? 's' : ''} d’avant le ${esc(new Date(from).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}` : back ? `↩ Réafficher ${back} position${back > 1 ? 's' : ''} depuis le ${esc(new Date(from).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}` : 'Rien ne change avec cette date'}</button><button type="button" class="ghost small-btn" data-ct-cutx>Annuler</button></div></div>`;
}
var ctCutDraft = '';
document.addEventListener('input', e => { const i = e.target.closest?.('[data-ct-cutdate]'); if (!i) return; ctCutDraft = i.value; const box = i.closest('.ctcut'); const nb = document.createElement('div'); nb.innerHTML = ctCutHtml(); box.querySelector('.actions').replaceWith(nb.querySelector('.actions')); });
document.addEventListener('click', async e => {
  if (e.target.closest('[data-ct-cutopen]')) { ctCutOpen = true; ctCutDraft = ''; renderHome(); return; }
  if (e.target.closest('[data-ct-cutopen2]')) { ctCutOpen = true; ctCutDraft = CT && CT.matchFrom ? new Date(CT.matchFrom).toLocaleDateString('sv') : ''; if (!hmGo('ct')) toast('Aucune position à rapprocher en ce moment : rien à modifier.'); return; }
  if (e.target.closest('[data-ct-cutx]')) { ctCutOpen = false; renderHome(); return; }
  if (e.target.closest('[data-ct-cutgo]')) {
    const k = ctCutDraft || ctCutDefault(), before = ctPending().length;
    await ctSave({ matchFrom: new Date(ctDayStart(k)).toISOString() });
    ctCutOpen = false; ctCutDraft = ''; renderAll(); ctRender();
    const d = ctPending().length - before;
    toast(`📦 Suivi à partir du ${new Date(ctDayStart(k)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} : ${d < 0 ? `${-d} position${d < -1 ? 's' : ''} d’avant l’appli laissée${d < -1 ? 's' : ''} de côté` : d > 0 ? `${d} position${d > 1 ? 's' : ''} réaffichée${d > 1 ? 's' : ''}` : 'rien ne change'}. Modifiable dans Réglages → cTrader.`);
  }
});
/* ligne « état à gauche, touche pour vérifier à droite » (À relier, En cours) */
const ctNowRow = txt => `<div class="ctl-h${ctBusy ? ' busy' : ''}"><small>${ctBusy ? 'Vérification…' : txt}</small><button type="button" class="ct-now" data-ct-sync aria-label="Vérifier maintenant chez cTrader"${ctBusy ? ' disabled' : ''}>🔄</button></div>`;
function ctLaneHtml() {
  const P = ctPending().filter(p => p.closed), oldest = P.length ? P[P.length - 1].openTs : 0;
  return ctNowRow(CT && CT.lastSync ? 'Synchro ' + esc(ago(CT.lastSync)) : '')
    + (ctCutOpen ? ctCutHtml() : P.length && Date.now() - oldest > 864e5 ? `<button type="button" class="ctcut-b" data-ct-cutopen>📦 Certaines datent d’avant l’appli ? <b>Choisir le début de mon suivi ›</b></button>` : '')
    + P.slice(0, 5).map(ctCardHtml).join('') + (P.length > 5 ? `<p class="hint" style="margin:6px 2px 0">+ ${plur(P.length - 5, 'autre')} ensuite, de la plus récente à la plus ancienne.</p>` : '');
}
async function ctInit() {
  await ctLoad(); cuShow(); ctRender(); cvDrLoad().then(phSync, phSync); if (typeof opPeek === 'function') opPeek();
  /* la connexion cTrader se charge en parallèle du premier affichage : on redessine TOUT une fois qu'elle est là (sinon un écran peut te croire déconnecté) */
  if (ctReady()) { renderAll(); if (!$('tDetail').classList.contains('hide') && $('tDetail').dataset.tid) showT($('tDetail').dataset.tid); if (!CT.lastSync || Date.now() - toTs(CT.lastSync) > 5 * 6e4) ctSync(false); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && ctReady() && !ctBusy && Date.now() - toTs(CT.lastSync || 0) > 5 * 6e4) ctSync(false); });
