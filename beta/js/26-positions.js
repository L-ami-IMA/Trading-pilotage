/* ==========================================================================
   POSITIONS OUVERTES : visibles et comptées dès l'entrée, même sans fiche
   Source de vérité = ce que cTrader dit être ouvert maintenant (Reconcile : entrée, stop, objectif, lot),
   lu sur la connexion des ordres (en direct) ou à chaque synchro.
   · position sans fiche → fiche « ⚡ Non préparée » créée seule (source « retro », t.auto = d'où elle vient)
   · une fiche préparée ou saisie peut correspondre → une question, une touche (jamais reliée d'office)
   · une position qui appartient à une fiche (ordre parti de cette fiche) → reliée par la synchro, jamais doublée
   La photographie d'une fiche créée seule n'est jamais « avant l'entrée » : elle compte non préparée, pour de vrai.
   ========================================================================== */
var OP = { at: 0, until: 0, t: 0, busy: false, again: false, no: {}, tries: {}, exCache: null, bookC: null };
const OP_INFLIGHT = 12e4;   /* ordre parti d'une fiche : 2 min pour que la fiche s'enregistre avant de poser une question */

/* ---------- lecture ---------- */
const opSpec = id => { const s = OR.spec[id] || ((CT && CT.orSpec) || {})[id]; if (s) return s; const y = ((CT && CT.syms) || {})[id]; return y && y.name ? { id: Number(id), name: y.name, inst: ctInstr(y.name), digits: y.digits, lotSize: y.lotSize } : null; };
const opCid = c => (/^TP-app (\S+)/.exec(String(c || '')) || [])[1] || '';
/* position cTrader (Reconcile) au même format que ctPositions(), avec son stop et son objectif */
function opNorm(po) {
  const td = po.tradeData || {}, S = opSpec(Number(td.symbolId)), d = ordSide(td.tradeSide); if (!S || !(S.lotSize > 0) || !d) return null;
  const lots = Number(td.volume) / S.lotSize, e = Number(po.price); if (!(lots > 0) || !(e > 0)) return null;
  return { id: String(po.positionId), symId: Number(td.symbolId), symName: S.name, instr: S.inst || ctInstr(S.name), digits: ordDg(S) || 2, dir: d > 0 ? 'Achat' : 'Vente', openTs: Number(td.openTimestamp) || Date.now(), closeTs: null,
    entry: e, entryFirst: e, lots, lotFirst: lots, adds: 0, exit: NaN, partial: false, closedLots: 0, gross: 0, swap: 0, comm: 0, net: 0, closed: false, nDeals: 1,
    stop: Number(po.stopLoss) > 0 ? Number(po.stopLoss) : NaN, target: Number(po.takeProfit) > 0 ? Number(po.takeProfit) : NaN, trail: !!po.trailingStopLoss, cmt: String(td.comment || '') };
}
/* toutes les positions ouvertes connues ; les transactions (synchro) complètent quand le direct n'a pas encore répondu */
function opOpen() {
  if (typeof ctReady !== 'function' || !ctReady()) return [];
  const D = Object.fromEntries(ctPositions().map(p => [p.id, p])), out = {};
  Object.values(OR.pos).forEach(po => {
    const p = opNorm(po); if (!p || (D[p.id] && D[p.id].closed)) return;
    const x = D[p.id]; out[p.id] = x ? { ...x, lots: p.lots, stop: p.stop, target: p.target, trail: p.trail, cmt: p.cmt } : p; /* renforts, prix moyen : les transactions savent */
  });
  Object.values(D).forEach(p => { if (!p.closed && !out[p.id] && p.openTs > OP.at) out[p.id] = { ...p, stop: NaN, target: NaN, cmt: p.cmt || '' }; });
  return Object.values(out).sort((a, b) => a.openTs - b.openTs);
}
/* la fiche d'où l'ordre est parti (pas encore reliée) ; « new » = ordre parti d'une fiche en cours d'enregistrement */
function opOwner(p) {
  const cid = opCid(p.cmt), sent = cid && (CT.orSent || {})[cid];
  const t = trades.find(x => !(x.ct && x.ct.posId) && x.ctOrd && ((cid && x.ctOrd.cid === cid) || String(x.ctOrd.posId || '') === p.id)) || (sent && sent.fid && trades.find(x => x.id === sent.fid && !(x.ct && x.ct.posId)));
  if (t) return t;
  return sent && sent.fid && !trades.some(x => x.id === sent.fid) && Date.now() - toTs(sent.at) < OP_INFLIGHT ? 'new' : null;
}
const opFree = () => { const L = ctLinkedIds(), from = toTs(CT && CT.matchFrom || 0); return CT && CT.matchFrom ? opOpen().filter(p => !L.has(p.id) && p.openTs >= from) : []; };
/* ouvertes, sans fiche reliée, à montrer : l'appli attend ta réponse (ou va créer la fiche dans la seconde) */
const opAsk = () => { try { return opFree().filter(p => opOwner(p) !== 'new'); } catch (e) { return []; } };
const opById = id => { const p = opOpen().find(x => x.id === String(id)); return p || ctPositions().find(x => x.id === String(id)); };
const opRisk = p => { const pv = pvMap()[String(p.instr || '').toUpperCase()], d = sgn(p.dir); return pv && Number.isFinite(p.stop) ? Math.max(0, d * (p.entry - p.stop)) * p.lots * pv : NaN; };

/* ---------- origine de l'entrée ---------- */
const OP_FROM = { line: '📏 entrée sur ligne', app: '📤 depuis l’appli', ext: '🖥 hors appli' };
function opOrigin(p) {
  const cid = opCid(p.cmt), sent = cid ? (CT.orSent || {})[cid] : null, L = Object.values(CT.orLines || {});
  const ln = cid && L.find(s => s.cid === cid || s.rcid === cid || (sent && sent.ln && s.sid === sent.ln));
  const from = ln || (sent && sent.ln) || / L[tbrTBR]\d/.test(p.cmt) ? 'line' : cid ? 'app' : 'ext', plan = typeof ordPlanOf === 'function' ? ordPlanOf(p.cmt) : null;
  const Lc = / L[tbrTBR]\d+[5fh3]\/[^/]*\/[^/]*\/[^/]*\/[^/]*\/([\d.]+)\//.exec(p.cmt), d = sgn(p.dir);
  /* stop prévu à l'envoi : 1 R reste juste même si le robot a déjà remonté le stop appli fermée */
  let s0 = sent && Number.isFinite(Number(sent.sl)) && Number(sent.sl) > 0 ? Number(sent.sl) : NaN;
  const lkD = ln && ln.lk && ln.lk.sl && ln.state !== 'filled' ? lnLkDist(ln, lnAt(lnGeo(ln), p.openTs, ln.inst), p.openTs).slD : 0; /* stop sur sa propre ligne : sa distance au moment de l'entrée */
  const Dm = / D=([\d.]+)/.exec(p.cmt); /* entrée au marché : sa vraie distance est écrite dans l'ordre (un stop resté à son prix n'est pas à la distance prévue) */
  const R = Dm ? +Dm[1] : lkD > 0 ? lkD : ln && ordNum(ln.slD) > 0 ? ordNum(ln.slD) : Lc ? +Lc[1] : plan && plan.R > 0 ? plan.R : NaN;
  if (sent && sent.sc) s0 = p.entry - d * sent.sc.sl; /* scalp : la distance fait foi, le stop part avec l'ordre et se compte depuis le vrai prix d'entrée */
  if ((from === 'line' || !Number.isFinite(s0)) && R > 0) s0 = p.entry - d * R; /* sur ligne : la distance en points fait foi, le prix noté à l'envoi a pu être recalé avec la ligne */
  if (!Number.isFinite(s0) && p.slSent > 0) s0 = p.slSent;
  if (from !== 'line' && sent && sent.fol && sent.fol.sl) { /* stop sur une ligne, ordre rempli appli fermée : le robot l'avait recalé, on relit sa ligne à l'heure de l'entrée */
    const D0 = Number(sent.fol.D0) || Math.abs(p.entry - s0), D = Math.min(D0, d * (p.entry - lkAt(sent.fol.sl, sent.inst, p.openTs))); if (D >= D0 / 4) s0 = p.entry - d * D;
  }
  const R0 = Math.abs(p.entry - s0);
  if (Number.isFinite(p.stop) && (!Number.isFinite(s0) || Math.abs(p.stop - s0) <= 0.05 * R0)) s0 = p.stop; /* même stop, à l'arrondi du remplissage près */
  if (Number.isFinite(s0) && d * (p.entry - s0) <= 0) s0 = NaN; /* vu trop tard, stop déjà au break even ou en gain : le risque de départ est inconnu, on ne l'invente pas */
  const exit = (sent && sent.exit) || (ln && ln.exit) || (plan ? { m: plan.m === 'b' ? 'betrail' : 'trail', d: plan.d, be: plan.be, at: plan.at } : null);
  return { from, cid, sid: ln ? ln.sid : (sent && sent.ln) || '', kind: ln ? ln.kind : '', s0, exit, sf: (ln && ln.sf) || (sent && sent.sf) || null, ag: (ln && ln.ag) || (sent && sent.ag) || null, sc: (sent && sent.sc) || null };
}

/* ---------- fiche créée seule ---------- */
async function opAdopt(p) {
  if (!Number.isFinite(p.stop) && p.slLast > 0) p = { ...p, stop: p.slLast, target: p.tpLast }; /* déjà fermée : ses derniers niveaux, lus chez cTrader */
  const id = `ct-${CT.acc}-${p.id}`, had = trades.find(t => t.id === id) || await dbGet('trades', id).catch(() => null);
  if (had) { upsert(trades, had); return null; } /* déjà créée (autre onglet) */
  const O = opOrigin(p), dg = p.digits, nowIso = new Date().toISOString(), s0 = ordRaw(O.s0, dg), s1 = ordRaw(p.stop, dg);
  let rec = {}; TF.forEach(k => rec[k] = '');
  Object.assign(rec, {
    id, source: 'retro', auto: { at: nowIso, from: O.from, cid: O.cid, sid: O.sid, kind: O.kind },
    tDate: toLocalInput(new Date(p.openTs).toISOString()), tInstrument: p.instr, tDirection: p.dir, tEntryActual: ctRaw(p.entry, dg), tLotActual: ctLots(p.lots), tExecAt: new Date(p.openTs).toISOString(),
    tStop: s0 || s1, stopInit: s0, tTarget: ordRaw(p.target, dg), tSelf: [], tSelfG: [], tPrep: '',
    noMiss: false, quality: false, plan: false, images: [], links: [], close: {}, exitm: {}, created: nowIso, updated: nowIso, closedAt: '', tExitAt: '',
    events: [{ date: nowIso, label: `⚡ Position prise sans fiche · ${OP_FROM[O.from]} · fiche créée seule` }]
  });
  if (p.adds > 0) { rec.tAdds = String(p.adds); rec.tEntryFirst = ctRaw(p.entryFirst, dg); rec.tLotFirst = ctLots(p.lotFirst); }
  if (O.exit && O.exit.m) { rec.tExitMode = O.exit.m; if (O.exit.m === 'trail') rec.tTrailD = String(O.exit.d || 1); if (O.exit.m === 'betrail') { rec.tBeR = String(O.exit.be || 1); rec.tTrailAt = String(O.exit.at || 2); } }
  if (O.sc) { rec.tMode = 'Scalping'; rec.scalp = O.sc; rec.events[0].label = `⚡ Scalp · ${O.sc.min} min au plus · fiche créée seule`; }
  sfToRec(rec, O.sf, nowIso); if (O.ag || Date.now() - p.openTs < 12e4) rec.ag = O.ag || agSnap(); /* pris dans cTrader et vu tout de suite : relevé maintenant */
  if (O.from !== 'ext') rec.ord = { app: true, cid: O.cid, at: rec.tExecAt, kind: O.from === 'line' ? 'line' : 'mkt' };
  const r0 = riskReal(rec); if (s0 && r0 > 0) rec.tRisk = String(+r0.toFixed(2));
  const F = O.sc && O.sc.z && trades.find(t => t.id === O.sc.z.fid && !isExec(t) && !isClosed(t) && !(t.ct && t.ct.posId)); /* scalp pris dans une zone préparée : c'est CETTE fiche qui devient la position, sa photographie reste */
  if (F) { const { tEntryActual, tLotActual, tExecAt, tStop, stopInit, tTarget, scalp, ord } = rec; rec = { ...F, tEntryActual, tLotActual, tExecAt, tStop, stopInit, tTarget, tExitMode: 'tp', scalp, ord, ag: rec.ag, updated: nowIso, events: [...(F.events || []), { date: nowIso, label: `Scalp pris dans ta zone, ${scZTxt(O.sc.z)}, ${O.sc.min} min au plus` }] }; }
  rec.ct = ctSummary(p);
  rec.sits = sitsAt(p.openTs, { retro: !F, ...(F ? { createdTs: thinkTs(toTs(F.created), F.links, F.tInstrument) } : {}), risk: s0 ? riskAtEntry(rec) : NaN, excludeId: rec.id, instr: p.instr, now: Date.now() - p.openTs < 36e5 });
  if (!F) rec.snapshot = await makeSnapshot(rec, false);
  const bp = breachPatch(execBreaches(rec, p.openTs, false), nowIso); if (bp.execBreach) rec.execBreach = bp.execBreach; rec.events.push(...(bp.events || []));
  if (s0 && s1 && s0 !== s1) { Object.assign(rec, { tStop: s1, ...stopLogPatch(rec, s1, nowIso, 'cTrader') }); rec.events.push({ date: nowIso, label: `Stop vu chez cTrader : ${s0} → ${s1}` }); }
  { const st = stopState(rec); if (st.k === 'be' || st.k === 'lock') { rec.tLatent = 'profit'; rec.tSecure = st.k; } }
  await dbPut('trades', rec); upsert(trades, rec);
  return rec;
}

/* fiche préparée, entrée sur ligne : le stop en points suit la ligne, son prix réel diffère donc du prix écrit dans la fiche.
   On prend celui de l'ordre rempli comme stop de départ : ni faux « stop éloigné », ni faux dépassement de risque. */
function opLineStop(t, p0) {
  if (t.auto || t.stopLn || (t.stopLog || []).length) return null;
  const p = opOpen().find(x => x.id === String(p0.id)); if (!p || !Number.isFinite(p.stop) || !p.cmt) return null;
  const O = opOrigin(p), fol = ((CT.orSent || {})[O.cid] || {}).fol; if ((O.from !== 'line' && !(fol && fol.sl)) || !Number.isFinite(O.s0)) return null; /* entrée ou stop sur une ligne */
  const s0 = ordRaw(O.s0, p.digits), s1 = ordRaw(p.stop, p.digits), was = String(t.tStop || ''), at = new Date().toISOString(), patch = { stopLn: true, stopInit: s0, tStop: s1 };
  if (Number.isFinite(p.target)) patch.tTarget = ordRaw(p.target, p.digits);
  if (s1 !== s0) Object.assign(patch, stopLogPatch({ ...t, tStop: s0 }, s1, at, 'cTrader'));
  return { patch, label: Math.abs(num(was) - O.s0) > 10 ** -p.digits ? `Stop de l’ordre rempli : ${s0} (fiche : ${was || '—'}, il suit la ligne)` : '' };
}

/* ---------- mise à jour : appelée dès que cTrader dit quelque chose ---------- */
function opSoon(ms = 1200) { clearTimeout(OP.t); OP.t = setTimeout(() => opRun().catch(() => { }), ms); }
const opTry = (k, n = 3, gap = 2e4) => { const a = OP.tries[k] || { n: 0, at: 0 }; if (a.n >= n || Date.now() - a.at < gap) return false; OP.tries[k] = { n: a.n + 1, at: Date.now() }; return true; };
async function opRun(inSync) {
  if (typeof ctReady !== 'function' || !ctReady() || !db) return;
  if (OP.busy) { OP.again = true; return; }
  OP.busy = true; let sync = false, ch = 0, wait = 0; const made = [];
  try {
    do {
      OP.again = false;
      for (const p of opFree()) {
        const w = opOwner(p);
        if (w === 'new') { wait = Math.max(wait, 3e4); continue; }
        if (w) { if (opTry('own' + p.id)) sync = true; continue; }
        if (!OP.no[p.id] && ctCandidates(p).length) { ch++; continue; } /* la carte pose la question */
        const r = await opAdopt(p); delete OP.no[p.id]; ch++; if (r) made.push(r);
      }
      /* stop bougé appli fermée (robot, suiveur, toi) : la fiche dit le vrai stop, donc le vrai risque */
      if (OP.at) for (const p of opOpen()) {
        const t = trades.find(x => x.ct && String(x.ct.posId) === p.id && !isClosed(x)); if (!t || !(t.auto || (t.ord && t.ord.app)) || !Number.isFinite(p.stop)) continue;
        { const L = opLineStop(t, p); if (L) { const u0 = { ...t, ...L.patch, events: [...(t.events || []), ...(L.label ? [{ date: new Date().toISOString(), label: L.label }] : [])], updated: new Date().toISOString() }; await dbPut('trades', u0); upsert(trades, u0); ch++; continue; } }
        const to = ordRaw(p.stop, p.digits); if (Math.abs(num(t.tStop) - p.stop) < 10 ** -p.digits / 2 || Date.now() - (OR.lastFiche[p.id] || 0) < 5000) continue;
        const nowIso = new Date().toISOString(), u = { ...t, tStop: to, stopInit: t.stopInit || t.snapshot?.fields?.tStop || (String(t.tStop || '').trim() ? t.tStop : sgn(t.tDirection) * (num(t.tEntryActual) - p.stop) > 0 ? to : ''), ...(String(t.tStop || '').trim() ? stopLogPatch(t, to, nowIso, 'cTrader') : {}), updated: nowIso };
        const st = stopState(u); if (st.k === 'be' || st.k === 'lock') { u.tLatent = 'profit'; u.tSecure = st.k; }
        await dbPut('trades', u); upsert(trades, u); ch++;
      }
    } while (OP.again);
    /* fiche encore ouverte ici mais plus chez cTrader : la clôture arrive par la synchro */
    if (OP.at) { const ids = new Set(Object.keys(OR.pos)); if (trades.some(t => t.ct && t.ct.posId && isExec(t) && !isClosed(t) && !ids.has(String(t.ct.posId)) && execTsOf(t) < OP.at && opTry('gone' + t.ct.posId))) sync = true; }
  } finally { OP.busy = false; }
  if (made.length) {
    if (made.length === 1 && made[0].scalp) toast(`Scalp ${made[0].tInstrument} ${made[0].tDirection === 'Achat' ? '▲' : '▼'} ${String(made[0].tLotActual).replace('.', ',')} ouvert, ${made[0].scalp.min} min au plus.`);
    else toast(made.length === 1 ? `⚡ ${made[0].tInstrument} ${made[0].tDirection === 'Achat' ? '▲' : '▼'} ${String(made[0].tLotActual).replace('.', ',')} : position sans fiche, ajoutée à « En cours » et comptée non préparée.` : `⚡ ${made.length} positions sans fiche ajoutées à « En cours », comptées non préparées.`);
    ordVib([20, 40, 20]);
  }
  const sig = opSig(); if ((ch || made.length) && (made.length || sig !== OP.sig)) { OP.sig = sig; if (!inSync) renderAll(); if (typeof ordRenderSoft === 'function') ordRenderSoft(); }
  OP.sig = sig;
  if (sync && !inSync && typeof ctSyncNow === 'function') ctSyncNow(false).catch(() => { });
  if (wait) opSoon(wait);
  apSoon();
  ordEnsure();
}
const opSig = () => opAsk().map(p => p.id).join() + '|' + trades.filter(t => isExec(t) && !isClosed(t)).map(t => t.id + t.tStop).join();
/* cTrader a donné la liste complète : elle remplace ce qu'on croyait savoir */
function opSeen(ms) { OP.at = Date.now(); OP.until = 0; OP.exCache = null; opSoon(ms === undefined ? 300 : ms); }
/* pendant la synchro, si la connexion des ordres est fermée : même lecture, sur la connexion de la synchro */
async function opSyncRead(c) {
  if (OR.c) { OP.exCache = null; return opRun(true); }
  try {
    const R = await c.send(OR_PT.RECONCILE, { ctidTraderAccountId: Number(CT.acc) }, 15000);
    if (!OR.c) { OR.pos = Object.fromEntries((R.position || []).map(p => [String(p.positionId), p])); OP.at = Date.now(); Object.values(OR.pos).forEach(ogMemo); }
  } catch (e) { /* pas de réponse : les transactions suffisent pour montrer la position (stop inconnu) */ }
  OP.exCache = null; await opRun(true);
}
/* connexion gardée tant qu'une position est ouverte (appli visible) ; coup d'œil à chaque ouverture ou retour */
const opNeed = () => Date.now() < OP.until || trades.some(t => t.ct && t.ct.posId && isExec(t) && !isClosed(t)) || Object.keys(OR.pos).length > 0 || ordListOrds().length > 0 || rsList().length > 0; /* un ordre qui attend : son déclenchement doit se voir aussi */
function opPeek() { if (typeof ordOn !== 'function' || !ordOn() || document.hidden) return; OP.until = Date.now() + 2e4; ordEnsure(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) opPeek(); });

/* ---------- comptes du jour : une position cTrader pas encore reliée compte aussi ---------- */
function opLoose(exT, at) {
  if (typeof ctReady !== 'function' || !ctReady()) return [];
  const now = Date.now(), key = [CT.deals, CT.matchFrom, trades, trades.length, OR.pos];
  let L = OP.exCache && now - OP.exCache.at < 1000 && key.every((x, i) => x === OP.exCache.key[i]) ? OP.exCache.L : null;
  if (!L) { const A = opAsk(), ids = new Set(A.map(p => p.id)); L = [...A, ...ctPending().filter(p => p.closed && !ids.has(p.id))]; OP.exCache = { at: now, key, L }; }
  const k = ctLinkedIds(); L = L.filter(p => !k.has(p.id));
  if (!exT) return L;
  /* la position qu'on est justement en train d'enregistrer ne se compte pas elle-même */
  const own = L.filter(p => String(p.instr).toUpperCase() === String(exT.tInstrument || '').trim().toUpperCase() && (!exT.tDirection || p.dir === exT.tDirection) && Math.abs(p.openTs - at) < 15 * 6e4).sort((a, b) => Math.abs(a.openTs - at) - Math.abs(b.openTs - at))[0];
  return own ? L.filter(p => p !== own) : L;
}
function opDay(k, cut, exT) {
  const live = cut === Infinity, o = { n: 0, pnl: 0, exposed: 0, unk: 0 };
  let L = []; try { L = opLoose(exT, live ? Date.now() : cut); } catch (e) { console.warn('positions cTrader illisibles', e); } /* une donnée cTrader imprévue ne doit jamais casser l'écran */
  L.forEach(p => {
    if (!(p.openTs < cut)) return;
    if (dayOf(p.openTs) === k) o.n++;
    if (p.closed && p.closeTs < cut) { if (dayOf(p.closeTs) === k) o.pnl += p.net; }
    else { const r = opRisk(p); if (Number.isFinite(r)) o.exposed += r; else o.unk++; }
  });
  return o;
}

/* ---------- ticket : l'ensemble, pas seulement le trade en cours ---------- */
function opBook(fid) {
  const c = OP.bookC; if (c && c.fid === fid && Date.now() - c.at < 900) return c.B;
  const ds = dayStats(), open = trades.filter(t => isExec(t) && !isClosed(t)), ask = opAsk(), pv = pvMap();
  const unk = open.filter(t => { const r = riskOpen(t); return !r.v && stopState(t).k === 'unk'; }).length + ask.filter(p => !Number.isFinite(opRisk(p))).length;
  const mine = trades.find(t => t.id === fid)?.ctOrd, A = [];
  (typeof lnList === 'function' ? lnList() : []).forEach(s => { if (!fid || s.fid !== fid) A.push(ordNum(s.slD) * lnLot(s) * (pv[String(s.inst || '').toUpperCase()] || 0)); });
  ordListOrds().forEach(o => { const S = OR.spec[Number(o.tradeData.symbolId)]; if (!S || (mine && String(mine.orderId) === String(o.orderId))) return; A.push(Math.abs(Number(o.limitPrice || o.stopPrice) - Number(o.stopLoss || NaN)) * Number(o.tradeData.volume) / S.lotSize * (pv[String(S.inst || '').toUpperCase()] || 0)); });
  const B = { n: open.length + ask.length, eur: ds.exposed, est: ds.expEst, unk, wait: A.length, waitEur: A.reduce((a, v) => a + (Number.isFinite(v) ? v : 0), 0), day: ds.n, loss: Math.max(0, -ds.pnl) + pgLock(ds.pnl), F: pgDayF(), lim: dayStopLine(), mp: dayMaxPos() };
  OP.bookC = { at: Date.now(), fid, B }; return B;
}
const opEur = v => (Math.abs(v) < 10 ? fmM(v) : flM(v)) + ' ' + cuS(); /* petits risques au centime : 0,5 € et non 1 € */
/* ce que le journal compterait comme un écart, et que le ticket ne disait pas : pause, série de pertes, faute plus tôt dans la journée (1/1). La même fonction que lui (`execBreaches`), donc jamais deux avis.
   Avant : une fiche prête, prise pendant la pause après une perte, partait en 0,8 s sans un mot, puis était notée « entrée hors limites ». Gardé une seconde : le ticket se recalcule à chaque prix */
const OP_BR = [[/^pause active \((\d+) min\)/, m => `Pause, encore ${m[1]} min`, 1], [/^pause après perte \((\d+) min\)/, m => `Pause après ta perte, encore ${m[1]} min`, 1], [/^série de (\d+) pertes/, m => `${m[1]} pertes de suite`], [/^faible avantage/, () => 'Faible avantage après une séquence à risque'],
  [/^stop éloigné plus tôt/, () => 'Stop éloigné plus tôt aujourd’hui'], [/^renfort hors règle plus tôt/, () => 'Renfort hors règle plus tôt aujourd’hui'], [/^entrée hors limites plus tôt/, () => 'Déjà une entrée hors limites aujourd’hui']];
function opBreach(T) {
  if (!T.side || T.scalp || T.mode === 'plan') return null; const now = Date.now(), k = [T.fid, T.side, T.inst, T.type, !!T.ln].join('|'), C = OP.brC; if (C && C.k === k && now - C.at < 1000 && C.tr === trades && C.n === trades.length && C.ac === acts) return C.v;
  const t = T.fid && trades.find(x => x.id === T.fid), br = execBreaches({ id: t ? t.id : '', tInstrument: T.inst, tDirection: T.side > 0 ? 'Achat' : 'Vente', tProba: t ? t.tProba : T.from === 'prep' && $('tProba') ? $('tProba').value : '' }, undefined, true);
  const L = br.map(x => { for (const [re, f, p] of OP_BR) { const m = re.exec(x); if (m) return { t: f(m), p }; } return null; }).filter(Boolean), wait = T.type === 'px' || !!T.ln, hard = L.filter(x => !x.p), say = A => A.map((x, i) => i ? x.t[0].toLowerCase() + x.t.slice(1) : x.t).join(', ');
  const v = !L.length ? null : !wait ? { t: `${say(L)} : cette entrée sera un écart`, heavy: 1 } : hard.length ? { t: `${say(L)} : si elle part aujourd’hui, ce sera un écart`, heavy: 1 } : { t: `${say(L)} : si elle part avant, ce sera un écart` };
  OP.brC = { k, at: now, tr: trades, n: trades.length, ac: acts, v }; return v;
}
function opWarn(T, risk) {
  const B = opBook(T.fid && T.fid !== '__new' ? T.fid : ''), out = [], eur = opEur;
  if (T.from === 'prep' && T.fid === '__new' && opPrepCur() && lnActive(opPrepCur())) out.push({ t: 'Une entrée attend déjà ta ligne : ce serait un 2ᵉ ordre', heavy: 1 });
  if (B.n || B.wait) out.push({ info: 1, t: [B.n ? `${B.n} ouverte${B.n > 1 ? 's' : ''}, ${B.unk && !B.eur ? 'risque inconnu' : `${expTxt(B.eur, B.est || B.unk ? '≥ ' : '')}`}` : '', B.wait ? `${B.wait} qui ${B.wait > 1 ? 'attendent' : 'attend'}, ${eur(B.waitEur)}` : ''].filter(Boolean).join(' et ') + (B.lim ? `. Reste ${eur(Math.max(0, B.lim - B.loss - B.eur - B.waitEur))}${B.F === null ? ` sur ${eur(B.lim)}` : ` avant ta ligne d’arrêt (${dayLineTxt()})`}` : '') });
  if ((settings.dayLog || {})[todayKey()]) out.push({ t: `${dayVol() ? 'Tu as arrêté ta journée' : 'Journée close'} : cette entrée sera un écart`, heavy: 1 });
  { const b = opBreach(T); if (b) out.push(b); }
  if (B.mp && B.day + B.wait >= B.mp) out.push({ t: `Position ${B.day + B.wait + 1} du jour > ton max ${B.mp}`, heavy: 1, room: 1 });
  if (B.lim) {
    const worst = B.loss + B.eur + B.waitEur + (Number.isFinite(risk) ? risk : 0);
    if (B.F !== null && B.loss >= B.lim - .004) out.push({ t: pgBlock(), heavy: 1 });
    else if (B.F !== null && worst > B.lim + .5) out.push({ t: `Au pire, ta journée passerait ${eur(worst - B.lim)} sous ta ligne d’arrêt (${dayLineTxt()})`, heavy: 1, room: 1, ...pgFit(T, risk, risk - (worst - B.lim)) });
    else if (B.loss >= B.lim) out.push({ t: `Ligne d’arrêt du jour atteinte (−${eur(B.lim)})`, heavy: 1 });
    else if (worst > B.lim + 0.5) out.push({ t: `Pire cas −${eur(worst)} > ta ligne d’arrêt −${eur(B.lim)}`, heavy: 1, room: 1, ...pgFit(T, risk, risk - (worst - B.lim)) });
  }
  return out;
}

/* ---------- affichage ---------- */
const opTag = t => t.scalp ? `<span class="op-tag">Scalp · ${t.scalp.min} min au plus</span>` : t.auto ? `<span class="op-tag">⚡ Non préparée · ${OP_FROM[t.auto.from] || OP_FROM.ext}</span>` : '';
/* dernier état connu : dit seulement quand ce n'est pas du direct */
function opFreshHtml() {
  if (typeof ctReady !== 'function' || !ctReady() || OR.c || !OP.at || Date.now() - OP.at < 3 * 6e4) return '';
  return ctNowRow(`📶 Pas en direct · état cTrader ${esc(ago(new Date(OP.at).toISOString()))}`);
}
const opPx = v => { const n = num(v); return Number.isFinite(n) ? n.toLocaleString('fr-FR', { minimumFractionDigits: Math.min(5, (String(v).trim().split(/[.,]/)[1] || '').length), maximumFractionDigits: 5 }) : ''; };
const pxTxt = v => opPx(v) || String(v ?? '').trim() || '—'; /* un prix s'écrit pareil sur tous les écrans : 24 280 */
function opRow(o) {
  return `<button type="button" class="ln-home op-row ${o.cls}" ${o.attr}><span class="lh-ic">${o.d > 0 ? '<span class="dir-buy">▲</span>' : '<span class="dir-sell">▼</span>'}</span>
    <span class="lh-t"><b>${esc(o.inst)} ${o.d > 0 ? 'achat' : 'vente'} · ${esc(String(o.lot).replace('.', ','))} lot${num(o.lot) >= 2 ? 's' : ''}</b><span class="op-px">➜ ${esc(o.e)} <i>⛔ ${esc(o.s || 'aucun stop vu')}</i> ${o.badge}</span><small>depuis ${esc(fmtDur((Date.now() - o.ts) / 6e4))} · ${o.sub}</small></span><span class="lh-go">›</span></button>`;
}
function opRiskBadge(v, st) { return st && (st.k === 'be' || st.k === 'lock') ? `<b class="tc-ok">${st.label}</b>` : Number.isFinite(v) && v > 0 ? `<b class="tc-bad">risque ${opEur(v)}</b>` : '<b class="tc-warn">risque inconnu</b>'; }
/* position dont on ne sait pas encore quelle fiche la raconte : sa ligne au Journal (le reste de « En cours » : mlJournal, 61) */
const opAskRows = A => A.map(p => opRow({ cls: 'toask', attr: 'data-op-ask', d: sgn(p.dir), inst: p.instr, lot: ctLots(p.lots), e: opPx(ctRaw(p.entry, p.digits)), s: opPx(ctRaw(p.stop, p.digits)), badge: opRiskBadge(opRisk(p)), ts: p.openTs, sub: '<b class="tc-warn">❓ quelle fiche ? touche pour répondre</b>' })).join('');
const opAskHtml = () => opAsk().map(ctCardHtml).join('');
document.addEventListener('click', async e => {
  const r = e.target.closest('[data-op-t]'), a = e.target.closest('[data-op-ask]'), n = e.target.closest('[data-op-none]'), p = e.target.closest('[data-ln-prep]');
  if (r) { showT(r.dataset.opT); return; }
  if (a) { hmGo('live'); return; }
  if (n) { const c = n.closest('[data-ctpos]'); n.disabled = true; n.textContent = '⏳ Création…'; OP.no[c.dataset.ctpos] = 1; await opRun(); const t = trades.find(x => x.ct && String(x.ct.posId) === c.dataset.ctpos); if (t) goHomeTo(t.id); else renderAll(); return; }
  if (p) { e.preventDefault(); e.stopPropagation(); opPrepStart(p.dataset.lnPrep, p); }
});

/* ---------- carte « En cours » : prix en direct et clôture réelle ---------- */
/* ouverte chez cTrader et modifiable d'ici : les boutons agissent chez cTrader (sinon : anciens boutons qui notent) */
const opLinked = t => !!(t && t.ct && t.ct.posId && isExec(t) && !isClosed(t) && typeof ordAvail === 'function' && ordAvail() && CT.ordPerm !== 'ro');
function opNowR(t) { /* prix de sortie possible maintenant (vente : ask, achat : bid), en R du risque de départ */
  if (!OR.c || !(t.ct && t.ct.posId) || isClosed(t)) return NaN;
  const q = ordQuote(Number(t.ct.symId)), d = sgn(t.tDirection), px = d > 0 ? q.bid : q.ask, e = num(t.tEntryActual), s0 = num(stop0(t) || t.tStop);
  return Number.isFinite(px) && d && Math.abs(e - s0) > 0 ? d * (px - e) / Math.abs(e - s0) : NaN;
}
const opRuler = t => posRuler(t, { live: true, now: opNowR(t) }) + (opLinked(t) && !Number.isFinite(opNowR(t)) ? '<small class="hint op-wait">📶 Prix en direct en attente…</small>' : '');
let opTickAt = 0, opTickT = 0;
/* le graphique couvre tout l'écran : ce qui est derrière n'a pas à suivre chaque prix */
const opHid = el => (CV.on && !el.closest(".cv,.or-sheet")) || !el.offsetParent;
/* CHIFFRES EN DIRECT SANS SECOUSSE (31/12, sa remarque) : remplacer des éléments, même trois, fait recalculer le style de TOUTE la page (`:has` dans app.css), 40 à 50 ms deux fois par seconde
   dès qu'une position est ouverte : un toucher attendait son tour. Même dessin → seules les valeurs changent (attributs, texte), 0,5 ms. Dessin différent → remplacé, comme avant. */
const LIVE_T = document.createElement('template');
const liveSame = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && a.childNodes.length === b.childNodes.length && [...a.childNodes].every((c, i) => liveSame(c, b.childNodes[i]));
function livePatch(a, b) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  a.childNodes.forEach((c, i) => livePatch(c, b.childNodes[i]));
}
function liveSet(el, h) {
  if (el.__h === h) return; el.__h = h; LIVE_T.innerHTML = h; const A = [...el.childNodes], B = [...LIVE_T.content.childNodes];
  if (A.length === B.length && A.every((a, i) => liveSame(a, B[i]))) A.forEach((a, i) => livePatch(a, B[i])); else el.innerHTML = h; LIVE_T.innerHTML = '';
}
function opLiveTick() { /* 2 fois par seconde au plus, et seulement les barres visibles */
  const w = 500 - (Date.now() - opTickAt); if (w > 0) { if (!opTickT) opTickT = setTimeout(() => { opTickT = 0; opLiveTick(); }, w); return; }
  opTickAt = Date.now();
  document.querySelectorAll('[data-lvr]').forEach(el => { if (opHid(el)) return; const t = trades.find(x => x.id === el.dataset.lvr); if (!t || isClosed(t)) return; liveSet(el, opRuler(t)); });
  document.querySelectorAll('[data-lvt]').forEach(el => { if (opHid(el)) return; const t = trades.find(x => x.id === el.dataset.lvt); if (t && !isClosed(t) && opLinked(t)) liveSet(el, trHome(t)); }); /* sortie prévue : étapes et gardien, au même rythme (41) */
  flTick(); /* le film en direct (88) */
  mlLive();
}
function opCloseIn(t) {
  const id = String(t.ct.posId), po = OR.pos[id], S = opSpec(Number(t.ct.symId)), b = OR.busy[id];
  if (b) return `<div class="or-sending">⏳ ${b === 'half' || b === 'close' ? 'Clôture' : 'Envoi'} chez cTrader…</div>`;
  if (OR.c && OR.rec === OR.gen && !po) return '<div class="or-sending">✅ Fermée chez cTrader · ta fiche se complète…</div>';
  const vol = po ? Number(po.tradeData.volume) : S && S.lotSize ? Math.round((num(t.tLotActual) - (Number(t.ct.closedLots) || 0)) * S.lotSize) : 0, half = ordHalfVol(vol, S);
  return `${cwPlanHtml(t)}${half ? `<button type="button" class="or-hold sm out" data-hold="phalf" data-pos="${id}" data-ms="900"><span class="or-hold-fill"></span><b>Clôturer ½</b><small>maintiens</small></button>` : '<button type="button" class="or-hold sm off" disabled><b>½ impossible</b><small>lot minimum</small></button>'}<button type="button" class="or-hold sm out" data-hold="pclose" data-pos="${id}" data-ms="900"><span class="or-hold-fill"></span><b>Clôturer tout</b><small>maintiens</small></button>`;
}
const opCloseHtml = t => `<div class="or-closes op-close" data-opc="${esc(t.ct.posId)}">${opCloseIn(t)}</div>`;
function opCloseDraw(posId) { const t = ordFicheOf(posId); if (t) document.querySelectorAll(`[data-opc="${posId}"]`).forEach(el => { el.innerHTML = opCloseIn(t); }); }
document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('.op-close')) ordHoldStart(e); });
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.op-close')) e.preventDefault(); });
/* « ↕ Stop / TP » : la console s'ouvre sur cette position, stop et objectif prêts à modifier chez cTrader */
async function opEditStop(posId) {
  posId = String(posId); ordOpen({ tab: 'pos', fresh: false });
  try { await ordC(); if (!OR.pos[posId] || OR.rec !== OR.gen) await ordReconcile(); } catch (e) { toast(ordHuman(e), true); return; }
  if (!OR.pos[posId]) { toast('Cette position n’est plus ouverte chez cTrader : je complète ta fiche.'); ctSyncNow(false); return; }
  if (!OR.edit || OR.edit.pos !== posId) ordPosAct('edit', posId);
  setTimeout(() => document.querySelector(`[data-opos="${posId}"]`)?.scrollIntoView({ block: 'nearest' }), 60);
}
document.addEventListener('click', e => { const x = e.target.closest && e.target.closest('[data-op-edit]'); if (x && e.target.closest('#cStopF,#cTargetF')) opEditStop(x.dataset.opEdit); });

/* ---------- « 📈 Graph » : le graphique ouvert sur CETTE position ---------- */
/* instrument de la position, entrée / stop / objectif dans l'échelle, et une UT où la bougie d'entrée est à l'écran */
function opGraph(t) {
  if (!t) return;
  const inst = String(t.tInstrument || '').trim(); if (!inst) { toast('Instrument manquant dans la fiche.', true); return; }
  if (OR.sheet) ordClose();
  const po = t.ct && OR.pos[String(t.ct.posId)], pend = !isExec(t) && t.ctOrd, V = (po ? [po.price, po.stopLoss, po.takeProfit] : [pend ? t.ctOrd.price : t.tEntryActual || t.tEntryPlan, t.tStop, t.tTarget]).map(ordNum).filter(v => v > 0);
  OR.posFit = { inst: inst.toUpperCase(), v: V }; ML.s = po ? String(t.ct.posId) : pend && t.ctOrd.orderId ? 'o' + t.ctOrd.orderId : ''; /* plusieurs sur cet instrument : c'est elle qui est montrée */
  chartOpen();
  const age = isExec(t) ? Date.now() - execTsOf(t) : 0, L = CV_UT6.slice().reverse(); /* M5 → W1 */
  let i = Math.max(0, L.indexOf(CV.ut));
  while (i < L.length - 1 && age / cvPer(L[i]) > (innerWidth - CV_AX) / cvBwFor(L[i]) * 0.8) i++;
  cvSet(inst, L[i]); CV.off = 0; CV.ym = null; CV.sel = null; CV.tool = null; cvDrChrome(); cvDirty();
}
function opOrderGo(id) { const t = trades.find(x => x.id === id); if (!t) return; ordVib(8); editT(t, 'go'); if ($('tId').value !== id) return; setTimeout(() => { if (!$('btnExecuted').classList.contains('off')) $('btnExecuted').click(); }, 140); }
document.addEventListener('click', e => {
  const g = e.target.closest('[data-graph-t]'), o = e.target.closest('[data-ord-manage]'), p = e.target.closest('[data-ord-go]');
  if (g) { e.stopPropagation(); ordVib(8); opGraph(trades.find(t => t.id === g.dataset.graphT)); return; }
  if (o) { const t = trades.find(x => x.id === o.dataset.ordManage), s = t && lnList().find(x => x.fid === t.id); const rv = t && rsOfFid(t.id); if (rv) mlShow('r' + rv.id); else if (s) mlShow('l' + s.sid); else if (t && t.ctOrd && t.ctOrd.orderId) mlShow('o' + t.ctOrd.orderId); else ordOpen({ tab: 'pos', fresh: false }); return; } /* sa carte, pas la liste entière */
  /* fiche prête : directement le ticket si tout est encore vert, sinon l'endroit qui bloque */
  if (p) opOrderGo(p.dataset.ordGo);
});

/* ---------- préparer AVANT le déclenchement d'une entrée armée ---------- */
const opLn = sid => ((CT && CT.orLines) || {})[sid];
const opPrepBtn = s => s.fid ? '' : `<button type="button" class="op-prep" data-ln-prep="${s.sid}">${CT.prepLn && CT.prepLn.sid === s.sid ? 'Reprendre ma fiche' : 'Préparer avant le déclenchement'}</button>`;
function opPrepCur() { /* entrée armée pour laquelle la fiche affichée est en cours d'écriture */
  const P = CT && CT.prepLn; if (!P || $('tId').value) return null; const s = opLn(P.sid); if (!s || s.fid) return null;
  return String($('tInstrument').value).trim().toUpperCase() === String(s.inst).toUpperCase() && sgn($('tDirection').value) === s.side ? s : null;
}
const opLnAuto = s => trades.find(t => t.auto && ((t.auto.sid && t.auto.sid === s.sid) || (s.cid && t.auto.cid === s.cid)));
const opLnLate = s => s.state === 'filled' || !!lnPosOf(s.cid) || !!opLnAuto(s);
function opPrepClear() { if (CT && CT.prepLn) ctSave({ prepLn: null }).catch(() => { }); }
async function opPrepStart(sid, btn) {
  const s = opLn(sid); if (!s) return;
  if (OR.sheet) ordClose(); if (typeof chartClose === 'function' && typeof CV !== 'undefined' && CV.on) chartClose();
  const show = () => { go('prepare'); prepShow(); opPrepBan(); setPTab('state'); setTimeout(() => { opPrepBan(); const el = $('lnPrepBan'); if (el && el.offsetParent) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - (typeof kbTop === 'function' ? kbTop() : 120) - 70), behavior: 'smooth' }); }, 120); };
  if (opPrepCur() === s) return show();
  if (!fuFree()) return; clearT(); /* l'idée en cours est gardée, plus rien à confirmer */
  const dg = ordDg(opSpec(s.symId)) || 2, g = lnGeo(s), L = g ? lnAt(g, Date.now(), s.inst) : NaN, tpD = lnTpD(s), pv = pvMap()[String(s.inst).toUpperCase()], X = s.exit || {}, set = (k, v) => { if (v !== undefined && v !== '' && v !== null) $(k).value = v; };
  set('tInstrument', s.inst); set('tDirection', s.side > 0 ? 'Achat' : 'Vente'); set('tLotPlan', ordRaw(lnLot(s), 3));
  if (Number.isFinite(L)) { set('tEntryPlan', ordRaw(L, dg)); set('tStop', ordRaw(L - s.side * s.slD, dg)); if (tpD > 0) set('tTarget', ordRaw(L + s.side * tpD, dg)); }
  { const F = ORD_PLF.t; lkWrite(F, 'price', { did: s.did, geo: s.geo }, s.inst); if (s.lk) { lkWrite(F, 'sl', s.lk.sl, s.inst); lkWrite(F, 'tp', s.lk.tp, s.inst); } }
  if (pv) set('tRisk', String(Math.ceil(s.slD * lnLot(s) * pv * 100 - 1e-6) / 100)); /* arrondi au-dessus : 0,422 € n'est pas « au-delà de 0,42 » */
  if (X.m) { set('tExitMode', X.m); if (X.m === 'trail') set('tTrailD', String(X.d || 1)); if (X.m === 'betrail') { set('tBeR', String(X.be || 1)); set('tTrailAt', String(X.at || 2)); } }
  sfToFiche(s.sf, sfKnown({ ln: { geo: g || s.geo, kind: s.kind } }));
  await ctSave({ prepLn: { sid, at: new Date().toISOString() } });
  ['tInstrument', 'tDirection', 'tExitMode'].forEach(k => $(k).dispatchEvent(new Event('change', { bubbles: true })));
  if (typeof syncSeg === 'function') syncSeg();
  updatePrepareStatus(); saveDraftT(); show();
}
function opPrepBan() {
  const el = $('lnPrepBan'); if (!el) return; const s = opPrepCur();
  const h = !s ? '' : (() => { const w = `${esc(s.inst)} ${s.side > 0 ? '▲' : '▼'} ${ordLotTxt(lnLot(s))} · ${LN_KIND[s.kind]}`;
    return opLnLate(s) ? `<div class="op-ban late"><b>⚡ Déjà déclenchée : ${w}</b><span>Elle compte non préparée. Ce que tu écris ici complétera sa fiche.</span></div>`
      : !lnActive(s) ? `<div class="op-ban"><b>⌛ Entrée plus armée : ${w}</b><span>Ta fiche reste une préparation normale.</span></div>`
      : `<div class="op-ban ok"><b>🎯 Entrée armée : ${w}</b><span>Enregistre ta fiche avant le déclenchement : la position comptera préparée. L’ordre est déjà armé, rien à renvoyer.</span></div>`; })();
  if (el._h !== h) { el._h = h; el.innerHTML = h; }
}
/* à l'enregistrement de la fiche : reliée à l'entrée armée, ou fondue dans la fiche « non préparée » si la ligne a déjà déclenché */
async function opPrepSave(record) {
  const s = opPrepCur(); if (!s) return null;
  if (opLnLate(s)) {
    let t = opLnAuto(s);
    if (!t) { const po = lnPosOf(s.cid); if (po) OP.no[String(po.positionId)] = 1; await opRun(); t = opLnAuto(s); }
    if (!t) { record.source = 'retro'; record.events.push({ date: record.updated, label: '⚡ Fiche écrite après le déclenchement de l’entrée sur ligne : ne compte pas comme préparation' }); return { late: true }; }
    const u = { ...t }, blank = v => v === undefined || v === null || v === '' || v === false || (Array.isArray(v) && !v.length);
    [...TF.filter(k => !['tDate', 'tEntryActual', 'tLotActual', 'tExitActual'].includes(k)), 'noMiss', 'quality', 'plan', 'links', 'tSelf', 'uts'].forEach(k => { if (blank(u[k]) && !blank(record[k])) u[k] = record[k]; });
    u.images = [...(t.images || []), ...(record.images || [])]; u.updated = record.updated;
    u.events = [...(t.events || []), { date: record.updated, label: '📋 Contexte écrit après le déclenchement : gardé, mais la position reste non préparée' }];
    await dbPut('trades', u); upsert(trades, u); return { merged: u };
  }
  if (!lnActive(s)) return null;
  const cid = s.cid || s.sid;
  record.ctOrd = { orderId: s.orderId || '', cid, kind: 'line', price: record.tEntryPlan, lot: ordRaw(lnLot(s), 3), at: s.at, status: s.state === 'placed' ? 'pending' : 'armed', ln: { kind: s.kind, ut: s.ut, minN: s.minN, sid: s.sid } };
  record.ord = { app: true, cid, at: s.at, kind: 'line' };
  record.events.push({ date: record.updated, label: '🎯 Reliée à ton entrée armée sur ligne, avant son déclenchement' });
  const df = []; if (Math.abs(num(record.tLotPlan) - lnLot(s)) > 1e-9) df.push(`lot ${ordLotTxt(lnLot(s))}`); { const D = Math.abs(num(record.tEntryPlan) - num(record.tStop)); if (Number.isFinite(D) && Math.abs(D - s.slD) > Math.max(1, 0.05 * s.slD)) df.push(`stop à ${ordFmt(s.slD, 0)} pts`); }
  return { armed: s, diff: df };
}
async function opPrepLinked(s, id) {
  const c = opLn(s.sid); if (c) await lnSave(c, { fid: id });
  const k = (opLn(s.sid) || s).cid, S = (CT.orSent || {})[k]; if (k && S) await ctSave({ orSent: { ...CT.orSent, [k]: { ...S, fid: id } } });
}
setInterval(() => { try { if (curPage === 'prepare') opPrepBan(); } catch (e) { } }, 2000);
