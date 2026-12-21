/* ==========================================================================
   DROIT D'EXPOSITION : il se gagne lentement (20 trades propres, espérance positive),
   il se perd vite (une faute grave = un palier de moins). Calculé sur les faits, jamais sur tes déclarations.
   La qualité du trade peut seulement réduire la mise, jamais l'augmenter.
   ========================================================================== */
var EXPO_T = [0.10, 0.125, 0.15, 0.20, 0.25, 0.30, 0.40, 0.50], EXPO_N = 20, EXPO_LATE = 48 * 36e5, _expoC = null;
function expoLadder() {
  const base = num(settings.acctBase); if (!(base > 0)) return null;
  const start = toTs(settings.expoStart) || Date.now();
  const L = trades.filter(t => isClosed(t) && execTsOf(t) >= start).sort((a, b) => execTsOf(a) - execTsOf(b));
  const key = start + '|' + L.map(t => t.id + (t.updated || '')).join(',');
  if (_expoC && _expoC.key === key) return _expoC.v;
  let lvl = 0, rs = []; const hist = [];
  for (const t of L) {
    const P = processScore(t), e = 100 * (riskAtEntry(t) || 0) / base, right = EXPO_T[lvl];
    const why = stopWidened(t) ? 'stop éloigné' : addViolation(t) ? 'renfort hors règle' : (t.execBreach || []).length ? 'tes limites dépassées à l’entrée' : !P.items[2][1] ? 'lot plus gros que prévu' : e > 0 && e <= 3 && e > right * 1.1 ? 'exposition au-dessus de ton droit' : '';
    if (why) { hist.push({ at: execTsOf(t), from: lvl, to: Math.max(0, lvl - 1), why, id: t.id }); lvl = Math.max(0, lvl - 1); rs = []; continue; }
    /* bilan pas fait : 48 h de délai, puis le trade compte comme non propre (sinon il suffirait de ne jamais faire le bilan d'un mauvais trade) */
    if (P.pending) { const late = Date.now() - closedTs(t) > EXPO_LATE; if (late) { if (rs.length) hist.push({ at: closedTs(t) + EXPO_LATE, from: lvl, to: lvl, why: 'bilan non fait sous 48 h', id: t.id }); rs = []; } continue; }
    if (P.n === 5) {
      const r = rReal(t); rs.push(Number.isFinite(r) ? r : 0); if (rs.length > EXPO_N) rs.shift();
      const avg = rs.reduce((a, b) => a + b, 0) / rs.length;
      const waiting = L.some(x => x !== t && execTsOf(x) < execTsOf(t) && processScore(x).pending && Date.now() - closedTs(x) <= EXPO_LATE); /* passé 48 h, il a déjà remis le compteur à zéro : il ne bloque plus */
      if (rs.length >= EXPO_N && avg > 0 && !waiting && lvl < EXPO_T.length - 1) { hist.push({ at: execTsOf(t), from: lvl, to: lvl + 1, why: `${EXPO_N} trades propres d’affilée, ${rR(avg)} par trade`, id: t.id }); lvl++; rs = []; }
    } else rs = [];
  }
  const pct = EXPO_T[lvl], avg = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : null;
  const pend = L.filter(t => processScore(t).pending && Date.now() - closedTs(t) <= EXPO_LATE).map(t => ({ id: t.id, left: Math.max(1, Math.ceil((closedTs(t) + EXPO_LATE - Date.now()) / 36e5)) }));
  const v = { lvl, pct, eur: Math.round(pct * base) / 100, next: EXPO_T[lvl + 1] || null, streak: rs.length, avg, hist, start, base, pend };
  _expoC = { key, v }; return v;
}
/* pour une position précise : la qualité ne peut que diminuer le droit */
function expoForCandidate(c) {
  const X = expoLadder(); if (!X) return null;
  let f = 1; const why = []; const fc = fxCalc(c.tFx, false);
  if (fc && fc.done) { if (fc.pr === 'casino') { f = 0; why.push('faits du graphique : casino'); } else if (fc.pr === 'low') { f = 0.5; why.push('faits du graphique faibles'); } }
  const sk = sitsNow(c).filter(k => ['loss', 'gage', 'pol', 'offplan', 'late', 'gains'].includes(k));
  if (sk.length) { f = Math.min(f, 0.5); why.push(SIT_DEF[sk[0]][1].toLowerCase()); }
  const cap = riskCapNoExpo(), eur = X.eur * f;
  return { ...X, f, why, eurT: Math.round((cap > 0 ? Math.min(cap, eur) : eur) * 100) / 100, capped: cap > 0 && cap < eur };
}
const fpct = v => { const t = Number(v).toFixed(3).replace(/0$/, ''); return t.replace('.', ',') + ' %'; };
function expoLadderHtml(X, big) {
  return `<div class="exl">${EXPO_T.map((p, i) => `<span class="${i < X.lvl ? 'done' : i === X.lvl ? 'cur' : ''}">${fpct(p)}</span>`).join('')}</div>`;
}
function expoRulesHtml() {
  const X = expoLadder();
  return `<div class="sitg-card exi" role="dialog" aria-modal="true">
    <div class="exi-h"><b>🎚 Ton droit d’exposition · les règles</b><button type="button" class="ghost small-btn" data-exi-close aria-label="Fermer">✕</button></div>
    ${X ? `<div class="exi-now">Aujourd’hui : <b>${fpct(X.pct)} · ${Math.round(X.eur)} € par trade</b> · ${X.streak}/${EXPO_N} trades propres</div>${expoLadderHtml(X)}` : ''}
    <h4>✅ Un trade « propre » respecte ces 5 règles</h4>
    <ol class="exi-l"><li><b>Préparé avant l’entrée</b>, fiche remplie dans Préparer avant de cliquer, sans dépasser tes limites. Un trade saisi après coup dans Exécutée ne compte jamais.</li>
      <li><b>Stop jamais éloigné.</b> Le rapprocher est permis. L’éloigner une seule fois casse la règle, même si tu le remets ensuite.</li>
      <li><b>Lot ≤ lot prévu</b> à la première entrée.</li>
      <li><b>Renforts conformes</b> : pas de moyenne à la baisse, pas de surexposition.</li>
      <li><b>Plan respecté</b> : ta réponse au bilan. Si elle est fausse, le droit l’est aussi.</li></ol>
    <p class="exi-n">Le résultat ne compte pas pour être « propre » : une perte propre compte, un gros gain hors règles ne compte pas.</p>
    <h4>🧩 Cas concrets</h4>
    <div class="exi-c"><div class="ok"><b>🔒 Break even</b>Stop rapproché : autorisé. Le trade reste propre (0 R dans la moyenne).</div>
      <div class="ok"><b>✂️ Gains partiels</b>Autorisés s’ils suivent ton plan.</div>
      <div class="warn"><b>✋ TP coupé à la main</b>Selon ton plan : « plan respecté », le trade compte. Par peur alors que ton plan disait d’attendre : « non », compteur à zéro.</div>
      <div class="ok"><b>🛑 Perte au stop</b>Perte propre : elle compte.</div>
      <div class="warn"><b>⏳ Bilan pas fait</b>Tu as 48 h. Pendant ce délai, le trade est en attente et bloque la montée de palier. Passé 48 h, il compte comme non propre : compteur à zéro.</div>
      <div class="bad"><b>🎲 Gain hors règles</b>Ne compte pas, et remet le compteur à zéro.</div></div>
    <h4>⬆️ Monter d’un palier</h4><p>${EXPO_N} trades propres <b>d’affilée</b> et un résultat moyen <b>positif</b> sur ces ${EXPO_N}. Sinon, l’app regarde tes ${EXPO_N} derniers trades propres jusqu’à ce que la moyenne devienne positive.</p>
    <h4>↺ Compteur remis à zéro</h4><p>Trade non préparé (saisi après coup), plan non respecté, ou bilan pas fait sous 48 h.</p>
    <h4>⬇️ Descendre d’un palier, tout de suite</h4><p>Stop éloigné · lot plus gros que prévu · renfort hors règle · limites dépassées à l’entrée · exposition au-dessus de ton droit.</p>
    <h4>✂️ Pour un trade précis, la qualité ne peut que réduire</h4><p>Faits du graphique faibles ou situation à risque (après une perte, hors plan, pollution, heure inhabituelle, phase de gains) : <b>moitié</b> du droit. Faits « casino » : <b>aucun</b> droit. Jamais plus que ton palier.</p>
    <h4>🚫 Ce qui ne fait jamais monter</h4><p>Les faits du graphique, ta lecture, ta note de décision, ton état. Sinon, il suffirait de bien déclarer pour monter.</p>
    <p class="exi-n">Paliers : ${EXPO_T.map(fpct).join(' · ')} du capital de départ. Ton plafond des Réglages reste prioritaire : c’est toujours le plus bas des deux qui s’applique. Tout est recalculé depuis tes trades, à partir du ${X ? esc(new Date(X.start).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })) : 'premier jour'}.</p>
  </div>`;
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-exi]')) { e.stopPropagation(); const el = document.createElement('div'); el.className = 'sitg'; el.innerHTML = expoRulesHtml(); document.body.appendChild(el); el.addEventListener('click', ev => { if (ev.target === el || ev.target.closest('[data-exi-close]')) el.remove(); }); return; }
});
function expoEvoHtml() {
  const X = expoLadder(); if (!X) return '';
  const H = X.hist.slice(-6).reverse();
  return `<div class="esub">🎚 Ton droit d’exposition <button type="button" class="exi-b" data-exi style="margin-left:auto">ⓘ Les règles</button></div>
    <div class="exc" style="margin-bottom:6px"><div class="exc-top"><span class="exc-i">🎚</span><div><small>Palier actuel · depuis le ${esc(new Date(X.start).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }))}</small><b>${fpct(X.pct)} <i>· ${Math.round(X.eur)} € par trade</i></b></div></div>
    ${expoLadderHtml(X)}
    ${X.next ? `<div class="exc-p"><div class="sh-bar"><i class="ok" style="width:${Math.round(100 * X.streak / EXPO_N)}%"></i></div><span>${X.streak}/${EXPO_N} trades propres d’affilée${X.avg !== null ? ` · ${rR(X.avg)} par trade` : ''}</span></div>` : ''}</div>
    <div class="exr"><div><b>⬆️ Pour monter</b><span>${EXPO_N} trades d’affilée dans toutes tes règles (préparée, stop tenu, lot respecté, renforts conformes, plan respecté), avec une espérance positive.</span></div>
    <div><b>⬇️ Pour descendre</b><span>Une seule faute grave : stop éloigné, lot plus gros que prévu, renfort hors règle, ou exposition au-dessus de ton droit. Un trade simplement hors règles, ou un bilan pas fait sous 48 h, remet le compteur à zéro.</span></div>
    <div><b>✂️ Pour chaque trade</b><span>Faits du graphique faibles ou situation à risque : moitié du droit. Faits « casino » : pas de droit. Jamais plus que le palier.</span></div></div>
    ${H.length ? `<div class="xs-prs" style="margin-top:6px">${H.map(h => `<div class="exh ${h.to > h.from ? 'ok' : 'bad'}"><span>${esc(new Date(h.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}</span><b>${h.to > h.from ? '⬆️ ' + fpct(EXPO_T[h.to]) : h.to < h.from ? '⬇️ ' + fpct(EXPO_T[h.to]) : '↺ compteur à zéro'}</b><small>${esc(h.why)}</small></div>`).join('')}</div>` : ''}`;
}

/* ---------- Accueil : la carte « Ta séance » ---------- */
function seanceHtml() {
  const d = dayStats(), mp = dayMaxPos(), per = riskCap(), stop = dayStopLine(), used = dayLoss(d), real = Math.max(0, -d.pnl), X = expoLadder();
  const k = todayKey(), synced = !!(settings.syncLog || {})[k];
  const dateL = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const dots = mp ? `<span class="sx-dots">${Array.from({ length: Math.max(mp, d.n) }, (_, i) => `<i class="${i < d.n ? (i >= mp ? 'over' : 'on') : ''}"></i>`).join('')}</span>` : '';
  const pct = stop ? Math.min(100, Math.round(100 * used / stop)) : 0, reached = stop && used >= stop - 0.5;
  const todayCl = trades.filter(t => isClosed(t) && dayOf(closedTs(t)) === dayOf(Date.now())), sc = todayCl.filter(t => !processScore(t).pending), ok = sc.filter(t => processScore(t).n === 5).length;
  const disc = [sc.length ? `<span class="sx-c ${ok === sc.length ? 'ok' : 'bad'}">${ok === sc.length ? '✓' : '✗'} ${ok} sur ${sc.length} dans les règles</span>` : todayCl.length && !(X && X.pend.length) ? `<span class="sx-c">⏳ ${todayCl.length} bilan${todayCl.length > 1 ? 's' : ''} à faire</span>` : '',
    d.moved ? `<span class="sx-c bad">🛑 ${d.moved} stop${d.moved > 1 ? 's' : ''} éloigné${d.moved > 1 ? 's' : ''}</span>` : '', d.over ? `<span class="sx-c bad">⚖️ ${d.over} lot${d.over > 1 ? 's' : ''} > plan</span>` : ''].filter(Boolean);
  const days = [...new Set(trades.filter(t => isExec(t) && execTsOf(t) >= Date.now() - 30 * 864e5).map(t => dayOf(execTsOf(t))))], conf = days.filter(x => (settings.syncLog || {})[x]).length;
  return `<div class="sx">
    <div class="sx-h"><b>📅 Ta séance</b><span>${esc(dateL)}</span></div>
    <div data-dplan>${dayPlanHtml()}</div>
    ${(() => { /* TON CADRE DU JOUR : risque par trade → ligne d'arrêt, exprimée en stops pleins. Un seul raisonnement à lire. */
      const L0 = cfg0('loss'), R0 = cfg0('riskDef'), cut = dayLossCut(), byPos = stop && mp > 0 && per > 0 && mp * per <= dayLossLim() + 0.5;
      const nStops = stop && per > 0 ? Math.floor((stop + 0.5) / per) : 0, lost = per > 0 ? Math.min(nStops, Math.floor((real + 0.5) / per)) : 0, inPlay = per > 0 ? Math.max(0, Math.min(nStops, Math.ceil((used - 0.5) / per)) - lost) : 0; /* rouge = perdu, orange = encore en jeu */
      const left = Math.max(0, stop - used), leftStops = per > 0 ? Math.floor((left + 0.5) / per) : 0;
      const tileR = `<div class="sx-t"><small>Par trade</small><b>${per ? Math.round(per) + ' €' : '—'}</b>${X ? `<button type="button" class="sx-n linkbtn" data-exi style="margin:0;padding:0;min-height:0">🎚 ton droit ${fpct(X.pct)} ⓘ</button>` : per ? '<span class="sx-n">ton risque max</span>' : '<span class="sx-n">fixe-le dans Réglages</span>'}</div>`;
      const tileS = stop ? `<div class="sx-t sx-t-stop ${reached ? 'bad' : pct >= 70 ? 'warn' : ''}"><small>Ligne d’arrêt</small><b>−${Math.round(stop)} €</b>${nStops >= 1 && nStops <= 10 ? `<span class="sx-dots sx-sdots" title="stops pleins">${Array.from({ length: nStops }, (_, i) => `<i class="${i < lost ? 'over' : i < lost + inPlay ? 'play' : ''}"></i>`).join('')}</span><span class="sx-n sx-n2">${byPos ? `${mp} position${mp > 1 ? 's' : ''} × ${Math.round(per)} €` : `= ${nStops} stop${nStops > 1 ? 's' : ''} plein${nStops > 1 ? 's' : ''}`}</span>` : `<span class="sx-n sx-n2">${esc(dayStopSrc())}</span>`}</div>` : `<div class="sx-t"><small>Ligne d’arrêt</small><b>—</b><span class="sx-n">fixe ta perte max dans Réglages</span></div>`;
      const why = stop && !byPos && cut < 1 && L0 > 0 && R0 > 0 ? `<p class="sx-why">Ta règle : <b>${String(+(L0 / R0).toFixed(2)).replace('.', ',')} stops par jour</b> (${Math.round(L0)} € ÷ ${Math.round(R0)} €). Aujourd’hui ton risque est à ${Math.round(per)} €, donc ${String(+(L0 / R0).toFixed(2)).replace('.', ',')} × ${Math.round(per)} € = <b>${Math.round(dayLossLim())} €</b>.</p>` : '';
      const status = reached ? '<b class="tc-bad">Atteinte : la séance s’arrête ici.</b>'
        : used > 0 ? `${real > 0.5 ? `Perdu <b class="tc-bad">−${Math.round(real)} €</b>` : 'Aucune perte'}${d.exposed > 0 ? ` · <b class="tc-warn">${d.expEst ? '≈' : ''}${Math.round(d.exposed)} €</b> en jeu` : ''} · reste <b>${Math.round(left)} €</b>${per > 0 ? (leftStops ? ` = ${leftStops} stop${leftStops > 1 ? 's' : ''}` : ' : moins d’un stop plein') : ''}`
        : 'Rien d’engagé aujourd’hui.';
      const posL = mp ? `<span class="sx-pos">Positions <b class="${d.n >= mp ? 'tc-warn' : ''}">${d.n} sur ${mp}</b> ${dots}</span>` : `<span class="sx-pos">${plur(d.n, 'position')} aujourd’hui</span>`;
      return `<div class="sx-cad">
      <div class="sx-g">${tileR}${tileS}</div>
      ${why}
      ${stop ? `<div class="sx-bar"><i style="width:${pct}%"></i></div>` : ''}
      <div class="sx-st"><span>${status}</span>${posL}</div>
      ${stop ? '<small class="sx-foot">La ligne d’arrêt est ton pire cas, pas un budget à dépenser.</small>' : ''}
    </div>`; })()}
    ${X && X.next ? `<div class="sx-xp"><span>🎚 ${X.streak}/${EXPO_N} trades propres vers ${fpct(X.next)}</span><div class="sh-bar"><i class="ok" style="width:${Math.round(100 * X.streak / EXPO_N)}%"></i></div>${X.pend.length ? `<small class="tc-warn">⏳ ${X.pend.length} bilan${X.pend.length > 1 ? 's' : ''} à faire sous ${Math.min(...X.pend.map(p2 => p2.left))} h, sinon le compteur repart à zéro.</small>` : ''}</div>` : ''}
    <div class="sx-d">${disc.length ? disc.join('') : '<span class="sx-c ok">✓ Aucun écart aujourd’hui</span>'}</div>
    <details class="sx-tl"><summary id="hDayTlSum">🕘 Ma journée</summary><div id="hDayTl"></div></details>
    ${synced ? `<div class="sx-end ok"><span>🌙 <b>Séance close</b> · journal complet</span><button type="button" class="linkbtn" data-sync-undo style="margin:0">annuler</button></div>`
      : sxCheck ? sxCheckHtml() : `<button type="button" class="sx-end-b" data-sync-go>🌙 Clore ma séance<small>${typeof ctReady === 'function' && ctReady() ? 'Je vérifie cTrader : positions non saisies et positions ouvertes' : 'Toutes mes positions d’aujourd’hui sont saisies ici'}${d.n ? '' : ' (ou je n’ai pas tradé)'}</small></button>`}
    ${days.length ? `<p class="sx-cf">Journal confirmé complet ${conf} jour${conf > 1 ? 's' : ''} sur ${days.length} de trading (30 j) : c’est ce qui rend tes statistiques vraies.</p>` : ''}
  </div>`;
}
/* ---------- Clore ma séance : vérification cTrader EN DIRECT avant de clore ----------
   1. synchro immédiate avec cTrader (pas les données d'il y a 5 min)  2. deux contrôles visibles : positions du jour non saisies, positions encore ouvertes
   3. tout vert → séance close ; sinon la liste dit quoi faire, « clore quand même » reste possible mais signalé. */
var sxCheck = null; /* null | { busy } | { ct, ok, at, pend, open, err } */
function sxOpenList() {
  const app = trades.filter(t => isExec(t) && !isClosed(t)), ids = new Set(app.map(t => t.ct && t.ct.posId).filter(Boolean));
  const ctOpen = typeof ctReady === 'function' && ctReady() ? ctPositions().filter(p => !p.closed && !ids.has(p.id) && trades.some(t => t.ct && t.ct.posId === p.id)) : [];
  return { app, ctOpen, n: app.length + ctOpen.length + (typeof opAsk === 'function' ? opAsk().length : 0) }; /* ctOpen : ouverte chez cTrader alors que ta fiche la dit clôturée */
}
async function ctSyncNow(manual) {
  for (let i = 0; i < 60 && ctBusy; i++) await new Promise(r => setTimeout(r, 500)); /* une synchro tourne déjà (ouverture de l'app) : on attend qu'elle finisse */
  return ctSync(manual);
}
async function sxRunCheck() {
  const ct = typeof ctReady === 'function' && ctReady();
  sxCheck = { busy: true, ct }; renderHome();
  let ok = false;
  if (ct) { ok = await ctSyncNow(false); }
  const pend = ct ? ctTodayPending() : [], O = sxOpenList();
  sxCheck = { ct, ok, at: ct ? (ok ? new Date().toISOString() : CT.lastSync || '') : '', pend: pend.length, open: O.n, err: ct && !ok ? (!navigator.onLine ? 'pas de réseau' : CT.lastErr || 'pas de réponse') : '' };
  if (!sxCheck.pend && !sxCheck.open && (!ct || ok)) { sxCheck = null; await sxCloseNow(); return; }
  try { navigator.vibrate?.(sxCheck.pend || sxCheck.open ? [60, 40, 60] : 15); } catch (er) { }
  renderHome();
}
async function sxCloseNow(forced) {
  const L = { ...(settings.syncLog || {}) }; L[todayKey()] = new Date().toISOString();
  try { await patchSettings({ syncLog: L }); } catch (err) { toast('Erreur : ' + err.message, true); return; }
  sxCheck = null;
  toast(forced ? '🌙 Séance close, avec des points ouverts : tu les retrouves dans À traiter.' : '🌙 Séance close : journal complet, aucune position ouverte.', !!forced);
  renderHome();
}
function sxCheckHtml() {
  const c = sxCheck;
  if (c.busy) return `<div class="sx-chk"><div class="sx-chk-h">🌙 Avant de clore</div><div class="sx-row busy"><span class="sx-spin"></span><span>${c.ct ? 'Vérification avec cTrader…' : 'Vérification de tes fiches…'}</span></div></div>`;
  const tm = c.at ? new Date(c.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  const row = (good, okT, badT, btn, act) => `<div class="sx-row ${good ? 'ok' : 'bad'}"><b>${good ? '✓' : '✗'}</b><span>${good ? okT : badT}</span>${good ? '' : `<button type="button" class="small-btn" data-sx-go="${act}">${btn} ›</button>`}</div>`;
  return `<div class="sx-chk">
    <div class="sx-chk-h">🌙 Avant de clore</div>
    ${c.ct ? row(!c.pend, 'Toutes tes positions cTrader du jour sont saisies', `${plur(c.pend, 'position cTrader')} du jour pas encore ${c.pend > 1 ? 'enregistrées' : 'enregistrée'}`, 'Rapprocher', 'ct') : ''}
    ${row(!c.open, 'Aucune position ouverte', `${plur(c.open, 'position')} encore ${c.open > 1 ? 'ouvertes' : 'ouverte'}`, 'Gérer', 'live')}
    <p class="sx-chk-s ${c.err ? 'tc-warn' : ''}">${!c.ct ? 'cTrader non connecté : seules tes fiches sont vérifiées.' : c.err ? `⚠️ cTrader n’a pas répondu : ${esc(String(c.err).replace(/\.$/, ''))}. Vérifié sur les données de ${tm || '—'}.` : `Vérifié en direct avec cTrader à ${tm}.`}</p>
    <div class="sx-chk-b"><button type="button" class="ghost small-btn" data-sx-retry>🔄 Revérifier</button><button type="button" class="ghost small-btn tc-warn" data-sx-force>Clore quand même</button></div>
  </div>`;
}
document.addEventListener('click', async e => {
  const go2 = e.target.closest('[data-sx-go]');
  if (go2) { const k = go2.dataset.sxGo; go('home'); document.querySelector('[data-htab=todo]')?.click(); setTimeout(() => { const el = $('lane-' + k); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - (typeof kbTop === 'function' ? kbTop() : 120) - 8, behavior: 'smooth' }); }, 120); return; }
  if (e.target.closest('[data-sx-retry]')) { sxRunCheck(); return; }
  const f = e.target.closest('[data-sx-force]');
  if (f) { if (!armOnce(f)) { f.textContent = 'Touche encore pour clore'; return; } sxCloseNow(true); return; }
  const g = e.target.closest('[data-sync-go]'), u = e.target.closest('[data-sync-undo]'); if (!g && !u) return;
  if (g) { try { navigator.vibrate?.(10); } catch (er) { } sxRunCheck(); return; }
  const L = { ...(settings.syncLog || {}) }; delete L[todayKey()];
  try { await patchSettings({ syncLog: L }); } catch (err) { toast('Erreur : ' + err.message, true); return; }
  renderHome();
});
/* ---------- Gage fixé à froid : une règle cassée = cTrader bloqué 24 h dans Stay Focused (mode strict) ---------- */
var GAGE_T = { stop: 'Stop éloigné', adds: 'Renfort hors règle', loss: 'Limite de perte du jour dépassée' };
const gageCfg = () => settings.gage || {};
function gageTriggered(k = todayKey()) {
  if (!gageCfg().on || k !== todayKey()) return [];
  const d = dayStats(), out = [];
  if (gageCfg().stop && d.moved) out.push('stop');
  if (gageCfg().adds && d.addViol) out.push('adds');
  if (gageCfg().loss && dayStopLine() && Math.max(0, -d.pnl) >= dayStopLine()) out.push('loss');
  return out;
}
const gageActive = () => { const now = Date.now(); return Object.values(settings.gageLog || {}).find(g => toTs(g.at) <= now && now < toTs(g.until)) || null; };
function gageBannerHtml() {
  const G = gageActive(); if (!G) return '';
  return `<div class="sit-gage">🔒 <b>Gage en cours jusqu’à ${esc(new Date(G.until).toLocaleString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' }))}</b><span>Tu as bloqué cTrader 24 h. Rien à faire ici non plus : relis ta journée, puis éloigne-toi des graphiques.</span></div>`;
}
/* ---------- Plan du jour (WOOP) : écrit à froid avant la première fiche ; un trade hors plan devient une situation à risque ---------- */
var OBST = [['revenge', '📉 Vouloir me refaire après une perte', 'Si je perds, alors je ferme cTrader 30 minutes avant toute nouvelle fiche.'],
  ['gains', '🚀 Grossir après des gains', 'Si je viens de gagner, alors mon lot reste celui du plan, et une position de moins que prévu.'],
  ['stop', '↕ Toucher à mon stop', 'Si j’ai envie de bouger mon stop, alors je lâche la souris et je relis mon invalidation.'],
  ['bored', '😴 Trader par ennui', 'Si rien ne se présente, alors je ferme les graphiques : pas de setup, pas de trade.'],
  ['early', '⏩ Entrer avant le signal', 'Si le signal n’est pas là, alors je ne clique pas : le prix peut partir sans moi.']];
const dayPlan = (k = todayKey()) => (settings.dayPlans || {})[k] || null;
function knownInstr() { return [...new Set([...Object.keys(pvMap() || {}), ...trades.map(t => String(t.tInstrument || '').trim().toUpperCase()).filter(Boolean)])].slice(0, 8); }
var planEdit = false, planDraft = null, planOpen = false;
function dayPlanHtml() {
  const P = dayPlan();
  if (P && !planEdit && !planOpen) {
    const nT = trades.filter(t => isExec(t) && dayOf(execTsOf(t)) === todayKey()).length, full = nT >= P.maxPos;
    const O = OBST.find(o => o[0] === P.obst);
    return `<button type="button" class="dplan-line${full ? ' full' : ''}" data-plan-open><span class="dpl-i">🗓</span><span class="dpl-t"><b>${(P.instr || []).map(esc).join(' · ')}</b>${O ? `<small>${esc(O[1])}</small>` : ''}</span><span class="dpl-c">⌄</span></button>`;
  }
  if (P && !planEdit) {
    const O = OBST.find(o => o[0] === P.obst);
    return `<div class="dplan ok"><div class="dplan-h"><b>🗓 Plan du jour</b><span><button type="button" class="linkbtn" data-plan-edit style="margin:0 6px 0 0">modifier</button><button type="button" class="linkbtn" data-plan-close style="margin:0" aria-label="Replier">⌃</button></span></div>
      <div class="dplan-l">${(P.instr || []).map(i => `<span class="sit-chip">${esc(i)}</span>`).join('')}<span class="sit-chip">${P.maxPos} position${P.maxPos > 1 ? 's' : ''} max</span></div>
      ${O ? `<div class="dplan-o"><small>Mon obstacle du jour</small><b>${esc(O[1])}</b><span>→ ${esc(P.parade || O[2])}</span></div>` : ''}</div>`;
  }
  const d = planDraft || (planDraft = { instr: P ? [...P.instr] : [], maxPos: P ? P.maxPos : (cfg0('maxPos') || 2), obst: P ? P.obst : '', parade: P ? P.parade : '' });
  const ins = knownInstr(), mx = cfg0('maxPos') || 5;
  return `<div class="dplan"><div class="dplan-h"><b>🗓 Plan du jour · 20 s</b><small class="hint">avant ta première fiche</small></div>
    <small class="dplan-s">Ce que je trade aujourd’hui</small><div class="chips">${ins.map(i => `<button type="button" class="chip${d.instr.includes(i) ? ' on' : ''}" data-pl-i="${esc(i)}">${esc(i)}</button>`).join('') || '<span class="hint">Renseigne tes instruments dans Réglages.</span>'}</div>
    <small class="dplan-s">Positions maximum aujourd’hui</small><div class="seg dplan-n">${[1, 2, 3].map(n => `<button type="button" class="${d.maxPos === n ? 'on' : ''}" data-pl-n="${n}">${n}</button>`).join('')}<input type="number" inputmode="numeric" min="1" max="50" data-pl-nx class="${d.maxPos > 3 ? 'on' : ''}" value="${d.maxPos > 3 ? d.maxPos : ''}" placeholder="Autre" aria-label="Autre nombre de positions"></div>
    <small class="dplan-s">Mon obstacle le plus probable aujourd’hui</small><div class="chips">${OBST.map(o => `<button type="button" class="chip${d.obst === o[0] ? ' on' : ''}" data-pl-o="${o[0]}">${esc(o[1])}</button>`).join('')}</div>
    ${d.obst ? `<small class="dplan-s">Ma parade <span class="hint">(si… alors…)</span></small><textarea rows="2" data-pl-p>${esc(d.parade || (OBST.find(o => o[0] === d.obst) || [])[2] || '')}</textarea>` : ''}
    ${d.instr.length && d.obst ? '' : `<small class="dplan-miss">Il manque : ${[d.instr.length ? '' : 'un instrument', d.obst ? '' : 'un obstacle'].filter(Boolean).join(' et ')}</small>`}<button type="button" class="dplan-go${d.instr.length && d.obst ? '' : ' dim'}" data-pl-go>✅ Valider mon plan</button></div>`;
}
document.addEventListener('input', e => {
  const x = e.target.closest?.('[data-pl-nx]'); if (!x) return;
  const d = planDraft || (planDraft = { instr: [], maxPos: 0, obst: '', parade: '' }), v = Math.round(num(x.value));
  if (Number.isFinite(v) && v >= 1) { d.maxPos = v; x.classList.add('on'); x.closest('.dplan-n').querySelectorAll('[data-pl-n]').forEach(b => b.classList.toggle('on', +b.dataset.plN === v)); }
  else { x.classList.remove('on'); }
});
function renderDayPlan() { document.querySelectorAll('[data-dplan]').forEach(el => { if (el.contains(document.activeElement) && ['TEXTAREA', 'INPUT'].includes(document.activeElement.tagName)) return; el.innerHTML = dayPlanHtml(); }); }
document.addEventListener('click', async e => {
  const host = e.target.closest('[data-dplan]'); if (!host) return;
  if (e.target.closest('[data-plan-edit]')) { planEdit = true; planDraft = null; renderDayPlan(); return; }
  if (e.target.closest('[data-plan-open]')) { planOpen = true; renderDayPlan(); return; }
  if (e.target.closest('[data-plan-close]')) { planOpen = false; renderDayPlan(); return; }
  const d = planDraft || (planDraft = { instr: [], maxPos: cfg0('maxPos') || 2, obst: '', parade: '' });
  const pi = e.target.closest('[data-pl-i]'), pn = e.target.closest('[data-pl-n]'), po = e.target.closest('[data-pl-o]');
  const ta = host.querySelector('[data-pl-p]'); if (ta) d.parade = ta.value;
  if (pi) { const v = pi.dataset.plI; d.instr = d.instr.includes(v) ? d.instr.filter(x => x !== v) : [...d.instr, v]; renderDayPlan(); return; }
  if (pn) { d.maxPos = +pn.dataset.plN; renderDayPlan(); return; }
  if (e.target.closest('[data-pl-nx]')) return;
  if (po) { if (d.obst !== po.dataset.plO) { d.obst = po.dataset.plO; d.parade = ''; } renderDayPlan(); return; }
  if (e.target.closest('[data-pl-go]')) {
    const nx = host.querySelector('[data-pl-nx]'), nv = nx ? Math.round(num(nx.value)) : NaN; if (Number.isFinite(nv) && nv >= 1) d.maxPos = nv;
    if (!d.instr.length || !d.obst) {
      const miss = !d.instr.length ? host.querySelector('[data-pl-i]')?.parentElement : host.querySelector('[data-pl-o]')?.parentElement;
      toast(!d.instr.length ? 'Touche au moins un instrument (DJ, DAX…) pour valider ton plan.' : 'Choisis ton obstacle le plus probable pour valider ton plan.', true);
      if (miss) { miss.classList.remove('dplan-flash'); void miss.offsetWidth; miss.classList.add('dplan-flash'); miss.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      return;
    }
    if (!(d.maxPos >= 1)) { toast('Choisis ton nombre de positions maximum.', true); return; }
    const plan = { instr: d.instr, maxPos: d.maxPos, obst: d.obst, parade: (d.parade || (OBST.find(o => o[0] === d.obst) || [])[2] || '').trim(), at: new Date().toISOString() };
    try { await patchSettings({ dayPlans: { ...(settings.dayPlans || {}), [todayKey()]: plan } }); } catch (err) { toast('Erreur : ' + err.message, true); return; }
    planEdit = false; planDraft = null; planOpen = false; renderDayPlan(); renderStateCards?.(); updateHeaderBadge();
    toast('🗓 Plan du jour posé. Un trade en dehors passera par le sas.');
  }
});
/* ==========================================================================
   SITUATIONS À RISQUE : des faits, jamais une déclaration
   L'app repère seule les moments où tu dérapes d'habitude, se tait le reste du temps,
   et quand elle parle, elle t'oppose ton propre historique et tes propres mots.
   ========================================================================== */
var SIT_DEF = {
  overright: ['🎚', 'Au-dessus de ton droit d’exposition', 'tu risques plus que le palier gagné par ta discipline'],
  pol: ['🗑', 'Trade de pollution', 'tu l’as senti toi-même : il va te voler du temps et de la tranquillité'],
  gage: ['🔒', 'Gage en cours', 'tu t’es engagé à ne pas trader pendant 24 h'],
  offplan: ['🗓', 'Hors de ton plan du jour', 'instrument ou nombre de positions non prévu ce matin'],
  loss: ['📉', 'Juste après une perte', 'moins d’1 h après une perte ou un profit rendu'],
  gains: ['🚀', 'Après une série de gains', 'tes 2 dernières positions étaient gagnantes'],
  nth: ['🔢', '2ᵉ position du jour ou plus', 'tu as déjà pris position aujourd’hui'],
  noprep: ['⚡', 'Entrée sans fiche', 'aucune préparation écrite avant d’entrer'],
  rush: ['⏱', 'Fiche faite dans la foulée', 'moins de 3 min entre la fiche et l’entrée'],
  big: ['⚖️', 'Risque au-dessus de ton habitude', 'plus de 1,3 × ton risque médian'],
  late: ['🌙', 'Heure inhabituelle', 'en dehors de tes heures habituelles']
};
var SIT_ORDER = ['gage', 'overright', 'pol', 'loss', 'offplan', 'gains', 'noprep', 'big', 'nth', 'rush', 'late'];
var SIT_SHOCK = {
  overright: 'Ce droit, tu l’as gagné trade après trade. Le dépasser maintenant, c’est le perdre au prochain bilan.',
  pol: 'Tu l’as écrit toi-même : ce trade va occuper ta tête. Gagnant ou perdant, il te coûtera du temps de vie.',
  gage: 'Tu t’es toi-même interdit de trader jusqu’à la fin de ton gage. Ce trade-là, c’est exactement celui que tu voulais t’empêcher de prendre.',
  offplan: 'Ce matin, à froid, tu avais décidé autre chose. Qu’est-ce qui a changé : le marché, ou toi ?',
  loss: 'C’est le moment exact où le cerveau veut se refaire. Est-ce le marché qui t’appelle, ou ta perte ?',
  gains: 'C’est dans cette phase que tu augmentes l’exposition, bouges tes stops et multiplies les positions. Ton plan ne change pas parce que tu gagnes.',
  nth: 'Chaque position de plus dans la journée est plus souvent une envie qu’un setup.',
  noprep: 'Sans fiche, tu ne compares ton entrée à rien : c’est ton humeur qui décide.',
  rush: 'Une fiche remplie pour avoir le droit de cliquer, ce n’est pas une préparation.',
  big: 'Plus gros que d’habitude : un plan écrit, ou une conviction du moment ?',
  late: 'Tu trades à une heure où tu ne trades pas d’habitude : le setup est là, ou c’est l’ennui ?'
};
/* une question factuelle, plus dure à esquiver qu'un « comment te sens-tu » : [question, [valeur, libellé, mauvais ?]] */
var SIT_Q = {
  overright: ['Pourquoi ce trade mériterait-il plus que ce que ta discipline t’a donné ?', [['yes', 'Je réduis mon lot', 0], ['no', 'Je garde ce lot', 1]]],
  pol: ['Il va prendre de la place dans ta tête. Vaut-il ta soirée ?', [['yes', 'Oui, il la vaut', 0], ['no', 'Non, il ne la vaut pas', 1]]],
  gage: ['Ton gage court encore. Qu’est-ce qui justifie de le rompre ?', [['yes', 'Une urgence réelle', 0], ['no', 'Rien, j’ai juste envie', 1]]],
  offplan: ['Ce trade n’était pas dans ton plan du matin. Qu’est-ce qui a changé ?', [['yes', 'Le marché, objectivement', 0], ['no', 'Moi, pas le marché', 1]]],
  loss: ['Sans ta dernière perte, tu prendrais ce trade ?', [['yes', 'Oui, il était prévu', 0], ['no', 'Non, je veux me refaire', 1]]],
  gains: ['Ton lot est-il exactement celui de ton plan ?', [['yes', 'Oui, pas plus', 0], ['no', 'Non, je l’ai augmenté', 1]]],
  noprep: ['Ce niveau, tu l’avais noté avant d’ouvrir le graphique ?', [['yes', 'Oui, il était écrit', 0], ['no', 'Non, je l’ai vu en direct', 1]]],
  big: ['Ce risque plus gros vient d’un plan écrit ?', [['yes', 'Oui, écrit à froid', 0], ['no', 'Non, d’une envie', 1]]],
  nth: ['Ce trade, tu l’avais repéré avant ta première position du jour ?', [['yes', 'Oui', 0], ['no', 'Non, il est venu après', 1]]],
  rush: ['As-tu relu ton invalidation avant de cliquer ?', [['yes', 'Oui', 0], ['no', 'Non', 1]]],
  late: ['Le setup est là, ou tu t’ennuies ?', [['yes', 'Le setup est là', 0], ['no', 'Je m’ennuie un peu', 1]]]
};
const riskAtEntry = t => { const r = riskReal(t, { entry: t.tEntryFirst || t.tEntryActual, lot: t.tLotFirst || t.tLotActual, stop: stop0(t) || t.tStop }); return r !== null && r > 0 ? r : num(t.tRisk) || NaN; };
const isWinT = t => { const r = rReal(t); return Number.isFinite(r) ? r > 0.02 : Number(t.close?.pnl) > 0; };
const isLossT = t => { const r = rReal(t); return (Number.isFinite(r) ? r < -0.02 : Number(t.close?.pnl) < 0) || ['gave', 'lost'].includes(t.tSecure); };
/* situations au moment at ; o = { retro, risk, createdTs, excludeId } */
function sitsAt(at, o = {}) {
  const out = [], ex = o.excludeId;
  const closedB = trades.filter(t => t.id !== ex && isClosed(t) && closedTs(t) <= at).sort((a, b) => closedTs(b) - closedTs(a));
  if (o.pol) out.push('pol');
  if (o.now && o.risk > 0) { try { const X = expoLadder(); if (X && o.risk > X.eur * 1.05) out.push('overright'); } catch {} }
  if (closedB.some(t => at - closedTs(t) <= 60 * 6e4 && isLossT(t))) out.push('loss');
  { const G = Object.values(settings.gageLog || {}).find(g => toTs(g.at) <= at && at < toTs(g.until)); if (G) out.push('gage'); }
  { const P = dayPlan(dayOf(at)); if (P) { const ins = String(o.instr || '').trim().toUpperCase(), n = trades.filter(t => t.id !== ex && isExec(t) && execTsOf(t) < at && dayOf(execTsOf(t)) === dayOf(at)).length;
      if ((ins && P.instr.length && !P.instr.includes(ins)) || (o.instr !== undefined && n >= P.maxPos)) out.push('offplan'); } }
  { const L = closedB.filter(t => at - closedTs(t) <= 3 * 864e5).slice(0, 2); if (L.length === 2 && L.every(isWinT)) out.push('gains'); }
  if (o.retro) out.push('noprep');
  { const prev = trades.filter(t => t.id !== ex && isExec(t) && execTsOf(t) < at && execTsOf(t) >= at - 30 * 864e5).map(riskAtEntry).filter(v => v > 0).sort((a, b) => a - b);
    if (o.risk > 0 && prev.length >= 8) { const m = prev.length, med = m % 2 ? prev[(m - 1) / 2] : (prev[m / 2 - 1] + prev[m / 2]) / 2; if (o.risk > med * 1.3) out.push('big'); } }
  if (trades.some(t => t.id !== ex && isExec(t) && execTsOf(t) < at && dayOf(execTsOf(t)) === dayOf(at))) out.push('nth');
  if (!o.retro && o.createdTs && at - o.createdTs >= 0 && at - o.createdTs < 3 * 6e4) out.push('rush');
  { const hs = trades.filter(t => t.id !== ex && isExec(t) && execTsOf(t) < at).map(t => { const d = new Date(execTsOf(t)); return d.getHours() + d.getMinutes() / 60; }).sort((a, b) => a - b);
    if (hs.length >= 15) { const lo = hs[Math.floor(hs.length * 0.1)], hi = hs[Math.ceil(hs.length * 0.9) - 1], d = new Date(at), h = d.getHours() + d.getMinutes() / 60; if (h < lo - 0.5 || h > hi + 0.5) out.push('late'); } }
  return SIT_ORDER.filter(k => out.includes(k));
}
/* situations d'une position : figées à l'entrée si connues, sinon recalculées */
function sitsOfTrade(t) {
  if (!isExec(t)) return [];
  if (Array.isArray(t.sits)) return t.sits;
  return sitsAt(execTsOf(t), { retro: t.source === 'retro', risk: riskAtEntry(t), createdTs: t.source === 'retro' ? 0 : toTs(t.created), excludeId: t.id, instr: t.tInstrument || '' });
}
/* maintenant, pour une position sur le point d'être prise (c = position candidate) */
function sitsNow(c = {}) {
  const lot = num(c.tLotActual || c.tLotPlan), risk = riskReal({ ...c, tLotActual: c.tLotActual || c.tLotPlan, tEntryActual: c.tEntryActual || c.tEntryPlan }) || num(c.tRisk) || 0;
  return sitsAt(Date.now(), { retro: !!c.retro, risk, createdTs: c.forEntry ? (c.created ? toTs(c.created) : (window.__prepOpenedAt || 0)) : 0, excludeId: c.id, instr: c.forEntry || c.tInstrument ? (c.tInstrument || '') : undefined, pol: fxPolN(c.tFx) > 0, now: true });
}
/* ton passé dans cette situation (au moins 5 positions) */
function sitMirror(k) {
  const done = trades.filter(t => isClosed(t) && !processScore(t).pending);
  const In = done.filter(t => sitsOfTrade(t).includes(k)), Out = done.filter(t => !sitsOfTrade(t).includes(k));
  if (In.length < 5) return null;
  const avg = L => { const r = L.map(rReal).filter(Number.isFinite); return r.length ? r.reduce((a, b) => a + b, 0) / r.length : NaN; };
  const bad = In.filter(t => processScore(t).n < 5).length, a1 = avg(In), a0 = avg(Out);
  return { n: In.length, bad, badPct: Math.round(100 * bad / In.length), r: a1, r0: a0, badPct0: Out.length ? Math.round(100 * Out.filter(t => processScore(t).n < 5).length / Out.length) : NaN };
}
/* ce que la situation t'a coûté sur 30 jours, en R (et en trades gagnants moyens effacés) */
function sitCostTxt(k) {
  const since = Date.now() - 30 * 864e5, L = trades.filter(t => isClosed(t) && closedTs(t) >= since && sitsOfTrade(t).includes(k)).map(rReal).filter(Number.isFinite);
  const sum = L.reduce((a, b) => a + b, 0); if (L.length < 2 || sum > -0.5) return '';
  const W = trades.filter(t => isClosed(t)).map(rReal).filter(r => Number.isFinite(r) && r > 0.02), avgW = W.length ? W.reduce((a, b) => a + b, 0) / W.length : 0;
  return ` Ces 30 derniers jours, cette situation t’a coûté <b>${rR(sum)}</b>${avgW > 0 ? ` : l’équivalent de <b>${Math.max(1, Math.round(-sum / avgW))} trade${Math.round(-sum / avgW) > 1 ? 's' : ''} gagnant${Math.round(-sum / avgW) > 1 ? 's' : ''}</b> effacé${Math.round(-sum / avgW) > 1 ? 's' : ''}` : ''}.`;
}
function sitMirrorTxt(k) {
  const m = sitMirror(k); if (!m) return sitCostTxt(k).trim();
  return `Sur tes <b>${m.n}</b> positions dans cette situation : <b>${m.bad} hors règles</b> (${m.badPct} %${Number.isFinite(m.badPct0) ? ` contre ${m.badPct0} % sinon` : ''})${Number.isFinite(m.r) ? ` · <b>${rR(m.r)}</b> en moyenne${Number.isFinite(m.r0) ? ` contre ${rR(m.r0)} sinon` : ''}` : ''}.${sitCostTxt(k)}`;
}
/* tes propres mots : la leçon écrite la plus récente prise dans la même situation (sinon après un écart) */
function sitLesson(keys) {
  const L = trades.filter(t => isClosed(t) && String(t.close?.lesson || '').trim()).sort((a, b) => closedTs(b) - closedTs(a));
  const t = L.find(x => sitsOfTrade(x).some(k => keys.includes(k))) || L.find(x => processScore(x).n < 5);
  return t ? { txt: String(t.close.lesson).trim(), when: new Date(closedTs(t)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) } : null;
}
/* bloc « ton passé » : situations, chiffres, ta leçon */
function sitBlockHtml(keys, opts = {}) {
  if (!keys.length) return '';
  const lines = keys.slice(0, 2).map(k => { const m = sitMirrorTxt(k); return `<div class="sit-line"><b>${SIT_DEF[k][0]} ${esc(SIT_DEF[k][1])}</b><span>${m || esc(SIT_SHOCK[k])}</span></div>`; }).join('');
  const les = opts.lesson === false ? null : sitLesson(keys), P = dayPlan(), O = P && OBST.find(o => o[0] === P.obst), nm = String(settings.firstName || '').trim();
  return `<div class="sit-box ${keys.length >= 2 ? 'bad' : 'warn'}"><div class="sit-h">⚠️ ${keys.length > 1 ? keys.length + ' situations à risque' : 'Situation à risque'}</div>${opts.ask ? `<div class="sit-ask">${nm ? `Qu’est-ce que <b>${esc(nm)}</b> devrait faire, là ?` : 'Que dirais-tu à un ami, à ta place, là ?'}</div>` : ''}${lines}${O ? `<div class="sit-line"><b>🗓 Ton obstacle du jour, écrit ce matin</b><span>${esc(O[1].replace(/^\S+\s/, ''))} → <i>${esc(P.parade || O[2])}</i></span></div>` : ''}${les ? `<blockquote class="sit-quote">« ${esc(les.txt)} »<small>ta leçon du ${esc(les.when)}</small></blockquote>` : ''}</div>`;
}
/* phase de gains : ton schéma à toi */
function gainsPhase() { return sitsAt(Date.now(), {}).includes('gains'); }
function gainsBannerHtml() {
  if (!gainsPhase()) return '';
  const mp = dayMaxPos();
  return `<div class="sit-gains">🚀 <b>Phase de gains : c’est là que tu dérapes d’habitude.</b><span>Lot du plan, pas plus${mp ? ` · ${mp} position${mp > 1 ? 's' : ''} max aujourd’hui` : ''} · stops qui ne s’éloignent jamais.</span></div>`;
}
/* une position classée « pas prise » pour cause de situation à risque (compte comme patience) */
async function skipTrade(t0, reason, note = '') {
  const nowIso = new Date().toISOString();
  const rec = { ...t0, skip: { reason, note, at: nowIso }, events: [...(t0.events || []), { date: nowIso, label: 'Pas prise · ' + (SKIP_R.find(r => r[0] === reason) || ['', reason])[1] }], updated: nowIso };
  await dbPut('trades', rec);
  trades = trades.filter(x => x.id !== t0.id); skipped.push(rec);
  renderAll();
}
/* Sas de situation, au moment d'entrer (jamais pour une entrée déjà faite : la réalité ne se bloque pas).
   1 situation = 30 s ; 2 ou plus, ou une réponse qui avoue = 30 s + une phrase. « Je ne la prends pas » est le gros bouton.
   Résout 'go', 'skip' ou 'cancel'. */
function sitGate(c) {
  const keys = sitsNow({ ...c, forEntry: true });
  if (!keys.length) return Promise.resolve({ v: 'go', keys, q: null });
  return new Promise(res => {
    const k0 = keys[0], Q = SIT_Q[k0];
    const el = document.createElement('div'); el.className = 'sitg';
    el.innerHTML = `<div class="sitg-card" role="dialog" aria-modal="true">
      ${sitBlockHtml(keys, { ask: true })}
      ${gainsPhase() && keys.includes('gains') && num(c.tLotActual) > num(c.tLotPlan) ? '<div class="cf-ch bad">Lot au-dessus de ton plan, en pleine phase de gains : c’est exactement ton schéma.</div>' : ''}
      ${Q ? `<div class="sitg-q"><b>${esc(Q[0])}</b><div class="seg">${Q[1].map(([v, l]) => `<button type="button" data-sq="${v}">${esc(l)}</button>`).join('')}</div></div>` : ''}
      <div class="sitg-why hide"><label>Écris en une phrase pourquoi ce trade est dans ton plan</label><textarea rows="2" data-sw placeholder="Le niveau, le signal, l’invalidation… pas ton envie."></textarea></div>
      <button type="button" class="sitg-no" data-sg="skip">🚫 Je ne la prends pas</button>
      <button type="button" class="sitg-later" data-sg="later">⏳ Je reviens dans 10 min</button>
      <button type="button" class="sitg-go" data-sg="go" disabled>Je prends quand même <span data-cd></span></button>
      <button type="button" class="linkbtn sitg-x" data-sg="cancel">Revenir à ma fiche</button>
    </div>`;
    document.body.appendChild(el);
    const LT = settings.laterT, lLeft = LT && LT.id === (c.id || '__new') ? Math.ceil((toTs(LT.until) - Date.now()) / 1000) : 0;
    let left = Math.max(30, lLeft), ans = null, done = false;
    const level = () => keys.length + (ans && Q && Q[1].find(x => x[0] === ans)?.[2] ? 1 : 0);
    const upd = () => {
      const need = level() >= 2, why = el.querySelector('[data-sw]').value.trim();
      el.querySelector('.sitg-why').classList.toggle('hide', !need);
      const ok = left <= 0 && (!Q || ans) && (!need || why.length >= 15);
      const g = el.querySelector('[data-sg=go]'); g.disabled = !ok;
      el.querySelector('[data-cd]').textContent = left > 0 ? `· ${left} s` : Q && !ans ? '· réponds d’abord' : need && why.length < 15 ? '· une phrase' : '';
    };
    const tm = setInterval(() => { left--; upd(); if (left <= 0) clearInterval(tm); }, 1000);
    const finish = v => { if (done) return; done = true; clearInterval(tm); el.remove();
      if (v === 'later') { patchSettings({ laterT: { id: c.id || '__new', instr: c.tInstrument || '', until: new Date(Date.now() + 10 * 6e4).toISOString() } }).then(() => { renderHome(); updateHeaderBadge(); }); toast('⏳ Ta fiche t’attend. Dans 10 min, relis-la : si elle tient toujours, elle tiendra aussi à froid.'); }
      res({ v, keys, q: Q && ans ? { k: k0, a: ans, bad: !!Q[1].find(x => x[0] === ans)?.[2] } : null, why: el.querySelector('[data-sw]').value.trim() }); };
    el.addEventListener('input', upd);
    el.addEventListener('click', e => {
      const q = e.target.closest('[data-sq]'); if (q) { ans = q.dataset.sq; el.querySelectorAll('[data-sq]').forEach(b => b.classList.toggle('on', b === q)); upd(); return; }
      const b = e.target.closest('[data-sg]'); if (b && !b.disabled) finish(b.dataset.sg);
    });
    upd();
  });
}
/* ce que la position garde de ce moment */
function sitPatch(g, nowIso) {
  const ev = g.keys.length ? [{ date: nowIso, label: 'Situation à risque : ' + g.keys.map(k => SIT_DEF[k][1].toLowerCase()).join(', ') + (g.q ? ` · « ${SIT_Q[g.q.k][0]} » ${SIT_Q[g.q.k][1].find(x => x[0] === g.q.a)?.[1] || ''}` : '') + (g.why ? ` · « ${g.why} »` : '') }] : [];
  return { sits: g.keys, ...(g.q ? { sitQ: g.q } : {}), ev };
}
/* la fiche mise de côté 10 min : visible sur l'accueil, puis « c'est l'heure » */
function laterHtml() {
  const L = settings.laterT; if (!L) return '';
  const left = Math.ceil((toTs(L.until) - Date.now()) / 6e4), t = trades.find(x => x.id === L.id);
  if (left < -120 || (L.id !== '__new' && (!t || isExec(t)))) return '';
  return left > 0 ? `<div class="sit-later">⏳ <b>Pause de 10 min${L.instr ? ' · ' + esc(L.instr) : ''}</b><span>Ta fiche t’attend encore ${left} min. Laisse retomber l’envie.</span></div>`
    : `<div class="sit-later ready">⏰ <b>C’est l’heure${L.instr ? ' · ' + esc(L.instr) : ''}</b><span>Relis ta fiche à froid : si elle tient toujours, elle tiendra aussi demain.</span><button type="button" class="small-btn" data-later-open>Rouvrir ma fiche</button><button type="button" class="ghost small-btn" data-later-drop>Je laisse tomber</button></div>`;
}
document.addEventListener('click', async e => {
  if (e.target.closest('[data-later-open]')) { const L = settings.laterT, t = L && trades.find(x => x.id === L.id); if (t) editT(t); else { go('prepare'); setPrepTab('pos'); } return; }
  if (e.target.closest('[data-later-drop]')) { const L = settings.laterT, t = L && trades.find(x => x.id === L.id); try { if (t && !isExec(t)) await skipTrade(t, 'risk'); await patchSettings({ laterT: null }); } catch (err) { toast('Erreur : ' + err.message, true); return; } toast('🧘 Laissée de côté : ça compte comme une bonne décision.'); renderHome(); }
});
/* Exécutée : le sas « es-tu déjà dans le marché ? » montre ton passé quand la situation est à risque */
function sitSasHtml() { const k = sitsAt(Date.now(), { retro: true }).filter(x => x !== 'noprep'); return sitPanelHtml(k.length ? ['noprep', ...k] : []); }
/* Évolution : tes situations à risque, chiffrées sur 100 % de tes positions */
function sitStatsHtml() {
  const done = trades.filter(t => isClosed(t) && !processScore(t).pending); if (done.length < 5) return '';
  const rows = SIT_ORDER.map(k => ({ k, m: (() => { const In = done.filter(t => sitsOfTrade(t).includes(k)); if (In.length < 3) return null; const r = In.map(rReal).filter(Number.isFinite); return { n: In.length, ok: Math.round(100 * In.filter(t => processScore(t).n === 5).length / In.length), r: r.length ? r.reduce((a, b) => a + b, 0) / r.length : NaN }; })() })).filter(x => x.m);
  const none = done.filter(t => !sitsOfTrade(t).length), rn = none.map(rReal).filter(Number.isFinite);
  const base = none.length ? { n: none.length, ok: Math.round(100 * none.filter(t => processScore(t).n === 5).length / none.length), r: rn.length ? rn.reduce((a, b) => a + b, 0) / rn.length : NaN } : null;
  if (!rows.length) return '';
  const tn = v => v >= 80 ? 'ok' : v >= 60 ? 'warn' : 'bad';
  const card = (ic, lab, m, ref) => `<div class="ss-c ${ref ? 'ref' : tn(m.ok)}"><span class="ss-h">${ic} ${lab}</span><b class="tc-${tn(m.ok)}">${m.ok} %</b><small>dans tes règles</small><div class="sh-bar"><i class="${tn(m.ok) === 'ok' ? 'ok' : 'bad'}" style="width:${m.ok}%"></i></div><span class="ss-r">${Number.isFinite(m.r) ? `<b class="${m.r < 0 ? 'tc-bad' : ref ? 'tc-ok' : ''}">${rR(m.r)}</b> par trade` : '—'} · ${m.n} trades</span></div>`;
  const sorted = rows.slice().sort((a, b) => a.m.ok - b.m.ok), worst = sorted[0];
  return `<div class="esub">⚠️ Tes situations à risque, chiffrées</div>
    <div class="pcv-msg">C’est <b>${esc(SIT_DEF[worst.k][1].toLowerCase())}</b> que tu tiens le moins tes règles : <b class="tc-${tn(worst.m.ok)}">${worst.m.ok} %</b>${base ? `, contre <b class="tc-ok">${base.ok} %</b> quand tout est calme` : ''}.</div>
    <div class="ss-grid">${base ? card('✅', 'Aucune situation', base, true) : ''}${sorted.map(x => card(SIT_DEF[x.k][0], esc(SIT_DEF[x.k][1]), x.m)).join('')}</div>
    <p class="hint" style="margin:6px 0 0">Calculé sur les faits (heures, résultats, risque), jamais sur ce que tu déclares. Un R positif hors règles reste gris : c’est de la chance.</p>`;
}
/* ---------- Relecture à froid : ce que tu as déclaré à chaud, revu le lendemain ----------
   Les déclarations flatteuses faites en entrant (préparé, calme, patient, maîtrise, plan, forte proba, franc) sont figées (t.hot).
   12 h plus tard au moins, tu les confirmes ou tu les corriges (t.cold). Corriger n'abaisse aucun score : c'est de la lucidité.
   Ton historique de corrections revient ensuite au moment même où tu coches la même déclaration. */
var CLAIMS = [
  ['prep', '🧠 Préparé, réfléchi', h => h.prep === 'thought'],
  ['calm', '😌 Calme', h => h.state === 'calm'],
  ['patient', '🧘 Patient', h => (h.self || []).includes('patient')],
  ['control', '🎯 Maîtrise', h => (h.self || []).includes('control')],
  ['plan', '📋 Je suivais mon plan', h => (h.self || []).includes('plan')],
  ['proba', '📈 Forte proba', h => h.proba === 'high'],
  ['honest', '🪞 Franc avec moi-même', h => h.honest === 'yes']
];
const claimL = k => (CLAIMS.find(c => c[0] === k) || ['', k])[1];
function hotSnap(t) { return { at: new Date().toISOString(), prep: t.tPrep || '', state: stateOf(t), proba: t.tProba || '', honest: t.tHonest || '', self: (t.tSelf || []).slice() }; }
const coldWrong = (t, k) => !!(t.cold && !t.cold.skip && (t.cold.wrong || []).includes(k));
/* état et motivations tels que tu les reconnais à froid (une déclaration corrigée n'est plus comptée) */
const stateTrue = t => { const st = stateOf(t); return st === 'calm' && coldWrong(t, 'calm') ? '' : st; };
const selfTrue = t => (t.tSelf || []).filter(k => !coldWrong(t, k));
function claimsOf(t) { const h = t.hot || hotSnap(t); return CLAIMS.filter(c => c[2](h)).map(c => c[0]); }
function coldQueue() {
  const now = Date.now();
  return trades.filter(t => isExec(t) && !t.cold && now - execTsOf(t) >= 12 * 36e5 && now - execTsOf(t) <= 14 * 864e5 && claimsOf(t).length && sitsOfTrade(t).length).sort((a, b) => execTsOf(b) - execTsOf(a));
}
/* sur les 10 dernières relectures où la déclaration figurait : combien corrigées */
function coldStat(k) {
  const L = trades.filter(t => t.cold && !t.cold.skip && (t.cold.claims || []).includes(k)).sort((a, b) => execTsOf(b) - execTsOf(a)).slice(0, 10);
  return { n: L.length, wrong: L.filter(t => (t.cold.wrong || []).includes(k)).length };
}
function coldCard(t) {
  const cl = claimsOf(t), when = new Date(execTsOf(t)).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  return `<div class="item cold" data-cold="${t.id}"><div class="row" style="margin-top:0;justify-content:space-between"><b>${esc(t.tInstrument || '—')} · ${dirHtml(t)}</b><small class="hint">${esc(when)}</small></div>
    <button type="button" class="ghost small-btn" style="margin:6px 0 8px" data-cold-read>👁 Relire la position</button>
    <small style="display:block">En entrant, tu as déclaré :</small>
    <div class="chips cold-ch">${cl.map(k => `<button type="button" class="chip" data-ck="${k}">${esc(claimL(k))}</button>`).join('')}</div>
    <small class="hint">Vu d’aujourd’hui, touche ce qui était faux. Corriger ne baisse aucun score.</small>
    <div class="actions" style="margin-top:8px"><button type="button" class="small-btn" data-cold-ok>✅ Tout était vrai</button><button type="button" class="ghost small-btn" data-cold-skip>Je ne sais plus</button></div></div>`;
}
document.addEventListener('click', async e => {
  const card = e.target.closest('[data-cold]'); if (!card) return;
  if (e.target.closest('[data-cold-read]')) { go('journal'); showT(card.dataset.cold, false, 'read'); return; }
  const ch = e.target.closest('[data-ck]');
  if (ch) { ch.classList.toggle('off'); const n = card.querySelectorAll('[data-ck].off').length; card.querySelector('[data-cold-ok]').textContent = n ? `🪞 Valider · ${n} corrigée${n > 1 ? 's' : ''}` : '✅ Tout était vrai'; card.querySelector('[data-cold-ok]').classList.toggle('warn', !!n); return; }
  const ok = e.target.closest('[data-cold-ok]'), sk = e.target.closest('[data-cold-skip]'); if (!ok && !sk) return;
  const t0 = trades.find(x => x.id === card.dataset.cold); if (!t0) return;
  const claims = [...card.querySelectorAll('[data-ck]')].map(b => b.dataset.ck), wrong = [...card.querySelectorAll('[data-ck].off')].map(b => b.dataset.ck);
  const nowIso = new Date().toISOString();
  const cold = sk ? { at: nowIso, skip: true } : { at: nowIso, claims, wrong };
  const updated = { ...t0, hot: t0.hot || hotSnap(t0), cold, events: [...(t0.events || []), { date: nowIso, label: sk ? 'Relecture à froid : je ne sais plus' : wrong.length ? 'Relecture à froid · corrigé : ' + wrong.map(claimL).join(', ') : 'Relecture à froid : déclarations confirmées' }] };
  try { await dbPut('trades', updated); await refresh(); toast(sk ? 'Passée.' : wrong.length ? '🪞 Noté. C’est exactement ce qui te servira la prochaine fois que tu cocheras la même chose.' : '✅ Confirmé à froid.'); }
  catch (err) { toast('Erreur : ' + err.message, true); }
});
/* au moment de déclarer : ton propre historique à froid, s'il te contredit */
var CLAIM_SRC = [['xPrep', 'thought', 'prep'], ['xState', 'calm', 'calm'], ['xProba', 'high', 'proba'], ['tProba', 'high', 'proba'], ['xHonest', 'yes', 'honest'], ['tHonest', 'yes', 'honest']];
document.addEventListener('click', e => {
  const b = e.target.closest('[data-v],[data-self]'); if (!b) return;
  const grp = b.closest('.seg,.chips'); if (!grp) return;
  let k = '';
  if (b.dataset.self && ['patient', 'control', 'plan'].includes(b.dataset.self) && grp.closest('#xSelf,#tSelfP')) k = b.dataset.self;
  else { const f = grp.dataset.for, m = CLAIM_SRC.find(x => x[0] === f && x[1] === b.dataset.v); if (m) k = m[2]; }
  if (!k) return;
  setTimeout(() => {
    const id = 'cfb-' + (grp.id || grp.dataset.for || k) + '-' + k;
    document.getElementById(id)?.remove();
    if (!b.classList.contains('on')) return;
    const st = coldStat(k); if (st.n < 3 || !st.wrong) return;
    grp.insertAdjacentHTML('afterend', `<div class="coldfb ${st.wrong / st.n >= 0.4 ? 'bad' : 'warn'}" id="${id}">🪞 À froid, tu as corrigé <b>${st.wrong} de tes ${st.n}</b> derniers « ${esc(claimL(k).replace(/^\S+\s/, ''))} ». ${st.wrong / st.n >= 0.4 ? 'Et là, c’est vrai ?' : 'Vérifie-le avant d’agir.'}</div>`);
  }, 0);
});
function coldMindHtml() {
  const R0 = trades.filter(t => t.cold && !t.cold.skip && (t.cold.claims || []).length);
  const q = coldQueue().length;
  if (R0.length < 3) return `<div class="ev-ans"><small>🪞 Lucidité à chaud</small><div>${R0.length ? `${plur(R0.length, 'relecture')} à froid : il en faut 3 pour un premier constat.` : 'Se construit avec les relectures à froid, le lendemain de chaque position (Accueil › À traiter).'}</div></div>`;
  const tot = R0.reduce((a, t) => a + t.cold.claims.length, 0), bad = R0.reduce((a, t) => a + (t.cold.wrong || []).length, 0), okP = Math.round(100 * (tot - bad) / tot);
  const rows = CLAIMS.map(([k]) => ({ k, ...coldStat(k) })).filter(x => x.n >= 2).sort((a, b) => b.wrong / b.n - a.wrong / a.n);
  const worst = rows.find(x => x.wrong);
  return `<div class="ev-ans cold-s ${okP >= 80 ? 'ok' : okP >= 60 ? 'warn' : 'bad'}"><small>🪞 Lucidité à chaud · ${R0.length} position${R0.length > 1 ? 's' : ''} relue${R0.length > 1 ? 's' : ''} à froid</small>
    <div class="cold-l"><b class="cold-n">${okP} %</b> de tes déclarations d’entrée tiennent le lendemain.${worst ? `<br>Tu te trompes le plus sur <b>${esc(claimL(worst.k).replace(/^\S+\s/, '').toLowerCase())}</b> : corrigé ${worst.wrong} fois sur ${worst.n}.` : ''}</div>
    ${rows.length ? `<div style="margin-top:8px">${rows.map(x => { const p = Math.round(100 * (x.n - x.wrong) / x.n); return `<div class="brow"><div>${esc(claimL(x.k))}</div><div class="bt"><i class="b-${p >= 80 ? 'ok' : p >= 60 ? 'warn' : 'bad'}" style="width:${p}%"></i></div><div class="bv">${x.n - x.wrong}/${x.n}</div></div>`; }).join('')}</div>` : ''}
    ${q ? `<p class="hint" style="margin:6px 0 0">${q} relecture${q > 1 ? 's' : ''} à froid en attente dans Accueil › À traiter.</p>` : ''}</div>`;
}
/* ---------- après une violation : protocole de fin de journée, puis reprise le lendemain ---------- */
var IFTHEN = {
  stop: 'Si je veux éloigner mon stop, alors je clôture et je repars d’une fiche.',
  adds: 'Si j’ai envie de renforcer hors plan, alors je ne touche à rien et je relis mon invalidation.',
  limits: 'Si une pause ou une limite est active, alors je ferme cTrader avant de regarder un graphique.',
  seq: 'Si je viens de perdre, alors relevé d’état et 10 minutes sans graphique avant toute fiche.',
  prep: 'Si j’ai envie d’entrer sans fiche, alors je remplis la fiche d’abord, ou je renonce.',
  lot: 'Si je veux prendre plus gros que prévu, alors je garde le lot de la fiche, sans exception.',
  plan: 'Si j’ai envie de sortir ou de bouger un ordre hors plan, alors je relis mon scénario et mon invalidation avant de toucher à quoi que ce soit.'
};
/* la règle prioritaire qu'une position non conforme a cassée (la plus grave d'abord) */
function ruleBrokenBy(t) {
  if (!isClosed(t)) return null;
  const P = processScore(t); if (P.pending || P.n === 5) return null;
  const f = [['stop', stopWidened(t)], ['adds', !P.items[3][1]], ['limits', (t.execBreach || []).length > 0], ['prep', !P.items[0][1]], ['lot', !P.items[2][1]], ['plan', t.close?.plan && t.close.plan !== 'yes']].find(x => x[1]);
  return f ? f[0] : null;
}
function ruleCardHtml(t) {
  const k = ruleBrokenBy(t), R = k && ruleOf(k); if (!R) return '';
  const c = settings.commit, st = commitStatus(c), cur = st && !st.over && c.rule === k;
  return `<div class="rrule" data-rrule="${t.id}"><small>🔁 La règle qui en sort</small><b>${R[1]} ${esc(R[2])}</b><p>« ${esc(IFTHEN[k] || '')} »</p>
    ${cur ? `<span class="badge ok">🤝 Ton engagement en cours · ${st.kept}/${st.of} tenue${st.kept > 1 ? 's' : ''}</span>` : `<button type="button" class="small-btn" data-rcommit="${k}">🤝 M’engager 7 jours</button>${st && !st.over ? `<small class="hint" style="display:block;margin-top:4px">remplace ton engagement : ${esc(st.R[2].toLowerCase())}</small>` : ''}`}</div>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-rcommit]'); if (!b) return;
  const k = b.dataset.rcommit, box = b.closest('[data-rrule]'), t = trades.find(x => x.id === box?.dataset.rrule);
  b.disabled = true;
  try {
    await patchSettings(commitPatch(k, IFTHEN[k] || ''));
    toast('Engagé pour 7 jours : ' + ruleOf(k)[2].toLowerCase() + '.');
    if (box && t) box.outerHTML = ruleCardHtml(t);
    renderHome();
  } catch (err) { b.disabled = false; toast('Erreur : ' + err.message, true); }
});
function dayOverInfo() {
  const d = dayStats(), out = [];
  if (d.moved) out.push(['viol', 'stop', 'stop éloigné']);
  if (d.addViol) out.push(['viol', 'adds', 'renfort hors règle']);
  if (d.breach) out.push(['viol', 'limits', 'entrée hors limites']);
  if (cfg0('streak') && lossStreak() >= cfg0('streak')) out.push(['limit', 'seq', `${lossStreak()} pertes d’affilée`]);
  if (dayStopLine() && Math.max(0, -d.pnl) >= dayStopLine()) out.push(['limit', 'seq', 'ligne d’arrêt du jour']);
  return out;
}
/* écarts datés de la journée : stop éloigné, renfort hors règle, entrée hors limites, et toute entrée après la clôture */
function protoNew(k = todayKey()) {
  const log = (settings.dayLog || {})[k]; if (!log) return [];
  const since = Math.max(toTs(log.at), ...(log.more || []).map(m => toTs(m.at))), out = [], I = t => String(t.tInstrument || '').trim() || '?';
  trades.forEach(t => {
    (t.stopLog || []).forEach(x => { if (x.widened && toTs(x.at) > since && dayOf(toTs(x.at)) === k) out.push({ ts: toTs(x.at), rule: 'stop', label: `stop éloigné (${I(t)})` }); });
    (t.addsLog || []).forEach(x => { if (x.violation && toTs(x.at) > since && dayOf(toTs(x.at)) === k) out.push({ ts: toTs(x.at), rule: 'adds', label: `renfort hors règle (${I(t)})` }); });
    const ts = execTsOf(t);
    if (isExec(t) && ts > since && dayOf(ts) === k) out.push({ ts, rule: 'limits', label: `position prise après la clôture (${I(t)})` });
  });
  return out.sort((a, b) => a.ts - b.ts);
}
function protoPending() { const log = (settings.dayLog || {})[todayKey()]; return log ? protoNew().length > 0 : dayOverInfo().length > 0; }
var protoOpen = false;
document.addEventListener('click', e => { if (e.target.closest('[data-protoopen]')) { protoOpen = true; renderProto(); $('hProto').scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
function renderProto() {
  const box = $('hProto'); if (!box) return;
  const ae = document.activeElement;
  if (ae && box.contains(ae) && /TEXTAREA|INPUT/.test(ae.tagName)) return;
  const k = todayKey(), log = settings.dayLog || {}, info = dayOverInfo();
  if (info.length && !log[k]) {
    const viol = info.some(x => x[0] === 'viol'), rule = info[0][1], R = ruleOf(rule), open = trades.filter(t => isExec(t) && !isClosed(t)).length;
    const st = commitStatus(settings.commit);
    const msg = viol
      ? shock('proto-v', ['Une règle a sauté. Ce n’est pas un verdict sur toi : c’est le signe que ton état a pris la main. Le danger maintenant, c’est le trade suivant, celui qui servirait à te refaire.', 'Ce qui compte maintenant, ce n’est plus ce trade : c’est de ne pas en ajouter un deuxième. Plateforme fermée, trois lignes écrites, et la journée devient une leçon.', 'Tu viens d’enregistrer un écart honnêtement : c’est déjà reprendre le contrôle. La suite logique, c’est plus aucun ordre aujourd’hui.'])
      : shock('proto-l', ['Ta limite est atteinte : elle a fait son travail. À partir d’ici, un trade de plus servirait à te refaire, même s’il a l’air propre.', 'Une journée de perte fait partie du métier. Ce qui la transformerait en problème, c’est de continuer.']);
    box.innerHTML = `<div class="proto${protoOpen ? '' : ' pfold'}">
      <h3>🧭 Fin de journée : reprendre la main</h3><button type="button" class="pf-sum" data-protoopen>3 lignes à écrire, puis tu clos ta journée <b>›</b></button>
      <div class="why">${info.map(x => `<span class="badge ${x[0] === 'viol' ? 'bad' : 'warn'}">${esc(x[2])}</span>`).join('')}</div>
      <div class="shock">${esc(msg)}</div>
      ${open ? `<p class="hint" style="margin:0 0 8px">${plur(open, 'position')} encore ${open > 1 ? 'ouvertes' : 'ouverte'} : elles gardent leur stop et leur TP. Tu ne touches qu’à la protection (break even, stop en gain).</p>` : ''}
      <div class="pstep" data-ps="closed"><span class="pn">1</span><div class="pb">${(() => { const gt = gageTriggered(); if (!gt.length) return '<label class="chk-big"><input type="checkbox" data-pr="closed"><span>J’ai fermé cTrader et annulé mes ordres en attente.</span></label>';
        return open ? `<div class="gage-step off">🔒 <b>Ton gage : ${esc(gt.map(x => GAGE_T[x].toLowerCase()).join(', '))}</b><span>Ferme d’abord ta ou tes ${plur(open, 'position ouverte')} : on ne bloque jamais cTrader avec une position en vie. Ensuite, cette étape s’activera.</span></div><input type="checkbox" data-pr="closed" hidden>`
          : `<label class="chk-big gage-step"><input type="checkbox" data-pr="closed" data-gage="1"><span>🔒 <b>Gage : j’ai bloqué cTrader dans Stay Focused pour 24 h</b><br><small class="hint">Mode strict activé · application <b>et</b> sites cTrader / FTMO · aucune position ouverte, ordres en attente annulés. Déclenché par : ${esc(gt.map(x => GAGE_T[x].toLowerCase()).join(', '))}.</small></span></label>`; })()}</div></div>
      <div class="pstep" data-ps="what"><span class="pn">2</span><div class="pb"><label>Ce qui s’est passé <span class="hint">(les faits, pas le jugement)</span></label><textarea data-pr="what" rows="2" placeholder="Ex. : stop éloigné de 43 650 à 43 580 sur le DJ."></textarea></div></div>
      <div class="pstep" data-ps="trig"><span class="pn">3</span><div class="pb"><label>Le déclencheur <span class="hint">(ce que j’ai ressenti juste avant)</span></label><textarea data-pr="trig" rows="2" placeholder="Ex. : le prix approchait du stop, j’ai eu peur de prendre la perte."></textarea></div></div>
      <div class="pstep" data-ps="tom"><span class="pn">4</span><div class="pb"><label>Ce que je fais demain <span class="hint">(une seule action)</span></label><textarea data-pr="tom" rows="2" placeholder="Ex. : relevé d’état avant la séance US, une seule fiche."></textarea></div></div>
      ${R ? `<label class="chk-big"><input type="checkbox" data-pr="commit" checked><span>M’engager 7 jours : <b>${esc(R[2])}</b><br><small class="hint">« ${esc(IFTHEN[rule] || '')} »${st && !st.over && settings.commit.rule !== rule ? ' · remplace ton engagement en cours' : ''}</small></span></label>` : ''}
      <button type="button" data-pr-go disabled style="width:100%;margin-top:8px;padding:14px">🧭 Clore ma journée</button>
      <p class="hint" style="margin:6px 0 0">Le bouton s’active quand les 4 étapes sont cochées en vert.</p>
    </div>`;
    /* brouillon conservé si l'accueil se redessine pendant la saisie */
    protoReady(box);
    if (protoDraft.k === k) { ['what', 'trig', 'tom'].forEach(f => { const el = box.querySelector(`[data-pr="${f}"]`); if (el && protoDraft[f]) el.value = protoDraft[f]; }); if (protoDraft.closed) box.querySelector('[data-pr="closed"]').checked = true; if (protoDraft.commit === false && box.querySelector('[data-pr="commit"]')) box.querySelector('[data-pr="commit"]').checked = false; protoReady(box); }
    return;
  }
  const nv = log[k] ? protoNew(k) : [];
  if (nv.length) {
    const rule = nv[nv.length - 1].rule;
    box.innerHTML = `<div class="proto">
      <h3>🧭 Journée close… et un nouvel écart</h3>
      <div class="why">${nv.map(x => `<span class="badge bad">${esc(x.label)} · ${new Date(x.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>`).join('')}</div>
      <div class="shock">${esc(shock('proto-r', ['Tu avais clos ta journée. La fermeture n’a pas tenu : c’est l’information la plus utile du jour, pas une faute de plus.', 'La journée était close et tu es revenu. Regarde à quel moment exact : c’est là que se loge ton prochain garde-fou.']))}</div>
      <label class="chk-big"><input type="checkbox" data-pr="closed"><span>J’ai fermé cTrader et annulé mes ordres en attente.</span></label>
      <label>Ce qui s’est passé <span class="hint">(les faits)</span></label><textarea data-pr="what" rows="2" placeholder="Ex. : réouvert le DJ à 16 h 10, une heure après avoir clos ma journée."></textarea>
      <label>Ce qui m’a fait revenir <span class="hint">(le déclencheur)</span></label><textarea data-pr="trig" rows="2" placeholder="Ex. : j’ai regardé le graphique « juste pour voir »."></textarea>
      <button type="button" data-pr-go="more" data-rule="${esc(rule)}" disabled style="width:100%;margin-top:8px;padding:14px">🧭 Reclore ma journée</button>
      <p class="hint" style="margin:6px 0 0">Ton engagement pour demain reste : « ${esc(log[k].tom)} »</p>
    </div>`;
    if (protoDraft.k === k + '#r') { ['what', 'trig'].forEach(f => { const el = box.querySelector(`[data-pr="${f}"]`); if (el && protoDraft[f]) el.value = protoDraft[f]; }); if (protoDraft.closed) box.querySelector('[data-pr="closed"]').checked = true; protoReady(box); }
    return;
  }
  if (log[k]) {
    box.innerHTML = `<div class="proto done"><h3>✅ Journée close</h3><p style="margin:0">Demain : « ${esc(log[k].tom)} »</p><small class="hint">Ton seul travail maintenant : rester loin des graphiques. Tu as transformé un écart en leçon écrite.</small></div>`;
    return;
  }
  const prev = Object.keys(log).filter(x => x < k).sort().pop();
  if (prev && settings.repriseAck !== k && Date.parse(k) - Date.parse(prev) <= 4 * 864e5) {
    /* « repartir petit » = la moitié de ce que tu as VRAIMENT le droit de risquer aujourd'hui (base ET droit d'exposition), pas de ta base seule */
    const L = log[prev], base = cfg0('riskDef'), cur = riskCap() || base, half = cur > 0 ? Math.round(cur / 2 * 100) / 100 : 0, done = riskTodayVal() > 0;
    const lossHalf = cfg0('loss') > 0 && base > 0 ? Math.round(cfg0('loss') * half / base) : 0, nSt = cfg0('loss') > 0 && base > 0 ? String(+(cfg0('loss') / base).toFixed(2)).replace('.', ',') : '';
    box.innerHTML = `<div class="proto rep"><h3>🌅 Reprise</h3>
      <p style="margin:0 0 6px">Le ${esc(new Date(prev + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))}, tu as clos ta journée (${esc((L.why || []).join(', '))}). Tu avais écrit pour aujourd’hui :</p>
      <blockquote class="cf-quote">« ${esc(L.tom)} »</blockquote>
      ${L.trig ? `<p class="hint" style="margin:8px 0 0">Ton déclencheur : « ${esc(L.trig)} ». Si tu le sens revenir, c’est le signal, pas le marché.</p>` : ''}
      <div class="actions">${done ? `<span class="badge ok">🔽 Réduit aujourd’hui : ${Math.round(riskCap())} € par trade${dayStopLine() ? ` · ligne d’arrêt −${Math.round(dayStopLine())} €` : ''}</span>` : half ? `<button type="button" class="small-btn" data-rep-half="${half}">🔽 Repartir petit : ${Math.round(half)} € par trade${lossHalf ? ` · ligne d’arrêt −${lossHalf} €` : ''} aujourd’hui<small style="display:block;font-weight:400;opacity:.85">la moitié de ton droit actuel (${Math.round(cur)} €)${nSt ? `, toujours ${nSt} stops` : ''}</small></button>` : '<span class="hint">Fixe ton risque par défaut (Réglages) pour pouvoir le réduire en un geste.</span>'}<button type="button" class="ghost small-btn" data-rep-ok>C’est noté</button></div>
    </div>`;
    return;
  }
  box.innerHTML = '';
}
function protoReady(box) {
  const ok = box.querySelector('[data-pr="closed"]')?.checked && ['what', 'trig', 'tom'].filter(f => box.querySelector(`[data-pr="${f}"]`)).every(f => (box.querySelector(`[data-pr="${f}"]`)?.value || '').trim().length >= 5);
  const b = box.querySelector('[data-pr-go]'); if (b) b.disabled = !ok;
  const P = box.querySelectorAll('.pstep'); if (P.length) { let n = 0; P.forEach(el => { const k = el.dataset.ps, f = box.querySelector(`[data-pr="${k}"]`), d = k === 'closed' ? !!f?.checked : (f?.value || '').trim().length >= 5; el.classList.toggle('done', d); if (d) n++; });
    if (b && b.dataset.prGo === '') b.textContent = ok ? '🧭 Clore ma journée' : `🧭 Clore ma journée · ${n}/${P.length}`; }
  return ok;
}
function commitPatch(rule, text) {
  const prev = settings.commit, st = commitStatus(prev), hist = [...(settings.commitHist || [])];
  if (prev && prev.rule === rule && st && !st.over) return { commit: { ...prev, text }, weekly: ruleOf(rule)[2] + (text ? ' · ' + text : '') };
  if (st) hist.push({ rule: prev.rule, text: prev.text || '', since: prev.since, kept: st.kept, of: st.of, changed: !st.over });
  return { commit: { rule, text, since: new Date().toISOString() }, commitHist: hist.slice(-12), weekly: ruleOf(rule)[2] + (text ? ' · ' + text : '') };
}
var protoDraft = {};
function keepProto(e) {
  const f = e.target.closest('[data-pr]'); if (!f) return protoReady(e.currentTarget);
  const dk = todayKey() + (e.currentTarget.querySelector('[data-pr-go="more"]') ? '#r' : '');
  if (protoDraft.k !== dk) protoDraft = { k: dk };
  protoDraft[f.dataset.pr] = f.type === 'checkbox' ? f.checked : f.value;
  protoReady(e.currentTarget);
}
$('hProto').addEventListener('input', keepProto);
$('hProto').addEventListener('change', keepProto);
$('hProto').addEventListener('click', async e => {
  const box = e.currentTarget;
  const goMore = e.target.closest('[data-pr-go="more"]');
  if (goMore) {
    if (!protoReady(box)) return;
    const k = todayKey(), L = (settings.dayLog || {})[k], nv = protoNew(k), g = f => box.querySelector(`[data-pr="${f}"]`)?.value.trim() || '';
    if (!L) return;
    const more = [...(L.more || []), { at: new Date().toISOString(), why: nv.map(x => x.label), what: g('what'), trig: g('trig') }];
    try { await patchSettings({ dayLog: { ...(settings.dayLog || {}), [k]: { ...L, more } } }); } catch (err) { toast('Erreur : ' + err.message, true); return; }
    protoDraft = {};
    toast('Journée reclose. Ce que tu viens d’écrire servira demain.');
    renderHome(); renderEvolution();
    return;
  }
  if (e.target.closest('[data-pr-go]')) {
    if (!protoReady(box)) return;
    const info = dayOverInfo(), rule = info[0] ? info[0][1] : '', g = f => box.querySelector(`[data-pr="${f}"]`)?.value.trim() || '';
    const entry = { at: new Date().toISOString(), why: info.map(x => x[2]), what: g('what'), trig: g('trig'), tom: g('tom'), rule };
    const patch = { dayLog: { ...(settings.dayLog || {}), [todayKey()]: entry } };
    if (box.querySelector('[data-gage="1"]')?.checked) { entry.gage = true; patch.gageLog = { ...(settings.gageLog || {}), [todayKey()]: { at: entry.at, until: new Date(Date.now() + 24 * 36e5).toISOString(), why: gageTriggered() } }; }
    if (box.querySelector('[data-pr="commit"]')?.checked && ruleOf(rule)) Object.assign(patch, commitPatch(rule, IFTHEN[rule] || ''));
    try { await patchSettings(patch); } catch (err) { toast('Erreur : ' + err.message, true); return; }
    try { navigator.vibrate?.([30, 60, 30]); } catch (er) { }
    toast('Journée close. Demain, tu repars de ce que tu viens d’écrire.');
    renderHome(); renderEvolution();
    return;
  }
  const h = e.target.closest('[data-rep-half]');
  if (h) {
    try { await patchSettings({ riskToday: { date: todayKey(), value: num(h.dataset.repHalf) }, repriseAck: todayKey() }); } catch (err) { toast('Erreur : ' + err.message, true); return; }
    toast(`Aujourd’hui : ${Math.round(riskCap())} € par trade${dayStopLine() ? `, ligne d’arrêt −${Math.round(dayStopLine())} €` : ''}. Demain, retour à ton droit normal.`);
    renderHome(); renderSession(); renderTodayCut(); updatePrepareStatus(); return;
  }
  if (e.target.closest('[data-rep-ok]')) { try { await patchSettings({ repriseAck: todayKey() }); } catch (err) { } renderHome(); }
});

$('hDay').addEventListener('change', async e => {
  const c = e.target.closest('[data-sync]'); if (!c) return;
  const L = { ...(settings.syncLog || {}) };
  if (c.checked) L[todayKey()] = new Date().toISOString(); else delete L[todayKey()];
  try { await patchSettings({ syncLog: L }); } catch (err) { toast('Erreur : ' + err.message, true); return; }
  if (c.checked) toast('Journal confirmé complet pour aujourd’hui. C’est ce qui rend toutes tes statistiques vraies.');
  renderHome();
});

/* ---------- saisie : fenêtre intégrée à la place de prompt(), clavier sans dock ---------- */
function askInline(title, hint, placeholder, mode) {
  return new Promise(resolve => {
    const ov = document.createElement('div');
    ov.className = 'ask';
    ov.innerHTML = `<div class="ask-in" role="dialog" aria-modal="true"><b style="font-size:16px">${esc(title)}</b><p class="hint" style="margin:6px 0 10px">${esc(hint || '')}</p><input ${mode === 'decimal' ? 'inputmode="decimal"' : ''} autocomplete="off" placeholder="${esc(placeholder || '')}"><div class="actions"><button type="button" data-ok>OK</button><button type="button" class="ghost" data-x>Annuler</button></div></div>`;
    document.body.appendChild(ov);
    const inp = ov.querySelector('input');
    const done = v => { ov.remove(); resolve(v); };
    ov.querySelector('[data-ok]').onclick = () => done(inp.value.trim() || null);
    ov.querySelector('[data-x]').onclick = () => done(null);
    ov.addEventListener('click', e => { if (e.target === ov) done(null); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(inp.value.trim() || null); else if (e.key === 'Escape') done(null); });
    setTimeout(() => inp.focus(), 30);
  });
}
var TYPING_SEL = 'input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=datetime-local]), textarea';
/* bascule du mode saisie sans saut visuel : le champ reste exactement où il était à l'écran */
function setTyping(on, anchor) {
  if (document.body.classList.contains('typing') === on) return;
  const y0 = anchor && anchor.isConnected ? anchor.getBoundingClientRect().top : null;
  document.body.classList.toggle('typing', on);
  setStack();
  if (y0 !== null) { const d = anchor.getBoundingClientRect().top - y0; if (Math.abs(d) > 1) scrollTo(0, Math.max(0, scrollY + d)); }
}
document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches(TYPING_SEL) && !e.target.closest('.ie,.ask')) setTyping(true, e.target); });
document.addEventListener('focusout', e => { const was = e.target; setTimeout(() => { const a = document.activeElement; if (!a || !a.matches || !a.matches(TYPING_SEL)) setTyping(false, was && was.isConnected && was.offsetParent ? was : null); }, 120); });
