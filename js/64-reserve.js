/* ==========================================================================
   64 — LA RÉSERVE (25/12, 17 h 38 puis 17 h 50, sa demande : « l'entrée en réserve s'arme seule, si de l'exposition est dispo, sinon tout est en pause »)
   · Plus assez de place sous la ligne d'arrêt du jour → l'entrée est gardée ICI : rien n'est posé chez cTrader, rien ne peut partir.
   · La place revient (break even, stop en gain, clôture ; même après une perte s'il en reste assez) → elle s'arme seule, et l'appli le dit.
   · La place disparaît (une autre position est prise) → la dernière armée retourne en réserve, retrait confirmé par cTrader.
     Seulement ce que CETTE appli a armé quand il y avait la place : jamais une entrée forcée par un appui de 2 s, ni un ordre posé ailleurs.
   · Place = ligne d'arrêt − pertes du jour − exposé − tout ce qui attend déjà (donc au pire, tout ensemble). Une place inconnue = pas de place.
   · Plusieurs en réserve : dans l'ordre qu'il choisit, la première qui tient. Une entrée déjà armée garde sa place.
   · En pause : journée finie ou arrêtée, pause après perte ou état chaud, gage, nombre de positions du jour atteint. Une entrée de la veille attend un « Toujours valable ».
   · Prix déjà passé, ligne cassée : elle ne s'arme pas, c'est écrit. Appli fermée : robot v6 (plus bas) ; sans lui, elle reste en réserve.
   `CT.orRes` = { id: R } ; R.st : res (en réserve) · go (envoi en route) · armed (chez cTrader ou sur sa ligne) · in (devenue une position).
   Jamais deux ordres : ligne = armée en UNE écriture, ordre = noté avant de partir puis retrouvé par son commentaire (`rsSettle`).
   ========================================================================== */
const RS = { busy: false, t: 0, C: null, sync: 0, sig: '', eye: {} };
const rsAll = () => Object.values((CT && CT.orRes) || {});
const rsList = () => rsAll().filter(r => r.st === 'res' || r.st === 'go').sort((a, b) => a.rank - b.rank || a.at - b.at);
const rsGet = id => ((CT && CT.orRes) || {})[id] || null;
const rsOfFid = fid => fid ? rsList().find(r => r.fid === fid) || null : null;
const rsOn = () => typeof ordOn === 'function' && ordOn() && dataLoaded && !!CT && CT.resOn !== false;
async function rsSave(id, patch) { const A = { ...(CT.orRes || {}) }, cur = A[id]; if (!cur) return null; if (patch) { if (Object.keys(patch).every(k => JSON.stringify(cur[k]) === JSON.stringify(patch[k]))) return cur; A[id] = { ...cur, ...patch }; } else delete A[id]; RS.C = null; await ctSave({ orRes: A }); return A[id] || null; }

/* ---------- la place ---------- */
/* entrées confiées au robot depuis un autre appareil : leur lot et leur stop sont dans leur plan */
const rsAlien = () => Object.values(OR.ord).filter(o => ordIsCarrier(o) && ordParked(o) && !cidMine(ordCid(o)) && !(rsIsOrd(o) && rsHeld(o) !== false)).map(o => { const p = ordCmt(o).split('/'), pv = exPv(exSpec(o).inst), v = Number(p[4]) * Number(p[5]) * pv; return v > 0 ? v : NaN; });
function rsRoom() {
  const E = exNow(), al = rsAlien(), grow = exSum(lnList().map(s => Math.max(0, (ordNum(s.slD0) || 0) - (ordNum(s.slD) || 0)) * s.lot * exPv(s.inst))); /* stop accroché à une ligne : compté à sa plus grande distance */
  return { E, lim: E.lim, unk: E.unk + al.filter(v => !Number.isFinite(v)).length, room: E.lim - E.loss - E.lock - E.eur - E.wait - grow - exSum(al) - exSum(rsAll().filter(r => r.st === 'go').map(rsRisk)) };
}
/* LE ROBOT ET LA RÉSERVE UN JOUR PROTÉGÉ : il compte la place depuis zéro, pas depuis le sommet du jour. Il armerait une entrée alors qu'une perte vient de ramener la journée près de son plancher.
   Ligne montée = l'appli garde la réserve elle-même (même chemin que « robot arrêté »), et lui redonne demain.
   Robot v11 (01/01) : il connaît la règle (fin de « TP-ligne », `arUpTxt`) et compte comme l'appli. « Désarmer à la ligne d'arrêt » éteint = pas de règle envoyée, donc comme avant. */
const rsUp = () => ordRobot11() && CT.lineCut !== false && pgAll().on;
const rsBot = () => ordRobot6() && (pgDayF() === null || rsUp());
const rsRoomC = () => { const k = dataRev; return RS.C && RS.C.k === k && Date.now() - RS.C.at < 700 ? RS.C.v : (RS.C = { at: Date.now(), k, v: rsRoom() }).v; };
const rsRisk = r => { const pv = exPv(r.inst), v = (r.kind === 'px' ? Math.abs(r.px - r.sl) : ordNum(r.ln.slD0)) * r.lot * pv; return v > 0 ? v : NaN; };
/* « une seule des deux » : liens gardés par numéro de réserve (« r:… »), stables d'un armement à l'autre */
const rsStable = k => { const r = k[0] === 'r' ? null : rsAll().find(x => rsKey(x) === k); return r ? 'r:' + r.id : k; };
const rsKey = r => r.rob ? 'c:' + r.cid : r.st !== 'armed' ? '' : r.sid ? 's:' + r.sid : 'c:' + r.cid;
const rsNow = k => k.startsWith('r:') ? (r => r ? rsKey(r) : '')(rsGet(k.slice(2))) : k;
const rsMates = r => [...new Set([...(r.duo || []), ...rsAll().filter(x => (x.duo || []).includes('r:' + r.id)).map(x => 'r:' + x.id)])];
function rsCost(r) { const v = rsRisk(r), m = Math.max(0, ...rsMates(r).map(rsNow).filter(k => k && gfLive(k)).map(exKey).filter(Number.isFinite)); return Math.max(0, v - m); }
/* une position vient de s'ouvrir ou de se fermer et n'est pas encore comptée : on ne calcule rien dessus */
function rsBlind() {
  const op = new Set([...trades.filter(t => t.ct && t.ct.posId && isExec(t) && !isClosed(t) && !ctOther(t)).map(t => String(t.ct.posId)), ...opAsk().map(p => String(p.id))]);
  if (Object.keys(OR.pos).some(id => !op.has(id))) return 'J’attends que ta nouvelle position soit comptée';
  return [...op].some(id => !OR.pos[id]) ? 'J’attends le résultat de la position qui vient de se fermer' : '';
}
/* tout est en pause ? day = plus rien aujourd'hui */
function rsHold(R0 = rsRoomC()) {
  if (CT.resOn === false) return { t: 'Réserve éteinte dans les Réglages' };
  if (ordNoLive()) return { t: 'Compte réel : ordres désactivés (Réglages)', day: 1 };
  const lim = R0.lim, d = dayStats(), mp = dayMaxPos(), over = dayOverInfo(), G = gageActive(), p = Math.max(pauseLeft(), lossPauseLeft());
  if (!(lim > 0)) return { t: 'Pas de ligne d’arrêt réglée : je ne connais pas ta place' };
  if (R0.E.F !== null && R0.E.loss + R0.E.lock >= lim - .004) return { t: pgBlock(), day: 1 };
  if (R0.E.loss >= lim - .004) return { t: 'Ligne d’arrêt du jour touchée', day: 1 };
  if ((settings.dayLog || {})[todayKey()]) return { t: 'Ta journée est arrêtée', day: 1 };
  if (over.length) return { t: `Journée terminée : ${over[0][2]}`, day: 1 };
  if (G) return { t: 'Gage en cours', day: 1 };
  if (mp && d.n >= mp) return { t: mp > 1 ? `Tes ${mp} positions du jour sont prises` : 'Ta position du jour est prise', day: 1 };
  if (mp && d.n + lnList().length + ordListOrds().length >= mp) return { t: `Déjà ${mp} prises ou armées, ton maximum du jour` };
  if (p > 0) return { t: `Pause, encore ${p} min` };
  return R0.unk ? { t: 'Une position ou un ordre sans stop : je ne peux pas compter ta place' } : null;
}

/* ---------- le ticket : manque-t-il de la place ? ---------- */
const rsAsk = (T, X) => Math.max(0, X.risk - (T.duo ? Math.max(0, ...duoOpp(T).map(exKey).filter(Number.isFinite)) : 0));
const rsFits = (T, X) => { if (!rsOn() || !OR.c || OR.rec !== OR.gen || !(X.risk > 0)) return false; const Z = rsRoom(); return Z.lim > 0 && !Z.unk && rsAsk(T, X) <= Z.room + .5; };
function rsTk(T, X) {
  if (!rsOn() || !T || T.mode === 'plan' || X.mkt || !X.d || !(X.risk > 0) || !OR.c || OR.rec !== OR.gen) return null;
  const Z = rsRoomC(); if (!(Z.lim > 0) || Z.unk) return null;
  const cost = rsAsk(T, X); if (cost <= Z.room + .5 || X.risk > Z.lim - Z.E.loss - Z.E.lock + .5) return null; /* elle tient, ou même seule elle ne tiendrait pas aujourd'hui */
  const H = rsHold(Z); if (H && H.day) return null;
  return { miss: cost - Z.room, cost, left: Math.max(0, Z.room) };
}
function rsHoldHtml(T, X, Z) {
  const hv = X.warn.some(w => w.heavy && !w.room), L = T.ln;
  return `${sfOn(T) ? sfDoneHtml(T) : ''}<div class="rs-tk"><p>${cvIc('box')}<span><b>Il manque ${opEur(Z.miss)}</b><small>Elle s’armera seule dès qu’il y a la place${rsBot() ? ', même appli fermée' : ', appli ouverte'}</small></span></p>
    <button type="button" class="or-hold rsq${hv ? ' heavy' : ''}" data-hold="reserve" data-ms="${hv ? 2000 : 800}"><span class="or-hold-fill"></span><b>${cvIc2(X.d)}Mettre en réserve</b><small>${hv ? 'Maintiens 2 s' : 'Maintiens'}</small></button>
    <button type="button" class="or-hold sm rs-f" data-hold="send" data-ms="2000"><span class="or-hold-fill"></span><b>${L ? 'Armer' : 'Poser'} quand même</b><small>au-delà de ta ligne d’arrêt, 2 s</small></button></div>`;
}
/* tout ce qu'il faut pour armer plus tard, sans rouvrir le ticket */
function rsRec(T, X, more) {
  const id = 'rv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n = v => Number.isFinite(v) ? v : 0;
  return { id, at: Date.now(), day: todayKey(), st: 'res', rank: Math.max(0, ...rsAll().map(r => r.rank || 0)) + 1, inst: T.inst, symId: X.S.id, side: X.d, lot: X.lot, kind: X.ln ? T.ln.kind : 'px', exit: T.exit, fid: T.fid && T.fid !== '__new' ? T.fid : '',
    ...(sfPack(T) ? { sf: sfPack(T) } : {}), ag: T.ag || agSnap(T.t0), duo: T.duo ? duoOpp(T).map(rsStable) : [], hx: T.hx ? { ...T.hx } : null, lk: { ...(T.lk && T.lk.sl ? { sl: T.lk.sl } : {}), ...(T.lk && T.lk.tp && T.exit.m === 'tp' ? { tp: T.lk.tp } : {}) },
    ...(X.ln ? { ln: lnRec(T, X) } : { px: ordRound(X.price, X.dg), sl: ordRound(X.sl, X.dg), tp: T.exit.m === 'tp' ? n(ordRound(X.tp, X.dg)) : 0, stp: X.kind === 'stop' }), dg: X.dg, ...more };
}
/* une entrée armée alors qu'il y avait la place : suivie, pour pouvoir retourner en réserve si la place disparaît */
async function rsTrack(T, X, more) { const r = rsRec(T, X, { st: 'armed', armAt: Date.now(), ...more }); if (!r.fid && more.fid) r.fid = more.fid; const k = rsKey(r), A = Object.fromEntries(Object.entries(CT.orRes || {}).map(([i, x]) => [i, (x.duo || []).includes(k) ? { ...x, duo: x.duo.filter(y => y !== k) } : x])); await ctSave({ orRes: { ...A, [r.id]: r } }); }

async function rsFiche(fid, label, O, cid) {
  const t = fid && trades.find(x => x.id === fid); if (!t) return; const at = new Date().toISOString(), u = { ...t, ctOrd: { ...(t.ctOrd || {}), ...O, ...(cid ? { cid, at } : {}) }, ...(cid && t.ord ? { ord: { ...t.ord, cid, kind: O.kind || t.ord.kind } } : {}), events: [...(t.events || []), ...(label ? [{ date: at, label }] : [])], updated: at };
  await dbPut('trades', u); upsert(trades, u);
}
async function rsPut() {
  const T = OT; if (!T || ['sending', 'done'].includes(T.state) || (CT.orLost && !await ordLostGate(T))) return; const X = ordState(T); if (X.miss.length) { toast(X.miss[0], true); return; } if (sfNext(T)) { toast(SF_Q[sfNext(T)], true); return; }
  const Z = rsTk(T, X); if (!Z) { ordCalc(); toast('La place vient de changer. Regarde, puis maintiens à nouveau.', true); return; }
  T.ag = agSnap(T.t0); if (sfPack(T)) msgOut('noprep', false); T.state = 'sending'; T.errMsg = ''; ordCalc();
  try {
    const r = rsRec(T, X), O = { kind: 'res', status: 'reserve', orderId: '', price: ordRaw(X.ref, X.dg) };
    if (T.from === 'prep' && T.fid) { await saveTrade({ ordered: { ...O, cid: r.id, lot: ordRaw(X.lot, 3), stop: ordRaw(X.sl, X.dg), target: T.exit.m === 'tp' && Number.isFinite(X.tp) ? ordRaw(X.tp, X.dg) : '', exit: T.exit, at: new Date().toISOString() } }); r.fid = (trades.find(t => t.ctOrd && t.ctOrd.cid === r.id) || {}).id || ''; }
    else if (r.fid) await rsFiche(r.fid, 'Mise en réserve : pas assez de place sous ta ligne d’arrêt', O, r.id);
    await ctSave({ orRes: { ...(CT.orRes || {}), [r.id]: r } }); RS.C = null; daRearmed(T);
    T.state = 'done'; T.res = { kind: 'res', d: X.d, lot: X.lot, price: X.ref, sl: X.sl, tp: X.tp, id: r.id, miss: Z.miss, cost: Z.cost, fiche: !!r.fid, ln: X.ln ? r.ln : null }; ordDraftClear(ordSlot(T)); ordVib([30, 50, 30]); ordRenderNew(); renderAll(); ordEnsure(); rsSoon(1500);
  } catch (e) { T.state = 'err'; T.errMsg = ordHuman(e); ordCalc(); toast(T.errMsg, true); }
}
function rsDoneHtml(T, who, facts, act) {
  const r = T.res; return `<div class="or-done pend"><i class="or-done-ic">${cvIc('box')}</i><h3>En réserve</h3>${who}${facts([[r.ln ? 'ligne à' : 'entrée', ordFmt(r.price, ordDg(T.spec)), 'e'], ['prendrait', opEur(r.cost)], ['il manque', opEur(r.miss), 'pd']])}
    <p>${rsBot() ? 'Elle ne peut pas partir pour l’instant. Le robot l’armera dès qu’il y a la place, même appli fermée.' : 'Rien n’est posé chez cTrader. Elle s’armera seule dès qu’il y a la place, tant que l’appli est ouverte.'}</p>${act}`;
}

/* ---------- où en est-elle ? (k : ce qui la retient) ---------- */
const rsDa = (r, by) => r.kind === 'px' ? { id: 'r:' + r.id, by, hit: 0, inst: r.inst, side: r.side, lot: r.lot, kind: 'px', stp: r.stp, px: r.px, sl: r.sl, tp: r.tp, exit: r.exit, lk: r.lk, fid: r.fid } : { ...daOfLine({ ...r.ln, sid: r.id, fid: r.fid, state: 'wait' }, by), id: 'r:' + r.id, fid: r.fid };
function rsFresh(r) { const a = Date.now() - r.at, ut = a < 20 * 36e5 ? 'M5' : a < 3 * 864e5 ? 'M15' : a < 11 * 864e5 ? 'H1' : 'H3', X = RD.C[String(r.inst).toUpperCase() + '|' + ut]; rdBars(r.inst, ut); return !!(X && X.B && !X.err && Date.now() - X.at < 15e4); }
function rsPast(r, full) { /* '' = encore devant nous ; null = pas encore vérifié. Prix suivi sans trou depuis la dernière vérification : pas de bougies à redemander ; `full` = juste avant d'armer, toujours avec les bougies */
  if (r.past) return r.past; const q = ordQuote(r.symId);
  if (r.kind === 'px' && q.ask > 0) { const d = r.side; if (r.stp ? d * ((d > 0 ? q.ask : q.bid) - r.px) >= 0 : d * ((d > 0 ? q.ask : q.bid) - r.px) <= 0) return 'Le prix est déjà passé à ton entrée. Ce n’est plus la même situation.'; }
  if (!full && r.kind === 'px' && q.ask > 0 && Date.now() - (RS.eye[r.id] || 0) < 2e4) { RS.eye[r.id] = Date.now(); return ''; }
  const f = rsFresh(r), X = daState({ ...rsDa(r, ''), at: r.kind === 'px' ? r.at : r.ln.armT }); if (X.st === 'dead') return X.t; if (X.st === '?' || !f) return null;
  if (X.st === 'past' && !(r.kind === 'touch' && r.ln.minN > 0)) return X.t; if (q.ask > 0) RS.eye[r.id] = Date.now(); return ''; /* « dès le 2ᵉ passage » : un premier contact n'est pas l'entrée */
}
function rsSay(r) {
  if (r.st === 'go') return { k: 'go', t: 'Elle s’arme', s: Date.now() - (r.sendAt || 0) < 1e4 ? 'Envoi à cTrader…' : 'Pas de réponse de cTrader. Je vérifie avant tout nouvel envoi' };
  const p = rsPast(r); if (p) return { k: 'past', t: 'Trop tard pour s’armer seule', s: p };
  if (r.day !== todayKey()) return { k: 'ask', t: `Mise en réserve ${daWhen(r.at).replace(/ à .*/, '')}`, s: 'Toujours valable ? Sans ta réponse, elle ne s’arme pas.' };
  const H = rsHold(); if (H) return { k: 'hold', t: 'En pause', s: H.t };
  const c = rsCost(r), Z = rsRoomC(); if (!Number.isFinite(c)) return { k: 'hold', t: 'En pause', s: 'Valeur du point inconnue (Réglages)' };
  if (c > Z.room + .5) return { k: 'room', t: `Il manque ${opEur(c - Z.room)}`, s: r.rob && rsBot() ? 'Le robot l’armera ensuite, même appli fermée' : 'Elle s’armera seule ensuite' };
  if (r.ko && Date.now() < r.koT) return { k: 'err', t: 'cTrader a refusé', s: `${r.ko}. Nouvel essai ${gfClk(r.koT)}.` };
  if (!OR.c) return { k: 'wait', t: 'La place est là', s: 'J’attends la connexion à cTrader' };
  return { k: 'wait', t: 'La place est là', s: rsBlind() || (CT.orLost ? 'Un envoi est resté sans réponse : je vérifie d’abord' : '') || (r.rob ? 'Le robot s’en occupe' : p === null ? 'Je vérifie ce que le prix a fait' : 'Elle s’arme dans un instant') };
}

const rsHot = r => ['ask', 'past'].includes(rsSay(r).k); /* attend une réponse de lui */

/* le biseau ou le triangle dont elle se sert (entrée, stop, objectif) et l'heure où il finit */
const rsFinM = r => { const z = !r.ln && ordRobot10() && rsFin(r); return z ? Math.floor(z.t / 6e4) : 0; }; /* fin écrite dans le plan d'une entrée à un prix (minutes), 0 = aucune */
const rsFin = r => [r.ln && lnFin1(lnGeo(r.ln), r.inst), lkFin(r.ln ? r.ln.lk : r.lk, r.inst, r.exit)].filter(Boolean).sort((a, b) => a.t - b.t)[0] || null;

/* ---------- le moteur ---------- */
const rsCidHas = (x, c) => (ordCmt(x) + ' ').startsWith(`TP-app ${c} `);
const rsNm = r => `${r.inst} : ton ${r.side > 0 ? 'achat' : 'ordre de vente'}`;
async function rsEnd(r, by, label) { if (!rsGet(r.id)) return; if (r.rob || r.pk) await rsPull(r); /* d'abord hors de portée du robot ; refusé = elle reste là */ if (by) await daKeep(rsDa(r, by)).catch(() => { }); if (r.fid) await rsFiche(r.fid, label, { status: 'gone' }); await rsSave(r.id, null); }
async function rsSettle() {
  for (const r0 of rsAll()) {
    let r = rsGet(r0.id); if (!r) continue;
    if (r.st === 'in') { if (Date.now() - r.end > 2 * 864e5) await rsSave(r.id, null); continue; }
    if (r.rob || r.pk) { if (!await rsRob(r)) continue; r = rsGet(r.id); if (!r) continue; } /* chez le robot : on regarde ce qu'il a fait */
    if (r.st === 'armed' && r.sid) {
      const s = (CT.orLines || {})[r.sid]; if (s && lnActive(s)) { if (r.bk && Date.now() - r.bk > 3e4) await rsSave(r.id, { bk: 0 }); continue; }
      if (s && s.state === 'filled') await rsSave(r.id, { st: 'in', end: Date.now() }); else if (r.bk) await rsHome(r); else await rsSave(r.id, null); /* désarmée ou expirée : déjà notée ailleurs */
      continue;
    }
    if (r.st === 'armed' || r.st === 'go') {
      const has = () => Object.values(OR.ord).find(o => rsCidHas(o, r.cid)), pos = () => Object.values(OR.pos).some(p => rsCidHas(p, r.cid)); let o = has();
      if (o) { if (r.st === 'go') await rsArmed(r, o); else if (r.bk && Date.now() - r.bk > 3e4) await rsSave(r.id, { bk: 0 }); continue; }
      if (r.st === 'armed' && Date.now() - (r.armAt || 0) < 4000) continue;
      if (!pos()) { await ordReconcile(); if (OR.rec !== OR.gen) return; o = has(); if (o) { if (r.st === 'go') await rsArmed(r, o); continue; } }
      if (pos() || await lnDealOf({ symId: r.symId, lot: r.lot, side: r.side, armT: r.sendAt || r.armAt, orderId: '', cid: r.cid }, r.sendAt || r.armAt)) { await rsSave(r.id, { st: 'in', end: Date.now() }); continue; }
      if (r.st === 'go' && ordLostWait(r.sendAt)) continue; /* sans réponse : il peut encore arriver, on ne réarme pas avant (`LOST_MS`) */
      if (r.st === 'go' || r.bk) await rsHome(r); else await rsSave(r.id, null);
      continue;
    }
    /* en réserve */
    const t = r.fid && trades.find(x => x.id === r.fid); if (r.fid && (!t || isExec(t) || isClosed(t) || (t.ctOrd && t.ctOrd.cid !== r.id))) { if (r.rob) await rsPull(r); await rsSave(r.id, null); continue; } /* la fiche a été prise autrement, effacée, ou porte une entrée plus récente : jamais deux entrées pour une fiche */
    { const z = rsFin(r); if (z && Date.now() > z.t) { await rsEnd(r, 'fin', `Sortie de la réserve : ton ${z.nm} est fini`); toast(`${rsNm(r)} sort de la réserve, ton ${z.nm} est fini.`); continue; } }
    if (r.ln && Date.now() > r.ln.exp) { await rsEnd(r, 'exp', 'Sortie de la réserve : sa durée est passée'); toast(`${rsNm(r)} sort de la réserve, sa durée est passée.`); continue; }
    if (r.hx && r.hx.at && Date.now() > r.hx.at - 6e4) { await rsEnd(r, 'hx', 'Sortie de la réserve : l’heure de sortie prévue est passée'); toast(`${rsNm(r)} sort de la réserve, son heure de sortie est passée.`); continue; }
    let out = false; for (const k of rsMates(r)) { const m = k.startsWith('r:') ? rsGet(k.slice(2)) : null; if (m) { if (m.st === 'in') { out = true; break; } continue; } if (k.startsWith('r:') || gfLive(k)) continue; if (await gfIn(k)) { out = true; break; } await rsSave(r.id, { duo: (r.duo || []).filter(x => x !== k) }); /* retirée sans être partie : plus de lien */ }
    if (out) { await rsEnd(r, 'duo', 'Sortie de la réserve : l’autre des deux est partie'); toast(`${rsNm(r)} sort de la réserve, l’autre des deux est partie.`); continue; }
    if (!r.past) { const p = rsPast(r); if (p) await rsSave(r.id, { past: p }); }
  }
}
/* de retour en réserve : la fiche aussi */
async function rsHome(r) { if (r.fid) await rsFiche(r.fid, 'De retour en réserve', { kind: 'res', status: 'reserve', orderId: '' }, r.id); await rsSave(r.id, { st: 'res', cid: '', sid: '', sendAt: 0, bk: 0, day: todayKey() }); }
async function rsArmed(r, o) {
  await rsSave(r.id, { st: 'armed', armAt: Date.now(), ko: '', koN: 0 });
  if (r.fid) await rsFiche(r.fid, `La place est revenue : ordre posé chez cTrader à ${ordRaw(r.px, r.dg)}`, { kind: r.stp ? 'stop' : 'limit', status: 'pending', orderId: String(o.orderId || ''), price: ordRaw(r.px, r.dg) }, r.cid);
  rsTell(r);
}
const rsTell = r => { ordVib([30, 60, 30]); toast(`${rsNm(r)} sort de la réserve et s’arme : il y a la place.`); renderAll(); };
async function rsLink(r) { /* « une seule des deux » et l'heure de sortie, sur la nouvelle clé */
  const k = r.sid ? 's:' + r.sid : 'c:' + r.cid, L = rsMates(r).map(rsNow).filter(x => x && gfLive(x)); if (L.length) await ctSave({ orDuo: [...duoAll(), ...L.map(b => ({ a: k, b, inst: r.inst, at: Date.now() }))].slice(-40) }); if (r.hx) await hxSave({ hx: r.hx, inst: r.inst }, k);
}
async function rsArmLine(r) {
  ordGate();
  const sid = 'ln' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), s = { ...r.ln, sid, fid: r.fid, state: 'wait', phase: r.kind === 'retest' ? 'break' : '', orderId: '', cid: '', slD: r.ln.slD0, at: new Date().toISOString(), msg: '', ...(r.sf ? { sf: r.sf } : {}), ag: r.ag };
  await ctSave({ orLines: { ...lnPrune(), [sid]: s }, orRes: { ...CT.orRes, [r.id]: { ...rsGet(r.id), st: 'armed', sid, cid: '', armAt: Date.now() } } }); RS.C = null; /* une seule écriture : jamais à la fois en réserve et armée */
  if (r.fid) await rsFiche(r.fid, `La place est revenue : entrée armée sur ta ligne, ${LN_KIND[r.kind]}`, { kind: 'line', status: 'armed', orderId: '', ln: { kind: s.kind, ut: s.ut, minN: s.minN, sid } }, sid);
  await rsLink({ ...r, sid }); rsTell(r); gfSoon(); setTimeout(() => lnTick().catch(() => { }), 300);
}
async function rsArmPx(r) {
  ordGate();
  const S = await ordSpecById(r.symId), dg = ordDg(S), d = r.side; if (r.lk && (r.lk.sl || r.lk.tp)) await fmFor(r.inst, ...lkGeos(r));
  let sl = r.sl, tp = r.tp; const D0 = Math.abs(r.px - r.sl), vs = r.lk && r.lk.sl ? lkAt(r.lk.sl, r.inst) : NaN, vt = r.lk && r.lk.tp ? lkAt(r.lk.tp, r.inst) : NaN;
  if (d * (r.px - vs) >= D0 / 4 && d * (r.px - vs) <= D0) sl = ordRound(vs, dg); if (d * (vt - r.px) > 0) tp = ordRound(vt, dg); /* leurs lignes ont bougé pendant l'attente ; jamais un stop plus loin que prévu */
  const fin = lkFin(r.lk, r.inst, r.exit), fol = lkFol(r.lk, r.exit, Math.abs(r.px - sl)), cid = 'q' + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6), comment = 'TP-app ' + cid + ordExitTok(r.exit, Math.abs(r.px - sl)), now = Date.now();
  const req = { ctidTraderAccountId: Number(CT.acc), symbolId: S.id, ...(r.stp ? ordStopReq(S, r.px, sl) : { orderType: 2, limitPrice: r.px }), tradeSide: d > 0 ? 1 : 2, volume: ordVol(r.lot, S), stopLoss: sl, label: 'Trading-pilotage', comment, clientOrderId: cid };
  if (tp > 0 && r.exit.m === 'tp') req.takeProfit = tp; if (r.exit.m === 'trail' && r.exit.d === 1) req.trailingStopLoss = true; if (fin) { req.timeInForce = 1; req.expirationTimestamp = Math.round(fin.t); }
  if (ordRobotCut()) await Promise.race([arMark(S), new Promise(z => setTimeout(z, 3000))]).catch(() => { });
  const c = await ordC(); await c.fresh();
  const R1 = rsGet(r.id); if (!R1 || R1.st !== 'res' || OR.rec !== OR.gen || rsStop(R1)) return; /* tout a pu changer pendant ces attentes : dernière vérification, juste avant l'envoi */
  await ctSave({ orRes: { ...CT.orRes, [r.id]: { ...R1, st: 'go', cid, sendAt: now } }, orSent: { ...(CT.orSent || {}), [cid]: { at: new Date(now).toISOString(), fid: r.fid, inst: r.inst, d, lot: r.lot, sl, tp: tp > 0 ? tp : NaN, px: r.px, exit: r.exit, kind: r.stp ? 'stop' : 'limit', rs: r.id, fol, ...(fin ? { fin: fin.nm } : {}), ag: r.ag, ...(r.sf ? { sf: r.sf } : {}) } } }); RS.C = null;
  let R0; try { R0 = await c.send(OR_PT.NEW, req, 20000); ordExec(R0); }
  catch (e) {
    if (e.lost || e.timeout) { R0 = await ordRecover(c, comment); if (!R0) throw e; } /* pas de réponse : `rsSettle` relira cTrader avant toute autre décision */
    else { if (req.orderType === 6 && ordNoSlim(e)) await ctSave({ noSlim: Date.now() }); const n = (r.koN || 0) + 1; await rsSave(r.id, { st: 'res', cid: '', sendAt: 0, ko: ordHuman(e).replace(/\.$/, ''), koN: n, koT: Date.now() + [2, 10, 30][Math.min(2, n - 1)] * 6e4 }); throw e; }
  }
  const g = { ...r, cid }; await rsSettle(); if ((rsGet(r.id) || {}).st === 'armed') { await rsLink(g); folSoon(); gfSoon(); }
}
/* ce qui interdit d'armer maintenant */
const rsStop = r => { RS.C = null; const s = rsSay(r); return s.k !== 'wait' || !OR.c || !!rsBlind() || rsPast(r, 1) !== '' || !!CT.orLost || !!(OT && OT.state === 'sending') || !!OR.hold || Object.keys(LN.go).length > 0; };
/* plus assez de place : la dernière armée revient. Petit dépassement toléré (un stop qui glisse d'un point ne doit pas tout retirer) */
const RS_GAP = 15e3; /* le robot retire les siennes d'abord */
async function rsBack() {
  if (CT.resOn === false || arHitAt() || rsBlind()) return false; const Z = rsRoom(), over = -Z.room; if (Z.unk || !(Z.lim > 0) || over <= Math.max(1, Z.lim * .02)) { RS.ov = 0; return false; }
  if (rsAll().some(x => x.rob && x.st === 'armed')) { RS.ov = RS.ov || Date.now(); if (Date.now() - RS.ov < RS_GAP) return false; }
  const r = rsAll().filter(x => x.st === 'armed' && !x.rob && rsRisk(x) > 0 && !LN.go[x.sid]).sort((a, b) => (b.armAt || 0) - (a.armAt || 0))[0]; if (!r) return false;
  await rsSave(r.id, { bk: Date.now() }); /* noté avant : si l'appli se ferme au milieu, elle revient quand même en réserve */
  try {
    if (r.sid) await lnDisarm(r.sid, 'Retourne en réserve, plus assez de place', 'res');
    else { const o = Object.values(OR.ord).find(x => rsCidHas(x, r.cid)); if (o) await ordCancel(String(o.orderId), true, 'res'); await ordReconcile(); if (Object.values(OR.ord).some(x => rsCidHas(x, r.cid))) throw new Error('cTrader n’a pas retiré l’ordre'); }
    await rsSettle(); if ((rsGet(r.id) || {}).st === 'res') { ordVib([20, 40]); toast(`${rsNm(r)} retourne en réserve : plus assez de place.`); renderAll(); }
  } catch (e) { if (!/vient de se déclencher/.test(e.message) && Date.now() - (RS.koAt || 0) > 6e4) { RS.koAt = Date.now(); toast(`${rsNm(r)} dépasse ta ligne d’arrêt et n’a pas pu être retiré. ${ordHuman(e)}`, true); } }
  return true;
}
async function rsTick() {
  if (RS.busy || !dataLoaded || !CT || !(rsAll().length || (CT.rsMk || []).length) || typeof ordOn !== 'function' || !ordOn() || document.hidden || WIN.off || OR.hold || OR.fly || LN.busy) return; /* OR.fly : un ordre est en route, sa place n'est pas encore comptée */
  if (!OR.c || OR.rec !== OR.gen) { if (rsList().length) ordEnsure(); return; }
  RS.busy = true;
  try {
    await cvDrLoad(); if (!await arBefore() || !OR.c || OR.rec !== OR.gen) return;
    await rsSettle(); if (OR.rec !== OR.gen) return; await rsLinks(); if (await rsHand()) return; if (CT.resOn === false) return;
    const bl = rsBlind(); if (bl) { if (/fermer/.test(bl) && Date.now() - RS.sync > 2e4) { RS.sync = Date.now(); await ctSyncNow(false); } else opSoon(); return; }
    if (await rsBack()) { rsSoon(1200); return; }
    await ordSubNeeded(); const r = rsList().find(x => x.st === 'res' && !x.rob && !x.pk && !(rsBot() && lnRobOk(x) && Date.now() - (x.robKo || 0) > 6e5) && !rsStop(x)); if (!r) return;
    if (r.kind === 'px') await rsArmPx(r); else await rsArmLine(r); rsSoon(1200); /* une à la fois : la suivante se compte avec celle-ci */
  } catch (e) { RS.err = ordHuman(e); } finally { RS.busy = false; rsShow(); }
}
function rsSoon(ms = 300) { clearTimeout(RS.t); RS.t = setTimeout(() => { if (RS.busy) rsSoon(400); else rsTick(); }, ms); }
setInterval(() => { rsTick(); }, 5000);
const rsSig = () => rsList().map(r => { const s = rsSay(r); return [r.id, r.st, r.rank, s.t, s.s].join(':'); }).join('|');
function rsShow() { const g = rsSig(); if (g === RS.sig) return; RS.sig = g; ordRenderSoft(); }

/* ---------- le robot v6 : la réserve appli fermée (25/12, 19 h 37, son accord : « Construit cela mais sans le point 2 ») ----------
   Une entrée en réserve = UN ordre garé très loin (30 % ou 190 % du prix), écrit « TP-app <cid> … R<risque> ». Le robot DÉPLACE ce même ordre pour l'armer, ou le ramène :
   jamais un deuxième, ni de lui ni de l'appli. Tant qu'elle est chez lui (`r.rob`), l'appli regarde seulement (`rsRob`). Arrêté : l'appli la reprend, retrait relu d'abord.
   Son autorisation du jour, dans l'ordre choisi : « TP-place <ligne>,<positions>,<pause>,<série>/<minuit>/<pause jusqu'à>/<cid>.<cid>… » (`rsMark`). Sans elle, rien ne s'arme :
   journée arrêtée, réserve éteinte, entrée de la veille ou prix déjà passé = plus dans la liste. `r.pk` = envoi en cours, noté avant de partir. */
const rsIsOrd = o => /^TP-app \S.* R[\d.]+$/.test(ordCmt(o));
/* très loin = en réserve ; null = prix pas encore reçu */
function rsHeld(o) { const q = ordQuote(o.tradeData.symbolId), m = (q.bid + q.ask) / 2, p = Number(o.limitPrice || o.stopPrice); return m > 0 ? p < .4 * m || p > 1.7 * m : null; }
const rsOrdOf = c => c && Object.values(OR.ord).find(o => rsCidHas(o, c)), rsPosOf = c => c && Object.values(OR.pos).find(p => rsCidHas(p, c));
const rsGeo = s => { const d = lnGeo(s) || s.geo; return JSON.stringify([d.a, d.b, d.ka, d.kb, d.ext, d.tol]); };
async function rsUnlink(k) { const me = k[0] === 'r' ? k.slice(2) : (rsAll().find(r => rsKey(r) === k) || {}).id, my = [k, me && 'r:' + me, me && rsKey(rsGet(me))].filter(Boolean); for (const r of rsAll()) await rsSave(r.id, { duo: r.id === me ? [] : (r.duo || []).filter(x => !my.includes(x)) }); if (k[0] === 'r') await ctSave({ orDuo: duoAll().filter(p => !my.includes(p.a) && !my.includes(p.b)) }); gfSoon(50); }
/* « une seule des deux » : dès que les deux existent chez cTrader, le lien est écrit (et le robot le reçoit) */
async function rsLinks() {
  const add = []; for (const r of rsAll()) { const k = r.st === 'in' ? '' : rsKey(r); if (!k || !gfLive(k)) continue; for (const b of rsMates(r).map(rsNow)) if (b && gfLive(b) && ![...duoAll(), ...add].some(p => (p.a === k && p.b === b) || (p.a === b && p.b === k))) add.push({ a: k, b, inst: r.inst, at: Date.now() }); }
  if (add.length) { await ctSave({ orDuo: [...duoAll(), ...add].slice(-40) }); gfSoon(50); }
}
/* l'autre des deux est-elle partie ? */
async function rsMateIn(r) { for (const k of rsMates(r)) { const m = k[0] === 'r' ? rsGet(k.slice(2)) : null, x = m ? rsKey(m) : k[0] === 'r' ? '' : k; if ((m && m.st === 'in') || (x && await gfIn(x))) return true; } return false; }
/* retirée de chez cTrader, et relu : une erreur = elle y est encore, ou elle vient de partir */
async function rsPull(r) {
  const c = r.cid || r.pk; if (!c) return; await ordC(); let o = rsOrdOf(c); if (!o) { await ordReconcile(); o = rsOrdOf(c); } if (o) { await ordCancel(String(o.orderId), true, 'res'); await ordReconcile(); }
  if (rsPosOf(c)) throw new Error('elle vient de se déclencher.'); if (rsOrdOf(c)) throw new Error('cTrader n’a pas retiré l’ordre.');
  const S = CT.orLines && r.sid && CT.orLines[r.sid]; if (S && S.state === 'held') { const A = { ...CT.orLines }; delete A[r.sid]; await ctSave({ orLines: A }); }
  await rsSave(r.id, { rob: false, pk: '', cid: '', sid: '' });
}
async function rsGive(r) {
  ordGate();
  const S = await ordSpecById(r.symId), dg = ordDg(S), d = r.side, f = v => String(+(+v).toFixed(6)), now = Date.now(), cid = ordTwinCid('v', r.id), risk = rsRisk(r); if (!(risk > 0)) return;
  const R = ` R${f(risk.toFixed(risk < 10 ? 2 : 0))}`, line = !!r.ln, low = line ? d > 0 : (d > 0) !== !!r.stp, D0 = line ? r.ln.slD0 : Math.abs(r.px - r.sl), sid = line ? 'ln' + now.toString(36) + Math.random().toString(36).slice(2, 5) : '', s = line ? { ...r.ln, slD: r.ln.slD0, sid, fid: r.fid } : null; let cm;
  if (line) { await fmFor(r.inst, lnGeo(s), ...lkGeos(s)); cm = lnPlanFit(s, cid, 100 - R.length); }
  else cm = `TP-app ${cid}${ordExitTok(r.exit, D0)} P=${r.stp ? 's' : 'l'},${f(r.px)},${f(r.sl)},${r.exit.m === 'tp' && r.tp > 0 ? f(r.tp) : ''},${f(r.lot)},${Math.floor(r.at / 6e4).toString(36)}${rsFinM(r) ? ',' + rsFinM(r).toString(36) : ''}`;
  if (!cm || (cm + R).length > 100) throw new Error('plan trop long pour le robot');
  if (!(ordQuote(S.id).ask > 0)) { await ordSubNeeded(S.id); for (let i = 0; i < 16 && !(ordQuote(S.id).ask > 0); i++) await new Promise(z => setTimeout(z, 250)); } const q = ordQuote(S.id), m = (q.bid + q.ask) / 2; if (!(m > 0)) throw new Error('Prix pas encore reçu');
  const pk = ordRound(low ? m * .3 : m * 1.9, dg), c = await ordC(); await c.fresh(); const cur = rsGet(r.id); if (!cur || cur.st !== 'res' || cur.rob || cur.pk) return;
  await ctSave({ orRes: { ...CT.orRes, [r.id]: { ...cur, pk: cid, pkAt: now, sid, gj: line ? rsGeo(s) : '', gz: rsFinM(r) } }, orSent: { ...(CT.orSent || {}), [cid]: { at: new Date(now).toISOString(), fid: r.fid, inst: r.inst, d, lot: r.lot, sl: line ? NaN : r.sl, tp: line || !(r.tp > 0) ? NaN : r.tp, ...(line ? { ln: sid } : { px: r.px }), exit: r.exit, kind: line ? 'line' : r.stp ? 'stop' : 'limit', robot: true, rs: r.id, fol: line ? r.ln.lk : lkFol(r.lk, r.exit, D0), ag: r.ag, ...(r.sf ? { sf: r.sf } : {}) } },
    ...(line ? { orLines: { ...lnPrune(), [sid]: { ...s, state: 'held', robot: true, cid, rcid: cid, orderId: '', phase: r.kind === 'retest' ? 'break' : '', at: new Date(now).toISOString(), msg: '', ag: r.ag, ...(r.sf ? { sf: r.sf } : {}) } } } : {}) }); RS.C = null;
  try { ordExec(await c.send(OR_PT.NEW, { ctidTraderAccountId: Number(CT.acc), symbolId: S.id, ...(!line && r.stp ? { ...ordStopReq(S, pk, pk - d * D0) } : { orderType: 2, limitPrice: pk }), tradeSide: d > 0 ? 1 : 2, volume: S.minVol || S.stepVol || 1, stopLoss: ordRound(pk - d * D0, dg), timeInForce: 1, ...(line ? { expirationTimestamp: Math.round(r.ln.exp) } : (z => z ? { expirationTimestamp: Math.round(z.t) } : {})(rsFin(r))), label: 'Trading-pilotage', comment: cm + R, clientOrderId: cid }, 20000)); }
  catch (e) { if (!e.lost && !e.timeout) { if (!line && r.stp && !ordSlimOff() && ordNoSlim(e)) await ctSave({ noSlim: Date.now() }); await rsPull(rsGet(r.id)).catch(() => { }); await rsSave(r.id, { pk: '', sid: '', robKo: Date.now() }); } throw e; } /* sans réponse : `rsRob` relit avant toute autre décision */
  await rsSave(r.id, { pk: '', rob: true, cid, robKo: 0 }); if (r.hx) await hxSave({ hx: r.hx, inst: r.inst }, 'c:' + cid); folSoon(200);
}
/* où en est celle qui est chez le robot ? vrai = en réserve chez lui, les contrôles habituels continuent ; faux = plus rien à faire ce tour-ci */
async function rsRob(r) {
  const c = r.cid || r.pk; let o = rsOrdOf(c); if (!o && !rsPosOf(c)) { await ordReconcile(); if (OR.rec !== OR.gen) return false; o = rsOrdOf(c); }
  if (o && r.pk) { await rsSave(r.id, { pk: '', rob: true, cid: c }); r = rsGet(r.id); if (r.hx) await hxSave({ hx: r.hx, inst: r.inst }, 'c:' + c); }
  const L = r.sid && (CT.orLines || {})[r.sid]; if (L && L.tb && lnActive(L)) return false; /* sa ligne change de main (`lnRest`) : son ordre est retiré exprès */
  if (!o) {
    const po = rsPosOf(c), dl = po ? null : await lnDealOf({ ...(r.ln || {}), sid: r.sid, rcid: '', pk: '', symId: r.symId, lot: r.lot, side: r.side, armT: r.at, orderId: '', cid: c }, r.at), pid = po ? String(po.positionId) : dl ? String(dl.positionId) : '';
    if (pid) { /* partie : une position, ouverte ou déjà refermée */
      if (L && L.state !== 'filled') await ctSave({ orLines: { ...CT.orLines, [r.sid]: { ...L, state: 'filled', robot: false, orderId: '', msg: 'Entrée déclenchée par le robot', end: new Date().toISOString() } } });
      if (r.fid) await rsFiche(r.fid, 'Armée puis déclenchée par le robot', { kind: L ? 'line' : r.stp ? 'stop' : 'limit', status: 'filled', posId: pid, orderId: '' }, c); await rsSave(r.id, { st: 'in', cid: c, rob: false, pk: '', end: Date.now() }); toast(`${rsNm(r)} a été armé par le robot, et il est parti.`); setTimeout(() => ctSyncNow(false), 2500); return false;
    }
    if (r.pk && ordLostWait(r.pkAt)) return false; /* sans réponse : il peut encore arriver */
    if (r.pk) { if (L && L.state === 'held') { const A = { ...CT.orLines }; delete A[r.sid]; await ctSave({ orLines: A }); } await rsSave(r.id, { pk: '', sid: '', robKo: 0 }); return false; } /* l'envoi n'était pas arrivé */
    if (L && lnActive(L) && L.cid !== r.cid) { await rsSave(r.id, { rob: false }); return false; } /* ligne déplacée une fois armée : elle suit maintenant le chemin habituel */
    const known = daList().some(x => ['c:' + c, 'l:' + r.sid].includes(x.id)), mate = await rsMateIn(r), tr = lnTrace(c), tw = tr && lnTraceWhy(tr, r.side), why = mate ? '' : tw ? lnFinWhy(r.ln, tw.t) : L && ['invalid', 'expired'].includes(L.state) ? L.msg || '' : ''; /* la vraie raison : écrite par le robot, ou déjà lue par la ligne */
    if (L && ['held', 'wait', 'placed', 'broken'].includes(L.state)) await ctSave({ orLines: { ...CT.orLines, [r.sid]: { ...L, state: 'expired', robot: false, orderId: '', msg: why || 'Retirée', end: new Date().toISOString() } } });
    await rsSave(r.id, { rob: false, cid: '', pk: '' }); const g = rsGet(r.id); if (known) { if (r.fid) await rsFiche(r.fid, '', { status: 'gone' }); await rsSave(r.id, null); return false; }
    if (tr) await gfDrop(tr).catch(() => { });
    if (why) { await rsEnd(g, '', why); toast(`${rsNm(r)} n’est plus en réserve. ${why}.`); return false; } /* scénario terminé : rien à réarmer */
    const z = rsFin(r); if (!mate && z && Date.now() > z.t - 6e4) { await rsEnd(g, 'fin', r.st === 'armed' ? `Ton ${z.nm} est fini : entrée désactivée` : `Sortie de la réserve : ton ${z.nm} est fini`); toast(`${rsNm(r)} : ton ${z.nm} est fini, l’entrée est désactivée.`); return false; } /* cTrader l'a retirée à l'heure */
    const old = r.ln && Date.now() > r.ln.exp - 6e4; await rsEnd(g, mate ? 'duo' : old ? 'exp' : 'rv', mate ? 'Sortie de la réserve : l’autre des deux est partie' : old ? 'Sortie de la réserve : sa durée est passée' : 'Retirée chez cTrader'); toast(`${rsNm(r)} n’est plus en réserve : ${mate ? 'l’autre des deux est partie' : old ? 'sa durée est passée' : 'son ordre a été retiré chez cTrader'}.`); return false;
  }
  const h = rsHeld(o); if (h === null) { await ordSubNeeded(); return false; }
  if (!rsBot() || !lnRobOk(r) || lnPlanNew(o)) { /* robot arrêté, ou revenu à une ancienne version : l'appli la reprend */
    if (h) { await rsPull(r); return false; } if (L && lnActive(L)) { await rsSave(r.id, { rob: false }); return false; } await rsSave(r.id, { rob: false }); return false;
  }
  if (!h && r.st === 'res') { /* il l'a armée */
    const s = L ? { ...L, state: 'wait', robot: true, orderId: String(o.orderId), cid: c, rcid: c } : null; await ctSave({ orRes: { ...CT.orRes, [r.id]: { ...rsGet(r.id), st: 'armed', armAt: Date.now() } }, ...(s ? { orLines: { ...CT.orLines, [r.sid]: s } } : {}) }); RS.C = null;
    if (r.fid) await rsFiche(r.fid, `La place est revenue : armée par le robot${r.ln ? ' sur ta ligne' : ` à ${ordRaw(r.px, r.dg)}`}`, r.ln ? { kind: 'line', status: 'armed', orderId: String(o.orderId), ln: { kind: r.kind, ut: r.ln.ut, minN: r.ln.minN, sid: r.sid } } : { kind: r.stp ? 'stop' : 'limit', status: 'pending', orderId: String(o.orderId), price: ordRaw(r.px, r.dg) }, r.ln ? r.sid : c); rsTell(r); return false;
  }
  if (h && r.st === 'armed') { /* il l'a ramenée */
    if (L && L.cid === c) await ctSave({ orLines: { ...CT.orLines, [r.sid]: { ...L, state: 'held', orderId: '' } } }); if (r.fid) await rsFiche(r.fid, 'De retour en réserve', { kind: 'res', status: 'reserve', orderId: '' }, r.id); await rsSave(r.id, { st: 'res', day: todayKey() }); toast(`${rsNm(r)} retourne en réserve : plus assez de place.`); renderAll(); return false;
  }
  if (h && r.ln && L && rsGeo(r.ln) !== r.gj) { await rsPull(r); return false; } /* tu as déplacé la ligne : nouveau plan au tour suivant */
  if (h && !r.ln && rsFinM(r) !== (r.gz || 0)) { await rsPull(r); return false; } /* tu as déplacé le biseau de son stop : nouvelle heure de fin, nouveau plan */
  return h;
}
/* ce que l'appli confie, puis l'autorisation du jour */
async function rsHand() {
  const v6 = rsBot(), H = rsHold(); let did = false;
  const r = v6 && !(H && H.day) && CT.resOn !== false && rsList().find(x => x.st === 'res' && !x.rob && !x.pk && lnRobOk(x) && x.day === todayKey() && !x.past && Date.now() - (x.robKo || 0) > 6e5 && (!x.hx || !x.hx.at || x.hx.at > Date.now() + 12e4));
  if (r && rsPast(r) === '') { await rsGive(r); did = true; rsSoon(900); }
  await rsMark(); return did;
}
const rsLossAt = f => Math.max(0, ...trades.filter(t => isClosed(t) && Number(t.close.pnl) < 0 && f(t)).map(closeTsOf));
function rsMarkTxt() {
  const L = rsAll().filter(r => r.rob && r.cid && r.st !== 'in' && !r.past && (r.st === 'armed' || r.day === todayKey())).sort((a, b) => a.rank - b.rank || a.at - b.at), H = rsHold(), lim = dayStopLine(); if (!L.length || CT.resOn === false || !(lim > 0) || (H && H.day)) return '';
  const k = todayKey(), out = t => !(t.ct && t.ct.posId), away = trades.filter(t => isClosed(t) && out(t) && dayOf(closeTsOf(t)) === k).reduce((a, t) => a + (Number(t.close.pnl) || 0), 0), n = trades.filter(t => isExec(t) && out(t) && dayOf(execTsOf(t)) === k).length; /* pris ailleurs : le robot ne le voit pas */
  const mp = dayMaxPos(), mx = mp ? mp - n : 0; if (mp && mx <= 0) return ''; const open = trades.some(t => isExec(t) && !isClosed(t) && out(t)); if (open) return ''; /* une position ouverte hors de cTrader : il ne pourrait pas compter la place */
  const un = Math.max(isRed(acts[0]) ? toTs(acts[0].date) + cfgN('pause') * 6e4 : 0, (x => x ? x + cfgN('lossPause') * 6e4 : 0)(rsLossAt(out))), l = lim + Math.min(0, away); if (!(l > 0)) return '';
  let t = `TP-place ${+l.toFixed(2)},${mx},${cfgN('lossPause')},${cfg0('streak')}${rsUp() ? ',1' : ''}/${Math.round(new Date(k + 'T00:00').getTime() / 6e4).toString(36)}/${(un > Date.now() ? Math.ceil(un / 6e4) : 0).toString(36)}/`; L.forEach((r, i) => { const x = (i ? '.' : '') + r.cid; if (t.length + x.length <= 100) t += x; }); return t;
}
async function rsMark() {
  if (rsUp()) { const r = rsAll().find(x => x.rob); if (r) await arMark(await ordSpecById(r.symId)).catch(() => { }); } /* la règle de sa ligne d'arrêt d'abord : sans elle, le robot v11 n'arme rien */
  const mine = CT.rsMk || [], M = Object.values(OR.ord).filter(o => /^TP-place /.test(ordCmt(o)) && mine.includes(ordCmt(o))), t = rsBot() ? rsMarkTxt() : ''; let ok = t && M.find(o => ordCmt(o) === t);
  if (t && !ok) { const r = rsAll().find(x => x.rob), Z = await ordSpecById(r.symId), q = ordQuote(Z.id); if (!(q.bid > 0)) { await ordSubNeeded(); return; } await ctSave({ rsMk: [...mine, t].slice(-6) }); const e = new Date(); e.setHours(26, 0, 0, 0); const R = await ordParkSend(Z, 1, Math.max(10 ** -ordDg(Z) * 100, q.bid * .02), { comment: t, timeInForce: 1, expirationTimestamp: e.getTime() }); ok = R.order || {}; }
  for (const o of M) if (!ok || String(o.orderId) !== String(ok.orderId)) await gfDrop(o); /* la nouvelle d'abord */
  if (!t && mine.length) await ctSave({ rsMk: [] });
}

/* ---------- ce qu'on en voit ---------- */
const rsPx = r => { if (r.kind === 'px') return r.px; try { return lnAt(lnGeo(r.ln), Date.now(), r.inst); } catch { return NaN; } };
const rsHow = r => r.kind === 'px' ? `${r.stp ? 'ordre stop' : 'ordre limite'}` : `${({ touch: 'au contact', break: 'sur cassure', retest: 'au retour' })[r.kind]}, ${lnGn(r.ln.geo)}`;
function rsRow(r, w = 's') {
  const p = rsPx(r), s = rsSay(r), L = rsList(), n = L.indexOf(r) + 1, hot = ['ask', 'past', 'err'].includes(s.k);
  return mlBtn(w, 'r' + r.id, `${r.inst} en réserve, ${s.t}`, `<span class="ml-w"><b>${cvIc2(r.side)}${esc(r.inst)}</b><small>${mlLots(r.lot)}</small></span><span class="ml-m"><b>${Number.isFinite(p) ? pxTxt(+p.toFixed(p >= 1000 ? (r.kind === 'px' ? r.dg : 0) : 5)) : '—'}</b><small>${esc(rsHow(r))}</small></span><span class="ml-v"><b>${opEur(rsRisk(r))}</b><small>${L.length > 1 ? `${n === 1 ? '1ʳᵉ' : n + 'ᵉ'} à s’armer` : (exPc(rsRisk(r)) && exPc(rsRisk(r)) + ' si prise')}</small></span>`, `<span class="ml-n ${hot ? 'w' : ''}"><b>${esc(s.t)}</b>. ${esc(s.s)}</span>`, 'pend rsv');
}
function rsCard(r) {
  const s = rsSay(r), L = rsList(), n = L.indexOf(r), p = rsPx(r), pt = v => ordFmt(v, v < 10 ? 1 : 0) + ' pts', tpD = r.kind === 'px' ? Math.abs(r.tp - r.px) : lnTpD(r.ln), slD = r.kind === 'px' ? Math.abs(r.px - r.sl) : r.ln.slD0, Z = rsRoomC();
  const act = s.k === 'ask' ? '<button type="button" class="rs-go" data-rs="ok">Oui, toujours valable</button>' : s.k === 'past' ? '<button type="button" class="rs-go" data-rs="re">La revoir</button>' : '';
  return `<div class="or-pos pend rsv" data-rsc="${r.id}"><div class="or-pos-h"><span class="or-who">${cvIc2(r.side)}<b>${esc(r.inst)}</b><small>${mlLots(r.lot)}, ${esc(rsHow(r))}</small></span><span class="or-pl"><b>${opEur(rsRisk(r))}</b><small>${exPc(rsRisk(r)) ? exPc(rsRisk(r)) + ' si prise' : 'de risque'}</small></span></div>
    <p class="ln-st">${cvIc('box')}<span><b>${esc(s.t)}</b><small>${esc(s.s)}</small></span></p>
    ${s.k === 'room' ? `<div class="rs-b" aria-hidden="true"><i style="width:${Math.max(2, Math.min(100, 100 * Math.max(0, Z.room) / rsCost(r))).toFixed(0)}%"></i></div><p class="ex-l">${opEur(Math.max(0, Z.room))} de libres sur les ${opEur(rsCost(r))} qu’elle prendrait</p>` : ''}
    <div class="or-facts"><span class="sl"><small>stop</small><b>${r.kind === 'px' ? pxTxt(r.sl) : pt(slD)}</b></span><span class="pd"><small>entrée</small><b>${Number.isFinite(p) ? pxTxt(+p.toFixed(r.dg)) : '—'}</b></span><span class="tp"><small>objectif</small><b>${r.exit.m !== 'tp' ? 'suiveur' : tpD > 0 && (r.kind !== 'px' || r.tp > 0) ? (r.kind === 'px' ? pxTxt(r.tp) : `${frN(tpD / slD, 1).replace(',0', '')} R`) : 'aucun'}</b></span></div>
    <small class="or-note">${r.rob ? 'Elle ne peut pas partir pour l’instant. Dans cTrader tu verras un petit ordre très loin du prix : n’y touche pas.' : 'Rien n’est posé chez cTrader. Elle s’arme seulement appli ouverte.'}</small>${rsMates(r).length ? `<div class="or-fol"><span>Une seule des deux, avec <b>${rsMates(r).map(x => gfNm(x)).join(' et ')}</b></span><button type="button" class="linkbtn" data-rs="unduo">délier</button></div>` : ''}${act}
    <div class="or-closes">${exGraphBtn('r' + r.id)}${r.fid ? `<button type="button" class="or-soft ex-g" data-ex-fiche="${r.fid}">Ma fiche</button>` : ''}${L.length > 1 && n > 0 ? '<button type="button" class="or-soft ex-g" data-rs="up">En premier</button>' : ''}<button type="button" class="or-hold sm" data-hold="rsoff" data-rid="${r.id}" data-ms="700"><span class="or-hold-fill"></span><b>Retirer</b><small>maintiens</small></button></div></div>`;
}
async function rsOff(id) { const r = rsGet(id); if (!r) return; if (r.st !== 'res') { toast('Elle est en train de s’armer. Regarde « En cours ».', true); return; } try { await rsEnd(r, 'me', 'Retirée de la réserve par toi'); toast('Retirée de la réserve.'); } catch (e) { toast('Pas retirée : ' + ordHuman(e), true); } rsSoon(200); ordRenderPos(); renderAll(); }
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-rs]'); if (!b || b.disabled) return; const r = rsGet((b.closest('[data-rsc]') || {}).dataset?.rsc); if (!r || r.st !== 'res') return; e.stopPropagation(); ordVib(10); b.disabled = true; const a = b.dataset.rs;
  if (a === 'ok') { await rsSave(r.id, { day: todayKey() }); rsSoon(100); }
  else if (a === 'up') { await rsSave(r.id, { rank: Math.min(...rsAll().map(x => x.rank)) - 1 }); toast(`${r.inst} : elle s’armera la première, dès qu’elle tient.`); rsSoon(100); }
  else if (a === 'unduo') { await rsUnlink('r:' + r.id); toast('Elles ne sont plus liées : les deux peuvent partir.'); rsSoon(100); }
  else if (a === 're') { const d = rsDa(r, 'rv'); try { await rsEnd(r, 'rv', 'Sortie de la réserve pour la revoir'); } catch (e) { toast('Pas encore : ' + ordHuman(e), true); return; } ordClose(); daGo(d); return; }
  ordRenderPos(); renderAll();
});
/* sur le graphique : discrète, un pointillé gris et « en réserve » ; stop et objectif une fois choisie */
function rsLines(lines) {
  if (ordTicketOnChart()) return; const I = String(CV.inst || '').toUpperCase();
  rsList().filter(r => String(r.inst).toUpperCase() === I).forEach(r => { const p = rsPx(r), on = ML.s === 'r' + r.id, d = r.side; if (!Number.isFinite(p)) return; lines.push({ p, col: '#9fb0c6', lab: `${d > 0 ? '▲' : '▼'} ${ordLotTxt(r.lot)} en réserve`, dash: true, w: on ? 2 : 1, a: on ? 1 : .6 });
    if (on) { const sl = r.kind === 'px' ? r.sl : p - d * r.ln.slD0, tp = r.kind === 'px' ? r.tp : p + d * lnTpD(r.ln); lines.push({ p: sl, col: ORC.sl, lab: 'Stop', dash: true, w: 1 }); if (tp > 0 && r.exit.m === 'tp') lines.push({ p: tp, col: ORC.tp, lab: 'TP', dash: true, w: 1 }); } });
}
