/* ==========================================================================
   49 — ENTRÉES DÉSARMÉES : LEUR HISTORIQUE, ET LES REPRENDRE (24/12, sa demande)
   « Tout ce qui aura été désarmé aura un historique ? Je peux réarmer le lendemain si ça a du sens ? »
   · Chaque entrée retirée (ligne d'arrêt, robot, « J'arrête », toi) est gardée entière dans `settings.disarmed` (80 au plus, donc dans la sauvegarde).
   · Celles retirées SANS toi reviennent sur l'Accueil, le lendemain au plus tôt : l'appli dit ce que le prix a fait depuis, sans jamais dire ce que ça aurait rapporté.
   · Réarmer = le ticket rouvert avec les mêmes réglages. Rien ne part seul : même stop obligatoire, mêmes questions, même appui maintenu.
     Avec une fiche, on repasse par la fiche. Le jour où la ligne est touchée (ou la journée arrêtée), le raccourci n'est pas proposé.
   ========================================================================== */
const DA_MAX = 80, DA_DAYS = 7;
const DA_BY = { line: 'ligne d’arrêt touchée', robot: 'ligne d’arrêt touchée, par le robot', day: 'journée arrêtée', me: 'par toi', duo: 'l’autre des deux est partie', hx: 'heure de sortie passée', exp: 'durée passée', fin: 'figure finie', rv: 'sortie de la réserve' };
const daList = () => (settings && settings.disarmed) || [];
const daCut = () => { try { return arHitAt() > 0 || !!(settings.dayLog || {})[todayKey()]; } catch { return false; } };
/* garder ce qui vient d'être retiré ; une même entrée n'est jamais notée deux fois */
async function daKeep(e) {
  if (!e || !e.id || e.by === 'res' /* seulement de retour en réserve (64) */ || daList().some(x => x.id === e.id)) return;
  await patchSettings(b => { const L = b.disarmed || []; return L.some(x => x.id === e.id) ? {} : { disarmed: [{ at: Date.now(), ...e }, ...L].slice(0, DA_MAX) }; });
}
const daOfLine = (s, by, hit) => { let px = NaN; try { px = lnAt(lnGeo(s), Date.now(), s.inst); } catch { }
  return { id: 'l:' + s.sid, by, hit: hit || 0, inst: s.inst, side: s.side, lot: s.lot, kind: s.kind, ut: s.ut, minN: s.minN || 0, expH: Math.round((s.exp - s.armT) / 36e5), did: s.did, geo: s.geo, slD: s.slD0 || s.slD, tpD: lnTpD(s) || 0, exit: s.exit, lk: s.lk ? { ...(s.lk.sl ? { sl: s.lk.sl } : {}), ...(s.lk.tp ? { tp: s.lk.tp } : {}) } : null, px: Number.isFinite(px) ? px : 0, fid: s.fid || '' }; };
function daOfOrd(o, by, hit) {
  const S = OR.spec[Number(o.tradeData.symbolId)] || {}, cid = (/^TP-app (\S+)/.exec(ordCmt(o)) || [])[1], q = (CT.orSent || {})[cid] || {};
  return { id: 'c:' + (cid || o.orderId), by, hit: hit || 0, inst: S.inst || q.inst || '', side: ordSide(o.tradeData.tradeSide), lot: Number(o.tradeData.volume) / (S.lotSize || 100), kind: 'px', stp: !o.limitPrice, px: Number(o.limitPrice || o.stopPrice), sl: Number(o.stopLoss) || 0, tp: Number(o.takeProfit) || 0, exit: q.exit || { m: 'tp' }, lk: q.fol ? { ...(q.fol.sl ? { sl: q.fol.sl } : {}), ...(q.fol.tp ? { tp: q.fol.tp } : {}) } : null, fid: q.fid && q.fid !== '__new' ? q.fid : (trades.find(t => t.ctOrd && t.ctOrd.cid === cid) || {}).id || '' };
}
/* ordre à un prix retiré par le robot : l'appli ne l'a plus, sa trace d'envoi suffit */
function daOfSent(cid, by, hit) { const q = (CT.orSent || {})[cid]; if (!q || q.ln || !['limit', 'stop'].includes(q.kind)) return null; const t = trades.find(x => x.ctOrd && x.ctOrd.cid === cid);
  return { id: 'c:' + cid, by, hit: hit || 0, inst: q.inst, side: q.d, lot: q.lot, kind: 'px', stp: q.kind === 'stop', px: Number(q.px) || num(t && t.ctOrd.price) || 0, sl: Number(q.sl) || 0, tp: Number(q.tp) || 0, exit: q.exit || { m: 'tp' }, lk: q.fol ? { ...(q.fol.sl ? { sl: q.fol.sl } : {}), ...(q.fol.tp ? { tp: q.fol.tp } : {}) } : null, fid: (t || {}).id || '' }; }
async function daMark(id, r) { await patchSettings(b => ({ disarmed: (b.disarmed || []).map(x => x.id === id ? { ...x, r, rAt: Date.now() } : x) })); }
/* l'entrée reprise vient d'être armée ou posée */
function daRearmed(T) { const L = daList().filter(x => !x.r && (x.id === T.re || (x.fid && T.fid && x.fid === T.fid))); L.forEach(x => daMark(x.id, 're').catch(() => { })); }

const daClk = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(/^0/, '').replace(':', '\u00a0h\u00a0'); /* 9 h 05, jamais coupé en fin de ligne */
/* ---------- a-t-elle encore du sens ? ce que le prix a fait depuis (bougies cTrader), jamais « ce que tu aurais gagné » ---------- */
function daState(e) {
  const age = Date.now() - e.at, ut = age < 20 * 36e5 ? 'M5' : age < 3 * 864e5 ? 'M15' : age < 11 * 864e5 ? 'H1' : 'H3', B = rdBars(e.inst, ut), P = cvPer(ut), now = Date.now(), line = e.kind !== 'px';
  const when = t => `${dayOf(t) === todayKey() ? '' : dayOf(t) === dayOf(now - 864e5) ? 'hier ' : new Date(t).toLocaleDateString('fr-FR', { weekday: 'long' }) + ' '}à ${daClk(t)}`;
  let g = null; if (line) { if (!CV.drAll) { rdDraws(e.inst); return { st: '?', t: 'Je regarde ton graphique…' }; } g = e.geo && e.geo.px ? e.geo : lnFind(e.did, CV.drAll[e.inst] || [], e.inst); /* « à ton prix » n'est pas un trait : rien à retrouver sur le graphique */ if (!g) return { st: 'dead', t: 'Tu as effacé cette ligne depuis.' }; if (!Number.isFinite(lnAt(g, now, e.inst))) return { st: 'dead', t: 'Ta ligne s’arrête avant maintenant.' }; }
  if (!B) return { st: '?', t: 'Je regarde ce que le prix a fait depuis…' };
  const at = t => line ? lnAt(g, t, e.inst) : e.px, L = at(now), last = B[B.length - 1].c, N = B.filter(b => b.t >= e.at), tol = line ? lnTol(g) : 0, d = e.side, far = `Il en est à ${rdPts(Math.abs(last - L), last).replace(' ', '\u00a0')}.`;
  if (!Number.isFinite(L) || !(L > 0)) return { st: 'dead', t: 'Son prix n’est plus connu.' };
  if (B[0].t > e.at) return { st: 'dead', t: 'Trop ancienne pour vérifier ce que le prix a fait.' };
  const hit = N.find(b => { const v = at(b.t + P / 2); return b.l <= v && b.h >= v; });
  /* une clôture ne compte que sur SA bougie (celle choisie à l'armement), comme pour l'entrée elle-même : une clôture M5 ne casse pas une ligne attendue en H1 */
  const U = Math.max(P, CV_UT[e.ut] ? cvPer(e.ut) : P), shut = B.filter(b => b.t + P <= now && b.t + P > e.at && (b.t + P) % U === 0), nm = g && g.px ? 'ton prix' : 'ta ligne';
  if (e.kind === 'break' || e.kind === 'retest') {
    const c = shut.find(b => d * (b.c - at(b.t + P)) > tol); if (!c) return { st: 'ok', t: `Le prix ne l’a pas encore cassée. ${far}` };
    if (e.kind === 'break') return { st: 'past', t: `La ligne a été cassée ${when(c.t + P)}. Le signal que tu attendais est passé.` };
    const T0 = c.t + P, ko = shut.find(b => b.t + P > T0 && d * (b.c - at(b.t + P)) < -tol); if (ko) return { st: 'dead', t: `La cassure a raté : clôture revenue de l’autre côté ${when(ko.t + P)}.` };
    const rt = B.find(b => b.t >= T0 && b.t + P <= now && d * ((d > 0 ? b.l : b.h) - at(b.t + P / 2)) <= 0); /* un retour : la clôture n'est que la première étape */
    if (rt || d * (last - L) <= 0) return { st: 'past', t: `Le prix est déjà revenu sur ${nm}${rt ? ` ${when(rt.t)}` : ''}. Ce n’est plus la même situation.` };
    return { st: 'ok', t: `Cassée ${when(T0)}, le prix n’est pas encore revenu. ${far}` };
  }
  if (e.kind === 'touch') { const c = shut.find(b => d * (b.c - at(b.t + P)) < -tol); if (c) return { st: 'dead', t: `Le prix a clôturé de l’autre côté de ta ligne ${when(c.t + P)}.` }; }
  if (hit || (line && d * (last - L) <= 0)) return { st: 'past', t: `Le prix est déjà passé à ton entrée${hit ? ` ${when(hit.t)}` : ''}. Ce n’est plus la même situation.` };
  return { st: 'ok', t: `Le prix n’y est pas revenu. ${far}` };
}
const daNm = e => `${esc(e.inst)} <span class="${e.side > 0 ? 'dir-buy">▲ achat' : 'dir-sell">▼ vente'}</span>`;
const daHow = e => e.kind === 'px' ? `à ${pxTxt(+Number(e.px).toFixed(5))}` : `${({ touch: 'au contact', break: 'sur cassure', retest: 'au retour' })[e.kind]}, ${lnGn(e.geo)}`;
const daWhen = t => { const k = dayOf(t), h = 'à ' + daClk(t); return k === todayKey() ? `aujourd’hui ${h}` : k === dayOf(Date.now() - 864e5) ? `hier ${h}` : `${new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} ${h}`; };
/* à revoir : retirées sans toi, depuis 7 jours au plus, pas encore décidées */
const daTodo = () => daList().filter(e => !e.r && !['me', 'duo', 'hx', 'exp', 'fin'].includes(e.by) && Date.now() - e.at < DA_DAYS * 864e5 && !(e.fid && trades.some(t => t.id === e.fid && isExec(t))));
function daCard(e, hist) {
  const cut = daCut(), X = daState(e), ok = X.st === 'ok' && !cut, open = !e.r && Date.now() - e.at < 14 * 864e5;
  const res = e.r === 're' ? `Réarmée ${daWhen(e.rAt)}` : e.r === 'no' ? 'Laissée' : '';
  return `<div class="da ${res ? 'done' : X.st}" data-da="${esc(e.id)}"><div class="da-h"><b>${daNm(e)}</b><span>${ordLotTxt(e.lot)} lot${e.lot >= 2 ? 's' : ''}</span></div>
    <small>${esc(daHow(e))}. Désarmée ${esc(daWhen(e.hit && e.by !== 'me' && e.by !== 'day' ? e.hit : e.at))}, ${DA_BY[e.by] || ''}.</small>
    ${res ? `<p class="da-r">${esc(res)}</p>` : open ? `<p class="da-s"><i></i>${esc(X.t)}</p>${cut && X.st === 'ok' ? '<p class="da-n">Pour aujourd’hui c’est fini. Tu pourras la reprendre demain.</p>' : ''}
    <div class="da-b">${ok ? '<button type="button" class="go" data-da-go>Revoir et réarmer</button>' : '<button type="button" data-da-see>Voir le graphique</button>'}${hist && ['me', 'duo', 'hx', 'exp', 'fin'].includes(e.by) ? '' : '<button type="button" class="no" data-da-no>Laisser</button>'}</div>` : ''}</div>`;
}
const daLaneHtml = () => { const rk = e => ({ ok: 0, '?': 1, past: 2, dead: 3 })[daState(e).st], L = daTodo().map(e => [rk(e), e]).sort((a, b) => a[0] - b[0]).map(x => x[1]); /* celles qui tiennent encore d'abord */ return L.slice(0, 4).map(e => daCard(e)).join('') + (L.length > 4 ? `<p class="hint" style="margin:8px 2px 0">+ ${plur(L.length - 4, 'autre')} dans le journal.</p>` : '') + '<button type="button" class="linkbtn" data-da-all>Toutes les entrées désarmées</button>'; };
const daHistHtml = f => { const L = daList().filter(e => !f || f(e)); return L.length ? jSec('Entrées désarmées', `<b>${L.length}</b>`, `<div class="da-l">${L.slice(0, 30).map(e => daCard(e, 1)).join('')}</div>`) : ''; };

/* ---------- reprendre : le ticket rouvert à l'identique (ou la fiche, si elle en vient) ---------- */
function daGo(e) {
  const t = e.fid && trades.find(x => x.id === e.fid && !isExec(x) && !isClosed(x));
  if (t) { editT(t, 'go'); toast('Elle vient de ta fiche : relis-la, puis passe l’ordre.'); return; }
  if (!ordOn()) { toast('Connecte d’abord ton compte : Réglages → cTrader.', true); return; }
  const line = e.kind !== 'px', near = LN_EXP.map(x => x[0]).reduce((a, b) => Math.abs(b - e.expH) < Math.abs(a - e.expH) ? b : a, 24), s = v => v ? ordInp(String(v)) : '';
  OT = ordNewTicket({ inst: e.inst, side: e.side, lot: String(+Number(e.lot).toFixed(6)), exit: e.exit, lk: e.lk || {}, re: e.id, type: 'px', ...(line ? { ln: { did: e.did, geo: e.geo, kind: e.kind, me: 1, ut: LN_UTS.includes(e.ut) ? e.ut : 'M15', minN: e.minN, exp: near, slD: s(e.slD), tpD: s(e.tpD), auto: false } } : { price: s(e.px), sl: s(e.sl), tp: s(e.tp) }) });
  OT.typeAuto = false; chartOpen(); cvSet(e.inst, line && CV_UTS.includes(e.geo.ut) ? e.geo.ut : CV.ut); ordOpen({ fresh: false });
}
document.addEventListener('click', async ev => {
  if (ev.target.closest('[data-da-all]')) { ordVib(8); jDone('skip'); return; }
  const b = ev.target.closest('[data-da-go],[data-da-see],[data-da-no]'), c = b && b.closest('[data-da]'); if (!c || b.disabled) return;
  const e = daList().find(x => x.id === c.dataset.da); if (!e) return; ordVib(8);
  if (b.hasAttribute('data-da-no')) { b.disabled = true; await daMark(e.id, 'no'); renderAll(); return; }
  if (b.hasAttribute('data-da-see')) { chartOpen(); cvSet(e.inst, e.geo && CV_UTS.includes(e.geo.ut) ? e.geo.ut : CV.ut); return; }
  daGo(e);
});
