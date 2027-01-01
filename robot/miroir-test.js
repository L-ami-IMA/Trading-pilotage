// Miroir JS du robot (robot/TradingPilotage.cs) pour les tests : à injecter après le faux serveur cTrader (window.__FK).
// Miroir JS ligne à ligne de robot/TradingPilotage.cs, branché sur le faux serveur (__FK).
// But : vérifier le protocole appli ↔ robot (commentaires, ordres garés, battement, pilote) de bout en bout.
(() => {
  const S = () => window.__FK;
  const AppTag = 'TP-app ', HbLabel = 'TP-robot', HbComment = window.__RB_OLD ? 'TP-robot coeur v1' : window.__RB_V3 ? 'TP-robot coeur v3' : window.__RB_V4 ? 'TP-robot coeur v4' : window.__RB_V5 ? 'TP-robot coeur v5' : window.__RB_V6 ? 'TP-robot coeur v6' : window.__RB_V7 ? 'TP-robot coeur v7' : window.__RB_V8 ? 'TP-robot coeur v8' : window.__RB_V9 ? 'TP-robot coeur v9' : window.__RB_V10 ? 'TP-robot coeur v10' : 'TP-robot coeur v11', V5 = !window.__RB_OLD && !window.__RB_V3 && !window.__RB_V4, V6 = V5 && !window.__RB_V5, V7 = V6 && !window.__RB_V6, V8 = V7 && !window.__RB_V7, V9 = V8 && !window.__RB_V8, V10 = V9 && !window.__RB_V9, V11 = V10 && !window.__RB_V10, GainTag = 'TP-suiv ', ExitTag = 'TP-sortie ', Late = 5 * 6e4, PlaceTag = 'TP-place ', DuoTag = 'TP-duo ', HourTag = 'TP-heure ', RuleTag = 'TP-regle ', NetTag = 'TP-filet ', SpreadPct = 25, StopTag = 'TP-stop ', FolTag = 'TP-suit ', CapTag = 'TP-ligne ', CutTag = 'TP-coupe ', FolGapSec = 120, OrphanSec = 60;
  const Minute = 6e4, Hour = 36e5, Day = 864e5, Week = 7 * Day, Gtd = 15 * Minute;
  const R = window.__RB = { on: false, log: [], sec: 0, hbNext: 0, posWait: {}, posFails: {}, ordWait: {}, ordFails: {}, said: {}, folNext: {}, orphan: {}, lastSl: {}, lastTp: {}, clWait: {}, clFails: {}, wide: new Set(), netIds: new Set(), netDay: -1, netSec: 0, deny: new Set(), gone: new Set(), plans: {}, resKey: '', resAt: 0, realR: {} };
  const Print = m => { R.log.push(m); };
  const Say = (k, m) => { if (R.said[k] === m) return; R.said[k] = m; Print(m); };
  const now = () => Date.now();
  const sym = () => ({ Digits: 2, PipSize: 1, Bid: S().px, Ask: S().px + (S().spread || 1), VolumeInUnitsMin: 0.01, LotSize: 1, PipValue: S().pipValue || 1 });
  const bc = (pt, p) => S().socks.forEach(s => s.out(pt, p));
  // vues « cAlgo » des objets du faux serveur
  const P = po => ({ Id: po.positionId, Comment: po.tradeData.comment, TradeType: po.tradeData.tradeSide === 1 ? 'Buy' : 'Sell', EntryPrice: po.price, EntryTime: po.tradeData.openTimestamp, StopLoss: po.stopLoss == null ? null : po.stopLoss, TakeProfit: po.takeProfit == null ? null : po.takeProfit, HasTrailingStop: !!po.trailingStopLoss, raw: po });
  const O = o => ({ Id: o.orderId, Comment: o.tradeData.comment, Label: o.tradeData.label, TargetPrice: o.limitPrice || o.stopPrice, StopLoss: o.stopLoss, TakeProfit: o.takeProfit, ExpirationTime: o.expirationTimestamp || null, VolumeInUnits: o.tradeData.volume / 100, raw: o });
  const Positions = () => Object.values(S().pos).map(P);
  const PendingOrders = () => Object.values(S().ord).map(O);
  // opérations de trading (comme cAlgo : synchrones, résultat IsSuccessful)
  function ModifyPosition(p, sl, tp, trail) { const po = S().pos[p.Id]; if (!po) return { ok: false, err: 'EntityNotFound' }; const n = { ...po, stopLoss: sl, takeProfit: tp == null ? undefined : tp, trailingStopLoss: !!trail }; S().pos[p.Id] = n; bc(2126, { executionType: 4, position: n }); return { ok: true }; }
  function ModifyPendingOrder(o, price, sl, tp, exp, vol, trail) { const x = S().ord[o.Id]; if (!x) return { ok: false, err: 'EntityNotFound' }; const n = { ...x, ...(x.orderType === 3 || x.orderType === 6 ? { stopPrice: price } : { limitPrice: price }), stopLoss: sl, takeProfit: tp == null ? undefined : tp, expirationTimestamp: exp || undefined, trailingStopLoss: !!trail, tradeData: { ...x.tradeData, volume: vol == null ? x.tradeData.volume : Math.round(vol * 100) } }; S().ord[o.Id] = n; bc(2126, { executionType: 4, order: n }); return { ok: true }; }
  function CancelPendingOrder(o) { const x = S().ord[o.Id]; if (!x) return { ok: false, err: 'EntityNotFound' }; delete S().ord[o.Id]; bc(2126, { executionType: 5, order: { ...x, orderStatus: 5 } }); return { ok: true }; }
  function PlaceLimitOrder(side, vol, price, label, sl, tp, exp, comment) { const id = ++S().nid; const o = { orderId: id, tradeData: { symbolId: 101, volume: Math.round(vol * 100), tradeSide: side === 'Buy' ? 1 : 2, openTimestamp: now(), label, comment }, orderType: 2, orderStatus: 1, limitPrice: price, stopLoss: sl, takeProfit: tp == null ? undefined : tp, expirationTimestamp: exp, timeInForce: 1 }; S().ord[id] = o; bc(2126, { executionType: 2, order: o }); return { ok: true }; }
  function ExecuteMarketOrder(side, vol, label, slPips, tpPips, comment, trail) {
    const id = ++S().nid, pid = ++S().nid, d = side === 'Buy' ? 1 : -1, fill = d > 0 ? sym().Ask : sym().Bid;
    const order = { orderId: id, tradeData: { symbolId: 101, volume: Math.round(vol * 100), tradeSide: d > 0 ? 1 : 2, openTimestamp: now(), label, comment }, orderType: 1, orderStatus: 2 };
    const po = { positionId: pid, tradeData: { ...order.tradeData }, positionStatus: 1, price: fill, stopLoss: +(fill - d * slPips).toFixed(2), takeProfit: tpPips == null ? undefined : +(fill + d * tpPips).toFixed(2), trailingStopLoss: !!trail };
    S().pos[pid] = po; S().deals = [...(S().deals || []), { dealId: ++S().nid, orderId: id, positionId: pid, executionPrice: fill, volume: order.tradeData.volume, filledVolume: order.tradeData.volume, tradeSide: order.tradeData.tradeSide, symbolId: 101, executionTimestamp: now(), dealStatus: 2 }];
    bc(2126, { executionType: 3, order, position: po }); return { ok: true, pos: po };
  }
  function ClosePosition(p) {
    const q = S().pos[p.Id]; if (!q) return { ok: false, err: 'EntityNotFound' }; if (S().noClose) return { ok: false, err: 'MarketClosed' };
    const d = q.tradeData.tradeSide === 1 ? 1 : -1, x = d > 0 ? sym().Bid : sym().Ask, deal = { dealId: ++S().nid, orderId: ++S().nid, positionId: q.positionId, executionPrice: x, volume: q.tradeData.volume, filledVolume: q.tradeData.volume, tradeSide: d > 0 ? 2 : 1, symbolId: q.tradeData.symbolId, executionTimestamp: now(), dealStatus: 2, cm: q.tradeData.comment, closePositionDetail: { grossProfit: Math.round(d * (x - q.price) * q.tradeData.volume), swap: 0, commission: 0, moneyDigits: 2 } };
    S().deals = [...(S().deals || []), deal]; delete S().pos[p.Id]; bc(2126, { executionType: 3, position: { ...q, positionStatus: 2 }, order: { orderId: deal.orderId, closingOrder: true, tradeData: q.tradeData, orderType: 1, orderStatus: 2 }, deal }); return { ok: true };
  }
  const NetProfit = p => { const q = p.raw, d = q.tradeData.tradeSide === 1 ? 1 : -1; return d * ((d > 0 ? sym().Bid : sym().Ask) - q.price) * q.tradeData.volume / 100; };
  const round = (v, dg) => Math.round(v * 10 ** dg) / 10 ** dg;
  const Kv = c => { if (!c || !c.startsWith(AppTag)) return null; const d = {}; for (const t of c.split(' ')) { const i = t.indexOf('='); if (i > 0) d[t.slice(0, i)] = t.slice(i + 1); } return d; };
  const N = s => { const v = Number(s); return s === undefined || s === '' || !Number.isFinite(v) ? NaN : v; };
  const Lg = s => { const v = N(s); return Number.isFinite(v) ? Math.round(v) : 0; };
  const Flr = (a, b) => Math.floor(a / b);
  const Ov = (s, e, t0, t1) => Math.max(0, Math.min(e, t1) - Math.max(s, t0));
  function RealR(p, X) {
    if (!V9 || !X || !LineTok(p.Comment)) return X; let r = R.realR[p.Id];
    if (r === undefined) { const pre = FolTag + Cid(p.Comment) + ' R=', m = PendingOrders().find(o => o.Comment && o.Comment.startsWith(pre)); r = X.R;
      if (m) r = N(m.Comment.slice(pre.length)); else if (now() - p.EntryTime < 120000) { if (p.StopLoss == null) return null; const dist = round((p.TradeType === 'Buy' ? 1 : -1) * (p.EntryPrice - p.StopLoss), sym().Digits); if (dist > 0 && Math.abs(dist / X.R - 1) > .1) { r = dist; LeaveMark(pre + dist, null); } }
      if (!(r > 0)) r = X.R; R.realR[p.Id] = r; }
    X.R = r; return X;
  }
  function LeaveMark(t, exp) { const s = sym(); if (!(s.Bid > 0)) return; const px = round(s.Bid * 0.5, s.Digits); PlaceLimitOrder('Buy', s.VolumeInUnitsMin, px, 'TP-raison', round(px * 0.98, s.Digits), null, exp, t); }
  function ExitPlan(c, after) {
    const kv = Kv(c); if (!kv) return null;
    let v = kv.x;
    if (v === undefined) { const Lp = ParseLine(c); if (!Lp || !Lp.ExitTxt || Lp.ExitTxt === '-') return null; v = Lp.ExitTxt[0] + ',' + Lp.ExitTxt.slice(1) + ',' + Lp.SlD; }
    const a = v.split(','); if (a.length < 5 || !a[0]) return null;
    const x = { M: a[0][0], Be: N(a[1]), At: N(a[2]), D: N(a[3]), R: N(a[4]) };
    if ((x.M !== 'b' && x.M !== 't') || !(x.R > 0)) return null;
    if (isNaN(x.Be)) x.Be = 1; if (isNaN(x.At)) x.At = 2; if (isNaN(x.D)) x.D = 1;
    if (x.M === 't' && x.D <= 1.0001 && !after) return null;
    return x;
  }
  function Stopped() { const h = new Set(); for (const o of PendingOrders()) { if (o.Comment && o.Comment.startsWith(StopTag)) { const id = parseInt(o.Comment.slice(StopTag.length).trim(), 10); if (Number.isFinite(id)) h.add(id); } } return h; }
  function PlanOf(p) {
    const X = ExitPlan(p.Comment); if (X || !V11) return RealR(p, X);
    const pre = ExitTag + p.Id + ' ', m = PendingOrders().filter(o => o.Comment && o.Comment.startsWith(pre)).sort((a, b) => b.Id - a.Id)[0]; return m ? ExitPlan(AppTag + '- x=' + m.Comment.slice(pre.length).trim(), true) : null;
  }
  function GainTrail() {
    if (!V11) return;
    for (const m of PendingOrders().filter(o => o.Comment && o.Comment.startsWith(GainTag)).sort((a, b) => b.Id - a.Id)) {
      const w = m.Comment.split(' ').filter(Boolean); if (w.length < 3) continue; const D = N(w[2]), p = Positions().find(q => String(q.Id) === w[1]); if (!p || p.HasTrailingStop || !(p.StopLoss > 0) || !(D > 0)) continue;
      if (R.posWait[p.Id] && now() < R.posWait[p.Id]) continue; const s = sym(), d = p.TradeType === 'Buy' ? 1 : -1, px = d > 0 ? s.Bid : s.Ask, cur = p.StopLoss, from = d * (cur - p.EntryPrice) > 0 ? cur : p.EntryPrice;
      if (!(px > 0) || d * (px - from) < D - 1e-9) continue; let sl = round(px - d * D, s.Digits); if (d * (sl - cur) <= 0) sl = cur; Modify(p, sl, true, '🪜 suiveur une fois en gain');
    }
  }
  function CleanStops() { if (V11) { const open = new Set(Positions().map(p => String(p.Id))); for (const o of PendingOrders()) if (o.Comment && (o.Comment.startsWith(GainTag) || o.Comment.startsWith(ExitTag)) && !open.has(o.Comment.split(' ')[1])) CancelPendingOrder(o); } CleanStops0(); }
  function CleanStops0() { const open = new Set(Positions().map(p => p.Id)); for (const o of PendingOrders()) { if (o.Comment && o.Comment.startsWith(StopTag)) { const id = parseInt(o.Comment.slice(StopTag.length).trim(), 10); if (Number.isFinite(id) && !open.has(id)) CancelPendingOrder(o); } } }
  const BreakEven = (e, d, dg) => { const k = 10 ** dg; return (d > 0 ? Math.ceil(e * k - 1e-6) : Math.floor(e * k + 1e-6)) / k; };
  function Modify(p, sl, trail, why) {
    const r = ModifyPosition(p, sl, p.TakeProfit, trail);
    if (r.ok) { delete R.posWait[p.Id]; delete R.posFails[p.Id]; Print(`${why} · #${p.Id} · stop ${sl}`); return; }
    const n = (R.posFails[p.Id] || 0) + 1; R.posFails[p.Id] = n; R.posWait[p.Id] = now() + Math.min(600, 8 * 2 ** (n - 1)) * 1000;
  }
  function Pilot() {
    let stopped = null;
    for (const p of Positions()) {
      if (p.HasTrailingStop) continue; const X = PlanOf(p); if (!X) continue;
      if (!stopped) stopped = Stopped(); if (stopped.has(p.Id)) continue;
      if (R.posWait[p.Id] && now() < R.posWait[p.Id]) continue;
      const s = sym(), d = p.TradeType === 'Buy' ? 1 : -1, px = d > 0 ? s.Bid : s.Ask; if (!(px > 0)) continue;
      const Rr = X.R, e = p.EntryPrice, tick = 10 ** -s.Digits, g = d * (px - e) / Rr;
      const cur = p.StopLoss != null ? p.StopLoss : (d > 0 ? -1e12 : 1e12);
      const act = X.M === 't' ? X.D - 1 : X.At, dist = X.M === 't' ? X.D : X.At;
      if (X.M === 'b' && g >= X.Be) { const be = BreakEven(e, d, s.Digits); if (d * (be - cur) > tick / 2) { Modify(p, be, false, '🔒 BE'); continue; } }
      if (g >= act && d * (px - cur) >= dist * Rr * 0.999) { let sl = round(px - d * dist * Rr, s.Digits); if (d * (sl - cur) <= 0) sl = cur; Modify(p, sl, true, '🪜 suiveur'); }
    }
  }
  function Heartbeat() {
    R.hbNext = now() + 10 * Minute; const exp = now() + 30 * Minute;
    let mine = PendingOrders().filter(x => x.Label === HbLabel);
    for (const old of mine.filter(x => x.Comment !== HbComment)) { CancelPendingOrder(old); mine = mine.filter(x => x !== old); }
    for (let i = 1; i < mine.length; i++) CancelPendingOrder(mine[i]);
    if (mine.length) { const o = mine[0]; ModifyPendingOrder(o, o.TargetPrice, o.StopLoss, o.TakeProfit, exp, null, false); return; }
    const s = sym(); const px = round(s.Bid * 0.5, s.Digits), sl = round(px * 0.98, s.Digits);
    PlaceLimitOrder('Buy', s.VolumeInUnitsMin, px, HbLabel, sl, null, exp, HbComment);
  }
  // ---- lignes
  const LineTok = c => { for (const t of c.split(' ')) if (t.length > 3 && t[0] === 'L' && t.indexOf('/') > 0) return t; return null; };
  const B36 = s => { if (!s) return null; let i = 0, neg = s[0] === '-'; if (neg) i = 1; if (i >= s.length) return null; let v = 0; for (; i < s.length; i++) { const ch = s[i]; const d = ch >= '0' && ch <= '9' ? ch.charCodeAt(0) - 48 : ch >= 'a' && ch <= 'z' ? ch.charCodeAt(0) - 87 : -1; if (d < 0) return null; v = v * 36 + d; } return neg ? -v : v; };
  function ParseLine(c) {
    if (!c || !c.startsWith(AppTag)) return null; const tok = LineTok(c); if (!tok) return null;
    const f = tok.slice(1).split('/'); if (f.length < 10 || f[0].length < 3) return null;
    const L = {}; const kc = f[0][0]; L.Side = kc !== kc.toLowerCase() ? 1 : -1; L.Kind = kc.toLowerCase(); const uc = f[0].slice(-1); L.MinN = Lg(f[0].slice(1, -1)); L.Ut = { 5: 'M5', f: 'M15', h: 'H1', 3: 'H3' }[uc] || '?';
    const mins = V10 && f[2].length > 1 && f[2][0] === '~', am = B36(f[1]), dur = B36(mins ? f[2].slice(1) : f[2]); if (am === null || dur === null || dur <= 0) return null; L.ArmT = am * Minute; L.Exp = L.ArmT + dur * (mins ? Minute : Hour);
    L.Tol = N(f[3]); L.Lot = N(f[4]); const own = v => V8 && 'fl'.includes(v.slice(-1)) ? v.slice(-1) : '-', bare = v => own(v) === '-' ? v : v.slice(0, -1); L.SlOwn = own(f[5]); L.TpOwn = own(f[6]); L.SlD = N(bare(f[5])); L.TpD = N(bare(f[6])); if (isNaN(L.TpD)) L.TpD = 0; L.SlD0 = L.SlD; L.TpD0 = L.TpD;
    L.ExitTxt = f[7]; if (L.ExitTxt !== '-' && (L.ExitTxt.length < 2 || !'bt'.includes(L.ExitTxt[0]))) L.ExitTxt = '-';
    const ex = L.ExitTxt === '-' ? [] : L.ExitTxt.slice(1).split(','); L.Native = L.ExitTxt[0] === 't' && ex.length >= 3 && N(ex[2]) <= 1.0001;
    if (!Geo(L, f[8], f[9])) return null;
    if (!'tbr'.includes(L.Kind) || !['M5', 'M15', 'H1', 'H3'].includes(L.Ut)) return null;
    if (!(L.SlD > 0) || !(L.Lot > 0) || !(L.Tol > 0) || isNaN(L.Pa)) return null;
    return L;
  }
  function Geo(L, geo, w) {
    const g = geo.split(',');
    if (g[0] === 'h' && g.length >= 3) { L.Seg = false; L.Pa = N(g[1]); const v = B36(g[2]); L.Ta = v !== null ? L.ArmT - v * Minute : 0; }
    else if (g[0] === 's' && g.length >= 5) { L.Seg = true; L.Pa = N(g[1]); L.Slope = N(g[2]); const lo = B36(g[3]), hi = B36(g[4]); L.Lo = lo === null ? NaN : lo; L.Hi = hi === null ? NaN : hi; if (isNaN(L.Slope)) return false; }
    else return false;
    L.W = w;
    if (L.W !== 'c' && L.W !== 'd' && L.W !== '-' && L.W.length > 0) {
      const ws = [];
      if (L.W.includes('-')) { for (const part of L.W.split('.')) { const se = part.split('-'); const a = B36(se[0]), b = B36(se[1]); if (se.length === 2 && a !== null && b !== null) ws.push(a, b); } }
      else for (const grp of L.W.split('+')) { const u = grp.split('.'), st = B36(u[0]), len = B36(u[1]), mask = B36(u[2]); if (u.length === 3 && st !== null && len !== null && mask !== null) for (let dd = 0; dd < 7; dd++) if ((mask >> dd) & 1) ws.push(dd * 1440 + st, dd * 1440 + st + len); }
      L.Ws = ws;
    }
    return true;
  }
  // ---- 3. stop et objectif qui suivent leur ligne
  function ParseFol(c) {
    if (!c || !c.startsWith(FolTag)) return null;
    const t = c.split(' '); if (t.length < 3) return null;
    const f = t[2].split('/'); if (f.length < 5 || f[0].length < 1 || !'ST'.includes(f[0][0])) return null;
    const am = B36(f[1]); if (am === null) return null;
    const L = { ArmT: am * Minute, Tol: N(f[2]) };
    if (!(L.Tol > 0) || !Geo(L, f[3], f[4]) || isNaN(L.Pa)) return null;
    return { L, D0: N(f[0].slice(1)) };
  }
  function Fols() {
    const h = {}; if (window.__RB_OLD) return h;
    for (const o of PendingOrders()) { if (!o.Comment || !o.Comment.startsWith(FolTag) || (V8 && IsWhy(o.Comment)) || o.Comment.includes(' R=')) continue; const f = ParseFol(o.Comment); if (!f) { Say('fp' + o.Id, 'ligne à suivre illisible #' + o.Id); continue; } f.O = o; f.L.Shut = Shut(f.L, now()); const k = Cid(o.Comment) + '|' + o.Comment.split(' ')[2][0]; if (!h[k] || h[k].O.Id < o.Id) h[k] = f; }
    return h;
  }
  const Due = k => !R.folNext[k] || now() >= R.folNext[k], Later = k => { R.folNext[k] = now() + FolGapSec * 1000; };
  const StopDist = (raw, d0, tol) => { const D = Math.min(d0, raw); return D >= Math.max(tol, d0 / 4) ? D : NaN; };
  const Pts = (v, dg) => round(v, v >= 10 ? Math.min(1, dg) : dg);
  function Distances(L, fols, cid, Ln, nw, dg) {
    let f = fols[cid + '|S']; if (f) { const raw = L.Side * (Ln - LineAt(f.L, nw)), D = V9 ? (raw >= Math.max(L.Tol, L.SlD0 / 4) ? raw : NaN) : StopDist(raw, L.SlD, L.Tol); if (!isNaN(D)) L.SlD = Pts(D, dg); }
    f = fols[cid + '|T']; if (L.TpD > 0 && f) { const D = L.Side * (LineAt(f.L, nw) - Ln); if (D > L.Tol) L.TpD = Pts(D, dg); }
  }
  function Follow() {
    const fols = Fols(), nw = now();
    if (Object.keys(fols).length) {
      for (const p of Positions()) if (p.Comment && p.Comment.startsWith(AppTag)) FollowPos(p, fols, nw);
      for (const o of PendingOrders()) if (o.Comment && o.Comment.startsWith(AppTag) && !LineTok(o.Comment) && !(V6 && IsRes(o.Comment) && Held(o, sym()))) FollowOrd(o, fols, nw);
    }
    if (!window.__RB_OLD) CleanFols();
  }
  function FollowPos(p, fols, nw) {
    const cid = Cid(p.Comment); let fs = fols[cid + '|S'], ft = fols[cid + '|T'];
    if (!fs) delete R.lastSl[p.Id]; if (!ft) delete R.lastTp[p.Id]; if (!fs && !ft) return;
    if (nw - p.EntryTime < 20000) return;
    const s = sym(), d = p.TradeType === 'Buy' ? 1 : -1, dg = s.Digits, px = d > 0 ? s.Bid : s.Ask, tick = 10 ** -dg; if (!(px > 0)) return;
    let sl = p.StopLoss, tp = p.TakeProfit;
    if (fs && sl != null) { if (p.Id in R.lastSl && d * (sl - R.lastSl[p.Id]) < -tick) { Drop(fs, p, 'stop éloigné à la main'); fs = null; delete R.lastSl[p.Id]; } else R.lastSl[p.Id] = sl; }
    if (ft) { if (tp == null || (p.Id in R.lastTp && Math.abs(tp - R.lastTp[p.Id]) > tick)) { Drop(ft, p, 'objectif changé à la main'); ft = null; delete R.lastTp[p.Id]; } else R.lastTp[p.Id] = tp; }
    let ch = false, why = '';
    if (fs && !p.HasTrailingStop) { const w = round(LineAt(fs.L, nw), dg); if (!isNaN(w) && (sl == null || d * (w - sl) >= Math.max(tick, fs.L.Tol / 4))) { if (d * (px - w) > 0) { sl = w; ch = true; why += ' · stop ' + w; } else Say('fx' + p.Id, 'prix déjà au-delà de la ligne du stop #' + p.Id); } }
    if (ft) { const w = round(LineAt(ft.L, nw), dg); if (!isNaN(w) && d * (w - p.EntryPrice) > 0 && Math.abs(w - tp) >= Math.max(tick, ft.L.Tol / 4)) { if (d * (w - px) > 0) { tp = w; ch = true; why += ' · objectif ' + w; } else Say('fy' + p.Id, 'prix déjà à la ligne de l’objectif #' + p.Id); } }
    const key = 'p' + p.Id; if (!ch || !Due(key)) return; Later(key);
    const r = ModifyPosition(p, sl, tp, p.HasTrailingStop); if (!r.ok) { Say('fm' + p.Id, 'niveau non recalé'); return; }
    if (sl != null && fs) R.lastSl[p.Id] = sl; if (tp != null && ft) R.lastTp[p.Id] = tp;
    Print(`📏 #${p.Id} suit sa ligne${why}`);
  }
  function FollowOrd(o, fols, nw) {
    const cid = Cid(o.Comment), key = 'o' + o.Id, fs = fols[cid + '|S'], ft = fols[cid + '|T']; if ((!fs && !ft) || !Due(key)) return;
    const d = o.raw.tradeData.tradeSide === 1 ? 1 : -1, dg = sym().Digits, e = o.TargetPrice, tick = 10 ** -dg; let sl = o.StopLoss, tp = o.TakeProfit, ch = false;
    if (fs && sl != null && fs.D0 > 0) { const D = StopDist(d * (e - LineAt(fs.L, nw)), fs.D0, fs.L.Tol), w = round(e - d * D, dg); if (!isNaN(D) && Math.abs(w - sl) >= Math.max(tick, fs.L.Tol / 4)) { sl = w; ch = true; } }
    if (ft && tp != null) { const w = round(LineAt(ft.L, nw), dg); if (!isNaN(w) && d * (w - e) > ft.L.Tol && Math.abs(w - tp) >= Math.max(tick, ft.L.Tol / 4)) { tp = w; ch = true; } }
    if (!ch) return; Later(key);
    const x = S().ord[o.Id], n = { ...x, stopLoss: sl, takeProfit: tp }; S().ord[o.Id] = n; bc(2126, { executionType: 4, order: n }); Print(`📏 ordre #${o.Id} suit · stop ${sl} · objectif ${tp}`);
  }
  function Drop(f, p, why) { CancelPendingOrder(f.O); Print(`✋ #${p.Id} : ${why}`); }
  function CleanFols() {
    const live = new Set(); for (const x of [...Positions(), ...PendingOrders()]) if (x.Comment && x.Comment.startsWith(AppTag)) live.add(Cid(x.Comment));
    for (const o of PendingOrders()) { if (!o.Comment || !o.Comment.startsWith(FolTag) || (V8 && IsWhy(o.Comment))) continue; if (live.has(Cid(o.Comment))) { delete R.orphan[o.Id]; continue; } if (!(o.Id in R.orphan)) { R.orphan[o.Id] = now(); continue; } if (now() - R.orphan[o.Id] >= OrphanSec * 1000) { CancelPendingOrder(o); delete R.orphan[o.Id]; } }
  }
  function OpenMs(t0, t1, L) {
    if (t1 < t0) return -OpenMs(t1, t0, L); if (t1 === t0) return 0;
    let tot = Sched(t0, t1, L); if (L.Shut) for (const x of L.Shut) if (x[0] < t1 && x[1] > t0) tot -= Sched(Math.max(x[0], t0), Math.min(x[1], t1), L);
    return tot;
  }
  function Shut(L, nw) {
    if (!V5 || !L.Seg || Math.abs(L.Slope) < 1e-12) return null; const from = Math.min(L.ArmT, nw) - 45 * Day, b = S().bars(9, 0, nw + Minute), r = [];
    for (let i = 0; i < b.length; i++) { const a = b[i].t + Hour, e = i + 1 < b.length ? b[i + 1].t : nw; const min = i + 1 < b.length ? Hour : 2 * Hour; if (e <= from || e - a < min) continue; if (Sched(a, e, L) >= min) r.push([a, e]); }
    return r;
  }
  function Sched(t0, t1, L) {
    if (t1 <= t0) return 0;
    if (L.W === 'c') return t1 - t0;
    let tot = 0;
    if (L.Ws && L.Ws.length >= 2) { for (let ws = Flr(t0 - 3 * Day, Week) * Week + 3 * Day - Week; ws < t1; ws += Week) for (let i = 0; i + 1 < L.Ws.length; i += 2) tot += Ov(ws + Math.trunc(L.Ws[i] * Minute), ws + Math.trunc(L.Ws[i + 1] * Minute), t0, t1); return tot; }
    tot = t1 - t0;
    for (let f = Flr(t0 - Day, Week) * Week + Day + 21 * Hour - Week; f < t1; f += Week) tot -= Ov(f, f + 49 * Hour, t0, t1);
    return tot;
  }
  function LineAt(L, t) {
    if (!L.Seg) return L.Pa;
    const m = OpenMs(L.ArmT, t, L) / Minute;
    if ((!isNaN(L.Lo) && m < L.Lo - 1e-6) || (!isNaN(L.Hi) && m > L.Hi + 1e-6)) return NaN;
    return L.Pa + L.Slope * m / 60;
  }
  function Events(L, bars, Pp, nw) {
    const tol = L.Tol, sep = 3 * tol; let armed = true, brk = false, side = 0, n = 0, nR = 0; const from = L.Seg ? -Infinity : L.Ta - Pp;
    for (const b of bars) {
      if (b.T < from) continue;
      const Lm = LineAt(L, b.T + Math.trunc(Pp / 2)), Lc = LineAt(L, b.T + Pp); if (isNaN(Lm)) continue;
      const touch = b.H >= Lm - tol && b.L <= Lm + tol; let tEv = 0;
      if (touch && armed) { if (brk) { nR++; tEv = 2; } else { n++; tEv = 1; } armed = false; }
      if (b.L > Lm + sep || b.H < Lm - sep) armed = true;
      const fin = b.T + Pp <= nw, cl = isNaN(Lc) ? Lm : Lc, cs = !fin ? 0 : b.C > cl + tol ? 1 : b.C < cl - tol ? -1 : 0;
      if (cs !== 0) { if (side !== 0 && cs !== side) { if (tEv === 1) n--; else if (tEv === 2) nR--; brk = true; nR = 0; armed = false; } side = cs; }
    }
    return { N: n, NR: nR, Brk: brk, Armed: armed };
  }
  const Per = ut => ut === 'M5' ? 5 * Minute : ut === 'M15' ? 15 * Minute : ut === 'H3' ? 3 * Hour : Hour;
  function UtBars(ut, armT, nw, live) {
    const code = ut === 'M5' ? 5 : ut === 'M15' ? 7 : 9, baseP = ut === 'M5' ? 5 * Minute : ut === 'M15' ? 15 * Minute : Hour, grp = ut === 'H3' ? 3 : 1;
    const b = S().bars(code, 0, nw + Minute), res = [];
    for (const x of b) {
      if (x.t > nw || (x.t + baseP > nw && !live)) continue;
      if (grp === 1) { res.push({ T: x.t, H: x.h, L: x.l, C: x.c }); continue; }
      const g = Flr(x.t, 3 * baseP) * 3 * baseP, last = res[res.length - 1];
      if (last && last.T === g) { last.H = Math.max(last.H, x.h); last.L = Math.min(last.L, x.l); last.C = x.c; } else res.push({ T: g, H: x.h, L: x.l, C: x.c });
    }
    return res;
  }
  const Parked = (o, s) => { const m = (s.Bid + s.Ask) / 2; return Math.abs(o.TargetPrice - m) > 0.2 * m; };
  const RealVol = L => Math.round(L.Lot * 100) / 100;
  const Cid = c => { const t = c.split(' '); return t.length > 1 ? t[1] : ''; };
  const HasPos = cid => !!cid && Positions().some(p => p.Comment && (p.Comment.startsWith(AppTag + cid + ' ') || p.Comment === AppTag + cid));
  function Fail(o, why) { const n = (R.ordFails[o.Id] || 0) + 1; R.ordFails[o.Id] = n; R.ordWait[o.Id] = now() + Math.min(600, 30 * 2 ** (n - 1)) * 1000; Say('f' + o.Id, '⚠️ #' + o.Id + ' : ' + why); }
  const IsWhy = c => !!c && c.startsWith(FolTag) && c.includes(' F=');
  function LeaveWhy(o, code) { const s = sym(), pre = FolTag + Cid(o.Comment) + ' F='; if (!(s.Bid > 0) || PendingOrders().some(x => x.Comment && x.Comment.startsWith(pre))) return; const px = round(s.Bid * 0.5, s.Digits); PlaceLimitOrder('Buy', s.VolumeInUnitsMin, px, 'TP-raison', round(px * 0.98, s.Digits), null, now() + 3 * Day, pre + code); }
  function Cancel(o, why, code) { if (V8 && code) LeaveWhy(o, code); const r = CancelPendingOrder(o); if (r.ok) Print(`🎯 #${o.Id} : ${why} → ordre retiré`); else Fail(o, why); }
  function Park(o, L, s) { const m = (s.Bid + s.Ask) / 2, pk = round(L.Side > 0 ? m * 0.5 : m * 1.5, s.Digits), sl = round(pk - L.Side * L.SlD, s.Digits); ModifyPendingOrder(o, pk, sl, null, L.Exp, s.VolumeInUnitsMin, false); Print('🅿️ regaré #' + o.Id); }
  function Levels(L, cid, fols, Ln, px, brk) {
    const sd = L.Side, nw = now(); let sl = NaN, tp = NaN;
    if (!brk || L.SlOwn !== '-') {
      if (brk) { const f = fols[cid + '|S']; sl = f ? LineAt(f.L, nw) : L.SlOwn === 'f' ? L.Pa - sd * L.SlD0 : NaN; }
      if (!(sd * (px - sl) >= L.SlD0 / 4)) sl = Ln - sd * L.SlD;
    }
    if (!(sd * (px - sl) > 0)) sl = px - sd * L.SlD;
    if (!(L.TpD > 0)) return { sl, tp };
    if (!brk || L.TpOwn !== '-') { if (brk) { const f = fols[cid + '|T']; tp = f ? LineAt(f.L, nw) : L.TpOwn === 'f' ? L.Pa + sd * L.TpD0 : NaN; } if (isNaN(tp)) tp = Ln + sd * L.TpD; }
    else tp = px + sd * L.TpD;
    return { sl, tp };
  }
  function LotFit(v0, d0, dist, s) {
    if (!(dist > d0 * 1.0001)) return v0;
    const st = s.VolumeInUnitsMin, mn = st, raw = v0 * d0 / dist; let v = Math.max(mn, Math.floor(raw / st + 0.5) * st);
    if (v > raw * 1.25) v -= st; return v >= mn - st * 1e-6 ? Math.round(Math.min(v, v0) * 100) / 100 : 0;
  }
  function Market(o, L, s, Ln, px, fols, brk, why) {
    if (!V8) { const r = ExecuteMarketOrder(L.Side > 0 ? 'Buy' : 'Sell', RealVol(L), 'Trading-pilotage', L.SlD / s.PipSize, L.TpD > 0 ? L.TpD / s.PipSize : null, o.Comment, L.Native); if (!r.ok) { Fail(o, 'marché refusé'); return; } CancelPendingOrder(o); Print(`${why} : entrée au marché · position #${r.pos.positionId}`); return; }
    const pip = s.PipSize, tick = 10 ** -s.Digits, cid = Cid(o.Comment), sd = L.Side, { sl, tp } = Levels(L, cid, fols, Ln, px, brk), dist = sd * (px - sl), v0 = RealVol(L), vol = LotFit(v0, L.SlD0, dist, s);
    if (!(vol > 0)) { Cancel(o, 'plus petit lot trop gros', 'm,' + round(dist, s.Digits)); return; }
    if (!isNaN(tp) && sd * (tp - px) <= tick) { Cancel(o, 'déjà à l’objectif', 'o'); return; }
    let cm = AppTag + cid; if (L.ExitTxt !== '-') cm += ' x=' + L.ExitTxt[0] + ',' + L.ExitTxt.slice(1) + ',' + round(dist, s.Digits);
    cm += ' D=' + round(dist, s.Digits);
    const r = ExecuteMarketOrder(sd > 0 ? 'Buy' : 'Sell', vol, 'Trading-pilotage', dist / pip, isNaN(tp) ? null : Math.abs(tp - px) / pip, cm, L.Native);
    if (!r.ok) { Fail(o, 'marché refusé'); return; }
    CancelPendingOrder(o); Print(`${why} : entrée au marché · position #${r.pos.positionId}${vol < v0 ? ' · lot réduit' : ''}`);
    if (!L.Native) Exact(P(S().pos[r.pos.positionId]), sl, tp, !brk || L.SlOwn !== '-', !brk || L.TpOwn !== '-', s);
  }
  function Exact(p, sl, tp, fixSl, fixTp, s) {
    const d = p.TradeType === 'Buy' ? 1 : -1, tick = 10 ** -s.Digits, px = d > 0 ? s.Bid : s.Ask; let wsl = p.StopLoss, wtp = p.TakeProfit; sl = round(sl, s.Digits);
    if (fixSl && wsl != null && Math.abs(wsl - sl) > tick / 2 && d * (px - sl) > 0) wsl = sl;
    if (fixTp && wtp != null && !isNaN(tp) && Math.abs(wtp - round(tp, s.Digits)) > tick / 2 && d * (tp - px) > 0) wtp = round(tp, s.Digits);
    if (wsl === p.StopLoss && wtp === p.TakeProfit) return; ModifyPosition(p, wsl, wtp, p.HasTrailingStop);
  }
  function OnLine(o, L, s, Ln, px, tol, parked, fols) {
    const sd = L.Side, dg = s.Digits, tick = 10 ** -dg, price = round(Ln, dg), sl = round(price - sd * L.SlD, dg), tp = L.TpD > 0 ? round(price + sd * L.TpD, dg) : null;
    const obl = L.Seg && Math.abs(L.Slope) > 1e-12, nw = now(), exp = obl ? Math.min(L.Exp, nw + Gtd) : L.Exp;
    if (Wide(o, L, s)) { if (!parked) Park(o, L, s); return; }
    const vol = V9 ? LotFit(RealVol(L), L.SlD0, L.SlD, s) : parked ? RealVol(L) : o.VolumeInUnits; if (!(vol > 0)) { Cancel(o, 'plus petit lot trop gros', 'm,' + L.SlD); return; }
    if (sd * (px - price) <= 0) { if (Math.abs(px - price) <= tol && (!V8 || sd * (px - sl) >= L.SlD / 4)) Market(o, L, s, Ln, px, fols, false, '👆 Contact'); return; }
    if (!parked) { const move = Math.abs(price - o.TargetPrice), left = o.ExpirationTime ? o.ExpirationTime - nw : Infinity; const lim = Math.max(tick, tol / 4) + move; let lv = (o.StopLoss != null && Math.abs(o.StopLoss - sl) >= lim) || (tp != null && o.TakeProfit != null && Math.abs(o.TakeProfit - tp) >= lim) || Math.abs(o.VolumeInUnits - vol) > s.VolumeInUnitsMin / 2; if (lv && !Due('o' + o.Id)) lv = false; if (!lv && move < Math.max(tick, tol / 4) && (!obl || left > Gtd / 2)) return; }
    const r = ModifyPendingOrder(o, price, sl, tp, exp, vol, L.Native);
    if (r.ok) { delete R.ordFails[o.Id]; Later('o' + o.Id); if (parked) Print(`🎯 #${o.Id} : ordre posé sur la ligne à ${price}`); else R.amends = (R.amends || 0) + 1; } else Fail(o, 'pose refusée');
  }
  function LineStep(o, fols) {
    const L = ParseLine(o.Comment); if (!L) { Say('p' + o.Id, 'plan illisible #' + o.Id); return; }
    const s = sym(); if (!(s.Bid > 0)) return;
    if (In(Cid(o.Comment))) { Cancel(o, 'déjà entré'); return; }
    if (V5 && PartnerIn(Cid(o.Comment))) return;
    const nw = now(); L.Shut = Shut(L, nw); if (nw > L.Exp) { Cancel(o, '⌛ expirée', 'e'); return; }
    const parked = Parked(o, s), Ln = LineAt(L, nw);
    if (isNaN(Ln)) { if (!isNaN(LineAt(L, L.ArmT))) { Cancel(o, "la ligne s'arrête ici", 'l'); return; } if (!parked) Park(o, L, s); return; }
    Distances(L, fols, Cid(o.Comment), Ln, nw, s.Digits);
    const Pp = Per(L.Ut), B = UtBars(L.Ut, L.ArmT, nw), tol = L.Tol, sd = L.Side;
    const closed = B.filter(b => b.T + Pp <= nw && b.T + Pp > L.ArmT);
    const clo = b => { const c = LineAt(L, b.T + Pp); return isNaN(c) ? NaN : sd * (b.C - c); };
    const px = sd > 0 ? s.Ask : s.Bid;
    if (L.Kind === 'b' || L.Kind === 'r') {
      const hit = closed.find(b => clo(b) > tol);
      if (!hit) { if (!parked) Park(o, L, s); return; }
      if (L.Kind === 'b') { if (V8) { const back = sd * (s.Bid - Ln) <= 0; if (hit.T + Pp < nw - Late) { if (back) Cancel(o, 'cassure ratée', 'r'); else Cancel(o, 'cassure passée', 'p'); return; } if (back) { Say('w' + o.Id, 'cassure clôturée, prix revenu : rien ne part'); return; } } else if (hit.T + Pp < nw - Math.max(Pp, 5 * Minute)) { Cancel(o, 'cassure passée'); return; } const lim = V8 ? L.SlD0 : L.SlD; if (V7 && lim > 0 && Math.abs(px - Ln) > lim) { Cancel(o, `💥 cassure trop loin (${Math.abs(px - Ln)} pts, limite ${lim})`, 't,' + round(Math.abs(px - Ln), 2) + ',' + lim); return; } if (Wide(o, L, s)) return; Market(o, L, s, Ln, px, fols, true, '💥 Cassure clôturée en ' + L.Ut); return; }
      const brkT = hit.T + Pp;
      if (closed.some(b => b.T + Pp > brkT && clo(b) < -tol)) { Cancel(o, '↩ cassure ratée', 'a'); return; }
    } else {
      if (closed.some(b => clo(b) < -tol)) { Cancel(o, 'clôture de l’autre côté', 'c'); return; }
      if (L.MinN > 0 && parked) {
        const H = V8 ? UtBars(L.Ut, L.ArmT, nw, true) : B, r = Events(L, H.slice(Math.max(0, H.length - 300)), Pp, nw);
        if (r.N >= L.MinN) { Cancel(o, 'Nᵉ passage déjà eu lieu', 'n,' + L.MinN); return; }
        if (r.N < L.MinN - 1) { Say('w' + o.Id, r.N + ' passage(s)'); return; }
        if (!r.Armed) { Say('w' + o.Id, 'passage en cours'); return; }
      }
    }
    OnLine(o, L, s, Ln, px, tol, parked, fols);
  }
  // ---- 4. ligne d'arrêt du jour
  const IsApp = c => !!c && c.startsWith(AppTag);
  const History = () => (S().deals || []).filter(d => d.closePositionDetail).map(d => { const c = d.closePositionDetail, k = 10 ** (c.moneyDigits || 2); return { PositionId: d.positionId, NetProfit: ((c.grossProfit || 0) + (c.swap || 0) + (c.commission || 0)) / k, ClosingTime: d.executionTimestamp, Comment: d.cm, EntryTime: ((S().deals || []).find(x => x.positionId === d.positionId && !x.closePositionDetail) || {}).executionTimestamp || d.openTs || 0 }; });
  function ReadCap() {
    let best = null;
    for (const o of PendingOrders()) {
      if (!o.Comment || !o.Comment.startsWith(CapTag)) continue; const f = o.Comment.slice(CapTag.length).trim().split('/'); if (f.length < 3) continue;
      const v = f[0].split(','), d0 = B36(f[1]), ack = B36(f[2]); if (v.length < 2 || d0 === null || ack === null) continue;
      const c = { A: N(v[0]), B: N(v[1]), Day0: d0, Ack: ack, Id: o.Id }; if (isNaN(c.A) || isNaN(c.B)) continue;
      if (V11 && f.length > 3) { const u = f[3].split(','), from = B36(u[3]); if (u.length >= 6 && from !== null) { Object.assign(c, { R: N(u[0]), G: N(u[1]), F0: N(u[2]), From: from, Away: N(u[4]), Lim: N(u[5]) }); c.Up = c.R > 0 && c.G > 0 && c.G < 1 && c.Lim > 0 && !isNaN(c.Away); } }
      if (!best || c.Id > best.Id) best = c;
    }
    return best;
  }
  const Climb = (F, top, r, g) => top >= r - 0.005 ? Math.max(isNaN(F) ? 0 : F, Math.round((top - Math.max(r, (1 - g) * top)) * 100) / 100) : F;
  function Replay(c, today, start, L) {
    let s = today ? c.Away : 0, lim = today ? c.Lim : c.B, top = 0, f = today ? c.F0 : NaN, at = 0; const from = today ? c.From * Minute : 0, under = () => isNaN(f) ? -s >= lim - 1e-6 : s <= f + 0.004;
    if (under()) at = start;
    for (const d of L) { s += d.Net; if (d.Last >= from && s > top + 1e-9) { top = s; f = Climb(f, top, c.R, c.G); } if (under()) { if (at === 0) at = d.Last; } else at = 0; }
    R.dayF = f; R.dayS = s; return at;
  }
  function Hit() {
    if (window.__RB_OLD || window.__RB_V3) return 0;
    const c = ReadCap(); if (!c) return 0; const nw = now(), k = Flr(Math.trunc(nw / Minute) - c.Day0, 1440); if (k < 0) return 0;
    const key = History().length + '|' + Positions().length + '|' + k + '|' + c.Id; if (key === R.hitKey) return R.hitAt;
    const start = (c.Day0 + k * 1440) * Minute, lim = k === 0 ? c.A : c.B; let at = 0, sum = 0; R.dayF = NaN; R.dayS = 0;
    if (k === 0 || lim > 0) {
      const open = new Set(Positions().map(p => String(p.Id))), by = {};
      for (const h of History()) { if (open.has(String(h.PositionId))) continue; const d = by[h.PositionId] || (by[h.PositionId] = { Net: 0, Last: 0 }); d.Net += h.NetProfit; d.Last = Math.max(d.Last, h.ClosingTime); }
      const done = Object.values(by).filter(x => x.Last >= start && x.Last <= nw).sort((a, b) => a.Last - b.Last);
      if (c.Up) at = Replay(c, k === 0, start, done); else { if (lim <= 0) at = start; }
      if (!c.Up) for (const d of done) { sum += d.Net; if (-sum >= lim - 1e-6) { if (at === 0) at = d.Last; } else at = 0; }
    }
    R.hitKey = key; R.hitAt = at > c.Ack * Minute ? at : 0; return R.hitAt;
  }
  function Doomed(o, hit) { if (hit <= 0 || !IsApp(o.Comment)) return false; if (V6 && IsRes(o.Comment) && (Held(o, sym()) || PlaceToday())) return false; if (!LineTok(o.Comment)) return true; const L = ParseLine(o.Comment); return !L || L.ArmT <= hit; }
  function Cut() {
    if (!PendingOrders().some(o => IsApp(o.Comment))) return; const hit = Hit(); if (hit <= 0) return;
    const L = PendingOrders().filter(o => Doomed(o, hit)); if (!L.length) return;
    Trace(hit, L.map(o => Cid(o.Comment)).filter(c => c !== '' && !HasPos(c))); let n = 0;
    for (const o of L) { if (R.ordWait[o.Id] && now() < R.ordWait[o.Id]) continue; const r = R.noCancel ? { ok: false, err: 'refus' } : CancelPendingOrder(o); if (r.ok) { n++; delete R.ordWait[o.Id]; delete R.ordFails[o.Id]; } else Fail(o, 'ligne d’arrêt touchée mais retrait refusé'); }
    if (n > 0) Print(`🛑 Ligne d’arrêt touchée : ${n} retirée(s)`);
  }
  function Trace(hit, cids) {
    const head = CutTag + Math.trunc(hit / Minute).toString(36);
    for (const o of PendingOrders()) if (o.Comment && o.Comment.startsWith(CutTag)) for (const c of o.Comment.split(' ').slice(2)) { const i = cids.indexOf(c); if (i >= 0) cids.splice(i, 1); }
    while (cids.length > 0) {
      let t = head; while (cids.length > 0 && t.length + 1 + cids[0].length <= 100) t += ' ' + cids.shift(); if (t === head) return;
      const s = sym(), px = round(s.Bid * 0.5, s.Digits); PlaceLimitOrder('Buy', s.VolumeInUnitsMin, px, 'TP-coupe', round(px * 0.98, s.Digits), null, now() + 30 * Day, t);
    }
  }
  // ---- 5. garde-fous (v5)
  const Words = c => c.split(' ').filter(Boolean);
  const In = cid => !!cid && (HasPos(cid) || History().some(h => IsApp(h.Comment) && Cid(h.Comment) === cid));
  function PartnerIn(cid) { for (const o of PendingOrders()) { if (!o.Comment || !o.Comment.startsWith(DuoTag)) continue; const w = Words(o.Comment); if (w.length < 3) continue; if ((w[1] === cid && In(w[2])) || (w[2] === cid && In(w[1]))) return true; } return false; }
  function Orphan(m, alive) { if (alive) { delete R.orphan[m.Id]; return; } if (!(m.Id in R.orphan)) { R.orphan[m.Id] = now(); return; } if (now() - R.orphan[m.Id] >= OrphanSec * 1000) { CancelPendingOrder(m); delete R.orphan[m.Id]; } }
  const byCid = c => PendingOrders().filter(o => IsApp(o.Comment) && Cid(o.Comment) === c);
  function Duo() {
    for (const m of PendingOrders().filter(o => o.Comment && o.Comment.startsWith(DuoTag))) {
      const w = Words(m.Comment); if (w.length < 3) continue; const a = In(w[1]), b = In(w[2]), A = byCid(w[1]), B = byCid(w[2]);
      if (a || b) { const rest = [...(a ? B : []), ...(b ? A : [])]; for (const o of rest) { if (R.ordWait[o.Id] && now() < R.ordWait[o.Id]) continue; const r = R.noCancel ? { ok: false, err: 'refus' } : CancelPendingOrder(o); if (r.ok) Print(`🔀 #${o.Id} retiré`); else Fail(o, 'retrait refusé'); } if (!rest.length) CancelPendingOrder(m); continue; }
      Orphan(m, A.length > 0 && B.length > 0);
    }
  }
  function TwinKey(c) { if (!V11 || !IsApp(c) || (!LineTok(c) && !IsRes(c))) return null; const id = Cid(c); return id.length !== 6 || !'rv'.includes(id[0]) ? null : id.slice(0, 4) + c.slice(AppTag.length + id.length); }
  const PlanSeen = (k, cid) => (R.plans[k] = R.plans[k] || new Set()).add(cid);
  function Twin() {
    if (!V11) return; for (const p of Positions()) { const k = TwinKey(p.Comment); if (k) PlanSeen(k, Cid(p.Comment)); }
    const G = {}; for (const o of PendingOrders()) { const k = TwinKey(o.Comment); if (k) (G[k] = G[k] || []).push(o); }
    for (const k in G) { G[k].forEach(o => PlanSeen(k, Cid(o.Comment))); const last = Math.max(...G[k].map(o => o.Id)); for (const o of G[k]) { const me = Cid(o.Comment), gone = [...R.plans[k]].some(c => c !== me && In(c)); if ((o.Id === last && !gone) || (R.ordWait[o.Id] && now() < R.ordWait[o.Id])) continue; Cancel(o, gone ? 'en double, déjà partie' : 'en double', 'd'); } }
  }
  const IsTwin = o => { const k = TwinKey(o.Comment); return !!k && PendingOrders().some(q => q.Id > o.Id && TwinKey(q.Comment) === k); };
  function Wide(o, L, s) {
    if (!V5) return false; let pct = SpreadPct; const Q = ReadRule(); if (Q) pct = Q.Spr; const sp = s.Ask - s.Bid;
    if (!(pct > 0) || !(sp > 0) || !(L.SlD > 0)) { R.wide.delete(o.Id); return false; }
    if (sp <= (R.wide.has(o.Id) ? 0.7 : 1) * pct / 100 * L.SlD) { if (R.wide.delete(o.Id)) Say('sp' + o.Id, 'spread revenu #' + o.Id); return false; }
    R.wide.add(o.Id); Say('sp' + o.Id, '↔️ spread trop large #' + o.Id); return true;
  }
  function SpreadGuard() { for (const o of PendingOrders()) { if (!IsApp(o.Comment) || !LineTok(o.Comment)) continue; const s = sym(); if (Parked(o, s)) continue; if (R.ordWait[o.Id] && now() < R.ordWait[o.Id]) continue; const L = ParseLine(o.Comment); if (L && Wide(o, L, s)) Park(o, L, s); } }
  function Hours() {
    const nw = now();
    for (const m of PendingOrders().filter(o => o.Comment && o.Comment.startsWith(HourTag))) {
      const w = Words(m.Comment), v = w[2] && w[2].length > 1 ? B36(w[2].slice(1)) : null; if (w.length < 3 || v === null || v <= 0) { Say('hp' + m.Id, 'heure illisible'); continue; }
      const abs = w[2][0] === '='; let live = false;
      for (const p of Positions()) { if (!IsApp(p.Comment) || Cid(p.Comment) !== w[1]) continue; live = true; if (nw >= (abs ? v * Minute : p.EntryTime + v * Minute)) Close(p, '⏰ Heure de sortie prévue'); }
      for (const o of byCid(w[1])) { live = true; if (abs && nw >= v * Minute && !(R.ordWait[o.Id] && nw < R.ordWait[o.Id])) Cancel(o, '⏰ heure passée : plus d’entrée'); }
      Orphan(m, live);
    }
  }
  function Close(p, why) { if (R.clWait[p.Id] && now() < R.clWait[p.Id]) return false; const r = ClosePosition(p); if (r.ok) { Print(`${why} : #${p.Id} fermée`); return true; } const n = (R.clFails[p.Id] || 0) + 1; R.clFails[p.Id] = n; R.clWait[p.Id] = now() + Math.min(300, 5 * 2 ** (n - 1)) * 1000; Say('cl' + p.Id, 'fermeture refusée #' + p.Id); return false; }
  function ReadRule() { let best = null; for (const o of PendingOrders()) { if (!o.Comment || !o.Comment.startsWith(RuleTag)) continue; const f = o.Comment.slice(RuleTag.length).trim().split('/'), d0 = B36(f[1]); if (f.length < 3 || d0 === null) continue; const c = { Net: N(f[0]), Spr: N(f[2]), Day0: d0, Id: o.Id }; if (isNaN(c.Net) || isNaN(c.Spr)) continue; if (!best || c.Id > best.Id) best = c; } return best; }
  function Net() {
    const Q = ReadRule(); if (!Q) { R.netSec = 0; return; } const nw = now(), k = Flr(Math.trunc(nw / Minute) - Q.Day0, 1440), start = (Q.Day0 + k * 1440) * Minute; let done = R.netDay === start; const ids = new Set(done ? R.netIds : []);
    for (const o of PendingOrders()) { if (!o.Comment || !o.Comment.startsWith(NetTag)) continue; const w = Words(o.Comment), at = B36(w[1]); if (w.length < 2 || at === null) continue; const mine = w.slice(3).map(B36).filter(x => x !== null); if (at * Minute >= start) { done = true; mine.forEach(x => ids.add(x)); } else if (Positions().some(p => mine.includes(p.Id))) mine.forEach(x => ids.add(x)); else CancelPendingOrder(o); }
    for (const p of Positions().filter(q => ids.has(q.Id))) Close(p, '🛟 Filet');
    if (done || !(Q.Net > 0) || !Positions().length) { R.netSec = 0; return; }
    const sum = History().filter(h => h.ClosingTime >= start && h.ClosingTime <= nw).reduce((a, h) => a + h.NetProfit, 0), tot = sum + Positions().reduce((a, q) => a + NetProfit(q), 0); R.netTot = tot;
    if (tot > -Q.Net + 1e-6) { R.netSec = 0; return; } if (++R.netSec < 3) return; R.netSec = 0;
    const all = Positions(); R.netDay = start; R.netIds = new Set(all.map(p => p.Id));
    { const L = all.map(p => Number(p.Id).toString(36)), head = NetTag + Math.trunc(nw / Minute).toString(36) + ' ' + Math.round(-tot); while (L.length) { let t = head; while (L.length && t.length + 1 + L[0].length <= 100) t += ' ' + L.shift(); const s = sym(), px = round(s.Bid * 0.5, s.Digits); PlaceLimitOrder('Buy', s.VolumeInUnitsMin, px, 'TP-filet', round(px * 0.98, s.Digits), null, nw + 30 * Day, t); } }
    Print(`🛟 FILET : ${tot}`); for (const p of all) Close(p, '🛟 Filet');
  }
  // ---- 6. réserve (v6)
  const ResTok = c => { if (!IsApp(c)) return null; const t = c.slice(c.lastIndexOf(' ') + 1); return t.length > 1 && t[0] === 'R' && !isNaN(N(t.slice(1))) ? t.slice(1) : null; };
  const IsRes = c => ResTok(c) !== null;
  const Held = (o, s) => { const m = (s.Bid + s.Ask) / 2; return !(m > 0) || o.TargetPrice < 0.4 * m || o.TargetPrice > 1.7 * m; };
  function ReadPlace() {
    let best = null;
    for (const o of PendingOrders()) {
      if (!o.Comment || !o.Comment.startsWith(PlaceTag)) continue; const f = o.Comment.slice(PlaceTag.length).trim().split('/'), d0 = B36(f[1]), un = B36(f[2]); if (f.length < 4 || d0 === null || un === null) continue;
      const v = f[0].split(','); if (v.length < 4 || !(N(v[0]) > 0)) continue; const c = { Lim: N(v[0]), Max: Lg(v[1]), Pause: Lg(v[2]), Row: Lg(v[3]), Day0: d0, Until: un, Id: o.Id, Up: V11 && v[4] === '1', Cids: f[3].split('.') }; if (!best || c.Id > best.Id) best = c;
    }
    return best;
  }
  const PlaceToday = () => { const p = ReadPlace(); return p && Flr(Math.trunc(now() / Minute) - p.Day0, 1440) === 0 ? p : null; };
  const Val = s => s.PipValue / s.PipSize, Units = lot => Math.round(lot * 100) / 100, Waiting = o => !!R.ordWait[o.Id] && now() < R.ordWait[o.Id];
  function ReadRes(o) {
    const s = sym(), x = { O: o, Cid: Cid(o.Comment), D: o.raw.tradeData.tradeSide === 1 ? 1 : -1, Held: Held(o, s), L: null, Stp: false, Native: false }; let dist;
    if (LineTok(o.Comment)) { x.L = ParseLine(o.Comment); if (!x.L) return null; x.Lot = x.L.Lot; dist = x.L.SlD; }
    else {
      const kv = Kv(o.Comment); if (!kv || kv.P === undefined) return null; const f = kv.P.split(','), at = B36(f[5]); if (f.length < 6 || at === null) return null;
      x.Stp = f[0] === 's'; x.E = N(f[1]); x.Sl = N(f[2]); x.Tp = N(f[3]); x.Lot = N(f[4]); x.At = at * Minute; { const end = V10 && f.length > 6 ? B36(f[6]) : null; if (end !== null) x.End = end * Minute; } dist = x.D * (x.E - x.Sl);
      if (kv.x !== undefined) { const a = kv.x.split(','); x.Native = a.length >= 5 && a[0] === 't' && N(a[3]) <= 1.0001; }
    }
    if (!(dist > 0) || !(x.Lot > 0)) return null;
    const mine = dist * Units(x.Lot) * Val(s), app = N(ResTok(o.Comment)); x.Cost = Math.max(mine, app);
    if (!(mine > 0) || !(app > 0) || mine > 2 * app + 2 || app > 2 * mine + 2) { Say('rv' + x.Cid, `⚠️ risque ${mine} / ${app} trop différent`); x.Cost = NaN; }
    return x;
  }
  function Reserve() {
    R.deny.clear(); const all = [];
    for (const o of PendingOrders().filter(q => IsRes(q.Comment))) { if (In(Cid(o.Comment))) { if (!Waiting(o)) Cancel(o, 'déjà entré'); continue; } const x = ReadRes(o); if (!x) { Say('rp' + o.Id, 'réserve illisible #' + o.Id); continue; } if (x.End > 0 && now() > x.End) { if (!Waiting(o)) Cancel(o, '⌛ son biseau est fini'); continue; } all.push(x); if (x.Held && !x.L && Beyond(x)) R.gone.add(x.Cid); }
    if (!all.length) return; const Q = PlaceToday(); if (!Q) return;
    const nw = now(), start = Q.Day0 * Minute, T = Totals(start, nw); let eur = 0, unk = null;
    for (const p of Positions()) { if (p.StopLoss == null || !(p.StopLoss > 0)) { unk = 'une position sans stop'; continue; } const v = (p.TradeType === 'Buy' ? 1 : -1) * (p.EntryPrice - p.StopLoss) * p.raw.tradeData.volume / 100 * Val(sym()); if (v > 0) eur += v; }
    const W = WaitCosts(); if (W.unk) unk = W.unk; let kept = 0, floor = false;
    if (Q.Up) { const cap = ReadCap(); if (!cap || !cap.Up || cap.Day0 !== Q.Day0) { Say('rw', '📦 en pause : j’attends la règle de ta ligne d’arrêt'); return; } Hit(); if (!isNaN(R.dayF)) { kept = Math.max(0, Math.min(cap.Lim, cap.Lim - (R.dayS - T.part - R.dayF)) - T.loss - Math.max(0, -cap.Away)); floor = R.dayS <= R.dayF + 0.004; } }
    const room = Q.Lim - T.loss - kept - eur - W.wait, stop = T.loss >= Q.Lim - 0.004 || floor; R.room = room;
    const ix = x => { const i = Q.Cids.indexOf(x.Cid); return i < 0 ? 1e9 : i; }, armed = all.filter(x => !x.Held).sort((a, b) => ix(b) - ix(a));
    if (stop) { armed.forEach(x => Hold(x, "ligne d'arrêt touchée")); return; }
    const key = History().length + '|' + Positions().length; if (key !== R.resKey) { R.resKey = key; R.resAt = nw; } if (nw - R.resAt < (window.__RB_CALM ?? 3000)) return;
    if (!unk && -room > Math.max(1, Q.Lim * 0.02) && armed.length) { Hold(armed[0], 'plus assez de place'); return; }
    const why = unk ? unk : Q.Max > 0 && T.n + W.n >= Q.Max ? 'nombre de positions' : Q.Row > 0 && T.row >= Q.Row ? 'série' : Q.Pause > 0 && T.last > 0 && nw < T.last + Q.Pause * Minute ? 'pause après une perte' : nw < Q.Until * Minute ? 'pause en cours' : null;
    if (why) { Say('rw', '📦 en pause : ' + why); return; }
    for (const c of Q.Cids) {
      const x = all.find(q => q.Held && q.Cid === c); if (!x || isNaN(x.Cost) || Waiting(x.O) || PartnerIn(c) || IsTwin(x.O)) continue;
      if (Math.max(0, x.Cost - PartnerCost(c, W.c)) > room + 0.5) continue; if (Passed(x, nw)) { Say('rg' + c, '📦 prix déjà passé'); continue; }
      Say('rw', '📦 il y a la place'); Arm(x); return;
    }
  }
  function Beyond(x) { const s = sym(), px = x.D > 0 ? s.Ask : s.Bid; return px > 0 && (x.Stp ? x.D * (px - x.E) >= 0 : x.D * (px - x.E) <= 0); }
  function Passed(x, nw) {
    if (R.gone.has(x.Cid)) return true; let hit;
    if (!x.L) hit = Beyond(x) || UtBars('M5', x.At, nw).some(b => b.T >= x.At && b.L <= x.E && b.H >= x.E);
    else { const L = x.L, s = sym(); L.Shut = Shut(L, nw); const Pp = Per(L.Ut), B = UtBars(L.Ut, L.ArmT, nw).filter(b => b.T >= L.ArmT);
      if (V8 && L.Kind !== 't') {
        const cl = UtBars(L.Ut, L.ArmT, nw).filter(b => b.T + Pp <= nw && b.T + Pp > L.ArmT), c = cl.find(b => L.Side * (b.C - LineAt(L, b.T + Pp)) > L.Tol);
        if (!c || L.Kind === 'b') hit = !!c;
        else { const T0 = c.T + Pp; hit = cl.some(b => b.T + Pp > T0 && L.Side * (b.C - LineAt(L, b.T + Pp)) < -L.Tol) || L.Side * (s.Bid - LineAt(L, nw)) <= 0 || UtBars('M5', T0, nw).some(b => b.T >= T0 && L.Side * ((L.Side > 0 ? b.L : b.H) - LineAt(L, b.T + 15e4)) <= 0); }
      } else if (L.Kind !== 't') hit = B.some(b => L.Side * (b.C - LineAt(L, b.T + Pp)) > L.Tol); else if (L.MinN > 0) hit = false; else hit = L.Side * ((L.Side > 0 ? s.Ask : s.Bid) - LineAt(L, nw)) <= 0 || B.some(b => { const v = LineAt(L, b.T + Pp / 2); return b.L <= v && b.H >= v; }); }
    if (hit) R.gone.add(x.Cid); return hit;
  }
  function Totals(start, nw) {
    const open = new Set(Positions().map(p => String(p.Id))), day = new Set(Positions().filter(p => p.EntryTime >= start).map(p => String(p.Id))), part = {}, by = {};
    for (const h of History()) { const k = String(h.PositionId); if (h.EntryTime >= start) day.add(k); if (open.has(k)) { part[k] = (part[k] || 0) + h.NetProfit; continue; } const d = by[k] || (by[k] = { Net: 0, Last: 0 }); d.Net += h.NetProfit; d.Last = Math.max(d.Last, h.ClosingTime); }
    let sum = 0, row = 0; for (const d of Object.values(by).filter(x => x.Last >= start && x.Last <= nw).sort((a, b) => a.Last - b.Last)) { sum += d.Net; row = d.Net < 0 ? row + 1 : 0; }
    const lp = Object.values(part).filter(v => v < 0).reduce((a, v) => a - v, 0); return { part: lp, loss: Math.max(0, -sum) + lp, n: day.size, row, last: Math.max(0, ...Object.values(by).filter(x => x.Net < 0).map(x => x.Last)) };
  }
  function WaitCosts() {
    const c = {}; let wait = 0, n = 0, unk = null;
    for (const o of PendingOrders()) {
      const t = o.Comment || ''; if (o.Label === HbLabel || (t.startsWith('TP-') && !IsApp(t))) continue; const s = sym(); if (IsRes(t) && Held(o, s)) continue; let v;
      if (IsApp(t) && LineTok(t)) { const L = ParseLine(t); if (!L) { unk = 'illisible'; continue; } v = L.SlD * RealVol(L) * Val(s); } else { if (!(o.StopLoss > 0)) { unk = 'un ordre sans stop'; continue; } v = Math.abs(o.TargetPrice - o.StopLoss) * o.VolumeInUnits * Val(s); }
      n++; wait += v; if (IsApp(t)) c[Cid(t)] = v;
    }
    for (const o of PendingOrders()) { if (!o.Comment || !o.Comment.startsWith(DuoTag)) continue; const w = Words(o.Comment); if (w.length >= 3 && w[1] in c && w[2] in c) wait -= Math.min(c[w[1]], c[w[2]]); }
    return { c, wait, n, unk };
  }
  function PartnerCost(cid, c) { let best = 0; for (const o of PendingOrders()) { if (!o.Comment || !o.Comment.startsWith(DuoTag)) continue; const w = Words(o.Comment); if (w.length < 3 || (w[1] !== cid && w[2] !== cid)) continue; const k = w[1] === cid ? w[2] : w[1]; if (k in c) best = Math.max(best, c[k]); } return best; }
  const Mod = (...a) => R.noMod ? { ok: false, err: 'refus' } : ModifyPendingOrder(...a);
  function Arm(x) {
    const o = x.O, s = sym(); let r;
    if (x.L) { const m = (s.Bid + s.Ask) / 2, pk = round(x.D > 0 ? m * 0.5 : m * 1.5, s.Digits); r = Mod(o, pk, round(pk - x.D * x.L.SlD, s.Digits), null, x.L.Exp, s.VolumeInUnitsMin, false); }
    else r = Mod(o, x.E, x.Sl, x.Tp > 0 ? x.Tp : null, x.End > 0 ? x.End : null, Units(x.Lot), x.Native);
    if (!r.ok) { Fail(o, 'refus d’armer'); return; } delete R.ordFails[o.Id]; Print(`📦 #${o.Id} : armée`);
  }
  function Hold(x, why) {
    const o = x.O, s = sym(); R.deny.add(x.Cid); if (Waiting(o)) return; const low = (x.D > 0) !== x.Stp, m = (s.Bid + s.Ask) / 2, pk = round(low ? m * 0.3 : m * 1.9, s.Digits), dist = x.L ? x.L.SlD : x.D * (x.E - x.Sl);
    const r = Mod(o, pk, round(pk - x.D * dist, s.Digits), null, x.L ? x.L.Exp : x.End > 0 ? x.End : null, s.VolumeInUnitsMin, false); if (r.ok) { delete R.ordFails[o.Id]; Print(`📦 #${o.Id} : retourne en réserve, ${why}`); } else Fail(o, 'à remettre en réserve, refusé');
  }
  function Lines() { const fols = Fols(), hit = Hit(); for (const o of PendingOrders()) { if (!o.Comment || !o.Comment.startsWith(AppTag) || !LineTok(o.Comment) || Doomed(o, hit)) continue; if (V6 && IsRes(o.Comment) && (Held(o, sym()) || R.deny.has(Cid(o.Comment)))) continue; if (R.ordWait[o.Id] && now() < R.ordWait[o.Id]) continue; if (IsTwin(o)) continue; try { LineStep(o, fols); } catch (e) { Fail(o, e.message); } } }
  Object.assign(R, {
    ParseLine, Shut, Duo, Reserve, ReadPlace, IsRes, Held, Hours, Net, SpreadGuard, ReadRule, Hit, Cut, ReadCap, LineAt, OpenMs, Fols, Follow, ParseFol, Events, Lines, Pilot, Heartbeat, CleanStops,
    start() { R.on = true; Heartbeat(); Cut(); Twin(); if (V5) Duo(); if (V6) Reserve(); Lines(); Print('robot démarré'); },
    tick() { if (!R.on) return; if (V5) Net(); Cut(); Twin(); if (V5) Duo(); if (V6) Reserve(); if (V5) Hours(); Pilot(); GainTrail(); if (V5) SpreadGuard(); Lines(); Follow(); CleanStops(); if (now() >= R.hbNext) Heartbeat(); },
    stop() { R.on = false; for (const o of PendingOrders().filter(x => x.Label === HbLabel)) CancelPendingOrder(o); Print('robot arrêté'); }
  });
})();
