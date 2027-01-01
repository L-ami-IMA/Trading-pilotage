/* ==========================================================================
   48 — LIGNE D'ARRÊT TOUCHÉE : CE QUI ATTENDAIT EST DÉSARMÉ (24/12, son accord : « Oui »)
   · Touchée = la perte RÉALISÉE du jour atteint la ligne (même définition que le ticket et le contrôle à l'entrée), jamais une perte encore ouverte.
   · Partent : les entrées sur ligne et les ordres à un prix envoyés par l'appli, armés AVANT ce moment.
     Restent : les positions ouvertes (avec leur stop), ce qu'il réarme ensuite exprès (appui de 2 s), les ordres posés ailleurs que dans l'appli (dits), le battement et les marques du robot.
   · Jamais « désarmée » sans l'avoir relu chez cTrader ; pas confirmé = c'est écrit, avec un bouton, et l'appli réessaie.
   · Juste après une clôture, aucune entrée ne part tant que son résultat n'est pas connu (20 s au plus) : c'est peut-être celle qui touche la ligne.
   Appli fermée : le ROBOT V4 fait pareil. L'appli lui laisse la ligne dans un petit ordre garé (`arMark`, « TP-ligne … ») ; il laisse la trace de ce qu'il retire
   (« TP-coupe … »), lue par `arTrace` à la réouverture. Robot plus ancien ou arrêté : à la réouverture, ce qui reste est désarmé avant tout nouvel envoi.
   ========================================================================== */
const AR = { mk: false, mkAt: 0, tr: false, busy: false, wait: {}, next: 0, okAt: 0, syncAt: 0 };
const arOn = () => typeof ordAvail === 'function' && ordAvail() && dataLoaded && CT.lineCut !== false;
/* à quelle heure la ligne a été touchée aujourd'hui (0 = pas touchée, ou repassée au-dessus depuis) */
function arHitAt() {
  const lim = dayStopLine(), k = todayKey(); if (!(lim > 0)) return 0;
  const L = trades.filter(t => isClosed(t) && dayOf(closeTsOf(t)) === k).map(t => [closeTsOf(t), Number(t.close.pnl) || 0]);
  try { opLoose().forEach(p => { if (p.closed && dayOf(p.closeTs) === k) L.push([p.closeTs, Number(p.net) || 0]); }); } catch { }
  const C = pgAll().on ? PG_L[pgLv()].d : null; let s = 0, at = 0, top = 0, F = null; /* la ligne monte avec les gains du jour (89) : rejouée clôture par clôture */
  for (const [ts, v] of L.sort((a, b) => a[0] - b[0])) { s += v; if (C && s > top) { top = s; F = pgUp(F, top, C.r * pgUnit(ts).u, C.g); } if (F !== null ? s <= F + .004 : -s >= lim - 1e-6) at = at || ts; else at = 0; }
  return at;
}
const arMine = o => /^TP-app /.test(ordCmt(o)) || (o.tradeData || {}).label === 'Trading-pilotage';
const arSentAt = o => { const m = /^TP-app (\S+)/.exec(ordCmt(o)), q = m && (CT.orSent || {})[m[1]]; return q ? toTs(q.at) : Number((o.tradeData || {}).openTimestamp) || 0; };
/* ce qui était armé avant : [clé, ce que c'est en clair] */
function arLeft(at) {
  const nm = (inst, d, p) => `${inst} ${d > 0 ? 'achat' : 'vente'}${Number.isFinite(p) ? ' ' + pxTxt(+p.toFixed(2)) : ''}`;
  return [...lnList().filter(s => (s.armT || toTs(s.at)) <= at).map(s => { let p = NaN; try { p = lnAt(lnGeo(s), Date.now(), s.inst); } catch { } return ['l:' + s.sid, nm(s.inst, s.side, p)]; }),
    ...ordListOrds().filter(o => arMine(o) && arSentAt(o) <= at).map(o => ['o:' + o.orderId, nm((OR.spec[Number(o.tradeData.symbolId)] || {}).inst || '', ordSide(o.tradeData.tradeSide), Number(o.limitPrice || o.stopPrice))])];
}
const arLog = () => { const L = CT && CT.arLog; return L && L.day === todayKey() ? L : null; };
async function arCheck(force) {
  if (AR.busy || !arOn() || document.hidden || OR.hold) return; const at = arHitAt(); if (!at) return;
  if (!force && Date.now() < AR.next) return;
  if (AR.okAt >= at && !arLeft(at).length) return; /* déjà relu depuis : rien n'attend */
  AR.busy = true;
  try {
    await hmWaitRead(); const W = arLeft(at), off = [], ko = []; let ran = 0;
    for (const [k, n] of W) {
      try { if (k[0] === 'l') await lnDisarm(k.slice(2), 'Désarmée : ligne d’arrêt du jour touchée', 'line', at); else await ordCancel(k.slice(2), true, 'line', at); off.push(n); }
      catch (e) { if (/vient de se déclencher/.test(e.message)) ran++; else ko.push(n); }
    }
    if (W.length) { /* relu : seul ce qui n'est plus chez cTrader est dit désarmé */
      await hmWaitRead(); const still = new Set(arLeft(at).map(x => x[0])); W.forEach(([k, n]) => { if (still.has(k) && !ko.includes(n)) { ko.push(n); off.splice(off.indexOf(n), 1); } });
    }
    AR.okAt = ko.length ? 0 : Date.now(); AR.next = ko.length ? Date.now() + 6e4 : 0;
    const p = arLog(), ext = ordListOrds().filter(o => !arMine(o)).length;
    if (W.length || (p && ((p.ko || []).length || p.ext !== ext))) {
      await ctSave({ arLog: { day: todayKey(), at, off: [...(p && p.at === at ? p.off : []), ...off], ko, ran: (p && p.at === at ? p.ran || 0 : 0) + ran, ext } });
      if (off.length) { ordVib([30, 60, 30]); toast(`Ligne d’arrêt touchée : ${off.length > 1 ? `${off.length} entrées désarmées` : 'une entrée désarmée'}.`); }
      if (ko.length) toast('Ligne d’arrêt touchée : cTrader n’a pas retiré tous tes ordres. Vérifie.', true);
      renderAll();
    }
    arMark().catch(() => { }); /* le robot sait que c'est déjà fait : ce qui est réarmé ensuite exprès n'est plus retiré */
  } catch { AR.next = Date.now() + 3e4; /* cTrader injoignable : on ne dit rien de faux, on réessaie */ }
  finally { AR.busy = false; }
}
/* une position vient de se fermer : son résultat d'abord, la suite après */
async function arClosed(id) {
  if (!arOn() || AR.wait[id]) return; const t0 = AR.wait[id] = Date.now(), known = () => ctPositions().some(p => p.id === String(id) && p.closed);
  try { for (let i = 0; i < 4 && Date.now() - t0 < 2e4; i++) { await new Promise(r => setTimeout(r, i ? 3000 : 2800)); if (!known()) await ctSyncNow(false); if (known()) break; } }
  finally { delete AR.wait[id]; }
  await arCheck(true); lnTick().catch(() => { });
}
/* avant chaque tour de surveillance : false = attendre le tour suivant */
async function arBefore() {
  if (!arOn()) return true;
  if (Object.values(AR.wait).some(t => Date.now() - t < 2e4)) return false;
  if (navigator.onLine && Date.now() - toTs(CT.lastSync || 0) > 5 * 6e4 && Date.now() - AR.syncAt > 3 * 6e4) { AR.syncAt = Date.now(); await ctSyncNow(false); } /* retour dans l'appli : ce qui s'est fermé sans elle compte d'abord */
  else for (let i = 0; i < 40 && ctBusy; i++) await new Promise(r => setTimeout(r, 250));
  await arCheck(true); return true;
}
/* ---------- robot v4 : la ligne d'arrêt appli fermée ----------
   « TP-ligne <montant aujourd'hui>,<montant les jours suivants>/<minuit d'aujourd'hui, min b36>/<déjà traité jusqu'à, min b36> ». Le robot compte lui-même les clôtures cTrader. */
const arIsCap = o => /^TP-ligne /.test(ordCmt(o)), arIsCut = o => /^TP-coupe /.test(ordCmt(o));
/* les jours suivants : tes réglages de base et ton droit, sans ce qui ne vaut qu'aujourd'hui (plan du jour, risque réduit) */
function arBaseLine() { const l0 = cfg0('loss'), d = cfg0('riskDef'), mp = cfg0('maxPos'); let x = 0; try { x = (expoLadder() || {}).eur || 0; } catch { } const per = d > 0 && x > 0 ? Math.min(d, x) : d || x, l = l0 > 0 ? (d > 0 && per > 0 && per < d ? l0 * per / d : l0) : 0, w = mp > 0 && per > 0 ? mp * per : 0; return l > 0 && w > 0 ? Math.min(l, w) : l || w; }
function arCapTxt() {
  const n = v => String(+v.toFixed(2)), F = pgDayF(), k = todayKey(), at = arHitAt(), away = trades.filter(t => isClosed(t) && !(t.ct && t.ct.posId) && dayOf(closeTsOf(t)) === k).reduce((a, t) => a + (Number(t.close.pnl) || 0), 0); /* prises ailleurs : le robot ne les voit pas. Ligne montée au-dessus de zéro = montant négatif : « arrêter quand la perte atteint −100 » = quand il ne reste que 100 de gain. Le robot (v4 et plus) compte déjà juste ainsi */
  return `TP-ligne ${n(F === null ? Math.max(0, dayStopLine() + away) : away - F)},${n(Math.max(0, Math.min(arBaseLine(), pgNextEur())))}/${Math.round(new Date(k + 'T00:00').getTime() / 6e4).toString(36)}/${(at ? Math.ceil(at / 6e4) : 0).toString(36)}${ordRobot11() ? arUpTxt(away) : ''}`;
}
/* la règle qui fait monter la ligne, pour le robot v11 : « /<respiration>,<part gardée>,<ligne déjà montée à>,<clôtures connues jusqu'à, min b36>,<pris ailleurs>,<ligne d'arrêt du jour> ». Les robots d'avant ne lisent pas ce champ */
function arUpTxt(away) {
  const V = pgAll(), lim = dayStopLine(); if (!V.on || !(lim > 0)) return ''; const n = v => String(+v.toFixed(2)), C = V.C.d, F = pgDayF(), d0 = pgFrom('d', Date.now()), last = Math.max(0, ...V.A.filter(x => x.ts >= d0).map(x => x.ts));
  return `/${n(C.r * V.U.u)},${+C.g.toFixed(6)},${F === null ? '' : n(F)},${Math.floor(last / 6e4).toString(36)},${n(away)},${n(lim)}`;
}
async function arMark(S) { /* S : instrument de l'entrée qu'on va poser (elle n'attend pas encore) */
  if (AR.mk || !OR.c || OR.rec !== OR.gen || !ordRobotCut() || !dataLoaded) return;
  AR.mk = true;
  try {
    const M = Object.values(OR.ord).filter(arIsCap), drop = ordCutSoft;
    const alien = Object.values(OR.ord).some(o => ordCid(o) && !cidMine(ordCid(o))); /* des entrées armées par l'autre version : leur consigne reste */
    if (CT.lineCut === false || !(dayStopLine() > 0)) { if (!alien) for (const o of M) await drop(o); return; }
    const at = arHitAt(), W = [...lnList().map(s => s.symId), ...ordListOrds().filter(o => arMine(o) && (!ordCid(o) || cidMine(ordCid(o)))).map(o => Number(o.tradeData.symbolId)), ...rsAll().filter(r => r.rob && r.st !== 'in').map(r => Number(r.symId))]; if (!S && !W.length && alien) return; if (!S && !W.length && !at) { for (const o of M) await drop(o); return; } /* plus rien n'attend */
    if (!S && !W.length && !M.length) return;
    if (at && AR.okAt < at) return; /* touchée et pas encore traitée ici : on ne dit pas au robot que c'est fait */
    const txt = arCapTxt(), ok = M.find(o => ordCmt(o) === txt); if (ok) { for (const o of M) if (o !== ok) await drop(o); return; }
    const Z = S || await ordSpecById(W[0] || M[0].tradeData.symbolId); if (!(ordQuote(Z.id).bid > 0)) { await ordSubNeeded(); return; }
    await ordParkSend(Z, 1, Math.max(10 ** -ordDg(Z) * 100, ordQuote(Z.id).bid * 0.02), { comment: txt, timeInForce: 1, expirationTimestamp: Date.now() + 9 * 864e5 }); /* la nouvelle d'abord : le robot n'est jamais sans consigne */
    for (const o of M) await drop(o);
  } finally { AR.mk = false; }
}
/* ce que le robot a retiré pendant que l'appli était fermée (lu à chaque relecture de cTrader) */
async function arTrace() {
  const C = Object.values(OR.ord).filter(arIsCut); if (AR.tr || !C.length || !dataLoaded) return;
  AR.tr = true;
  try {
    let n = 0;
    for (const o of C) {
      const [, h, ...ids] = ordCmt(o).split(' '), hit = parseInt(h, 36) * 6e4, off = []; let wait = false;
      for (const cid of ids) {
        const has = x => (ordCmt(x) + ' ').startsWith(`TP-app ${cid} `); if (Object.values(OR.ord).some(has)) { wait = true; continue; } /* pas encore retirée : on ne le dit pas */
        if (Object.values(OR.pos).some(has)) continue; /* entrée juste avant : sa position est là */
        const s = Object.values(CT.orLines || {}).find(x => [x.cid, x.rcid, x.pk].includes(cid)), e = s ? (lnActive(s) ? daOfLine(s, 'robot', hit) : null) : daOfSent(cid, 'robot', hit); if (!s && !cidMine(cid)) { if (Date.now() - hit < 2 * 864e5) wait = true; continue; } if (!e || daList().some(x => x.id === e.id)) continue;
        if (await lnDealOf(s ? { ...s, orderId: '', cid } : { symId: Number((Object.values(OR.spec).find(z => z.inst === e.inst) || {}).id), lot: e.lot, side: e.side, armT: toTs((CT.orSent[cid] || {}).at), orderId: '', cid }, s ? s.armT : toTs((CT.orSent[cid] || {}).at))) continue; /* entrée, et déjà refermée */
        await daKeep(e); n++; off.push(`${e.inst} ${e.side > 0 ? 'achat' : 'vente'}${e.px ? ' ' + pxTxt(+Number(e.px).toFixed(2)) : ''}`);
        if (s) { await lnSave(s, { orderId: '', pk: '' }); await lnStop((CT.orLines || {})[s.sid], 'expired', 'Désarmée par le robot : ligne d’arrêt du jour touchée'); }
        else { const t = trades.find(x => x.ctOrd && x.ctOrd.cid === cid && x.ctOrd.status === 'pending'); if (t) { const at = new Date().toISOString(), u = { ...t, ctOrd: { ...t.ctOrd, status: 'gone' }, events: [...(t.events || []), { date: at, label: 'Ordre retiré par le robot : ligne d’arrêt du jour touchée' }], updated: at }; await dbPut('trades', u); upsert(trades, u); } }
      }
      if (off.length && dayOf(hit) === todayKey()) { const p = arLog(); await ctSave({ arLog: { day: todayKey(), at: p ? p.at : hit, off: [...(p ? p.off : []), ...off], ko: p ? p.ko : [], ran: p ? p.ran || 0 : 0, ext: p ? p.ext || 0 : ordListOrds().filter(x => !arMine(x)).length, rob: 1 } }); }
      if (!wait) await ordCutSoft(o).catch(() => { }); /* lue : la trace ne sert plus */
    }
    if (n) { ordVib([30, 60, 30]); toast(`Ligne d’arrêt touchée : le robot a désarmé ${n > 1 ? `${n} entrées` : 'une entrée'} pendant ton absence.`); renderAll(); }
  } finally { AR.tr = false; }
}
/* carte de l'Accueil */
function arCardHtml() {
  const L = arLog(); if (!L || !(L.off.length || L.ko.length || L.ran)) return ''; const n = L.off.length, k = L.ko.length;
  const row = (x, ok) => `<li class="${/ achat/.test(x) ? 'up' : 'dn'}${ok ? '' : ' ko'}"><i>${/ achat/.test(x) ? '▲' : '▼'}</i><span>${esc(x)}</span><em>${ok ? 'désarmée' : 'pas confirmé'}</em></li>`;
  return `<div class="hw ${k ? 'bad' : 'vol'} ar-c"><div class="hw-t">${hmIc('stop')}<b>Ligne d’arrêt touchée à ${new Date(L.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</b></div>
    ${n + k ? `<p>${k ? 'cTrader n’a pas confirmé le retrait de tout ce qui attendait.' : n > 1 ? `J’ai désarmé les ${n} entrées qui attendaient encore.` : 'J’ai désarmé l’entrée qui attendait encore.'}${L.rob && !k ? ' Le robot s’en est chargé appli fermée.' : ''}</p><ul class="ar-l">${L.ko.map(x => row(x, 0)).join('')}${L.off.map(x => row(x, 1)).join('')}</ul>` : ''}
    ${k ? '<button type="button" class="hw-b" data-ar-go>Réessayer maintenant</button>' : ''}
    ${L.ran ? `<p>${L.ran > 1 ? `${L.ran} entrées s’étaient déjà déclenchées` : 'Une entrée s’était déjà déclenchée'}, ${L.ran > 1 ? 'elles gardent leur stop' : 'elle garde son stop'}.</p>` : ''}
    ${L.ext ? `<p>${L.ext > 1 ? `${L.ext} ordres posés` : 'Un ordre posé'} hors de l’appli ${L.ext > 1 ? 'attendent' : 'attend'} encore dans cTrader. Je n’y touche pas.</p>` : ''}${n ? `<p>Demain, je te dirai si ${n > 1 ? 'elles ont' : 'elle a'} encore du sens.</p>` : ''}</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ar-go]'); if (!b || b.disabled) return; b.disabled = true; b.textContent = 'Un instant…'; OR.cutKo = {}; /* son geste part toujours, même juste après un refus */ arCheck(true).finally(() => { if (curPage === 'home') renderHome(); }); });
setInterval(() => { arCheck().catch(() => { }); if (!document.hidden) arMark().catch(() => { }); }, 15000);
