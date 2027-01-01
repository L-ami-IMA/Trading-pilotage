/* ==========================================================================
   ORDRES DEPUIS L'APPLI (cTrader Open API)
   Ticket : achat / vente, au marché ou à un prix (limite / stop déduit tout seul), lot, SL, TP, plan de sortie.
   Envoi par appui maintenu (jamais par un toucher accidentel). SL obligatoire : un ordre sans stop a un risque inconnu.
   Au marché : SL/TP relatifs envoyés avec l'ordre (protégé dès le remplissage), puis recalés au prix exact choisi.
   Pilote de sortie : break even et activation du suiveur faits par l'appli tant qu'elle est ouverte ;
   une fois activé, le suiveur tourne chez cTrader (même appli fermée). À la réouverture, le pilote rattrape
   avec les bougies M1 (jamais en arrière, jamais un stop qui te sortirait d'office : il te le dit).
   Connexion dédiée, ouverte seulement quand le ticket, les positions ou le pilote en ont besoin.
   ========================================================================== */
const OR_PT = { NEW: 2106, TRAIL: 2107, CANCEL: 2108, AMEND_ORD: 2109, AMEND_POS: 2110, CLOSE: 2111, ASSETS: 2112, TRADER: 2121, RECONCILE: 2124, EXEC: 2126, SUB: 2127, UNSUB: 2129, SPOT: 2131, ORD_ERR: 2132 };
const OR_EX = { 2: 'accepted', 3: 'filled', 4: 'replaced', 5: 'cancelled', 6: 'expired', 7: 'rejected', 8: 'cancelRej', 11: 'partial',
  ORDER_ACCEPTED: 'accepted', ORDER_FILLED: 'filled', ORDER_REPLACED: 'replaced', ORDER_CANCELLED: 'cancelled', ORDER_EXPIRED: 'expired', ORDER_REJECTED: 'rejected', ORDER_CANCEL_REJECTED: 'cancelRej', ORDER_PARTIAL_FILL: 'partial' };
var OR = { c: null, connecting: false, gen: 0, err: '', retry: 0, spec: {}, px: {}, pos: {}, ord: {}, trader: null, subs: new Set(), waits: [], sheet: false, tab: 'new', busy: {}, offT: 0, lastFiche: {}, edit: null, alerts: {}, vag: {}, nak: {} }; /* vag : positions dont le stop et l'objectif ne sont pas encore connus (`ordWhole`) */
var OT = null; /* ticket en cours */
/* une couleur par niveau, partout (ticket, règle, graphique) : entrée bleue, stop rouge, objectif vert, ordre en attente orange */
const ORC = { e: '#4b9af5', sl: '#ff5c6c', tp: '#3bc78b', pend: '#f0a13b' };

/* ---------- disponibilité ---------- */
const ordOn = () => typeof ctReady === 'function' && ctReady() && CT.ordOn !== false && !WIN.off; /* une autre fenêtre a la main : celle-ci ne touche plus aux ordres */
const ordAvail = () => ordOn() && (!CT.live || !!CT.ordLive);
const ordNoLive = () => !!CT && !!CT.live && !CT.ordLive, ORD_NOLIVE = 'Compte réel : ordres désactivés (Réglages). Rien ne part';
const ordGate = () => { if (ordNoLive()) throw new Error(ORD_NOLIVE + '.'); }; /* à la porte de CHAQUE nouvelle entrée, pas seulement du ticket (29/12) */
const ordNum = v => num(String(v ?? '').replace(/[\s\u00a0\u202f]/g, ''));
const ordSide = s => s === 1 || s === 'BUY' ? 1 : s === 2 || s === 'SELL' ? -1 : 0;
const ordDg = S => Math.min(5, Math.max(0, Number(S && S.digits) || 0));
const ordRound = (v, dg) => Math.round(v * 10 ** dg) / 10 ** dg;
/* break even au tick : jamais sous l'entrée en achat (ni au-dessus en vente) à cause d'un arrondi */
const ordBE = (e, d, dg) => { const k = 10 ** dg; return (d > 0 ? Math.ceil(e * k - 1e-6) : Math.floor(e * k + 1e-6)) / k; };
const ordFmt = (v, dg) => Number.isFinite(v) ? nFr(Number(v), dg, dg) : '—';
const ordRaw = (v, dg) => Number.isFinite(v) ? String(ordRound(v, dg)) : '';
const ordLotTxt = v => Number.isFinite(v) ? String(+v.toFixed(3)).replace('.', ',') : '—';
const ordMoney = v => Number.isFinite(v) ? (v < 0 ? '−' : v > 0 ? '+' : '') + (Math.abs(v) < 10 ? Math.abs(v).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) : Math.abs(Math.round(v)).toLocaleString('fr-FR')) + ' ' + cuS() : '—'; /* petits montants au centime : jamais « −0 € » */
const ordVib = p => { try { navigator.vibrate?.(p); } catch { } };

/* ---------- connexion ---------- */
const ordHid = () => document.hidden && !(typeof lnHand === 'function' && lnHand()); /* en arrière-plan : on coupe, sauf le temps de finir un changement de main (25) */
function ordNeed() { return ordOn() && !ordHid() && (OR.sheet || !!CT.orLost || ordPilotList().length > 0 || (typeof lnList === 'function' && lnList().length > 0) || (typeof rsList === 'function' && rsList().length > 0) || (typeof CV !== 'undefined' && CV.on) || (typeof opNeed === 'function' && opNeed()) || (typeof folNeed === 'function' && folNeed())); } /* graphique ouvert : tes positions et ordres y sont dessinés */
function ordEnsure() {
  if (ordNeed()) { clearTimeout(OR.offT); OR.offT = 0; if (!OR.c && !OR.connecting) ordConnect(); return; }
  if (OR.c && !OR.offT) OR.offT = setTimeout(() => { OR.offT = 0; if (!ordNeed()) ordDisconnect(); }, 20000); /* évite d'ouvrir/fermer en boucle */
}
async function ordConnect() {
  if (OR.connecting || OR.c || !ordOn()) return;
  OR.connecting = true; OR.err = ''; ordRenderSoft();
  const gen = ++OR.gen; let c = null;
  try {
    c = await ctSession();
    if (gen !== OR.gen) { c.close(); return; }
    OR.c = c; OR.retry = 0; OR.subs = new Set(); c.watch();
    c.onEvent = ordEvent;
    c.onClose = () => { if (OR.c !== c) return; OR.c = null; OR.rec = -1; /* plus rien n'est « à jour » */ OR.subs = new Set(); OR.px = {}; ordRenderSoft(); if (ordNeed()) ordRetryLater(); };
    OR.connecting = false;
    await ordReconcile();
    try { const T = await c.send(OR_PT.TRADER, { ctidTraderAccountId: Number(CT.acc) }, 10000); OR.trader = T.trader || null; await ordCur(c); } catch { }
    await ordSubNeeded();
    ordRender();
    ordPilotCatchUp().catch(() => { });
  } catch (e) {
    if (gen !== OR.gen) return; /* une autre connexion a pris la suite */
    if (c && OR.c === c) { OR.c = null; OR.subs = new Set(); OR.px = {}; c.close(); } /* ouverte mais positions illisibles : on repart de zéro, jamais « connecté » à l'aveugle */
    OR.connecting = false; OR.err = ctHuman(e); ordRenderSoft();
    if (ordNeed() && !e.tok) ordRetryLater();
  }
}
/* la monnaie du compte : son numéro est dans la fiche du compte, son nom dans la liste des monnaies. Demandée une fois, puis seulement si elle change */
async function ordCur(c) {
  const id = Number((OR.trader || {}).depositAssetId); if (!(id > 0) || (CT.cur && CT.curId === id)) { cuShow(); return; }
  const a = ((await c.send(OR_PT.ASSETS, { ctidTraderAccountId: Number(CT.acc) }, 10000)).asset || []).find(x => Number(x.assetId) === id), n = String((a && (a.name || a.displayName)) || '').toUpperCase(); if (!n) return;
  await ctSave({ curId: id, cur: ({ EUR: '€', USD: '$', GBP: '£', JPY: '¥' })[n] || n }); cuShow(); try { renderAll(); } catch { }
}
function ordRetryLater() { const d = Math.min(30000, 3000 * 2 ** OR.retry++); setTimeout(() => { if (!OR.c && ordNeed()) ordConnect(); }, d); }
/* coupure = prix oubliés (24/12) : au retour, un prix d'avant faisait partir une entrée sur ligne au marché, loin de la ligne. Sans prix neuf, rien ne se décide. */
function ordDisconnect() { OR.gen++; const c = OR.c; OR.c = null; OR.connecting = false; OR.subs = new Set(); OR.px = {}; if (c) setTimeout(() => c.close(), 200); }
async function ordC() { /* une connexion prête, ou une erreur claire */
  if (!ordOn()) throw new Error('Connecte d’abord ton compte : Réglages → cTrader.');
  if (OR.c) return OR.c;
  if (!OR.connecting) ordConnect();
  for (let i = 0; i < 60 && !OR.c && (OR.connecting || i < 2); i++) await new Promise(r => setTimeout(r, 250));
  if (!OR.c) throw new Error(OR.err || 'Connexion à cTrader impossible pour l’instant.');
  return OR.c;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) ordEnsure(); else if (OR.c && ordHid()) ordDisconnect(); });

/* positions et ordres en attente chez cTrader, tels qu'ils sont maintenant */
async function ordReconcile() {
  /* UNE RELECTURE QUI N'A PAS EU LIEU EST UNE ERREUR (1/1) : avant, sans connexion, elle rendait la main en silence et l'appelant décidait sur une vieille liste ;
     et la relecture d'une prise coupée pouvait se déclarer « à jour » pour la connexion suivante */
  const c = OR.c, g = OR.gen, here = () => { if (OR.c !== c || OR.gen !== g) throw ctLost('Connexion à cTrader coupée pendant la relecture.'); }; if (!c) throw ctLost('Connexion à cTrader coupée.');
  const R = await c.send(OR_PT.RECONCILE, { ctidTraderAccountId: Number(CT.acc) }, 15000); here();
  const pos = {}, ord = {};
  (R.position || []).forEach(p => { pos[String(p.positionId)] = p; });
  (R.order || []).forEach(o => { ordNorm(o); if (ordIsPending(o)) ord[String(o.orderId)] = o; });
  OR.pos = pos; OR.ord = ord; OR.vag = {}; Object.values(pos).forEach(p => { ogMemo(p); ordNaked(p); });
  const syms = new Set([...Object.values(pos), ...Object.values(ord)].map(x => Number(x.tradeData?.symbolId)).filter(Boolean));
  for (const id of syms) await ordSpecById(id).catch(() => { });
  /* ordre parti de l'appli, rempli pendant son absence (ou réponse perdue) : son plan de sortie est repris */
  Object.values(pos).forEach(p => { const m = /^TP-app (\S+)/.exec(p.tradeData?.comment || ''), s0 = m && (CT.orSent || {})[m[1]]; if (s0 && !s0.pil && s0.exit && s0.exit.m !== 'tp') ordPilotPrepare(m[1], null, null, { posId: String(p.positionId), entry: Number(p.price), sl: Number(s0.sl) }); }); /* jamais le stop d'aujourd'hui : il a peut-être déjà bougé (28/12) */
  /* pilote : une position disparue est clôturée */
  const P = { ...(CT.orPil || {}) }; let ch = false;
  Object.keys(P).forEach(id => { if (!pos[id]) { delete P[id]; ch = true; return; }
    const p = P[id], q = p.step < 2 && ordPosPlan(pos[id]); if (q && Math.abs(p.e - p.sl0) < q.R / 2) { P[id] = { ...p, sl0: p.e - p.dir * q.R }; ch = true; } }); /* pilote créé avant le 28/12 avec un stop déjà bougé : son R est refait */
  if (ch) await ctSave({ orPil: P });
  here();
  if (typeof opSeen === 'function') opSeen();
  OR.rec = OR.gen; /* OR.pos / OR.ord sont à jour pour cette connexion */
  ordSubNeeded().catch(() => { }); /* position ouverte ailleurs sur un nouvel instrument : son prix aussi */
  await arTrace().catch(() => { }); /* retirés par le robot (ligne d'arrêt) : leur vraie raison d'abord */
  /* ordre annulé ou expiré pendant que l'appli était fermée : la fiche redevient libre (sinon elle resterait « ordre en attente » pour toujours).
     Rempli = une position ou une transaction porte son n° : la synchro s'en charge. */
  for (const t of trades.filter(x => ordPendOf(x) && x.ctOrd.kind !== 'line' && Date.now() - toTs(x.ctOrd.at) > 6e4)) {
    const O = t.ctOrd, oid = String(O.orderId || ''); if (!oid || ord[oid] || Object.values(CT.deals || {}).some(x => String(x.orderId) === oid) || Object.values(pos).some(p => O.cid && ordCmt(p).startsWith('TP-app ' + O.cid))) continue;
    const at = new Date().toISOString(), u = { ...t, ctOrd: { ...O, status: 'gone' }, events: [...(t.events || []), { date: at, label: '✕ L’ordre n’est plus en attente chez cTrader' }], updated: at };
    await dbPut('trades', u); upsert(trades, u); renderHome();
  }
  ordRobotNote();
}
/* fiche dont l'ordre attend chez cTrader */
const ordPendOf = t => !!(t && t.ctOrd && t.ctOrd.status === 'reserve' && !isExec(t) && rsOfFid(t.id)) || !!(t && t.ctOrd && ['pending', 'armed'].includes(t.ctOrd.status) && !isExec(t) && (t.ctOrd.kind !== 'line' || typeof lnList !== 'function' || lnList().some(s => s.fid === t.id)));
const ordPlanOn = () => !!(OR.sheet && OT && OT.mode === 'plan');
const ordIsPending = o => o && !o.closingOrder && [2, 3, 6, 'LIMIT', 'STOP', 'STOP_LIMIT'].includes(o.orderType) && [1, 'ORDER_STATUS_ACCEPTED', undefined].includes(o.orderStatus);

/* ---------- robot cloud (cBot « TradingPilotage », dossier robot/ du dépôt) ----------
   Il lit le plan dans le commentaire des ordres (« TP-app <cid> x=… » ou « TP-app <cid> L…/…/… », 100 caractères max), sans aucun réglage.
   Battement : ordre « TP-robot » renouvelé toutes les 10 min (vie 30 min) → présent = robot en marche.
   Ordres « garés » : limite très loin du prix, volume minimum, qui porte une entrée sur ligne ; le robot le pose sur la
   ligne quand le scénario le demande. « TP-stop <position> » : tu as repris la main, le robot laisse cette position. */
const OR_HB_LIFE = 30 * 6e4, OR_HB_LATE = 23 * 6e4, OR_HB_SOON = 13 * 6e4; /* il le renouvelle toutes les 10 min, et réessaie seulement 10 min plus tard s'il en rate un : muet au bout de deux ratés de suite (23 min). À 13 min (29/12 au matin), un seul raté reprenait les entrées à un robot qui tournait */
const ordCmt = o => String((o && o.tradeData && o.tradeData.comment) || '');
const ordIsHb = o => /^TP-robot/.test(ordCmt(o));
/* même compte, autre appareil ou autre version de l'appli (bêta / en service) : ce que l'autre a armé et confié au robot n'est pas à moi, je n'y touche pas (25/12) */
const ordCid = o => (/^TP-app (\S+)/.exec(ordCmt(o)) || [])[1] || '';
const cidMine = cid => !!cid && !!CT && (!!(CT.orSent || {})[cid] || Object.values(CT.orLines || {}).some(s => [s.cid, s.rcid, s.pk].includes(cid)));
const cidLive = cid => Object.values(OR.ord).some(o => ordCid(o) === cid) || Object.values(OR.pos).some(p => ordCid(p) === cid);
const ordIsStopMark = o => /^TP-stop /.test(ordCmt(o));
const ordIsFolMark = o => /^TP-suit /.test(ordCmt(o)); /* ligne à suivre par un stop ou un objectif (27-suivi-lignes.js) */
const ordIsCarrier = o => /^TP-app \S+ L[tbrTBR]\d/.test(ordCmt(o));
function ordParked(o) {
  const q = ordQuote(o.tradeData && o.tradeData.symbolId), m = (q.bid + q.ask) / 2, p = Number(o.limitPrice || o.stopPrice);
  return Number.isFinite(m) && m > 0 ? Math.abs(p - m) > 0.2 * m : true;
}
/* ordres à montrer (sans la mécanique du robot : battement, ordres garés, marques) */
const ordVisOrds = () => Object.values(OR.ord).filter(o => !ordIsHb(o) && !ordIsStopMark(o) && !ordIsFolMark(o) && !arIsCap(o) && !arIsCut(o) && !gfIsMark(o) && !(ordIsCarrier(o) && ordParked(o)) && !(rsIsOrd(o) && rsHeld(o) !== false));
/* liste « En cours » : un ordre posé pour une entrée sur ligne est déjà sur sa carte (Désarmer) → pas de doublon */
const ordListOrds = () => { const own = new Set((typeof lnList === 'function' ? lnList() : []).map(s => String(s.orderId || ''))); return ordVisOrds().filter(o => !own.has(String(o.orderId))); };
const ordRobot = () => { const r = ordHb(); return r && Date.now() - r.at <= OR_HB_LATE ? r : null; };
/* son dernier battement, même en retard */
function ordHb() {
  if (!OR.c || OR.rec !== OR.gen) return null;
  const now = Date.now(), hb = Object.values(OR.ord).find(o => ordIsHb(o) && !(Number(o.expirationTimestamp) > 0 && Number(o.expirationTimestamp) <= now));
  if (!hb) return null;
  const exp = Number(hb.expirationTimestamp);
  return { at: exp > 0 ? Math.min(now, exp - OR_HB_LIFE) : now, v: Number((/ v(\d+)/.exec(ordCmt(hb)) || [])[1]) || 1 };
}
const ordRobotAlive = () => !!ordRobot();
const ordRobotFol = () => (ordRobot() || {}).v >= 3; /* robot v3 : fait aussi suivre leur ligne au stop et à l'objectif */
const ordRobotCut = () => (ordRobot() || {}).v >= 4; /* robot v4 : respecte la ligne d'arrêt du jour appli fermée (48-ligne-arret.js) */
const ordRobot11 = () => (ordRobot() || {}).v >= 11; /* robot v11 : la ligne d'arrêt monte appli fermée, réserve les jours protégés, suiveur « une fois en gain », sortie ajoutée après l'entrée, doublons */
const ordRobot10 = () => (ordRobot() || {}).v >= 10; /* robot v10 : durée à la minute, une entrée se retire quand le biseau de son stop finit (25, 64) */
const ordRobot9 = () => (ordRobot() || {}).v >= 9; /* robot v9 : le stop reste sur sa ligne, le lot baisse, comme l'appli */
const ordRobot8 = () => (ordRobot() || {}).v >= 8; /* robot v8 : mêmes règles de « Cassure » que l'appli (distance, retour, retard, prix fixes) et raison de ses retraits */
const ordRobot6 = () => (ordRobot() || {}).v >= 6; /* robot v6 : arme et remet en réserve lui-même, appli fermée (64-reserve.js) */
function ordRobotNote() { rbNote(); if (ordRobotAlive() && Date.now() - toTs(CT.robotSeen || 0) > 36e5) ctSave({ robotSeen: new Date().toISOString() }).catch(() => { }); }
/* bandeau d'état du robot (seulement s'il a déjà été vu une fois : pas de bruit avant son installation) */
function ordRobotHtml() {
  const r = ordRobot();
  if (r && Date.now() - r.at > OR_HB_SOON) { const m = Math.round((Date.now() - r.at) / 6e4); return `<div class="or-robot wait">${cvIc('cloud')}<span><b>Robot en retard</b><small>Pas de nouvelle depuis ${m} min. Il garde tes entrées. Toujours rien dans ${Math.max(1, Math.ceil((r.at + OR_HB_LATE - Date.now()) / 6e4))} min : l’appli les reprend.</small></span></div>${rbTillHtml()}`; }
  if (r) { const m = Math.max(0, Math.round((Date.now() - r.at) / 6e4)); return `<div class="or-robot ok">${cvIc('cloud')}<span><b>Robot en marche</b><small>Vu il y a ${m < 1 ? 'moins d’1 min' : m + ' min'}, il surveille même appli fermée${r.v < 11 ? `. Mise à jour à faire (version 11) : ${[r.v < 3 ? 'stop et TP sur leur ligne' : '', r.v < 4 ? 'ta ligne d’arrêt' : '', r.v < 5 ? 'jours fériés, une seule des deux, sortie à l’heure, filet' : '', r.v < 6 ? 'ta réserve' : '', r.v < 8 ? 'les règles de Cassure' : '', r.v < 9 ? 'le stop qui reste sur sa ligne' : '', r.v < 10 ? 'la fin d’un biseau à la minute près' : '', 'ta ligne d’arrêt qui monte, et toutes tes sorties appli fermée'].filter(Boolean).join(', ')}` : ', ta ligne d’arrêt, tes garde-fous et ta réserve compris'}</small></span></div>${rbTillHtml()}`; }
  const h = ordHb(); if (h) return `<div class="or-robot bad">${cvIc('cloud')}<span><b>Robot muet</b><small>Plus de nouvelles depuis ${Math.round((Date.now() - h.at) / 6e4)} min. L’appli surveille tant qu’elle est ouverte. Relance-le dans cTrader : Algo, TradingPilotage, ▶ cloud.</small></span></div>`;
  if (!CT.robotSeen || !OR.c || OR.rec !== OR.gen) return '';
  return `<div class="or-robot bad">${cvIc('cloud')}<span><b>Robot arrêté</b><small>Rien ne se passe appli fermée. Relance-le dans cTrader : Algo, TradingPilotage, ▶ cloud.</small></span></div>`;
}
/* plan de sortie lisible par le robot : x=<b|t>,<BE R>,<activation R>,<distance R>,<R en points> */
function ordExitTok(ex, R) {
  if (!ex || ex.m === 'tp' || !(R > 0)) return '';
  const f = v => String(+(+v).toFixed(6));
  return ` x=${ex.m === 'betrail' ? 'b' : 't'},${f(ex.be || 1)},${f(ex.at || 2)},${f(ex.d || 1)},${f(R)}`;
}
/* plan de sortie écrit dans un commentaire : « x=b,BE,act,dist,R » (ticket) ou champ sortie du plan de ligne (R = stop) */
function ordPlanOf(c) {
  let m = / x=([bt]),([\d.]+),([\d.]+),([\d.]+),([\d.]+)/.exec(c);
  if (!m) { const L = / L[tbrTBR]\d+[5fh3]\/[^/]*\/[^/]*\/[^/]*\/[^/]*\/([\d.]+)[fl]?\/[^/]*\/([bt])([\d.]+),([\d.]+),([\d.]+)\//.exec(c); if (L) m = [0, L[2], L[3], L[4], L[5], L[1]]; }
  return m ? { m: m[1], be: +m[2], at: +m[3], d: +m[4], R: +m[5] } : null;
}
/* sortie ajoutée APRÈS l'entrée (01/01, robot v11) : elle n'est pas dans l'ordre, elle est dans une marque « TP-sortie <position> <b|t>,BE,act,dist,R » (`gfMarks`) */
function ordPlanMark(po) { const pre = `TP-sortie ${po.positionId} `, m = Object.values(OR.ord).filter(o => ordCmt(o).startsWith(pre)).pop(), p = m && ordPlanOf(' x=' + ordCmt(m).slice(pre.length)); return p ? { ...p, mark: 1 } : null; }
/* le même, avec 1 R = la vraie distance à l'entrée. Une entrée posée par le robot garde dans son commentaire celle de l'armement ; si le stop a suivi sa ligne, la v9 écrit la vraie : « TP-suit <cid> R=<points> » */
function ordPlanPo(po) {
  const c = ordCmt(po), p = ordPlanOf(c); if (!p) return ordPlanMark(po); if ( / x=/.test(c)) return p; const cid = ordCid(po), m = Object.values(OR.ord).find(o => ordCmt(o).startsWith(`TP-suit ${cid} R=`));
  let R = m ? Number(ordCmt(m).split('R=')[1]) : NaN; if (!(R > 0) && ordRobot9()) { /* marque pas encore écrite */ const s = Object.values(CT.orLines || {}).find(x => x.cid === cid || x.rcid === cid), t = Number((po.tradeData || {}).openTimestamp) || Date.now(); if (s) try { R = s.state === 'filled' ? ordNum(s.slD) : lnLkDist(s, lnAt(lnGeo(s), t, s.inst), t).slD || ordNum(s.slD); } catch { } }
  return R > 0 && Math.abs(R / p.R - 1) > .1 ? { ...p, R } : p;
}
const ordPosPlan = po => { const p = ordPlanPo(po); return p && (p.mark || !(p.m === 't' && p.d <= 1)) ? p : null; };
const ordStopMarkOf = posId => Object.values(OR.ord).find(o => ordIsStopMark(o) && ordCmt(o).slice(8).trim() === String(posId));
/* ordre garé (volume minimum, très loin du prix) : battement, marque, porteur d'une entrée sur ligne */
async function ordParkSend(S, side, slD, extra) {
  if (!(ordQuote(S.id).ask > 0)) { await ordSubNeeded(S.id); for (let i = 0; i < 16 && !(ordQuote(S.id).ask > 0); i++) await new Promise(r => setTimeout(r, 250)); } /* juste après l'ouverture : le premier prix arrive (avant, l'entrée n'était pas confiée au robot pendant 10 min) */
  const q = ordQuote(S.id), mid = (q.bid + q.ask) / 2; if (!(mid > 0)) throw new Error('Prix pas encore reçu : réessaie dans un instant.');
  const dg = ordDg(S), park = ordRound(side > 0 ? mid * 0.5 : mid * 1.5, dg);
  const req = { ctidTraderAccountId: Number(CT.acc), symbolId: S.id, orderType: 2, tradeSide: side > 0 ? 1 : 2, volume: S.minVol || S.stepVol || 1, limitPrice: park, stopLoss: ordRound(park - side * slD, dg), label: 'Trading-pilotage', ...extra };
  const c = await ordC(), r = await c.send(OR_PT.NEW, req, 20000); ordExec(r);
  if (CT.ordPerm !== 'ok') ctSave({ ordPerm: 'ok' }).catch(() => { }); /* l'ordre est passé : le jeton a bien le droit « Trading » */
  return r;
}

/* fiche technique d'un instrument : lot, pas, min/max, décimales */
async function ordSpecById(symId) {
  symId = Number(symId);
  const keep = (CT && CT.orSpec) || {};
  if (OR.spec[symId]) return OR.spec[symId];
  if (keep[symId] && keep[symId].v === 1) return (OR.spec[symId] = keep[symId]);
  const c = await ordC(), acc = Number(CT.acc);
  const D = await c.send(CT_PT.SYMBOL_BY_ID, { ctidTraderAccountId: acc, symbolId: [symId] }), S = (D.symbol || [])[0];
  if (!S) throw new Error('Instrument inconnu chez cTrader.');
  let name = (CT.syms || {})[symId]?.name || '';
  if (!name) { const L = await c.send(CT_PT.SYMBOLS, { ctidTraderAccountId: acc }); name = ((L.symbol || []).find(s => Number(s.symbolId) === symId) || {}).symbolName || ('#' + symId); }
  const r = { v: 1, id: symId, name, inst: ctInstr(name), digits: Number(S.digits) || 0, lotSize: Number(S.lotSize) || 100, minVol: Number(S.minVolume) || 0, maxVol: Number(S.maxVolume) || 0, stepVol: Number(S.stepVolume) || 0 };
  OR.spec[symId] = r; await ctSave({ orSpec: { ...keep, [symId]: r } });
  return r;
}
async function ordSpecFor(inst) {
  const c = await ordC(), s = await cvSymbol(c, inst); /* même correspondance nom ↔ symbole que le graphique */
  if (!s) throw new Error(`Instrument « ${inst} » introuvable chez cTrader : vérifie les noms (Réglages → cTrader).`);
  return ordSpecById(s.id);
}
async function ordSubNeeded(also) {
  const c = OR.c; if (!c) return;
  const want = new Set([...Object.values(OR.pos), ...Object.values(OR.ord)].map(x => Number(x.tradeData?.symbolId)).filter(Boolean));
  if (also) want.add(Number(also)); if (OT && OT.spec) want.add(OT.spec.id); /* « also » était perdu en route (25/12) */
  if (typeof lnList === 'function') lnList().forEach(s => want.add(Number(s.symId))); if (typeof rsList === 'function') rsList().forEach(r => want.add(Number(r.symId)));
  const add = [...want].filter(id => !OR.subs.has(id));
  if (!add.length) return;
  add.forEach(id => OR.subs.add(id));
  try { await c.send(OR_PT.SUB, { ctidTraderAccountId: Number(CT.acc), symbolId: add }, 10000); }
  catch (e) { if (!/ALREADY/i.test((e.code || '') + e.message)) add.forEach(id => OR.subs.delete(id)); }
}

/* ---------- événements du serveur ---------- */
function ordEvent(m) {
  const P = m.payload || {};
  if (m.payloadType === OR_PT.SPOT) {
    const id = Number(P.symbolId), o = OR.px[id] || {};
    if (P.bid != null) o.bid = Number(P.bid) / 1e5;
    if (P.ask != null) o.ask = Number(P.ask) / 1e5;
    o.ts = Date.now(); OR.px[id] = o;
    ordTick(id);
    return;
  }
  if (m.payloadType === OR_PT.EXEC) { ordExec(P); return; }
  if (m.payloadType === OR_PT.TRAIL) { ordTrailed(P); return; }
  if (m.payloadType === OR_PT.ORD_ERR) {
    const e = new Error(P.description || P.errorCode || 'Ordre refusé'); e.code = P.errorCode || ''; e.no = true;
    OR.waits.filter(w => (P.orderId && String(w.orderId) === String(P.orderId)) || (P.positionId && String(w.posId) === String(P.positionId))).forEach(w => { ordWaitEnd(w); w.rej(e); });
  }
}
/* LE STOP SUIVEUR AVANCE (29/12) : cTrader l'annonce par son propre message (2107), pas par une exécution. L'appli ne l'écoutait pas : elle gardait l'ancien stop,
   et le renvoyait à chaque geste (« Arrêter », « Break even », changer l'objectif) ou toute seule quand l'objectif suit une oblique. Le stop reculait. */
function ordTrailed(P) {
  const id = String(P.positionId ?? ''), po = OR.pos[id], sl = Number(P.stopPrice); if (!po || !(sl > 0) || Number(po.stopLoss) === sl) return;
  const n = OR.pos[id] = { ...po, stopLoss: sl }; ogMemo(n); ordStopMoved(id, n); ordRenderSoft(); ordChartDirty();
}
/* L'ENTRÉE EST ANNONCÉE SANS SON STOP (29/12) : dans son message « rempli », cTrader donne la position sans stop, sans objectif et sans suiveur. Ils arrivent juste après, avec leur propre ordre (type 4).
   Entre les deux, l'appli ne les CONNAÎT pas : ce n'est pas « pas de stop ». Avant, elle remettait tout de suite l'entrée à son prix exact, sans stop dans la demande, et cTrader le retirait. Pareil pour l'objectif après « Clôturer ½ ».
   `OR.vag[position]` = pas encore connus : rien ne la modifie (`ordKnown`) avant le second message, ou une relecture. */
const ordHasLv = po => Number(po.stopLoss) > 0 || Number(po.takeProfit) > 0;
/* entrée de l'appli, de moins d'une minute, sans stop : elle n'en envoie jamais une ainsi. On relit avant de le croire (`ordNaked`), même si l'objectif, lui, est arrivé */
const ordBare = po => !(Number(po.stopLoss) > 0) && !!(CT.orSent || {})[ordCid(po)] && Date.now() - Number((po.tradeData || {}).openTimestamp) < 6e4;
function ordWhole(id, po, prev) {
  if (ordHasLv(po) && !ordBare(po)) { delete OR.vag[id]; return po; }
  if (prev && !OR.vag[id] && !ordHasLv(prev)) return po; /* déjà relue sans stop ni objectif : rien de neuf */
  OR.vag[id] = OR.vag[id] || Date.now(); ordVagSoon();
  return prev ? { ...po, stopLoss: po.stopLoss || prev.stopLoss, takeProfit: po.takeProfit || prev.takeProfit, trailingStopLoss: po.trailingStopLoss || prev.trailingStopLoss } : po;
}
function ordVagSoon(ms = 700) { clearTimeout(OR.vagT); OR.vagT = setTimeout(async () => { if (!OR.c || !Object.keys(OR.vag).length) return; try { await ordReconcile(); ordRenderSoft(); ordChartDirty(); } catch { ordVagSoon(3000); } }, ms); }
/* stop et objectif de cette position connus ? Attend le second message (il suit d'habitude aussitôt), sinon relit cTrader. faux = on ne sait pas : ne rien modifier */
async function ordKnown(id) {
  id = String(id); for (let i = 0; i < 20 && OR.vag[id]; i++) await new Promise(r => setTimeout(r, 25));
  for (let i = 0; i < 3 && OR.vag[id]; i++) { if (i) await new Promise(r => setTimeout(r, 1300)); await ordC(); if (OR.vag[id]) await ordReconcile(); }
  return !OR.vag[id];
}
/* relue sans stop juste après son entrée, alors que l'appli n'envoie jamais d'ordre sans stop : une 2ᵉ relecture, puis c'est dit fort */
function ordNaked(p) {
  const id = String(p.positionId); if (!ordBare(p)) { delete OR.nak[id]; return; }
  const n = OR.nak[id] = (OR.nak[id] || 0) + 1; if (n === 1) { OR.vag[id] = Date.now(); ordVagSoon(1200); }
  if (n === 2) { ordVib([200, 80, 200, 80, 200]); toast(`${(OR.spec[Number(p.tradeData.symbolId)] || {}).inst || 'Position'} : cTrader n’a pas de stop sur ta position. Pose-le tout de suite.`, true); }
}
function ordExec(P) {
  const ty = OR_EX[P.executionType] || '', po = P.position, o = P.order, end = po && (po.positionStatus === 2 || po.positionStatus === 'POSITION_STATUS_CLOSED'); if (po && !end) ogMemo(po); /* fermée : cTrader renvoie parfois la position sans ses niveaux */
  if (po && po.positionId != null) {
    const id = String(po.positionId), st = po.positionStatus, prev = OR.pos[id], blind = OR.vag[id];
    if (st === 2 || st === 'POSITION_STATUS_CLOSED' || (Number(po.tradeData?.volume) === 0 && ty === 'filled')) {
      if (ty === 'filled') ogLive(id, o);
      delete OR.vag[id]; if (OR.pos[id]) { delete OR.pos[id]; ordOnClosed(id); }
    } else if (st !== 3 && st !== 'POSITION_STATUS_CREATED') {
      const n = OR.pos[id] = ordWhole(id, po, prev);
      if (prev && !blind && Number(prev.stopLoss) !== Number(n.stopLoss)) ordStopMoved(id, n); /* `blind` : c'est la première fois qu'on lit ce stop, il n'a pas bougé */
    }
  }
  if (o && o.orderId != null) {
    const id = String(o.orderId), had = !!OR.ord[id]; ordNorm(o);
    if (ordIsPending(o) && !['filled', 'cancelled', 'expired', 'rejected'].includes(ty)) OR.ord[id] = o; else delete OR.ord[id];
    if (ty === 'filled' && !o.closingOrder) { gfSoon(80); ordPendingFilled(o, po); if (typeof lnOnFill === 'function') lnOnFill(o, po).catch(() => { }); }
    if (ty === 'cancelled' || ty === 'expired' || (ty === 'rejected' && !o.closingOrder && (ordIsStop(o) || [2, 'LIMIT'].includes(o.orderType)))) ordPendingGone(o, ty, had && ty === 'rejected' ? { code: P.errorCode || '', message: P.errorCode || '' } : null);
  }
  if (ty === 'rejected') { const e = new Error(P.errorCode || 'Ordre refusé par cTrader.'); e.code = P.errorCode || ''; e.no = true; /* accepté puis refusé : on le dit tout de suite, sans attendre 20 s */
    OR.waits.filter(w => (w.cid && o && o.clientOrderId === w.cid) || (w.posId && ((po && String(po.positionId) === String(w.posId)) || (o && String(o.positionId) === String(w.posId))))).forEach(w => { ordWaitEnd(w); w.rej(e); }); }
  OR.waits.slice().forEach(w => { if (w.test(ty, P)) { ordWaitEnd(w); w.res(P); } });
  ordSubNeeded().catch(() => { });
  if (po && typeof opSoon === 'function') opSoon(); /* position ouverte, fermée ou modifiée : Accueil, Journal et comptes suivent */
  ordRenderSoft(); ordChartDirty();
}
function ordWait(test, ms, ids = {}) {
  return new Promise((res, rej) => {
    const w = { test, res, rej, ...ids };
    w.to = setTimeout(() => { ordWaitEnd(w); const e = new Error('Pas de confirmation de cTrader.'); e.timeout = true; rej(e); }, ms);
    OR.waits.push(w);
  });
}
function ordWaitEnd(w) { clearTimeout(w.to); OR.waits = OR.waits.filter(x => x !== w); }

/* codes de cTrader qui arrivaient en anglais (29/12) */
const ORD_CODES = [
  [/TRADING_NOT_ALLOWED/, 'cTrader n’autorise pas cet ordre pour l’instant, sur ce compte ou cet instrument.'], [/SHORT_SELLING_NOT_ALLOWED/, 'La vente n’est pas possible sur cet instrument.'],
  [/MAX_EXPOSURE_REACHED|TOO_MANY_POSITIONS/, 'Limite de ton compte atteinte : trop de positions, ou trop de volume ouvert.'], [/PROTECTION_IS_TOO_CLOSE/, 'Stop ou objectif trop près du prix : cTrader le refuse.'],
  [/PENDING_EXECUTION|POSITION_LOCKED/, 'cTrader exécute déjà quelque chose dessus. Réessaie dans quelques secondes.'], [/REQUEST_FREQUENCY_EXCEEDED/, 'Trop de demandes à cTrader d’un coup. Réessaie dans quelques secondes.'],
  [/BAD_EXPIRATION/, 'Durée refusée par cTrader : l’heure de ton téléphone est-elle juste ?'], [/NO_QUOTES/, 'cTrader n’a pas de prix pour l’instant : l’ordre ne peut pas partir.'],
  [/UNABLE_TO_(CANCEL|AMEND)_ORDER/, 'cTrader n’a pas pu le faire : l’ordre est peut-être en train de partir.'], [/SYMBOL_NOT_FOUND|UNKNOWN_SYMBOL/, 'Instrument introuvable chez cTrader.'], [/SERVER_NOT_REACHABLE/, 'cTrader ne joint pas ton courtier pour l’instant. Réessaie dans un moment.']
];
/* erreurs des ordres, traduites : ce qui se passe et quoi faire */
function ordHuman(e) {
  if (e && e.dead) return 'cTrader a coupé la session. Rien n’est passé : je me reconnecte, réessaie dans quelques secondes.';
  const raw = String((e && e.code || '') + ' ' + (e && e.message || ''));
  for (const [r, t] of ORD_CODES) if (r.test(raw)) return t;
  if (/scope|permission|not allowed|ACCESS_DENIED|BLOCKED_PAYLOAD|UNSUPPORTED_MESSAGE|insufficient.*right|no.*trading.*right/i.test(raw)) {
    if (CT && CT.ordPerm !== 'ro') ctSave({ ordPerm: 'ro' }).catch(() => { });
    return '🔐 Ton jeton cTrader n’a que le droit de lecture. Dans le Sandbox Spotware, régénère un jeton avec l’accès « Trading », puis colle-le dans Réglages → cTrader.';
  }
  if (/TRADING_DISABLED/i.test(raw)) return '⛔ Trading désactivé sur ce compte (challenge terminé ou compte bloqué ?). Vérifie dans cTrader.';
  if (/NOT_ENOUGH_MONEY|margin/i.test(raw)) return '💸 Marge insuffisante pour ce lot.';
  if (/MARKET_CLOSED|HOLIDAY|SESSION/i.test(raw)) return '🌙 Marché fermé : l’ordre ne peut pas partir maintenant.';
  if (/BAD_VOLUME|volume/i.test(raw)) return '⚖ Lot refusé par cTrader : hors des limites de l’instrument.';
  if (/BAD_STOPS|stop ?loss|take ?profit/i.test(raw)) return '⛔ Stop ou objectif refusé : trop près du prix ou du mauvais côté.';
  if (/BAD_PRICE|price/i.test(raw)) return '🎯 Prix refusé : trop près du marché ou du mauvais côté.';
  if (/POSITION_NOT_FOUND|ORDER_NOT_FOUND|ENTITY_NOT_FOUND/i.test(raw)) return '🔎 Introuvable chez cTrader : déjà clôturé ou annulé ?';
  return ctHuman(e);
}
const ordNothing = e => /NOTHING_TO_AMEND|nothing to (amend|change)/i.test(String((e && e.code || '') + ' ' + (e && e.message || '')));

/* ---------- prix et calculs du ticket ---------- */
const ordQuote = id => OR.px[Number(id)] || {};
let ordCalcRaf = 0, ordPilT = {};
function ordTick(id) {
  if (!ordCalcRaf) ordCalcRaf = requestAnimationFrame(() => { ordCalcRaf = 0; if (OT && OT.spec) ordCalc(); if (OR.sheet && OR.tab === 'pos') ordLivePos(); if (typeof opLiveTick === 'function') opLiveTick(); });
  if (Date.now() - (ordPilT[id] || 0) >= 1000) { ordPilT[id] = Date.now(); ordPilotTick(id).catch(() => { }); trTick(id).catch(() => { }); }
  if (typeof CV !== 'undefined' && CV.on) ordChartDirty();
}
/* pas des boutons −/+ : un « point » lisible pour l'instrument (1, 2, 5 × 10ⁿ, environ 0,01 % du prix) */
function ordStep(S, px) {
  const base = 10 ** -ordDg(S), t = Math.max(base, (Number(px) || 0) * 1e-4);
  const k = 10 ** Math.floor(Math.log10(t)), m = t / k, n = m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10;
  return Math.max(base, n * k);
}
const ordLotStep = S => S && S.stepVol && S.lotSize ? S.stepVol / S.lotSize : 0.01;
const ordLotMin = S => S && S.minVol && S.lotSize ? S.minVol / S.lotSize : ordLotStep(S);
const ordLotMax = S => S && S.maxVol && S.lotSize ? S.maxVol / S.lotSize : Infinity;
function ordVol(lot, S) {
  const step = S.stepVol || 1, v = Math.floor(Math.round(lot * S.lotSize) / step + 1e-9) * step;
  return Math.max(0, v);
}
/* ORDRE QUE LE PRIX DOIT FRANCHIR (28/12, son accord) : si le marché saute, un ordre stop simple entre n'importe où. On envoie donc un STOP LIMITE : au-delà d'un quart de la distance du stop,
   cTrader n'entre pas (il retire l'ordre ou continue d'attendre). `slippageInPoints` se compte en derniers chiffres du prix. Refusé par le courtier (`CT.noSlim`, 30 jours) : ordre simple, mais le ticket le dit AVANT. */
const SLIM = .25, ordIsStop = o => [3, 6, 'STOP', 'STOP_LIMIT'].includes(o.orderType);
const ordSlimOff = () => !!(CT && CT.noSlim && Date.now() - CT.noSlim < 30 * 864e5);
const ordSlip = (S, px, sl) => Math.max(1, Math.round(Math.abs(px - sl) * SLIM * 10 ** ordDg(S)));
const ordStopReq = (S, px, sl) => ordSlimOff() ? { orderType: 3, stopPrice: px } : { orderType: 6, stopPrice: px, slippageInPoints: ordSlip(S, px, sl) };
/* un refus qui parle du type d'ordre, pas de ton argent, du marché fermé, du lot, du stop, du prix ou de la connexion. Tous les codes de cTrader sont rangés ici (29/12) : avant, « stop trop près du prix » faisait perdre l'écart maximum pendant 30 jours */
const ordNoSlim = e => !/scope|permission|ACCESS_DENIED|TRADING_DISABLED|_NOT_ALLOWED|NOT_ENOUGH|margin|EXPOSURE|CLOSED|HOLIDAY|SESSION|NO_QUOTES|VOLUME|BAD_STOPS|BAD_PRICE|TOO_CLOSE|too close|EXPIRATION|PENDING_EXECUTION|LOCKED|UNABLE_TO|stop ?loss|take ?profit|TOO_MANY|FREQUENCY|LIMIT_EXCEEDED|MAINTENANCE|NOT_AUTHENTICATED|NOT_REACHABLE|IS_BLOCKED|SYMBOL_NOT_FOUND|UNKNOWN_SYMBOL|TOKEN|not authorized/i.test(String(e.code || '') + ' ' + e.message);
/* cTrader ne garde un prix limite que pour un ordre limite : pour les autres, seul le prix à franchir compte */
const ordNorm = o => { if (o && ordIsStop(o) && Number(o.stopPrice) > 0) delete o.limitPrice; return o; };
/* ce que le ticket vaut maintenant : prix de référence, risque, ratio, ce qui manque, ce qui alerte */
const ordFar = (v, px) => Number.isFinite(v) && px > 0 && (v < px * 0.4 || v > px * 2.5);
function ordState(T = OT) {
  if (typeof lkSync === 'function') lkSync(T); /* niveaux accrochés à une ligne : leur prix maintenant */
  const S = T.spec, dg = ordDg(S), q = S ? ordQuote(S.id) : {}, d = T.side;
  /* sur une ligne : l'entrée est le prix de la ligne maintenant, stop et objectif en distance (ils la suivent) */
  const LN = T.ln && typeof lnTicket === 'function' ? lnTicket(T) : null;
  const mkt = !LN && T.type === 'mkt', price = LN ? LN.L : ordNum(T.price), ask = q.ask, bid = q.bid;
  const ref = LN ? LN.L : mkt ? (d > 0 ? ask : d < 0 ? bid : NaN) : price;
  const sl = LN ? (d && Number.isFinite(LN.L) && LN.slD > 0 ? LN.L - d * LN.slD : NaN) : ordNum(T.sl);
  const tp = T.exit.m !== 'tp' ? NaN : LN ? (d && Number.isFinite(LN.L) && LN.tpD > 0 ? LN.L + d * LN.tpD : NaN) : ordNum(T.tp), pv = pvMap()[String(T.inst || '').toUpperCase()], lot = T.mode === 'plan' && pv && Math.abs(ref - sl) > 0 && num($(ORD_PLF[T.sc].risk).value) > 0 ? lotFor(num($(ORD_PLF[T.sc].risk).value), ref, sl, pv) : ordNum(T.lot); /* fiche : le lot découle du risque */ /* TP gardé de côté en sortie suiveur, repris en revenant à TP fixe */
  const dist = Number.isFinite(ref) && Number.isFinite(sl) ? Math.abs(ref - sl) : NaN;
  const risk = pv && Number.isFinite(dist) && lot > 0 ? dist * lot * pv : NaN;
  const rr = Number.isFinite(tp) && dist > 0 ? d * (tp - ref) / dist : NaN;
  const half = expoFree(T), cap = half ? half.cap : typeof riskCap === 'function' ? riskCap() : 0; /* sans fiche dans un moment à risque : la moitié du droit */
  /* limite ou stop : déduit du prix voulu face au marché */
  const kind = LN ? 'line' : mkt ? 'mkt' : !Number.isFinite(price) || !d || !Number.isFinite(ask) ? '' : d > 0 ? (price < ask ? 'limit' : 'stop') : (price > bid ? 'limit' : 'stop');
  const miss = [], warn = [];
  if (!S) miss.push(OR.err ? 'cTrader injoignable' : 'Instrument en chargement…');
  else if (!d) miss.push('Choisis Vendre ou Acheter');
  else if (LN && LN.miss.length) miss.push(LN.miss[0]);
  else if (mkt && !Number.isFinite(ref)) miss.push('Prix en direct en attente…');
  else if (!mkt && !Number.isFinite(price)) miss.push('Indique ton prix d’entrée');
  if (S && d && !(lot > 0)) miss.push('Indique ton lot');
  else if (S && d && lot > 0) {
    if (lot < ordLotMin(S) - 1e-9) miss.push(`Lot trop petit (min ${ordLotTxt(ordLotMin(S))})`);
    else if (lot > ordLotMax(S) + 1e-9) miss.push(`Lot trop gros (max ${ordLotTxt(ordLotMax(S))})`);
    else if (Math.abs(ordVol(lot, S) / S.lotSize - lot) > 1e-9) miss.push(`Lot par pas de ${ordLotTxt(ordLotStep(S))}`);
  }
  if (S && d && Number.isFinite(ref)) {
    if (!Number.isFinite(sl)) miss.push('Place ton stop');
    else if (d * (ref - sl) <= 0) miss.push(`Stop du mauvais côté : ${d > 0 ? 'sous' : 'au-dessus de'} l’entrée`);
    else if (mkt && d * ((d > 0 ? bid : ask) - sl) <= 0) miss.push('Stop déjà dépassé par le prix');
    if (Number.isFinite(tp) && d * (tp - ref) <= 0) miss.push(`Objectif du mauvais côté : ${d > 0 ? 'au-dessus de' : 'sous'} l’entrée`);
  }
  if (S && d && [price, sl, tp].some(v => ordFar(v, d > 0 ? ask : bid))) miss.push('Prix très loin du marché : une faute de frappe ?'); /* « 24.310 » se lit 24,31 */
  if (String(T.tp || '').trim() && !LN && T.exit.m === 'tp' && !Number.isFinite(tp)) miss.push('Objectif illisible');
  if (CT && CT.live && !CT.ordLive) miss.push('Compte réel : ordres désactivés (Réglages)');
  /* avertissements courts (bulles au-dessus du bouton) ; heavy = hors de tes règles ou de ta fiche → appui de 2 s */
  const why2 = half && `moitié de ton droit : sans fiche, ${half.why}`;
  if (cap > 0 && risk > cap * 1.001) warn.push({ t: `Risque ${ordMoney(-risk)} > ton max ${Math.round(cap)} ${cuS()}${half ? `, ${why2}` : pgCap() && cap < riskCapFree() - .005 ? `, ${pgCapWhy()}` : ''}`, heavy: 1 });
  else if (half && d) warn.push({ info: 1, t: `Ton max est de ${Math.round(cap)} ${cuS()}, ${why2}` });
  if (!pv && d && Number.isFinite(sl)) warn.push({ t: `Valeur du point ${T.inst} inconnue (Réglages)`, heavy: 1 });
  if (LN) LN.warn.forEach(w => warn.push(w));
  if (kind === 'stop' && dist > 0) warn.push(ordSlimOff() ? { t: 'Si le prix saute, tu entres loin de ton prix : cTrader refuse la limite ici', heavy: 1 } : { info: 1, t: `Si le prix saute de plus de ${ordFmt(dist * SLIM, dist * SLIM >= 10 ? 0 : Math.min(dg, 1))} pts, tu n’entres pas` });
  if (d && typeof opWarn === 'function') { try { warn.push(...opWarn(T, risk)); } catch (e) { } } /* l'ensemble : positions ouvertes, entrées en attente, limites du jour */
  if (!T.fid) warn.push({ t: 'Sans fiche : compté non préparé', heavy: 1, act: 'prep', al: 'Préparer' });
  { const ft = T.fid && trades.find(x => x.id === T.fid); if (ordPendOf(ft)) warn.push({ t: 'Cette fiche a déjà une entrée qui attend', heavy: 1 }); }
  if (T.exit.m === 'tp' && !Number.isFinite(tp) && d) warn.push({ t: 'Pas d’objectif' });
  if (d && T.mode !== 'plan') hxState(T, miss, warn);
  { const z = ['limit', 'stop'].includes(kind) && lkFin(T.lk, T.inst, T.exit); if (z) warn.push({ info: 1, t: `Ton ${z.nm} finit ${lnFinWhen(z.t)} : l’ordre se désactivera là` }); }
  if (T.lkEnd && !(T.lkEnd === 'tp' && T.exit.m !== 'tp')) warn.push({ t: `La ligne ${({ price: 'd’entrée', sl: 'du stop', tp: 'de l’objectif' })[T.lkEnd]} s’arrête avant maintenant : dernier prix gardé` });
  if (T.wait && !(LN && T.ln.kind !== 'touch')) warn.push({ t: 'Ton signal n’est pas encore là : cette entrée ne l’attend pas', heavy: 1 });
  if (T.from === 'prep') { const n = parseScale($('tScale').value).length; if (n) warn.push({ info: 1, t: `➕ ${n} niveau${n > 1 ? 'x' : ''} fractionné${n > 1 ? 's' : ''} : pas envoyé${n > 1 ? 's' : ''} avec cet ordre` }); }
  if (T.fid && T.plan) {
    if (d && sgn(T.plan.dir) && d !== sgn(T.plan.dir)) warn.push({ t: `Sens contraire à ta fiche (${T.plan.dir})`, heavy: 1 });
    const pl = ordNum(T.plan.lot); if (pl > 0 && lot > 0 && Math.abs(pl - lot) > 1e-9) warn.push({ t: `Lot ${ordLotTxt(lot)} ≠ fiche ${ordLotTxt(pl)}` });
    const ps = ordNum(T.plan.sl), pe = ordNum(T.plan.entry);
    const onFiche = T.lk && T.plan.lk && lkSame(T.lk.sl, T.plan.lk.sl); /* même ligne que la fiche : son prix a bougé avec elle, ce n'est pas un écart */
    if (onFiche) { const a = Number(T.lk.sl.m) || 0, b = Number(T.plan.lk.sl.m) || 0; if (a !== b) warn.push({ t: `Respiration ${a ? lkMTxt(a, dg) + ' pts' : 'enlevée'}, ta fiche en prévoit ${b ? lkMTxt(b, dg) : 'zéro'}`, heavy: a > b ? 1 : 0 }); } /* même ligne : seul un stop plus large compte comme un écart */
    else if (LN && Number.isFinite(ps) && Number.isFinite(pe) && LN.slD > Math.abs(pe - ps) * (T.lk && T.lk.sl && T.lk.sl.fix ? 1.05 : 1) + 10 ** -dg / 2) warn.push({ t: `Stop plus large que la fiche (${ordFmt(Math.abs(pe - ps), dg > 1 ? 1 : dg)} pts)`, heavy: 1 });
    else if (!LN && Number.isFinite(ps) && Number.isFinite(sl) && Math.abs(ps - sl) > 10 ** -dg / 2) { const far = d * (sl - ps) < 0; warn.push({ t: `Stop ${far ? 'plus loin que' : '≠'} fiche (${ordFmt(ps, dg)})`, heavy: far ? 1 : 0 }); }
  }
  return { S, dg, q, d, mkt, price, ref, sl, tp, lot, pv, dist, risk, rr, cap, kind, miss, warn, ln: LN };
}
const ordKindShort = k => k === 'mkt' ? 'au marché' : k === 'limit' ? 'limite' : k === 'stop' ? 'stop' : '';
const ordKindLbl = (k, d) => k === 'mkt' ? 'au marché' : k === 'limit' ? (d > 0 ? 'achat limite · sous le prix' : 'vente limite · au-dessus du prix') : k === 'stop' ? (d > 0 ? 'achat stop · sur cassure au-dessus' : 'vente stop · sur cassure en dessous') : '';

/* ---------- ouverture du ticket ---------- */
function ordNewTicket(o = {}) {
  const D = settings.exitDef || {};
  return {
    inst: o.inst || (typeof CV !== 'undefined' && CV.on && CV.inst) || (favList()[0] || 'DAX'), spec: null, side: o.side || 0, type: o.type || 'mkt', price: o.price || '',
    lot: o.lot || '', sl: o.sl || '', tp: o.tp || '', fid: o.fid || '', plan: o.plan || null, from: o.from === 'prep' ? 'prep' : 'free', /* graphique ou libre : même brouillon */
    exit: o.exit || { m: 'tp', d: D.d || 1, be: D.be || 1, at: D.at || 2 }, ln: o.ln || null, lk: { ...(o.lk || {}) }, sf: null, t0: Date.now(), mode: o.mode || '', re: o.re || '', wait: !!o.wait, pick: '', state: '', res: null, cid: '', compact: false
  };
}
/* brouillon : le ticket fermé avec ✕ se retrouve tel quel (même après redémarrage, 24 h) ; effacé à l'envoi ou par « Effacer » */
const ORD_DRAFT_H = 24;
const ordDraftKeyPrep = T => [T.fid || '__new', String(T.inst || '').toUpperCase(), T.plan && T.plan.dir || T.side, ...(T.plan ? [T.plan.entry, T.plan.sl, T.plan.tp, T.plan.lot, T.plan.m, ...['price', 'sl', 'tp'].map(k => { const l = (T.plan.lk || {})[k] || {}; return (l.did || '') + (l.m > 0 ? '+' + l.m : ''); })] : [])].join('|'); /* fiche modifiée depuis = nouveaux niveaux, jamais l'ancien stop */
function ordDraftOf(T) { const K = T.lk || {}; /* niveau accroché : sa ligne suffit, son prix bouge tout seul (pas d'écriture à chaque tick) */
  return { inst: T.inst, side: T.side, type: T.type, price: T.price, lot: T.lot, sl: K.sl ? '' : T.sl, tp: K.tp ? '' : T.tp, exit: T.exit, lk: K, ln: T.ln && { ...T.ln, ...(K.sl ? { slD: '' } : {}), ...(K.tp ? { tpD: '' } : {}) }, fid: T.fid, from: T.from, plan: T.plan, ...(T.re ? { re: T.re } : {}), key: T.from === 'prep' ? ordDraftKeyPrep(T) : '' }; }
const ordDraftFresh = d => d && Date.now() - toTs(d.at) < ORD_DRAFT_H * 36e5;
/* un brouillon PAR INSTRUMENT (24/12, sa remarque : « Ordre » sur le BTC ouvrait son brouillon DAX) : le ticket s'ouvre toujours sur l'instrument affiché, les autres brouillons attendent et c'est dit.
   Clés de `CT.orDraft` : 'prep' (fiche), 'f:DAX', 'f:BTC'… ; 'free' = l'ancien brouillon unique, encore lu. */
const ordUp = i => String(i || '').toUpperCase(), ordSlot = T => T.from === 'prep' ? 'prep' : T.scalp ? 's:' + ordUp(T.inst) : 'f:' + ordUp(T.inst);
function ordDraftGet(inst) { const D = CT.orDraft || {}, d = D['f:' + ordUp(inst)] || (D.free && ordUp(D.free.inst) === ordUp(inst) ? D.free : null); return ordDraftFresh(d) ? d : null; }
const ordDraftAll = () => Object.entries(CT.orDraft || {}).filter(([k, d]) => k !== 'prep' && d && ordDraftFresh(d)).map(([, d]) => d).sort((a, b) => toTs(b.at) - toTs(a.at)).filter((d, i, A) => A.findIndex(x => ordUp(x.inst) === ordUp(d.inst)) === i);
/* il y a quelque chose à garder : un niveau posé ou une ligne. Le sens seul ne fait pas un brouillon. */
const ordDraftHas = T => !!T && T.mode !== 'plan' && !['done', 'sending'].includes(T.state) && !!(T.sl || T.tp || T.ln || (T.type === 'px' && T.price));
let ordDraftT = 0, ordDraftGo = null;
function ordDraftFlush() { if (!ordDraftGo) return; clearTimeout(ordDraftT); const f = ordDraftGo; ordDraftGo = null; f(); }
function ordDraftTouch() { /* appelé à chaque calcul : n'écrit que si le contenu a changé (0,5 s après la dernière modification) */
  const T = OT; if (T && T.from === 'free' && T.mode !== 'plan' && !['done', 'sending'].includes(T.state) && !ordDraftHas(T)) { if ((CT.orDraft || {})[ordSlot(T)] || (ordDraftGo && ordDraftGo.slot === ordSlot(T))) ordDraftClear(ordSlot(T)); return; } /* tout retiré à la main : plus rien à garder */
  if (!ordDraftHas(T) && !(T && T.from === 'prep' && T.side && T.mode !== 'plan' && !['done', 'sending'].includes(T.state))) return; /* niveau sur ligne : T.sl / T.tp portent son prix */
  const d = ordDraftOf(T), sig = JSON.stringify(d); if (sig === OR.draftSig) return;
  const slot = ordSlot(T); if (ordDraftGo && ordDraftGo.slot !== slot) ordDraftFlush(); /* autre instrument : le précédent est écrit d'abord */
  OR.draftSig = sig; clearTimeout(ordDraftT);
  ordDraftGo = () => { const D = Object.fromEntries(Object.entries(CT.orDraft || {}).filter(([k, x]) => ordDraftFresh(x) && !(k === 'free' && slot === 'f:' + ordUp(x.inst)))); ctSave({ orDraft: { ...D, [slot]: { ...d, at: new Date().toISOString() } } }).catch(() => { }); };
  ordDraftGo.slot = slot; ordDraftT = setTimeout(ordDraftFlush, 500);
}
function ordDraftClear(slot) { if (ordDraftGo && ordDraftGo.slot === slot) { clearTimeout(ordDraftT); ordDraftGo = null; } OR.draftSig = ''; const D = { ...(CT.orDraft || {}) }, old = D.free && slot === 'f:' + ordUp(D.free.inst); if (!D[slot] && !old) return; delete D[slot]; if (old) delete D.free; ctSave({ orDraft: D }).catch(() => { }); }
function ordAgo(iso) { const m = Math.round((Date.now() - toTs(iso)) / 6e4); return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : `il y a ${Math.round(m / 60)} h`; }
function ordDraftOpen(inst) { const d = ordDraftGet(inst), T = ordNewTicket({ ...d, inst, from: 'free' }); T.restored = d.at; return T; }
function ordOpen(o = {}) {
  if (!ordOn()) { toast('Connecte d’abord ton compte : Réglages → cTrader.', true); return; }
  ordDraftFlush();
  const free = o.from !== 'prep' && !o.side && !o.sl && !(o.fresh === false && OT && (OT.from === 'prep' || OT.mode === 'plan' || OT.state === 'sending')), here = typeof CV !== 'undefined' && CV.on && CV.inst || '';
  const last = !here && !o.inst && !OT ? ordDraftAll()[0] : null, want = o.inst || here || (OT && OT.from === 'free' && OT.inst) || (last && last.inst) || ''; /* l'instrument affiché décide, jamais le brouillon */
  if (free && OT && OT.from === 'free' && want && ordUp(OT.inst) !== ordUp(want)) OT = null; /* ticket d'un autre instrument : son brouillon est gardé, on ne l'ouvre pas ici */
  if (o.fresh === false && OT) { /* ticket gardé tel quel */ }
  else if (o.from !== 'prep' && !o.side && !o.sl && OT && OT.from === 'free' && !['done', 'sending'].includes(OT.state) && (OT.side || OT.sl || OT.tp)) { if (ordDraftHas(OT)) OT.restored = OT.restored || (ordDraftGet(OT.inst) || {}).at || new Date().toISOString(); } /* rouvert : ton ticket en cours */
  else if (free && want && ordDraftGet(want)) OT = ordDraftOpen(want);
  else OT = ordNewTicket(want && !o.inst ? { ...o, inst: want } : o);
  OR.tab = o.tab || 'new'; OR.sheet = true;
  ordBuild(); OR.pkW = ''; if (CV.on) cvBare(true);
  if (typeof cvFull === 'function') cvFull(false); $('orSheet').classList.add('on'); document.body.classList.add('or-on'); document.body.classList.toggle('or-plan', ordPlanOn());
  navPush({ ...(history.state || {}), ord: 1 });
  if (OT && !OT.pick) OT.foc = '';
  ordRender(); ordEnsure(); ordLoadSpec();
}
function ordClose(fromPop) {
  if (!OR.sheet) return;
  if (OT && OT.state === 'sending') { toast('Envoi en cours : attends la réponse de cTrader.', true); if (fromPop) navPush({ ...(history.state || {}), ord: 1 }); return; }
  const plan = ordPlanOn(); if (plan) ordPlanWrite();
  ordDraftFlush(); if (!plan && ordDraftHas(OT) && OT.from === 'free' && OR.tab === 'new') toast(`Brouillon ${OT.inst} gardé ${ORD_DRAFT_H} h.`);
  OR.sheet = false; OR.edit = null; OR.trp = null; if (OT) OT.pick = '';
  $('orSheet').classList.remove('on'); document.body.classList.remove('or-on'); document.body.style.setProperty('--or-h', '0px');
  if (!fromPop && history.state && history.state.ord) { ignorePop++; history.back(); }
  if (plan) { OT = null; if (CV.on) chartClose(); setTimeout(() => { setPTab('levels', true); if (cfV('tEntryPlan')) flAfter(() => flTrade('dir')); }, 60); } /* revenu du graphique : ce qui manque encore, à l'écran */
  ordEnsure(); ordChartDirty();
}
/* ---------- « 📈 Placer sur le graphique » (étape Trade) : entrée, stop, objectif posés au doigt, écrits dans la fiche ----------
   Trois touches, dans l'ordre ; le sens se déduit du stop. Rien n'est envoyé : ce sont les mêmes champs que la fiche, une seule saisie. */
const ORD_PLF = { t: { inst: 'tInstrument', dir: 'tDirection', price: 'tEntryPlan', sl: 'tStop', tp: 'tTarget', risk: 'tRisk', ln: { price: 'tLnE', sl: 'tLnS', tp: 'tLnT' }, usd: ['tLoss', 'tGain'], pair: 'pos' } };
function ordPlanOpen(sc) {
  const F = ORD_PLF[sc], g = k => String($(k)?.value ?? '').trim(), inst = g(F.inst), dir = g(F.dir); if (!inst) { toast('Choisis d’abord ton instrument.', true); prepGoto('instrument'); return; }
  if (!ordOn()) { toast('Connecte d’abord ton compte : Réglages → cTrader.', true); return; }
  if (document.activeElement) document.activeElement.blur();
  OT = ordNewTicket({ mode: 'plan', inst, side: dir === 'Achat' ? 1 : dir === 'Vente' ? -1 : 0, type: 'px', price: ordInp(g(F.price)), sl: ordInp(g(F.sl)), tp: ordInp(g(F.tp)), lot: '', fid: '__new', exit: { m: g('tExitMode') || 'tp', d: num(g('tTrailD')) || 1, be: num(g('tBeR')) || 1, at: num(g('tTrailAt')) || 2 } });
  ['price', 'sl', 'tp'].forEach(k => { const f = lkForm(F, k); if (f) OT.lk[k] = f; });
  OT.sc = sc; OT.pick = ordPlanNext(OT);
  chartOpen(); cvSet(inst, CV.ut); ordOpen({ fresh: false });
}
const ordPlanNext = T => ['price', 'sl', ...(T.exit.m === 'tp' ? ['tp'] : [])].find(k => !Number.isFinite(ordNum(T[k]))) || '';
function ordPlanWrite() {
  lkSync(OT);
  const T = OT, F = ORD_PLF[T.sc], dg = T.spec ? ordDg(T.spec) : 2, set = (k, v) => { if ($(k).value !== v) { $(k).value = v; return true; } return false; };
  let ch = T.side ? set(F.dir, T.side > 0 ? 'Achat' : 'Vente') : false;
  ['price', 'sl', ...(T.exit.m === 'tp' ? ['tp'] : [])].forEach(k => { const f = F[k]; const v = ordNum(T[k]); if (Number.isFinite(v)) ch = set(f, ordRaw(v, dg)) || ch; ch = lkWrite(F, k, Number.isFinite(v) ? T.lk[k] : null, T.inst) || ch; });
  if (!ch) return;
  F.usd.forEach(k => { $(k).value = ''; }); resetPairs(F.pair); /* recalculés depuis les prix */
  $(F.dir).dispatchEvent(new Event('change', { bubbles: true })); syncSeg();
  updatePrepareStatus(); saveDraftT();
}
/* ticket libre → fiche : ce que tu viens de placer n'est pas à retaper */
function ordToPrep() {
  const T = OT, X = ordState(T), g = k => String($(k)?.value ?? '').trim(), dg = X.dg, dir = X.d > 0 ? 'Achat' : X.d < 0 ? 'Vente' : '';
  const other = !!g('tId') || (g('tInstrument') && g('tInstrument').toUpperCase() !== String(T.inst).toUpperCase()) || (dir && g('tDirection') && g('tDirection') !== dir);
  if (other && !fuFree()) return; ordClose(); if (CV.on) chartClose();
  if (other) clearT(); /* l'autre idée est gardée */
  const set = (k, v) => { if (v) $(k).value = v; };
  set('tInstrument', T.inst); set('tDirection', dir); if (dir) { set('tEntryPlan', ordRaw(X.ref, dg)); set('tStop', ordRaw(X.sl, dg)); set('tTarget', ordRaw(X.tp, dg));
    const F = ORD_PLF.t; lkWrite(F, 'price', T.ln ? { did: T.ln.did, geo: T.ln.geo } : null, T.inst); lkWrite(F, 'sl', T.lk.sl, T.inst); lkWrite(F, 'tp', T.lk.tp, T.inst); } /* les lignes suivent dans la fiche */
  if (X.S && X.lot > ordLotMin(X.S) + 1e-9) set('tLotPlan', ordRaw(X.lot, 3));
  if (T.exit.m !== 'tp') { $('tExitMode').value = T.exit.m; if (T.exit.m === 'trail') $('tTrailD').value = String(T.exit.d); else { $('tBeR').value = String(T.exit.be); $('tTrailAt').value = String(T.exit.at); } }
  const said = sfToFiche(sfOf(T), sfKnown(T)); /* 36-envie.js */
  ordDraftClear(ordSlot(T)); OT = null;
  go('prepare'); prepShow(); setPTab('uts'); updatePrepareStatus(); saveDraftT();
  if (dir) toast(`Tes niveaux${said ? ' et tes réponses' : ''} sont dans la fiche. Reste ta lecture et ta raison.`);
}
async function ordLoadSpec() {
  if (!OT) return;
  const inst = OT.inst;
  try {
    const S = await ordSpecFor(inst);
    if (!OT || OT.inst !== inst) return;
    OT.spec = S;
    const ls = ordLotStep(S), dg = ordDg(S);
    if (!OT.lot) OT.lot = ordRaw(ordLotMin(S), 3);
    else { const l = ordNum(OT.lot); const n = Math.floor(l / ls + 1e-6); if (n > 0) OT.lot = String(+(n * ls).toFixed(6)); } /* jamais arrondi vers le haut : ce serait plus de risque que prévu */
    ['price', 'sl', 'tp'].forEach(k => { const v = ordNum(OT[k]); if (Number.isFinite(v)) OT[k] = ordRaw(v, dg); });
    await ordSubNeeded();
    ordRender();
  } catch (e) { if (OT && OT.inst === inst) { OT.specErr = ordHuman(e); ordRender(); } }
}
/* depuis la fiche (onglet Déclenchement) : tout est pré-rempli, les écarts à la fiche sont signalés */
function ordFromPrep(ex) {
  const g = k => String($(k)?.value ?? '').trim();
  const dir = g('tDirection'), inst = g('tInstrument'), entry = ordNum(g('tEntryPlan'));
  const m = g('tExitMode') || 'tp';
  OT = ordNewTicket({
    inst, side: dir === 'Achat' ? 1 : dir === 'Vente' ? -1 : 0, type: 'mkt', price: Number.isFinite(entry) ? g('tEntryPlan') : '',
    lot: ex.lot || g('tLotPlan'), sl: g('tStop'), tp: g('tTarget'), fid: g('tId') || '__new', from: 'prep',
    plan: { lot: g('tLotPlan'), sl: g('tStop'), tp: g('tTarget'), entry: g('tEntryPlan'), m },
    exit: { m, d: num(g('tTrailD')) || 1, be: num(g('tBeR')) || 1, at: num(g('tTrailAt')) || 2 }
  });
  { const F = ORD_PLF.t; ['sl', 'tp'].forEach(k => { const f = lkForm(F, k); if (f) OT.lk[k] = f; }); OT.plan.lk = { ...OT.lk, price: lkForm(F, 'price') }; }
  OT.wait = !!ex.wait; /* « après un signal », pas encore là : l'entrée doit attendre une cassure ou un retour */
  OT.typeAuto = !OT.wait; /* au marché si le prix est déjà à ton entrée, sinon un ordre à ton prix (décidé au 1er prix reçu) */
  OT.plan.dir = dir;
  const d = (CT.orDraft || {}).prep;
  if (!ex.noDraft && ordDraftFresh(d) && d.key === ordDraftKeyPrep(OT)) { /* même fiche, ticket fermé avant l'envoi : tes réglages reviennent */
    ['side', 'type', 'price', 'lot', 'sl', 'tp', 'ln'].forEach(k => { OT[k] = d[k]; }); OT.lk = { ...(d.lk || {}) }; OT.exit = d.exit || OT.exit; OT.typeAuto = false; OT.restored = d.at; if (OT.ln && OT.ln.kind === 'break' && !OT.ln.me) OT.ln = { ...OT.ln, kind: 'retest' }; /* brouillon d'avant le 28/12 : cette cassure n'était pas son choix */
  }
  if (OT.plan.lk.price && !OT.restored) { /* entrée de la fiche posée sur une ligne : le ticket s'ouvre directement en mode ligne */
    const gE = lkGeo(OT.plan.lk.price, inst); if (gE) { lnMake(OT, { ...gE, id: OT.plan.lk.price.did }); OT.ln.autoK = !OT.wait; OT.typeAuto = false; }
  }
  if (OT.wait && !OT.ln && !OT.restored && OT.side && Number.isFinite(entry)) { lnPrice(OT, entry); OT.typeAuto = false; } /* prix écrit : c'est lui qui compte, pas une ligne à choisir */
  if (OT.wait && !OT.ln && !OT.restored) { chartOpen(); cvSet(OT.inst, CV.ut); OT.pick = 'line'; }
  ordOpen({ fresh: false });
}

$('tPlace').onclick = () => ordPlanOpen('t');

/* ---------- écran ---------- */
function ordBuild() {
  if ($('orSheet')) return;
  const el = document.createElement('div');
  el.id = 'orSheet'; el.className = 'or-sheet'; el.setAttribute('data-noswipe', '');
  el.innerHTML = `<div class="or-scrim" data-or="close"></div><div class="or-panel" id="orPanel"><button type="button" class="or-handle" data-or="compact" aria-label="Réduire ou agrandir"><i></i></button><div id="orBody"></div></div>`;
  document.body.appendChild(el);
  /* hauteur du ticket publiée pour le graphique, qui se range au-dessus : rien n'est caché sous la feuille */
  new ResizeObserver(ordFitH).observe($('orPanel'));
  el.addEventListener('click', ordClick);
  el.addEventListener('input', ordInput);
  el.addEventListener('pointerdown', ordHoldStart);
  el.addEventListener('contextmenu', e => { if (e.target.closest('.or-hold,.or-stp')) e.preventDefault(); });
}
function ordRenderSoft() { if (OR.sheet) { if (OR.tab === 'pos') ordRenderPos(); else ordCalc(); ordHeadSync(); } }
function ordHeadSync() {
  const st = $('orConn'); if (!st) return;
  st.className = 'or-acct' + (CT && CT.live ? ' live' : '') + (OR.c ? ' ok' : OR.err ? ' bad' : ''); st.title = OR.c ? 'En direct' : OR.err ? 'Hors ligne' : 'Connexion…';
  const n = Object.keys(OR.pos).length + ordListOrds().length + (typeof lnList === 'function' ? lnList().length : 0) + rsList().length, tb = $('orTabPos'); if (tb) tb.innerHTML = `En cours${n ? ` <b>${n}</b>` : ''}`;
}
function ordRender() {
  if (!OR.sheet) return;
  if (OR.hold) ordHoldCancel();
  const body = $('orBody'); if (!body) return;
  $('orPanel').classList.toggle('compact', !!(OT && OT.compact));
  const acct = `<span id="orConn" class="or-acct">${CT && CT.live ? 'Réel' : 'Démo'}</span>`, x = `<button type="button" class="or-x" data-or="close" aria-label="Fermer">${cvIc('x')}</button>`, q = '<button type="button" class="gd-q" data-gd="tk" aria-label="Aide sur ce réglage">?</button>';
  const bubs = [CT && CT.ordPerm === 'ro' ? '<span class="or-bub bad">Jeton en lecture seule : régénère-le avec l’accès « Trading »</span>' : '',
    OR.err && !OR.c ? `<span class="or-bub warn">${esc(OR.err)}<button type="button" data-or="retry">Réessayer</button></span>` : ''].join('');
  body.innerHTML = ordPlanOn() ? `<div class="or-top"><b class="or-plan-t">Place ton trade ${esc(OT.inst)}</b>${acct}${x}</div><div id="orMain"></div>`
    : `<div class="or-top"><div class="or-tabs"><button type="button" data-or-tab="new" class="${OR.tab === 'new' ? 'on' : ''}">Ordre</button><button type="button" id="orTabPos" data-or-tab="pos" class="${OR.tab === 'pos' ? 'on' : ''}">En cours</button></div>${acct}${q}${x}</div>
    ${bubs ? `<div class="or-bubs">${bubs}</div>` : ''}<div id="orMain"></div>`;
  ordHeadSync();
  if (OR.tab === 'pos') ordRenderPos(); else ordRenderNew();
}
/* le ticket : du plus important au détail, sans redite. Le bouton d'envoi résume tout. */
function ordRenderNew() {
  const M = $('orMain'); if (!M || !OT) return;
  { const k = ordPicking() ? OT.pick : ''; if (k !== OR.pkW) document.querySelectorAll('#toastBox .toast.err').forEach(x => { if (/touche de l’autre côté/.test(x.dataset.msg)) x.remove(); }); /* corrigé : le refus s'en va */ if (k && k !== OR.pkW) ordPickRoom(); OR.pkW = k; }
  OR.fit = null; /* changement de structure (sens, mode, ligne, sortie) : l'échelle se recale une fois */
  const T = OT, S = T.spec, onChart = typeof CV !== 'undefined' && CV.on;
  if (T.state === 'done' && T.res) { M.innerHTML = ordDoneHtml(T); return; }
  /* contexte : fiche, brouillon. Ce qu'on attend du doigt est écrit sur le graphique (cvHintTxt), le ticket ne change pas de taille. */
  const bub = [], PL = T.mode === 'plan', pk = k => T.pick === k;
  if (T.fid && !PL) bub.push(`<span class="or-bub fiche">${cvIc('doc')}Ta fiche ${esc(T.inst)}</span>`);
  if (!PL && T.from === 'free' && !ordDraftHas(T)) ordDraftAll().filter(d => ordUp(d.inst) !== ordUp(T.inst)).slice(0, 2).forEach(d => bub.push(`<span class="or-bub">Brouillon ${esc(d.inst)} gardé, ${esc(ordAgo(d.at))}<button type="button" data-or-draft="${esc(d.inst)}">Y aller</button></span>`));
  if (T.restored) bub.push(`<span class="or-bub">${T.from === 'prep' ? 'Brouillon' : `Ton brouillon ${esc(T.inst)},`} ${esc(ordAgo(T.restored))}<button type="button" data-or="draftclear">${T.from === 'prep' ? 'Reprendre la fiche' : 'Effacer'}</button></span>`);
  if (T.wait && !T.ln && T.pick === 'line') { /* l'appli attend le signal : d'abord la ligne, le reste s'affiche ensuite */
    M.innerHTML = `<div class="or-pickline">${cvIc('brk')}<b>Touche la ligne que le prix doit casser</b><small>Pas encore tracée ? Trace-la avec le crayon, elle sera prise.</small></div><div class="or-foot"><button type="button" class="or-soft" data-or="unpick">Entrer sans ligne</button></div>`; return;
  }
  /* instruments : seulement sans fiche et hors graphique (sur le graphique, le ticket suit l'instrument affiché) */
  let insts = [];
  if (!T.fid && !onChart) { try { insts = favList(); } catch { } insts = [...new Set([T.inst, ...insts].filter(Boolean))].slice(0, 6); }
  const instRow = insts.length > 1 ? `<div class="or-inst">${insts.map(x => `<button type="button" data-or-inst="${esc(x)}" class="${x === T.inst ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>` : '';
  const sideBtn = (d, lab) => `<button type="button" class="or-side ${d > 0 ? 'buy' : 'sell'}${T.side === d ? ' on' : ''}" data-or-side="${d}"><small>${cvIc2(d)}${lab}</small><b id="orQ${d > 0 ? 'A' : 'B'}">—</b></button>`;
  /* une valeur = une capsule : − valeur + */
  const cap = (id, ph, val, unit = '') => `<span class="or-cap"><button type="button" class="or-stp" data-stp="${id}" data-dir="-1" aria-label="${/lot|price|lkM/.test(id) ? 'Moins' : 'Plus près'}">−</button><input id="or_${id}" inputmode="decimal" autocomplete="off" value="${esc(ordInp(val))}" placeholder="${ph}"><span class="or-unit" id="orDet_${id}">${unit}</span><button type="button" class="or-stp" data-stp="${id}" data-dir="1" aria-label="${/lot|price|lkM/.test(id) ? 'Plus' : 'Plus loin'}">+</button></span>`;
  const steps = k => cap(k, k === 'sl' ? 'obligatoire' : k === 'tp' && !PL ? 'facultatif' : k === 'lot' ? 'lot' : 'prix', T[k]);
  /* viser : le doigt pose le niveau sur le graphique ; retoucher = annuler */
  const pin = k => `<button type="button" class="or-pin${pk(k) ? ' on' : ''}" data-or-pick="${k}" aria-label="${pk(k) ? 'Annuler' : 'Placer sur le graphique'}">${cvIc(pk(k) ? 'x' : 'aim')}</button>`;
  /* niveau accroché à une ligne : la ligne et son prix (qui bouge avec elle), plus de −/+ ; ✕ = la détacher */
  const linked = k => { const g = T.lk[k] && lkGeo(T.lk[k], T.inst); return g ? `<span class="or-lk"><i>${lnIc(g)}</i><span><b id="orLk_${k}">—</b><small id="orLkS_${k}">${esc(lkSub(T, k, g))}</small></span><button type="button" class="or-unlk" data-or-unlk="${k}" aria-label="Détacher de la ligne">${cvIc('x')}</button></span>${pin(k)}` : ''; };
  /* stop sur une ligne : la respiration derrière elle (−/+ en points), et ce que les mèches ont déjà fait. Juste après l'avoir posé, elle reste sous le doigt pendant que le graphique attend l'objectif. */
  const mgRow = () => T.lk.sl && !T.lk.sl.fix && lkGeo(T.lk.sl, T.inst) ? ed('sl', `<button type="button" class="or-mg" data-or="wick" id="orWick"><b>Respiration</b><small>derrière la ligne</small></button>${cap('lkM', '0', T.lk.sl.m > 0 ? String(T.lk.sl.m) : '', 'pts')}`) : '';
  /* LE TRADE SUR UNE LIGNE (24/12) : stop, entrée, objectif reliés comme sur la carte « En cours », puis le lot. Toucher une case ouvre SON réglage, un seul à la fois : le reste de l'écran reste au graphique. */
  const fo = ordFoc(T), noTp = T.exit.m !== 'tp', g0 = T.ln && (T.ln.geo || {});
  const cell = (k, lab) => `<button type="button" class="or-cell or-${k}${fo === k ? ' on' : ''}${pk(k) || (k === 'price' && T.pick === 'line') ? ' pick' : ''}" data-lv="${k}" data-or-foc="${k}" aria-expanded="${fo === k}">${k === 'lot' ? '' : '<i class="or-n"></i>'}<small class="or-cl">${lab}</small><b id="orV_${k}">—</b><small class="or-sub" id="orSub_${k}"></small></button>`;
  const trade = `<div class="or-trade${noTp ? ' run' : ''}${PL ? ' or3' : ''}" id="orTrade">${cell('sl', 'Stop')}${cell('price', 'Entrée<span id="orKind"></span>')}${cell('tp', noTp ? 'Sortie' : 'Objectif')}${PL ? '' : cell('lot', 'Lot')}<i class="or-now hide" id="orNow"></i></div>`;
  const ed = (k, body) => `<div class="or-row or-${k}${pk(k) ? ' pick' : ''}"><div class="or-in">${body}</div></div>`;
  const lv = (k, f) => ed(k, linked(k) || (T.ln ? cap(f, 'pts', T.ln[k === 'sl' ? 'slD' : 'tpD'], 'pts') : steps(k)) + pin(k));
  const plotLot = T.plan && ordNum(T.plan.lot) > 0 && Math.abs(ordNum(T.plan.lot) - ordNum(T.lot)) > 1e-9 ? `<button type="button" class="or-tiny" data-or="lotplan">fiche ${esc(ordLotTxt(ordNum(T.plan.lot)))}</button>` : '';
  const ex = T.exit, exBtn = (m, l) => `<button type="button" data-or-exit="${m}" class="${ex.m === m ? 'on' : ''}">${l}</button>`;
  const mini = (k, dir) => `<button type="button" class="or-mini" data-or-ex="${k}" data-dir="${dir}">${dir < 0 ? '−' : '+'}</button>`, val = (k, t) => `<span class="or-cap s">${mini(k, -1)}<b>${t}</b>${mini(k, 1)}</span>`;
  const who = ordRobotAlive() ? 'Posé par le robot, même appli fermée' : 'Posé par l’appli, tant qu’elle est ouverte';
  const exParams = ex.m === 'trail' ? `<div class="or-exp"><label>Suit à ${val('d', frR(ex.d))} du meilleur prix</label><small>${ex.d === 1 ? 'Suiveur cTrader dès l’entrée' : `Démarre à +${frR(ex.d - 1)}. ${who}`}</small></div>`
    : ex.m === 'betrail' ? `<div class="or-exp"><label>BE à ${val('be', '+' + frR(ex.be))}</label><label>Suiveur à ${val('at', '+' + frR(ex.at))}</label><small>${who}</small></div>` : '';
  const ln = T.ln || T.pick === 'line';
  /* le réglage ouvert : celui de la case touchée, jamais les autres */
  const E = (fo === 'tp' && T.mgNow ? mgRow() : '') + (fo === 'sl' ? lv('sl', 'lnSl') + mgRow()
    : fo === 'tp' ? (PL ? '' : `<div class="or-exit"><div class="or-seg sm">${exBtn('tp', 'Objectif fixe')}${exBtn('trail', 'Suiveur')}${exBtn('betrail', 'BE puis suiveur')}</div>${exParams}</div>`) + (noTp ? '' : lv('tp', 'lnTp')) + (PL || T.pick === 'tp' ? '' : hxHtml(T))
    : fo === 'price' ? (PL ? ed('price', linked('price') || steps('price') + pin('price')) : T.ln ? `${typeof lnTicketHtml === 'function' ? lnTicketHtml(T) : ''}${ed('price', `<span class="or-lk ent"><i>${lnIc(g0)}</i><span><b id="orLnPx">—</b><small>${esc(lnGn(g0))}<span id="orLnPass"></span></small></span></span>`)}`
      : `<div class="or-seg"><button type="button" data-or-type="mkt" class="${!ln && T.type === 'mkt' ? 'on' : ''}">Au marché</button><button type="button" data-or-type="px" class="${!ln && T.type === 'px' ? 'on' : ''}">À un prix</button><button type="button" data-or-type="ln" class="${ln ? 'on' : ''}">Sur une ligne</button></div>${!ln && T.type === 'px' ? ed('price', steps('price') + pin('price')) : !ln && T.plan && Number.isFinite(ordNum(T.plan.entry)) ? `<small class="or-mkn">Ta fiche prévoyait ${esc(pxTxt(T.plan.entry))}</small>` : ''}`)
    : fo === 'lot' && !PL ? ed('lot', `${steps('lot')}<button type="button" class="or-max" data-or="lotrisk" id="orLotRisk" aria-label="Lot au risque max"><small>max</small><b id="orLotMax">—</b></button>${plotLot}`) : '');
  const edit = E ? `<div class="or-edit or-e-${fo}">${E}</div>` : '';
  if (PL) { /* fiche : les mêmes trois niveaux, rien d'autre. Le lot suit le risque, la sortie est déjà choisie. */
    M.innerHTML = `${bub.length ? `<div class="or-bubs">${bub.join('')}</div>` : ''}${trade}${edit}<div class="or-foot"><div id="orSendBox"></div></div>`;
    ordCalc(); return;
  }
  M.innerHTML = `${bub.length ? `<div class="or-bubs">${bub.join('')}</div>` : ''}${instRow}
    <div class="or-sides${T.side ? ' set slim' : ''}">${sideBtn(-1, 'Vendre')}<div class="or-spread" id="orSpread"></div>${sideBtn(1, 'Acheter')}</div>
    ${trade}
    ${edit}
    ${T.specErr && !S ? `<div class="or-bubs"><span class="or-bub bad">${esc(T.specErr)}</span></div>` : ''}
    ${T.from === 'prep' && (T.state === 'err' || (CT && CT.ordPerm === 'ro')) ? '<button type="button" class="linkbtn or-manual" data-or="manual">Déjà passé dans cTrader ? Noter sans envoyer</button>' : ''}
    ${fo === 'tp' ? '' : duoHtml(T)}
    <div class="or-foot"><div class="or-warns" id="orWarn"></div><div id="orSendBox"></div></div>`;
  ordCalc();
}
/* la case ouverte : celle qui attend un toucher sur le graphique, sinon celle qu'il a ouverte */
const ordFoc = T => T.pick ? (T.pick === 'line' ? 'price' : T.pick) : T.foc || '';
/* ce qui manque, dans l'ordre : ton stop, puis ton objectif (facultatif). Le graphique attend le doigt, rien à chercher dans le ticket. */
function ordNextStep(T) {
  T.pick = ''; T.foc = ''; if (!T.side || T.ln || T.mode === 'plan' || typeof CV === 'undefined' || !CV.on) return;
  if (!Number.isFinite(ordNum(T.sl))) T.pick = T.foc = 'sl';
  else if (T.exit.m === 'tp' && !Number.isFinite(ordNum(T.tp))) T.pick = T.foc = 'tp';
}
function ordExitTxt(ex) { return ex.m === 'trail' ? `suiveur à ${frR(ex.d)}` : ex.m === 'betrail' ? `BE à +${frR(ex.be)}, suiveur à +${frR(ex.at)}` : 'TP fixe'; }
/* sens : triangle plein, toujours le même (cyan ▲ achat, violet ▼ vente, comme dans tes fiches) */
const cvIc2 = d => `<i class="or-tri ${d > 0 ? 'up' : 'dn'}"></i>`;

/* calculs affichés : rafraîchis à chaque prix et à chaque frappe, sans redessiner les champs */
function ordCalc() {
  if (!OR.sheet || OR.tab !== 'new' || !OT || OT.state === 'done') return;
  const T = OT, X = ordState(T), S = X.S, dg = X.dg;
  if (T.ln && !T.side && T.ln.auto !== false && X.ln && Number.isFinite(X.ln.L) && Number.isFinite(X.q.ask) && typeof lnAutoSide === 'function') { /* sens déduit dès le 1er prix reçu */
    lnAutoSide(T, X.ln.L, (X.q.ask + X.q.bid) / 2); ordRenderNew(); return;
  }
  if (T.typeAuto && S && Number.isFinite(X.q.ask)) { /* fiche : au marché si on est à ton entrée (≤ 0,15 R), sinon un ordre à ton prix */
    T.typeAuto = false;
    const e = ordNum(T.price), sl = ordNum(T.sl), R = Math.abs(e - sl), ref = T.side > 0 ? X.q.ask : X.q.bid;
    if (Number.isFinite(e) && R > 0 && Math.abs(ref - e) > 0.15 * R) { T.type = 'px'; ordRenderNew(); return; }
  }
  if (T.ln && T.ln.autoK && X.ln && Number.isFinite(X.ln.L) && Number.isFinite(X.q.ask) && T.side) { /* entrée de la fiche sur une ligne : au contact si le prix doit y revenir, au retour s'il doit d'abord la traverser. Jamais « Cassure » d'office (28/12) */
    T.ln.autoK = false; const k = ((X.q.ask + X.q.bid) / 2 > X.ln.L) === (T.side > 0) ? 'touch' : 'retest'; if (k !== T.ln.kind) { T.ln.kind = k; ordRenderNew(); return; }
  }
  const set = (id, h) => { const el = $(id); if (el && el.innerHTML !== h) el.innerHTML = h; };
  ['price', 'sl', 'tp'].forEach(k => { if (T.lk[k]) { set('orLk_' + k, ordFmt(ordNum(T[k]), dg)); const g = lkGeo(T.lk[k], T.inst); if (g) set('orLkS_' + k, esc(lkSub(T, k, g))); } });
  if ($('orWick')) { const w = lkWick(T), h = !w ? '<b>Respiration</b><small>derrière la ligne</small>' : w.v ? `<b>Respiration</b><small class="go">mèches ${esc(CV.ut)} : ${lkMTxt(w.v, dg)} pts</small>` : `<b>Respiration</b><small>aucune mèche dépassée</small>`; set('orWick', h); $('orWick').disabled = !(w && w.v); }
  set('orQA', ordFmt(X.q.ask, dg)); set('orQB', ordFmt(X.q.bid, dg));
  set('orSpread', Number.isFinite(X.q.ask) && Number.isFinite(X.q.bid) ? ordFmt(X.q.ask - X.q.bid, Math.min(dg, 1)) : '');
  set('orKind', T.ln ? '' : X.kind === 'limit' ? ' limite' : X.kind === 'stop' ? ' stop' : '');
  if (X.ln) { set('orLnPx', ordFmt(X.ln.L, dg)); if (typeof lnPassTxt === 'function') set('orLnPass', esc(lnPassTxt(T))); }
  const pts = v => Number.isFinite(v) ? ordFmt(v, v >= 10 ? 0 : Math.min(dg, 1)) + ' pts' : ''; /* distances lisibles : 24 pts, 3,5 pts */
  const px = v => Number.isFinite(v) ? pxTxt(+v.toFixed(dg)) : '—', lkI = k => { const g = T.lk[k] && !T.lk[k].fix && lkGeo(T.lk[k], T.inst); return g ? `<i class="or-li">${lnIc(g)}</i>` : ''; }, okS = Number.isFinite(X.dist) && X.d * (X.ref - X.sl) > 0, noTp = T.exit.m !== 'tp';
  set('orV_sl', lkI('sl') + px(X.sl)); set('orSub_sl', okS ? (Number.isFinite(X.risk) ? ordMoney(-X.risk) : pts(X.dist)) : Number.isFinite(X.sl) ? '' : 'obligatoire');
  if (T.ln) { set('orDet_lnSl', 'pts'); set('orDet_lnTp', Number.isFinite(X.rr) && X.rr > 0 && Number.isFinite(X.risk) ? `pts, ${ordMoney(X.risk * X.rr)}` : 'pts'); } else { set('orDet_sl', okS ? pts(X.dist) : ''); set('orDet_tp', Number.isFinite(X.rr) && X.rr > 0 && Number.isFinite(X.risk) ? ordMoney(X.risk * X.rr) : ''); }
  if (noTp) { set('orV_tp', T.exit.m === 'trail' ? 'Suiveur' : 'BE'); set('orSub_tp', T.exit.m === 'trail' ? `à ${frR(T.exit.d)}` : `+${frR(T.exit.be)}, puis suit`); }
  else { set('orV_tp', lkI('tp') + px(X.tp)); set('orSub_tp', Number.isFinite(X.rr) && X.rr > 0 ? `${frN(X.rr, 1).replace(',0', '')} R` : Number.isFinite(X.tp) || T.mode === 'plan' ? '' : 'facultatif'); }
  const away = X.d && Number.isFinite(X.ref) && Number.isFinite(X.q.ask) ? pts(Math.abs(X.ref - (X.d > 0 ? X.q.ask : X.q.bid))) : '';
  set('orV_price', lkI('price') + (X.mkt && !X.d ? '—' : px(X.ln ? X.ln.L : X.ref))); set('orSub_price', T.ln ? ({ touch: 'au contact', break: 'sur cassure', retest: 'au retour' })[T.ln.kind] : T.pick === 'line' ? 'sur une ligne' : X.mkt ? 'au marché' : away ? 'à ' + away : '');
  set('orDet_price', T.plan && Number.isFinite(ordNum(T.plan.entry)) ? `fiche ${px(ordNum(T.plan.entry))}` : '');
  set('orV_lot', X.lot > 0 ? ordLotTxt(X.lot).replace(/\s*lots?$/, '') : '—'); { const mx = X.pv && X.cap > 0 && X.dist > 0; set('orSub_lot', mx ? `max ${ordLotTxt(ordLotFor(X, X.cap)).replace(/\s*lots?$/, '')}` : ''); }
  const lr = $('orLotRisk'); if (lr) { const can = X.pv && X.cap > 0 && X.dist > 0; lr.disabled = !can; set('orLotMax', can ? ordLotTxt(ordLotFor(X, X.cap)) : '—'); lr.title = can ? 'Lot au risque max' : X.cap > 0 ? 'Place ton stop d’abord' : 'Risque max à régler (Réglages)'; }
  ordNowDot(X);
  /* avertissements : une ligne chacun, les plus graves d'abord ; aucun n'est caché */
  set('orWarn', X.warn.filter(w => !((T.pick || X.miss.length) && /^Pas d.objectif/.test(w.t))).sort((a, b) => (b.heavy ? 2 : b.info ? 0 : 1) - (a.heavy ? 2 : a.info ? 0 : 1)).map(w => `<div class="or-w${w.info ? ' info' : w.heavy ? ' heavy' : ''}">${cvIc(w.info ? 'wait' : 'warn')}<span>${esc(w.t)}</span>${w.act ? `<button type="button" data-or="${w.act}">${esc(w.al)}</button>` : ''}</div>`).join(''));
  ordSendBox(X);
  ordDraftTouch();
  ordChartDirty();
}
function ordLotFor(X, cap) { const S = X.S, st = ordLotStep(S), l = Math.floor(cap / (X.dist * X.pv) / st + 1e-9) * st; return Math.max(0, Math.min(ordLotMax(S), +l.toFixed(6))); }
/* le prix actuel glisse le long du rail, entre tes niveaux (seulement pour une entrée à venir) */
function ordNowDot(X) {
  const box = $('orTrade'), dot = $('orNow'); if (!box || !dot) return;
  const px = X.d > 0 ? X.q.ask : X.q.bid, L = [['tp', X.tp], ['price', X.ref], ['sl', X.sl]].map(([k, v]) => { const r = box.querySelector(`[data-lv="${k}"]`); return r && Number.isFinite(v) ? [X.d * v, r.offsetLeft + r.offsetWidth / 2] : null; }).filter(Boolean).sort((a, b) => a[0] - b[0]);
  const ok = !X.mkt && X.d && Number.isFinite(px) && L.length > 1 && L[0][1] < L[L.length - 1][1]; dot.classList.toggle('hide', !ok); if (!ok) return; /* achat ou vente : le stop est à gauche, l'objectif à droite */
  const q = X.d * px; let v; if (q <= L[0][0]) v = L[0][1] - 13; else if (q >= L[L.length - 1][0]) v = L[L.length - 1][1] + 13; else { const i = L.findIndex(l => q < l[0]), a = L[i - 1], b = L[i]; v = a[1] + (q - a[0]) / (b[0] - a[0] || 1) * (b[1] - a[1]); }
  dot.style.left = v.toFixed(1) + 'px';
}
function ordSendBox(X) {
  const box = $('orSendBox'); if (!box) return;
  const T = OT;
  /* appui en cours : le bouton ne bouge plus (sinon le doigt tient un bouton remplacé) ; un manque qui apparaît l'annule */
  if (OR.hold && box.contains(OR.hold.el)) { if (!X.miss.length) return; ordHoldCancel(); }
  const h = T.state === 'sending' ? '<div class="or-sending">Envoi à cTrader…</div>' : T.state === 'err' ? `<div class="or-err${CT.orLost ? ' wait' : ''}">${cvIc('warn')}<span>${esc(hmNb((T.errMsg || 'Refusé').replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '')))}</span></div>${ordHoldHtml(X)}` : ordHoldHtml(X);
  if (box.dataset.h !== h) { box.dataset.h = h; box.innerHTML = h; }
}
function ordHoldHtml(X) {
  if (OT.mode === 'plan') { const bad = X.miss.find(m => /mauvais côté/.test(m)), ok = !bad && X.d && Number.isFinite(X.ref) && Number.isFinite(X.sl);
    return `<button type="button" class="or-planok${bad ? ' bad' : ok ? ' ok ' + (X.d > 0 ? 'buy' : 'sell') : ''}" data-or="close"><b>${bad ? esc(bad) : ok ? `${cvIc2(X.d)}Garder dans ma fiche` : 'Fermer'}</b>${ok ? `<small>${X.d > 0 ? 'Achat' : 'Vente'}, stop à ${ordFmt(X.dist, X.dist >= 10 ? 0 : Math.min(X.dg, 1))} pts${Number.isFinite(X.rr) && X.rr > 0 ? `, vise ${frN(X.rr, 1).replace(',0', '')} R` : ''}</small>` : ''}</button>`; }
  const w = CT.orLost && !OR.fly ? ordLostWait(CT.orLost.at) : 0; if (w) return `<div class="or-sending">Je vérifie ton dernier envoi… ${w} s</div>`; /* il peut encore arriver : pas de bouton à toucher */
  if (X.miss.length) return `<button type="button" class="or-hold off" disabled><b>${esc(X.miss[0])}</b></button>`;
  if (OT.pick || (ordFoc(OT) && sfNext(OT))) return `<button type="button" class="or-next" data-or="next">${OT.pick === 'tp' && !Number.isFinite(X.tp) ? 'Continuer sans objectif' : 'Continuer'}</button>`; /* un réglage est ouvert : d'abord le finir */
  if (sfNext(OT)) return sfAskHtml(OT); /* sans fiche : trois touches d'abord (36-envie.js) */
  const RZ = rsTk(OT, X); if (RZ) return rsHoldHtml(OT, X, RZ); /* plus assez de place : en réserve d'abord, « quand même » reste possible (64) */
  const heavy = X.warn.some(w => w.heavy); /* hors de tes règles ou de ta fiche : appui long */
  const L = OT.ln, ms = heavy ? 2000 : 800, lab = L ? `Armer ${X.d > 0 ? 'l’achat' : 'la vente'} ${ordLotTxt(X.lot)} ${OT.inst} ${({ touch: 'au contact', break: 'sur cassure', retest: L.geo && L.geo.px ? 'à ton prix' : 'au retour' })[L.kind]}` : `${X.d > 0 ? 'Acheter' : 'Vendre'} ${ordLotTxt(X.lot)} ${OT.inst} ${X.kind === 'mkt' ? 'au marché' : `à ${ordFmt(X.price, X.dg)}`}`;
  const sub = [Number.isFinite(X.risk) ? `risque ${ordMoney(X.risk).replace('+', '')}` : '', OT.exit.m !== 'tp' ? ordExitTxt(OT.exit) : Number.isFinite(X.rr) ? `vise ${frN(X.rr, 1).replace(',0', '')} R` : ''].filter(Boolean).join(', ');
  return `${sfOn(OT) ? sfDoneHtml(OT) : ''}<button type="button" class="or-hold ${X.d > 0 ? 'buy' : 'sell'}${heavy ? ' heavy' : ''}" data-hold="send" data-ms="${ms}"><span class="or-hold-fill"></span><b>${cvIc2(X.d)}${esc(lab)}</b><small>${esc(sub ? sub[0].toUpperCase() + sub.slice(1) + '. ' : '')}${heavy ? 'Maintiens 2 s' : 'Maintiens'}</small></button>`;
}
/* un stop n'avance jamais en arrière : sur une oblique qui l'éloignerait, il reste où il est. Le dire, au lieu de « suit » (25/12, sa remarque) */
const lkSub = (T, k, g) => T.lk[k] && T.lk[k].fix ? 'fixe, le prix de ta fiche' : k === 'sl' && lkFixe(g, T.side) ? `${T.lk.sl.m > 0 ? `${lkMTxt(T.lk.sl.m, ordDg(T.spec))} pts derrière, fixe` : 'Fixe'} : ${g.nm || 'ton oblique'} ${g.ut || ''} ${T.side > 0 ? 'descend' : 'monte'}` : (k === 'sl' && T.lk.sl.m > 0 ? `${lkMTxt(T.lk.sl.m, ordDg(T.spec))} pts derrière ` : 'suit ') + (g.type === 'h' ? 'ton horizontale' : g.nm || 'ton oblique') + ' ' + (g.ut || '');
function ordDoneHtml(T) {
  const r = T.res, dg = ordDg(T.spec), pend = r.kind !== 'mkt';
  const who = `<div class="or-done-l">${cvIc2(r.d)}<b>${r.d > 0 ? 'Achat' : 'Vente'} ${ordLotTxt(r.lot)} ${esc(T.inst)}</b></div>`, act = `<div class="or-done-a"><button type="button" class="or-soft go" data-or-tab="pos">Voir en cours</button><button type="button" class="or-soft" data-or="close">Fermer</button></div></div>`;
  const facts = a => `<div class="or-facts">${a.filter(Boolean).map(([l, v, c]) => `<span class="${c || ''}"><small>${l}</small><b>${v}</b></span>`).join('')}</div>`;
  if (r.kind === 'res') return rsDoneHtml(T, who, facts, act);
  if (r.kind === 'line') return `<div class="or-done pend"><i class="or-done-ic">${cvIc('wait')}</i><h3>Elle attend ${r.ln.geo.px ? 'ton prix' : 'ta ligne'}</h3>${who}
    ${facts([['entre', ({ touch: 'au contact', break: 'sur cassure', retest: 'au retour' })[r.ln.kind]], [r.ln.kind === 'touch' ? 'passage' : 'clôture', r.ln.kind === 'touch' ? (r.ln.minN ? r.ln.minN + 'ᵉ' : 'prochain') : r.ln.ut], ['valable', (h => (LN_EXP.find(e => e[0] === h) || [0, h + ' h'])[1])(Math.round((r.ln.exp - Date.now()) / 36e5))]])}
    <p>${ordRobotAlive() && lnRobOk(r.ln) ? 'Le robot surveille, même appli fermée.' : 'L’appli surveille tant qu’elle est ouverte.'}${r.fiche ? ' Ta fiche passera en exécutée au déclenchement.' : ''}</p>${act}`;
  const fiche = r.fiche ? (pend ? 'Ta fiche passera en exécutée au déclenchement.' : 'Ta fiche est exécutée et reliée.') : !T.fid ? (pend ? 'Sans fiche : elle comptera non préparée.' : 'Comptée non préparée, visible sur l’Accueil et le Journal.') : '';
  return `<div class="or-done ${pend ? 'pend' : 'ok'}"><i class="or-done-ic">${cvIc(pend ? 'wait' : 'ok')}</i><h3>${pend ? 'Elle attend son prix' : 'Position ouverte'}</h3>${who}
    ${facts([['stop', ordFmt(r.sl, dg), 'sl'], [pend ? 'attend' : 'entrée', ordFmt(r.price, dg), 'e'], Number.isFinite(r.tp) ? ['objectif', ordFmt(r.tp, dg), 'tp'] : ['sortie', esc(ordExitTxt(T.exit)), 'tp']])}
    ${r.note ? `<p class="warn">${esc(r.note)}</p>` : ''}${fiche ? `<p>${fiche}</p>` : ''}${act}`;
}

/* ---------- gestes du ticket ---------- */
function ordInput(e) {
  const i = e.target; if (i.dataset.trD && OR.trp) { OR.trp.D = i.value; OR.trp.D0 = ''; trCalc(); return; }
  if (!OT) return;
  const k = (i.id || '').replace(/^or_/, '');
  if (['price', 'sl', 'tp', 'lot'].includes(k)) { OT[k] = i.value; if (OT.state === 'err') OT.state = ''; ordPlanSide(); ordCalc(); return; }
  if (k === 'lkM') { lkSetM(OT, ordNum(i.value)); ordCalc(); return; }
  if ((k === 'lnSl' || k === 'lnTp') && OT.ln) { OT.ln[k === 'lnSl' ? 'slD' : 'tpD'] = i.value; ordCalc(); return; }
  if (i.dataset.orEd) { OR.edit[i.dataset.orEd] = i.value; ordEditCalc(); }
}
const ordInp = v => String(v ?? '').replace('.', ',');
function ordSetField(k, v) { if (!OT) return; if (OT.lk && OT.lk[k]) lkOff(OT, k); v = ordInp(v); OT[k] = v; const i = $('or_' + k); if (i) i.value = v; if (OT.state === 'err') OT.state = ''; ordPlanSide(); ordCalc(); }
/* fiche : le sens suit toujours le stop (sous l'entrée = achat, au-dessus = vente) */
function ordPlanSide() { const T = OT; if (!T || T.mode !== 'plan') return; const e = ordNum(T.price), s = ordNum(T.sl); if (Number.isFinite(e) && Number.isFinite(s) && e !== s) T.side = s < e ? 1 : -1; }
/* stop et objectif : « + » = plus loin de l'entrée, « − » = plus près, à l'achat comme à la vente (comme en points sur une ligne) ; le prix, lui, monte ou descend selon le sens */
const ordAway = (k, d) => !d ? 1 : k === 'sl' ? -d : k === 'tp' ? d : 1;
function ordStepField(k, dir) {
  const T = OT, S = T && T.spec; if (!S) return;
  const dg = ordDg(S), X = ordState(T);
  if (k === 'lot') { const st = ordLotStep(S), l = Math.max(0, (ordNum(T.lot) || 0) + dir * st); ordSetField('lot', String(+(Math.round(l / st) * st).toFixed(6))); return; }
  if (k === 'lkM') { if (!T.lk.sl) return; const st = ordStep(S, X.ref), v = Math.max(0, +((Number(T.lk.sl.m) || 0) + dir * st).toFixed(6)); lkSetM(T, v); const i = $('or_lkM'); if (i) i.value = v ? ordInp(String(v)) : ''; ordPlanSide(); ordCalc(); return; }
  if (k === 'lnSl' || k === 'lnTp') { /* ligne : stop et objectif en points, indépendants */
    const f = k === 'lnSl' ? 'slD' : 'tpD', st = ordStep(S, X.ref), v = Math.max(st, +(((ordNum(T.ln[f]) || 0) + dir * st)).toFixed(6));
    T.ln[f] = ordInp(String(v)); const i = $('or_' + k); if (i) i.value = T.ln[f]; ordCalc(); return;
  }
  let base = ordNum(T[k]);
  const ref = Number.isFinite(X.ref) ? X.ref : X.d > 0 ? X.q.ask : X.q.bid;
  const st = ordStep(S, Number.isFinite(base) ? base : ref);
  const lvl = k === 'sl' || k === 'tp', aw = ordAway(k, X.d);
  if (!Number.isFinite(base)) { if (!Number.isFinite(ref)) return; ordSetField(k, ordRaw(ref + (lvl ? ordAway(k, X.d || 1) : dir) * st * 10, dg)); return; } /* premier toucher : 10 pas du prix, du bon côté */
  const v = base + dir * aw * st;
  if (lvl && X.d && dir < 0 && Number.isFinite(ref) && aw * (base - ref) > 0 && aw * (v - ref) <= 0) { ordVib(20); return; } /* « plus près » s'arrête à l'entrée, il ne la traverse pas */
  ordSetField(k, ordRaw(v, dg));
}
let ordRep = null;
function ordHoldStart(e) {
  const s = e.target.closest('.or-stp,.or-mini');
  if (s) { /* −/+ : un toucher = un pas ; maintenu = ça défile de plus en plus vite */
    if (s.dataset.orEx) return; /* réglages de sortie : simple toucher (click) */
    const run = () => s.dataset.trStp ? trStep(+s.dataset.dir) : s.dataset.stp ? ordStepField(s.dataset.stp, +s.dataset.dir) : ordEditStep(s.dataset.edStp, +s.dataset.dir);
    e.preventDefault(); run(); ordVib(5);
    let n = 0; clearTimeout(ordRep); const loop = () => { run(); n++; ordRep = setTimeout(loop, n > 12 ? 40 : n > 5 ? 80 : 140); }; ordRep = setTimeout(loop, 420);
    return;
  }
  const h = e.target.closest('.or-hold:not(.off)'); if (!h || OR.hold) return;
  e.preventDefault();
  const ms = Number(h.dataset.ms) || 800;
  h.style.setProperty('--hold', ms + 'ms'); h.classList.add('holding'); ordVib(8);
  OR.hold = { el: h, id: e.pointerId, t: setTimeout(() => { const H = OR.hold; OR.hold = null; if (!H || !h.isConnected) return; h.classList.remove('holding'); h.classList.add('fired'); ordVib([20, 40, 20]); ordHoldFire(h); ordAfterHold(); }, ms) };
}
function ordHoldCancel(msg) {
  const H = OR.hold; if (!H) return;
  clearTimeout(H.t); OR.hold = null; H.el.classList.remove('holding');
  const s = H.el.querySelector('small'); if (msg && s) { const o = s.textContent; s.textContent = msg; setTimeout(() => { if (s.isConnected) s.textContent = o; }, 1600); }
  ordAfterHold();
}
function ordAfterHold() { if (OR.homeDirty) { OR.homeDirty = false; renderAll(); } if (OR.posDirty) { OR.posDirty = false; ordRenderPos(); } }
/* relâché n'importe où (même hors du bouton) : l'appui s'arrête là, rien ne part */
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { clearTimeout(ordRep); ordRep = null; if (OR.hold) ordHoldCancel('Maintiens jusqu’au bout du remplissage'); }, true));
function ordHoldFire(h) {
  const a = h.dataset.hold;
  if (a === 'send') return ordSend(h);
  if (a === 'scgo') return scGo(h);
  if (a === 'reserve') return rsPut();
  if (a === 'rsoff') return rsOff(h.dataset.rid);
  if (a === 'pclose' || a === 'phalf') return ordClosePos(h.dataset.pos, a === 'phalf');
  if (a === 'ocancel') return ordCancel(h.dataset.ord);
  if (a === 'lnoff') { const p = lnDisarm(h.dataset.sid).catch(e => toast('Pas désarmée : ' + ordHuman(e), true)).then(() => ordRenderPos()); ordRenderPos(); return p; } /* « Je la retire… » s'affiche tout de suite */
  if (a === 'edapply') return ordEditApply(h);
  if (a === 'trgo') return trApply();
  if (a === 'zr') return zrGo();
}
async function ordClick(e) {
  const b = e.target.closest('button,[data-or]'); if (!b || Date.now() - (OR.tapAt || 0) < 450) return;
  const T = OT;
  if (b.dataset.sf) { sfClick(b); return; }
  if (T && typeof lnClick === 'function' && lnClick(b)) return;
  if (b.dataset.orTab) { OR.tab = b.dataset.orTab; OR.edit = null; OR.trp = null; if (T && T.state === 'done' && OR.tab === 'new') OT = ordNewTicket({ inst: T.inst }); ordRender(); if (OR.tab === 'new' && OT && !OT.spec) ordLoadSpec(); return; }
  const a = b.dataset.or;
  if (a === 'close') return ordClose();
  if (a === 'retry') { OR.retry = 0; OR.err = ''; ordConnect(); ordRender(); return; }
  if (a === 'compact') { if (T) T.compact = !T.compact; $('orPanel').classList.toggle('compact', !!(T && T.compact)); return; }
  if (a === 'draftclear') {
    if (T.from === 'prep') { ordDraftClear('prep'); ordFromPrep({ lot: T.plan && T.plan.lot, noDraft: true }); toast('↺ Ticket remis aux valeurs de ta fiche.'); }
    else { ordDraftClear(ordSlot(T)); OT = ordNewTicket({ inst: T.inst }); ordRender(); ordLoadSpec(); toast('🗑 Brouillon effacé.'); }
    ordChartDirty(); return;
  }
  if (a === 'next') { T.pick = ''; T.foc = ''; ordVib(8); ordRenderNew(); ordChartDirty(); return; }
  if (a === 'wick') { const w = lkWick(T); if (!w || !w.v) return; lkSetM(T, w.v); ordVib(12); ordRenderNew(); ordChartDirty(); toast(`Respiration ${lkMTxt(w.v, ordDg(T.spec))} pts : au-delà de la plus longue mèche sur ${w.n} passages en ${CV.ut}.`); return; }
  if (a === 'unpick') { T.pick = ''; ordRender(); ordChartDirty(); return; }
  if (a === 'prep') { msgOut('noprep', true); ordToPrep(); return; }
  if (a === 'fit') { const w = ordState(T).warn.find(x => x.act === 'fit'); if (!w) return; ordSetField('lot', String(w.lot)); ordVib(12); return; } /* le plus gros lot qui tient avant la ligne d'arrêt */
  if (a === 'lotrisk') { const X = ordState(T); if (X.pv && X.cap > 0 && X.dist > 0) { const l = ordLotFor(X, X.cap); if (!(l >= ordLotMin(X.S))) { toast(`Même le lot minimum (${ordLotTxt(ordLotMin(X.S))}) dépasse ton risque max avec ce stop : rapproche le stop ou renonce.`, true); return; } ordSetField('lot', String(l)); ordVib(6); } return; }
  if (a === 'lotplan' && T.plan) { ordSetField('lot', String(ordNum(T.plan.lot))); return; }
  if (a === 'manual') { ordDraftClear('prep'); ordClose(); await saveTrade({ executed: { entry: ($('tGoEntry').value.trim() || $('tEntryPlan').value.trim()), lot: ($('tGoLot').value.trim() || $('tLotPlan').value.trim()) } }); return; }
  if (b.dataset.orDraft) { const i = b.dataset.orDraft; ordVib(8); if (CV.on && CV.inst !== i) { cvSet(i, CV.ut); return; } if (ordDraftGet(i)) { OT = ordDraftOpen(i); ordRender(); ordLoadSpec(); } return; } /* graphique ouvert : il change d'instrument et le ticket le suit */
  if (b.dataset.orInst && !T.fid) { if (b.dataset.orInst === T.inst) return; ordDraftFlush(); OT = ordDraftGet(b.dataset.orInst) ? ordDraftOpen(b.dataset.orInst) : ordNewTicket({ inst: b.dataset.orInst, side: T.side, type: T.type === 'px' ? 'mkt' : T.type, exit: T.exit }); ordRender(); ordLoadSpec(); if (CV.on && CV.inst !== OT.inst) cvSet(OT.inst, CV.ut); return; }
  if (b.dataset.orSide) { T.side = +b.dataset.orSide; if (T.ln) T.ln.auto = false; T.state = ''; ordVib(10); if (!T.ln) ordNextStep(T); ordRenderNew(); ordChartDirty(); return; }
  if (b.dataset.orFoc) { T.mgNow = false; /* une case touchée s'ouvre, retouchée elle se ferme ; un niveau encore vide se pose tout de suite sur le graphique */
    const k = b.dataset.orFoc, was = ordFoc(T) === k; T.pick = ''; T.foc = was ? '' : k;
    if (!was && (k === 'sl' || k === 'tp') && !T.ln && T.side && (k === 'sl' || T.exit.m === 'tp') && !Number.isFinite(ordNum(T[k])) && typeof CV !== 'undefined' && CV.on) T.pick = k;
    ordVib(6); ordRenderNew(); ordChartDirty(); return;
  }
  if (b.dataset.orType === 'ln') { /* entrée sur une ligne : le trait sélectionné, sinon on en touche un sur le graphique */
    const d0 = typeof CV !== 'undefined' && CV.on && CV.sel && cvDrList().find(x => x.id === CV.sel), sel = d0 && cvLineOf(d0, CV.selEdge);
    if (sel) lnBind(T, sel); else ordPickStart('line');
    return;
  }
  if (b.dataset.orType) { T.foc = 'price'; if (T.pick === 'line') { T.pick = ''; ordChartDirty(); } if (T.ln) T.ln = null; T.type = b.dataset.orType; T.typeAuto = false; if (T.type === 'px' && !T.price && T.spec) { const q = ordQuote(T.spec.id), r = T.side > 0 ? q.ask : q.bid; if (Number.isFinite(r)) T.price = ordRaw(r, ordDg(T.spec)); } ordRenderNew(); return; }
  if (b.dataset.orExit) { T.exit = { ...T.exit, m: b.dataset.orExit }; if (T.exit.m === 'tp' && !T.tp && T.plan && T.plan.tp) T.tp = T.plan.tp; ordVib(6); ordRenderNew(); return; }
  if (b.dataset.orEx) { const k = b.dataset.orEx, dir = +b.dataset.dir, x = { ...T.exit }; x[k] = Math.max(k === 'd' ? 1 : 0.5, Math.min(6, +(x[k] + dir * 0.5).toFixed(1))); if (x.at <= x.be) x.at = x.be + 0.5; T.exit = x; ordRenderNew(); return; }
  if (b.dataset.orPick) { ordPickStart(b.dataset.orPick); return; }
  if (b.dataset.orUnlk) { lkOff(T, b.dataset.orUnlk); ordVib(8); ordRenderNew(); toast('Détaché de la ligne : le prix reste où il est.'); return; }
  /* onglet En cours */
  if (b.dataset.trSet) { ordVib(6); trSet(b.dataset.trSet); return; }
  if (b.dataset.trWhen) { ordVib(6); trWhen(b.dataset.trWhen); return; }
  if (b.dataset.pAct) return ordPosAct(b.dataset.pAct, b.dataset.pos, b);
}

/* ---------- envoi ---------- */
/* ENVOI SANS RÉPONSE (`CT.orLost` = { c : commentaire, at, symId, inst, d, lot, fid, slot }), gardé même appli fermée.
   · Noté AVANT de partir, effacé par la réponse (29/12) : appli fermée ou rechargée pendant « Envoi… » = la trace reste. Avant, le ticket revenait comme si rien n'était parti, et le renvoyer ouvrait une 2ᵉ position.
   · Avant tout nouvel envoi, et tout seul dès que la connexion revient, on demande à cTrader s'il était passé. Injoignable = rien ne part.
   · Rien trouvé avant `LOST_MS` : le premier envoi peut encore arriver en retard (cTrader ferme de son côté une connexion muette au bout de 30 s). On attend, on ne renvoie pas. Vaut aussi pour les lignes, la réserve et les plans du robot. */
const LOST_MS = 45e3, ordLostWait = at => Math.max(0, Math.ceil((Number(at) + LOST_MS - Date.now()) / 1000));
async function ordLostFind(W) {
  const cid = (/^TP-app (\S+)/.exec(W.c) || [])[1] || '', has = x => ordCmt(x) === W.c || (cid && ordCid(x) === cid), po = Object.values(OR.pos).find(has), o = po ? null : Object.values(OR.ord).find(has);
  if (po) try { await ordKnown(po.positionId); } catch { } /* son vrai stop, pour le dire */
  if (po || o) return { was: po ? 'pos' : 'ord', po: po && (OR.pos[String(po.positionId)] || po), o, cid };
  return { was: await lnDealOf({ symId: W.symId, lot: W.lot, side: W.d, armT: W.at, orderId: '', cid }, W.at) ? 'closed' : '', cid }; /* `cid` : sans lui (avant le 29/12), une position déjà refermée n'était pas reconnue, et l'ordre repartait */
}
/* retrouvé : le ticket le dit, sa fiche est reliée, son brouillon s'en va */
async function ordLostTell(W, F) {
  const { was, po, o, cid } = F, T = OT, S = OR.spec[W.symId] || {}, same = T && T.inst === W.inst && T.side === W.d; if (was !== 'closed' && same) { T.state = 'sending'; ordCalc(); } /* plus de bouton d'envoi tant que ce n'est pas dit */
  await ctSave({ orLost: null }).catch(() => { });
  if (was !== 'closed' && same) { const x = po || o; T.res = { kind: po ? 'mkt' : 'limit', d: W.d, lot: Number(x.tradeData.volume) / (S.lotSize || 100), price: Number(x.price || x.limitPrice || x.stopPrice), sl: Number(x.stopLoss), tp: Number(x.takeProfit) > 0 ? Number(x.takeProfit) : NaN, posId: po ? String(po.positionId) : '', orderId: o ? String(o.orderId) : '', note: 'Il était bien passé avant la coupure. Rien n’a été renvoyé.', fiche: false };
    if (T.from === 'prep' && W.fid && W.fid === T.fid) { /* même fiche : elle est reliée maintenant, comme après un envoi normal */
      const r = T.res, X = { kind: o && ordIsStop(o) ? 'stop' : 'limit', price: r.price, lot: r.lot, sl: r.sl, tp: r.tp, dg: ordDg(S) };
      try { if (!po) await ordFichePending(T, X, o, cid); else if (!ctLinkedIds().has(r.posId)) await ordFicheExecuted(T, X, { posId: r.posId, entry: r.price, lots: r.lot, sl: r.sl, tp: r.tp, symId: W.symId, sym: S.name, openTs: Number(po.tradeData.openTimestamp) || W.at, cid }); r.fiche = true; } catch (e) { r.note += ' Fiche pas encore reliée : ' + e.message; }
    } else if (T.fid && T.fid !== '__new' && W.fid === T.fid) { const r = T.res, X = { kind: o && ordIsStop(o) ? 'stop' : 'limit', d: W.d, price: r.price, dg: ordDg(S) }; try { await ordFichePatchPending(T.fid, X, o || {}, cid, r.posId); r.fiche = true; } catch { } }
    T.state = 'done'; ordDraftClear(ordSlot(T)); ordRenderNew(); }
  else { if (W.slot && !same) ordDraftClear(W.slot); if (T && T.state === 'err') { T.errMsg = was === 'closed' ? `Ton ordre ${W.inst} d’avant la coupure était passé, et il est déjà fermé. Rien n’a été renvoyé.` : `Ton ordre ${W.inst} d’avant la coupure était bien passé : il est dans « En cours ». Celui-ci n’est pas parti.`; ordCalc(); } }
  ordVib([30, 50, 30]); toast(was === 'closed' ? `Ton ordre ${W.inst} d’avant la coupure était passé, et il est déjà fermé.` : `Ton ordre ${W.inst} d’avant la coupure était bien passé. Rien n’a été renvoyé.`); if (typeof ctSyncNow === 'function') setTimeout(() => ctSyncNow(false), 2500);
}
/* juste avant un nouvel envoi. '' = la voie est libre ; sinon rien ne part, et le ticket dit pourquoi */
async function ordLostCheck() {
  const W = CT.orLost; if (!W) return ''; if (Date.now() - W.at > 864e5) { await ctSave({ orLost: null }); return ''; }
  await ordC(); await ordReconcile(); const F = await ordLostFind(W);
  if (F.was) { if (OT) OT.state = 'err'; await ordLostTell(W, F); return F.was; }
  const n = ordLostWait(W.at); if (!n) { await ctSave({ orLost: null }); return ''; }
  if (OT) { OT.state = 'err'; OT.errMsg = ordLostTxt(n); ordCalc(); } ordVib([60, 40, 60]); toast('Rien n’est renvoyé pour l’instant : ton envoi d’avant peut encore arriver.', true); return 'wait';
}
/* la même porte pour le ticket, la ligne et la réserve. vrai = la voie est libre (et le prix du moment est relu après) */
async function ordLostGate(T) {
  T.state = 'sending'; T.errMsg = ''; ordCalc();
  try { if (await ordLostCheck()) return false; }
  catch { T.state = 'err'; T.errMsg = 'Ton ordre précédent est resté sans réponse et cTrader est injoignable. Rien ne part tant que je ne sais pas s’il est passé.'; ordCalc(); toast(T.errMsg, true); return false; }
  T.state = ''; if (OT !== T) return false; ordCalc(); return true;
}
const ordLostTxt = n => `Ton envoi d’avant est resté sans réponse et peut encore arriver. Je surveille : dans ${n} s, tu sauras s’il faut le renvoyer.`;
/* tout seul : trouvé = dit tout de suite ; toujours rien après `LOST_MS` = il n'est jamais arrivé, le ticket est libre et la réserve reprend */
async function ordLostAuto() {
  const W = CT && CT.orLost; if (W && OT && OR.sheet && !OR.hold && OT.state !== 'sending') ordCalc(); /* le compte à rebours */
  if (!W || OR.lostBusy || OR.fly || !ordOn() || document.hidden || OR.hold || (OT && OT.state === 'sending') || Date.now() < (OR.lostN || 0)) return;
  if (!OR.c || OR.rec !== OR.gen) { ordEnsure(); return; }
  OR.lostBusy = true;
  try {
    const cid = (/^TP-app (\S+)/.exec(W.c) || [])[1], seen = [...Object.values(OR.pos), ...Object.values(OR.ord)].some(x => cid && ordCid(x) === cid); if (!seen && ordLostWait(W.at)) return;
    if (!seen) await ordReconcile(); const F = await ordLostFind(W); if (CT.orLost !== W || OR.fly || OR.hold || (OT && OT.state === 'sending')) return; /* un geste entre-temps : il s'en occupe */
    if (F.was) return await ordLostTell(W, F);
    await ctSave({ orLost: null }); const T = OT, txt = `Ton dernier envoi ${W.inst} n’était pas arrivé chez cTrader. Rien n’est parti.`; if (T && T.state === 'err' && T.inst === W.inst && T.side === W.d) { T.errMsg = txt + ' Tu peux le renvoyer.'; ordCalc(); } toast(txt);
  } catch { OR.lostN = Date.now() + 15e3; } finally { OR.lostBusy = false; } /* cTrader n'a pas répondu : on ne le harcèle pas */
}
setInterval(() => { ordLostAuto(); }, 1000);
/* le bouton ne se redessine pas sous le doigt : ce qui est devenu « hors de tes règles » PENDANT l'appui se voit ici. Avant (29/12), l'ordre partait avec 0,8 s au lieu de 2 s. */
function ordHeld(h, T, X) {
  if (!h || !h.dataset || T.scalp) return ''; /* scalp : hors règles = refusé, `scLast` vient de le revoir */ const w = Number(h.dataset.ms) < 2000 && X.warn.find(x => x.heavy); if (w) return w.t;
  return !h.classList.contains('rs-f') && !sfNext(T) && rsTk(T, X) ? 'Il n’y a plus la place sous ta ligne d’arrêt' : '';
}
async function ordSend(h) {
  const T = OT; if (!T || ['sending', 'done'].includes(T.state)) return; /* « fait » : retrouvé tout seul pendant que ton doigt était sur le bouton */
  if (CT.orLost && !await ordLostGate(T)) return; /* rien d'attendu sans raison : entre l'appui et « Envoi… », un 2ᵉ appui ne passe pas */
  if (T.scalp && !scLast(T)) return; /* scalp : prix du moment, cohérence et place revus ici (85) */
  const X = ordState(T); if (X.miss.length) { toast(X.miss[0], true); return; }
  { const w = ordHeld(h, T, X); if (w) { ordCalc(); ordVib([60, 40, 60]); toast(`${w}. Rien n’est parti : regarde, puis maintiens à nouveau.`, true); return; } }
  if (sfNext(T)) { toast(SF_Q[sfNext(T)], true); return; }
  const sf = sfPack(T), ag = agSnap(T.t0); if (sf) msgOut('noprep', false);
  if (T.ln) { T.ag = ag; T.state = 'sending'; ordCalc(); try { await lnArm(T, X); } catch (e) { T.state = 'err'; T.errMsg = ordHuman(e); ordCalc(); toast(T.errMsg, true); } return; } /* sur ligne : on arme, l'ordre part quand la ligne le dit */
  T.state = 'sending'; T.errMsg = ''; ordCalc();
  const fits = !X.mkt && rsFits(T, X), S = X.S, dg = X.dg, acc = Number(CT.acc), vol = ordVol(X.lot, S), d = X.d;
  const fol = lkFol(T.lk, T.exit, X.dist), cid = fol ? 'q' + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6) : 'tp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), /* court si une ligne est à suivre : sa marque pour le robot tient en 100 caractères */ comment = 'TP-app ' + cid + ordExitTok(T.exit, Math.abs((X.mkt ? X.ref : X.price) - X.sl)); /* le robot lit le plan de sortie */
  const fin = X.mkt ? null : lkFin(T.lk, T.inst, T.exit), trailOpen = T.exit.m === 'trail' && T.exit.d === 1; /* suiveur 1 R : natif cTrader dès l'entrée */
  const req = { ctidTraderAccountId: acc, symbolId: S.id, tradeSide: d > 0 ? 1 : 2, volume: vol, label: 'Trading-pilotage', comment, clientOrderId: cid };
  if (X.mkt) {
    req.orderType = 1;
    const unit = 10 ** (5 - dg), rel = v => Math.max(unit, Math.round(Math.abs(X.ref - v) * 1e5 / unit) * unit);
    req.relativeStopLoss = rel(X.sl);
    if (Number.isFinite(X.tp) && T.exit.m === 'tp') req.relativeTakeProfit = rel(X.tp);
  } else {
    if (X.kind === 'limit') { req.orderType = 2; req.limitPrice = ordRound(X.price, dg); } else Object.assign(req, ordStopReq(S, ordRound(X.price, dg), X.sl));
    req.stopLoss = ordRound(X.sl, dg);
    if (Number.isFinite(X.tp) && T.exit.m === 'tp') req.takeProfit = ordRound(X.tp, dg);
    if (fin) { req.timeInForce = 1; req.expirationTimestamp = Math.round(fin.t); } /* son biseau finit là : cTrader retire l'ordre lui-même, même appli et robot fermés */
  }
  if (trailOpen) req.trailingStopLoss = true; let sentAt = 0; const lost = () => ({ orLost: { c: comment, at: sentAt, symId: S.id, inst: T.inst, d, lot: X.lot, fid: T.fid || '', slot: ordSlot(T) } }), clear = () => ctSave({ orLost: null }).catch(() => { });
  /* trace écrite AVANT l'envoi : si la réponse se perd, la prochaine synchro sait que cet ordre vient de toi */
  const keepS = Object.fromEntries(Object.entries(CT.orSent || {}).filter(([, v]) => Date.now() - toTs(v.at) < 30 * 864e5));
  await ctSave({ orSent: { ...keepS, [cid]: { at: new Date().toISOString(), fid: T.fid || '', inst: T.inst, d, lot: X.lot, sl: X.sl, tp: X.tp, ...(X.mkt ? {} : { px: ordRound(X.price, dg) }), exit: T.exit, kind: X.kind, fol, ...(fin ? { fin: fin.nm } : {}), ag, ...(sf ? { sf } : {}), ...(T.scalp ? { sc: T.scalp } : {}) } } }).catch(() => { });
  try {
    if (!X.mkt) await duoSave(T, 'c:' + cid); await hxSave(T, 'c:' + cid);
    if (!X.mkt && ordRobotCut()) await Promise.race([arMark(S), new Promise(r => setTimeout(r, 3000))]).catch(() => { }); /* ordre qui va attendre : le robot connaît d'abord ta ligne d'arrêt */
    const c = await ordC(); await c.fresh(); /* la connexion répond-elle encore ? sinon rien ne part */
    const fillW = X.mkt ? ordWait((ty, P) => (ty === 'filled' || ty === 'partial') && P.order && (P.order.clientOrderId === cid || P.position?.tradeData?.comment === comment), 20000, { cid }) : null;
    if (fillW) fillW.catch(() => { });
    let r0; sentAt = Date.now(); OR.fly = true; await ctSave(lost()).catch(() => { }); /* noté AVANT de partir : appli fermée au milieu = on saura le retrouver */
    try { r0 = await c.send(OR_PT.NEW, req, 20000); }
    catch (e) { if (!e.lost) throw e; r0 = await ordRecover(c, comment); if (!r0) { e.timeout = true; throw e; } } /* réseau coupé pendant l'envoi : on relit cTrader avant de dire quoi que ce soit */
    ordExec(r0); /* la 1re réponse (acceptée, parfois déjà remplie) passe par le même chemin que les événements */
    if (X.mkt) {
      let P = OR_EX[r0.executionType] === 'filled' ? r0 : null;
      if (!P) { try { P = await fillW; } catch (e) { if (!e.timeout) throw e; P = await ordFindByComment(comment); if (!P) throw e; } }
      await ordAfterFill(T, X, P, cid); await clear(); folSoon(); gfSettle(T).catch(() => { });
    } else {
      const o = r0.order || {}; if (!r0.order && r0.position) { await ordFilledLate(T, X, r0.position, cid); await clear(); if (CT.ordPerm !== 'ok') ctSave({ ordPerm: 'ok' }).catch(() => { }); return; }
      T.res = { kind: X.kind, d, lot: X.lot, price: X.price, sl: X.sl, tp: T.exit.m === 'tp' ? X.tp : NaN, orderId: String(o.orderId || ''), fiche: false };
      if (T.from === 'prep' && T.fid) { await ordFichePending(T, X, o, cid); T.res.fiche = true; }
      else if (T.fid && T.fid !== '__new') await ordFichePatchPending(T.fid, X, o, cid);
      if (fits) await rsTrack(T, X, { cid, fid: (trades.find(t => t.ctOrd && t.ctOrd.cid === cid) || {}).id || '' }).catch(() => { });
      ordPilotPrepare(cid, T, X, null); await gfSettle(T).catch(() => { });
      T.state = 'done'; ordDraftClear(ordSlot(T)); await clear(); ordRenderNew(); toast('Ordre posé chez cTrader : il attend son prix.'); folSoon(); gfSoon(); daRearmed(T);
    }
    if (CT.ordPerm !== 'ok') ctSave({ ordPerm: 'ok' }).catch(() => { });
  } catch (e) {
    T.state = 'err'; const no = !!e.no && !e.timeout && !e.lost; if (sentAt) { if (no) await clear(); else await ctSave(lost()).catch(() => { }); } /* refus net de cTrader = rien n'est passé. Tout le reste, même une erreur à nous après l'envoi : on vérifiera */
    if (req.orderType === 6 && !e.timeout && !e.lost && ordNoSlim(e)) { await ctSave({ noSlim: Date.now() }).catch(() => { }); T.errMsg = 'cTrader refuse la limite d’écart ici. Rien n’est parti. Regarde l’avertissement, puis maintiens à nouveau : un ordre simple partira.'; ordVib([60, 40, 60]); ordCalc(); toast(T.errMsg, true); return; }
    T.errMsg = sentAt && !no ? 'Pas de réponse de cTrader. Ton ordre est peut-être passé : je vérifie, tu n’as rien à faire.' : ordHuman(e);
    ordVib([60, 40, 60]); ordCalc(); toast(T.errMsg, true);
  } finally { OR.fly = false; }
}
/* ordre à un prix, réponse perdue, et déjà une position quand on relit : la fiche est exécutée tout de suite. Avant (29/12), elle restait « attend son prix » avec un n° d'ordre vide, et l'Accueil demandait à qui était la position. */
async function ordFilledLate(T, X, po, cid) {
  const S = X.S, posId = String(po.positionId), entry = Number(po.price), lots = Number(po.tradeData.volume) / S.lotSize, sl = Number(po.stopLoss) || X.sl, tp = Number(po.takeProfit) > 0 ? Number(po.takeProfit) : NaN;
  T.res = { kind: 'mkt', d: X.d, lot: lots, price: entry, sl, tp, posId, note: 'Rempli pendant la coupure. Rien n’a été renvoyé.', fiche: false };
  try {
    if (T.from === 'prep' && T.fid) { await ordFicheExecuted(T, X, { posId, entry, lots, sl, tp, symId: S.id, sym: S.name, openTs: Number(po.tradeData.openTimestamp) || Date.now(), cid }); T.res.fiche = true; }
    else if (T.fid && T.fid !== '__new') { await ordFichePatchPending(T.fid, X, {}, cid, posId); T.res.fiche = true; }
  } catch (e) { T.res.note += ' Fiche pas encore reliée : ' + e.message; }
  ordPilotPrepare(cid, null, null, { posId, entry, sl }); await gfSettle(T).catch(() => { });
  T.state = 'done'; ordDraftClear(ordSlot(T)); ordVib([30, 50, 30]); ordRenderNew(); toast('Ton ordre a été rempli pendant la coupure : ta position est ouverte.'); folSoon(); gfSoon(); daRearmed(T); setTimeout(() => ctSyncNow(false), 2500);
}
/* envoi sans réponse : nouvelle connexion, puis on cherche la position ou l'ordre qui porte notre commentaire (3 essais) */
async function ordRecover(c0, comment) {
  if (OR.c === c0) ordDisconnect();
  for (let i = 0; i < 3; i++) {
    await new Promise(r => setTimeout(r, 1200));
    try { await ordC(); await ordReconcile(); } catch { continue; }
    const po = Object.values(OR.pos).find(x => ordCmt(x) === comment), o = Object.values(OR.ord).find(x => ordCmt(x) === comment);
    if (po) return { executionType: 3, position: po }; if (o) return { executionType: 2, order: o };
  }
  return null;
}
/* réponse perdue : la position porte notre commentaire, on la retrouve */
async function ordFindByComment(comment) {
  try { await ordReconcile(); } catch { return null; }
  const p = Object.values(OR.pos).find(x => x.tradeData && x.tradeData.comment === comment);
  return p ? { position: p, order: null, deal: null } : null;
}
async function ordAfterFill(T, X, P, cid) {
  const p0 = P.position || {}, S = X.S, dg = X.dg, posId = String(p0.positionId || '');
  const entry = Number(p0.price) || Number(P.deal?.executionPrice) || X.ref;
  const lots = (Number(p0.tradeData?.volume) || ordVol(X.lot, S)) / S.lotSize;
  let note = '', known = false; if (posId) try { known = await ordKnown(posId); } catch { } /* cTrader annonce l'entrée SANS son stop : on attend de le lire. Avant (29/12), le ticket et la fiche disaient le stop demandé, décalé du vrai dès que le prix avait glissé */
  const po = OR.pos[posId] || p0;
  /* recalage au prix exact choisi (le relatif dépend du prix de remplissage) ; suiveur dès l'entrée : son stop avance déjà, on n'y touche pas */
  const wantSl = ordRound(X.sl, dg), wantTp = T.exit.m === 'tp' && Number.isFinite(X.tp) ? ordRound(X.tp, dg) : NaN, tick = 10 ** -dg / 2;
  const curSl = Number(po.stopLoss), curTp = Number(po.takeProfit), q = ordQuote(S.id), exitPx = X.d > 0 ? q.bid : q.ask;
  const slOk = !Number.isFinite(exitPx) || X.d * (exitPx - wantSl) > 0, tpOk = !Number.isFinite(wantTp) || !Number.isFinite(exitPx) || X.d * (wantTp - exitPx) > 0;
  const mvS = !T.scalp && slOk && !po.trailingStopLoss && !(Math.abs(curSl - wantSl) <= tick), mvT = !T.scalp && Number.isFinite(wantTp) && tpOk && !(Math.abs(curTp - wantTp) <= tick);
  if (known && OR.pos[posId] && (mvS || mvT)) {
    try { await ordAmendPos(posId, { ...(mvS ? { sl: wantSl } : {}), ...(mvT ? { tp: wantTp } : {}), back: 1 }); }
    catch (e) { note = `${mvS ? 'Stop' : 'Objectif'} laissé là où cTrader l’a posé : ` + ordHuman(e); }
  }
  const p2 = OR.pos[posId] || po, shut = known && !OR.pos[posId], slR = shut ? wantSl : known ? Number(p2.stopLoss) : NaN, sl = slR > 0 ? slR : wantSl, tp = Number(p2.takeProfit); if (shut) note = 'Elle s’est déjà refermée.'; else if (!(slR > 0)) note = known ? 'cTrader n’a pas de stop sur cette position. Pose-le tout de suite.' : 'Je n’ai pas pu relire ton stop chez cTrader. Vérifie-le dans « En cours ».';
  T.res = { kind: 'mkt', d: X.d, lot: lots, price: entry, sl: slR > 0 ? slR : NaN, tp: Number.isFinite(tp) && tp > 0 ? tp : NaN, posId, note, fiche: false };
  ordPilotPrepare(cid, T, X, { posId, entry, sl });
  if (T.from === 'prep' && T.fid) {
    try { await ordFicheExecuted(T, X, { posId, entry, lots, sl, tp: T.res.tp, symId: S.id, sym: S.name, openTs: Number(p0.tradeData?.openTimestamp) || Date.now(), cid }); T.res.fiche = true; }
    catch (e) { T.res.note = (T.res.note ? T.res.note + ' · ' : '') + 'Fiche non mise à jour : ' + e.message + ' (rapproche-la à la prochaine synchro).'; }
  }
  T.state = 'done'; ordDraftClear(ordSlot(T)); ordVib([30, 50, 30]); ordRenderNew();
  toast(`✅ ${X.d > 0 ? 'Achat' : 'Vente'} ${ordLotTxt(lots)} ${T.inst} à ${ordFmt(entry, dg)} · ${shut ? 'déjà refermée' : slR > 0 ? 'stop ' + ordFmt(slR, dg) : 'stop à vérifier'}`, !(slR > 0));
}

/* ---------- fiches ---------- */
async function ordFicheExecuted(T, X, F) {
  const dg = X.dg, ct = { posId: F.posId, sym: F.sym, symId: F.symId, lots: F.lots, nDeals: 1, closedLots: 0, net: 0, gross: 0, comm: 0, swap: 0, openTs: F.openTs, closeTs: null, adds: 0, partial: false, at: new Date().toISOString() };
  const ord = { app: true, cid: F.cid, at: new Date().toISOString(), kind: 'mkt' };
  await saveTrade({ executed: { entry: ordRaw(F.entry, dg), lot: ordRaw(F.lots, 3), stop: ordRaw(F.sl, dg), target: Number.isFinite(F.tp) ? ordRaw(F.tp, dg) : '', exit: T.exit, ct, ord } });
}
async function ordFichePending(T, X, o, cid) {
  await saveTrade({ ordered: { orderId: String(o.orderId || ''), cid, kind: X.kind, price: ordRaw(X.price, X.dg), lot: ordRaw(X.lot, 3), stop: ordRaw(X.sl, X.dg), target: T.exit.m === 'tp' && Number.isFinite(X.tp) ? ordRaw(X.tp, X.dg) : '', exit: T.exit, at: new Date().toISOString(), status: 'pending' } });
}
async function ordFichePatchPending(fid, X, o, cid, posId) { /* posId : déjà rempli, la synchro la relie par ce numéro */
  const t = trades.find(x => x.id === fid); if (!t) return;
  const nowIso = new Date().toISOString(), u = { ...t, ctOrd: { orderId: String(o.orderId || ''), cid, kind: X.kind, price: ordRaw(X.price, X.dg), at: nowIso, status: posId ? 'filled' : 'pending', ...(posId ? { posId } : {}) }, events: [...(t.events || []), { date: nowIso, label: posId ? '📤 Ordre rempli chez cTrader pendant une coupure' : `📤 Ordre posé chez cTrader : ${ordKindLbl(X.kind, X.d)} à ${ordRaw(X.price, X.dg)}` }], updated: nowIso };
  await dbPut('trades', u); upsert(trades, u);
}
/* ordre en attente rempli pendant que l'appli est ouverte : la synchro relie la fiche (par le n° d'ordre) */
function ordPendingFilled(o, po) {
  const oid = String(o.orderId), t = trades.find(x => x.ctOrd && String(x.ctOrd.orderId) === oid && !(x.ct && x.ct.posId));
  const sent = Object.entries(CT.orSent || {}).find(([k]) => k === o.clientOrderId);
  if (po && po.positionId && sent) ordPilotPrepare(o.clientOrderId, null, null, { posId: String(po.positionId), entry: Number(po.price), sl: Number(po.stopLoss) });
  if (OR.sheet && OT && OT.res && OT.res.orderId === oid) { toast('🔔 Ton ordre vient d’être exécuté.'); ordVib([30, 50, 30]); }
  if (t) setTimeout(() => { if (typeof ctSyncNow === 'function') ctSyncNow(false); }, 2500);
}
/* ordre à un prix retiré parce que le biseau de son stop ou de son objectif est fini : son nom, sinon '' */
const ordFinOf = o => { const s = (CT.orSent || {})[ordCid(o)], e = Number(o.expirationTimestamp); return s && s.fin && ((FO.fin || {})[ordCid(o)] || !(e > 0) || Date.now() > e - 9e4) ? s.fin : ''; };
async function ordPendingGone(o, ty, no) { /* no : refusé par cTrader alors qu'il attendait (marge, le plus souvent). Avant (29/12), rien ne le disait pour un ordre limite */
  const why = no ? `cTrader a refusé l’ordre au moment d’entrer${no.code ? ` (${ordHuman(no).replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '').replace(/\.$/, '').toLowerCase()})` : ''} : rien n’est parti` : '';
  if (typeof lnOrderGone === 'function' && lnOrderGone(o, why)) return; /* ordre sur ligne : l'appli le repose si le scénario tient */
  const oid = String(o.orderId), t = trades.find(x => x.ctOrd && String(x.ctOrd.orderId) === oid && x.ctOrd.status === 'pending');
  const q = ordQuote(o.tradeData && o.tradeData.symbolId), sd = ordSide(o.tradeData && o.tradeData.tradeSide), jump = ty !== 'expired' && [6, 'STOP_LIMIT'].includes(o.orderType) && !OR.busy['o' + oid] && sd * ((sd > 0 ? q.ask : q.bid) - Number(o.stopPrice)) > 0; /* retiré par cTrader, prix déjà au-delà : il a sauté */
  const po = ordCid(o) && Object.values(OR.pos).find(p => ordCid(p) === ordCid(o)); if (po) { toast('Ordre rempli en partie : le reste est retiré, ta position est ouverte.'); if (t) setTimeout(() => ctSyncNow(false), 2500); return; } /* la synchro relie la fiche par le n° d'ordre */
  if (why && ordCid(o) && !ordIsCarrier(o)) { ordVib([60, 40, 60]); toast(`${(OR.spec[Number(o.tradeData.symbolId)] || {}).inst || 'Ordre'} : ${why}.`, true); }
  const fin = !why && !jump && ordFinOf(o); if (fin) toast(`${(OR.spec[Number(o.tradeData.symbolId)] || {}).inst || 'Ordre'} : ${lnFinSay(fin).replace('entrée désactivée', 'ordre désactivé')}.`);
  if (jump) toast('Le prix a sauté trop loin de ton entrée : cTrader a retiré l’ordre, rien n’est parti.', true);
  if (!t) return;
  const nowIso = new Date().toISOString(), u = { ...t, ctOrd: { ...t.ctOrd, status: ty === 'rejected' ? 'cancelled' : ty }, events: [...(t.events || []), { date: nowIso, label: fin ? '⌛ ' + lnFinSay(fin).replace('entrée désactivée', 'ordre désactivé') : ty === 'expired' ? '⌛ Ordre expiré chez cTrader' : jump ? '✕ Le prix a sauté trop loin de l’entrée : ordre retiré par cTrader, rien n’est parti' : why ? '✕ ' + why[0] + why.slice(1) : '✕ Ordre annulé chez cTrader' }], updated: nowIso };
  await dbPut('trades', u); upsert(trades, u); renderAll();
}
/* synchro : une fiche dont l'ordre (en attente) a été rempli se relie seule à sa position */
function ordLinkByOrder() {
  if (!CT || !CT.deals) return [];
  const out = [], byOrder = {};
  Object.values(CT.deals).forEach(d => { if (d.orderId != null && !d.closePositionDetail) byOrder[String(d.orderId)] = String(d.positionId); });
  const P = Object.fromEntries(ctPositions().map(p => [p.id, p])), L = ctLinkedIds();
  trades.forEach(t => { const oid = t.ctOrd && String(t.ctOrd.orderId || ''); const pid = (oid && byOrder[oid]) || (t.ctOrd && t.ctOrd.posId ? String(t.ctOrd.posId) : ''); if (pid && !(t.ct && t.ct.posId) && P[pid] && !L.has(pid)) out.push([t, P[pid]]); });
  return out;
}
const ordFicheOf = posId => trades.find(t => t.ct && String(t.ct.posId) === String(posId));
function ordOnClosed(posId) {
  const P = { ...(CT.orPil || {}) }; if (P[posId]) { delete P[posId]; ctSave({ orPil: P }).catch(() => { }); }
  setTimeout(() => { if (typeof ctSyncNow === 'function') ctSyncNow(false); }, 2500); /* la clôture arrive dans ta fiche par la synchro (faits cTrader) */
  arClosed(posId).catch(() => { });
}
/* stop bougé chez cTrader (suiveur natif, pilote, toi) : la fiche suit, sans noyer le journal (1 fois / min) */
function ordStopMoved(posId, po) {
  const t = ordFicheOf(posId); if (!t) return;
  const now = Date.now(); (OR.slM = OR.slM || new Set()).add(posId); clearTimeout(OR.slT); OR.slT = setTimeout(async () => { const M = [...OR.slM]; OR.slM.clear(); if (!OR.c) return; for (const id of M) { const f = ordFicheOf(id), p = OR.pos[id]; if (f && p && Number(p.stopLoss) > 0) await ordFicheStop(f, Number(p.stopLoss), '', 'cTrader').catch(() => { }); } opSoon(0); }, 61e3); /* le dernier niveau de la minute finit toujours par arriver dans la fiche */
  if (now - (OR.lastFiche[posId] || 0) < 6e4) return;
  OR.lastFiche[posId] = now;
  ordFicheStop(t, Number(po.stopLoss), '', 'cTrader').catch(() => { });
}
async function ordFicheStop(t, sl, label, src) {
  const S = OR.spec[Number(t.ct?.symId)] || {}, dg = ordDg(S) || 2, to = ordRaw(sl, dg);
  if (!Number.isFinite(sl) || !to || to === String(t.tStop || '')) return t;
  const nowIso = new Date().toISOString();
  const u = { ...t, tStop: to, stopInit: t.stopInit || t.snapshot?.fields?.tStop || t.tStop, ...stopLogPatch(t, to, nowIso, src || 'cTrader'), events: [...(t.events || []), ...(label ? [{ date: nowIso, label }] : [])], updated: nowIso };
  const st = stopState(u); if (st.k === 'be' || st.k === 'lock') { u.tLatent = 'profit'; u.tSecure = st.k; }
  await dbPut('trades', u); upsert(trades, u);
  if (label) renderAll();
  return u;
}

/* ---------- actions sur les positions ---------- */
/* l'état réel d'abord : juste après une reconnexion, ce qu'on affiche date d'avant (le robot, le suiveur ou toi avez pu bouger le stop) */
async function ordFresh(id) { await ordC(); if (OR.rec !== OR.gen) await ordReconcile(); if (id !== undefined && !await ordKnown(id)) throw new Error('Je n’ai pas encore pu lire le stop de cette position. Rien n’a été changé, réessaie dans un instant.'); if (!OR.c || OR.rec !== OR.gen) throw new Error('Connexion à cTrader interrompue. Rien n’a été changé, réessaie dans un instant.'); }
const ordSlNow = (id, v) => Number((OR.pos[id] || {}).stopLoss) || v; /* le stop vraiment en place après un envoi */
const ordUpTxt = (v, dg) => `Ton stop est déjà mieux placé chez cTrader, à ${ordFmt(v, dg)} : il n’a pas reculé.`; /* monté pendant l'envoi (robot, suiveur) : on dit le vrai, pas celui demandé */
/* UN STOP NE RECULE JAMAIS TOUT SEUL (29/12) : la règle est tenue ICI, à la seule porte par où passent toutes les modifications, avec le stop du moment et pas celui vu par l'appelant.
   o = { sl, tp, trail } ; absent = on garde ce qui est en place. Moins protecteur que le stop actuel = on garde l'actuel, sauf `back` (« Éloigner le stop », choisi par lui ; ou remise au prix exact juste après l'entrée).
   Un suiveur en marche ne s'éteint que si `off` le demande. Stop et objectif pas encore connus (`ordKnown`) = rien ne part : une demande sans stop le ferait retirer. */
async function ordAmendPos(posId, o) {
  await ordFresh(posId); const c = OR.c, po = OR.pos[posId]; if (!po) throw new Error('Cette position n’est plus ouverte chez cTrader.'); const S = await ordSpecById(po.tradeData.symbolId);
  OR.lastFiche[posId] = Date.now(); /* ce changement vient de l'appli : la fiche est mise à jour par l'appelant, avec son libellé */
  /* SL et TP toujours envoyés ensemble : un champ absent = supprimé chez cTrader */
  const req = { ctidTraderAccountId: Number(CT.acc), positionId: Number(posId) };
  const cur = Number(po.stopLoss), d = ordSide(po.tradeData && po.tradeData.tradeSide), tk = 10 ** -ordDg(S) / 2, tp = o.tp !== undefined ? o.tp : Number(po.takeProfit);
  const sl = o.sl === undefined || !Number.isFinite(Number(o.sl)) || (!o.back && cur > 0 && d * (Number(o.sl) - cur) < -tk) ? cur : Number(o.sl);
  if (scOf(po) && ((cur > 0 && d * (sl - cur) < -tk) || (o.tp !== undefined && !(Number(o.tp) > 0)))) throw new Error(SC_KEEP); /* scalp : ni stop éloigné, ni objectif enlevé (30/12, « quand tu peux bloquer, tu bloques ») */
  if (Number.isFinite(sl) && sl > 0) req.stopLoss = sl;
  if (Number.isFinite(tp) && tp > 0) req.takeProfit = tp;
  req.trailingStopLoss = !o.off && (!!o.trail || !!po.trailingStopLoss);
  try { const r = await c.send(OR_PT.AMEND_POS, req, 15000); ordExec(r); return r; }
  catch (e) { if (ordNothing(e)) return null; throw e; }
}
/* ½ possible ? au lot minimum (0,01 DAX), la « moitié » serait la position entière */
function ordHalfVol(vol, S) { const step = (S && S.stepVol) || 1, v = Math.floor(vol / 2 / step) * step; return v >= ((S && S.minVol) || step) ? v : 0; }
async function ordClosePos(posId, half) {
  posId = String(posId); if (OR.busy[posId]) return;
  const draw = () => { ordRenderPos(); if (typeof opCloseDraw === 'function') opCloseDraw(posId); };
  let cw = null; OR.busy[posId] = half ? 'half' : 'close'; draw();
  /* l'état réel d'abord : la carte de l'Accueil peut servir avant que la connexion soit prête */
  try { await ordC(); if (!OR.pos[posId] || OR.rec !== OR.gen) await ordReconcile(); }
  catch (e) { delete OR.busy[posId]; draw(); toast(ordHuman(e) + ' Rien n’a été fermé.', true); return; }
  const po = OR.pos[posId]; if (!half && !GF.hxc[posId] && !(po && scOf(po))) cw = cwCtx(posId); /* fermée à l'heure décidée avant l'entrée : pas de « pourquoi maintenant ? » */
  if (!po) { delete OR.busy[posId]; draw(); toast('Cette position n’est plus ouverte chez cTrader : je complète ta fiche.'); if (typeof ctSyncNow === 'function') ctSyncNow(false); return; }
  if (!half && !GF.hxc[posId]) ogPut(posId, { me: Date.now() }); /* c'est lui qui ferme : même à dix secondes de l'heure prévue, ce n'est pas elle */
  try {
    const S = await ordSpecById(po.tradeData.symbolId), vol = Number(po.tradeData.volume), v = half ? ordHalfVol(vol, S) : vol;
    if (!v) { toast('Déjà au lot minimum : impossible d’en fermer la moitié.', true); return; }
    const c = await ordC(); await c.fresh(); const w = ordWait((ty, P) => ty === 'filled' && P.position && String(P.position.positionId) === posId, 15000, { posId });
    w.catch(() => { });
    let r = null, lost = false;
    try { r = await Promise.race([c.send(OR_PT.CLOSE, { ctidTraderAccountId: Number(CT.acc), positionId: Number(posId), volume: v }, 15000), w.then(() => null, e => { if (e.timeout) return null; throw e; })]); }
    catch (e) { if (!e.lost) throw e; lost = true; }
    if (r) ordExec(r);
    if (lost || !r || OR_EX[r.executionType] !== 'filled') { /* jamais « clôturée » sans l'avoir vu : confirmation, sinon on relit cTrader */
      const P = lost ? null : await w.catch(e => { if (e.timeout) return null; throw e; });
      if (!P) {
        if (lost && OR.c === c) ordDisconnect();
        await ordC(); await ordReconcile();
        const q = OR.pos[posId]; if (q && Number(q.tradeData.volume) > vol - v + 0.5) throw new Error('Clôture pas confirmée : la position est toujours ouverte chez cTrader. Réessaie, ou ferme-la dans cTrader.');
      }
    }
    ordVib([30, 50, 30]); toast(half ? '✂️ Moitié clôturée chez cTrader.' : GF.hxc[posId] ? '⏰ Heure de sortie prévue : position clôturée.' : '✕ Position clôturée chez cTrader.'); if (cw) cwAsk(cw);
    const t = ordFicheOf(posId); if (t && half) await liveSave(t, { tSecure: ['be', 'lock'].includes(t.tSecure) ? t.tSecure : 'part', tLatent: 'profit', tPart: (Number(t.tPart) || 0) + 1 }, '✂️ Moitié clôturée chez cTrader (depuis l’appli)');
    if (half && typeof ctSyncNow === 'function') setTimeout(() => ctSyncNow(false), 2500); /* lot restant, résultat partiel */
  } catch (e) { toast(ordHuman(e), true); ordVib([60, 40, 60]); }
  finally { delete OR.busy[posId]; draw(); }
}
/* retirer une marque lue par le robot. Refusé = elle y est ENCORE, et l'erreur remonte (1/1) : avant, l'appli l'oubliait et disait « arrêté » ou « enlevée », et le robot continuait.
   RETRAIT REFUSÉ (`OR.cutKo`) : l'appli redemande seule au bout de 5 s, 10 s, 20 s… une fois par minute au plus. Avant, toutes les 5 s sans fin (FTMO : 2 000 demandes par jour). Son geste à lui part toujours */
const ordKoWait = id => { const k = (OR.cutKo || {})[id]; return !!k && Date.now() < k.at; };
function ordKo(id) { const K = OR.cutKo = OR.cutKo || {}, n = (K[id] ? K[id].n : 0) + 1; K[id] = { n, at: Date.now() + Math.min(6e4, 5e3 * 2 ** (n - 1)) }; }
function ordKoOff(id) { if (OR.cutKo) delete OR.cutKo[id]; }
async function ordCut(o) {
  const id = String(o.orderId), no = () => { const e = new Error('cTrader n’a pas voulu retirer la consigne du robot.'); e.cutKo = true; return e; }; if (ordKoWait(id)) throw no();
  const c = await ordC(); try { const r = await c.send(OR_PT.CANCEL, { ctidTraderAccountId: Number(CT.acc), orderId: Number(id) }, 15000); ordExec(r); if (OR_EX[r.executionType] === 'cancelRej') throw no(); }
  catch (e) { if (!/NOT_FOUND/i.test((e.code || '') + e.message)) { if (!e.lost) { ordKo(id); e.cutKo = true; } throw e; } }
  ordKoOff(id); delete OR.ord[id];
}
/* la même chose dans un ménage : un refus n'empêche pas de s'occuper des autres ; on réessaiera. vrai = partie */
const ordCutSoft = o => ordCut(o).then(() => true, e => { if (!e.cutKo) throw e; return false; });
async function ordCancel(orderId, auto, by = 'me', hit = 0) { /* auto : c'est l'appli qui annule ; l'erreur remonte au lieu d'un message */
  if (!auto) ordKoOff(orderId); else if (ordKoWait(orderId)) throw new Error('cTrader refuse de retirer cet ordre : il attend encore, je réessaie.');
  OR.busy['o' + orderId] = 1; ordRenderPos(); const was = OR.ord[orderId], rec = was && arMine(was) ? daOfOrd(was, by, hit) : null;
  try { const c = await ordC(), r = await c.send(OR_PT.CANCEL, { ctidTraderAccountId: Number(CT.acc), orderId: Number(orderId) }, 15000); ordExec(r); if (OR_EX[r.executionType] === 'cancelRej') throw new Error('Annulation refusée par cTrader : l’ordre attend encore.'); delete OR.ord[orderId]; ordKoOff(orderId); if (rec) await daKeep(rec).catch(() => { }); if (!auto) toast('Ordre annulé.'); }
  catch (e) { if (!e.lost) ordKo(orderId); if (auto) throw e; toast(ordHuman(e), true); }
  finally { delete OR.busy['o' + orderId]; ordRenderPos(); }
}
/* 1 R d'une position : stop initial de sa fiche, sinon du pilote, sinon inconnu */
function ordPosR(posId, po) {
  const t = ordFicheOf(posId), P = (CT.orPil || {})[posId], e = Number(po.price);
  const s0 = t ? num(t.stopInit || t.snapshot?.fields?.tStop || t.tStop) : P ? P.sl0 : NaN;
  const R = Math.abs(e - s0); if (R > 0) return R;
  const p = ordPlanPo(po); return p && p.R > 0 ? p.R : NaN; /* plan écrit pour le robot */
}
/* plan de sortie arrêté pour cette position : le pilote de l'appli, et le robot (marque « TP-stop » garée chez cTrader) ; false = le robot n'a pas pu être prévenu */
async function ordPlanStop(posId) {
  const po = OR.pos[posId], P = { ...(CT.orPil || {}) }; if (P[posId]) { delete P[posId]; await ctSave({ orPil: P }); }
  if (!po || !ordPosPlan(po) || ordStopMarkOf(posId)) return true;
  try { const S = await ordSpecById(po.tradeData.symbolId); await ordParkSend(S, 1, Math.max(1, Number(po.price) * 0.02), { comment: 'TP-stop ' + posId }); return true; }
  catch (e) { toast('☁️ Le robot n’a pas pu être prévenu : ' + ordHuman(e), true); return false; }
}
async function ordPosAct(a, posId, b) {
  const po = OR.pos[posId];
  if (!po && ['edit', 'chart', 'pilot'].includes(a)) { toast('Cette position n’est plus ouverte chez cTrader.'); ordRenderPos(); return; }
  if (a === 'edit') { OR.trp = null; { const dg0 = ordDg(OR.spec[Number(po.tradeData.symbolId)]); OR.edit = OR.edit && OR.edit.pos === posId ? null : { pos: posId, sl: ordInp(ordRaw(Number(po.stopLoss), dg0)), sl0: ordInp(ordRaw(Number(po.stopLoss), dg0)), tp: ordTpInp(po, dg0), tp0: ordTpInp(po, dg0) }; } ordRenderPos(); return; }
  if (a === 'edx') { OR.edit = null; ordRenderPos(); return; }
  if (a === 'edrm') { OR.edit.tp = ''; ordRenderPos(); return; }
  if (a === 'chart' && mlOnGraph(posId)) return;
  if (a === 'chart') { const S = OR.spec[Number(po.tradeData.symbolId)]; if (S) { if (!CV.on) chartOpen(); if (CV.inst !== S.inst) cvSet(S.inst, CV.ut); if (OT) OT.compact = true; $('orPanel').classList.add('compact'); } return; }
  if (a === 'pilot') { const t = ordFicheOf(posId); if (!t || !trailOf(t)) return; const P = { ...(CT.orPil || {}) }, X = exitPlanOf(t); P[posId] = ordPilRec(X.mode === 'trail' ? { m: 'trail', d: X.dist } : { m: 'betrail', be: X.be, at: X.act }, sgn(t.tDirection), Number(po.price), num(t.stopInit || t.snapshot?.fields?.tStop || t.tStop), t.id, Number(po.tradeData.symbolId)); P[posId].step = 0; /* ajoutée après l'entrée : même un suiveur 1 R reste à démarrer. Avant (01/01), noté « fait » d'office : il ne partait jamais, et la carte disait le contraire */ await ctSave({ orPil: P });
    { const m = ordStopMarkOf(posId); if (m) { ordKoOff(m.orderId); await ordCut(m).catch(() => { }); } } /* « arrêter » d'avant : le robot doit de nouveau lire le plan */ const rb = ordRobot11() && await gfPut(`TP-sortie ${posId} `); toast(rb ? 'Sortie confiée au robot : même appli fermée.' : 'Sortie activée. Garde l’appli ouverte : c’est elle qui l’applique.'); ordPilotCatchUp().catch(() => { }); ordRenderPos(); return; }
  if (a === 'unpilot') {
    if (!await ordPlanStop(posId)) { ordRenderPos(); return; }
    toast('Pilote arrêté : ta sortie est à toi.'); ordRenderPos(); return;
  }
  if (a === 'repilot') { const m = ordStopMarkOf(posId); if (m) { try { ordKoOff(m.orderId); await ordCut(m); toast('☁️ Le robot reprend ton plan de sortie.'); } catch (e) { toast(ordHuman(e), true); } } ordRenderPos(); return; }
  if (!po || OR.busy[posId]) return;
  if (a === 'trail') { ordVib(8); trOpen(posId); return; }
  if (a === 'troff') return trOff(posId);
  if (a === 'trcancel') return trCancel(posId);
  if (a === 'unfol') { OR.busy[posId] = 'fol'; ordRenderPos(); await folOff(posId); const ok = await folUnmark(posId); delete OR.busy[posId]; folSoon(50); toast(ok ? 'Le stop et l’objectif restent où ils sont : ils ne suivent plus la ligne.' : 'Arrêté ici, mais le robot n’est pas encore prévenu. Je réessaie : garde l’appli ouverte.', !ok); ordRenderPos(); return; }
  if (a === 'be') {
    const lab = '🔒 Break even posé chez cTrader';
    OR.busy[posId] = a; ordRenderPos();
    try {
      await ordFresh(posId); const S = await ordSpecById(po.tradeData.symbolId), dg = ordDg(S), d = ordSide(po.tradeData.tradeSide); for (let i = 0; i < 12 && !(ordQuote(S.id).bid > 0); i++) await new Promise(r => setTimeout(r, 250)); /* touché pendant la reconnexion : l'état et le prix d'abord, la décision ensuite */
      const now = OR.pos[posId], q = ordQuote(S.id), px = d > 0 ? q.bid : q.ask, sl = now && ordBE(Number(now.price), d, dg);
      if (!now) { toast('Cette position n’est plus ouverte chez cTrader.'); return; }
      if (!Number.isFinite(px)) { toast('Prix pas encore reçu : réessaie dans un instant.', true); return; }
      if (d * (px - Number(now.price)) <= 0) { toast('Tu n’es pas encore en gain : un break even te sortirait tout de suite.', true); return; }
      if (Number(now.stopLoss) > 0 && d * (Number(now.stopLoss) - sl) >= -(10 ** -dg) / 2) { toast('Ton stop protège déjà au moins le break even.'); return; }
      await ordAmendPos(posId, { sl }); const v = ordSlNow(posId, sl), up = d * (v - sl) > 10 ** -dg / 2; ordVib(15); toast(up ? ordUpTxt(v, dg) : lab + '.'); const t = ordFicheOf(posId); if (t) await ordFicheStop(t, v, up ? '' : lab, up ? 'cTrader' : 'gestion'); }
    catch (e2) { toast(ordHuman(e2), true); }
    finally { delete OR.busy[posId]; ordRenderPos(); }
  }
}
/* modification SL / TP : éloigner le stop est permis (jamais bloquer le réel) mais compté comme violation */
function ordEditStep(k, dir) {
  const E = OR.edit, po = E && OR.pos[E.pos]; if (!po) return;
  const S = OR.spec[Number(po.tradeData.symbolId)] || {}, dg = ordDg(S), cur = ordNum(E[k]), base = Number.isFinite(cur) ? cur : Number(po.price);
  E[k] = ordInp(ordRaw(base + dir * ordAway(k, ordSide(po.tradeData.tradeSide)) * ordStep(S, base), dg)); const i = document.querySelector(`[data-or-ed="${k}"]`); if (i) i.value = E[k]; ordEditCalc();
}
/* où le robot remettrait ce stop, s'il applique encore le plan de sortie (mêmes calculs que `Pilot`) ; 0 = il n'y touche pas. Avant (29/12), l'appli disait « stop éloigné » et le robot le remettait une seconde après. */
function ordPlanBack(po, sl) {
  const X = ordPosPlan(po); if (!X || !Number.isFinite(sl) || po.trailingStopLoss || ordStopMarkOf(String(po.positionId)) || !ordRobotAlive()) return 0;
  const S = OR.spec[Number(po.tradeData.symbolId)] || {}, dg = ordDg(S), d = ordSide(po.tradeData.tradeSide), q = ordQuote(S.id), px = d > 0 ? q.bid : q.ask, e = Number(po.price), g = d * (px - e) / X.R, dist = X.m === 't' ? X.d : X.at; if (!Number.isFinite(px)) return 0;
  const be = ordBE(e, d, dg), v = ordRound(px - d * dist * X.R, dg);
  return X.m === 'b' && g >= X.be && d * (be - sl) > 10 ** -dg / 2 ? be : g >= (X.m === 't' ? X.d - 1 : X.at) && d * (v - sl) > 10 ** -dg / 2 ? v : 0;
}
/* pas touchée par lui : chaque case suit le vrai niveau (suiveur, robot, sa ligne, cTrader), et n'est pas renvoyée. Avant (29/12), changer seulement l'objectif renvoyait le stop lu à l'ouverture,
   et changer seulement le stop renvoyait l'objectif lu à l'ouverture : il revenait en arrière, ou disparaissait s'il avait été ajouté entre-temps. */
const ordTpInp = (po, dg) => Number(po.takeProfit) > 0 ? ordInp(ordRaw(Number(po.takeProfit), dg)) : '';
function ordEditSync() {
  const E = OR.edit, po = E && OR.pos[E.pos], R = { sl: false, tp: false }; if (!po) return R; const dg = ordDg(OR.spec[Number(po.tradeData.symbolId)]);
  for (const [k, v] of [['sl', ordInp(ordRaw(Number(po.stopLoss), dg))], ['tp', ordTpInp(po, dg)]]) {
    if (E[k + '0'] === undefined || E[k] !== E[k + '0']) continue; R[k] = true; if (v === E[k]) continue;
    E[k] = E[k + '0'] = v; const i = document.querySelector(`[data-or-ed="${k}"]`); if (i) i.value = v;
  }
  return R;
}
function ordEditInfo() {
  const E = OR.edit, po = E && OR.pos[E.pos]; if (!po) return null; const { sl: same, tp: sameT } = ordEditSync();
  const S = OR.spec[Number(po.tradeData.symbolId)] || {}, d = ordSide(po.tradeData.tradeSide), q = ordQuote(S.id), px = d > 0 ? q.bid : q.ask;
  const sl = ordNum(E.sl), tp = ordNum(E.tp), cur = Number(po.stopLoss), miss = [];
  if (String(E.tp || '').trim() && !Number.isFinite(tp)) miss.push('Objectif illisible'); /* sinon il partait effacé */
  if (ordFar(sl, px) || ordFar(tp, px)) miss.push('Prix très loin du marché : une faute de frappe ?');
  if (!Number.isFinite(sl)) miss.push('Garde un stop');
  else if (Number.isFinite(px) && d * (px - sl) <= 0) miss.push('Ce stop est déjà dépassé par le prix');
  if (Number.isFinite(tp) && Number.isFinite(px) && d * (tp - px) <= 0) miss.push('Objectif déjà dépassé par le prix');
  const widen = cur > 0 && Number.isFinite(sl) && d * (sl - cur) < -(10 ** -ordDg(S)) / 2;
  if (scOf(po) && (widen || !Number.isFinite(tp))) miss.push(widen ? 'Scalp : le stop ne s’éloigne pas' : 'Scalp : l’objectif est obligatoire');
  return { po, S, d, sl, tp, miss, widen, same, sameT, back: same ? 0 : ordPlanBack(po, sl) };
}
function ordEditCalc() {
  const I = ordEditInfo(), box = $('orEdBtn'); if (!I || !box) return;
  if (OR.hold && box.contains(OR.hold.el)) return;
  box.innerHTML = I.miss.length ? `<button type="button" class="or-hold off" disabled><b>${esc(I.miss[0])}</b></button>`
    : `<button type="button" class="or-hold ${I.widen ? 'heavy' : 'go'}" data-hold="edapply" data-ms="${I.widen ? 2000 : 600}"><span class="or-hold-fill"></span><b>${I.widen ? 'Éloigner le stop' : 'Appliquer chez cTrader'}</b><small>${I.widen ? 'Écart à ton plan : maintiens 2 s' : 'Maintiens pour appliquer'}</small></button>${I.back ? `<small class="or-note warn">Ta sortie automatique est en marche : le robot remettra le stop à ${ordFmt(I.back, ordDg(I.S))}. Pour garder la main, touche d’abord « arrêter ».</small>` : ''}`;
}
async function ordEditApply(h) {
  const I = ordEditInfo(); if (!I || I.miss.length) return;
  if (h && I.widen && !h.classList.contains('heavy')) { ordEditCalc(); ordVib([60, 40, 60]); toast('Ton stop a avancé entre-temps : ce prix l’éloignerait. Regarde, puis maintiens à nouveau.', true); return; }
  const posId = OR.edit.pos, dg = ordDg(I.S);
  if (I.same && I.sameT) { OR.edit = null; ordRenderPos(); toast('Rien à changer : ton stop et ton objectif sont déjà là.'); return; }
  OR.busy[posId] = 'edit'; ordRenderPos();
  try {
    await ordAmendPos(posId, { ...(I.same ? {} : { sl: ordRound(I.sl, dg), back: I.widen }), ...(I.sameT ? {} : { tp: Number.isFinite(I.tp) ? ordRound(I.tp, dg) : 0 }) });
    const v = ordSlNow(posId, I.sl), up = !I.same && !I.widen && I.d * (v - ordRound(I.sl, dg)) > 10 ** -dg / 2;
    if (typeof folManual === 'function') await folManual(posId, I, dg); /* changé à la main : ce niveau ne suit plus sa ligne */
    ordVib(15); toast(up ? ordUpTxt(v, dg) : I.back ? `Stop changé, mais ta sortie automatique va le remettre à ${ordFmt(I.back, dg)}.` : I.widen ? '↘ Stop éloigné chez cTrader : noté comme violation dans ta fiche.' : '✓ Modifié chez cTrader.', I.widen);
    const t = ordFicheOf(posId);
    if (t) {
      let u = I.same || up ? await ordFicheStop(t, v, '', 'cTrader') : await ordFicheStop(t, v, I.widen ? `↘ Stop éloigné chez cTrader : ${t.tStop || '—'} → ${ordRaw(v, dg)} · VIOLATION` : `↕ Stop modifié chez cTrader : ${t.tStop || '—'} → ${ordRaw(v, dg)}`, I.widen ? 'fiche' : 'gestion');
      const tpS = Number.isFinite(I.tp) ? ordRaw(I.tp, dg) : '';
      if (u && !I.sameT && tpS !== String(u.tTarget || '') && !trailOf(u)) { const nowIso = new Date().toISOString(); u = { ...u, tTarget: tpS, events: [...(u.events || []), { date: nowIso, label: `🎯 Objectif modifié chez cTrader : ${t.tTarget || '—'} → ${tpS || 'aucun'}` }], updated: nowIso }; await dbPut('trades', u); upsert(trades, u); }
      renderAll();
    }
    OR.edit = null;
  } catch (e) { toast(ordHuman(e), true); }
  finally { delete OR.busy[posId]; ordRenderPos(); }
}

/* ---------- onglet En cours ---------- */
function ordRenderPos() {
  const M = $('orMain'); if (!M || OR.tab !== 'pos') return;
  if (OR.hold && M.contains(OR.hold.el)) { OR.posDirty = true; return; } /* pas de redessin sous le doigt */
  if (M.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') { ordLivePos(); return; }
  const P = Object.values(OR.pos).sort((a, b) => Number(b.tradeData.openTimestamp) - Number(a.tradeData.openTimestamp)), O = ordListOrds();
  const LN = lnList().sort((a, b) => toTs(b.at) - toTs(a.at)), LH = lnCardsHtml(), RV = rsList(), many = mlSheet(P, O, LN, RV);
  const RB = ordRobotHtml();
  if (!OR.c && !P.length && !O.length && !LH && !RV.length) { M.innerHTML = `<div class="or-empty">${OR.err ? esc(OR.err) : 'Connexion à cTrader…'}</div>`; return; }
  if (!P.length && !O.length && !LH && !RV.length) { M.innerHTML = RB + '<div class="or-empty"><b>Rien en cours</b><small>Pas de position, pas de risque : c’est aussi une position.</small></div>'; return; }
  M.innerHTML = RB + exGauge() + (many ? many + lnDoneHtml() : LH + P.map(ordPosCard).join('') + O.map(ordOrdCard).join('') + RV.map(rsCard).join(''));
  ordLivePos(); if (OR.edit) ordEditCalc(); if (OR.trp) trCalc();
}
function ordPosCard(po) {
  const id = String(po.positionId), S = OR.spec[Number(po.tradeData.symbolId)] || { digits: 2, name: '#' + po.tradeData.symbolId, inst: '' }, dg = ordDg(S), d = ordSide(po.tradeData.tradeSide);
  const lots = S.lotSize ? Number(po.tradeData.volume) / S.lotSize : NaN, e = Number(po.price), sl = Number(po.stopLoss), tp = Number(po.takeProfit), t = ordFicheOf(id), pil = (CT.orPil || {})[id], busy = OR.busy[id];
  const inst = S.inst || ctInstr(S.name), E = OR.edit && OR.edit.pos === id ? OR.edit : null, R = ordPosR(id, po);
  const lock = sl > 0 && d * (sl - e) >= 0, trailOn = !!po.trailingStopLoss;
  /* le plan de sortie : étapes cochées d'après cTrader, et qui fait la suite (`trWho`, 41). Suiveur en marche : la ligne du dessous le dit, et l'arrête (« Régler ») */
  const rp = !trailOn && ordPosPlan(po), who = pil || rp ? trWho(id) : null, st = who ? trSteps(id) : '', stop = who && !trailOn && (pil || who.k !== 'off');
  const canPilot = !pil && t && trailOf(t) && !trailOn && !(who && who.k === 'rob');
  const plan = who ? `<div class="or-pil">${st ? `<div>${st}</div>` : ''}${trailOn ? '' : `<small>${who.s}</small>`}${pil && pil.alert ? `<b class="al">${esc(pil.alert)}</b>` : ''}${stop ? `<button type="button" class="linkbtn" data-p-act="unpilot" data-pos="${id}">arrêter</button>` : who.k === 'off' ? `<button type="button" class="linkbtn" data-p-act="repilot" data-pos="${id}">reprendre</button>` : ''}</div>` : '';
  const cap = (k, v, ph) => `<span class="or-cap"><button type="button" class="or-stp" data-ed-stp="${k}" data-dir="-1" aria-label="Plus près">−</button><input data-or-ed="${k}" inputmode="decimal" value="${esc(v)}" placeholder="${ph}"><button type="button" class="or-stp" data-ed-stp="${k}" data-dir="1" aria-label="Plus loin">+</button></span>`;
  const edit = E ? `<div class="or-ed">
      <div class="or-row or-sl"><span class="or-lab"><b>Stop</b></span><div class="or-in">${cap('sl', E.sl, '')}</div></div>
      <div class="or-row or-tp"><span class="or-lab"><b>Objectif</b></span><div class="or-in">${cap('tp', E.tp, 'aucun')}${E.tp ? `<button type="button" class="or-pin" data-p-act="edrm" data-pos="${id}" aria-label="Enlever l’objectif">${cvIc('x')}</button>` : ''}</div></div>
      <div id="orEdBtn"></div><button type="button" class="or-soft" data-p-act="edx" data-pos="${id}">Annuler</button></div>` : '';
  const tile = (a, ic, lab, on) => `<button type="button" class="or-tile${on ? ' on' : ''}" data-p-act="${a}" data-pos="${id}">${cvIc(ic)}<small>${lab}</small></button>`;
  return `<div class="or-pos ${d > 0 ? 'buy' : 'sell'}${lock ? ' safe' : ''}" data-opos="${id}">
    <div class="or-pos-h"><span class="or-who">${cvIc2(d)}<b>${esc(inst)}</b><small>${ordLotTxt(lots)} lot${lots >= 2 ? 's' : ''}</small></span><span class="or-pl" data-pl="${id}">—</span></div>
    <div class="or-prule" data-rule="${id}"></div>${exPosLine(mlOfPo(po))}
    ${t ? (t.auto ? '<small class="or-note">Non préparée : fiche créée seule</small>' : '') : '<small class="or-note warn">Sans fiche : réponds sur l’Accueil</small>'}
    ${plan}
    ${OR.trp && OR.trp.pos === id ? '' : trLine(id)}
    ${typeof folHtml === 'function' ? folHtml(po, id) : ''}${hxLine(po)}
    ${busy ? '<div class="or-sending">Envoi à cTrader…</div>' : E ? edit : OR.trp && OR.trp.pos === id ? trPanel(id) : `<div class="or-acts">
      ${tile('be', 'lock', 'Break even', lock && Math.abs(sl - e) < 10 ** -dg)}
      ${tile('trail', 'steps', 'Suiveur', trailOn)}
      ${canPilot ? tile('pilot', 'flag', 'Mon plan') : ''}
      ${tile('edit', 'edit', 'Stop / TP')}
      ${tile('chart', 'chart', 'Graph')}</div>
      <div class="or-closes">${cwPlanHtml(t)}${ordHalfVol(Number(po.tradeData.volume), S) ? `<button type="button" class="or-hold sm out" data-hold="phalf" data-pos="${id}" data-ms="900"><span class="or-hold-fill"></span><b>Clôturer ½</b><small>maintiens</small></button>` : '<button type="button" class="or-hold sm off" disabled><b>½ impossible</b><small>lot minimum</small></button>'}<button type="button" class="or-hold sm out" data-hold="pclose" data-pos="${id}" data-ms="900"><span class="or-hold-fill"></span><b>Clôturer tout</b><small>maintiens</small></button></div>`}
  </div>`;
}
function ordOrdCard(o) {
  const id = String(o.orderId), S = OR.spec[Number(o.tradeData.symbolId)] || { digits: 2, name: '' }, dg = ordDg(S), d = ordSide(o.tradeData.tradeSide), lots = S.lotSize ? Number(o.tradeData.volume) / S.lotSize : NaN;
  const px = Number(o.limitPrice || o.stopPrice), kind = o.orderType === 2 || o.orderType === 'LIMIT' ? 'limit' : 'stop', t = trades.find(x => x.ctOrd && String(x.ctOrd.orderId) === id);
  const sl = Number(o.stopLoss), tp = Number(o.takeProfit);
  return `<div class="or-pos pend" data-oord="${id}"><div class="or-pos-h"><span class="or-who">${cvIc2(d)}<b>${esc(S.inst || ctInstr(S.name))}</b><small>${ordLotTxt(lots)} lot${lots >= 2 ? 's' : ''}, ordre ${ordKindShort(kind)}</small></span><span class="or-pl" data-odist="${id}">${mlDist(o) || '—'}</span></div>
    <div class="or-facts"><span class="sl"><small>stop</small><b>${sl > 0 ? ordFmt(sl, dg) : 'aucun'}</b></span><span class="pd"><small>entrée</small><b>${ordFmt(px, dg)}</b></span><span class="tp"><small>objectif</small><b>${tp > 0 ? ordFmt(tp, dg) : 'aucun'}</b></span></div>
    ${exWaitLine(exOrd(o), !(sl > 0))}
    ${t ? '<small class="or-note">Ta fiche passera en exécutée au déclenchement</small>' : ''}
    ${typeof folHtml === 'function' ? folHtml(o, '') : ''}${gfCid(o) ? gfCard('c:' + gfCid(o)) : ''}
    ${OR.busy['o' + id] ? '<div class="or-sending">Envoi à cTrader…</div>' : `<div class="or-closes">${exGraphBtn('o' + id)}${t ? `<button type="button" class="or-soft ex-g" data-ex-fiche="${t.id}">Ma fiche</button>` : ''}<button type="button" class="or-hold sm" data-hold="ocancel" data-ord="${id}" data-ms="700"><span class="or-hold-fill"></span><b>Annuler l’ordre</b><small>maintiens</small></button></div>`}</div>`;
}
/* chiffres en direct des cartes (sans redessiner : un champ en cours de saisie reste intact) */
function ordLivePos() {
  if (!OR.sheet || OR.tab !== 'pos') return;
  if (OR.trp) trCalc();
  Object.values(OR.pos).forEach(po => {
    const id = String(po.positionId), S = OR.spec[Number(po.tradeData.symbolId)] || {}, d = ordSide(po.tradeData.tradeSide), q = ordQuote(S.id), px = d > 0 ? q.bid : q.ask;
    const e = Number(po.price), lots = S.lotSize ? Number(po.tradeData.volume) / S.lotSize : NaN, pv = pvMap()[String(S.inst || '').toUpperCase()], R = ordPosR(id, po);
    const el = document.querySelector(`[data-pl="${id}"]`);
    if (el && Number.isFinite(px)) {
      const pts = d * (px - e), m = pv ? pts * lots * pv : NaN, r = Number.isFinite(R) ? pts / R : NaN;
      const mt = Number.isFinite(m) ? ordMoney(m) : `${pts >= 0 ? '+' : '−'}${ordFmt(Math.abs(pts), Math.min(ordDg(S), 1))} pts`;
      liveSet(el, Number.isFinite(r) ? `<b>${r >= 0 ? '+' : '−'}${frN(Math.abs(r), 1)} R</b><small>${mt}</small>` : `<b>${mt}</b>`); /* le R d'abord ; en blanc : la barre dit déjà si tu gagnes */
    }
    const ru = document.querySelector(`[data-rule="${id}"]`);
    if (ru && Number.isFinite(px)) liveSet(ru, ordPosRule(d, e, Number(po.stopLoss), Number(po.takeProfit), px, ordDg(S), !!po.trailingStopLoss));
  });
  mlLive();
}
/* règle d'une position : SL ← entrée → TP, point = prix actuel */
/* la barre seule, sans les prix : lignes de « plusieurs en cours » (61). Prix pas encore reçu : pas de curseur */
function ordPosBar(d, e, sl, tp, px) {
  const v = [e, px, sl > 0 ? sl : NaN, tp > 0 ? tp : NaN].filter(Number.isFinite).map(x => d * x);
  let lo = Math.min(...v), hi = Math.max(...v); if (hi - lo < 1e-9) hi = lo + 1;
  const P = x => (d * x - lo) / (hi - lo) * 100, at = x => P(x).toFixed(1) + '%';
  const seg = (a, b, cls) => `<i class="${cls}" style="left:${Math.min(P(a), P(b)).toFixed(1)}%;width:${Math.abs(P(a) - P(b)).toFixed(1)}%"></i>`;
  const lock = sl > 0 && d * (sl - e) >= 0, up = d * (px - e) >= 0;
  let h = '';
  if (sl > 0) h += seg(sl, e, lock ? 'r-lock' : 'r-sl');
  if (tp > 0) h += seg(e, tp, 'r-tp');
  const on = Number.isFinite(px); if (on) h += seg(e, px, 'r-run ' + (up ? 'w' : 'l'));
  h += `<u style="left:${at(e)}"></u>${lock && sl > 0 && Math.abs(P(sl) - P(e)) > 2 ? `<u class="s" style="left:${at(sl)}"></u>` : ''}${on ? `<b class="r-now" style="left:${at(px)}"></b>` : ''}`;
  return `<div class="or-pr">${h}</div>`;
}
function ordPosRule(d, e, sl, tp, px, dg = 2, trail) {
  const lock = sl > 0 && d * (sl - e) >= 0;
  /* les prix sous la règle, dans son ordre : stop, entrée, objectif. Sans objectif et en gain, le bout de la barre est le prix du moment : il a son étiquette, sinon la dernière se lisait comme la sienne (31/12 : « suiveur » écrit sous le rond) */
  const L = [sl > 0 ? [sl, 'sl' + (lock ? ' safe' : ''), trail ? 'suiveur' : lock ? 'stop protégé' : 'stop'] : [NaN, 'sl', 'stop'], [e, 'e', 'entrée'], tp > 0 ? [tp, 'tp', 'objectif'] : d * (px - e) > 0 ? [px, 'px', 'prix'] : null].filter(Boolean);
  if (lock && sl > 0 && d * (sl - e) > 0) L.sort((a, b) => d * (a[0] - b[0])); /* stop passé devant l'entrée : les prix se lisent dans l'ordre de la barre */
  /* trois étiquettes : celle du milieu se place sous son trait (124 px = la première, une demie, deux écarts), sans jamais recouvrir ses voisines */
  const V = L.map(x => x[0]), ok = L.length === 3 && V.every(Number.isFinite), at = ok ? d * (V[1] - V[0]) / (Math.abs(V[2] - V[0]) || 1) * 100 : 0, sp = `<i style="flex-basis:max(0px,calc(${at.toFixed(1)}% - 124px))"></i>`;
  return `${ordPosBar(d, e, sl, tp, px)}<div class="or-facts${ok ? ' at' : ''}">${L.map(([p, c, l], k) => `${ok && k === 1 ? sp : ''}<span class="${c}"><small>${l}</small><b>${Number.isFinite(p) ? ordFmt(p, dg) : 'aucun !'}</b></span>`).join('')}</div>`;
}

/* ---------- pilote de sortie ---------- */
function ordPilRec(ex, d, e, sl0, fid, symId) { return { m: ex.m, d: ex.d || 1, be: ex.be || 1, at: ex.at || 2, dir: d, e, sl0, fid: fid || '', sym: Number(symId), step: ex.m === 'trail' && (ex.d || 1) === 1 ? 2 : 0, alert: '', tries: 0 }; }
function ordPilotPrepare(cid, T, X, F) {
  const sent = (CT.orSent || {})[cid]; const ex = T ? T.exit : sent && sent.exit; if (!ex || ex.m === 'tp' || !F || !F.posId) return;
  /* 1 R = la distance écrite dans l'ordre (le robot lit la même) ; sans elle, le stop de départ. Le 28/12, une entrée du robot relue plus tard prenait son stop DÉJÀ MONTÉ : R minuscule, stop collé au prix. */
  const d = T ? X.d : sent.d, e = Number(F.entry), pl = OR.pos[F.posId] && ordPlanPo(OR.pos[F.posId]), sl0 = pl && pl.R > 0 ? e - d * pl.R : Number(F.sl); if (!(Math.abs(e - sl0) > 0)) return;
  const fid = T ? (T.fid === '__new' ? '' : T.fid) : sent.fid;
  if ((CT.orPil || {})[F.posId] || (sent && sent.pil)) return; /* déjà créé (ou arrêté par toi) : on ne le recrée pas */
  const P = { ...(CT.orPil || {}), [F.posId]: ordPilRec(ex, d, e, sl0, fid, T ? X.S.id : (OR.pos[F.posId]?.tradeData?.symbolId)) };
  const SS = { ...(CT.orSent || {}) }; if (SS[cid]) SS[cid] = { ...SS[cid], pil: F.posId };
  ctSave({ orPil: P, orSent: SS }).catch(() => { }); ordEnsure();
}
/* stop en place ; aucun (retiré dans cTrader) = infiniment loin, donc le plan le repose. Avant (24/12), le pilote notait « fait » sans rien poser. */
const ordSlOf = (po, d) => Number(po.stopLoss) > 0 ? Number(po.stopLoss) : -d * Infinity;
const ordPilotList = () => Object.entries((CT && CT.orPil) || {}).filter(([, p]) => p.step < 2);
const ordPilAct = p => p.m === 'trail' ? p.d - 1 : p.at;
const ordPilDist = p => p.m === 'trail' ? p.d : p.at;
async function ordPilotSave(id, patch) { const P = { ...(CT.orPil || {}) }; if (!P[id]) return; P[id] = { ...P[id], ...patch }; await ctSave({ orPil: P }); }
/* à chaque prix : break even, puis activation du suiveur à la bonne distance (stop jamais en arrière) */
async function ordPilotTick(symId) {
  for (const [id, p] of ordPilotList()) {
    if (p.sym !== symId || OR.busy['pil' + id] || OR.busy[id]) continue; /* tu es en train de modifier cette position : ton geste d'abord */
    const po = OR.pos[id]; if (!po || OR.vag[id]) continue; /* `vag` : stop pas encore connu */
    if (po.trailingStopLoss) { await ordPilotSave(id, { step: 2 }); continue; } /* le suiveur tourne déjà chez cTrader (posé par le robot, ou par toi) : on n'y touche plus */
    const q = ordQuote(symId), d = p.dir, px = d > 0 ? q.bid : q.ask, R = Math.abs(p.e - p.sl0); if (!Number.isFinite(px) || !(R > 0)) continue;
    const g = d * (px - p.e) / R, cur = ordSlOf(po, d), S = OR.spec[symId] || {}, dg = ordDg(S), tick = 10 ** -dg;
    let job = null;
    if (p.m === 'betrail' && p.step < 1 && g >= p.be) job = d * (ordBE(p.e, d, dg) - cur) > tick / 2 ? { sl: ordBE(p.e, d, dg), trail: false, step: 1, lab: `🔒 Pilote : break even posé à +${frR(p.be)}` } : { step: 1 };
    else if (g >= ordPilAct(p) && d * (px - cur) >= ordPilDist(p) * R * 0.999) { const s = ordRound(px - d * ordPilDist(p) * R, dg); job = { sl: d * (s - cur) > 0 ? s : cur, trail: true, step: 2, lab: `🪜 Pilote : suiveur activé chez cTrader (${frR(ordPilDist(p))} du prix)` }; }
    if (!job) continue;
    if (job.sl === undefined) { await ordPilotSave(id, { step: job.step }); continue; }
    if (p.tries > 0 && Date.now() - (p.lastTry || 0) < 8000) continue; /* après un refus : on réessaie toutes les 8 s, 3 fois */
    OR.busy['pil' + id] = 1;
    try {
      await ordAmendPos(id, { sl: job.sl, trail: job.trail });
      await ordPilotSave(id, { step: job.step, alert: '', tries: 0 });
      ordVib([15, 30, 15]); toast(job.lab);
      const t = ordFicheOf(id); if (t) { OR.lastFiche[id] = Date.now(); await ordFicheStop(t, ordSlNow(id, job.sl), job.lab, 'gestion'); }
    } catch (e) {
      const n = (p.tries || 0) + 1;
      await ordPilotSave(id, { tries: n, lastTry: Date.now(), alert: n >= 3 ? 'Le pilote n’arrive pas à modifier le stop : ' + ordHuman(e) : '' });
      if (n === 3) toast('🤖 ' + ordHuman(e), true);
    } finally { delete OR.busy['pil' + id]; ordRenderSoft(); }
  }
}
/* appli rouverte : ce que ton plan aurait déjà fait, d'après le meilleur prix atteint depuis l'entrée (bougies M1) */
async function ordPilotCatchUp() {
  const L = ordPilotList(); if (!L.length || !OR.c) return;
  for (const [id, p0] of L) {
    let p = p0, po = OR.pos[id]; if (!po) continue;
    const t0 = Number(po.tradeData?.openTimestamp) || 0, now = Date.now(); if (!t0) continue;
    const bars = [];
    try {
      for (let from = Math.max(t0 - 6e4, now - 72 * 36e5); from < now; from += 24 * 36e5) {
        const br = await OR.c.send(CT_PT.BARS, { ctidTraderAccountId: Number(CT.acc), symbolId: p.sym, period: 1, fromTimestamp: Math.floor(from), toTimestamp: Math.floor(Math.min(now, from + 24 * 36e5)) }, 20000);
        (br.trendbar || []).forEach(b => { const lo = Number(b.low) / 1e5; bars.push({ ts: b.utcTimestampInMinutes * 6e4, lo, hi: lo + Number(b.deltaHigh || 0) / 1e5 }); });
      }
    } catch { continue; }
    for (let i = 0; i < 12 && !(ordQuote(p.sym).bid > 0); i++) await new Promise(r => setTimeout(r, 250)); /* le prix de maintenant, pas celui d'avant la coupure */
    p = (CT.orPil || {})[id]; po = OR.pos[id]; /* relus après l'attente : le pilote, cTrader ou toi avez pu bouger le stop entre-temps */
    if (!p || p.step >= 2 || !po || po.trailingStopLoss || OR.busy[id] || OR.busy['pil' + id]) continue;
    const d = p.dir, R = Math.abs(p.e - p.sl0); if (!(R > 0)) continue;
    let best = p.e; bars.filter(b => b.ts >= t0) /* minutes complètes après l’entrée : la minute d’entrée peut contenir des prix d’avant */.forEach(b => { const f = d > 0 ? b.hi : b.lo; if (d * (f - best) > 0) best = f; });
    const gB = d * (best - p.e) / R, cur = ordSlOf(po, d), S = OR.spec[p.sym] || {}, dg = ordDg(S), tick = 10 ** -dg;
    let want = cur, step = p.step;
    if (p.m === 'betrail' && gB >= p.be) { const be = ordBE(p.e, d, dg); if (d * (be - want) > 0) want = be; step = Math.max(step, 1); }
    if (gB >= ordPilAct(p)) { const s = best - d * ordPilDist(p) * R; if (d * (s - want) > 0) want = s; }
    want = ordRound(want, dg);
    OR.busy['pil' + id] = 1; /* le pilote « à chaque prix » attend la fin du rattrapage */
    try {
    if (step !== p.step) await ordPilotSave(id, { step });
    if (!Number.isFinite(want) || d * (want - cur) <= tick / 2) continue;
    const q = ordQuote(p.sym), px = d > 0 ? q.bid : q.ask;
    if (!Number.isFinite(px)) continue; /* pas de prix : le pilote reprendra au premier */
    if (d * (px - want) <= 0) {
      await ordPilotSave(id, { alert: `Ton plan aurait dû te sortir : stop prévu ${ordFmt(want, dg)}, le prix est à ${ordFmt(px, dg)}. À toi de décider (Clôturer tout).` });
      toast('🤖 Pendant ton absence, ton plan de sortie aurait dû te sortir : regarde « En cours ».', true); continue;
    }
    try {
      await ordAmendPos(id, { sl: want, trail: false });
      const lab = `🤖 Pilote (rattrapage) : stop remonté à ${ordFmt(want, dg)} d’après le meilleur prix atteint`;
      toast(lab); const t = ordFicheOf(id); if (t) await ordFicheStop(t, ordSlNow(id, want), lab, 'gestion');
    } catch (e) { await ordPilotSave(id, { alert: 'Rattrapage impossible : ' + ordHuman(e) }); }
    } finally { delete OR.busy['pil' + id]; }
  }
  ordRenderSoft();
}

/* ---------- graphique : positions, ordres et ticket dessinés, placement au doigt ---------- */
function ordChartDirty() { if (typeof CV !== 'undefined' && CV.on && typeof cvDirty === 'function') cvDirty(); }
/* le ticket se dessine sur l'instrument affiché (onglet Nouvel ordre, pas encore envoyé) */
const ordTicketOnChart = () => typeof CV !== 'undefined' && CV.on && OR.sheet && OR.tab === 'new' && OT && !['done', 'sending'].includes(OT.state) && String(OT.inst).toUpperCase() === String(CV.inst || '').toUpperCase();
/* lignes du ticket qu'on peut attraper : entrée, stop, objectif (couleur propre à chacune) */
function ordTicketLines() {
  if (!ordTicketOnChart() || OT.ln || (OT.wait && OT.pick === 'line')) return []; /* sur ligne : dessin parallèle à la ligne (lnChartDraw), rien à attraper */
  const X = ordState(OT), L = [], R = X.d && Number.isFinite(X.dist) && X.dist > 0, G = k => OT.lk[k] ? lkGeo(OT.lk[k], OT.inst) : null, gi = k => { const g = G(k); return g ? ' ' + lnIc(g) : ''; };
  if (Number.isFinite(X.ref)) L.push({ k: 'price', p: X.ref, g: G('price'), col: ORC.e, lab: X.mkt ? 'Entrée' : `Entrée${gi('price') || (X.kind === 'limit' ? ' limite' : X.kind === 'stop' ? ' stop' : '')}` });
  if (Number.isFinite(X.sl)) L.push({ k: 'sl', p: X.sl, g: G('sl'), col: ORC.sl, lab: `Stop${OT.lk.sl && OT.lk.sl.m > 0 ? ` ligne +${lkMTxt(OT.lk.sl.m, X.dg)}` : gi('sl')}${R && Number.isFinite(X.risk) ? ' ' + ordMoney(-X.risk) : ''}` });
  if (Number.isFinite(X.tp) && OT.exit.m === 'tp') L.push({ k: 'tp', p: X.tp, g: G('tp'), col: ORC.tp, lab: `TP${gi('tp')}${Number.isFinite(X.rr) && X.rr > 0 ? ' ' + frN(X.rr, 1).replace(',0', '') + ' R' : ''}` });
  return L;
}
/* échelle du graphique élargie pour que l'entrée, le stop et l'objectif du ticket soient toujours visibles (figée pendant un glissé) */
/* l'échelle s'élargit UNE fois pour montrer entrée, stop et objectif (ouverture, changement de sens / de mode / de ligne),
   puis ne bouge plus pendant les réglages : la ligne réglée bouge, pas les autres (une ligne qui sort de l'écran = étiquette au bord) */
function ordChartRange() {
  if (OR.drag) return OR.drag.range;
  if (ordPicking()) { /* on attend un toucher : tes lignes proches du prix entrent dans l'écran (une fois, l'échelle ne bouge plus ensuite) */
    const key = OT.inst + CV.ut + OT.pick + OT.side + cvDrList().length; if (OR.pickFit && OR.pickFit.key === key) return OR.pickFit.v;
    if (!CV.drAll || !CV.bars.length) return null;
    const B = CV.bars.slice(-60), ref = CV.last, span = Math.max(...B.map(b => b.h)) - Math.min(...B.map(b => b.l)), X = ordState(OT);
    const v = [X.ref, X.sl, X.tp, ...cvDrVis().flatMap(d => cvEdges(d)).map(l => { const p = l.type === 'h' || cvLong(l) || Number.isFinite(lnAt(l, Date.now(), CV.inst)) ? lkAt({ did: l.id, geo: l }, CV.inst) : NaN; return Number.isFinite(p) || !l.b ? p : l.b.p; }).filter(p => Math.abs(p - ref) <= 1.1 * span)].filter(Number.isFinite);
    if (OT.side && (OT.pick === 'sl' || OT.pick === 'tp')) v.push(X.ref + (OT.pick === 'sl' ? -1 : 1) * OT.side * .38 * span); /* de la place du côté où ce niveau doit aller : sans ça, le prix au ras du bord ne laissait nulle part où toucher */
    OR.pickFit = { key, v }; return v.length ? v : null;
  }
  OR.pickFit = null;
  if (!ordTicketOnChart()) { OR.fit = null; return OR.posFit && OR.posFit.inst === String(CV.inst || '').toUpperCase() ? OR.posFit.v : null; } /* « Graph » d'une position : ses niveaux dans l'échelle */
  if (OR.fit && OR.fit.inst === OT.inst) return OR.fit.v;
  const X = ordState(OT), v = [X.ref, X.sl, X.tp].filter(Number.isFinite);
  if (!X.d || v.length < 2) return v.length ? v : null; /* pas encore complet : on recalera quand il le sera */
  OR.fit = { inst: OT.inst, v }; return v;
}
function ordArrow(x, y, PW, PH, po, d) { /* moment de l'entrée : une flèche sur sa bougie */
  const ts = Number(po.tradeData.openTimestamp), ex = ts > 0 && CV.bars.length && ts >= CV.bars[0].t ? cvX(cvIdxT(ts)) : NaN, ey = y(Number(po.price));
  if (ex > 6 && ex < PW - 6 && ey > 10 && ey < PH - 10) { x.save(); x.fillStyle = ORC.e; x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex - 5.5, ey + d * 10); x.lineTo(ex + 5.5, ey + d * 10); x.closePath(); x.fill(); x.stroke(); x.restore(); }
}
function ordChartDraw(x, y, PW, PH, dg) {
  if (typeof CV === 'undefined' || !CV.on) return;
  if (typeof lnChartDraw === 'function') lnChartDraw(x, PW, PH); /* passages numérotés, lignes armées, ticket sur ligne */
  scBand(x, y, PW); /* mode scalp : ta zone préparée (85) */
  const inst = String(CV.inst || '').toUpperCase(), lines = [];
  const many = !phSolo() && mlLines(lines, x, y, PW, PH); ML.hits = []; /* deux et plus sur cet instrument : une étiquette chacun, stop et objectif pour celui que tu touches (61) */
  if (!phSolo() && !many) Object.values(OR.pos).forEach(po => {
    const S = OR.spec[Number(po.tradeData.symbolId)]; if (!S || String(S.inst).toUpperCase() !== inst) return;
    const d = ordSide(po.tradeData.tradeSide), lots = Number(po.tradeData.volume) / S.lotSize;
    lines.push({ p: Number(po.price), col: ORC.e, lab: `${d > 0 ? '▲' : '▼'} ${ordLotTxt(lots)}` });
    ordArrow(x, y, PW, PH, po, d);
    if (Number(po.stopLoss) > 0) lines.push({ p: Number(po.stopLoss), col: ORC.sl, lab: po.trailingStopLoss ? 'Stop suiveur' : 'Stop' });
    if (Number(po.takeProfit) > 0) lines.push({ p: Number(po.takeProfit), col: ORC.tp, lab: 'TP' });
  });
  if (!phSolo() && !many) ordVisOrds().forEach(o => {
    const S = OR.spec[Number(o.tradeData.symbolId)]; if (!S || String(S.inst).toUpperCase() !== inst) return;
    const d = ordSide(o.tradeData.tradeSide);
    lines.push({ p: Number(o.limitPrice || o.stopPrice), col: ORC.pend, lab: `${d > 0 ? '▲' : '▼'} ${ordLotTxt(Number(o.tradeData.volume) / S.lotSize)} attend`, dash: true });
    if (OR.posFit) { if (Number(o.stopLoss) > 0) lines.push({ p: Number(o.stopLoss), col: ORC.sl, lab: 'Stop', dash: true, w: 1 }); if (Number(o.takeProfit) > 0) lines.push({ p: Number(o.takeProfit), col: ORC.tp, lab: 'TP', dash: true, w: 1 }); } /* « Graph » d'un ordre en attente */
  });
  if (!phSolo()) rsLines(lines);
  lines.push(...phLines());
  /* ticket : zones de risque (rouge) et d'objectif (vert), lignes épaisses avec poignée ⇕ */
  const TL = ordTicketLines();
  if (TL.length) {
    const X = ordState(OT), sl = TL.find(l => l.k === 'sl'), tp = TL.find(l => l.k === 'tp'), e = TL.find(l => l.k === 'price');
    x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip();
    const pl = l => l.g ? lnPx(l.g, PW) : lnPxFlat(l.p, PW), zone = (a, b2, c) => lnBand(x, pl(a), pl(b2), c);
    if (e && sl && X.d && X.d * (e.p - sl.p) > 0) { zone(e, sl, 'rgba(255,92,108,.15)'); if (OT.lk.sl && OT.lk.sl.m > 0) lkBand(x, OT.lk.sl, OT.inst, PW); }
    if (e && tp && X.d && X.d * (tp.p - e.p) > 0) zone(e, tp, 'rgba(59,199,139,.13)');
    x.restore();
    TL.forEach(l => lines.push({ ...l, dash: !(OR.drag && OR.drag.k === l.k), w: OR.drag && OR.drag.k === l.k ? 3 : 2, grip: true }));
  }
  const m = CV.yMap; OR.grips = []; if (!m) return;
  x.save(); x.font = '600 10.5px system-ui,sans-serif'; x.textBaseline = 'middle';
  const edge = {}, put = [], far = { u: [], d: [] }; /* put : étiquettes déjà posées, jamais l'une sur l'autre ; far : positions hors de l'écran, comptées au bord */
  lines.forEach(L => {
    if (!Number.isFinite(L.p)) return;
    if (L.mk && !L.sel && (L.p < m.lo || L.p > m.hi)) { if (!L.tick) far[L.p > m.hi ? 'u' : 'd'].push(L); return; }
    if (L.tick) { const yt = Math.round(y(L.p)) + .5; x.globalAlpha = .75; x.strokeStyle = L.col; x.lineWidth = 2; x.beginPath(); x.moveTo(PW - 18, yt); x.lineTo(PW, yt); x.stroke(); x.globalAlpha = 1; return; }
    const obl = L.g && L.g.type !== 'h'; /* niveau sur une oblique : c'est elle qui se colore, l'étiquette donne son prix maintenant */
    if (obl) { x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip(); lnStroke(x, lnPx(L.g, PW), L.col, L.w ? L.w + 1.2 : 3); x.restore(); }
    if (L.p < m.lo || L.p > m.hi) { /* hors de l'écran : une étiquette au bord, flèche vers le niveau */
      const up = L.p > m.hi, k = up ? 'u' : 'd', n = edge[k] = (edge[k] || 0) + 1; /* plusieurs niveaux du même côté : empilés */
      const s0 = `${up ? '↑' : '↓'} ${L.lab} ${cvFit(L.p)}`, tw = x.measureText(s0).width + 12, yo = up ? (CV.shot ? 58 : 12) + (n - 1) * 20 : PH - 12 - (n - 1) * 20 - (CV.shot || !$('srBtn') || !$('srBtn').offsetHeight ? 0 : 42); /* au-dessus du bouton « Second regard », jamais dessous */
      const xx = up && OR.sheet ? 54 : miX(yo - 9, yo + 9) || 6; /* à gauche : l'échelle et les étiquettes des lignes sont à droite */
      x.fillStyle = '#111c2de6'; cvRR(x, xx, yo - 9, tw, 18, 6); x.fill();
      x.fillStyle = L.col; x.textAlign = 'left'; x.fillText(s0, xx + 6, yo);
      return;
    }
    const yy = Math.round(y(L.p)) + 0.5;
    x.strokeStyle = L.col; x.lineWidth = L.w || 1.2; x.setLineDash(L.dash ? [6, 5] : []); x.globalAlpha = L.a || 1;
    if (!obl) { x.beginPath(); x.moveTo(0, yy); x.lineTo(PW, yy); x.stroke(); } x.setLineDash([]); x.globalAlpha = 1;
    const lab = L.grip ? '⇕ ' + L.lab : L.lab, tw = x.measureText(lab).width + (L.grip ? 16 : 10), h = L.grip ? 26 : 16;
    let xx = PW - tw - 6;
    /* deux étiquettes trop proches en hauteur : la suivante se range à gauche, chacune reste attrapable */
    if (L.grip) OR.grips.forEach(g => { if (Math.abs((g.y0 + g.y1) / 2 - yy) < h + 2 && xx + tw > g.x0 - 4) xx = g.x0 - 4 - tw; });
    else { for (let i = 0; i < 8 && put.some(b => Math.abs(b.y - yy) < 17 && xx < b.x1 + 4 && xx + tw > b.x0 - 4); i++) xx = Math.min(...put.filter(b => Math.abs(b.y - yy) < 17).map(b => b.x0)) - 4 - tw; put.push({ x0: xx, x1: xx + tw, y: yy }); if (L.mk) ML.hits.push({ k: L.mk, x0: xx, x1: xx + tw, y0: yy - h / 2, y1: yy + h / 2 }); }
    const on = L.grip || L.on; x.fillStyle = on ? L.col : '#111c2df2'; cvRR(x, xx, yy - h / 2, tw, h, L.grip ? 9 : 6); x.fill();
    x.fillStyle = on ? '#05080f' : L.txt || L.col; x.textAlign = 'left'; x.fillText(lab, xx + 6, yy);
    if (L.grip) OR.grips.push({ k: L.k, p: L.p, x0: xx, x1: xx + tw, y0: yy - h / 2, y1: yy + h / 2 }); /* seule l'étiquette s'attrape (à sa demande) */
    if (typeof cvTag === 'function') cvTag(x, cvFit(L.p), yy, L.col, '#05080f');
  });
  mlEdges(x, far, edge, PH);
  x.restore();
}
/* aimant d'un prix sous le doigt : tes lignes horizontales d'abord, puis haut / bas / ouverture / clôture des bougies */
function ordMagnet(px, py, obl) { /* obl : niveau glissé en hauteur → il s'accroche aussi au prix qu'une oblique (ou un bord de canal) a maintenant */
  let best = null;
  (typeof cvDrVis === 'function' ? cvDrVis() : []).flatMap(d => cvEdges(d)).forEach(l => { const cut = cvCut(l); if (cut && cut < Date.now()) return; /* bord raccourci : on ne s'accroche pas à ce qu'on ne voit pas */ const p = l.type === 'h' ? l.a.p : obl && (cvLong(l) || Number.isFinite(lnAt(l, Date.now(), CV.inst))) ? lkAt({ did: l.id, geo: l }, CV.inst) : NaN; if (!Number.isFinite(p)) return; const dy = Math.abs(cvYp(p) - py); if (dy <= (l.type === 'h' ? 16 : 9) && (!best || dy < best.dy)) best = { p, dy, mag: true, kind: 'ta ligne', why: 'ta ligne', ln: l }; });
  if (best) return best;
  const s = cvSnap(px, py); return s ? { p: s.p, mag: s.mag, kind: s.kind, why: s.mag ? s.kind + ' de bougie' : '' } : null;
}
/* le graphique se range au-dessus du ticket. Pas pendant qu'on tire une étiquette : le ticket change de taille (stop qui quitte sa ligne), le graphique
   se décalait sous le doigt et le stop sautait d'une vingtaine de points. La place est refaite au lâcher. */
function ordFitH() { if (OR.drag) return; document.body.style.setProperty('--or-h', (OR.sheet ? $('orPanel').offsetHeight : 0) + 'px'); }
/* glisser une ligne du ticket : attrapée UNIQUEMENT par son étiquette colorée (⇕ …) ; capturé avant les autres gestes */
function ordChartGestures(cv) {
  let drag = null;
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => {
    if (drag) { e.stopImmediatePropagation(); return; }
    if (!CV.yMap || (OT && OT.pick)) return;
    if (!ordTicketLines().length || !(OR.grips || []).length) return;
    const p = pt(e); if (p.x > cvPW()) return;
    /* seulement sur l'étiquette colorée (marge de 6 px pour le doigt) : ailleurs, le graphique se manipule librement */
    let best = null;
    OR.grips.forEach(g => { if (p.x < g.x0 - 6 || p.x > g.x1 + 6 || p.y < g.y0 - 6 || p.y > g.y1 + 6) return; const dy = Math.abs((g.y0 + g.y1) / 2 - p.y); if (!best || dy < best.dy) best = { ...g, dy }; });
    if (!best) return;
    drag = { id: e.pointerId, ref: best.k === 'sl' && OT.lk.sl || null, k: best.k, off: p.y - cvYp(best.p), moved: false, p0: p, v0: OT[best.k], lk0: OT.lk, bad0: lvBad(OT, best.k, best.p) };
    OR.drag = { k: best.k, range: [CV.yMap.lo, CV.yMap.hi] }; $('orPanel').style.minHeight = $('orPanel').offsetHeight + 'px'; /* le ticket ne rapetisse pas non plus : rien ne bouge */
    try { cv.setPointerCapture(e.pointerId); } catch { }
    e.stopImmediatePropagation(); ordVib(10); cvDirty();
  }, { capture: true });
  cv.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    e.stopImmediatePropagation();
    const p = pt(e), yy = p.y - drag.off; if (!drag.moved && Math.abs(p.y - drag.p0.y) < 4) return;
    if (!drag.moved) { drag.moved = true; if (drag.k === 'price' && OT.type === 'mkt') { OT.type = 'px'; OT.typeAuto = false; ordRenderNew(); } } /* l'entrée au marché tirée devient un ordre à un prix */
    const free = OT.mode === 'plan' || drag.k !== 'price', sn = ordMagnet(p.x, yy, free); if (!sn) return;
    /* pas de loupe (à sa demande) : le prix exact est déjà dans l'étiquette à droite */
    const was = OT.lk[drag.k] ? OT.lk[drag.k].did : '', K0 = drag.k === 'sl' ? 'price' : 'sl', to = free && sn.ln && !(OT.lk[K0] && OT.lk[K0].did === sn.ln.id) ? sn.ln : null;
    if (drag.ref && !(to && to.id !== drag.ref.did)) { /* stop déjà sur sa ligne, tiré DERRIÈRE elle : il y reste accroché, l'écart devient sa respiration (devant elle : il s'en détache, comme avant) */
      const raw = lkAt({ ...drag.ref, m: 0 }, OT.inst), D = OT.mode === 'plan' ? sgn2(ordNum(OT.price) - raw) : OT.side, m = to ? 0 : D * (raw - sn.p);
      if (D && m >= 0) { const back = !OT.lk.sl; if (back) OT.lk = { ...OT.lk, sl: { ...drag.ref } }; lkSetM(OT, m); drag.mg = 1; if (back || $('or_lkM')) ordRenderNew(); else ordCalc(); cvDirty(); return; }
    }
    drag.mg = 0; const keepM = drag.k === 'sl' && to ? lkRefM({ lk: { sl: OT.lk.sl || drag.ref }, inst: OT.inst }, 'sl', to) : null;
    ordSetField(drag.k, ordRaw(sn.p, ordDg(OT.spec)));
    if (to) OT.lk = { ...OT.lk, [drag.k]: keepM || lkRefOf(to) }; /* lâché sur une ligne : il la suit ; tiré ailleurs : il s'en détache */
    if ((to ? to.id : '') !== was) { ordVib(10); ordRenderNew(); }
    cvDirty();
  }, { capture: true });
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    e.stopImmediatePropagation();
    const k = drag.k, moved = drag.moved, mg = drag.mg, D0 = drag; drag = null; OR.drag = null; $('orPanel').style.minHeight = ''; requestAnimationFrame(ordFitH);
    if (moved && !D0.bad0 && k !== 'price') { /* lâché du mauvais côté : refusé et dit, le niveau revient où il était */
      const bad = lvBad(OT, k, ordState(OT)[k]); if (bad) { OT.lk = D0.lk0; OT[k] = D0.v0; OT.state = ''; ordVib(20); ordRenderNew(); cvDirty(); toast(bad.replace('touche de l’autre côté', 'il revient où il était'), true); return; }
    }
    if (moved) { ordVib(12); if (OT.lk[k]) { if (k === 'sl' && !OT.pick) { OT.foc = 'sl'; ordRenderNew(); } toast(mg && OT.lk.sl.m > 0 ? `Stop ${lkMTxt(OT.lk.sl.m, ordDg(OT.spec))} pts derrière ta ligne : il la suit` : `${LK_LAB[k]} sur ${lnName(lkGeo(OT.lk[k], OT.inst))} : il la suit`); } }
    cvDirty();
  };
  cv.addEventListener('pointerup', up, { capture: true }); cv.addEventListener('pointercancel', up, { capture: true });
}
/* le ticket attendait une ligne et tu viens de la tracer : c'est elle, pas besoin de la retoucher */
function ordLineDrawn(d) {
  if (!ordPicking()) return;
  if (cvIsZone(d) || cvIsBox(d)) { CV.sel = null; toast('Touche maintenant le bord que tu veux utiliser.'); return; }
  if (!cvIsLine(d)) return;
  CV.sel = null; ordTapGuard(); if (OT.pick === 'line') lnBind(OT, d); else ordPickLine(d);
}
/* le ticket attend un toucher sur le graphique : couleur du niveau attendu (les lignes utilisables s'éclairent) */
const ordPicking = () => ordTicketOnChart() && OT.pick ? ({ sl: ORC.sl, tp: ORC.tp })[OT.pick] || ORC.e : '';
/* le niveau attendu est posé sur une ligne */
function ordPickLine(l) {
  const T = OT, k = T.pick, dg = ordDg(T.spec);
  if (k === 'price' && T.mode !== 'plan') { /* ticket : une horizontale = un prix ; une oblique = entrée sur ligne */
    if (l.type !== 'h') { lnBind(T, l); return; }
    T.pick = ''; T.type = 'px'; T.typeAuto = false; T.price = ordInp(ordRaw(l.a.p, dg)); T.state = ''; ordVib(12); ordNextStep(T); ordRender(); return;
  }
  if (!lkSet(T, k, l)) return;
  T.pick = ''; ordVib([10, 30, 14]);
  if (T.mode === 'plan') { ordPlanSide(); T.pick = ordPlanNext(T); T.mgNow = k === 'sl'; if (k === 'sl' && !T.pick) T.foc = 'sl'; ordRender(); return; }
  ordNextStep(T); T.mgNow = k === 'sl'; if (k === 'sl' && !T.pick) T.foc = 'sl'; ordRender(); /* pas de message : la ligne prend sa couleur et le ticket la nomme */
}
/* le ticket commence à attendre un niveau : le graphique se range, et son message vert ne cache plus l'endroit à toucher.
   Échelle réglée à la main sans place du côté du niveau (moins d'un quart de l'écran) : elle redevient automatique, sinon il n'y a nulle part où toucher. */
function ordPickRoom() {
  cvBare(); document.querySelectorAll('#toastBox .toast:not(.err)').forEach(x => { if (!x.querySelector('.t-act')) x.remove(); });
  const y = CV.ym, k = OT.pick, r = lvRef(OT); if (!y || !OT.side || !['sl', 'tp'].includes(k) || !Number.isFinite(r)) return;
  const up = (k === 'tp') === (OT.side > 0); if ((up ? y.mid + y.span / 2 - r : r - y.mid + y.span / 2) < .25 * y.span) CV.ym = null;
}
function ordPickStart(k) {
  if (!OT) return;
  OT.foc = k === 'line' ? 'price' : k;
  if (OT.pick === k) { OT.pick = ''; ordRender(); ordChartDirty(); return; }
  OT.pick = k;
  if (!CV.on) chartOpen();
  if (CV.inst !== OT.inst) cvSet(OT.inst, CV.ut);
  ordRender(); ordChartDirty();
}
/* un toucher sur le graphique en mode placement : tes lignes horizontales d'abord (aimant), puis les bougies */
/* le ticket change de taille juste après un toucher sur le graphique : le « clic » de ce même toucher ne doit jamais tomber sur un bouton apparu sous le doigt (▼ Vendre…) */
function ordTapGuard() { /* la barre des UT et les outils aussi : ils remontent avec le ticket, un toucher en bas du graphique changeait d'UT tout seul (26/12) */
  OR.tapAt = Date.now(); const L = [$('orPanel'), ...(CV.el ? CV.el.querySelectorAll('.cv-top,.cv-dock') : [])].filter(Boolean); if (!L.length) return;
  L.forEach(p => { p.style.pointerEvents = 'none'; }); clearTimeout(OR.tapT); OR.tapT = setTimeout(() => L.forEach(p => { p.style.pointerEvents = ''; }), 450);
}
function ordPickOnLn(best) {
  const T = OT, k = T.pick, L = lvRef(T); if (!Number.isFinite(L)) return true;
  { const bad = lvBad(T, k, best.p, L); if (bad) { ordVib(20); toast(bad, true); return true; } }
  lkOff(T, k); T.pick = ''; T.ln[k === 'sl' ? 'slD' : 'tpD'] = ordInp(String(lkPts(Math.abs(best.p - L), ordDg(T.spec)))); T.state = ''; T.foc = ''; ordVib(12); ordRender();
  return true;
}
function ordChartTap(px, py) {
  if (OR.sheet && OT && OT.pick) ordTapGuard();
  if (!OR.sheet || !OT || !OT.pick || !CV.yMap || px > cvPW()) return false;
  const hit = cvDrHit(px, py), onLn = hit && cvLineOf(hit.d, hit.edge);
  if (OT.pick === 'line') { if (onLn) lnBind(OT, onLn); else toast('Touche une ligne déjà tracée, ou trace-la avec le crayon.'); return true; }
  if (onLn) { ordPickLine(onLn); return true; }
  const best = ordMagnet(px, py); if (!best) return false;
  if (OT.ln) return ordPickOnLn(best); /* entrée sur ligne : un prix touché donne une distance */
  const k = OT.pick, dg = ordDg(OT.spec);
  { const bad = lvBad(OT, k, best.p); if (bad) { ordVib(20); toast(bad, true); return true; } }
  OT.pick = ''; lkOff(OT, k);
  if (k === 'price') { OT.type = 'px'; OT.typeAuto = false; }
  OT[k] = ordInp(ordRaw(best.p, dg)); OT.state = '';
  if (OT.mode === 'plan') { /* le stop dit le sens ; puis le niveau suivant encore vide */
    ordPlanSide(); OT.pick = ordPlanNext(OT); ordVib(12); ordRender(); return true;
  }
  ordNextStep(OT); ordVib(12); ordRender(); ordChartDirty(); /* pas de message : le niveau est tracé, chiffré sur sa case, et le graphique demande la suite */
  return true;
}

/* geste de la fiche (break even, stop en gain) sur une position reliée : d'abord chez cTrader, puis dans la fiche.
   null = pas de position à modifier (on note seulement) ; false = refusé (rien n'est noté). */
async function ordAmendFromFiche(t, sl) {
  if (!ordAvail() || !t || !t.ct || !t.ct.posId || isClosed(t)) return null;
  const id = String(t.ct.posId);
  try {
    await ordFresh(id); if (!OR.pos[id]) await ordReconcile();
    const po = OR.pos[id]; if (!po) return null;
    const S = await ordSpecById(po.tradeData.symbolId), v = ordRound(ordNum(sl), ordDg(S)), cur = Number(po.stopLoss), tk = 10 ** -ordDg(S) / 2;
    if (Math.abs(cur - v) < tk) return true;
    if (cur > 0 && ordSide(po.tradeData.tradeSide) * (v - cur) < -tk) { await ordFicheStop(t, cur, `Stop vu chez cTrader : ${ordRaw(cur, ordDg(S))}`, 'cTrader'); toast(`Ton stop est déjà mieux placé chez cTrader, à ${ordFmt(cur, ordDg(S))}. Rien n’a été changé.`); return false; } /* monté sans la fiche (robot, suiveur, cTrader) : elle apprend le vrai, il ne redescend pas (29/12) */
    await ordAmendPos(id, { sl: v }); ordVib(15); return true;
  } catch (e) { toast('cTrader : ' + ordHuman(e) + ' Rien n’a été changé.', true); return false; }
}

/* graphique : changer d'instrument emmène le ticket libre (prix remis à zéro, sens et sortie gardés) */
function ordOnChartInst(inst) {
  if (!OR.sheet || !OT || OT.fid || OT.inst === inst || ['sending', 'done'].includes(OT.state)) return;
  ordDraftFlush(); OT = ordDraftGet(inst) ? ordDraftOpen(inst) : ordNewTicket({ inst, side: OT.side, type: OT.type, exit: OT.exit }); ordRender(); ordLoadSpec();
}

/* ---------- réglages ---------- */
function ordSettingsHtml() {
  if (!ctReady()) return '';
  const sw = (k, on, t, d, c = '') => `<label class="sr tg ${c}"><span><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span><input type="checkbox" data-ord-set="${k}" ${on ? 'checked' : ''}><i></i></label>`;
  const perm = CT.ordPerm === 'ro' ? '<em class="tc-bad">Clé en lecture seule : refais-la avec l’accès « Trading ».</em>' : CT.ordPerm === 'ok' ? '<em class="tc-ok">Droit de trading vérifié.</em>' : 'Droit de trading pas encore vérifié (au 1er ordre).';
  return sw('ordOn', CT.ordOn !== false, 'Passer mes ordres depuis l’appli', `Ticket, positions, pilote de sortie. ${perm}`)
    + (CT.live ? sw('ordLive', CT.ordLive, 'Autoriser les ordres sur ce compte RÉEL', 'De l’argent réel peut partir.', 'warn') : '')
    + sw('lineCut', CT.lineCut !== false, 'Désarmer à la ligne d’arrêt', 'Quand ta journée la touche, les entrées qui attendent encore sont retirées. Appli fermée aussi, avec le robot')
    + sw('resOn', CT.resOn !== false, 'Réserve', 'Plus assez de place sous ta ligne d’arrêt : l’entrée est gardée de côté et s’arme seule quand la place revient. Appli fermée aussi, avec le robot version 6')
    + sw('spGuard', CT.spGuard !== false, 'Attendre si le spread est trop large', 'Pas d’entrée sur ligne tant qu’il dépasse le quart de ton stop')
    + flHtml()
    + sw('cvPlan', CT.cvPlan !== false, 'Mes idées sur le graphique', 'L’entrée de chaque idée en cours, à toucher pour voir son stop et son objectif')
    + sw('autoShot', CT.autoShot !== false, 'Photos automatiques', 'Une photo du graphique à l’entrée et à la sortie de chaque position')
    + `<div class="sr col"><span><b>Robot cloud</b><small>Il fait, appli fermée, ce que l’appli fait ouverte : break even, suiveur, entrée sur ligne.</small></span>${ordRobotHtml() || `<small>${CT.robotSeen ? 'Connexion à cTrader…' : 'Pas encore installé. Une fois sur un PC (fichier robot/LISEZMOI.md du dépôt), puis tout se pilote depuis cTrader sur ton téléphone.'}</small>`}</div>`;
}
document.addEventListener('change', async e => {
  const i = e.target.closest('[data-ord-set]'); if (!i) return;
  if (['ordLive', 'ordOn'].includes(i.dataset.ordSet) && !i.checked) { /* éteint : dire ce qui est déjà chez cTrader ou chez le robot, et qui peut encore partir */
    const n = lnList().filter(s => s.orderId || s.robot || s.pk).length + ordListOrds().filter(arMine).length + rsList().filter(r => r.rob).length;
    if (n) toast(n > 1 ? `${n} entrées sont déjà chez cTrader et peuvent encore partir. Retire-les dans Ordre, En cours.` : 'Une entrée est déjà chez cTrader et peut encore partir. Retire-la dans Ordre, En cours.', true);
  }
  await ctSave({ [i.dataset.ordSet]: i.checked });
  if (typeof ctRender === 'function') ctRender();
  ordEnsure(); gfSoon(50); if (typeof updatePrepareStatus === 'function') try { updatePrepareStatus(); } catch { }
});
/* pilote en attente (break even, activation du suiveur) : la connexion se rouvre seule tant que l'appli est visible */
setInterval(() => { try { ordEnsure(); } catch { } }, 15000);
