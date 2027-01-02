/* ==========================================================================
   85 — LE MODE SCALP (30/12, sa demande : « le graph comme d'habitude mais en bas 3 boutons : Vend, Achat, Fermer… en haut une languette qui ouvre la config du stop, du TP puis du timing »)
   · Un scalp EST un ordre au marché comme les autres : même porte (`ordSend`), mêmes relectures chez cTrader, mêmes comptes. Ce fichier ne parle jamais à cTrader.
   · Stop, objectif et durée obligatoires (15 min au plus). La durée = la sortie à l'heure (51), notée AVANT l'envoi : robot v5 et plus appli fermée, sinon appli ouverte.
   · COHÉRENCE : ni stop ni objectif plus loin que ce que le prix parcourt en si peu de temps (`scReach`, 300 bougies M5 de CE marché). Bougies inconnues = rien ne part.
   · LA PLACE est commune (`rsRoom`) : ligne d'arrêt − pertes du jour − exposé − ce qui attend. Pas la place, ou place inconnue = REFUS (sa règle, plus stricte que le ticket). Ouvert, il compte comme les autres : tickets et réserve ont d'autant moins.
   · SES LIMITES = REFUS (30/12, 11 h 56 : « complètement désactivé » au lieu de 2 s) : risque au-dessus de son maximum, maximum de positions du jour, journée arrêtée. Puis, 13 h 06, « quand tu peux bloquer, tu bloques » : pause, gage, faute dans la journée, et tout ce que le journal compterait comme une entrée hors limites (`scBr`, la même règle). Sinon 0,8 s.
   · APRÈS TROP DE PERTES (`scLockAt` : 3 scalps perdus de suite, ta limite de pertes de suite, ou la moitié de la ligne d'arrêt perdue ; pour le reste de la journée) : seulement avec une fiche Scalping préparée depuis moins de 24 h, dans SA zone (`tScZ`), SON sens, et pas plus que SON lot. Une fiche = un scalp : il la remplit (`opAdopt`).
   · Hors de la zone à l'arrivée, ou position ouverte hors de Cran pendant ce blocage = faute : un palier de moins, plus de scalp jusqu'au lendemain. Un scalp sans faute est NEUTRE (`expoLadder`).
   · Un seul scalp à la fois par marché. « Fermer » ne ferme QUE lui, jamais une position préparée.
   · LE CURSEUR GARDE SA PLACE (31/12, 19 h 13, sa demande) : à chaque lancement (et à chaque marché), stop et objectif à la moitié du maximum. Changer la durée garde la place du curseur, dans les deux sens : à fond reste à fond, la moitié reste la moitié.
     Avant : 340 pts réglés en 15 min restaient 340 en 10 min, « Stop trop loin », boutons éteints. `SKP.f` = la place de chacun (0 à 1), écrite SEULEMENT quand il touche au réglage : passer de 15 à 3 puis revenir rend le même chiffre.
   · LE CURSEUR VA DEUX FOIS PLUS LOIN (2/1, sa demande, forte volatilité : les 300 dernières bougies n'ont pas encore vu le mouvement) : `cap` = le maximum d'avant, un trait au milieu ; `top` = 2 × `cap`, le bout. Tout le reste part de `cap` : la moitié du lancement, et la durée changée (au-delà du trait = revient AU TRAIT, jamais au bout).
     Passé le trait par sa main (`SKP.o`), le marché qui se calme le ramène au bout seulement ; sinon au trait, comme avant.
   `CT.scCfg` = { DAX: { sl, tp, min, lot } } en points. Marque : `T.scalp` → `CT.orSent[cid].sc` → fiche `scalp`, mode « Scalping ». `CV.sc` : mode ouvert, le graphique ne choisit plus de trait.
   ========================================================================== */
const SKP = { inst: '', S: null, T: null, open: false, err: '', tip: '', tipT: 0, V: {}, at: 0, f: { sl: .5, tp: .5 }, o: {}, fit: false };
const SC_MIN = [3, 5, 10, 15], SC_Q = .95, SC_N = 60;

/* ---------- ce qui est un scalp ---------- */
const SC_KEEP = 'Scalp : son stop ne s’éloigne pas et son objectif reste. Rien n’a été changé.';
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
function scLim(C = scCfg()) { const v = C.min ? scVol(SKP.inst, C.min) : null; if (!v || !(v.cap > 0) || !SKP.S) return { v, cap: 0, top: 0, st: 0 }; const st = scStep(v.cap, ordDg(SKP.S)), cap = +(Math.floor(v.cap / st + 1e-9) * st).toFixed(5); return { v, st, cap, top: +(2 * cap).toFixed(5), typ: v.typ }; }

/* ---------- ses réglages, un par marché ---------- */
const scCfg = () => ({ sl: 0, tp: 0, min: 10, lot: SKP.S ? ordLotMin(SKP.S) : 0, ...((CT && CT.scCfg) || {})[ordUp(SKP.inst)] });
function scSet(p) { const C = { ...scCfg(), ...p }; ctSave({ scCfg: { ...(CT.scCfg || {}), [ordUp(SKP.inst)]: C } }).catch(() => { }); SKP.err = ''; scDraw(); }

/* ---------- la place du curseur ---------- */
/* jusqu'où CE réglage peut aller : au trait, ou au bout s'il a lui-même passé le trait */
const scTop = (k, L) => SKP.o[k] ? L.top : L.cap;
const scAt = (f, L) => f > 0 ? +Math.min(L.cap, Math.max(L.st, Math.round(f * L.cap / L.st) * L.st)).toFixed(5) : 0;
/* il règle lui-même : le chiffre, et sa place */
function scPut(k, v, L) { if (L.cap > 0) { SKP.f = { ...SKP.f, [k]: Math.min(1, v / L.cap) }; SKP.o = { ...SKP.o, [k]: v > L.cap + 1e-9 }; } scSet({ [k]: v }); }
/* la durée change : même place sur le curseur. Bougies pas encore lues = posé dès qu'elles arrivent, rien ne part avant (`SKP.fit`) */
function scMin(min) { if (min === scCfg().min && !SKP.fit) return; SKP.o = {}; const L = scLim({ ...scCfg(), min }); SKP.fit = !(L.cap > 0); scSet({ min, ...(SKP.fit ? {} : { sl: scAt(SKP.f.sl, L), tp: scAt(SKP.f.tp, L) }) }); }
/* à chaque tour : la place demandée est posée dès que le maximum est connu ; et si le marché se calme, un chiffre passé au-dessus du maximum revient dessus (jamais l'inverse : un stop ne s'agrandit pas seul). Jamais sous le doigt ni pendant un envoi */
function scFit() {
  if (!SKP.S || SKP.T || OR.hold || scLive(SKP.inst).length) return; const C = scCfg(), L = scLim(C); if (!(L.cap > 0)) return;
  if (SKP.fit) { SKP.fit = false; scSet({ sl: scAt(SKP.f.sl, L), tp: scAt(SKP.f.tp, L) }); return; }
  const p = {}; for (const k of ['sl', 'tp']) if (C[k] > scTop(k, L) + 1e-9) p[k] = scTop(k, L); if (Object.keys(p).length) scSet(p);
}
const scHalf = () => { SKP.f = { sl: .5, tp: .5 }; SKP.o = {}; SKP.fit = true; };

/* ---------- le ticket ---------- */
/* prix refaits juste avant l'envoi : les distances sont les siennes, le prix est celui du moment */
function scPx(T) { const q = ordQuote(T.spec.id), r = T.side > 0 ? q.ask : q.bid, dg = ordDg(T.spec); T.sl = Number.isFinite(r) ? ordRaw(r - T.side * T.scalp.sl, dg) : ''; T.tp = Number.isFinite(r) ? ordRaw(r + T.side * T.scalp.tp, dg) : ''; return T; }
function scTicket(d) { const C = scCfg(), T = ordNewTicket({ inst: SKP.inst, side: d, type: 'mkt', lot: String(C.lot), exit: { m: 'tp', d: 1, be: 1, at: 2 } }); T.spec = SKP.S; T.scalp = { sl: C.sl, tp: C.tp, min: C.min }; T.hx = { k: 'sc', dur: C.min }; return scPx(T); }
/* ---------- trop de pertes : seulement dans une zone préparée ---------- */
const SC_LOSS = 3, scZP = v => { const p = String(v || '').split(/\s*à\s*/).map(x => num(x)); return p.length === 2 && p.every(x => x > 0) && p[1] > p[0] ? { lo: p[0], hi: p[1] } : null; };
/* null = libre ; sinon pourquoi. Une fois atteint, ça vaut pour toute la journée : un gain ne rouvre pas la porte */
function scLockAt(at = Date.now()) {
  const k = dayOf(at), lim = dayStopLine(), nL = cfg0('streak'); let cum = 0, s = 0, a = 0;
  for (const t of trades.filter(t => isClosed(t) && dayOf(closeTsOf(t)) === k && closeTsOf(t) <= at).sort((x, y) => closeTsOf(x) - closeTsOf(y))) {
    const p = Number(t.close.pnl) || 0; cum += p; a = p < 0 ? a + 1 : 0; if (t.scalp) s = p < 0 ? s + 1 : 0;
    if (s >= SC_LOSS) return `${SC_LOSS} scalps perdus de suite`; if (lim > 0 && cum <= -lim / 2) return 'Moitié de ta perte du jour atteinte'; if (nL && a >= nL) return `${nL} pertes de suite`;
  }
  return k === todayKey() && at > Date.now() - 6e4 && lim > 0 && dayStats().pnl <= -lim / 2 ? 'Moitié de ta perte du jour atteinte' : null; /* résultat pas encore relié à une fiche */
}
/* les fiches Scalping qui attendent sur ce marché, avec leur zone. Une zone photographiée ne s'agrandit pas après coup */
const scZoneOf = t => scZP(((t.snapshot || {}).fields || {}).tScZ) || scZP(t.tScZ);
const scZones = inst => trades.filter(t => t.tMode === 'Scalping' && ordUp(t.tInstrument) === ordUp(inst) && !isExec(t) && !isClosed(t) && !(t.ct && t.ct.posId) && !ordPendOf(t) && t.snapshot && t.snapshot.preExec && !t.snapshot.legacy && Date.now() - toTs(t.created) < 864e5 && scZoneOf(t) && sgn(t.tDirection))
  .map(t => ({ fid: t.id, ...scZoneOf(t), d: sgn(t.tDirection), lot: num(t.tLotPlan) || 0 })).sort((a, b) => (a.hi - a.lo) - (b.hi - b.lo));
const scZTxt = z => `${pxTxt(z.lo)} à ${pxTxt(z.hi)}`, scWide = (z, inst) => { const v = scVol(inst, 15); return !!v && v.cap > 0 && z.hi - z.lo > v.cap ? v.cap : 0; };
/* la zone qui vaut pour ce ticket : `T.scalp.z`. Rend ce qui bloque, ou null */
function scZone(T, X, no) {
  delete T.scalp.z; const lock = scLockAt(), Z = scZones(T.inst), r = X.ref, S = Z.filter(z => z.d === T.side), In = S.filter(z => r >= z.lo && r <= z.hi && !scWide(z, T.inst)), ok = In.find(z => !(z.lot > 0) || X.lot <= z.lot + 1e-9);
  if (ok) { T.scalp.z = { fid: ok.fid, lo: ok.lo, hi: ok.hi }; return null; } if (!lock) return null;
  if (!Z.length) return { ...no(`${lock} : il faut une fiche avec une zone de scalp`), prep: 1, lock: 1 };
  if (!S.length) return { ...no(`Ta fiche prévoit ${Z[0].d > 0 ? 'un achat' : 'une vente'}`), side: 1, lock: 1 };
  if (In.length) return { ...no(`Ta fiche prévoit ${ordLotTxt(In[0].lot)} lot au plus`, 1), lock: 1 };
  const w = scWide(S[0], T.inst); return { ...no(w ? `Ta zone est trop large pour un scalp : ${scPt(w)} pts au plus` : Number.isFinite(r) ? `Hors de ta zone : ${scZTxt(S[0])}` : 'Prix en direct en attente…'), lock: 1 };
}
/* ce que le journal compterait comme une faute si tu entrais maintenant : la même fonction que lui, donc jamais deux avis */
const scBr = (T, X) => execBreaches({ id: '', tMode: 'Scalping', tInstrument: T.inst, tDirection: T.side > 0 ? 'Achat' : 'Vente', tEntryActual: String(X.ref), tLotActual: String(X.lot), tStop: T.sl, scalp: T.scalp }, undefined, true);
/* ce qui empêche d'entrer ('' = rien). cfg : c'est dans la languette que ça se corrige */
function scNo(T, X) {
  const C = T.scalp, no = (t, cfg) => ({ t, cfg: !!cfg }), w = CT.orLost && !OR.fly ? ordLostWait(CT.orLost.at) : 0;
  if (!OR.c || OR.rec !== OR.gen) return no(OR.err || 'Connexion à cTrader…');
  if (w) return no(`Je vérifie ton dernier envoi… ${w} s`);
  if (scLive(T.inst).length) return no('Un scalp est déjà ouvert ici');
  const log = (settings.dayLog || {})[todayKey()], mp = dayMaxPos(), wait = lnList().length + ordListOrds().length, n = dayStats().n;
  if (log) return no(dayVol() ? 'Tu as arrêté ta journée' : 'Ta journée est close');
  if (mp && n + wait >= mp) return no(n >= mp ? (mp > 1 ? `Tes ${mp} positions du jour sont prises` : 'Ta position du jour est prise') : `${mp} positions du jour prises ou qui attendent : c’est ton maximum`);
  const D = dayStats(), pz = Math.max(pauseLeft(), lossPauseLeft()), bad = D.moved ? 'stop éloigné' : D.addViol ? 'renfort hors règle' : D.breach ? 'entrée hors limites' : '';
  if (bad) return no(`Faute aujourd’hui (${bad}) : plus de scalp jusqu’à demain`); if (gageActive()) return no('Gage en cours : pas de scalp avant sa fin'); if (pz > 0) return no(`Pause, encore ${pz} min`);
  { const l = dayStopLine(); if (pgHit(D.pnl)) return no(pgBlock()); if (l > 0 && D.pnl <= -l + .004) return no('Ligne d’arrêt du jour touchée'); } /* avant la zone : préparer n'y changerait rien */
  const zb = scZone(T, X, no); if (zb) return zb;
  if (SKP.fit && !(scLim(C).v && !scLim(C).cap)) return no('Je regarde jusqu’où va le prix…');
  if (!(C.sl > 0)) return no('Règle ton stop', 1); if (!(C.tp > 0)) return no('Règle ton objectif', 1); if (!SC_MIN.includes(C.min)) return no('Choisis la durée', 1);
  const L = scLim(C); if (!L.v) return no('Je regarde jusqu’où va le prix…'); if (!(L.cap > 0)) return no('Pas assez de bougies pour juger ton stop');
  const far = C.sl > scTop('sl', L) + 1e-9 ? 'sl' : C.tp > scTop('tp', L) + 1e-9 ? 'tp' : ''; if (far) return no(`${far === 'sl' ? 'Stop' : 'Objectif'} trop loin pour ${C.min} min : ${scPt(scTop(far, L))} pts au plus`, 1);
  const sp = X.q.ask - X.q.bid, tight = spWide('scalp' + C.sl, X.S.id, C.sl); /* une mémoire par stop : refusé à 2,8 pts, un stop de 4 restait refusé (31/12) */ if (tight) return no(`Écart achat-vente de ${spPts(sp)} pts : trop pour un stop de ${scPt(C.sl)}`, 1);
  if (sp > 0 && C.tp < 2 * sp) return no(`Objectif trop près : l’écart achat-vente fait déjà ${spPts(sp)} pts`, 1);
  if (X.miss.length) return no(X.miss[0], /lot/i.test(X.miss[0]));
  if (!(X.risk > 0)) return no(`Valeur du point ${T.inst} inconnue (Réglages)`);
  { const h = expoFree(T), cap = X.cap; if (cap > 0 && X.risk > cap * 1.001) return no(`Risque ${opEur(X.risk)} : ton maximum est ${opEur(cap)}${h ? `, moitié de ton droit (${h.why})` : ''}`, 1); }
  const Z = rsRoom(); if (!(Z.lim > 0)) return no('Pas de ligne d’arrêt réglée : je ne connais pas ta place');
  if (Z.E.F !== null && Z.E.loss + Z.E.lock >= Z.lim - .004) return no(pgBlock());
  if (Z.E.loss >= Z.lim - .004) return no('Ligne d’arrêt du jour touchée');
  const b = rsBlind(); if (b) return no(b); if (Z.unk) return no('Une position ou un ordre sans stop : je ne peux pas compter ta place');
  if (X.risk > Z.room + .005) return no(Z.room < .5 ? 'Plus de place sous ta ligne d’arrêt' : `Il manque ${opEur(X.risk - Z.room)} de place`, Z.room >= .5);
  const hv = X.warn.find(w => w.heavy && w.act !== 'prep'); if (hv) return no(hv.t); /* toute autre alerte qui vaudrait 2 s au ticket : ici, pas de passage en force */
  const br = scBr(T, X); if (br.length) return no(br[0][0].toUpperCase() + br[0].slice(1));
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
  const row = (k, l) => `<div class="sc-r" data-k="${k}"><span class="sc-l"><b>${l}</b><small id="scE_${k}"></small></span><button type="button" data-sc-st="${k}" data-dir="-1" aria-label="${l} : moins">−</button>${k === 'lot' ? '' : `<span class="sc-sl"><i class="sc-typ hide" id="scY_${k}"></i><i class="sc-typ m hide" id="scM_${k}"></i><input type="range" id="scI_${k}" min="0" max="1" step="1" value="0" aria-label="${l} en points"></span>`}<b class="sc-v" id="scV_${k}">—</b><button type="button" data-sc-st="${k}" data-dir="1" aria-label="${l} : plus">+</button></div>`;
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
  el.addEventListener('input', e => { const m = /^scI_(sl|tp)$/.exec(e.target.id); if (!m) return; const v = Number(e.target.value); if (v !== scCfg()[m[1]]) ordVib(3); scPut(m[1], v, scLim()); });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled || b.classList.contains('or-hold')) return; const D = b.dataset, C = scCfg(); ordVib(8);
    if (D.sc === 'off') return scOff(); if (D.sc === 'cfg') { if (scLive(SKP.inst).length || SKP.T) return; SKP.open = !SKP.open; SKP.err = ''; return scDraw(); }
    if (D.sc === 'prep') return scPrep();
    if (D.scMin) return scMin(Number(D.scMin));
    if (D.scSt === 'lot') { if (!SKP.S) return; const st = ordLotStep(SKP.S); return scSet({ lot: +Math.min(ordLotMax(SKP.S), Math.max(ordLotMin(SKP.S), C.lot + st * Number(D.dir))).toFixed(6) }); }
    if (D.scSt) { const L = scLim(C); if (!L.st) return; const k = D.scSt, v = Number(D.dir) > 0 ? Math.floor(C[k] / L.st + 1e-6) + 1 : Math.ceil(C[k] / L.st - 1e-6) - 1; scPut(k, +Math.min(L.top, Math.max(L.st, v * L.st)).toFixed(5), L); }
  });
}
function scOn() {
  if (!CV.on || CV.sc) return; if (!ordOn()) { toast('Connecte d’abord ton compte : Réglages → cTrader.', true); return; }
  if (OR.sheet) ordClose(); cvBare(true); scBuild(); CV.sc = true; CV.el.classList.add('sc'); Object.assign(SKP, { inst: '', S: null, err: '', open: false }); scHalf(); ordEnsure(); scTick(); cvInert();
}
function scOff() { if (!CV.sc) return; if (OR.hold && $('cvSc').contains(OR.hold.el)) ordHoldCancel(); const n = scLive(SKP.inst).length; CV.sc = false; CV.el.classList.remove('sc'); cvInert(); if (n && CV.on) toast('Ton scalp reste ouvert : il est dans « en cours », avec sa sortie à l’heure.'); }
const scClk = ms => { const s = Math.max(0, Math.ceil(ms / 1e3)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function scDraw() {
  if (!CV.sc || !$('cvSc')) return; const S = SKP.S, C = scCfg(), set = (id, h) => { const e = $(id); if (e && e.__h !== h) { e.__h = h; e.innerHTML = h; } }, busy = !!SKP.T, P = S ? scLive(SKP.inst) : [], po = P[0], held = OR.hold && $('cvSc').contains(OR.hold.el);
  /* un scalp ouvert : la languette devient son compte à rebours */
  let msg = null, X = null, no = null, zn = null, side = null; const N = {}; const q = S ? ordQuote(S.id) : {}, tab = CV.el.querySelector('.sc-tab');
  tab.classList.toggle('live', !!po); if (po) SKP.open = false;
  if (po) {
    const m = scOf(po), H = hxOfPos(po), d = ordSide(po.tradeData.tradeSide), px = d > 0 ? q.bid : q.ask, r = d * (px - Number(po.price)) / m.sl, left = H && H.due ? H.due - Date.now() : NaN;
    set('scTab', `<b>${cvIc2(d)}${Number.isFinite(r) ? `${r >= 0 ? '+' : '−'}${frN(Math.abs(r), 1)} R` : '…'}</b><small>${!Number.isFinite(left) ? 'sans heure de sortie' : left > 0 ? `se ferme dans <u>${scClk(left)}</u>` : 'je la ferme…'}</small>`);
    $('scLeft').style.width = Number.isFinite(left) ? Math.max(0, Math.min(100, left / (m.min * 6e4) * 100)).toFixed(1) + '%' : '0';
    if (P.length > 1) msg = ['w', `${P.length} scalps ouverts ici : « Fermer » les prend un par un, le plus ancien d’abord`]; else if (!ordRobot5()) msg = ['w', 'Robot arrêté : garde l’appli ouverte'];
  } else {
    $('scLeft').style.width = '0'; const T = S ? scTicket(1) : null, V = S ? scTicket(-1) : null; X = T && ordState(T); N[1] = T ? scNo(T, X) : { t: SKP.err || 'Je charge le marché…' }; N[-1] = V ? scNo(V, ordState(V)) : N[1]; no = N[1] && N[-1] ? (N[1].side ? N[-1] : N[1]) : null; zn = (N[1] ? null : T.scalp.z) || (N[-1] ? null : V.scalp.z); if (!no) side = N[1] || N[-1]; /* un sens seulement : l'autre bouton est éteint, et c'est dit */
    const eur = X && X.risk > 0 ? X.risk : NaN, Z = X ? rsRoomC() : null;
    set('scTab', C.sl > 0 && C.tp > 0 ? `<b>${esc(SKP.inst)}<i class="s">${scPt(C.sl)}</i><i class="t">${scPt(C.tp)}</i><i class="m">${C.min} min</i></b><small>${Number.isFinite(eur) ? `${opEur(eur)} exposés` : ''}${Z && Z.lim > 0 && !Z.unk ? `, ${opEur(Math.max(0, Z.room))} de place` : ''}</small>` : `<b>${esc(SKP.inst)}</b><small>Stop, objectif, durée</small>`);
  }
  tab.setAttribute('aria-expanded', !!SKP.open); tab.classList.toggle('on', !!SKP.open); $('scCfg').classList.toggle('hide', !SKP.open);
  /* les réglages : le curseur s'arrête là où le prix ne va plus */
  if (SKP.open && S) {
    const L = scLim(C), pv = pvMap()[ordUp(SKP.inst)];
    for (const k of ['sl', 'tp']) {
      const i = $('scI_' + k), far = L.cap > 0 && C[k] > scTop(k, L) + 1e-9; i.disabled = !(L.cap > 0); if (L.cap > 0) { i.max = L.top; i.step = L.st; if (document.activeElement !== i || Number(i.value) !== C[k]) i.value = Math.min(L.top, C[k]); } i.style.setProperty('--p', L.cap > 0 ? Math.min(100, C[k] / L.top * 100).toFixed(1) + '%' : '0%');
      set('scV_' + k, C[k] > 0 ? `${scPt(C[k])}<small>pts</small>` : '—'); set('scE_' + k, C[k] > 0 && pv && C.lot > 0 ? `${k === 'sl' ? '−' : '+'}${opEur(C[k] * C.lot * pv)}` : 'obligatoire'); i.closest('.sc-r').classList.toggle('far', far);
      const y = $('scY_' + k); y.classList.toggle('hide', !(L.cap > 0)); if (L.cap > 0) y.style.setProperty('--y', Math.min(1, L.typ / L.top).toFixed(3)); $('scM_' + k).classList.toggle('hide', !(L.cap > 0));
    }
    set('scN', L.cap > 0 ? `<i></i>En ${C.min} min, d’habitude ${scPt(+(L.typ).toPrecision(2))} pts<i class="m"></i>rarement plus de ${scPt(L.cap)}` : L.v ? 'Pas assez de bougies sur ce marché' : 'Je regarde jusqu’où va le prix…');
    CV.el.querySelectorAll('[data-sc-min]').forEach(b => b.classList.toggle('on', Number(b.dataset.scMin) === C.min)); set('scV_lot', C.lot > 0 ? ordLotTxt(C.lot) : '—');
  }
  if (!po) {
    if (no) msg = [no.cfg || no.lock || /manque|place|touchée|jour|Pause|Gage|Faute/.test(no.t) ? 'w' : '', no.t, no.prep]; else if (side) msg = ['', side.t]; else if (zn) msg = ['', `Dans ta zone : ${scZTxt(zn)}`]; else if (!ordRobot5()) msg = ['', 'Robot arrêté : garde l’appli ouverte'];
  }
  if (SKP.err && Date.now() - SKP.at < 12e3) msg = ['e', SKP.err]; if (busy) msg = ['', 'Envoi à cTrader…']; if (SKP.tip) msg = ['', SKP.tip];
  if (!held || SKP.tip) { $('scMsg').classList.toggle('hide', !msg); $('scMsg').dataset.k = msg ? msg[0] : ''; set('scMsg', msg ? `<span>${esc(msg[1])}</span>${msg[2] ? '<button type="button" data-sc="prep">Préparer</button>' : ''}` : ''); }
  if (held) { if (OR.hold.el.dataset.hold === 'scgo' && N[OR.hold.el.dataset.side]) ordHoldCancel(); return; } /* rien ne change sous le doigt ; ce qui devient impossible arrête l'appui */
  for (const [id, d] of [['scS', -1], ['scB', 1]]) {
    const b = $(id), off = busy || !!po || !!N[d]; b.classList.toggle('off', off); b.dataset.ms = 800;
    const v = d > 0 ? q.ask : q.bid, t = (S ? ordFmt(v, Math.min(ordDg(S), v > 1000 ? 1 : 5)) : '—'), em = b.querySelector('em'); if (em.innerHTML !== t) em.innerHTML = t;
  }
  const c = $('scC'), cl = po && OR.busy[String(po.positionId)]; c.classList.toggle('off', !po || !!cl); c.dataset.pos = po ? po.positionId : ''; const ct = cl ? 'envoi…' : po ? `${ordLotTxt(Number(po.tradeData.volume) / S.lotSize)} lot` : 'rien d’ouvert', ce = c.querySelector('em'); if (ce.textContent !== ct) ce.textContent = ct;
}
async function scTick() {
  if (!CV.sc) return; if (!CV.on) { CV.sc = false; CV.el.classList.remove('sc'); return; }
  if (SKP.inst !== CV.inst) { Object.assign(SKP, { inst: CV.inst, S: null, err: '', open: false }); scHalf(); if (OR.hold) ordHoldCancel(); }
  if (!SKP.S && !SKP.ld) { const i = SKP.inst; SKP.ld = true; try { const S = await ordSpecFor(i); if (SKP.inst === i) { SKP.S = S; const C = scCfg(); SKP.open = !(C.sl > 0 && C.tp > 0) && !scLive(i).length; await ordSubNeeded(S.id).catch(() => { }); } } catch (e) { if (SKP.inst === i) scErr(ordHuman(e)); } finally { SKP.ld = false; } }
  scFit(); scDraw();
}
setInterval(() => { scTick().catch(() => { }); }, 400);
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-sc="on"]')) { ordVib(10); scOn(); } });

/* ---------- la zone sur le graphique ---------- */
function scBand(x, y, PW) {
  if (!CV.sc) return; for (const z of scZones(CV.inst)) { const a = y(z.hi), b = y(z.lo), c = z.d > 0 ? '#6dd5ed' : '#c4a1ff'; x.save(); x.globalAlpha = .13; x.fillStyle = c; x.fillRect(0, a, PW, Math.max(1, b - a)); x.globalAlpha = .6; x.strokeStyle = c; x.lineWidth = 1; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(0, a); x.lineTo(PW, a); x.moveTo(0, b); x.lineTo(PW, b); x.stroke(); x.setLineDash([]); x.globalAlpha = .95; x.fillStyle = c; x.font = '600 11px system-ui'; x.textAlign = 'left'; x.textBaseline = 'bottom'; x.fillText(z.d > 0 ? 'Zone d’achat' : 'Zone de vente', 8, a - 3); x.restore(); }
}

/* ---------- la zone dans la fiche (étape Trade, mode Scalping) ---------- */
/* depuis le mode scalp : une fiche neuve sur ce marché, déjà en Scalping. Une idée commencée est gardée */
function scPrep() {
  const inst = SKP.inst; if (ppDirty() || $('tId').value) { if (!fuFree()) return; clearT(); } chartClose(); $('tInstrument').value = inst; $('tMode').value = 'Scalping';
  go('prepare'); prepShow(); setPTab('uts'); updatePrepareStatus(); saveDraftT(); toast('Ta zone se choisit à l’étape Trade, sous le mode.');
}
/* ses zones tracées sur ce marché, les plus proches du prix d'entrée d'abord */
function scBoxes(inst) { const e = num(ppV('tEntryPlan')), D = (rdDraws(inst) || []).filter(cvIsBox).map(d => ({ id: d.id, ut: d.ut, ...bxR(d) })); return D.sort((a, b) => Number.isFinite(e) ? Math.abs((a.lo + a.hi) / 2 - e) - Math.abs((b.lo + b.hi) / 2 - e) : b.t1 - a.t1).slice(0, 4); }
const scRd = v => +Number(v).toFixed(v > 1000 ? 1 : v > 20 ? 3 : 5);
function scZPut(z) { $('tScZ').value = z ? `${scRd(z.lo)} à ${scRd(z.hi)}` : ''; ordVib(10); updatePrepareStatus(); saveDraftT(); scZDraw(); }
function scZDraw() {
  const el = $('scZone'); if (!el) return; const inst = ppV('tInstrument'), on = ppV('tMode') === 'Scalping' && !!inst && notExecuted(); if (!on) { setHtml(el, ''); return; }
  const id = $('tId').value, old = id && trades.find(t => t.id === id), fix = old && scZP(((old.snapshot || {}).fields || {}).tScZ), z = fix || scZP($('tScZ').value), e = num(ppV('tEntryPlan')), w = v => scWide(v, inst), pts = v => `${fmPx(scRd(v.hi - v.lo))} pts`;
  if (SKP.zw && SKP.zw.inst === inst && !CV.on) { const n = scBoxes(inst).filter(b => !SKP.zw.ids.includes(b.id)); SKP.zw = null; if (n.length === 1 && !w(n[0]) && !fix) { scZPut(n[0]); return; } } /* il revient du graphique avec une zone de plus : c'est celle-là */
  const L = z ? [] : scBoxes(inst);
  setHtml(el, `<label>Zone de scalp</label>${z ? `<div class="scz-on"><b>${scZTxt(z)}</b><span>${pts(z)}${fix ? ', photographiée' : ''}</span>${fix ? '' : '<button type="button" data-scz="off" aria-label="Enlever la zone">' + cvIc('x') + '</button>'}</div>${w(z) ? `<p class="hint scz-w">Trop large pour un scalp : ${fmPx(+w(z).toPrecision(2))} pts au plus en 15 min.</p>` : Number.isFinite(e) && (e < z.lo || e > z.hi) ? '<p class="hint scz-w">Ton entrée est hors de cette zone.</p>' : ''}`
    : `<div class="scz-l">${L.map((b, i) => `<button type="button" data-scz="${i}" ${w(b) ? 'disabled' : ''}><b>${scZTxt(b)}</b><small>${b.ut}, ${w(b) ? 'trop large' : pts(b)}</small></button>`).join('')}<button type="button" class="new" data-scz="new">${CV_ICO.box}Tracer une zone</button></div><p class="hint">Après trop de pertes, le mode scalp ne s’ouvre que dans une zone préparée.</p>`}`); SKP.zl = L;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-scz]'); if (!b || b.disabled) return; const k = b.dataset.scz, inst = ppV('tInstrument');
  if (k === 'off') return scZPut(null); if (k !== 'new') { const z = (SKP.zl || [])[Number(k)]; return z && scZPut(z); }
  ordVib(8); SKP.zw = { inst, ids: (rdDraws(inst) || []).filter(cvIsBox).map(d => d.id) }; chartOpen(); cvSet(inst, 'M5').catch(() => { }); cvToolSet('box');
});
setInterval(() => { if (dataLoaded && curPage === 'prepare' && !CV.on && !document.hidden) scZDraw(); }, 900); /* ses traits arrivent un peu après la page */
