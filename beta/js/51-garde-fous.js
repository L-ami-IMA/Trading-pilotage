/* ==========================================================================
   51 — GARDE-FOUS (24/12, son accord : « Ok pour la 2, 3, 4 et 5 »). Robot v5 appli fermée, appli seule sinon (sauf le filet : robot seulement).
   · UNE SEULE DES DEUX : deux entrées en sens contraire sur le même instrument, liées s'il le coche en armant. La première qui part retire l'autre. Décoché au départ.
   · GARDE-SPREAD : pas d'entrée sur ligne tant que l'écart achat / vente dépasse le quart du stop (il doit redescendre sous 70 % de ce seuil pour repartir).
   · SORTIE À L'HEURE : décidée AVANT l'entrée, dans le ticket (case Objectif). L'enlever ensuite = deux touches, et c'est écrit dans la fiche.
   · FILET : pertes du jour + positions ouvertes ≥ son montant → le robot ferme TOUTES les positions du compte, une fois par jour. Éteint tant qu'il n'a pas choisi le montant.
   Clés : « s:<sid> » entrée sur ligne, « c:<cid> » ordre ou position. `CT.orDuo` = [{ a, b, inst, at }], `CT.orHx[clé]` = { at } ou { dur (min) }, `CT.filet`, `CT.spGuard`.
   Marques garées lues par le robot (`gfMarks`) : TP-duo <cid> <cid> · TP-heure <cid> <=min|+min> · TP-regle <filet>/<minuit>/<spread %>. Sa trace : TP-filet <heure> <perte> <positions>.
   Une marque n'est retirée que si CET appareil l'a posée (`CT.gfMk`) : le PC ne défait pas ce que le téléphone a décidé.
   ========================================================================== */
const GF = { wide: {}, busy: false, t: 0, at: {}, hxc: {}, ask: {} }, GF_SP = 25;
const ordRobot5 = () => (ordRobot() || {}).v >= 5;
const gfIsMark = o => /^TP-(duo|heure|regle|filet|place|suiv|sortie) /.test(ordCmt(o));
const gfMks = tag => Object.values(OR.ord).filter(o => ordCmt(o).startsWith(tag + ' '));
const gfClk = t => `${dayOf(t) === todayKey() ? '' : dayOf(t) === dayOf(Date.now() + 864e5) ? 'demain ' : new Date(t).toLocaleDateString('fr-FR', { weekday: 'long' }) + ' '}à ${daClk(t)}`;
/* ---------- une entrée ou une position, par sa clé ---------- */
const gfLine = k => k[0] === 's' ? (CT.orLines || {})[k.slice(2)] || null : null;
const gfCids = k => { const s = gfLine(k); return k[0] === 's' ? (s ? [s.cid, s.rcid, s.pk].filter(Boolean) : []) : [k.slice(2)]; };
const gfHas = (x, c) => (ordCmt(x) + ' ').startsWith(`TP-app ${c} `);
const gfOrd = k => { const C = gfCids(k); return Object.values(OR.ord).find(o => C.some(c => gfHas(o, c))); };
const gfPos = k => { const C = gfCids(k); return Object.values(OR.pos).find(p => C.some(c => gfHas(p, c))); };
const gfSent = k => (CT.orSent || {})[k.slice(2)] || null;
const gfLive = k => { const s = gfLine(k); return s ? lnActive(s) : !!gfOrd(k) || (k[0] === 'c' && !!gfSent(k) && Date.now() - toTs(gfSent(k).at) < 3e4); };
const gfCid = x => (/^TP-app (\S+)/.exec(ordCmt(x)) || [])[1] || '';
function gfWho(k) { /* [sens, prix] d'une entrée qui attend */
  if (k[0] === 'r') { const r = rsGet(k.slice(2)); return r ? [r.side, rsPx(r)] : [0, NaN]; }
  const s = gfLine(k), o = s ? null : gfOrd(k), q = s ? null : gfSent(k); let px = NaN; if (s) { try { px = lnAt(lnGeo(s), Date.now(), s.inst); } catch { } }
  else px = o ? Number(o.limitPrice || o.stopPrice) : Number(q && q.px); return [s ? s.side : o ? ordSide(o.tradeData.tradeSide) : q ? q.d : 0, px];
}
const gfNm = (k, my = 1) => { const [d, px] = gfWho(k), p = px > 0 ? `${my ? ' à' : ''} ${pxTxt(+px.toFixed(px >= 1000 ? 0 : 2))}` : ''; return (my ? (d > 0 ? 'ton achat' : 'ta vente') : d > 0 ? 'Achat' : 'Vente') + p; };

/* ---------- 1. une seule des deux ---------- */
const duoAll = () => (CT && CT.orDuo) || [];
/* ce qui attend déjà dans l'autre sens, sur le même instrument */
function duoOpp(T) {
  if (!T || !T.side || T.mode === 'plan' || (!T.ln && T.type !== 'px') || !OR.c || OR.rec !== OR.gen) return []; const i = ordUp(T.inst);
  return [...lnList().filter(s => ordUp(s.inst) === i && s.side === -T.side).map(s => 's:' + s.sid), ...ordListOrds().filter(o => gfCid(o) && ordUp((OR.spec[Number(o.tradeData.symbolId)] || {}).inst) === i && ordSide(o.tradeData.tradeSide) === -T.side).map(o => 'c:' + gfCid(o)), ...rsList().filter(r => ordUp(r.inst) === i && r.side === -T.side).map(r => 'r:' + r.id)]; /* en réserve aussi (25/12, son accord) */
}
function duoHtml(T) {
  const L = duoOpp(T); if (!L.length) return ''; const me = T.side > 0 ? 'cet achat' : 'cette vente', n = L.length, them = n === 1 ? `${gfNm(L[0])} est retiré${T.side > 0 ? 'e' : ''}` : `${T.side > 0 ? `tes ${n} ventes` : `tes ${n} achats`} qui attendent sont retiré${T.side > 0 ? 'e' : ''}s`;
  return `<label class="gf-duo"><input type="checkbox" data-gf="duo" ${T.duo ? 'checked' : ''}><i></i><span><b>Une seule des deux</b><small>Si ${me} part, ${them}. Et inversement.${ordRobot5() ? '' : ' Seulement appli ouverte.'}</small></span></label>`;
}
async function duoSave(T, k) { const L = T.duo ? duoOpp(T).filter(x => x !== k) : []; const rv = L.filter(x => x[0] === 'r'), Lv = L.filter(x => x[0] !== 'r'); for (const x of rv) { const r = rsGet(x.slice(2)); if (r) await rsSave(r.id, { duo: [...new Set([...(r.duo || []), k])] }); } /* l'autre est en réserve : le lien l'attend là-bas */
  if (Lv.length) await ctSave({ orDuo: [...duoAll(), ...Lv.map(b => ({ a: k, b, inst: T.inst, at: Date.now() }))].slice(-40) }); }
/* cette entrée est partie : ouverte, ou déjà refermée */
async function gfIn(k) {
  const s = gfLine(k); if ((s && s.state === 'filled') || gfPos(k)) return true; if (gfOrd(k)) return false;
  if (s) return !!(lnActive(s) && s.robot && s.cid && await lnDealOf({ ...s, orderId: '' }, s.armT));
  const c = k.slice(2), q = gfSent(k); if (!q || Date.now() - toTs(q.at) < 3e4) return false;
  if (trades.some(t => t.ct && t.ct.posId && [t.ord && t.ord.cid, t.auto && t.auto.cid, t.ctOrd && t.ctOrd.cid].includes(c))) return true;
  return !!await lnDealOf({ symId: (await ordSpecFor(q.inst)).id, lot: q.lot, side: q.d, armT: toTs(q.at), orderId: '', cid: c }, toTs(q.at));
}
async function duoTick() {
  if (!duoAll().length || GF.duo) return; GF.duo = 1;
  try {
    for (const P of duoAll()) {
      if (Date.now() - P.at < 4000 && !(gfLive(P.a) && gfLive(P.b)) && !gfPos(P.a) && !gfPos(P.b)) continue; /* en train de partir */
      const ia = await gfIn(P.a), ib = await gfIn(P.b); let keep = !ia && !ib && gfLive(P.a) && gfLive(P.b);
      for (const [me, it, on] of [[P.a, P.b, ia], [P.b, P.a, ib]]) {
        if (!on || (it === P.a ? ia : ib) || !(gfLive(it) || gfOrd(it))) continue; { const o = gfOrd(it); if (o && ordKoWait(String(o.orderId))) { keep = true; continue; } } /* cTrader vient de refuser : pas avant quelques secondes */ const nm = gfNm(it, 0), d = gfWho(me)[0], why = `${d > 0 ? 'ton achat est parti' : 'ta vente est partie'}`, s = gfLine(it) || lnList().find(x => gfCids(it).includes(x.cid));
        try {
          if (s) await lnDisarm(s.sid, `Retirée : ${why}`, 'duo', Date.now()); else { const o = gfOrd(it); if (o) await ordCancel(String(o.orderId), true, 'duo', Date.now()); }
          await ctSave({ gfLog: [{ at: Date.now(), t: `${P.inst} : ${nm.toLowerCase()} ${/^A/.test(nm) ? 'retiré' : 'retirée'}, ${why}.` }, ...((CT.gfLog || []).filter(x => dayOf(x.at) === todayKey()))].slice(0, 6) }); ordVib([30, 60, 30]); toast(`${nm} ${/^A/.test(nm) ? 'retiré' : 'retirée'} : ${why}.`);
        } catch (e) { if (/vient de se déclencher/.test(e.message)) toast(`${P.inst} : les deux entrées sont parties presque en même temps. Regarde « En cours ».`, true); else { keep = true; if (Date.now() - (GF.at.ko || 0) > 6e4) { GF.at.ko = Date.now(); toast(`${P.inst} : l’autre entrée n’a pas pu être retirée. ${ordHuman(e)}`, true); } } }
      }
      if (!keep) await ctSave({ orDuo: duoAll().filter(x => x.a !== P.a || x.b !== P.b) });
    }
  } finally { GF.duo = 0; }
}
const duoOf = k => duoAll().filter(p => p.a === k || p.b === k).map(p => p.a === k ? p.b : p.a);

/* ---------- 2. garde-spread ---------- */
const spOn = () => !CT || CT.spGuard !== false;
/* écart en points s'il est trop large pour ce stop, sinon 0 */
function spWide(key, symId, slD) {
  const q = ordQuote(symId), sp = q.ask - q.bid; if (!spOn() || !(sp > 0) || !(slD > 0)) { delete GF.wide[key]; return 0; }
  if (sp <= (GF.wide[key] ? .7 : 1) * GF_SP / 100 * slD) { delete GF.wide[key]; return 0; } GF.wide[key] = 1; return sp;
}
const spPts = v => ordFmt(v, v >= 10 ? 0 : 1).replace(/,0$/, '');
const spMsg = sp => `Spread trop large (${spPts(sp)} pts) : j’attends qu’il se calme`;

/* ---------- 3. sortie à l'heure ---------- */
/* dix minutes avant la fin de la séance en cours (ou de la prochaine) ; sans horaires : 21 h 50 */
function hxEve(inst) {
  const sym = lnSym(inst), now = Date.now(), W = 7 * 864e5, L = [];
  if (sym && sym.sched && !ln24(inst)) { const tz = sym.tz || 'UTC', off = cvTzOff(tz, now), ws = Math.floor((now + off - 3 * 864e5) / W) * W + 3 * 864e5 - off; for (const k of [0, 1]) for (const [a, b] of sym.sched) if (b - a > 1800) { const t = ws + k * W + b * 1e3 - 6e5; if (t > now + 18e5 && lnOpenMs(t - 6e4, t, inst) > 0) L.push(t); } }
  if (L.length) return Math.min(...L); const d = new Date(); d.setHours(21, 50, 0, 0); if (d.getTime() < now + 18e5) d.setDate(d.getDate() + 1); return d.getTime();
}
const hxHM = t => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function hxHtml(T) {
  const h = T.hx || {}, b = (k, l) => `<button type="button" data-gf-hx="${k}" class="${(h.k || 'no') === k ? 'on' : ''}">${l}</button>`;
  return `<div class="gf-hx"><small>Sortie au plus tard</small><div class="or-seg sm">${b('no', 'Non')}${b('h1', '1 h')}${b('h4', '4 h')}${b('eve', daClk(h.k === 'eve' ? h.at : hxEve(T.inst)))}<label class="${h.k === 'at' ? 'on' : ''}">${h.k === 'at' ? daClk(h.at) : 'Heure'}<input type="time" data-gf="hx" value="${h.k === 'at' ? hxHM(h.at) : ''}" aria-label="Choisir l’heure"></label></div></div>`;
}
function hxPick(T, k, v) {
  if (k === 'no') T.hx = null; else if (k === 'h1' || k === 'h4') T.hx = { k, dur: k === 'h1' ? 60 : 240 }; else if (k === 'eve') T.hx = { k, at: hxEve(T.inst) };
  else { const [h, m] = String(v).split(':').map(Number); if (!Number.isFinite(h) || !Number.isFinite(m)) return; const d = new Date(); d.setHours(h, m, 0, 0); if (d.getTime() < Date.now() + 6e4) d.setDate(d.getDate() + 1); T.hx = { k: 'at', at: d.getTime() }; }
}
/* ce que le ticket en dit, et ce qui l'empêche */
function hxState(T, miss, warn) {
  const h = T.hx; if (!h) return; if (h.at && h.at < Date.now() + 6e4) { miss.push('Ton heure de sortie est passée : choisis-en une autre'); return; }
  const shut = h.at && lnSym(T.inst) && lnOpenMs(h.at - 6e4, h.at + 6e4, T.inst) < 1e3;
  warn.push({ info: shut || !ordRobot5() ? 0 : 1, t: `Fermée au plus tard ${h.at ? gfClk(h.at) : `${hxDur(h.dur)} après l’entrée`}${shut ? ' : marché fermé à cette heure, elle sortirait à la réouverture' : ordRobot5() ? '' : ', seulement si l’appli est ouverte'}` });
}
const hxDur = m => m < 60 ? `${m} min` : `${m / 60} h`;
const hxAll = () => (CT && CT.orHx) || {};
async function hxSave(T, k) { const h = T.hx; if (!h) return; const now = Date.now(), A = Object.fromEntries(Object.entries(hxAll()).filter(([, x]) => now - (x.t || 0) < 40 * 864e5)); await ctSave({ orHx: { ...A, [k]: { ...(h.at ? { at: h.at } : { dur: h.dur }), inst: T.inst, t: now } } }); }
/* l'heure prévue d'une position (elle peut venir de son entrée sur ligne) */
function hxKey(cid) { if (!cid) return ''; const A = hxAll(); if (A['c:' + cid]) return 'c:' + cid; const s = Object.values(CT.orLines || {}).find(x => [x.cid, x.rcid, x.pk].includes(cid)), q = (CT.orSent || {})[cid], sid = s ? s.sid : q && q.ln; return sid && A['s:' + sid] ? 's:' + sid : ''; }
const hxDue = (h, openTs) => !h || h.off ? 0 : h.at || (openTs > 0 ? openTs + h.dur * 6e4 : 0);
const hxOfPos = po => { const k = hxKey(gfCid(po)); return k ? { k, due: hxDue(hxAll()[k], Number(po.tradeData.openTimestamp)) } : null; };
async function hxTick() {
  const now = Date.now(), late = ordRobot5() ? 9e4 : 0; /* robot en marche : il a une minute et demie d'avance */
  for (const po of Object.values(OR.pos)) {
    const H = hxOfPos(po), id = String(po.positionId); if (!H || !H.due || now < H.due + (scOf(po) ? Math.min(late, 2e4) : late) || /* un scalp n'attend pas une minute et demie */ OR.busy[id] || OR.hold || now < (GF.at['x' + id] || 0)) continue; const n = GF.hxc[id] = (GF.hxc[id] || 0) + 1; GF.at['x' + id] = now + Math.min(6e5, 3e4 * 2 ** (n - 1)); /* marché fermé : on réessaie de moins en moins souvent */ await ordClosePos(id, false);
  }
  for (const [k, h] of Object.entries(hxAll())) { /* l'heure est passée avant l'entrée : elle n'a plus lieu d'être */
    if (!h.at || h.off || now < h.at + late || gfPos(k)) continue; const s = gfLine(k), o = s ? null : gfOrd(k);
    try { if (s && lnActive(s)) await lnDisarm(s.sid, 'Désarmée : l’heure de sortie prévue est passée', 'hx', now); else if (o) { await ordCancel(String(o.orderId), true, 'hx', now); toast(`${h.inst} : ordre retiré, l’heure de sortie prévue est passée.`); } } catch { }
  }
}
function hxLine(po) { const H = hxOfPos(po); if (!H || !H.due) return ''; const id = String(po.positionId); return `<div class="or-fol"><span>Fermée au plus tard <b>${gfClk(H.due)}</b><small>${ordRobot5() ? 'même appli fermée' : 'tant que l’appli est ouverte'}</small></span>${scOf(po) ? '' : `<button type="button" class="linkbtn" data-gf-hxoff="${id}">enlever</button>`}</div>`; } /* scalp : la durée est obligatoire */
/* enlever une sortie décidée avant l'entrée : possible, jamais d'un seul toucher, et c'est écrit */
async function hxOff(id) {
  const po = OR.pos[id], H = po && hxOfPos(po); if (!H) return; const A = GF.ask['x' + id]; if (!(A && Date.now() - A < 6000)) { GF.ask['x' + id] = Date.now(); ordVib([20, 40]); toast('Tu l’avais décidé à froid, avant d’entrer. Touche encore « enlever » si tu veux vraiment rester.', true); return; }
  delete GF.ask['x' + id]; await ctSave({ orHx: { ...hxAll(), [H.k]: { ...hxAll()[H.k], off: Date.now() } } }); const t = ordFicheOf(id); if (t) await liveSave(t, {}, `⏰ Sortie prévue ${gfClk(H.due)} enlevée en cours de position`); const c = gfCid(po), ok = await gfGone(o => ordCmt(o).startsWith(`TP-heure ${c} `)); toast(ok ? 'Sortie à l’heure enlevée. C’est noté dans ta fiche.' : 'Enlevée ici, mais le robot n’est pas encore prévenu : il fermerait quand même. Garde l’appli ouverte, je réessaie.', !ok); ordRenderPos();
}

/* ---------- 4. filet ---------- */
const flAmt = () => Math.max(0, Number(CT && CT.filet) || 0), flLine = () => { try { return arBaseLine() || 0; } catch { return 0; } };
const flM = v => Math.round(v).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0');
function flHtml() {
  const a = flAmt(), base = num(settings.acctBase), ft = base > 0 ? base * (settings.acctType === '1step' ? .03 : .05) : 0, l = Math.round(flLine()), ok = ordRobot5();
  return `<div class="sr col gf-fl"><span><b>Filet sur la perte totale</b><small>Pertes du jour et positions ouvertes, ensemble. À ce montant, le robot ferme TOUTES tes positions, même celles prises dans cTrader. Une fois par jour.</small></span>
    <div class="gf-fr"><input data-gf="fl" inputmode="numeric" autocomplete="off" value="${a || ''}" placeholder="éteint" aria-label="Montant du filet en euros"><em>${cuS()}</em><button type="button" data-gf-fl="set">${a ? 'Changer' : 'Allumer'}</button>${a ? '<button type="button" class="no" data-gf-fl="off">Éteindre</button>' : ''}</div>
    <small>${[l > 0 ? `Ta ligne d’arrêt : ${flM(l)} ${cuS()}` : '', ft > 0 ? `limite FTMO du jour : ${flM(ft)} ${cuS()}` : ''].filter(Boolean).join(', ')}.${a && !ok ? ' <em class="tc-bad">Le robot version 5 ne tourne pas : le filet est inactif.</em>' : ''}</small></div>`;
}
async function flSet(v) {
  const l = Math.round(flLine()), was = flAmt(), open = Object.keys(OR.pos).length; if (v && l > 0 && v < l) { toast(`En dessous de ta ligne d’arrêt (${fmM(l)} ${cuS()}), il couperait des positions avant leur stop. Mets au moins ce montant.`, true); return; }
  if (was && (!v || v > was) && open && !(GF.ask.fl && Date.now() - GF.ask.fl < 6000)) { GF.ask.fl = Date.now(); toast('Tu as une position ouverte. Desserrer le filet maintenant, vraiment ? Touche encore.', true); return; }
  delete GF.ask.fl; await ctSave({ filet: v }); ordVib(12); toast(v ? `Filet posé à ${fmM(v)} ${cuS()}.` : 'Filet éteint.'); if (typeof ctRender === 'function') ctRender(); ordEnsure(); gfSoon(50);
}
/* le robot a tout fermé : sa trace */
async function flTrace() {
  for (const o of gfMks('TP-filet')) {
    const [, h, tot, ...ids] = ordCmt(o).split(' '), at = parseInt(h, 36) * 6e4, L = CT.flLog || [], id = ids.map(x => String(parseInt(x, 36))), had = L.find(x => x.at === at);
    if (!had) { await ctSave({ flLog: [{ at, tot: Number(tot) || 0, ids: id }, ...L].slice(0, 20) }); ordVib([60, 60, 60]); toast(`Filet : le robot a fermé toutes tes positions ${gfClk(at)}.`, true); if (typeof ctSyncNow === 'function') setTimeout(() => ctSyncNow(false), 1500); renderAll(); }
    else if (id.some(x => !had.ids.includes(x))) await ctSave({ flLog: L.map(x => x.at === at ? { ...x, ids: [...new Set([...x.ids, ...id])] } : x) });
    if (dayOf(at) !== todayKey() && !ordRobot5()) await gfDrop(o);
  }
}
/* pourquoi une position s'est fermée « à la main » alors que ce n'était pas lui, sur le moment */
/* l'heure prévue, si c'est ELLE qui a fermé (0 sinon). Une demi-minute d'avance est tolérée (deux horloges), sauf s'il a touché « Fermer » lui-même (`me`) */
function gfHx(t) {
  if (!CT || !t.ct || !t.ct.posId || !isClosed(t)) return 0; const id = String(t.ct.posId), m = ogOf(id) || {}, c = closedTs(t); if ((CT.flLog || []).some(x => x.ids.includes(id))) return 0;
  const cid = (t.ord && t.ord.cid) || (t.auto && t.auto.cid) || (t.ctOrd && t.ctOrd.cid) || (/^TP-app (\S+)/.exec(m.cmt || '') || [])[1], k = hxKey(cid) || (cid && hxAll()['s:' + cid] ? 's:' + cid : ''), due = k ? hxDue(hxAll()[k], t.ct.openTs) : 0;
  return due && c >= due - (m.me ? 0 : 3e4) ? due : 0;
}
/* la même chose en clair, pour « Clôture détectée » */
function gfHxWhy(t) {
  const due = gfHx(t), c = closedTs(t); if (!due) return ''; if (c > due + 12e4) return `fermée à ${daClk(c)}, après l’heure prévue (${daClk(due)})`;
  return `fermeture automatique ${t.scalp && t.scalp.min ? `au bout de ${t.scalp.min} min` : `à ${daClk(due)}`}, choisie avant l’entrée`;
}
function gfClosed(t) {
  const id = String(t.ct.posId), F = (CT.flLog || []).find(x => x.ids.includes(id)); if (F) return `fermée par ton filet, perte totale du jour ${fmM(F.tot)} ${cuS()}`;
  const due = gfHx(t); return due ? `fermée à l’heure prévue (${daClk(due)}), décidée avant l’entrée` : '';
}

/* ---------- marques pour le robot ---------- */
const gfDrop = ordCutSoft; /* vrai = partie ; refusé = on réessaiera */
async function gfMarks() {
  if (!ordRobot5()) return; const now = Date.now(), want = [], add = (txt, symId, same) => { if (txt.length <= 100 && !want.some(w => w.txt === txt)) want.push({ txt, symId: Number(symId), same }); };
  const cidOf = k => { const x = gfPos(k) || gfOrd(k); return x ? [gfCid(x), x.tradeData.symbolId] : ['', 0]; };
  for (const P of duoAll()) { const [a, S] = cidOf(P.a), [b] = cidOf(P.b); if (a && b && !gfPos(P.a) && !gfPos(P.b)) add(`TP-duo ${a} ${b}`, S); }
  for (const [k, h] of Object.entries(hxAll())) { if (h.off) continue; const [c, S] = cidOf(k); if (c) add(`TP-heure ${c} ${h.at ? '=' + Math.round(h.at / 6e4).toString(36) : '+' + h.dur.toString(36)}`, S); }
  const hb = Object.values(OR.ord).find(ordIsHb), r = `${+flAmt().toFixed(2)}`, sp = spOn() ? GF_SP : 0;
  if (hb && (flAmt() > 0 || !spOn())) { const d0 = Math.round(new Date(todayKey() + 'T00:00').getTime() / 6e4); add(`TP-regle ${r}/${d0.toString(36)}/${sp}`, hb.tradeData.symbolId, t => { const m = /^TP-regle ([\d.]+)\/([0-9a-z]+)\/([\d.]+)$/.exec(t); return !!m && m[1] === r && m[3] === String(sp) && (d0 - parseInt(m[2], 36)) % 1440 === 0; }); }
  if (ordRobot11()) { /* ce que l'appli était seule à faire : sortie ajoutée après l'entrée, suiveur « une fois en gain » */
    const f = v => String(+(+v).toFixed(5)), ok = id => { const po = OR.pos[id]; return po && !po.trailingStopLoss && !ordStopMarkOf(id) ? po : null; };
    for (const [id, p] of Object.entries(CT.orPil || {})) { const po = ok(id), R = Math.abs(p.e - p.sl0); if (po && p.step < 2 && R > 0 && !ordPlanOf(ordCmt(po))) add(`TP-sortie ${id} ${p.m === 'betrail' ? 'b' : 't'},${f(p.be)},${f(p.at)},${f(p.d)},${f(R)}`, po.tradeData.symbolId); }
    for (const [id, w] of Object.entries(CT.orTrl || {})) { const po = w.wait && OR.pos[id]; if (po && !po.trailingStopLoss) add(`TP-suiv ${id} ${f(w.D)}`, po.tradeData.symbolId); }
  }
  const M = [...gfMks('TP-duo'), ...gfMks('TP-heure'), ...gfMks('TP-regle'), ...gfMks('TP-sortie'), ...gfMks('TP-suiv')], mine = { ...(CT.gfMk || {}) }, keep = new Set(); let ch = false;
  for (const w of want) {
    const ex = M.find(o => !keep.has(o) && (w.same ? w.same(ordCmt(o)) : ordCmt(o) === w.txt)); if (ex) { keep.add(ex); if (!mine[ordCmt(ex)]) { mine[ordCmt(ex)] = now; ch = true; } continue; }
    if (now - (GF.at[w.txt] || 0) < 3e4) continue; const S = await ordSpecById(w.symId), q = ordQuote(S.id); if (!(q.bid > 0)) { await ordSubNeeded(); continue; } GF.at[w.txt] = now;
    mine[w.txt] = now; await ctSave({ gfMk: { ...(CT.gfMk || {}), [w.txt]: now } }); await ordParkSend(S, 1, Math.max(10 ** -ordDg(S) * 100, q.bid * 0.02), { comment: w.txt }); /* la nouvelle d'abord, l'ancienne ensuite */
  }
  for (const o of M) if (!keep.has(o) && mine[ordCmt(o)]) if (await gfDrop(o)) { delete mine[ordCmt(o)]; delete GF.at[ordCmt(o)]; /* remise aussitôt : elle repart tout de suite, pas 30 s plus tard */ ch = true; } /* refusée : elle reste à nous, on réessaiera. Avant (1/1), elle était oubliée, et le robot gardait un lien ou une heure que tu avais enlevés */
  for (const k of Object.keys(mine)) if (!want.some(w => w.txt === k || (w.same && w.same(k))) && !gfMks(k.split(' ')[0]).some(o => ordCmt(o) === k)) { delete mine[k]; ch = true; }
  if (ch) await ctSave({ gfMk: mine });
}

/* avant de dire « même appli fermée » : la marque est-elle vraiment chez cTrader ? */
async function gfPut(pre) { const on = () => Object.values(OR.ord).some(o => ordCmt(o).startsWith(pre)), t0 = Date.now(); while (!on() && Date.now() - t0 < 4000 && OR.c) { if (!GF.busy) await gfTick(); if (!on()) await new Promise(r => setTimeout(r, 250)); } return on(); }
/* avant de dire « c'est enlevé » : la marque a-t-elle vraiment quitté cTrader ? */
async function gfGone(f) {
  const on = () => Object.values(OR.ord).some(f); if (!on()) { gfSoon(50); return true; } const t0 = Date.now(); Object.values(OR.ord).filter(f).forEach(o => ordKoOff(o.orderId)); /* son geste : part toujours */
  while (on() && Date.now() - t0 < 5000) { if (GF.busy) await new Promise(r => setTimeout(r, 200)); else { await gfTick(); if (on()) await new Promise(r => setTimeout(r, 300)); } if (!OR.c) break; }
  return !on();
}
/* avant de dire « même appli fermée » : le robot a-t-il vraiment reçu le lien et l'heure ? */
async function gfSettle(T) {
  if (!T || !(T.duo || T.hx) || !ordRobot5()) return; const n0 = Date.now(), ok = () => { const c = Object.values(OR.ord).concat(Object.values(OR.pos)).map(gfCid).filter(Boolean), M = [...gfMks('TP-duo'), ...gfMks('TP-heure')].map(ordCmt).join(' ') + ' '; return duoAll().every(P => !gfLive(P.a) || !gfLive(P.b) || !!gfPos(P.a) || !!gfPos(P.b) || gfMks('TP-duo').some(o => gfCids(P.a).some(x => ordCmt(o).includes(x)) && gfCids(P.b).some(x => ordCmt(o).includes(x)))) && c.every(x => { const k = hxKey(x); return !k || hxAll()[k].off || M.includes(`TP-heure ${x} `); }); };
  for (let i = 0; i < 12 && !ok() && Date.now() - n0 < 6000; i++) { if (GF.busy) await new Promise(r => setTimeout(r, 250)); else { await gfTick(); if (!ok()) await new Promise(r => setTimeout(r, 400)); } }
  if (!ok()) toast(`Garde l’appli ouverte un instant : le robot n’a pas encore reçu ${T.hx ? 'ton heure de sortie' : 'le lien entre tes deux entrées'}.`, true);
}

/* ---------- horloge ---------- */
async function gfTick() {
  if (GF.busy || typeof ordOn !== 'function' || !ordAvail() || !dataLoaded || document.hidden || !OR.c || OR.rec !== OR.gen) return; GF.busy = true;
  try { await flTrace(); await duoTick(); await hxTick(); await gfMarks(); } catch (e) { GF.err = ordHuman(e); } finally { GF.busy = false; }
}
function gfSoon(ms = 300) { clearTimeout(GF.t); GF.t = setTimeout(() => { if (GF.busy) { gfSoon(300); return; } gfTick().catch(() => { }); }, ms); }
setInterval(() => { gfTick().catch(() => { }); }, 5000);

/* ---------- ce qu'on en voit : cartes « En cours », Accueil ---------- */
function gfCard(k) { /* sous une entrée qui attend */
  const L = duoOf(k).filter(gfLive), h = hxAll()[k], out = [];
  if (L.length) out.push(`<div class="or-fol"><span>Une seule des deux, avec <b>${L.map(x => gfNm(x)).join(' et ')}</b><small>${ordRobot5() ? 'même appli fermée' : 'tant que l’appli est ouverte'}</small></span><button type="button" class="linkbtn" data-gf-unduo="${esc(k)}">délier</button></div>`);
  if (h && !h.off) out.push(`<div class="or-fol"><span>Fermée au plus tard <b>${h.at ? gfClk(h.at) : `${hxDur(h.dur)} après l’entrée`}</b></span></div>`);
  return out.join('');
}
const gfHome = k => { const L = duoOf(k).filter(gfLive); return L.length ? `<small>Liée à ${L.map(x => gfNm(x)).join(' et ')}</small>` : ''; };
function gfCardHtml() {
  const F = (CT && CT.flLog || []).find(x => dayOf(x.at) === todayKey()), L = (CT && CT.gfLog || []).filter(x => dayOf(x.at) === todayKey() && !x.seen);
  return (F ? `<div class="hw bad"><div class="hw-t">${hmIc('stop')}<b>Filet : tout a été fermé ${gfClk(F.at)}</b></div><p>Pertes du jour et positions ouvertes atteignaient ${fmM(F.tot)} ${cuS()}. Il ne servira plus aujourd’hui.</p></div>` : '')
    + (L.length ? `<div class="hw vol gf-log"><div class="hw-t">${hmIc('link')}<b>Une seule des deux</b><button type="button" class="gf-x" data-gf-seen aria-label="Vu">${cvIc('x')}</button></div>${L.map(x => `<p>${esc(x.t)}</p>`).join('')}</div>` : '');
}
document.addEventListener('change', e => {
  const i = e.target.closest('[data-gf]'); if (!i) return; const k = i.dataset.gf;
  if (k === 'duo' && OT) { OT.duo = i.checked; ordVib(10); } else if (k === 'hx' && OT && i.value) { hxPick(OT, 'at', i.value); ordVib(8); ordRenderNew(); }
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-gf-hx],[data-gf-hxoff],[data-gf-unduo],[data-gf-fl],[data-gf-seen]'); if (!b || b.disabled) return; const D = b.dataset;
  if (D.gfHx && OT) { hxPick(OT, D.gfHx); ordVib(8); ordRenderNew(); return; }
  if (D.gfHxoff) return hxOff(D.gfHxoff);
  if (D.gfUnduo) { const k = D.gfUnduo; await rsUnlink(k); await ctSave({ orDuo: duoAll().filter(p => p.a !== k && p.b !== k) }); const ids = gfCids(k), ok = await gfGone(o => /^TP-duo /.test(ordCmt(o)) && ids.some(x => ordCmt(o).split(' ').includes(x))); ordVib(8); toast(ok ? 'Elles ne sont plus liées : les deux peuvent partir.' : 'Déliées ici, mais le robot n’est pas encore prévenu. Garde l’appli ouverte, je réessaie.', !ok); ordRenderPos(); return; }
  if (D.gfFl) { const v = D.gfFl === 'off' ? 0 : num(document.querySelector('[data-gf=fl]')?.value); if (D.gfFl === 'set' && !(v > 0)) { toast('Écris un montant.', true); return; } return flSet(v || 0); }
  if ('gfSeen' in D) { await ctSave({ gfLog: (CT.gfLog || []).map(x => ({ ...x, seen: 1 })) }); renderHome(); }
});
