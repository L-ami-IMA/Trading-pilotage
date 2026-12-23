/* ==========================================================================
   39. D'OÙ VIENT UNE POSITION, COMMENT ELLE S'EST FERMÉE (23/12)
   Défaut vu par lui : une entrée sur ligne désarmée, puis une position rapide sans fiche ; l'appli proposait de la relier à la fiche désarmée,
   puis disait « fermée à la main » et « gain mérité ». Désormais :
   · l'appli garde ce qu'elle a vu de chaque position (CT.orSeen) et relit chez cTrader les ordres d'une position fermée (2183) :
     commentaire d'origine, stop et objectif réels, fermée par un niveau ou à la main. Des faits, plus des suppositions. Tant que cTrader n'a pas répondu, la fiche le dit ;
   · un ordre parti de l'appli SANS fiche ne se fait jamais proposer une fiche ; une fiche désarmée ou annulée n'est jamais proposée ;
   · une fiche déjà mal reliée se répare en une touche : « Séparer ».
   ========================================================================== */
const OG_KEEP = 150;
const ogOf = id => ((CT && CT.orSeen) || {})[String(id)] || null;
let ogT = 0;
/* à chaque nouvelle d'une position ouverte : son commentaire et ses niveaux, tant qu'on les voit */
function ogMemo(po) {
  if (!CT || !po || po.positionId == null) return;
  const id = String(po.positionId), m = ogOf(id) || {}, c = String(po.tradeData?.comment || ''), sl = Number(po.stopLoss) || 0, tp = Number(po.takeProfit) || 0, tr = !!po.trailingStopLoss;
  if (m.by || (m.cmt || '') === (c || m.cmt || '') && (m.sl || 0) === (sl || m.sl || 0) && (m.tp || 0) === (tp || m.tp || 0) && !!m.tr === tr && m.at) return;
  ogPut(id, { at: Date.now(), cmt: c || m.cmt || '', sl: sl || m.sl || 0, tp: tp || m.tp || 0, sl0: m.sl0 || sl || 0, tr });
}
function ogPut(id, v) {
  const A = { ...(CT.orSeen || {}), [id]: { ...(ogOf(id) || {}), ...v } }, K = Object.keys(A);
  if (K.length > OG_KEEP) K.sort((a, b) => (A[a].at || 0) - (A[b].at || 0)).slice(0, K.length - OG_KEEP).forEach(k => delete A[k]);
  CT.orSeen = A; clearTimeout(ogT); ogT = setTimeout(() => ctSave({ orSeen: CT.orSeen }).catch(() => { }), 300);
}
/* ordres d'une position, du plus récent au plus ancien → ce qu'il faut en retenir */
function ogRead(L, p) {
  const d = sgn(p.dir), done = o => [2, 'ORDER_STATUS_FILLED', 'FILLED'].includes(o.orderStatus) || Number(o.executedVolume) > 0, ty = o => ({ MARKET: 1, LIMIT: 2, STOP: 3, STOP_LOSS_TAKE_PROFIT: 4 })[o.orderType] || Number(o.orderType), n = v => Number(v) > 0 ? Number(v) : 0;
  const by = (k, d0) => { const id = p.oids && p.oids[k]; return (id && L.find(o => String(o.orderId) === id)) || d0; }; /* le n° de la transaction est certain ; sinon, ce que l'ordre dit de lui-même */
  const op = by('op', L.filter(o => !o.closingOrder && done(o)).pop()), cl = by('cl', L.find(o => o.closingOrder && done(o))), lv = L.find(o => ty(o) === 4 && (n(o.limitPrice) || n(o.stopPrice) || n(o.stopLoss) || n(o.takeProfit)));
  const rel = (o, k, s) => o && n(o[k]) ? +(p.entry + s * d * Number(o[k]) / 1e5).toFixed(p.digits || 2) : 0;
  const tp = lv ? n(lv.limitPrice) || n(lv.takeProfit) : 0, sl = lv ? n(lv.stopPrice) || n(lv.stopLoss) : 0, sl0 = op ? n(op.stopLoss) || rel(op, 'relativeStopLoss', -1) : 0;
  return { cmt: String(op?.tradeData?.comment || ''), tp: tp || (op ? n(op.takeProfit) || rel(op, 'relativeTakeProfit', 1) : 0), sl: sl || sl0, sl0, tr: !!(lv && lv.trailingStopLoss), by: !cl ? '' : cl.isStopOut ? 'out' : ty(cl) === 4 ? 'lvl' : 'hand' };
}
/* n° des ordres qui ont ouvert et fermé la position : ses transactions les donnent toujours */
function ogOids(id) { const D = Object.values((CT && CT.deals) || {}).filter(x => String(x.positionId) === String(id) && ctOk(x)).sort((a, b) => a.executionTimestamp - b.executionTimestamp), o = x => x ? String(x.orderId || '') : ''; return { op: o(D.find(x => !x.closePositionDetail)), cl: o(D.filter(x => x.closePositionDetail).pop()) }; }
/* trois chemins vers la vraie sortie (23/12 : sur sa capture, elle avait été devinée d'après le prix) :
   1. en direct, l'ordre de clôture arrive avec la position (ogLive) ; 2. les ordres de la position, SANS dates : elles sont facultatives, et une plage de plus de 7 jours
   est refusée par d'autres listes de cTrader ; 3. l'ordre de clôture lui-même, par son numéro (2181). Un refus est gardé (`err`) et se lit sur la fiche. */
async function ogAsk(c, p) {
  const acc = Number(CT.acc), I = ogOids(p.id), q = { ...p, oids: I }, bad = [];
  let f = null; const ko = e => { if (e.lost) throw e; bad.push(e.code || 'refus'); };
  try { const r = await c.send(2183, { ctidTraderAccountId: acc, positionId: Number(p.id) }, 12000); f = ogRead(r.order || [], q); if (!f.by) bad.push('sans ordre de clôture'); } catch (e) { ko(e); }
  if (!(f && f.by) && I.cl) {
    const L = []; for (const id of [...new Set([I.cl, I.op])].filter(Boolean)) try { const r = await c.send(2181, { ctidTraderAccountId: acc, orderId: Number(id) }, 12000); if (r.order) L.push(r.order); } catch (e) { ko(e); }
    const g = ogRead(L, q); if (g.by) f = g; else if (!f) f = g;
  }
  return { f, err: f && f.by ? '' : [...new Set(bad)].join(', ') || 'réponse vide' };
}
const OG_V = 2; /* change avec la façon de demander : les positions abandonnées avant sont relues */
/* reste à lire : trois essais, puis un toutes les 6 heures (jamais abandonné pour de bon) */
function ogTodo(p, now) { const m = ogOf(p.id) || {}; return p.closed && now - p.closeTs < 30 * 864e5 && !m.by && (m.kv !== OG_V || (m.ko || 0) < 3 || now - (m.try || 0) > 6 * 36e5); }
async function ogScan(c) {
  const now = Date.now();
  for (const p of ctPositions().filter(p => ogTodo(p, now)).slice(0, 12)) {
    const m = ogOf(p.id) || {}, n = (m.kv === OG_V ? m.ko || 0 : 0) + 1, base = { at: m.at || p.closeTs, kv: OG_V, try: now };
    try {
      const { f, err } = await ogAsk(c, p);
      ogPut(p.id, f ? { ...base, cmt: f.cmt || m.cmt || '', tp: f.tp || m.tp || 0, sl: f.sl || m.sl || 0, sl0: f.sl0 || m.sl0 || 0, tr: !!(f.tr || m.tr), by: f.by || '', err, ko: f.by ? 0 : n } : { ...base, err, ko: n });
    } catch (e) { if (e.lost) break; ogPut(p.id, { ...base, err: e.code || 'erreur', ko: n }); } /* réseau coupé : ça ne compte pas comme un refus */
    await new Promise(r => setTimeout(r, 120));
  }
}
/* appli ouverte : l'ordre qui ferme la position arrive en direct, plus rien à demander */
function ogLive(id, o) {
  if (!o || !o.closingOrder) return; const m = ogOf(id) || {}, f = ogRead([o], { id, dir: 'Achat', entry: 0, digits: 2, oids: { cl: String(o.orderId) } }); if (!f.by) return;
  ogPut(id, { at: m.at || Date.now(), kv: OG_V, by: f.by, tp: f.tp || m.tp || 0, sl: f.sl || m.sl || 0, tr: !!(f.tr || m.tr), err: '', ko: 0 });
}
/* ordre parti de l'appli, sans fiche : elle le SAIT (la trace est écrite avant l'envoi) */
function ogFree(p) {
  const cid = opCid(p && p.cmt), s = cid && (CT.orSent || {})[cid]; if (!s || s.fid) return false;
  const ln = Object.values(CT.orLines || {}).find(x => x.sid === s.ln || x.cid === cid || x.rcid === cid); return !(ln && ln.fid);
}
/* fiche dont l'entrée a été désarmée, annulée ou a expiré : ce trade n'a pas été pris */
const ogOff = t => !!t.ctOrd && ['expired', 'cancelled', 'gone'].includes(t.ctOrd.status);
/* prix bien trop loin de l'entrée prévue pour être ce trade (plus de 1,5 fois son stop) */
function ogFar(t, p) { if (isExec(t)) return false; const e = num(t.tEntryPlan), s = num(t.tStop), R = Math.abs(e - s); return R > 0 && p.entry > 0 && Math.abs(p.entry - e) > 1.5 * R; }
/* positions fermées parties sans fiche : leur fiche se crée seule, sans question */
async function ogAdopt() {
  let n = 0;
  for (const p of ctPending().filter(p => p.closed && ogFree(p))) { const r = await opAdopt(p); if (!r) continue; const u = ctApplyPatch(r, p, [], true); await dbPut('trades', u); upsert(trades, u); n++; }
  return n;
}
/* comment elle s'est fermée, quand cTrader l'a dit */
function ogHow(t) {
  const M = t.ct && ogOf(t.ct.posId), x = num(t.tExitActual), e = num(t.tEntryActual), d = sgn(t.tDirection); if (!M || !M.by || !d || !Number.isFinite(x) || !Number.isFinite(e)) return null;
  if (M.by === 'hand') return { v: 'manual', why: 'cTrader : fermée par un ordre de clôture, pas par un niveau', sure: true };
  if (M.by === 'out') return { v: 'sl', why: 'cTrader : fermée d’office par le courtier', sure: true };
  if (M.tp > 0 && (!(M.sl > 0) || Math.abs(x - M.tp) < Math.abs(x - M.sl))) return { v: 'tp', why: 'cTrader : ton objectif a été touché', sure: true };
  const s0 = num(stop0(t)) || M.sl0, tol = 0.05 * Math.abs(e - s0) || 0;
  if ((M.tr || t.trailMan) && !(Math.abs(x - s0) <= tol)) return { v: 'trail', why: 'cTrader : ton stop suiveur a été touché', sure: true }; /* même en perte : il avait avancé */
  return Math.abs(x - e) <= tol ? { v: 'be', why: 'cTrader : ton stop remonté à l’entrée a été touché', sure: true } : d * (x - e) > 0 ? { v: 'trail', why: 'cTrader : ton stop en gain a été touché', sure: true } : { v: 'sl', why: 'cTrader : ton stop a été touché', sure: true };
}

/* ---------- fiche reliée à une position qui n'est pas la sienne ---------- */
function ogWrong(t) {
  if (!t || t.source === 'retro' || t.ctOk || !(t.ct && t.ct.posId) || !isExec(t)) return '';
  const p = opById(t.ct.posId); if (p && ogFree(p)) return 'free'; /* certain : l'ordre est parti sans fiche */
  return ogOff(t) && !(t.ord && t.ord.cid) ? 'off' : ''; /* entrée désarmée, puis reliée quand même */
}
const ogWrongL = () => trades.filter(t => t.ct && Date.now() - execTsOf(t) < 30 * 864e5 && ogWrong(t));
function ogCardHtml(t) {
  const w = ogWrong(t); if (!w) return '';
  return `<div class="og" data-og="${t.id}"><b>Cette position n’est sans doute pas celle de ta fiche</b><p>${w === 'free' ? 'L’ordre est parti du ticket, sans fiche.' : 'Tu avais désarmé cette entrée avant de prendre la position.'} Séparées, ta fiche redevient « pas prise » et la position compte à part.</p><div><button type="button" data-og-do="keep">C’est bien elle</button><button type="button" class="go" data-og-do="split">Séparer</button></div></div>`;
}
/* la fiche redevient ce qu'elle était avant ; la position reçoit sa propre fiche, avec les faits */
async function ogSplit(t) {
  const p = opById(t.ct.posId); if (!p) throw new Error('position introuvable chez cTrader, synchronise d’abord');
  const nowIso = new Date().toISOString(), sf = t.snapshot?.fields || {}, u = { ...t };
  ['ct', 'ord', 'execBreach', 'hot', 'cold', 'latAuto', 'film', 'closeWhy', 'sits', 'sitQ', 'ag', 'stopLog', 'stopInit', 'stopLn', 'tpLn', 'tMoments', 'tUrges', 'tLiveState', 'adds'].forEach(k => delete u[k]);
  Object.assign(u, { tEntryActual: '', tLotActual: '', tExecAt: '', tExitActual: '', tExitAt: '', closedAt: '', closedApprox: false, tEntryFirst: '', tLotFirst: '', tAdds: '', tPart: '', tLatent: '', tPeak: '', tSecure: '', tLatNow: '', tSelfG: [], close: {}, exitm: {}, updated: nowIso });
  ['tStop', 'tTarget', 'tLotPlan', 'tEntryPlan', 'tDirection'].forEach(k => { if (String(sf[k] ?? '').trim()) u[k] = sf[k]; });
  u.events = [...(t.events || []), { date: nowIso, label: `Séparée de la position cTrader ${p.id} : ce n’était pas ce trade` }];
  await dbPut('trades', u); upsert(trades, u);
  OP.exCache = null; let r = await opAdopt(p) || trades.find(x => x.id === `ct-${CT.acc}-${p.id}`); if (!r) throw new Error('fiche de la position pas créée');
  if (p.closed && !isClosed(r)) r = ctApplyPatch(r, p, [], true);
  if (t.closeWhy) r = { ...r, closeWhy: t.closeWhy };
  await dbPut('trades', r); upsert(trades, r); return r;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-og-do]'), box = b && b.closest('[data-og]'), t = box && trades.find(x => x.id === box.dataset.og); if (!t || box.classList.contains('busy')) return;
  ordVib(8);
  if (b.dataset.ogDo === 'ask') { if (!armOnce(b)) { b.textContent = 'Touche encore pour les séparer'; return; } }
  box.classList.add('busy');
  try {
    if (b.dataset.ogDo === 'keep') { const u = { ...t, ctOk: true, updated: new Date().toISOString() }; await dbPut('trades', u); upsert(trades, u); renderAll(); if (curPage === 'journal' && !$('tDetail').classList.contains('hide')) showT(t.id, true, 'read'); toast('Gardées ensemble.'); return; }
    const r = await ogSplit(t); renderAll(); if (curPage === 'journal' && !$('tDetail').classList.contains('hide')) showT(r.id, true, 'read'); toast('Séparées. Voici la fiche de la position.'); if (CT) ctSync(false);
  } catch (err) { box.classList.remove('busy'); toast('Pas séparées : ' + err.message, true); }
});
