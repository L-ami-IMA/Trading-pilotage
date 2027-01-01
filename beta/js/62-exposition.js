/* ---------- EXPOSITION (25/12, 15 h 07, sa demande) ----------
   Combien chaque position, ouverte ou en attente, prend de sa ligne d'arrêt du jour, et ce qu'il reste.
   Exposé = ce que tu perdrais si le stop de MAINTENANT était touché : lot encore ouvert × distance entrée → stop × valeur du point.
   À break even ou protégée : 0. Fermée sans perte : tout redevient disponible. Fermée en perte : la perte reste comptée (même somme que la ligne d'arrêt).
   Deux bornes, parce que personne ne connaît la fin d'avance (16 h 01, son « Oui ») : au pire = tout finit au stop, l'un après l'autre ou ensemble c'est la même somme ;
   mieux = ce qui est en cours finit à break even ou au-dessus. Position fermée mais résultat pas encore reçu : elle compte toujours comme au pire.
   Disponible = ligne d'arrêt − pertes du jour − ce que ses gains protégés ferment (`lock`, 89) − exposé. Un gain n'agrandit jamais la place. Affichage seulement : aucune règle d'envoi ne lit ce fichier. */
const exSpec = o => OR.spec[Number(o.tradeData.symbolId)] || {}, exPv = i => pvMap()[String(i || '').toUpperCase()];
/* un ordre qui attend un prix, une entrée qui attend sa ligne : son lot et son stop prévus */
function exOrd(o) { const S = exSpec(o), pv = exPv(S.inst), sl = Number(o.stopLoss), e = Number(o.limitPrice || o.stopPrice); return sl > 0 && e > 0 && pv && S.lotSize ? Math.max(0, ordSide(o.tradeData.tradeSide) * (e - sl)) * Number(o.tradeData.volume) / S.lotSize * pv : NaN; }
function exLn(s) { const pv = exPv(s.inst), v = ordNum(s.slD) * lnLot(s) * pv; return pv && v > 0 ? v : NaN; }
/* exposition prévue d'une entrée d'après sa clé de lien (« s: » ligne, « c: » ordre) */
function exKey(k) { if (k[0] === 's') { const s = lnList().find(x => 's:' + x.sid === k); return s ? exLn(s) : NaN; } const o = ordListOrds().find(x => 'c:' + gfCid(x) === k), l = o ? null : lnList().find(x => 'c:' + x.cid === k); return o ? exOrd(o) : l ? exLn(l) : NaN; }
const exSum = A => A.reduce((a, v) => a + (Number.isFinite(v) ? v : 0), 0);
function exNow() {
  const M = trades.filter(t => isExec(t) && !isClosed(t)).map(mlOfT), ask = opAsk(), lim = dayStopLine();
  const part = exSum(M.map(m => m.t && m.t.ct && Number(m.t.ct.closedLots) > 0 ? Math.max(0, -Number(m.t.ct.net)) : 0)), pnl = dayStats().pnl, loss = Math.max(0, -pnl) + part, F = pgDayF(), lock = F === null ? 0 : Math.max(0, Math.min(lim, lim - (pnl - part - F)) - loss); /* moitié déjà fermée en perte : perdue, même si le reste est encore ouvert */
  const gone = duoAll().flatMap(p => { const a = exKey(p.a), b = exKey(p.b); return a > 0 && b > 0 ? [a < b ? p.a : p.b] : []; }); /* « une seule des deux » : seule la plus lourde compte */
  const eur = exSum(M.map(m => m.risk)) + exSum(ask.map(opRisk)), W = [...ordListOrds().map(o => gone.includes('c:' + gfCid(o)) ? 0 : exOrd(o)), ...lnList().map(s => gone.includes('s:' + s.sid) || gone.includes('c:' + s.cid) ? 0 : exLn(s))], wait = exSum(W);
  return { lim, loss, lock, F, eur, wait, n: M.length + ask.length, nw: W.length, unk: M.filter(m => !(m.sl > 0) || (!Number.isFinite(m.risk) && exOpen(m))).length + ask.filter(p => !Number.isFinite(opRisk(p))).length + W.filter(v => !Number.isFinite(v)).length, free: Math.max(0, lim - loss - lock - eur) };
}
const exOpen = m => m.d * (m.sl - m.e) < 0; /* le stop est encore du côté de la perte */
/* part de la ligne d'arrêt : '' si elle n'est pas fixée */
const exPc = (v, lim = dayStopLine()) => !(lim > 0) || !Number.isFinite(v) ? '' : v <= 0.004 ? '0 %' : v / lim < .01 ? '< 1 %' : `${Math.round(100 * v / lim)} %`;
const exWith = (v, txt) => { const p = exPc(v); return p ? `${txt}, ${p}` : txt; };
const exTwo = v => Number.isFinite(v) ? `${opEur(v)}${exPc(v) ? `</small><small>${exPc(v)} si prise` : ''}` : ''; /* une ligne qui attend : le montant, puis sa part de la ligne d'arrêt */
const exMini = v => Number.isFinite(v) ? exWith(v, opEur(v)) : ''; /* sur une ligne : « 60 €, 20 % » */
/* sa part se compte toujours sur ce qu'une journée peut perdre ; le mot change quand la ligne est montée au-dessus de zéro */
const EX_L = { toString: () => pgDayF() === null ? 'de ta ligne d’arrêt' : 'de ta place du jour' };

const exDone = () => { const V = hmVerdict(); return V.vt === 'bad' || !!V.vol; };
/* « 200 € au pire », et ce que ce serait si les positions en cours finissent à break even ou mieux ('' = un seul chiffre possible) */
const exWorst = E => E.unk ? '' : ' au pire'; /* une position sans stop : il n'y a plus de pire connu */
const exIf = (E, v) => { const b = E.lim - E.loss - E.lock - v; return E.eur > .5 && b >= .5 ? `<b>${opEur(b)}</b> si ${E.n > 1 ? 'tes positions en cours finissent' : 'ta position en cours finit'} à BE ou mieux` : ''; };
/* la jauge : perdu, exposé, puis (hachuré) ce qui s'ajouterait si tout ce qui attend partait ; le vide = disponible */
function exGauge(E = exNow(), over0 = exDone()) { /* over0 : journée finie, « disponible » serait une invitation */
  if (!(E.lim > 0) || !(E.n || E.nw || E.loss > .004 || E.lock > .004)) return '';
  const w = v => 100 * v / E.lim, l = Math.min(100, w(E.loss)), g = Math.min(100 - l, w(E.lock)), p = Math.min(100 - l - g, w(E.eur)), a = Math.min(100 - l - g - p, w(E.wait)), over = E.loss + E.lock + E.eur + E.wait - E.lim;
  const T = [E.loss > .004 ? `<b class="l">${opEur(E.loss)} ${E.loss < 2 ? 'perdu' : 'perdus'}</b> aujourd’hui, ${exPc(E.loss, E.lim)}${E.n ? '' : ' ' + EX_L}` : '', E.n ? `<b class="p">${expTxt(E.eur)}</b>, ${exPc(E.eur, E.lim)} ${EX_L}` : ''].filter(Boolean).join('<br>');
  return `<div class="ex"><div class="ex-b" aria-hidden="true">${l ? `<i class="l" style="width:${l.toFixed(1)}%"></i>` : ''}${p ? `<i class="p" style="width:${p.toFixed(1)}%"></i>` : ''}${a ? `<i class="w" style="width:${a.toFixed(1)}%"></i>` : ''}${g ? `<i class="g" style="width:${g.toFixed(1)}%"></i>` : ''}</div>
    <p><span>${T || 'Rien d’exposé'}</span>${over0 ? '' : `<span><b>${opEur(E.free)}</b> ${E.free < 2 ? 'disponible' : 'disponibles'}</span>`}</p>
    ${E.nw ? `<p class="${over > .5 ? 'o' : ''}"><span>${E.nw > 1 ? 'Les ' + E.nw + ' qui attendent' : 'Celle qui attend'} : ${opEur(E.wait)}, ${exPc(E.wait, E.lim)}</span><span>${over0 && over <= .5 ? '' : over > .5 ? `${opEur(over)} de trop${exWorst(E)}` : `resterait ${opEur(Math.max(0, -over))}${exWorst(E)}`}</span></p>${!over0 && exIf(E, E.wait) ? `<p class="b"><span>${over > .5 ? 'Mais il resterait' : 'Ou'} ${exIf(E, E.wait)}</span></p>` : ''}` : ''}
    ${E.unk ? `<p class="o"><span>${E.unk > 1 ? E.unk + ' ne sont pas comptées' : 'Une n’est pas comptée'} : sans stop, ou valeur du point inconnue</span></p>` : ''}</div>`;
}
/* une phrase dans la grande carte d'une position */
function exPosLine(m) {
  if (!m || !(m.sl > 0)) return m && m.pos ? '<p class="ex-l o">Sans stop : ton exposition n’a pas de limite</p>' : '';
  if (!exOpen(m)) return '<p class="ex-l ok"><b>0 % exposé</b> Son stop ne peut plus te coûter</p>';
  return m.risk > 0 ? `<p class="ex-l"><b>${expTxt(m.risk)}</b>${exPc(m.risk) ? `, ${exPc(m.risk)} ${EX_L}` : ''}</p>` : '<p class="ex-l o">Exposition inconnue : valeur du point à régler</p>';
}
/* … et dans celle d'un ordre ou d'une entrée armée : ce qu'elle ajouterait, ce qu'il resterait */
function exWaitLine(v, nosl) {
  if (!Number.isFinite(v)) return `<p class="ex-l o">${nosl ? 'Sans stop : ton exposition n’aurait pas de limite' : 'Exposition inconnue : valeur du point à régler'}</p>`;
  const E = exNow(), rest = E.free - v, pc = exPc(v, E.lim), b = exIf(E, v), more = E.nw > 1 ? `, sans compter ${E.nw > 2 ? `les ${E.nw - 1} autres qui attendent` : 'l’autre qui attend'}` : '';
  return `<p class="ex-l ${E.lim > 0 && rest < -.5 ? 'o' : ''}"><b>${opEur(v)} de plus si elle est prise</b>${pc ? `, ${pc} ${EX_L}${exDone() ? '' : `<br>${rest < -.5 ? `${opEur(-rest)} de trop${exWorst(E)} : il te reste ${opEur(E.free)}${b ? `. Il te resterait ${b}` : ''}` : `Il te resterait <b>${opEur(Math.max(0, rest))}</b>${exWorst(E)}${b ? `, ${b}` : ''}${more}`}`}` : ''}</p>`;
}

/* ---------- « Graph » d'un ordre ou d'une entrée armée ---------- */
function exGraph(k) {
  let inst = '', ut = CV.ut, v = [];
  if (k[0] === 'o') { const o = OR.ord[k.slice(1)]; if (!o) { toast('Cet ordre n’attend plus.'); return; } inst = exSpec(o).inst; v = [o.limitPrice || o.stopPrice, o.stopLoss, o.takeProfit].map(Number); }
  else { const rv = k[0] === 'r' && rsGet(k.slice(1)), s = rv ? (rv.kind === 'px' ? null : { ...rv.ln, slD: rv.ln.slD0 }) : (CT.orLines || {})[k.slice(1)]; if (rv && !s) { inst = rv.inst; v = [rv.px, rv.sl, rv.tp]; } else if (!s) return; if (s) { inst = s.inst; let p = NaN; try { const d = lnGeo(s); if (d) p = lnAt(d, Date.now(), inst); } catch { } const u = s.geo && s.geo.ut; if (CV_UTS.includes(u) && cvPer(ut) > cvPer(u)) ut = u; /* un trait ne se voit pas sur une UT plus grande que la sienne */ v = [p, p - s.side * ordNum(s.slD), lnTpD(s) > 0 ? p + s.side * lnTpD(s) : NaN]; } }
  if (!inst) { toast('Instrument inconnu.', true); return; }
  if (OR.sheet) ordClose(); ML.s = k; if (!CV.on) chartOpen(); if (CV.inst !== inst || CV.ut !== ut) cvSet(inst, ut);
  CV.off = 0; CV.ym = null; CV.sel = null; CV.tool = null; OR.posFit = { inst: String(inst).toUpperCase(), v: v.filter(x => x > 0) }; cvPosSync.at = 0; cvDrChrome(); cvDirty();
}
const exGraphBtn = k => `<button type="button" class="or-soft ex-g" data-ex-graph="${esc(k)}">${cvIc('chart')}Graph</button>`;
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ex-graph]'); if (b) { e.stopPropagation(); ordVib(8); exGraph(b.dataset.exGraph); return; } const f = e.target.closest && e.target.closest('[data-ex-fiche]'); if (f) { ordVib(8); ordClose(); if (CV.on) chartClose(); go('journal'); showT(f.dataset.exFiche); } });
