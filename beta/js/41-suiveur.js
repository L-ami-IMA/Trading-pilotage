/* ==========================================================================
   41. LE SUIVEUR, À LA MAIN (23/12, à sa demande : « ça a vibré puis plus rien »)
   Avant : un toucher sur « Suiveur » l'activait chez cTrader, sans rien dire, à la distance qu'il y avait À CET INSTANT entre le prix et le stop.
   En perte, le prix est près du stop : le suiveur partait donc d'autant plus serré que la position allait mal.
   Maintenant : un toucher ouvre un réglage, rien ne part avant l'appui maintenu.
   · UN réglage, la distance en points ; UN choix, « une fois en gain » (défaut en perte) ou « dès maintenant ».
   · Une fois en gain : démarre quand le gain vaut la distance, donc le stop part de l'entrée, jamais plus loin. L'appli doit être ouverte pour le démarrer.
   · Ensuite c'est cTrader qui suit, appli fermée comprise. Jamais en arrière. La carte dit où il en est ; « Arrêter » laisse le stop où il est.
   Gardé dans CT.orTrl[posId] = { D, from, at } (en marche) ou { wait: 1, D, at } (en attente) ; dans la fiche : t.trailMan.
   ========================================================================== */
const trOf = id => ((CT && CT.orTrl) || {})[String(id)] || null;
async function trPut(id, v) { const A = { ...((CT && CT.orTrl) || {}) }; Object.keys(A).forEach(k => { if (k !== String(id) && !OR.pos[k]) delete A[k]; }); if (v) A[String(id)] = v; else delete A[String(id)]; await ctSave({ orTrl: A }); }
const trPts = v => String(+Number(v).toFixed(Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 1 ? 1 : 5)).replace('.', ',') + ' pts';
/* tout ce qu'il faut savoir de la position, au prix de maintenant */
function trCtx(id) {
  const po = OR.pos[String(id)]; if (!po) return null;
  const S = OR.spec[Number(po.tradeData.symbolId)] || {}, dg = ordDg(S), d = ordSide(po.tradeData.tradeSide), q = ordQuote(S.id), px = d > 0 ? q.bid : q.ask, e = Number(po.price), cur = Number(po.stopLoss), R = ordPosR(String(id), po), st = ordStep(S, e);
  const base = cur > 0 && d * (cur - e) > 0 ? cur : e; /* le suiveur « en gain » part de l'entrée, ou du stop s'il protège déjà mieux */
  return { id: String(id), po, S, dg, d, px, e, cur, R, st, base, gap: d * (px - cur), gain: d * (px - e), min: Math.max(st, Math.ceil(2 * Math.abs((q.ask - q.bid) || 0) / st) * st), on: !!po.trailingStopLoss };
}
const trPlanned = (id, po) => !!((CT.orPil || {})[id] && (CT.orPil || {})[id].step < 2) || !!(ordPosPlan(po) && !ordStopMarkOf(id)); /* une sortie automatique est déjà prévue */
function trOpen(id) {
  id = String(id); if (OR.trp && OR.trp.pos === id) { OR.trp = null; ordRenderPos(); return; }
  const C = trCtx(id); if (!C) return; if (!(C.cur > 0)) { toast('Pose d’abord un stop : le suiveur part de lui.', true); return; }
  const w = trOf(id), D = w ? w.D : Number.isFinite(C.R) ? C.R : C.gap; OR.edit = null;
  OR.trp = { pos: id, D: ordInp(String(+(Math.max(C.min, Math.round(D / C.st) * C.st)).toFixed(C.dg))), when: 'gain' }; trWhen(C.on || trPlanned(id, C.po) || C.gain > 0 ? 'now' : 'gain');
}
/* ce qui va se passer, calculé au prix de maintenant */
function trInfo() {
  const T = OR.trp, C = T && trCtx(T.pos); if (!C) return null; const D = ordNum(T.D), F = v => ordFmt(v, C.dg);
  if (!Number.isFinite(C.px)) return { C, miss: 'J’attends le prix' };
  if (!(D > 0)) return { C, miss: 'Écris une distance' };
  if (D < C.min - 1e-9) return { C, miss: `Trop serré : ${trPts(C.min)} au moins` };
  if (T.when === 'gain') { const at = C.base + C.d * D, go = C.d * (C.px - at) >= 0;
    if (!go) return { C, D, wait: true, at, say: `Démarre à <b>${F(at)}</b>${C.base === C.e ? `, soit ${trPts(D)} de gain. Ton stop passe alors à l’entrée, puis suit chaque point gagné.` : '. Ton stop suit alors chaque point gagné.'} D’ici là il reste à ${F(C.cur)}.`, note: 'Garde l’appli ouverte pour qu’il démarre. Ensuite cTrader continue seul.' }; }
  if (C.gap <= C.min / 2) return { C, miss: 'Le prix touche presque ton stop' };
  const near = D >= C.gap - 10 ** -C.dg / 2, eff = near ? C.gap : D, run = trOf(C.id), sl = near ? C.cur : ordRound(C.px - C.d * D, C.dg);
  if (C.on && near) return { C, miss: run && Math.abs(run.D - D) < C.st / 2 ? 'C’est ton réglage actuel' : `Il ne s’écarte jamais : moins de ${trPts(C.gap)}` }; /* renvoyer le même stop resserrerait la distance chez cTrader */
  return { C, D: eff, sl, near, say: near ? `Ton stop est déjà à ${trPts(eff)} du prix : il reste à <b>${F(C.cur)}</b>, puis suit à cette distance.` : `Ton stop passe tout de suite à <b>${F(sl)}</b>, puis suit à ${trPts(eff)}.`,
    warn: C.gain < 0 ? `Tu es en perte : ${trPts(eff)} contre toi et tu es sorti, même si ton idée était bonne.` : '', note: 'Il suit chaque point gagné, jamais en arrière, même appli fermée.' };
}
function trPanel(id) {
  const T = OR.trp, C = trCtx(id); if (!C) return ''; const pl = trPlanned(id, C.po), R = C.R, cur = ordNum(T.D);
  const chip = (k, l) => { const v = +(Math.round(R * k / C.st) * C.st).toFixed(C.dg); return v >= C.min && (T.when === 'gain' || v <= C.gap + C.st) ? `<button type="button" class="${Math.abs(v - cur) < C.st / 2 ? 'on' : ''}" data-tr-set="${v}">${l}</button>` : ''; };
  return `<div class="or-ed or-trp"><b class="tr-h">Le stop suit le prix</b>
    ${C.on ? '' : pl ? '<small class="tr-n">Une sortie automatique est déjà prévue pour cette position. L’activer ici la remplace.</small>' : `<div class="or-seg"><button type="button" class="${T.when === 'gain' ? 'on' : ''}" data-tr-when="gain">Une fois en gain</button><button type="button" class="${T.when === 'now' ? 'on' : ''}" data-tr-when="now">Dès maintenant</button></div>`}
    <div class="or-row or-sl"><span class="or-lab"><b>À quelle distance</b><small>en points</small></span><div class="or-in"><span class="or-cap"><button type="button" class="or-stp" data-tr-stp="1" data-dir="-1" aria-label="Plus près">−</button><input data-tr-d="1" inputmode="decimal" value="${esc(T.D)}" aria-label="Distance en points"><button type="button" class="or-stp" data-tr-stp="1" data-dir="1" aria-label="Plus loin">+</button></span></div></div>
    ${Number.isFinite(R) ? `<div class="tr-c">${chip(.5, '½ R')}${chip(1, '1 R')}</div>` : ''}
    <div id="trSay"></div><div id="trBtn"></div>
    ${C.on ? `<button type="button" class="or-soft" data-p-act="troff" data-pos="${id}">Arrêter le suiveur, le stop reste là</button>` : ''}
    <button type="button" class="or-soft" data-p-act="trail" data-pos="${id}">Fermer</button></div>`;
}
function trCalc() {
  const I = OR.trp && trInfo(), s = $('trSay'), b = $('trBtn'); if (!I || !s || !b) return;
  setHtml(s, I.miss ? '' : `<p>${hmNb(I.say)}</p>${I.warn ? `<p class="w">${hmNb(I.warn)}</p>` : ''}<small>${I.note}</small>`);
  document.querySelectorAll('[data-tr-set]').forEach(x => x.classList.toggle('on', Math.abs(Number(x.dataset.trSet) - ordNum(OR.trp.D)) < I.C.st / 2));
  if (OR.hold && b.contains(OR.hold.el)) return; /* jamais redessiné sous le doigt */
  setHtml(b, I.miss ? `<button type="button" class="or-hold off" disabled><b>${esc(I.miss)}</b></button>` : `<button type="button" class="or-hold go" data-hold="trgo" data-ms="600"><span class="or-hold-fill"></span><b>${I.wait ? 'Programmer le suiveur' : I.C.on ? 'Changer la distance' : 'Activer le suiveur'}</b><small>Maintiens pour confirmer</small></button>`);
}
/* « dès maintenant » : la distance ne peut pas dépasser l'écart actuel, le champ montre donc la vraie */
function trWhen(k) { const T = OR.trp, C = T && trCtx(T.pos); if (!C) return; T.when = k; const D = ordNum(T.D); if (k === 'gain' && T.D0) { T.D = T.D0; T.D0 = ''; } if (k === 'now' && !C.on && D > C.gap && C.gap >= C.min) { T.D0 = T.D; T.D = ordInp(String(+(Math.floor(C.gap / C.st + 1e-6) * C.st).toFixed(C.dg))); } ordRenderPos(); }
function trStep(dir) { const T = OR.trp, C = T && trCtx(T.pos); if (!C) return; const v = Math.max(C.min, +((ordNum(T.D) || C.min) + dir * C.st).toFixed(C.dg)); trSet(v); }
function trSet(v) { OR.trp.D = ordInp(String(v)); OR.trp.D0 = ''; const i = document.querySelector('[data-tr-d]'); if (i) i.value = OR.trp.D; trCalc(); }
/* la fiche garde la trace, même quand le stop n'a pas encore bougé */
async function trNote(id, sl, lab, patch) {
  let t = ordFicheOf(id); if (!t) return; if (sl) t = await ordFicheStop(t, sl, '', 'gestion') || t;
  const at = new Date().toISOString(), u = { ...t, ...patch, events: [...(t.events || []), { date: at, label: lab }], updated: at }; await dbPut('trades', u); upsert(trades, u); renderAll();
}
/* activer pour de vrai : jamais annoncé sans l'avoir vu chez cTrader */
async function trSend(id, sl, D, from) {
  const p0 = OR.pos[id] || {}, on = !!p0.trailingStopLoss, was = Number(p0.stopLoss); let lost = false;
  try { await ordAmendPos(id, { sl, trail: true }); }
  catch (e) { if (!e.lost) throw e; lost = true; await ordC(); await ordReconcile(); }
  const po = OR.pos[id]; if (!po) throw new Error('Cette position n’est plus ouverte chez cTrader.'); if (!po.trailingStopLoss) throw new Error('cTrader n’a pas confirmé le suiveur : rien n’a changé.');
  /* réponse perdue alors qu'il suivait déjà : « il suit » ne prouve pas la NOUVELLE distance. Seul un stop arrivé au prix demandé la prouve. Avant (29/12), l'appli l'annonçait et la notait quand même */
  if (lost && on) { const d = ordSide(po.tradeData.tradeSide), tk = 10 ** -ordDg(OR.spec[Number(po.tradeData.symbolId)]) / 2; if (!(d * (sl - was) > tk && d * (Number(po.stopLoss) - sl) >= -tk)) throw new Error('cTrader n’a pas confirmé la nouvelle distance : l’ancienne est peut-être toujours là. Réessaie.'); }
  if ((CT.orPil || {})[id]) { const P = { ...CT.orPil }; delete P[id]; await ctSave({ orPil: P }); } /* le pilote remettrait son propre stop par-dessus */
  if (typeof folOf === 'function' && folOf(po)) await folSave(id, { slOff: 1 }); /* le stop ne suit plus sa ligne */
  await trPut(id, { D, from, at: Date.now() });
  await trNote(id, ordSlNow(id, sl), `🪜 Suiveur activé à ${trPts(D)} du prix`, { trailMan: { D, at: new Date().toISOString() } });
}
async function trApply() {
  const I = trInfo(); if (!I || I.miss) return; const id = I.C.id; if (OR.busy[id]) return;
  OR.busy[id] = 'trail'; OR.trp = null; ordRenderPos();
  try {
    if (I.wait) { await trPut(id, { wait: 1, D: I.D, at: Date.now() }); await trNote(id, 0, `🪜 Suiveur programmé : ${trPts(I.D)}, une fois en gain`, {}); ordVib(15); toast(`Suiveur programmé : il démarre à ${ordFmt(I.at, I.C.dg)}.`); }
    else { const was = trOf(id); await trSend(id, I.sl, I.D, I.C.on && was && was.from ? was.from : I.C.cur); ordVib([15, 30, 15]); toast(`Suiveur en marche, à ${trPts(I.D)} du prix.`); }
  } catch (e) { toast(ordHuman(e), true); ordVib([60, 40, 60]); }
  finally { delete OR.busy[id]; ordRenderPos(); }
}
async function trOff(id) {
  const C = trCtx(id); if (!C || OR.busy[id]) return; OR.busy[id] = 'trail'; OR.trp = null; ordRenderPos();
  try { if (!await ordPlanStop(id)) throw new Error('Le robot n’est pas prévenu : il relancerait le suiveur. Rien n’a changé, réessaie.'); /* sinon le robot, ou le pilote, relançait le suiveur au prix suivant (24/12) */ await ordAmendPos(id, { off: 1 }); const at = Number((OR.pos[id] || C.po).stopLoss); if (OR.pos[id] && OR.pos[id].trailingStopLoss) throw new Error('cTrader n’a pas confirmé : le suiveur tourne encore.'); await trPut(id, null); await trNote(id, 0, `🪜 Suiveur arrêté, stop laissé à ${ordFmt(at, C.dg)}`, { trailMan: null }); ordVib(15); toast(`Suiveur arrêté. Ton stop reste à ${ordFmt(at, C.dg)}.`); }
  catch (e) { toast(ordHuman(e), true); }
  finally { delete OR.busy[id]; ordRenderPos(); }
}
async function trCancel(id) { await trPut(id, null); await trNote(id, 0, '🪜 Suiveur programmé annulé', {}); ordVib(10); toast('Suiveur annulé. Ton stop ne bouge pas.'); ordRenderPos(); }
/* à chaque prix : le suiveur programmé démarre quand le gain vaut sa distance */
async function trTick(symId) {
  for (const id of Object.keys((CT && CT.orTrl) || {})) {
    const w = trOf(id), C = w && w.wait ? trCtx(id) : null; if (!C || Number(C.po.tradeData.symbolId) !== symId || !Number.isFinite(C.px) || OR.busy[id]) continue;
    if (C.on) { await trPut(id, { D: w.D, from: C.cur, at: Date.now() }); continue; }
    if (C.d * (C.px - C.base) < w.D || Date.now() - (w.last || 0) < 8000 || (w.ko || 0) >= 3) continue;
    OR.busy[id] = 'trail'; const s = ordRound(C.px - C.d * w.D, C.dg), sl = C.d * (s - C.cur) > 0 ? s : C.cur;
    try { await trSend(id, sl, w.D, C.cur); ordVib([15, 30, 15]); toast(`Suiveur en marche : ton stop est à ${ordFmt(sl, C.dg)}.`); }
    catch (e) { const ko = (w.ko || 0) + 1; await trPut(id, { ...w, ko, last: Date.now() }); if (ko === 3) toast('Le suiveur programmé n’a pas pu démarrer : ' + ordHuman(e), true); }
    finally { delete OR.busy[id]; ordRenderSoft(); }
  }
}
/* où il en est, en une ligne (carte En cours et Accueil) */
function trTxt(id) {
  const C = trCtx(id), w = trOf(id); if (!C) return null; const F = v => ordFmt(v, C.dg);
  if (C.on) { const p = (CT.orPil || {})[id], D = w && !w.wait ? w.D : p && Number.isFinite(C.R) ? ordPilDist(p) * C.R : NaN, mv = w && w.from > 0 ? C.d * (C.cur - w.from) : 0;
    return { on: true, h: 'Suiveur en marche', s: `${Number.isFinite(D) ? `À ${trPts(D)} du meilleur prix` : 'Il suit le meilleur prix'}. ${mv > 10 ** -C.dg ? `Stop avancé de ${trPts(mv)}.` : 'Le stop n’a pas encore bougé.'}` }; }
  if (w && w.wait) return { h: (w.ko || 0) >= 3 ? 'Suiveur pas démarré' : 'Suiveur programmé', s: (w.ko || 0) >= 3 ? 'cTrader l’a refusé trois fois. Règle-le à nouveau.' : `Démarre à ${F(C.base + C.d * w.D)}, appli ouverte. Ton stop ne bouge pas d’ici là.` };
  return null;
}
function trLine(id) { const x = trTxt(id); return x ? `<div class="or-trl${x.on ? ' on' : ''}">${cvIc('steps')}<span><b>${x.h}</b><small>${x.s}</small></span><button type="button" class="linkbtn" data-p-act="${x.on ? 'trail' : 'trcancel'}" data-pos="${id}">${x.on ? 'Régler' : 'Annuler'}</button></div>` : ''; }
