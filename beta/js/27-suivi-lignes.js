/* ==========================================================================
   SUIVI DES LIGNES APRÈS L'ENVOI : stop et objectif posés sur une horizontale, une oblique, un bord de canal ou de triangle
   Ce qui part avec l'ordre est écrit dans `CT.orSent[cid].fol` = { sl, tp, D0 } (lignes + distance du stop à l'envoi).
   Position ouverte : le stop suit sa ligne seulement pour se RAPPROCHER (jamais en arrière) ; l'objectif suit la sienne dans les deux sens.
   Ordre en attente à un prix : stop et objectif suivent, sans jamais dépasser la distance (donc le risque) acceptée à l'envoi.
   Jamais de sortie d'office : si le prix a déjà traversé la ligne, rien n'est envoyé, la carte le dit.
   Change un niveau à la main, supprime la ligne ou touche « arrêter » : ce niveau ne la suit plus.
   Robot v3 en marche : il fait la même chose, même appli fermée. L'appli pose pour chaque niveau une petite marque garée « TP-suit <cid> <S|T>… »
   (limite très loin, volume minimum) dont le commentaire décrit la ligne ; le robot suit, l'appli regarde. Marque retirée = ce niveau ne suit plus.
   Sans robot (ou ancienne version) : l'appli suit tant qu'elle est ouverte ; sinon le dernier stop et le dernier objectif restent chez cTrader.
   Économe (FTMO : 2 000 requêtes par jour) : un envoi au plus toutes les 2 min par position, et seulement si le niveau a vraiment bougé.
   ========================================================================== */
const FO = { busy: false, at: {}, note: {}, mkAt: {}, orph: {}, seen: {} };
const FO_GAP = 12e4;
const folOf = x => { const cid = (/^TP-app (\S+)/.exec(ordCmt(x)) || [])[1], s = cid && (CT.orSent || {})[cid]; return s && s.fol ? { cid, s, f: s.fol } : null; };
const folSt = id => ((CT && CT.orFol) || {})[id] || {};
async function folSave(id, patch) { const A = { ...((CT && CT.orFol) || {}) }; A[id] = { ...(A[id] || {}), ...patch }; await ctSave({ orFol: A }); }
const folOff = id => folSave(String(id), { slOff: 1, tpOff: 1 });
async function folCut(o) { const c = await ordC(); try { ordExec(await c.send(OR_PT.CANCEL, { ctidTraderAccountId: Number(CT.acc), orderId: Number(o.orderId) }, 15000)); } catch (e) { if (!/NOT_FOUND/i.test((e.code || '') + e.message)) throw e; } delete OR.ord[o.orderId]; }
/* « arrêter » : ses marques quittent cTrader tout de suite. faux = le robot les a encore ; `folMarks` réessaie toutes les 15 s, appli ouverte. Avant (29/12), « ils ne suivent plus la ligne » était dit avant que le robot soit prévenu */
async function folUnmark(id) { const po = OR.pos[String(id)], F = po && folOf(po), M = () => F ? [...folMk(F.cid, 'S'), ...folMk(F.cid, 'T')] : []; if (!M().length) return true; try { await ordFresh(); for (const o of M()) await folCut(o); return true; } catch { return false; } }
const folLine = (k, inst) => k && !k.fix ? lkShift(lnFind(k.did, (CV.drAll || {})[inst] || [], inst), k) : null; /* ligne supprimée = plus rien à suivre */
/* ordre en attente « à un prix » dont le stop ou l'objectif suit une ligne (les entrées sur ligne ont leur propre moteur, 25-lignes.js) */
const folPend = () => ordVisOrds().map(o => ({ o, F: folOf(o) })).filter(x => x.F && !x.F.s.ln);
const folNeed = () => { try { return folPend().length > 0; } catch (e) { return false; } };
/* niveau changé à la main dans l'appli : il est à toi */
async function folManual(id, I, dg) {
  const F = folOf(I.po), t = 10 ** -dg / 2, p = {}; if (!F) return;
  if (F.f.sl && !I.same && Math.abs(I.sl - Number(I.po.stopLoss)) > t) p.slOff = 1;
  if (F.f.tp && !I.sameT && !(Math.abs(I.tp - Number(I.po.takeProfit)) <= t)) p.tpOff = 1; /* pas touché = il continue de suivre sa ligne */
  if (Object.keys(p).length) await folSave(id, p);
}
async function folTick() {
  if (FO.busy || typeof ordOn !== 'function' || !ordAvail() || document.hidden || !OR.c || OR.rec !== OR.gen) return;
  const P = Object.values(OR.pos).filter(folOf), O = folPend(); if (!P.length && !O.length && !Object.values(OR.ord).some(o => ordIsFolMark(o) || (ordIsCarrier(o) && folOf(o)))) return;
  if (P.some(p => OR.vag[p.positionId])) { folSoon(1500); return; } /* stop et objectif pas encore connus (`ordKnown`) : « pas connu » n'est pas « retiré ». Sert seulement si ça dure plus de 20 s (réseau lent) : avant, `folPos` attend déjà */
  FO.busy = true;
  try {
    if (!CV.drAll) await cvDrLoad(); if (!CV.drAll) return; /* traits illisibles pour l'instant : une ligne qu'on ne voit pas n'est pas une ligne effacée */
    /* positions fermées : leur état ne sert plus */
    { const A = (CT.orFol || {}), dead = Object.keys(A).filter(id => !OR.pos[id]); if (dead.length) { const N = { ...A }; dead.forEach(id => delete N[id]); await ctSave({ orFol: N }); } }
    for (const F of [...P.map(folOf), ...O.map(x => x.F)]) await fmFor(F.s.inst, folLine(F.f.sl, F.s.inst), folLine(F.f.tp, F.s.inst)); /* jours fermés d'abord : un stop monté trop haut ne redescend jamais */
    try { await folMarks(); } catch (e) { FO.mkErr = ordHuman(e); }
    for (const po of P) { try { await folPos(po); } catch (e) { FO.note[po.positionId] = ordHuman(e); } }
    for (const { o, F } of O) { try { await folOrd(o, F); } catch (e) { if (!ordNothing(e)) FO.note['o' + o.orderId] = ordHuman(e); } }
  } finally { FO.busy = false; ordRenderSoft(); }
}
/* ---------- marques pour le robot ---------- */
let foSoonT = 0;
function folSoon(ms = 900) { clearTimeout(foSoonT); foSoonT = setTimeout(() => { if (FO.busy) { folSoon(700); return; } folTick().catch(() => { }); }, ms); } /* juste après un envoi : la marque part avant que tu fermes l'appli */
const folMk = (cid, role) => Object.values(OR.ord).filter(o => ordIsFolMark(o) && ordCmt(o).startsWith(`TP-suit ${cid} ${role}`));
/* « TP-suit <cid> <S|T><distance du stop à l'envoi>/<origine min b36>/<tol>/<ligne>/<horaires> » (100 caractères max ; '' = ne tient pas) */
function folMarkTxt(cid, role, g, s, dg, D0) {
  const t0 = Math.floor(toTs(s.at) / 6e4), f = v => String(+(+v).toFixed(6));
  for (const [pd, x] of [[6, 2], [5, 1], [4, 0]]) { const [geo, w] = lnGeoTok(g, s.inst, t0 * 6e4, dg, pd, x), c = `TP-suit ${cid} ${role}${role === 'S' && D0 > 0 ? f(D0) : ''}/${t0.toString(36)}/${f(lnTol(g))}/${geo}/${w}`; if (c.length <= 100) return c; }
  return '';
}
/* une entrée sur ligne peut laisser le robot suivre aussi son stop et son objectif */
function folReady(s) {
  if (!ordRobotFol()) return false; const S = OR.spec[s.symId], dg = S ? ordDg(S) : 2, at = s.at;
  try { return ['sl', 'tp'].every(k => { const g = s.lk[k] && lkGeo(s.lk[k], s.inst); return !g || !!folMarkTxt('rxxxxx', k === 'sl' ? 'S' : 'T', g, { at, inst: s.inst }, dg, s.slD0); }); } catch (e) { return false; }
}
const folNative = s => s.exit && s.exit.m === 'trail' && Number(s.exit.d) === 1; /* suiveur natif dès l'entrée : le stop est à cTrader */
/* ce qui doit suivre et ce qui est posé chez cTrader : créer, remplacer (ligne déplacée), retirer */
async function folMarks() {
  const v3 = ordRobotFol(), live = new Set(), want = [], now = Date.now();
  const add = (x, F, role, ref, g, off) => { if (g) want.push({ cid: F.cid, role, g, F, off, symId: Number(x.tradeData.symbolId) }); };
  for (const po of Object.values(OR.pos)) {
    const F = folOf(po); if (!F) continue; live.add(F.cid); const id = String(po.positionId), st = folSt(id);
    if (F.f.sl && !st.slOff && !po.trailingStopLoss) add(po, F, 'S', F.f.sl, folLine(F.f.sl, F.s.inst), () => folSave(id, { slOff: 1 }));
    if (F.f.tp && !st.tpOff && Number(po.takeProfit) > 0) add(po, F, 'T', F.f.tp, folLine(F.f.tp, F.s.inst), () => folSave(id, { tpOff: 1 }));
  }
  for (const o of Object.values(OR.ord)) {
    const F = folOf(o); if (!F) continue; live.add(F.cid); if (F.s.ln && !F.s.robot) continue; /* entrée sur ligne tenue par l'appli : ses ordres se renouvellent, la marque viendra avec la position */
    const geo = k => !F.f[k] ? null : F.s.ln ? lkGeo(F.f[k], F.s.inst) : folLine(F.f[k], F.s.inst), off = k => () => folDropRef(F.cid, k);
    if (!folNative(F.s)) add(o, F, 'S', F.f.sl, geo('sl'), off('sl')); add(o, F, 'T', F.f.tp, geo('tp'), off('tp'));
  }
  const flags = { ...(CT.orFolM || {}) }; let ch = false;
  const cancel = folCut;
  for (const w of want) {
    const k = w.cid + w.role, ex = folMk(w.cid, w.role), S = await ordSpecById(w.symId), txt = folMarkTxt(w.cid, w.role, w.g, w.F.s, ordDg(S), w.F.f.D0), good = ex.find(o => ordCmt(o) === txt);
    if (good) { if (!flags[k]) { flags[k] = 1; ch = true; } for (const o of ex) if (o !== good) await cancel(o); continue; }
    if (!ex.length && flags[k]) { delete flags[k]; ch = true; await w.off(); continue; } /* elle y était, elle n'y est plus : retirée par toi ou par le robot (niveau changé à la main) */
    if (!v3 || !txt || now - (FO.mkAt[k] || 0) < 6e4) continue;
    FO.mkAt[k] = now;
    const q = ordQuote(S.id); if (!(q.bid > 0)) { await ordSubNeeded(); FO.mkAt[k] = now - 5e4; continue; }
    await ordParkSend(S, 1, Math.max(10 ** -ordDg(S) * 100, q.bid * 0.02), { comment: txt }); /* la nouvelle d'abord, l'ancienne ensuite : le robot n'est jamais sans consigne */
    flags[k] = 1; ch = true; for (const o of ex) await cancel(o);
  }
  const W = new Set(want.map(w => w.cid + w.role));
  for (const o of Object.values(OR.ord).filter(ordIsFolMark)) {
    if (/^TP-suit \S+ R=/.test(ordCmt(o))) continue; /* 1 R à l'entrée, écrit par le robot (`ordPlanPo`) : il la retire lui-même une fois la position fermée */
    const why = (/^TP-suit (\S+) F=/.exec(ordCmt(o)) || [])[1]; /* raison laissée par le robot (25, `lnTrace`) : gardée tant qu'elle n'est pas lue ; celle de l'autre version de l'appli expire seule */
    if (why) { if (cidMine(why) && !lnList().some(s => s.cid === why || s.rcid === why) && !rsAll().some(x => x.cid === why)) await cancel(o); continue; }
    const [, cid, r] = /^TP-suit (\S+) ([ST])/.exec(ordCmt(o)) || []; if (W.has(cid + r)) continue;
    if (live.has(cid)) { delete flags[cid + r]; ch = true; await cancel(o); continue; } /* plus à suivre */
    if (!cidMine(cid) && cidLive(cid)) { delete FO.orph[o.orderId]; continue; } /* armé par l'autre version, encore vivant : le robot continue de le suivre */
    if (!FO.orph[o.orderId]) FO.orph[o.orderId] = now; else if (now - FO.orph[o.orderId] > 6e4) await cancel(o); /* ordre et position terminés */
  }
  for (const k of Object.keys(flags)) if (!live.has(k.slice(0, -1)) && !folMk(k.slice(0, -1), k.slice(-1)).length) { delete flags[k]; ch = true; }
  if (ch) await ctSave({ orFolM: flags });
}
async function folDropRef(cid, k) { const s = (CT.orSent || {})[cid]; if (!s || !s.fol) return; const fol = { ...s.fol }; delete fol[k]; await ctSave({ orSent: { ...CT.orSent, [cid]: { ...s, fol: fol.sl || fol.tp ? fol : undefined } } }); }
/* le robot s'en occupe : l'appli ne fait que regarder */
const folLed = (cid, role) => ordRobotFol() && folMk(cid, role).length > 0;

async function folPos(po) {
  const id = String(po.positionId), F = folOf(po), st = { ...folSt(id) }, now = Date.now(); if (OR.busy[id] || OR.busy['pil' + id] || OR.hold) return;
  if (now - Number(po.tradeData.openTimestamp || 0) < 2e4) return; /* le stop vient d'être posé au prix exact : on laisse finir */
  const S = await ordSpecById(po.tradeData.symbolId), dg = ordDg(S), tick = 10 ** -dg, d = ordSide(po.tradeData.tradeSide), e = Number(po.price), q = ordQuote(S.id), px = d > 0 ? q.bid : q.ask;
  if (!Number.isFinite(px)) return;
  const cur = Number(po.stopLoss), curT = Number(po.takeProfit), keep = {}, job = {}, notes = [];
  /* marque présente = le robot n'a vu aucun changement à la main : les niveaux d'aujourd'hui sont les siens (appli rouverte, ou robot aux commandes) */
  const ledS = folLed(F.cid, 'S'), ledT = folLed(F.cid, 'T'), first = !FO.seen[id]; FO.seen[id] = 1;
  if ((ledS || (first && folMk(F.cid, 'S').length)) && cur > 0 && st.sl !== cur) keep.sl = st.sl = cur;
  if ((ledT || (first && folMk(F.cid, 'T').length)) && curT > 0 && st.tp !== curT) keep.tp = st.tp = curT;
  if (F.f.sl && !F.f.sl.fix && !st.slOff && !po.trailingStopLoss) {
    const g = folLine(F.f.sl, F.s.inst);
    if (!g) { keep.slOff = 1; notes.push('Ligne du stop supprimée : il reste où il est.'); }
    else if (st.sl !== undefined && cur > 0 && d * (cur - st.sl) < -tick) keep.slOff = 1; /* éloigné ailleurs (cTrader) : on ne le ramène pas de force */
    else {
      const v = lnAt(g, now, F.s.inst), w = ordRound(v, dg);
      if (Number.isFinite(v) && (!(cur > 0) || d * (w - cur) >= Math.max(tick, lnTol(g) / 4))) { if (d * (px - w) > 0) { if (!ledS) job.sl = w; } else notes.push('Le prix a déjà traversé la ligne de ton stop : à toi de décider.'); }
    }
  }
  if (F.f.tp && !F.f.tp.fix && !st.tpOff) {
    const g = folLine(F.f.tp, F.s.inst);
    if (!g) { keep.tpOff = 1; notes.push('Ligne de l’objectif supprimée : il reste où il est.'); }
    else if (!(curT > 0) || (st.tp !== undefined && Math.abs(curT - st.tp) > tick)) keep.tpOff = 1; /* objectif retiré ou changé ailleurs */
    else {
      const v = lnAt(g, now, F.s.inst), w = ordRound(v, dg);
      if (Number.isFinite(v) && d * (w - e) > 0 && Math.abs(w - curT) >= Math.max(tick, lnTol(g) / 4)) { if (d * (w - px) > 0) { if (!ledT) job.tp = w; } else notes.push('Le prix a déjà atteint la ligne de ton objectif : à toi de décider.'); }
    }
  }
  FO.note[id] = notes.join(' ');
  if (st.sl === undefined && cur > 0) keep.sl = cur; if (st.tp === undefined && curT > 0) keep.tp = curT;
  if (Object.keys(keep).length) await folSave(id, keep);
  /* objectif déplacé par le robot : la fiche dit le vrai */
  if (F.f.tp && !st.tpOff && !keep.tpOff && job.tp === undefined && curT > 0) { const t0 = ordFicheOf(id); if (t0 && Math.abs(ordNum(t0.tTarget) - curT) > tick) { const u = { ...t0, tTarget: ordRaw(curT, dg), tpLn: true, updated: new Date().toISOString() }; await dbPut('trades', u); upsert(trades, u); } }
  if ((job.sl === undefined && job.tp === undefined) || now - Math.max(FO.at[id] || 0, st.at || 0) < FO_GAP) return;
  FO.at[id] = now;
  await ordAmendPos(id, job); /* un niveau absent garde sa vraie valeur du moment, pas celle lue plus haut */
  await folSave(id, { at: now, ...(job.sl !== undefined ? { sl: job.sl } : {}), ...(job.tp !== undefined ? { tp: job.tp } : {}) });
  let t = ordFicheOf(id); if (!t) return;
  if (job.sl !== undefined) t = await ordFicheStop(t, ordSlNow(id, job.sl), '', 'ligne') || t;
  if (job.tp !== undefined) { const u = { ...t, tTarget: ordRaw(job.tp, dg), tpLn: true, updated: new Date().toISOString() }; await dbPut('trades', u); upsert(trades, u); } /* l'objectif EST la ligne : pas un « objectif modifié » */
}
async function folOrd(o, F) {
  const k = 'o' + o.orderId, now = Date.now(); if (OR.busy[k] || OR.hold || now - (FO.at[k] || 0) < FO_GAP || now - toTs(F.s.at) < 2e4) return;
  const S = await ordSpecById(o.tradeData.symbolId), dg = ordDg(S), tick = 10 ** -dg, d = ordSide(o.tradeData.tradeSide), e = Number(o.limitPrice || o.stopPrice), cur = Number(o.stopLoss), curT = Number(o.takeProfit), D0 = F.f.D0 || Math.abs(e - cur);
  const fin = lkFin(F.f, F.s.inst), end = fin ? Math.round(fin.t) : 0, had = Number(o.expirationTimestamp) || 0;
  if (fin && F.s.fin !== fin.nm) await ctSave({ orSent: { ...CT.orSent, [F.cid]: { ...F.s, fin: fin.nm } } });
  if (fin && now > end) { FO.at[k] = now; FO.fin = { ...(FO.fin || {}), [F.cid]: 1 }; await ordCancel(String(o.orderId), true, 'fin'); return; } /* biseau fini : l'ordre se désactive (normalement, cTrader l'a déjà retiré à l'heure) */
  const gS = folLine(F.f.sl, F.s.inst), gT = folLine(F.f.tp, F.s.inst), vS = gS ? lnAt(gS, now, F.s.inst) : NaN, vT = gT ? lnAt(gT, now, F.s.inst) : NaN;
  let sl = cur, tp = curT; const ledS = folLed(F.cid, 'S'), ledT = folLed(F.cid, 'T');
  if ((ledS || ledT) && ((F.f.sl && F.s.sl !== cur) || (F.f.tp && curT > 0 && F.s.tp !== curT))) await ctSave({ orSent: { ...CT.orSent, [F.cid]: { ...F.s, sl: cur, ...(curT > 0 ? { tp: curT } : {}) } } }); /* recalé par le robot : stop de départ à jour */
  if (Number.isFinite(vS) && !ledS) { const D = Math.min(D0, d * (e - vS)); if (D >= Math.max(lnTol(gS), D0 / 4)) sl = ordRound(e - d * D, dg); }
  if (Number.isFinite(vT) && !ledT && curT > 0 && d * (vT - e) > lnTol(gT)) tp = ordRound(vT, dg);
  const mv = (a, b, g) => g && Math.abs(a - b) >= Math.max(tick, lnTol(g) / 4); const mvE = end ? Math.abs(end - had) > 6e4 : !!F.s.fin && had > 0; if (!mv(sl, cur, gS) && !mv(tp, curT, gT) && !mvE) return; /* mvE : biseau déplacé, l'heure de fin change avec lui */
  FO.at[k] = now;
  const req = { ctidTraderAccountId: Number(CT.acc), orderId: Number(o.orderId), volume: Number(o.tradeData.volume), stopLoss: sl };
  if (o.limitPrice) req.limitPrice = Number(o.limitPrice); else { req.stopPrice = Number(o.stopPrice); if (Number(o.slippageInPoints) > 0) req.slippageInPoints = Number(o.slippageInPoints); /* un champ absent est effacé : l'écart maximum reste */ }
  if (tp > 0) req.takeProfit = tp; if (end) req.expirationTimestamp = end; else if (had && !F.s.fin) req.expirationTimestamp = had; if (o.trailingStopLoss) req.trailingStopLoss = true;
  const c = await ordC(), r = await c.send(OR_PT.AMEND_ORD, req, 15000); ordExec(r); FO.note[k] = '';
  const s = (CT.orSent || {})[F.cid]; if (s) await ctSave({ orSent: { ...CT.orSent, [F.cid]: { ...s, sl, ...(tp > 0 ? { tp } : {}) } } }); /* stop de départ = celui de l'ordre au moment où il se remplit */
}
/* ligne de la carte « En cours » : ce qui suit quoi, et comment l'arrêter */
const lkFixe = (g, d) => !!(d && g && g.type === 'seg' && g.a && g.b && g.b.t !== g.a.t && d * (g.b.p - g.a.p) * (g.b.t > g.a.t ? 1 : -1) < 0); /* achat et ligne qui descend, vente et ligne qui monte */
function folHtml(x, posId) {
  const F = folOf(x); if (!F || (!posId && F.s.ln)) return '';
  const led = (!F.f.sl || !x.stopLoss || folLed(F.cid, 'S')) && (!F.f.tp || !(Number(x.takeProfit) > 0) || folLed(F.cid, 'T'));
  const st = posId ? folSt(posId) : {}, note = FO.note[posId || 'o' + x.orderId] || '', p = [], d = ordSide(x.tradeData.tradeSide); let fix = '';
  if (F.f.sl && !st.slOff && !x.trailingStopLoss) { const g = folLine(F.f.sl, F.s.inst); if (g && lkFixe(g, d)) fix = `<span>Stop fixe : ta ligne ${d > 0 ? 'descend' : 'monte'}, il ne la suivra pas</span>`; else if (g) p.push(`stop ${F.f.sl.m > 0 ? lkMTxt(F.f.sl.m) + ' pts derrière ' : ''}<b>${lnIc(g)} ${esc(g.nm || (g.type === 'h' ? 'horizontale' : 'oblique'))} ${esc(g.ut)}</b>`); }
  if (F.f.tp && !st.tpOff && Number(x.takeProfit) > 0) { const g = folLine(F.f.tp, F.s.inst); if (g) p.push(`TP <b>${lnIc(g)} ${esc(g.nm || (g.type === 'h' ? 'horizontale' : 'oblique'))} ${esc(g.ut)}</b>`); }
  if (!p.length && !note && !fix) return '';
  return `<div class="or-fol${fix && p.length ? ' two' : ''}">${fix}${p.length ? `<span>Suit ${p.length > 1 ? 'leurs lignes' : 'sa ligne'} : ${p.join(', ')}<small>${led ? 'même appli fermée' : 'tant que l’appli est ouverte'}</small></span>${posId ? `<button type="button" class="linkbtn" data-p-act="unfol" data-pos="${posId}">arrêter</button>` : ''}` : ''}${note ? `<span class="or-bub warn">${esc(note)}</span>` : ''}</div>`;
}
setInterval(() => { folTick().catch(() => { }); }, 15000);
