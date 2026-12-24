/* ==========================================================================
   48 — LIGNE D'ARRÊT TOUCHÉE : CE QUI ATTENDAIT EST DÉSARMÉ (24/12, son accord : « Oui »)
   · Touchée = la perte RÉALISÉE du jour atteint la ligne (même définition que le ticket et le contrôle à l'entrée), jamais une perte encore ouverte.
   · Partent : les entrées sur ligne et les ordres à un prix envoyés par l'appli, armés AVANT ce moment.
     Restent : les positions ouvertes (avec leur stop), ce qu'il réarme ensuite exprès (appui de 2 s), les ordres posés ailleurs que dans l'appli (dits), le battement et les marques du robot.
   · Jamais « désarmée » sans l'avoir relu chez cTrader ; pas confirmé = c'est écrit, avec un bouton, et l'appli réessaie.
   · Juste après une clôture, aucune entrée ne part tant que son résultat n'est pas connu (20 s au plus) : c'est peut-être celle qui touche la ligne.
   Limite : appli ouverte. Le robot ne connaît pas la ligne d'arrêt ; à la réouverture, ce qui reste est désarmé avant tout nouvel envoi.
   ========================================================================== */
const AR = { busy: false, wait: {}, next: 0, okAt: 0, syncAt: 0 };
const arOn = () => typeof ordAvail === 'function' && ordAvail() && dataLoaded && CT.lineCut !== false;
/* à quelle heure la ligne a été touchée aujourd'hui (0 = pas touchée, ou repassée au-dessus depuis) */
function arHitAt() {
  const lim = dayStopLine(), k = todayKey(); if (!(lim > 0)) return 0;
  const L = trades.filter(t => isClosed(t) && dayOf(closeTsOf(t)) === k).map(t => [closeTsOf(t), Number(t.close.pnl) || 0]);
  try { opLoose().forEach(p => { if (p.closed && dayOf(p.closeTs) === k) L.push([p.closeTs, Number(p.net) || 0]); }); } catch { }
  let s = 0, at = 0; for (const [ts, v] of L.sort((a, b) => a[0] - b[0])) { s += v; if (-s >= lim - 1e-6) at = at || ts; else at = 0; }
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
      try { if (k[0] === 'l') await lnDisarm(k.slice(2), 'Désarmée : ligne d’arrêt du jour touchée'); else await ordCancel(k.slice(2), true); off.push(n); }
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
/* carte de l'Accueil */
function arCardHtml() {
  const L = arLog(); if (!L || !(L.off.length || L.ko.length || L.ran)) return ''; const n = L.off.length, k = L.ko.length;
  const row = (x, ok) => `<li class="${/ achat/.test(x) ? 'up' : 'dn'}${ok ? '' : ' ko'}"><i>${/ achat/.test(x) ? '▲' : '▼'}</i><span>${esc(x)}</span><em>${ok ? 'désarmée' : 'pas confirmé'}</em></li>`;
  return `<div class="hw ${k ? 'bad' : 'vol'} ar-c"><div class="hw-t">${hmIc('stop')}<b>Ligne d’arrêt touchée à ${new Date(L.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</b></div>
    ${n + k ? `<p>${k ? 'cTrader n’a pas confirmé le retrait de tout ce qui attendait.' : n > 1 ? `J’ai désarmé les ${n} entrées qui attendaient encore.` : 'J’ai désarmé l’entrée qui attendait encore.'}</p><ul class="ar-l">${L.ko.map(x => row(x, 0)).join('')}${L.off.map(x => row(x, 1)).join('')}</ul>` : ''}
    ${k ? '<button type="button" class="hw-b" data-ar-go>Réessayer maintenant</button>' : ''}
    ${L.ran ? `<p>${L.ran > 1 ? `${L.ran} entrées s’étaient déjà déclenchées` : 'Une entrée s’était déjà déclenchée'}, ${L.ran > 1 ? 'elles gardent leur stop' : 'elle garde son stop'}.</p>` : ''}
    ${L.ext ? `<p>${L.ext > 1 ? `${L.ext} ordres posés` : 'Un ordre posé'} hors de l’appli ${L.ext > 1 ? 'attendent' : 'attend'} encore dans cTrader. Je n’y touche pas.</p>` : ''}</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ar-go]'); if (!b || b.disabled) return; b.disabled = true; b.textContent = 'Un instant…'; arCheck(true).finally(() => { if (curPage === 'home') renderHome(); }); });
setInterval(() => { arCheck().catch(() => { }); }, 15000);
