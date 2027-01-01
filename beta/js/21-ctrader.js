/* ==========================================================================
   CTRADER : lecture seule de ton compte (Open API Spotware)
   Synchronise tes transactions, les regroupe par position, te les fait rapprocher
   de tes fiches (une confirmation par position), crée sinon une fiche « hors app »,
   et répond seul à l'après coup (SL ou TP touché en premier) à partir des bougies M1.
   Les clés restent dans ce téléphone (IndexedDB, store meta, id « ctrader »), jamais dans la sauvegarde.
   ========================================================================== */
var CT = null;                 /* état chargé depuis IndexedDB */
var ctBusy = false, ctMsg = '', ctOpenCard = {};
const CT_HOST = 'wss://demo.ctraderapi.com:5036', CT_HOST_LIVE = 'wss://live.ctraderapi.com:5036';
const CT_PT = { APP_AUTH: 2100, ACC_AUTH: 2102, SYMBOLS: 2114, SYMBOL_BY_ID: 2116, DEALS: 2133, BARS: 2137, ERROR: 2142, REFRESH: 2173, HEARTBEAT: 51 };
const CT_TOK_LIFE = 2628000e3; /* 30 jours */
const CT_GUESS = [[/GER|DE40|DE30|DAX/i, 'DAX'], [/US30|DJ|WS30|DOW/i, 'DJ'], [/NAS|US100|NDX|USTEC/i, 'NASDAQ'], [/SPX|US500|SP500/i, 'SP500'], [/BTC/i, 'BTC'], [/ETH/i, 'ETH'], [/XAU|GOLD/i, 'XAUUSD'], [/XAG|SILVER/i, 'XAGUSD']];

async function ctLoad() { try { CT = (await dbGet('meta', 'ctrader')) || null; } catch { CT = null; } return CT; }
async function ctSave(patch) { CT = { ...(CT || { id: 'ctrader' }), ...patch, id: 'ctrader' }; await dbPut('meta', CT); return CT; }
const ctReady = () => !!(CT && CT.cid && CT.csec && CT.tok && CT.acc);

/* réponse perdue : la demande est peut-être passée quand même (jamais « réessaie » sans avoir relu cTrader) */
const ctLost = m => { const e = new Error(m); e.lost = true; return e; };
/* SESSION COUPÉE PAR CTRADER (29/12) : maintenance, clé renouvelée ailleurs, serveur relancé. La prise reste ouverte mais le compte n'y est plus : prix figés, tout est refusé, « Clôturer » compris.
   cTrader le dit par un message (2147, 2148, 2164), ou en refusant la demande suivante (`e.dead`). Dans les deux cas la prise est fermée : chaque connexion se rouvre comme après une coupure de réseau. */
const CT_CUT = /ACCOUNT_NOT_AUTHORIZED|CLIENT_NOT_AUTHENTICATED|account is not authorized/i;
const ctIsCut = m => m.payloadType === 2148 || ([2147, 2164].includes(m.payloadType) && (L => !L.length || L.map(String).includes(String(CT.acc)))([].concat(m.payload?.ctidTraderAccountIds ?? m.payload?.ctidTraderAccountId ?? [])));
/* ---------- client WebSocket JSON ---------- */
function ctClient(live) {
  let ws, hb, wd, seq = 0, seen = 0, probe = null, over = false; const slow = [];
  const wait = new Map();
  const down = () => { if (over) return; over = true; clearInterval(hb); clearInterval(wd); wait.forEach(w => w.rej(ctLost('Connexion fermée par le serveur.'))); wait.clear(); if (api.onClose) try { api.onClose(); } catch {} };
  const kill = () => { const w = ws; down(); try { w.onclose = w.onmessage = null; w.close(); } catch {} };
  const api = {
    /* tunnel, ascenseur, changement de réseau : la prise a l'air ouverte mais plus rien ne passe. Le prix restait affiché comme vivant, et un ordre écrit dedans
       pouvait partir tout seul au retour du réseau, à un autre prix (24/12). On demande donc une réponse : rien en `ms` = prise morte, fermée, puis rouverte. */
    alive: ms => probe || (probe = api.send(2124, { ctidTraderAccountId: Number(CT.acc) }, ms).then(() => { }, e => { if (e.dead) throw e; if (!e.lost) return; kill(); throw new Error('Le réseau ne répond plus. Rien n’est parti : réessaie quand le prix bouge à nouveau.'); }).finally(() => { probe = null; })),
    fresh: () => Date.now() - seen < 3000 ? Promise.resolve() : api.alive(4000),
    watch: () => { clearInterval(wd); wd = setInterval(() => { const q = Date.now() - seen; if (!document.hidden && !probe && q > (wait.size ? 27000 : 12000)) api.alive(8000).catch(() => {}); }, 3000); },
    open: () => new Promise((res, rej) => {
      ws = new WebSocket(live ? CT_HOST_LIVE : CT_HOST);
      const to = setTimeout(() => { rej(new Error('Serveur cTrader injoignable (réseau ?).')); api.close(); }, 15000);
      ws.onopen = () => { clearTimeout(to); seen = Date.now(); hb = setInterval(() => { try { ws.send(JSON.stringify({ payloadType: CT_PT.HEARTBEAT, payload: {} })); } catch {} }, 10000); res(); };
      ws.onerror = () => { clearTimeout(to); rej(new Error('Connexion au serveur cTrader impossible.')); };
      ws.onclose = down;
      ws.onmessage = ev => { seen = Date.now();
        let m; try { m = JSON.parse(ev.data); } catch { return; }
        if (api.ok && ctIsCut(m)) return kill(); /* `ok` : compte ouvert sur cette prise (ctSession). Pendant l'ouverture ou un renouvellement de clé, ce message parle des autres */
        const w = m.clientMsgId && wait.get(m.clientMsgId);
        if (!w) { if (api.onEvent) try { api.onEvent(m); } catch {} return; } /* messages spontanés du serveur (prix en direct) */
        wait.delete(m.clientMsgId);
        if (m.payloadType === CT_PT.ERROR || (m.payload && m.payload.errorCode)) { const e = new Error(m.payload?.description || m.payload?.errorCode || 'Refusé par le serveur'); e.code = m.payload?.errorCode || ''; e.no = true; /* refus net : rien n'est passé */ e.dead = !!api.ok && CT_CUT.test(e.code + ' ' + e.message); w.rej(e); if (e.dead) kill(); }
        else w.res(m.payload || {});
      };
    }),
    send: (pt, payload, ms = 25000) => new Promise((res, rej) => {
      const id = 'c' + (++seq); wait.set(id, { res, rej });
      const go = () => { if (!wait.has(id)) return;
        try { ws.send(JSON.stringify({ clientMsgId: id, payloadType: pt, payload })); } catch (e) { wait.delete(id); rej(e); return; }
        setTimeout(() => { if (wait.has(id)) { wait.delete(id); const e = ctLost('Le serveur cTrader ne répond pas.'); e.mute = true; rej(e); } }, ms); };
      if (pt !== CT_PT.BARS && pt !== CT_PT.DEALS) return go(); /* un ordre n'attend jamais */
      const t = Date.now(), at = Math.max(t, slow.length < 5 ? 0 : slow[slow.length - 5] + 1050); slow.push(at); if (slow.length > 9) slow.shift(); at > t ? setTimeout(go, at - t) : go(); /* historique : cTrader refuse au-delà de 5 demandes par seconde et par connexion */
    }),
    close: () => { try { clearInterval(hb); clearInterval(wd); ws && ws.close(); } catch {} }
  };
  return api;
}
/* ---------- changer de compte (démo → challenge → compte financé) ----------
   Tout ce qui appartient à un compte est rangé avec lui et retrouvé si tu y reviens. Avant (24/12), les entrées armées, le filet et les numéros
   d'instruments passaient sur le nouveau compte : un ordre aurait pu partir au mauvais endroit. */
const CT_PER = ['deals', 'syms', 'lastSync', 'matchFrom', 'orLines', 'orRes', 'rsMk', 'orPil', 'orFol', 'orFolM', 'orTrl', 'orSent', 'orSeen', 'orSpec', 'orLost', 'orDuo', 'orHx', 'orDraft', 'cvSyms', 'cvOff', 'gfMk', 'gfLog', 'flLog', 'arLog', 'filet', 'robotSeen', 'rb', 'ordPerm', 'ordLive', 'noSlim', 'cur', 'curId', 'prepLn', 'apFrom', 'ftmo', 'ftStep', 'mkH'];
const ctOther = t => !!(t.ct && (t.ct.acc ? String(t.ct.acc) !== String(CT.acc) : CT.accAt && !(toTs(t.ct.at) > CT.accAt)));
function ctSwitch(acc) { /* → ce qu'il faut écrire en plus dans CT quand le numéro de compte change */
  const old = String((CT && CT.acc) || ''); if (!old || old === String(acc)) return null;
  const by = { ...(CT.byAcc || {}) }, keep = by[String(acc)] || {}; by[old] = Object.fromEntries(CT_PER.filter(k => CT[k] !== undefined).map(k => [k, CT[k]])); delete by[String(acc)];
  return { ...Object.fromEntries(CT_PER.map(k => [k, keep[k]])), byAcc: by, accAt: Date.now() };
}
function ctFreshStart() { /* autre compte ou autre jeton : les connexions ouvertes sont encore à l'ancien */
  ordDisconnect(); OR.spec = {}; OR.pos = {}; OR.ord = {}; OR.trader = null; OR.retry = 0; OR.err = ''; OP.at = 0; OP.exCache = null; ordClose(); OT = null; LN.bars = {}; RD.C = {}; rdIdle(0); ctPosC = null;
  if (CV.on) chartClose(); else cvDisconnect(); CV.sym = null; CV.bars = []; ordEnsure();
}
async function ctSession() {
  const c = ctClient(!!CT.live);
  await c.open();
  try { await c.send(CT_PT.APP_AUTH, { clientId: CT.cid, clientSecret: CT.csec }); }
  catch (e) { c.close(); throw e; } /* sinon chaque nouvel essai laisserait une connexion ouverte */
  /* le renouvellement de la clé, à froid et jamais ici : 56-entretien.js. Refusée à l'ouverture : l'autre version l'a peut-être déjà renouvelée, sinon on le fait. */
  const auth = () => c.send(CT_PT.ACC_AUTH, { ctidTraderAccountId: Number(CT.acc), accessToken: CT.tok }), used = CT.tok;
  try { try { await auth(); } catch (e) { if (!keIsTok(e) || !await keHeal(c, used)) throw e; await auth(); } KE.dead = false; }
  catch (e) { c.close(); if (keIsTok(e)) KE.dead = true; if (!e.code || /MAINTENANCE|ROUTE|TIMEOUT|SERVER/i.test(e.code)) throw e; /* réseau coupé pile à ce moment, ou cTrader en maintenance : ce n'est pas ton jeton, l'appli réessaie seule (avant le 24/12 elle s'arrêtait là) */
    const x = new Error(/TOKEN|token|expired|invalid/i.test((e.code || '') + e.message) ? 'Ta clé cTrader est finie : refais-la sur la page Spotware et colle-la dans Réglages → cTrader.' : e.message); x.tok = true; throw x; }
  c.ok = true; return c;
}

/* ---------- transactions → positions ---------- */
const ctMoney = (v, md) => (Number(v) || 0) / 10 ** (Number.isFinite(Number(md)) ? Number(md) : 2);
const ctSide = s => s === 1 || s === 'BUY' ? 'Achat' : 'Vente';
/* synchro : la fiche peut avoir changé pendant qu'on attendait les bougies (bilan rempli, note ajoutée) → toujours la relire avant d'écrire */
const ctNow = t => trades.find(x => x.id === t.id) || t;
const ctOk = d => d.dealStatus == null || [2, 3, 'FILLED', 'PARTIALLY_FILLED'].includes(d.dealStatus);
var ctPosC = null; /* recalculé seulement quand les transactions, les noms ou les tailles de lot changent */
function ctPositions() {
  if (!CT || !CT.deals) return [];
  if (ctPosC && ctPosC.d === CT.deals && ctPosC.s === CT.syms && ctPosC.m === CT.map && ctPosC.o === CT.orSeen && ctPosC.z === zrAt()) return ctPosC.L.slice();
  const z = zrAt(), L = ctPositionsCalc().filter(p => !(z && p.closed && p.closeTs < z)).map(p => { const m = typeof ogOf === 'function' && ogOf(p.id); return m ? { ...p, cmt: m.cmt || '', slLast: m.sl || NaN, tpLast: m.tp || NaN, slSent: m.sl0 || NaN } : p; }); ctPosC = { d: CT.deals, s: CT.syms, m: CT.map, o: CT.orSeen, z, L }; return L.slice();
}
function ctPositionsCalc() {
  const by = {};
  Object.values(CT.deals).filter(ctOk).forEach(d => { (by[d.positionId] = by[d.positionId] || []).push(d); });
  return Object.entries(by).map(([pid, ds]) => {
    ds.sort((a, b) => a.executionTimestamp - b.executionTimestamp);
    const opens = ds.filter(d => !d.closePositionDetail), closes = ds.filter(d => d.closePositionDetail);
    if (!opens.length) return null;
    const sym = (CT.syms || {})[opens[0].symbolId] || {}, lot = Number(sym.lotSize) || 100, vol = d => Number(d.filledVolume ?? d.volume) || 0;
    const oV = opens.reduce((a, d) => a + vol(d), 0), cV = closes.reduce((a, d) => a + vol(d), 0);
    const wavg = arr => { const v = arr.reduce((a, d) => a + vol(d), 0); return v ? arr.reduce((a, d) => a + (Number(d.executionPrice) || 0) * vol(d), 0) / v : NaN; };
    const gross = closes.reduce((a, d) => a + ctMoney(d.closePositionDetail.grossProfit, d.closePositionDetail.moneyDigits ?? d.moneyDigits), 0);
    const swap = closes.reduce((a, d) => a + ctMoney(d.closePositionDetail.swap, d.closePositionDetail.moneyDigits ?? d.moneyDigits), 0);
    /* la commission d'une clôture (closePositionDetail) couvre déjà l'aller ET le retour du volume fermé :
       on n'ajoute la commission d'ouverture que pour la part encore ouverte (sinon elle compte deux fois) */
    const commOpen = opens.reduce((a, d) => a + ctMoney(d.commission, d.moneyDigits), 0);
    const commClose = closes.reduce((a, d) => a + ctMoney(d.closePositionDetail.commission, d.closePositionDetail.moneyDigits ?? d.moneyDigits), 0);
    const comm = commClose + commOpen * Math.max(0, 1 - (oV > 0 ? Math.min(cV, oV) / oV : 0));
    const closed = oV > 0 && closes.length > 0 && cV >= oV - 0.5; /* volumes entiers : 0,01 lot = 1 → une tolérance de 1 la croyait déjà clôturée */
    return {
      id: String(pid), symId: opens[0].symbolId, symName: sym.name || ('#' + opens[0].symbolId), instr: ctInstr(sym.name), digits: Number(sym.digits) || 2,
      dir: ctSide(opens[0].tradeSide), openTs: opens[0].executionTimestamp, closeTs: closed ? closes[closes.length - 1].executionTimestamp : null,
      entry: wavg(opens), entryFirst: Number(opens[0].executionPrice), lots: oV / lot, lotFirst: vol(opens[0]) / lot, adds: opens.length - 1,
      exit: closes.length ? wavg(closes) : NaN, partial: closes.length > 1, closedLots: cV / lot, gross, swap, comm, net: gross + swap + comm, closed, nDeals: ds.length
    };
  }).filter(Boolean).sort((a, b) => b.openTs - a.openTs);
}
function ctInstr(symName) {
  if (!symName) return '';
  const m = (CT && CT.map) || {};
  if (m[symName]) return m[symName];
  const g = CT_GUESS.find(([re]) => re.test(symName));
  return g ? g[1] : String(symName).replace(/\.cash$|\.c$|\.pro$/i, '').toUpperCase();
}
const ctLinkedIds = () => new Set([...trades, ...skipped].map(t => t.ct && t.ct.posId).filter(Boolean).map(String));
function ctPending() {
  if (!ctReady() || !CT.deals) return [];
  const L = ctLinkedIds(), from = toTs(CT.matchFrom || 0);
  return ctPositions().filter(p => !L.has(p.id) && p.openTs >= from);
}
const ctPx = (v, dg) => Number.isFinite(v) ? nFr(Number(v), Math.min(dg, 2), dg) : '—';
const ctRaw = (v, dg) => Number.isFinite(v) ? String(Math.round(v * 10 ** dg) / 10 ** dg) : '';
const ctLots = v => String(Math.round(v * 1000) / 1000);

/* ---------- fiche candidate : même instrument, même sens, entrée proche ---------- */
function ctCandidates(p) {
  const own = p.cmt && typeof opOwner === 'function' ? opOwner(p) : null; if (own && own !== 'new') return [own]; /* l'ordre est parti de cette fiche */
  if (ogFree(p)) return []; /* partie du ticket sans fiche : l'appli le sait, elle ne propose rien */
  const L = ctLinkedIds(), same = t => String(t.tInstrument || '').trim().toUpperCase() === String(p.instr).toUpperCase();
  return trades.filter(t => !(t.ct && t.ct.posId) && !ogOff(t) && !ogFar(t, p) && same(t) && (!t.tDirection || t.tDirection === p.dir)).map(t => {
    const ex = isExec(t), ts = ex ? toTs(t.tExecAt || t.tDate) : toTs(t.created || t.tDate);
    const dt = Math.abs(ts - p.openTs) / 6e4;
    if (ex && dt > 360) return null;
    if (!ex && (ts > p.openTs + 15 * 6e4 || p.openTs - ts > 36 * 36e5)) return null;
    const e = num(ex ? t.tEntryActual : t.tEntryPlan), pe = Number.isFinite(e) && p.entry ? Math.abs(e - p.entry) / p.entry * 1e4 : 50;
    return { t, sc: dt + pe * 2 + (ex ? 0 : 30) };
  }).filter(Boolean).sort((a, b) => a.sc - b.sc).map(x => x.t);
}
/* écarts entre ta fiche et cTrader : jamais écrasés sans ton accord */
function ctDiffs(t, p) {
  const out = [], dg = p.digits, d = (k, lab, mine, real, show) => out.push({ k, lab, mine, real, show });
  if (isExec(t)) {
    const e = num(t.tEntryActual); if (Number.isFinite(e) && Math.abs(e - p.entry) > Math.max(10 ** -dg, p.entry * 2e-5)) d('entry', 'Entrée', t.tEntryActual, ctRaw(p.entry, dg), ctPx(p.entry, dg));
    const l = num(t.tLotActual); if (Number.isFinite(l) && Math.abs(l - p.lots) > 1e-3) d('lot', 'Lot', t.tLotActual, ctLots(p.lots), ctLots(p.lots));
    const x = toTs(t.tExecAt); if (t.tExecAt && Math.abs(x - p.openTs) > 3 * 6e4) d('execAt', 'Heure d’entrée', fmtHM(x), new Date(p.openTs).toISOString(), fmtHM(p.openTs));
  }
  if (p.closed && isClosed(t)) {
    const xp = num(t.tExitActual); if (Number.isFinite(xp) && Math.abs(xp - p.exit) > Math.max(10 ** -dg, p.exit * 2e-5)) d('exit', 'Sortie', t.tExitActual, ctRaw(p.exit, dg), ctPx(p.exit, dg));
    const pn = Number(t.close.pnl); if (Number.isFinite(pn) && Math.abs(pn - p.net) > 0.5) d('pnl', 'Résultat', t.close.pnl, p.net.toFixed(2), sg(p.net));
    const xa = toTs(t.tExitAt || t.closedAt); if ((t.tExitAt || t.closedAt) && Math.abs(xa - p.closeTs) > 3 * 6e4) d('exitAt', 'Heure de sortie', fmtHM(xa), new Date(p.closeTs).toISOString(), fmtHM(p.closeTs));
  }
  return out;
}
const fmtHM = ts => new Date(ts).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
/* clôture vue par cTrader : même règle que partout (autoHowOf). Sorties partielles = prix MOYEN, qui ne dit pas comment chaque morceau est sorti : on demande.
   Suiveur prévu : il faut les bougies (meilleur prix atteint), c'est la synchro suivante qui tranche. */
function ctHow(t, p) {
  if (p.partial || trailOf(t)) return null;
  return autoHowOf({ ...t, tExitActual: String(p.exit), tEntryActual: t.tEntryActual || String(p.entry) });
}
function ctHowApply(t, p) {
  if (t.exitm && t.exitm.how) return;
  const r = ctHow(t, p);
  t.exitm = r ? emStamp({ ...(t.exitm || {}), how: r.v, howAuto: { v: r.v, why: r.why, at: new Date().toISOString(), ...(r.sure ? { sure: true } : {}) } })
    : { ...(t.exitm || {}), howAsk: !!p.partial || !trailOf(t) }; /* partiel ou ambigu : question posée ; suiveur : la synchro avec bougies s'en charge */
}
function ctSummary(p) { return { nDeals: p.nDeals, closedLots: p.closedLots, posId: p.id, acc: String(CT.acc), sym: p.symName, symId: p.symId, lots: p.lots, net: Math.round(p.net * 100) / 100, gross: Math.round(p.gross * 100) / 100, comm: Math.round(p.comm * 100) / 100, swap: Math.round(p.swap * 100) / 100, openTs: p.openTs, closeTs: p.closeTs, adds: p.adds, partial: p.partial, at: new Date().toISOString() }; }

/* applique une position cTrader à une fiche : remplit les vides, corrige les écarts acceptés */
function ctApplyPatch(t0, p, accept = [], follow = false) {
  const nowIso = new Date().toISOString(), t = { ...t0, events: [...(t0.events || [])] }, dg = p.digits, ev = [];
  const fill = (k, v) => { if (!String(t[k] ?? '').trim()) t[k] = v; };
  fill('tDirection', p.dir);
  const wasExec = isExec(t0);
  fill('tEntryActual', ctRaw(p.entry, dg)); fill('tLotActual', ctLots(p.lots));
  if (!t.tExecAt) t.tExecAt = new Date(p.openTs).toISOString();
  if (p.adds > 0) { fill('tEntryFirst', ctRaw(p.entryFirst, dg)); fill('tLotFirst', ctLots(p.lotFirst)); if (!(Number(t.tAdds) > 0)) t.tAdds = String(p.adds); }
  accept.forEach(k => {
    if (k === 'entry') t.tEntryActual = ctRaw(p.entry, dg);
    if (k === 'lot') t.tLotActual = ctLots(p.lots);
    if (k === 'execAt') t.tExecAt = new Date(p.openTs).toISOString();
    if (k === 'exit') t.tExitActual = ctRaw(p.exit, dg);
    if (k === 'pnl') t.close = { ...(t.close || {}), pnl: p.net.toFixed(2) };
    if (k === 'exitAt') { t.tExitAt = t.closedAt = new Date(p.closeTs).toISOString(); t.closedApprox = false; }
  });
  if (accept.length) ev.push(`Corrigé avec cTrader : ${accept.map(k => ({ entry: 'entrée', lot: 'lot', execAt: 'heure d’entrée', exit: 'sortie', pnl: 'résultat', exitAt: 'heure de sortie' }[k])).join(', ')}`);
  if (!wasExec) {
    if (typeof opLineStop === 'function') { const L = opLineStop(t, p); if (L) { Object.assign(t, L.patch); if (L.label) ev.push(L.label); } }
    const br = execBreaches({ ...t }, p.openTs, false), bp = breachPatch(br, nowIso);
    if (bp.execBreach) t.execBreach = bp.execBreach;
    t.hot = t.hot || hotSnap(t);
    t.events.push(...(bp.events || []));
    ev.push(`Exécutée à ${ctRaw(p.entry, dg)} · lot ${ctLots(p.lots)} (cTrader)`);
  }
  if (p.closed && !isClosed(t)) {
    fill('tExitActual', ctRaw(p.exit, dg));
    t.close = { ...(t.close || {}), pnl: p.net.toFixed(2) };
    t.tExitAt = t.tExitAt || new Date(p.closeTs).toISOString();
    t.closedAt = new Date(p.closeTs).toISOString(); t.closedApprox = false;
    ctHowApply(t, p);
    ev.push(`Clôturée chez cTrader à ${ctRaw(p.exit, dg)} · ${sg(p.net)}${p.partial ? ' (sorties partielles)' : ''}`);
  }
  t.ct = ctSummary(p);
  if (!follow) ev.unshift(`🔗 Rapprochée avec cTrader (position ${p.id})`);
  ev.forEach(l => t.events.push({ date: nowIso, label: l }));
  t.updated = nowIso;
  return t;
}

/* ---------- synchronisation ---------- */
async function ctSync(manual) {
  if (!ctReady() || ctBusy) { if (manual && !ctReady()) toast('Connecte d’abord ton compte : Réglages → cTrader.', true); return false; }
  if (!navigator.onLine) { if (manual) toast('Pas de réseau : synchronisation impossible.', true); return false; }
  ctBusy = true; ctMsg = 'Synchronisation…'; ctRender();
  let c;
  try {
    c = await ctSession();
    const acc = Number(CT.acc), now = Date.now();
    const firstTrade = Math.min(...[...trades, ...skipped].filter(isExec).map(execTsOf).filter(Number.isFinite), now);
    /* on récupère 30 jours la première fois ; ce qui s'affiche à rapprocher part de ta première fiche (modifiable) */
    const from0 = CT.lastSync ? toTs(CT.lastSync) - 3 * 864e5 : now - 30 * 864e5;
    const match0 = Math.max(now - 30 * 864e5, firstTrade - 864e5);
    const deals = { ...(CT.deals || {}) };
    let n = 0;
    for (let to = now; to > from0; to -= 7 * 864e5) {
      const from = Math.max(from0, to - 7 * 864e5);
      let hi = to, guard = 0;
      while (guard++ < 20) {
        const r = await c.send(CT_PT.DEALS, { ctidTraderAccountId: acc, fromTimestamp: Math.floor(from), toTimestamp: Math.floor(hi), maxRows: 500 });
        const ds = r.deal || [];
        ds.forEach(d => { if (!deals[d.dealId]) n++; deals[d.dealId] = d; });
        if (!r.hasMore || !ds.length) break;
        hi = Math.min(...ds.map(d => d.executionTimestamp)) - 1;
      }
    }
    /* noms, tailles de lot et décimales des instruments utilisés */
    const syms = { ...(CT.syms || {}) }, need = [...new Set(Object.values(deals).map(d => d.symbolId))].filter(id => !syms[id] || !syms[id].lotSize);
    if (need.length) {
      const L = await c.send(CT_PT.SYMBOLS, { ctidTraderAccountId: acc });
      (L.symbol || []).forEach(s => { if (need.includes(s.symbolId)) syms[s.symbolId] = { ...(syms[s.symbolId] || {}), name: s.symbolName }; });
      try { const D = await c.send(CT_PT.SYMBOL_BY_ID, { ctidTraderAccountId: acc, symbolId: need }); (D.symbol || []).forEach(s => { syms[s.symbolId] = { ...(syms[s.symbolId] || {}), lotSize: Number(s.lotSize) || 0, digits: Number(s.digits) || 0 }; }); } catch {}
    }
    await ctSave({ deals, syms, lastSync: new Date(now).toISOString(), matchFrom: CT.matchFrom || new Date(match0).toISOString(), lastErr: '' });
    await ogScan(c).catch(() => { }); const fix = await howFixAll().catch(() => 0); /* origine et vraie sortie des positions fermées (39-origine.js) */
    /* fiche dont l'ordre en attente (passé depuis l'appli) a été rempli : reliée seule, par le n° d'ordre */
    let lnk = 0;
    if (typeof ordLinkByOrder === 'function') for (const [t, p] of ordLinkByOrder()) {
      const u = ctApplyPatch(t, p, [], false); u.ctOrd = { ...(t.ctOrd || {}), status: 'filled' }; u.ord = { ...(t.ord || {}), app: true };
      u.events.push({ date: new Date().toISOString(), label: '📤 Ordre en attente déclenché chez cTrader' });
      await dbPut('trades', u); upsert(trades, u); lnk++;
    }
    const own = await ogAdopt().catch(() => 0), upd = await ctFollowLinked() + lnk;
    if (typeof opSyncRead === 'function') await opSyncRead(c).catch(() => { }); /* positions ouvertes : fiches créées, stops réels */
    const auto = await ctAfterScan(c) + fix;
    c.close();
    ctMsg = '';
    const pend = ctPending().filter(p => p.closed).length;
    if (manual || upd || own || auto || (n && curPage !== 'home')) /* sur l'Accueil la pastille et l'anneau le montrent déjà */ toast(`🔄 cTrader : ${n} transaction${n > 1 ? 's' : ''} nouvelle${n > 1 ? 's' : ''}${own ? ` · ${own} position${own > 1 ? 's' : ''} sans fiche ajoutée${own > 1 ? 's' : ''}` : ''}${upd ? ` · ${upd} clôture${upd > 1 ? 's' : ''} importée${upd > 1 ? 's' : ''}` : ''}${auto ? ` · ${auto} après coup détecté${auto > 1 ? 's' : ''} 🤖` : ''}${pend ? ` · ${pend} position${pend > 1 ? 's' : ''} à rapprocher` : ''}.`);
    return true;
  } catch (e) {
    try { c && c.close(); } catch {}
    ctMsg = ''; const hm = ctHuman(e); await ctSave({ lastErr: hm });
    if (manual || e.tok) toast('cTrader : ' + hm, true);
    return false;
  } finally { ctBusy = false; ctRender(); renderAll(); ogDraw($('tDetail').dataset.tid); apSoon(); setTimeout(() => arCheck().catch(() => { }), 50); }
}
/* erreurs cTrader traduites : ce qui se passe et quoi faire (au lieu du message brut du serveur) */
function ctHuman(e) {
  const raw = String((e && (e.code || '')) + ' ' + (e && e.message || '')).trim(), m = (e && e.message) || 'erreur inconnue';
  if (e && e.dead) return 'cTrader a coupé la session : je me reconnecte.';
  if (/CANT_ROUTE|cannot route|SERVER_IS_UNDER_MAINTENANCE|maintenance/i.test(raw))
    return `🛠 Serveur de trading injoignable : cTrader ou ton courtier est sans doute en maintenance (fréquent le week-end). Rien n'est perdu, réessaie plus tard. (${m})`;
  if (/Connexion fermée|impossible|timeout|délai|network|Failed to fetch/i.test(raw))
    return `📶 Connexion à cTrader interrompue : réseau faible ou serveur indisponible. Réessaie dans un moment. (${m})`;
  return m;
}
/* une fiche déjà rapprochée se met à jour seule quand la position se clôture chez cTrader (ce sont des faits) */
async function ctFollowLinked() {
  const P = Object.fromEntries(ctPositions().map(p => [p.id, p]));
  let n = 0;
  for (const t0 of trades.filter(t => t.ct && t.ct.posId)) {
    const t = ctNow(t0), p = P[String(t.ct.posId)]; if (!p) continue;
    const fx = zrFix(t, p);
    if (p.closed && !isClosed(t)) { const u = ctApplyPatch(t, p, [], true); await dbPut('trades', u); upsert(trades, u); n++; }
    else if (fx.length) { const u = ctApplyPatch(t, p, fx, true); await dbPut('trades', u); upsert(trades, u); } /* historique lancé : cTrader a le dernier mot (68-depart.js) */
    else if (p.nDeals !== (t.ct.nDeals || 0)) { const u = { ...t, ct: ctSummary(p) }; await dbPut('trades', u); upsert(trades, u); }
  }
  return n;
}

/* ---------- après coup automatique : bougies M1 jusqu'à 24 h après la sortie ---------- */
/* suiveur prévu mais sortie autrement (main, BE, TP) : que t'aurait donné le suiveur ? Rejoué avec les bougies cTrader. */
/* déduit la façon dont la position s'est fermée, à partir des prix : tranché seulement quand c'est net, sinon on te demande.
   best = meilleur prix atteint entre l'entrée et la sortie (bougies cTrader) : sert à reconnaître un suiveur 1 R prévu. */
function autoHowOf(t, lvl) {
  { const G = ogHow(t); if (G) return G; } /* cTrader l'a dit : rien à deviner */ /* lvl : stop qu'aurait eu ton plan de sortie au moment de la sortie (bougies cTrader) */
  const sf = t.snapshot?.fields || {}, d = sgn(t.tDirection), e = num(t.tEntryActual) || num(sf.tEntryPlan), x = num(t.tExitActual);
  const s0 = num(stop0(t) || t.tStop), s1 = num(t.tStop), tp = num(tp0Of(t)), R = Math.abs(e - s0);
  if (!d || ![e, x, s0].every(Number.isFinite) || !(R > 0) || Number(t.tPart) > 0 || (t.ct && Number(t.ct.closedLots) > 0 && Number(t.ct.nDeals) > 2)) return null; /* sorties partielles : à toi de dire */
  const tol = 0.05 * R, grey = 0.15 * R, at = lv => Number.isFinite(lv) && Math.abs(x - lv) <= tol, near = lv => Number.isFinite(lv) && Math.abs(x - lv) <= grey;
  const moved = Number.isFinite(s1) && Math.abs(s1 - s0) > tol;
  const tpA = num(t.tTarget); /* objectif réellement en place, s'il n'était plus celui de la fiche */
  if (at(tp) || at(tpA)) return { v: 'tp', why: 'sortie au prix de ton TP' };
  if (at(s0)) return { v: 'sl', why: 'sortie au prix de ton stop initial' };
  if (gfHx(t)) return { v: 'time', why: gfHxWhy(t) }; /* cTrader n'a pas encore répondu, mais l'heure prévue était passée */
  if (moved && at(s1) && t.trailMan) return { v: 'trail', why: 'sortie à ton stop suiveur' };
  if (moved && at(s1)) return Math.abs(s1 - e) <= tol ? { v: 'be', why: 'sortie à ton stop remonté à l’entrée' } : d * (s1 - e) > 0 ? { v: 'trail', why: 'sortie à ton stop remonté en gain' } : { v: 'sl', why: 'sortie à ton stop rapproché' };
  if (trailOf(t) && !Number.isFinite(lvl)) return null; /* plan suiveur mais pas de bougies : impossible de savoir si c'était le plan ou ta main */
  if (trailOf(t)) {
    const P = exitPlanOf(t), fx = v => String(+v.toFixed(2)).replace('.', ',');
    if (Math.abs(x - lvl) <= Math.max(tol, 0.1 * R) || d * (x - lvl) < 0) { /* sortie au stop de ton plan (ou en dessous : glissement) */
      if (Math.abs(lvl - s0) <= tol) return { v: 'sl', why: 'ton stop initial touché, comme prévu' };
      if (Math.abs(lvl - e) <= tol) return { v: 'be', why: 'ton break even touché, comme prévu' };
      if (Math.abs(x - e) <= tol) return { v: 'be', why: `sortie au break even alors que ton suiveur aurait dû être plus haut (${fx(lvl)}) : suiveur pas activé ?`, off: true };
      return { v: 'trail', why: `sortie au niveau de ton suiveur (${esc(P.label)})` };
    }
    return { v: 'manual', why: `sortie au-dessus du stop de ton plan (${fx(lvl)}) : coupée avant qu’il soit touché` };
  }
  if ([tp, s0, s1, e].some(near)) return null; /* trop proche d'un niveau pour trancher */
  return { v: 'manual', why: 'sortie loin de tous tes niveaux (TP, stop, entrée)' };
}
async function ctAutoHowScan(c) {
  const now = Date.now(), todo = trades.filter(t => isClosed(t) && !t.exitm?.how && !t.exitm?.howAsk && Number.isFinite(num(t.tExitActual)) && now - toTs(t.tExitAt || t.closedAt) < 30 * 864e5).slice(0, 15);
  let n = 0;
  for (const t0 of todo) {
    let lvl = NaN, t = t0;
    if (trailOf(t) && c) { try { const I = trailInputs(t); if (I) { const bars = await trailBars(c, t, I); if (bars && bars.length) lvl = planStopAt(I, I.plan, bars, toTs(t.tExitAt || t.closedAt)); } } catch { } }
    t = ctNow(t0); if (!trades.includes(t) || t.exitm?.how) continue; /* répondu ou supprimée entre-temps */
    const r = autoHowOf(t, lvl), nowI = new Date().toISOString();
    const u = r ? { ...t, exitm: { ...(t.exitm || {}), how: r.v, howAuto: { v: r.v, why: r.why, at: nowI, off: !!r.off, ...(r.sure ? { sure: true } : {}) } }, events: [...(t.events || []), { date: nowI, label: `🤖 Clôture détectée : ${emHowLabel(r.v)} (${r.why})` }] }
      : { ...t, exitm: { ...(t.exitm || {}), howAsk: true } }; /* ambigu : on te le demandera, sans réessayer à chaque synchro */
    await dbPut('trades', u); upsert(trades, u); if (r) n++;
  }
  n += await howFixAll();
  return n;
}
/* clôture devinée (ou restée sans réponse) : cTrader peut encore la corriger, sauf si tu y as répondu toi-même */
/* rangée « à la main » avant le 31/12 alors que l'heure prévue l'avait fermée : reclassée toute seule, sauf s'il a répondu lui-même */
const howWasHx = t => { const A = isClosed(t) && t.exitm?.howAuto; return !!A && A.v === 'manual' && t.exitm.how === 'manual' && /heure prévue/.test(A.why || ''); };
const howOpen = t => isClosed(t) && !!(t.exitm?.howAuto ? t.exitm.howAuto.v === t.exitm.how && !t.exitm.howAuto.sure : t.exitm?.howAsk && !t.exitm.how) && !(Number(t.tPart) > 0) && !t.ct?.partial;
async function howFix(t) {
  const d = $('tDetail'); const old = howWasHx(t); if (!(old || howOpen(t)) || (d.dataset.tid === t.id && !d.classList.contains('hide') && !d.classList.contains('m-read'))) return false; /* jamais pendant que tu remplis cette fiche */
  const g = ogHow(t), G = old && !(g && g.v === 'time') ? { v: 'time', why: t.exitm.howAuto.why.replace(/^cTrader : /, ''), sure: true } : g; if (!G) return false; const nowI = new Date().toISOString(), same = G.v === t.exitm.how, em = { ...t.exitm, how: G.v, howAuto: { ...G, at: nowI } }; if (!same) { if (em.afterAuto) delete em[em.afterAuto.k]; delete em.afterAuto; delete em.watch; }
  const u = { ...t, exitm: em, ...(same ? {} : { events: [...(t.events || []), { date: nowI, label: `Clôture corrigée : ${emHowLabel(G.v)} (${G.why})` }] }) }; await dbPut('trades', u); upsert(trades, u); ogDraw(t.id, true); return !same;
}
async function howFixAll() { let n = 0; for (const t of trades.filter(t => howOpen(t) || howWasHx(t))) if (await howFix(t)) n++; return n; }
async function ctTrailCmpScan(c) {
  const now = Date.now(), todo = trades.filter(t => isClosed(t) && trailOf(t) && (t.exitm?.how === 'tp' || t.exitm?.howAuto?.off) /* à la main : c'est le film qui répond (`fmCmp`, 40), un seul calcul */ && !t.exitm?.trailCmp?.final
    && now - toTs(t.tExitAt || t.closedAt) > 20 * 6e4 && now - toTs(t.tExitAt || t.closedAt) < 30 * 864e5 && trailInputs(t) && ctSymOf(t)).slice(0, 8);
  let n = 0;
  for (const t0 of todo) {
    try {
      const I = trailInputs(t0), bars = await trailBars(c, t0, I); if (!bars || !bars.length) continue; const t = ctNow(t0); if (!trades.includes(t)) continue;
      const o = {}, sim = trailSimOne(I, bars, 'plan', I.capTs, o), real = rReal(t), end = Math.min(I.capTs, I.t0 + TRAIL_H * 36e5);
      const final = o.done || now >= end;
      const u = { ...t, exitm: { ...t.exitm, trailCmp: { sim, real, diff: real - sim, final, at: new Date().toISOString() } } };
      if (final) u.events = [...(t.events || []), { date: new Date().toISOString(), label: `🪜 Plan prévu (${exitPlanOf(t).label}) : il aurait fait ${rR(sim)}, tu as fait ${rR(real)} en sortant ${emHowLabel(t.exitm.how).toLowerCase()}` }];
      await dbPut('trades', u); upsert(trades, u); if (final) n++;
    } catch { }
  }
  return n;
}
/* « A-t-elle été en profit ? Jusqu'où ? » : les bougies M1 entre l'entrée et la sortie répondent (minutes complètes seulement).
   Entre 0,1 et 0,5 R : trop peu pour trancher, la question te reste. */
async function ctPeakScan(c) {
  const now = Date.now(), todo = trades.filter(t => t.ct && t.ct.posId && isClosed(t) && (!t.tLatent || (t.tLatent === 'profit' && !String(t.tPeak || '').trim())) && !t.latAuto && now - toTs(t.tExitAt || t.closedAt) < 30 * 864e5).slice(0, 8);
  for (const t of todo) {
    const d = sgn(t.tDirection), e = num(t.tEntryActual), R = Math.abs(e - num(stop0(t))), a = Number(t.ct.openTs), b = Number(t.ct.closeTs) || toTs(t.tExitAt || t.closedAt); if (!d || !(R > 0) || !(b > a)) continue;
    let best = d * (num(t.tExitActual) - e);
    for (let f = Math.ceil(a / 6e4) * 6e4; f < b; f += 24 * 36e5) {
      const br = await c.send(CT_PT.BARS, { ctidTraderAccountId: Number(CT.acc), symbolId: ctSymOf(t), period: 1, fromTimestamp: f, toTimestamp: Math.floor(Math.min(b, f + 24 * 36e5)) });
      (br.trendbar || []).forEach(x => { const ts = x.utcTimestampInMinutes * 6e4, lo = Number(x.low) / 1e5, hi = lo + Number(x.deltaHigh || 0) / 1e5; if (ts >= f && ts + 6e4 <= b) best = Math.max(best, d > 0 ? hi - e : e - lo); });
      await new Promise(r => setTimeout(r, 150));
    }
    const r = best / R, pv = pvMap()[String(t.tInstrument || '').toUpperCase()], m = pv ? best * num(t.tLotActual) * pv : NaN, lat = r >= 0.5 ? 'profit' : r <= 0.1 ? 'never' : '', cur0 = trades.find(x => x.id === t.id) || t;
    const u = { ...cur0, latAuto: { at: new Date().toISOString(), r: +r.toFixed(2) }, ...(lat && !cur0.tLatent ? { tLatent: lat } : {}), ...((lat === 'profit' || cur0.tLatent === 'profit') && m > 0 && !String(cur0.tPeak || '').trim() ? { tPeak: String(+m.toFixed(2)) } : {}), events: [...(cur0.events || []), { date: new Date().toISOString(), label: `🤖 Meilleur moment pendant la position : ${r >= 0 ? '+' : ''}${frN(r, 1)} R (bougies cTrader)` }] };
    await dbPut('trades', u); upsert(trades, u);
  }
}
async function ctAfterScan(c) {
  try { await ctAutoHowScan(c); } catch { }
  try { await ctPeakScan(c); } catch { }
  try { await filmScan(c); } catch { }
  try { await ctTrailCmpScan(c); } catch { }
  const now = Date.now(), todo = trades.filter(t => {
    if (trailOf(t)) return false; /* les trades en suiveur ont leur propre comparaison */
    if (!isClosed(t) || !t.exitm || !t.exitm.how) return false;
    const k = afterKeyOf(t.exitm.how); if (!k) return false;
    const v = t.exitm[k]; if (v && v !== 'wait' && !t.exitm.afterAuto) return false; /* déjà répondu par toi */
    if (v && t.exitm.afterAuto && t.exitm.afterAuto.final) return false;
    const x = toTs(t.tExitAt || t.closedAt); return Number.isFinite(x) && now - x > 20 * 6e4 && now - x < 30 * 864e5 && ctSymOf(t);
  }).slice(0, 12);
  let n = 0;
  for (const t0 of todo) {
    try {
      const r = await ctAfterOne(c, t0), t = ctNow(t0), k0 = afterKeyOf(t.exitm?.how), v0 = t.exitm && t.exitm[k0]; if (!trades.includes(t) || k0 !== afterKeyOf(t0.exitm.how) || (v0 && v0 !== 'wait' && !t.exitm.afterAuto)) continue; /* tu as répondu pendant qu'on cherchait : ta réponse reste */
      const nowI = new Date().toISOString(), x0 = toTs(t.tExitAt || t.closedAt);
      const watch = { at: nowI, until: new Date(x0 + 24 * 36e5).toISOString(), why: r ? r.why : 'Il manque l’entrée, le stop initial ou le TP dans la fiche : complète-la pour lancer le suivi.', bad: !r };
      if (!r || (r.v === 'wait' && t.exitm[afterKeyOf(t.exitm.how)] === 'wait' && !r.final)) { const u0 = { ...t, exitm: { ...t.exitm, watch } }; await dbPut('trades', u0); upsert(trades, u0); continue; }
      const k = afterKeyOf(t.exitm.how), u = { ...t, exitm: { ...t.exitm, [k]: r.v, watch, afterAuto: { k, v: r.v, at: new Date().toISOString(), why: r.why, final: r.final } }, events: [...(t.events || []), { date: new Date().toISOString(), label: `🤖 Après coup détecté : ${(RV_AFTER[k][1].find(o => o[0] === r.v) || [, r.v])[1]} · ${r.why}` }] };
      if (r.v === 'wait') { if (t.exitm[k] === 'wait' && !r.final) continue; u.exitm.waitAt = new Date().toISOString(); u.events.pop(); }
      await dbPut('trades', u); upsert(trades, u); if (r.v !== 'wait') n++;
    } catch {}
  }
  return n;
}
/* état du suivi SL / TP après ta sortie : démarré ? vérifié quand ? jusqu'à quand ? tranché ? */
function trailStatusHtml(t, inFiche) {
  if (!trailOf(t) || !isClosed(t)) return '';
  const how = t.exitm?.how, C = t.exitm?.trailCmp;
  const XP = exitPlanOf(t), off = !!t.exitm?.howAuto?.off && t.exitm?.howAuto?.v === how;
  if (!how) return `<div class="ctw info"><div><b>Sortie prévue : ${esc(XP.label)}</b><span>Dis comment tu es sorti : par ton plan (stop, break even, suiveur) ou à la main.</span></div></div>`;
  if (!off && ['trail', 'sl', 'be'].includes(how)) return `<div class="ctw ok"><div><b>✓ Plan de sortie respecté</b><span>${esc(XP.label)} · ${how === 'trail' ? 'sortie par ton suiveur' : how === 'be' ? 'sortie au break even prévu' : 'stop initial touché avant le reste du plan'}.</span></div></div>`;
  if (how === 'time') return `<div class="ctw ok"><div><b>✓ Fermée à l’heure prévue</b><span>${esc(XP.label)} · l’heure est venue avant la fin du plan de sortie. Elle en faisait partie.</span></div></div>`;
  const lab = emHowLabel(how).replace(/^\S+\s/, '').toLowerCase();
  const ovr = t.close?.planVsData === 'override' ? '<span class="tc-warn">⚠️ Plan déclaré respecté malgré cette sortie.</span>' : '';
  if (inFiche && how === 'manual' && fmIn(t)) return `<div class="ctw warn"><div><b>🪜 Écart au plan : sortie ${esc(lab)}</b>${ovr}<span>Prévu : ${esc(XP.label)}. Ce que ton suiveur aurait donné est sous le graphique.</span></div></div>`;
  if (C && C.final) { const good = C.diff >= -0.05; return `<div class="ctw ${good ? 'ok' : 'warn'}"><div><b>🪜 Écart au plan : sortie ${esc(lab)}</b>${ovr}<span>Le suiveur aurait fait <b>${rR(C.sim)}</b>, tu as fait <b>${rR(C.real)}</b> : ${Math.abs(C.diff) < 0.05 ? 'même résultat.' : good ? `ta sortie t’a rapporté ${rR(C.diff)} de plus.` : `ta sortie t’a coûté ${rR(-C.diff).replace('+', '')}.`}</span></div></div>`; }
  const ct = typeof ctReady === 'function' && ctReady();
  return `<div class="ctw warn"><div><b>🪜 Écart au plan : sortie ${esc(lab)}</b>${ovr}<span>${ct ? (C ? `Le suiveur tourne encore : ${rR(C.sim)} pour l’instant, contre ${rR(C.real)} pour toi.` : 'Je compare avec ton suiveur à la prochaine synchro cTrader.') : 'Connecte cTrader pour savoir ce que le suiveur t’aurait donné.'}</span></div>${ct ? '<button type="button" class="small-btn" data-ct-sync>🔄 Vérifier</button>' : ''}</div>`;
}
function howAutoHtml(t) {
  const A = t.exitm?.howAuto; if (!(A && typeof A === 'object' && t.exitm.how === A.v)) return '';
  const g = !A.sure && t.ct && t.ct.posId; if (g) setTimeout(() => ogAuto(t.id), 0); /* devinée : la fiche ouverte demande elle-même la vérité à cTrader (39-origine.js) */
  return `<div class="ctw info" data-how="${t.id}"><div><b>🤖 Clôture détectée : ${esc(emHowLabel(A.v))}</b><span>${esc(String(A.why || '').replace(/^(?!cTrader)./, x => x.toUpperCase()))}. ${g ? '' : 'Faux ? Corrige-la dans le bilan.'}</span>${g ? ogStateHtml(t) : ''}</div></div>`;
}
function ctWatchHtml(t, inFiche) {
  if (trailOf(t)) return howAutoHtml(t) + trailStatusHtml(t, inFiche);
  if (!isClosed(t) || typeof ctReady !== 'function' || !ctReady()) return howAutoHtml(t);
  return howAutoHtml(t) + (t.exitm?.how && fmIn(t) ? '' : ctWatchCore(t)); /* la suite est racontée par le film (40-film.js) */
}
function ctWatchCore(t) {
  const em = t.exitm || {}, x0 = toTs(t.tExitAt || t.closedAt); if (!Number.isFinite(x0)) return '';
  const age = Date.now() - x0, A = em.afterAuto, W = em.watch, k = afterKeyOf(em.how);
  if (age > 31 * 864e5 && !A) return '';
  const hm = ts0 => { const ts = typeof ts0 === 'number' ? ts0 : toTs(ts0), d0 = new Date(ts), td = dayOf(Date.now()) === dayOf(ts); return td ? d0.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : d0.toLocaleString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' }); };
  let tone = 'info', title, sub, btn = false;
  if (A && A.final && A.v !== 'wait') { tone = 'ok'; title = '🤖 Tranché avec cTrader'; sub = A.why; }
  else if (A && A.final) { tone = 'warn'; title = '🤖 Impossible de trancher'; sub = A.why; }
  else if (!em.how) { tone = 'warn'; title = '🤖 Suivi stop / TP en pause'; sub = 'Dis d’abord comment tu as clôturé (à la main, TP, stop…) : le suivi démarre aussitôt.'; }
  else if (!k) return '';
  else if (em[k] && em[k] !== 'wait' && !A) return ''; /* tu as répondu toi-même */
  else if (W && W.bad) { tone = 'warn'; title = '🤖 Suivi impossible'; sub = W.why; }
  else if (age < 20 * 6e4) { title = '🤖 Suivi stop / TP'; sub = `Démarre à ${hm(x0 + 20 * 6e4)}, 20 min après ta sortie.`; btn = false; }
  else { title = '🤖 Suivi en cours'; sub = `${W ? `Ni stop ni TP touché · vérifié à ${hm(W.at)}` : 'Pas encore vérifié'} · surveillé jusqu’à ${hm(x0 + 24 * 36e5)}`; btn = true; }
  return `<div class="ctw ${tone}"><div><b>${title}</b><span>${esc(sub)}</span></div>${btn ? '<button type="button" class="small-btn" data-ct-sync>🔄 Vérifier</button>' : ''}</div>`;
}
function ctSymOf(t) {
  if (t.ct && t.ct.symId && !ctOther(t)) return t.ct.symId; /* d'un autre compte : son numéro d'instrument n'y veut rien dire, on repart du nom */
  const want = String(t.tInstrument || '').trim().toUpperCase(); if (!want || !CT || !CT.syms) return null;
  const hit = Object.entries(CT.syms).find(([, s]) => ctInstr(s.name).toUpperCase() === want);
  return hit ? Number(hit[0]) : null;
}
async function ctAfterOne(c, t) {
  const sf = t.snapshot?.fields || {}, d = sgn(t.tDirection), e = num(t.tEntryActual) || num(sf.tEntryPlan);
  const sl0 = num(stop0(t) || t.tStop), tp = num(tp0Of(t)), R = Math.abs(e - sl0);
  const k = afterKeyOf(t.exitm.how), x0 = toTs(t.tExitAt || t.closedAt), end = Math.min(Date.now(), x0 + 24 * 36e5), full = Date.now() >= x0 + 24 * 36e5;
  if (!d || !Number.isFinite(e) || !(R > 0)) return null;
  if ((k === 'afterM' || k === 'afterS') && !Number.isFinite(tp)) return null;
  const br = await c.send(CT_PT.BARS, { ctidTraderAccountId: Number(CT.acc), symbolId: ctSymOf(t), period: 1, fromTimestamp: Math.floor(x0 - 6e4), toTimestamp: Math.floor(end) });
  const bars = (br.trendbar || []).map(b => { const lo = Number(b.low) / 1e5; return { ts: b.utcTimestampInMinutes * 6e4, lo, hi: lo + Number(b.deltaHigh || 0) / 1e5, cl: lo + Number(b.deltaClose || 0) / 1e5 }; })
    .filter(b => b.ts >= x0 - 6e4).sort((a, b) => a.ts - b.ts);
  const up = (b, lvl) => b.hi >= lvl, dn = (b, lvl) => b.lo <= lvl;
  const fav = (b, lvl) => d > 0 ? up(b, lvl) : dn(b, lvl), adv = (b, lvl) => d > 0 ? dn(b, lvl) : up(b, lvl);
  const hm = ts => new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const race = (lvlA, isA, lvlB, isB, labA, labB) => {
    for (const b of bars) {
      const a = isA(b, lvlA), bb = isB(b, lvlB);
      if (a && bb) return { both: true, ts: b.ts };
      if (a) return { v: labA, ts: b.ts };
      if (bb) return { v: labB, ts: b.ts };
    }
    return null;
  };
  const note = ' (prix bid cTrader, spread non compté)';
  if (k === 'afterM' || k === 'afterS') {
    const lvlAdv = k === 'afterM' ? sl0 : sl0 - d * R;
    const r = race(tp, fav, lvlAdv, adv, 'tp', k === 'afterM' ? 'sl' : 'run');
    if (r && r.both) return { v: 'wait', why: 'TP et stop dans la même minute : indéterminé', final: true };
    if (r) return { v: r.v, why: `${r.v === 'tp' ? 'TP ' + tp : k === 'afterM' ? 'Stop initial ' + sl0 : 'encore 1 R contre toi'} touché à ${hm(r.ts)}${note}`, final: true };
    return full ? { v: 'none', why: 'ni TP ni stop en 24 h' + note, final: true } : { v: 'wait', why: 'rien de touché pour l’instant', final: false };
  }
  if (k === 'afterT') {
    const r = race(tp + d * R, fav, e, adv, 'run', 'back');
    if (r && r.both) return { v: 'wait', why: 'indéterminé (même minute)', final: true };
    if (r) return { v: r.v, why: r.v === 'run' ? `encore +1 R après ton TP, à ${hm(r.ts)}${note}` : `revenu à ton entrée à ${hm(r.ts)}${note}` , final: true };
    if (!full || !bars.length) return { v: 'wait', why: 'pas encore tranché', final: false };
    const last = bars[bars.length - 1].cl;
    return { v: d * (last - tp) >= 0 ? 'run' : 'back', why: `24 h après : prix ${d * (last - tp) >= 0 ? 'au-delà' : 'en deçà'} de ton TP${note}`, final: true };
  }
  return null;
}
