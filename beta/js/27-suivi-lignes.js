/* ==========================================================================
   SUIVI DES LIGNES APRÈS L'ENVOI : stop et objectif posés sur une horizontale, une oblique, un bord de canal ou de triangle
   Ce qui part avec l'ordre est écrit dans `CT.orSent[cid].fol` = { sl, tp, D0 } (lignes + distance du stop à l'envoi).
   Position ouverte : le stop suit sa ligne seulement pour se RAPPROCHER (jamais en arrière) ; l'objectif suit la sienne dans les deux sens.
   Ordre en attente à un prix : stop et objectif suivent, sans jamais dépasser la distance (donc le risque) acceptée à l'envoi.
   Jamais de sortie d'office : si le prix a déjà traversé la ligne, rien n'est envoyé, la carte le dit.
   Change un niveau à la main, supprime la ligne ou touche « arrêter » : ce niveau ne la suit plus.
   Tourne tant que l'appli est ouverte ; appli fermée, le dernier stop et le dernier objectif restent chez cTrader.
   Économe (FTMO : 2 000 requêtes par jour) : un envoi au plus toutes les 2 min par position, et seulement si le niveau a vraiment bougé.
   ========================================================================== */
const FO = { busy: false, at: {}, note: {} };
const FO_GAP = 12e4;
const folOf = x => { const cid = (/^TP-app (\S+)/.exec(ordCmt(x)) || [])[1], s = cid && (CT.orSent || {})[cid]; return s && s.fol ? { cid, s, f: s.fol } : null; };
const folSt = id => ((CT && CT.orFol) || {})[id] || {};
async function folSave(id, patch) { const A = { ...((CT && CT.orFol) || {}) }; A[id] = { ...(A[id] || {}), ...patch }; await ctSave({ orFol: A }); }
const folOff = id => folSave(String(id), { slOff: 1, tpOff: 1 });
const folLine = (k, inst) => k ? lnFind(k.did, (CV.drAll || {})[inst] || [], inst) : null; /* ligne supprimée = plus rien à suivre */
/* ordre en attente « à un prix » dont le stop ou l'objectif suit une ligne (les entrées sur ligne ont leur propre moteur, 25-lignes.js) */
const folPend = () => ordVisOrds().map(o => ({ o, F: folOf(o) })).filter(x => x.F && !x.F.s.ln);
const folNeed = () => { try { return folPend().length > 0; } catch (e) { return false; } };
/* niveau changé à la main dans l'appli : il est à toi */
async function folManual(id, I, dg) {
  const F = folOf(I.po), t = 10 ** -dg / 2, p = {}; if (!F) return;
  if (F.f.sl && Math.abs(I.sl - Number(I.po.stopLoss)) > t) p.slOff = 1;
  if (F.f.tp && !(Math.abs(I.tp - Number(I.po.takeProfit)) <= t)) p.tpOff = 1;
  if (Object.keys(p).length) await folSave(id, p);
}
async function folTick() {
  if (FO.busy || typeof ordOn !== 'function' || !ordAvail() || document.hidden || !OR.c || OR.rec !== OR.gen) return;
  const P = Object.values(OR.pos).filter(folOf), O = folPend(); if (!P.length && !O.length) return;
  FO.busy = true;
  try {
    if (!CV.drAll) await cvDrLoad();
    /* positions fermées : leur état ne sert plus */
    { const A = (CT.orFol || {}), dead = Object.keys(A).filter(id => !OR.pos[id]); if (dead.length) { const N = { ...A }; dead.forEach(id => delete N[id]); await ctSave({ orFol: N }); } }
    for (const po of P) { try { await folPos(po); } catch (e) { FO.note[po.positionId] = ordHuman(e); } }
    for (const { o, F } of O) { try { await folOrd(o, F); } catch (e) { if (!ordNothing(e)) FO.note['o' + o.orderId] = ordHuman(e); } }
  } finally { FO.busy = false; ordRenderSoft(); }
}
async function folPos(po) {
  const id = String(po.positionId), F = folOf(po), st = folSt(id), now = Date.now(); if (OR.busy[id] || OR.hold) return;
  if (now - Number(po.tradeData.openTimestamp || 0) < 2e4) return; /* le stop vient d'être posé au prix exact : on laisse finir */
  const S = await ordSpecById(po.tradeData.symbolId), dg = ordDg(S), tick = 10 ** -dg, d = ordSide(po.tradeData.tradeSide), e = Number(po.price), q = ordQuote(S.id), px = d > 0 ? q.bid : q.ask;
  if (!Number.isFinite(px)) return;
  const cur = Number(po.stopLoss), curT = Number(po.takeProfit), keep = {}, job = {}, notes = [];
  if (F.f.sl && !st.slOff && !po.trailingStopLoss) {
    const g = folLine(F.f.sl, F.s.inst);
    if (!g) { keep.slOff = 1; notes.push('Ligne du stop supprimée : il reste où il est.'); }
    else if (st.sl !== undefined && cur > 0 && d * (cur - st.sl) < -tick) keep.slOff = 1; /* éloigné ailleurs (cTrader) : on ne le ramène pas de force */
    else {
      const v = lnAt(g, now, F.s.inst), w = ordRound(v, dg);
      if (Number.isFinite(v) && (!(cur > 0) || d * (w - cur) >= Math.max(tick, lnTol(g) / 4))) { if (d * (px - w) > 0) job.sl = w; else notes.push('Le prix a déjà traversé la ligne de ton stop : à toi de décider.'); }
    }
  }
  if (F.f.tp && !st.tpOff) {
    const g = folLine(F.f.tp, F.s.inst);
    if (!g) { keep.tpOff = 1; notes.push('Ligne de l’objectif supprimée : il reste où il est.'); }
    else if (!(curT > 0) || (st.tp !== undefined && Math.abs(curT - st.tp) > tick)) keep.tpOff = 1; /* objectif retiré ou changé ailleurs */
    else {
      const v = lnAt(g, now, F.s.inst), w = ordRound(v, dg);
      if (Number.isFinite(v) && d * (w - e) > 0 && Math.abs(w - curT) >= Math.max(tick, lnTol(g) / 4)) { if (d * (w - px) > 0) job.tp = w; else notes.push('Le prix a déjà atteint la ligne de ton objectif : à toi de décider.'); }
    }
  }
  FO.note[id] = notes.join(' ');
  if (st.sl === undefined && cur > 0) keep.sl = cur; if (st.tp === undefined && curT > 0) keep.tp = curT;
  if (Object.keys(keep).length) await folSave(id, keep);
  if ((job.sl === undefined && job.tp === undefined) || now - Math.max(FO.at[id] || 0, st.at || 0) < FO_GAP) return;
  FO.at[id] = now;
  await ordAmendPos(id, { sl: job.sl !== undefined ? job.sl : cur, tp: job.tp !== undefined ? job.tp : curT, trail: !!po.trailingStopLoss });
  await folSave(id, { at: now, ...(job.sl !== undefined ? { sl: job.sl } : {}), ...(job.tp !== undefined ? { tp: job.tp } : {}) });
  let t = ordFicheOf(id); if (!t) return;
  if (job.sl !== undefined) t = await ordFicheStop(t, job.sl, '', 'ligne') || t;
  if (job.tp !== undefined) { const u = { ...t, tTarget: ordRaw(job.tp, dg), tpLn: true, updated: new Date().toISOString() }; await dbPut('trades', u); upsert(trades, u); } /* l'objectif EST la ligne : pas un « objectif modifié » */
}
async function folOrd(o, F) {
  const k = 'o' + o.orderId, now = Date.now(); if (OR.busy[k] || OR.hold || now - (FO.at[k] || 0) < FO_GAP || now - toTs(F.s.at) < 2e4) return;
  const S = await ordSpecById(o.tradeData.symbolId), dg = ordDg(S), tick = 10 ** -dg, d = ordSide(o.tradeData.tradeSide), e = Number(o.limitPrice || o.stopPrice), cur = Number(o.stopLoss), curT = Number(o.takeProfit), D0 = F.f.D0 || Math.abs(e - cur);
  const gS = folLine(F.f.sl, F.s.inst), gT = folLine(F.f.tp, F.s.inst), vS = gS ? lnAt(gS, now, F.s.inst) : NaN, vT = gT ? lnAt(gT, now, F.s.inst) : NaN;
  let sl = cur, tp = curT;
  if (Number.isFinite(vS)) { const D = Math.min(D0, d * (e - vS)); if (D >= Math.max(lnTol(gS), D0 / 4)) sl = ordRound(e - d * D, dg); }
  if (Number.isFinite(vT) && curT > 0 && d * (vT - e) > lnTol(gT)) tp = ordRound(vT, dg);
  const mv = (a, b, g) => g && Math.abs(a - b) >= Math.max(tick, lnTol(g) / 4); if (!mv(sl, cur, gS) && !mv(tp, curT, gT)) return;
  FO.at[k] = now;
  const req = { ctidTraderAccountId: Number(CT.acc), orderId: Number(o.orderId), volume: Number(o.tradeData.volume), stopLoss: sl };
  if (o.limitPrice) req.limitPrice = Number(o.limitPrice); else req.stopPrice = Number(o.stopPrice);
  if (tp > 0) req.takeProfit = tp; if (Number(o.expirationTimestamp) > 0) req.expirationTimestamp = Number(o.expirationTimestamp); if (o.trailingStopLoss) req.trailingStopLoss = true;
  const c = await ordC(), r = await c.send(OR_PT.AMEND_ORD, req, 15000); ordExec(r); FO.note[k] = '';
  const s = (CT.orSent || {})[F.cid]; if (s) await ctSave({ orSent: { ...CT.orSent, [F.cid]: { ...s, sl, ...(tp > 0 ? { tp } : {}) } } }); /* stop de départ = celui de l'ordre au moment où il se remplit */
}
/* ligne de la carte « En cours » : ce qui suit quoi, et comment l'arrêter */
function folHtml(x, posId) {
  const F = folOf(x); if (!F || (!posId && F.s.ln)) return '';
  const st = posId ? folSt(posId) : {}, note = FO.note[posId || 'o' + x.orderId] || '', p = [];
  if (F.f.sl && !st.slOff && !x.trailingStopLoss) { const g = folLine(F.f.sl, F.s.inst); if (g) p.push(`⛔ <b>${lnIc(g)} ${esc(g.nm || (g.type === 'h' ? 'horizontale' : 'oblique'))} ${esc(g.ut)}</b>`); }
  if (F.f.tp && !st.tpOff && Number(x.takeProfit) > 0) { const g = folLine(F.f.tp, F.s.inst); if (g) p.push(`🎯 <b>${lnIc(g)} ${esc(g.nm || (g.type === 'h' ? 'horizontale' : 'oblique'))} ${esc(g.ut)}</b>`); }
  if (!p.length && !note) return '';
  return `<div class="or-fol">${p.length ? `📏 ${p.join(' ')} <small class="hint">suit ${p.length > 1 ? 'ses lignes' : 'sa ligne'} · appli ouverte</small>${posId ? `<button type="button" class="linkbtn" data-p-act="unfol" data-pos="${posId}">arrêter</button>` : ''}` : ''}${note ? `<span class="or-bub warn">⚠️ ${esc(note)}</span>` : ''}</div>`;
}
setInterval(() => { folTick().catch(() => { }); }, 15000);
