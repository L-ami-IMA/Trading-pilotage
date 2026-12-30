/* ==========================================================================
   85 — LE MODE SCALP (30/12, sa demande : « le graph comme d'habitude mais en bas 3 boutons : Vend, Achat, Fermer… en haut une languette qui ouvre la config du stop, du TP puis du timing »)
   · Un scalp EST un ordre au marché comme les autres : même porte (`ordSend`), mêmes relectures chez cTrader, mêmes comptes. Ce fichier ne parle jamais à cTrader.
   · Stop, objectif et durée obligatoires (15 min au plus). La durée = la sortie à l'heure (51), notée AVANT l'envoi : robot v5 et plus appli fermée, sinon appli ouverte.
   · COHÉRENCE : ni stop ni objectif plus loin que ce que le prix parcourt en si peu de temps (`scReach`, 300 bougies M5 de CE marché). Bougies inconnues = rien ne part.
   · LA PLACE est commune (`rsRoom`) : ligne d'arrêt − pertes du jour − exposé − ce qui attend. Pas la place, ou place inconnue = REFUS (sa règle, plus stricte que le ticket). Ouvert, il compte comme les autres : tickets et réserve ont d'autant moins.
   · SES LIMITES = REFUS (30/12, 11 h 56 : « complètement désactivé » au lieu de 2 s) : risque au-dessus de son maximum, maximum de positions du jour, journée arrêtée. Tout le reste : 0,8 s, pause et journée terminée comprises (un rappel).
   · Un seul scalp à la fois par marché. « Fermer » ne ferme QUE lui, jamais une position préparée.
   `CT.scCfg` = { DAX: { sl, tp, min, lot } } en points. Marque : `T.scalp` → `CT.orSent[cid].sc` → fiche `scalp`, mode « Scalping ». `CV.sc` : mode ouvert, le graphique ne choisit plus de trait.
   ========================================================================== */
const SKP = { inst: '', S: null, T: null, open: false, err: '', tip: '', tipT: 0, V: {}, at: 0 };
const SC_MIN = [3, 5, 10, 15], SC_Q = .95, SC_N = 60;

/* ---------- ce qui est un scalp ---------- */
const scSent = cid => cid && CT && ((CT.orSent || {})[cid] || {}).sc || null;
const scOf = po => scSent(gfCid(po));
const scLive = inst => Object.values(OR.pos).filter(p => scOf(p) && ordUp((OR.spec[Number(p.tradeData.symbolId)] || {}).inst) === ordUp(inst)).sort((a, b) => Number(a.tradeData.openTimestamp) - Number(b.tradeData.openTimestamp));

/* ---------- jusqu'où va le prix en quelques minutes ---------- */
/* cap : dépassé 1 fois sur 20 seulement, dans un sens donné ; typ : le mouvement habituel. Bougies finies et qui se suivent (jamais par-dessus une nuit fermée) */
function scReach(B, now = Date.now()) {
  const P = 3e5, L = (B || []).filter(b => b.t + P <= now), out = {}, q = (A, f) => A.sort((a, b) => a - b)[Math.min(A.length - 1, Math.floor(A.length * f))];
  for (const m of SC_MIN) {
    const k = Math.max(1, m / 5), f = m < 5 ? Math.sqrt(m / 5) : 1, one = [], big = []; /* moins de 5 min : la racine du temps, le prix ne va pas en ligne droite */
    for (let i = 0; i + k <= L.length; i++) { if (L[i + k - 1].t - L[i].t !== (k - 1) * P) continue; let h = 0, l = 0; for (let j = i; j < i + k; j++) { h = Math.max(h, L[j].h - L[i].o); l = Math.max(l, L[i].o - L[j].l); } one.push(h * f, l * f); big.push(Math.max(h, l) * f); }
    out[m] = big.length >= SC_N ? { cap: q(one, SC_Q), typ: q(big, .5) } : null;
  }
  return out;
}
/* null = pas encore lu */
function scVol(inst, m) { const B = rdBars(inst, 'M5'); if (!B) return null; const X = SKP.V[inst]; return (X && X.B === B && Date.now() - X.at < 6e4 ? X : SKP.V[inst] = { B, at: Date.now(), R: scReach(B) }).R[m] || { cap: 0, typ: 0 }; }
/* un pas lisible : 1, 2, 5 × 10ⁿ, une quarantaine de crans jusqu'au bout */
function scStep(cap, dg) { const t = cap / 40, k = 10 ** Math.floor(Math.log10(t > 0 ? t : 1)), n = t / k; return Math.max(10 ** -dg, (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * k); }
const scPt = v => ordFmt(v, v >= 10 && Number.isInteger(+v.toFixed(6)) ? 0 : v >= 100 ? 0 : Math.min(ordDg(SKP.S), v >= 1 ? 1 : 5)).replace(/,0+$/, '');
/* les bornes des réglages, maintenant */
function scLim(C = scCfg()) { const v = C.min ? scVol(SKP.inst, C.min) : null; if (!v || !(v.cap > 0) || !SKP.S) return { v, cap: 0, st: 0 }; const st = scStep(v.cap, ordDg(SKP.S)); return { v, st, cap: +(Math.floor(v.cap / st + 1e-9) * st).toFixed(5), typ: v.typ }; }

/* ---------- ses réglages, un par marché ---------- */
const scCfg = () => ({ sl: 0, tp: 0, min: 10, lot: SKP.S ? ordLotMin(SKP.S) : 0, ...((CT && CT.scCfg) || {})[ordUp(SKP.inst)] });
function scSet(p) { const C = { ...scCfg(), ...p }; ctSave({ scCfg: { ...(CT.scCfg || {}), [ordUp(SKP.inst)]: C } }).catch(() => { }); SKP.err = ''; scDraw(); }

/* ---------- le ticket ---------- */
/* prix refaits juste avant l'envoi : les distances sont les siennes, le prix est celui du moment */
function scPx(T) { const q = ordQuote(T.spec.id), r = T.side > 0 ? q.ask : q.bid, dg = ordDg(T.spec); T.sl = Number.isFinite(r) ? ordRaw(r - T.side * T.scalp.sl, dg) : ''; T.tp = Number.isFinite(r) ? ordRaw(r + T.side * T.scalp.tp, dg) : ''; return T; }
function scTicket(d) { const C = scCfg(), T = ordNewTicket({ inst: SKP.inst, side: d, type: 'mkt', lot: String(C.lot), exit: { m: 'tp', d: 1, be: 1, at: 2 } }); T.spec = SKP.S; T.scalp = { sl: C.sl, tp: C.tp, min: C.min }; T.hx = { k: 'sc', dur: C.min }; return scPx(T); }
/* ce qui empêche d'entrer ('' = rien). cfg : c'est dans la languette que ça se corrige */
function scNo(T, X) {
  const C = T.scalp, no = (t, cfg) => ({ t, cfg: !!cfg }), w = CT.orLost && !OR.fly ? ordLostWait(CT.orLost.at) : 0;
  if (!OR.c || OR.rec !== OR.gen) return no(OR.err || 'Connexion à cTrader…');
  if (w) return no(`Je vérifie ton dernier envoi… ${w} s`);
  if (scLive(T.inst).length) return no('Un scalp est déjà ouvert ici');
  const log = (settings.dayLog || {})[todayKey()], mp = dayMaxPos(), wait = lnList().length + ordListOrds().length, n = dayStats().n;
  if (log) return no(dayVol() ? 'Tu as arrêté ta journée' : 'Ta journée est close');
  if (mp && n + wait >= mp) return no(n >= mp ? (mp > 1 ? `Tes ${mp} positions du jour sont prises` : 'Ta position du jour est prise') : `${mp} positions du jour prises ou qui attendent : c’est ton maximum`);
  if (!(C.sl > 0)) return no('Règle ton stop', 1); if (!(C.tp > 0)) return no('Règle ton objectif', 1); if (!SC_MIN.includes(C.min)) return no('Choisis la durée', 1);
  const L = scLim(C); if (!L.v) return no('Je regarde jusqu’où va le prix…'); if (!(L.cap > 0)) return no('Pas assez de bougies pour juger ton stop');
  const far = C.sl > L.cap + 1e-9 ? 'Stop' : C.tp > L.cap + 1e-9 ? 'Objectif' : ''; if (far) return no(`${far} trop loin pour ${C.min} min : ${scPt(L.cap)} pts au plus`, 1);
  const sp = X.q.ask - X.q.bid, tight = spWide('scalp', X.S.id, C.sl); if (tight) return no(`Écart achat-vente de ${spPts(sp)} pts : trop pour un stop de ${scPt(C.sl)}`, 1);
  if (sp > 0 && C.tp < 2 * sp) return no(`Objectif trop près : l’écart achat-vente fait déjà ${spPts(sp)} pts`, 1);
  if (X.miss.length) return no(X.miss[0], /lot/i.test(X.miss[0]));
  if (!(X.risk > 0)) return no(`Valeur du point ${T.inst} inconnue (Réglages)`);
  if (X.cap > 0 && X.risk > X.cap * 1.001) { const h = expoFree(T); return no(`Risque ${opEur(X.risk)} : ton maximum est ${opEur(X.cap)}${h ? `, moitié de ton droit (${h.why})` : ''}`, 1); }
  const Z = rsRoom(); if (!(Z.lim > 0)) return no('Pas de ligne d’arrêt réglée : je ne connais pas ta place');
  if (Z.E.loss >= Z.lim - .004) return no('Ligne d’arrêt du jour touchée');
  const b = rsBlind(); if (b) return no(b); if (Z.unk) return no('Une position ou un ordre sans stop : je ne peux pas compter ta place');
  if (X.risk > Z.room + .005) return no(Z.room < .5 ? 'Plus de place sous ta ligne d’arrêt' : `Il manque ${opEur(X.risk - Z.room)} de place`, Z.room >= .5);
  const hv = X.warn.find(w => w.heavy && w.act !== 'prep'); if (hv) return no(hv.t); /* toute autre alerte qui vaudrait 2 s au ticket : ici, pas de passage en force */
  return null;
}
async function scGo(h) {
  if (!CV.sc || SKP.T || !SKP.S) return; const T = scTicket(Number(h.dataset.side)), no = scNo(T, ordState(T)); if (no) { scErr(no.t); return; }
  const was = OT; SKP.T = OT = T; SKP.err = ''; SKP.open = false; scDraw();
  try { await ordSend(h); if (T.state === 'err') scErr(T.errMsg); } catch (e) { scErr(ordHuman(e)); }
  finally { if (OT === T) OT = was; SKP.T = null; scDraw(); } /* son ticket en cours revient tel quel */
}
/* appelé par `ordSend`, au tout dernier moment : le prix et la place ont pu changer pendant l'appui */
function scLast(T) { const no = scNo(scPx(T), ordState(T)); if (no) { ordVib([60, 40, 60]); scErr(no.t); } return !no; }
function scErr(t) { SKP.err = String(t || 'Refusé').replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, ''); SKP.at = Date.now(); scDraw(); }

/* ---------- l'écran ---------- */
function scBuild() {
  if ($('cvSc')) return; const el = document.createElement('div'); el.id = 'cvSc'; el.className = 'cv-scz';
  const row = (k, l) => `<div class="sc-r" data-k="${k}"><span class="sc-l"><b>${l}</b><small id="scE_${k}"></small></span><button type="button" data-sc-st="${k}" data-dir="-1" aria-label="${l} : moins">−</button>${k === 'lot' ? '' : `<span class="sc-sl"><i class="sc-typ hide" id="scY_${k}"></i><input type="range" id="scI_${k}" min="0" max="1" step="1" value="0" aria-label="${l} en points"></span>`}<b class="sc-v" id="scV_${k}">—</b><button type="button" data-sc-st="${k}" data-dir="1" aria-label="${l} : plus">+</button></div>`;
  el.innerHTML = `<div class="sc-cfg hide" id="scCfg">${row('sl', 'Stop')}${row('tp', 'Objectif')}
      <p class="sc-n" id="scN"></p>
      <div class="sc-r sc-m"><span class="sc-l"><b>Durée</b></span><div class="sc-seg">${SC_MIN.map(m => `<button type="button" data-sc-min="${m}">${m} min</button>`).join('')}</div></div>${row('lot', 'Lot')}</div>
    <p class="sc-msg hide" id="scMsg" role="status"></p>
    <div class="sc-t"><button type="button" class="cv-x" data-sc="off" aria-label="Quitter le mode scalp">${cvIc('x')}</button><button type="button" class="sc-tab" data-sc="cfg" aria-expanded="false"><i class="sc-left" id="scLeft"></i><span id="scTab"></span>${cvIc('chev')}</button></div>
    <div class="sc-b"><button type="button" class="or-hold sell" id="scS" data-hold="scgo" data-side="-1"><span class="or-hold-fill"></span><b>${cvIc2(-1)}Vendre</b><em></em></button><button type="button" class="or-hold buy" id="scB" data-hold="scgo" data-side="1"><span class="or-hold-fill"></span><b>${cvIc2(1)}Acheter</b><em></em></button><button type="button" class="or-hold sc-c" id="scC" data-hold="pclose" data-ms="800"><span class="or-hold-fill"></span><b>Fermer</b><em></em></button></div>`;
  $('cvDock').after(el);
  let dn = null; el.addEventListener('pointerdown', e => { const h = e.target.closest('.or-hold'); if (!h || h.classList.contains('off')) return; h.classList.remove('fired'); dn = h; ordHoldStart(e); });
  document.addEventListener('pointerup', () => { if (dn && !dn.classList.contains('fired')) { SKP.tip = 'Maintiens jusqu’au bout du remplissage'; clearTimeout(SKP.tipT); SKP.tipT = setTimeout(() => { SKP.tip = ''; scDraw(); }, 1800); } dn = null; setTimeout(scDraw, 0); });
  el.addEventListener('contextmenu', e => { if (e.target.closest('.or-hold')) e.preventDefault(); });
  el.addEventListener('input', e => { const m = /^scI_(sl|tp)$/.exec(e.target.id); if (!m) return; const v = Number(e.target.value); if (v !== scCfg()[m[1]]) ordVib(3); scSet({ [m[1]]: v }); });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled || b.classList.contains('or-hold')) return; const D = b.dataset, C = scCfg(); ordVib(8);
    if (D.sc === 'off') return scOff(); if (D.sc === 'cfg') { if (scLive(SKP.inst).length || SKP.T) return; SKP.open = !SKP.open; SKP.err = ''; return scDraw(); }
    if (D.scMin) return scSet({ min: Number(D.scMin) });
    if (D.scSt === 'lot') { if (!SKP.S) return; const st = ordLotStep(SKP.S); return scSet({ lot: +Math.min(ordLotMax(SKP.S), Math.max(ordLotMin(SKP.S), C.lot + st * Number(D.dir))).toFixed(6) }); }
    if (D.scSt) { const L = scLim(C); if (!L.st) return; const k = D.scSt, v = Number(D.dir) > 0 ? Math.floor(C[k] / L.st + 1e-6) + 1 : Math.ceil(C[k] / L.st - 1e-6) - 1; scSet({ [k]: +Math.min(L.cap, Math.max(L.st, v * L.st)).toFixed(5) }); }
  });
}
function scOn() {
  if (!CV.on || CV.sc) return; if (!ordOn()) { toast('Connecte d’abord ton compte : Réglages → cTrader.', true); return; }
  if (OR.sheet) ordClose(); cvBare(true); scBuild(); CV.sc = true; CV.el.classList.add('sc'); Object.assign(SKP, { inst: '', S: null, err: '', open: false }); ordEnsure(); scTick(); cvInert();
}
function scOff() { if (!CV.sc) return; if (OR.hold && $('cvSc').contains(OR.hold.el)) ordHoldCancel(); const n = scLive(SKP.inst).length; CV.sc = false; CV.el.classList.remove('sc'); cvInert(); if (n && CV.on) toast('Ton scalp reste ouvert : il est dans « en cours », avec sa sortie à l’heure.'); }
const scClk = ms => { const s = Math.max(0, Math.ceil(ms / 1e3)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function scDraw() {
  if (!CV.sc || !$('cvSc')) return; const S = SKP.S, C = scCfg(), set = (id, h) => { const e = $(id); if (e && e.__h !== h) { e.__h = h; e.innerHTML = h; } }, busy = !!SKP.T, P = S ? scLive(SKP.inst) : [], po = P[0], held = OR.hold && $('cvSc').contains(OR.hold.el);
  /* un scalp ouvert : la languette devient son compte à rebours */
  let msg = null, X = null, no = null; const q = S ? ordQuote(S.id) : {}, tab = CV.el.querySelector('.sc-tab');
  tab.classList.toggle('live', !!po); if (po) SKP.open = false;
  if (po) {
    const m = scOf(po), H = hxOfPos(po), d = ordSide(po.tradeData.tradeSide), px = d > 0 ? q.bid : q.ask, r = d * (px - Number(po.price)) / m.sl, left = H && H.due ? H.due - Date.now() : NaN;
    set('scTab', `<b>${cvIc2(d)}${Number.isFinite(r) ? `${r >= 0 ? '+' : '−'}${frN(Math.abs(r), 1)} R` : '…'}</b><small>${!Number.isFinite(left) ? 'sans heure de sortie' : left > 0 ? `se ferme dans <u>${scClk(left)}</u>` : 'je la ferme…'}</small>`);
    $('scLeft').style.width = Number.isFinite(left) ? Math.max(0, Math.min(100, left / (m.min * 6e4) * 100)).toFixed(1) + '%' : '0';
    if (P.length > 1) msg = ['w', `${P.length} scalps ouverts ici : « Fermer » les prend un par un, le plus ancien d’abord`]; else if (!ordRobot5()) msg = ['w', 'Robot arrêté : garde l’appli ouverte'];
  } else {
    $('scLeft').style.width = '0'; const T = S ? scTicket(1) : null; X = T && ordState(T); no = T ? scNo(T, X) : { t: SKP.err || 'Je charge le marché…' };
    const eur = X && X.risk > 0 ? X.risk : NaN, Z = X ? rsRoomC() : null;
    set('scTab', C.sl > 0 && C.tp > 0 ? `<b>${esc(SKP.inst)}<i class="s">${scPt(C.sl)}</i><i class="t">${scPt(C.tp)}</i><i class="m">${C.min} min</i></b><small>${Number.isFinite(eur) ? `${opEur(eur)} exposés` : ''}${Z && Z.lim > 0 && !Z.unk ? `, ${opEur(Math.max(0, Z.room))} de place` : ''}</small>` : `<b>${esc(SKP.inst)}</b><small>Stop, objectif, durée</small>`);
  }
  tab.setAttribute('aria-expanded', !!SKP.open); tab.classList.toggle('on', !!SKP.open); $('scCfg').classList.toggle('hide', !SKP.open);
  /* les réglages : le curseur s'arrête là où le prix ne va plus */
  if (SKP.open && S) {
    const L = scLim(C), pv = pvMap()[ordUp(SKP.inst)];
    for (const k of ['sl', 'tp']) {
      const i = $('scI_' + k), far = L.cap > 0 && C[k] > L.cap + 1e-9; i.disabled = !(L.cap > 0); if (L.cap > 0) { i.max = L.cap; i.step = L.st; if (document.activeElement !== i || Number(i.value) !== C[k]) i.value = Math.min(L.cap, C[k]); } i.style.setProperty('--p', L.cap > 0 ? Math.min(100, C[k] / L.cap * 100).toFixed(1) + '%' : '0%');
      set('scV_' + k, C[k] > 0 ? `${scPt(C[k])}<small>pts</small>` : '—'); set('scE_' + k, C[k] > 0 && pv && C.lot > 0 ? `${k === 'sl' ? '−' : '+'}${opEur(C[k] * C.lot * pv)}` : 'obligatoire'); i.closest('.sc-r').classList.toggle('far', far);
      const y = $('scY_' + k); y.classList.toggle('hide', !(L.cap > 0)); if (L.cap > 0) y.style.setProperty('--y', Math.min(1, L.typ / L.cap).toFixed(3));
    }
    set('scN', L.cap > 0 ? `<i></i>En ${C.min} min, le prix fait d’habitude ${scPt(+(L.typ).toPrecision(2))} pts` : L.v ? 'Pas assez de bougies sur ce marché' : 'Je regarde jusqu’où va le prix…');
    CV.el.querySelectorAll('[data-sc-min]').forEach(b => b.classList.toggle('on', Number(b.dataset.scMin) === C.min)); set('scV_lot', C.lot > 0 ? ordLotTxt(C.lot) : '—');
  }
  if (!po) {
    const R = X && !no ? rsHold() : null, day = R && !/^Réserve/.test(R.t) ? R : null;
    if (no) msg = [no.cfg || /manque|place|touchée|jour/.test(no.t) ? 'w' : '', no.t]; else if (day) msg = ['w', day.t]; /* journée finie, pause après une perte : un rappel, comme au ticket, pas un refus */ else if (!ordRobot5()) msg = ['', 'Robot arrêté : garde l’appli ouverte'];
  }
  if (SKP.err && Date.now() - SKP.at < 12e3) msg = ['e', SKP.err]; if (busy) msg = ['', 'Envoi à cTrader…']; if (SKP.tip) msg = ['', SKP.tip];
  if (!held || SKP.tip) { $('scMsg').classList.toggle('hide', !msg); $('scMsg').dataset.k = msg ? msg[0] : ''; set('scMsg', msg ? esc(msg[1]) : ''); }
  if (held) { if (no && OR.hold.el.dataset.hold === 'scgo') ordHoldCancel(); return; } /* rien ne change sous le doigt ; ce qui devient impossible arrête l'appui */
  for (const [id, d] of [['scS', -1], ['scB', 1]]) {
    const b = $(id), off = busy || !!po || !!no; b.classList.toggle('off', off); b.dataset.ms = 800;
    const v = d > 0 ? q.ask : q.bid, t = (S ? ordFmt(v, Math.min(ordDg(S), v > 1000 ? 1 : 5)) : '—'), em = b.querySelector('em'); if (em.innerHTML !== t) em.innerHTML = t;
  }
  const c = $('scC'), cl = po && OR.busy[String(po.positionId)]; c.classList.toggle('off', !po || !!cl); c.dataset.pos = po ? po.positionId : ''; const ct = cl ? 'envoi…' : po ? `${ordLotTxt(Number(po.tradeData.volume) / S.lotSize)} lot` : 'rien d’ouvert', ce = c.querySelector('em'); if (ce.textContent !== ct) ce.textContent = ct;
}
async function scTick() {
  if (!CV.sc) return; if (!CV.on) { CV.sc = false; CV.el.classList.remove('sc'); return; }
  if (SKP.inst !== CV.inst) { Object.assign(SKP, { inst: CV.inst, S: null, err: '', open: false }); if (OR.hold) ordHoldCancel(); }
  if (!SKP.S && !SKP.ld) { const i = SKP.inst; SKP.ld = true; try { const S = await ordSpecFor(i); if (SKP.inst === i) { SKP.S = S; const C = scCfg(); SKP.open = !(C.sl > 0 && C.tp > 0) && !scLive(i).length; await ordSubNeeded(S.id).catch(() => { }); } } catch (e) { if (SKP.inst === i) scErr(ordHuman(e)); } finally { SKP.ld = false; } }
  scDraw();
}
setInterval(() => { scTick().catch(() => { }); }, 400);
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-sc="on"]')) { ordVib(10); scOn(); } });
