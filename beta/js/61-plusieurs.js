/* ---------- PLUSIEURS POSITIONS ET ORDRES EN MÊME TEMPS (25/12, sa demande : « si j'en ai 5 en cours ? ») ----------
   Une seule chose en cours : sa grande carte, comme avant. À partir de deux : une ligne chacune (sens, prix entre stop et objectif, R, montant exposé) ;
   un toucher ouvre SA grande carte à la place de sa ligne, une seule à la fois. Même présentation sur l'Accueil et dans Ordre → En cours.
   L'ordre des lignes ne dépend jamais du prix : rien ne change de place sous le doigt. Sans stop en premier, puis par instrument, le plus récent d'abord. */
const ML = { h: '', s: '', hits: [] }; /* carte ouverte : h = Accueil (fiche), s = Ordre → En cours (position, « o… » ordre, « l… » entrée sur ligne) */
const expTxt = (v, pre = '') => `${pre}${opEur(v)} ${Math.abs(v) < 2 ? 'exposé' : 'exposés'}`;

function mlOfPo(po, key) {
  const id = String(po.positionId), S = OR.spec[Number(po.tradeData.symbolId)] || {}, d = ordSide(po.tradeData.tradeSide), e = Number(po.price), sl = Number(po.stopLoss), lots = S.lotSize ? Number(po.tradeData.volume) / S.lotSize : NaN;
  const inst = S.inst || (S.name ? ctInstr(S.name) : '…'), pv = pvMap()[String(inst).toUpperCase()], q = ordQuote(S.id);
  return { key: key || id, pos: id, d, inst, lots, e, sl, tp: Number(po.takeProfit), px: d > 0 ? q.bid : q.ask, R: ordPosR(id, po), risk: sl > 0 && pv ? Math.max(0, d * (e - sl)) * lots * pv : NaN, at: Number(po.tradeData.openTimestamp) || 0, dg: ordDg(S), t: ordFicheOf(id) };
}
function mlOfT(t) {
  const po = OR.c && t.ct && OR.pos[String(t.ct.posId)]; if (po) return { ...mlOfPo(po, t.id), t };
  const e = num(t.tEntryActual), s0 = num(stop0(t) || t.tStop), r = riskOpen(t);
  return { key: t.id, d: sgn(t.tDirection), inst: t.tInstrument || '—', lots: num(t.tLotActual || t.tLotPlan) - (Number(t.ct && t.ct.closedLots) || 0), e, sl: num(t.tStop), tp: num(t.tTarget), px: NaN, R: Math.abs(e - s0), risk: r.v > 0 ? r.v : NaN, at: execTsOf(t), dg: 2, t };
}
const mlFind = k => { const t = trades.find(x => x.id === k); return t ? (isClosed(t) ? null : mlOfT(t)) : OR.pos[k] ? mlOfPo(OR.pos[k]) : null; };
/* sans stop d'abord ; puis les positions d'un même instrument ensemble, l'instrument le plus récent en premier */
function mlSort(A) {
  const last = {}; A.forEach(m => { last[m.inst] = Math.max(last[m.inst] || 0, m.at); });
  const no = m => m.sl > 0 ? 1 : 0; return A.slice().sort((a, b) => no(a) - no(b) || last[b.inst] - last[a.inst] || String(a.inst).localeCompare(String(b.inst)) || b.at - a.at || String(a.key).localeCompare(String(b.key)));
}
/* un mot par position : ce qu'elle peut encore coûter */
function mlSay(m) {
  if (m.pos && OR.busy[m.pos]) return ['w', 'Envoi…'];
  if (!(m.sl > 0)) return ['bad', m.pos ? 'Sans stop' : 'Stop inconnu'];
  const g = m.d * (m.sl - m.e); if (Math.abs(g) <= Math.max(Math.abs(m.e) * 1e-9, 10 ** -m.dg / 2)) return ['ok', 'Break even', exPc(0)];
  if (g > 0) return ['ok', m.R > 0 ? `Protégé +${frN(g / m.R, 1).replace(',0', '')} R` : 'Stop protégé', exPc(0)];
  return m.risk > 0 ? ['', opEur(m.risk), exPc(m.risk)] : ['w', 'Risque inconnu'];
}
/* carte repliée : ce qui réclame une décision, ou change la suite, reste écrit sur la ligne */
const mlDuo = k => { const L = duoOf(k).filter(gfLive); return L.length ? `<span class="ml-n">Une seule des deux, avec ${L.map(x => gfNm(x)).join(' et ')}</span>` : ''; };
function mlNote(m) {
  if (!m.pos) return ''; const po = OR.pos[m.pos], pil = (CT.orPil || {})[m.pos], H = hxOfPos(po), bad = (pil && pil.alert) || FO.note[m.pos] || (m.t && trailOf(m.t) && !pil && !po.trailingStopLoss && !ordPosPlan(po) ? 'Ton plan de sortie n’est pas appliqué' : '');
  return `${bad ? `<span class="ml-n w">${esc(bad)}</span>` : ''}${H && H.due ? `<span class="ml-n">Fermée au plus tard ${gfClk(H.due)}</span>` : ''}`;
}
const mlNow = m => { const p = m.d * (m.px - m.e); return !Number.isFinite(p) ? '—' : m.R > 0 ? `${p >= 0 ? '+' : '−'}${frN(Math.abs(p / m.R), 1)} R` : `${p >= 0 ? '+' : '−'}${ordFmt(Math.abs(p), Math.abs(p) >= 10 ? 0 : 1)} pts`; };
const mlLots = v => Number.isFinite(v) ? `${ordLotTxt(v)} lot${v >= 2 ? 's' : ''}` : '';
const mlBtn = (w, k, lab, inner, note = '', cls = '') => w === 'j' ? `<button type="button" class="ml-r go ${cls}" data-mlj="${esc(k)}" aria-label="${esc(lab)}. Toucher pour voir">${inner}${cvIc('chev')}${note}</button>` : `<button type="button" class="ml-r ${cls}" data-ml="${w}" data-mlk="${esc(k)}" aria-expanded="false" aria-label="${esc(lab)}. Toucher pour ouvrir">${inner}${cvIc('chev')}${note}</button>`;
function mlRow(w, m) {
  const [c, s, pc] = mlSay(m), min = (Date.now() - m.at) / 6e4;
  return mlBtn(w, m.key, `${m.inst}, ${m.d > 0 ? 'achat' : 'vente'}, ${s}${pc ? `, ${pc} ${EX_L}` : ''}`, `<span class="ml-w"><b>${cvIc2(m.d)}${esc(m.inst)}</b><small>${mlLots(m.lots)}${m.t || !m.pos ? `<i>${min >= 0 && m.at ? ', ' + esc(fmtDur(min)) : ''}</i>` : ', <em>sans fiche</em>'}</small></span>
    <span class="ml-b" data-mlb="${esc(m.key)}">${ordPosBar(m.d, m.e, m.sl, m.tp, m.px)}</span><span class="ml-v"><b data-mlv="${esc(m.key)}">${mlNow(m)}</b><small class="${c}">${s}${pc ? `<i>, ${pc}</i>` : ''}</small></span>`, mlNote(m) + (w === 'j' ? mlFrom(m.t) : ''));
}
/* carte ouverte : elle prend la place de sa ligne ; son titre ou la flèche la replie */
const mlOpen = (w, k, card) => `<div class="ml-o" data-mlo="${w}" data-mlk="${esc(k)}">${card}<button type="button" class="ml-x" data-ml="${w}" data-mlk="${esc(k)}" aria-expanded="true" aria-label="Replier">${cvIc('chev')}</button></div>`;
const mlHead = (n, l, r) => `<h4 class="ml-h"><b>${n}</b> ${l}${r ? `<span>${r}</span>` : ''}</h4>`;

/* Journal : ce que la ligne dit en plus, préparée ou non, et où en est une entrée armée */
const mlFrom = t => !t ? '' : `<span class="ml-n m">${t.auto ? `Non préparée, ${({ line: 'entrée sur ligne', app: 'depuis l’appli', ext: 'hors appli' })[t.auto.from] || 'fiche créée seule'}` : t.source === 'retro' ? 'Fiche faite après l’entrée' : 'Préparée avant l’entrée'}</span>`;
function mlLnSay(s) {
  let p = NaN; try { const d = lnGeo(s); if (d) p = lnAt(d, Date.now(), s.inst); } catch { }
  return `<span class="ml-n m">${Number.isFinite(p) ? `Ligne à ${pxTxt(+p.toFixed(p >= 1000 ? 0 : 5))}. ` : ''}${esc(lnStateTxt(s).replace('☁️ ', ''))}. ${s.robot ? 'Même appli fermée' : 'Tant que l’appli est ouverte'}</span>`;
}
const mlNoSl = M => { const n = M.filter(m => !(m.sl > 0)).length; return n ? `<em>${n} sans stop</em>` : ''; }; /* sans stop, le montant exposé n'a pas de limite : il est dit à côté */

/* Accueil */
function mlHome(live, psy) {
  const card = t => liveCardHtml(t, true, false, psy.has(t.id));
  if (live.length < 2) return live.map(card).join('');
  if (ML.h && !live.some(t => t.id === ML.h)) ML.h = '';
  const M = mlSort(live.map(mlOfT)); return `<div class="ml">${mlHead(M.length, 'positions en cours', mlNoSl(M))}${M.map(m => m.key === ML.h ? mlOpen('h', m.key, card(m.t)) : mlRow('h', m)).join('')}</div>`;
}

/* Ordre → En cours : positions, puis ordres en attente, puis entrées sur ligne */
const mlSum = (A, end) => { const v = A.filter(Number.isFinite).reduce((a, b) => a + b, 0); return v > 0 ? end(v) : ''; };
/* écart entre l'ordre et le prix du moment */
const mlDist = o => { const S = OR.spec[Number(o.tradeData.symbolId)] || {}, q = ordQuote(S.id), px = ordSide(o.tradeData.tradeSide) > 0 ? q.ask : q.bid, v = Math.abs(px - Number(o.limitPrice || o.stopPrice)); return Number.isFinite(v) ? `<b>${ordFmt(v, v >= 10 ? 0 : Math.min(ordDg(S), 1))} pts</b><small>du prix</small>` : ''; };
const mlAway = o => { const m = mlDist(o).match(/<b>(.*?)<\/b>/); return m ? 'à ' + m[1] : '—'; }; /* « à 81 pts » du prix */
function mlOrdRow(o, w = 's') {
  const id = String(o.orderId), S = OR.spec[Number(o.tradeData.symbolId)] || {}, d = ordSide(o.tradeData.tradeSide), lots = S.lotSize ? Number(o.tradeData.volume) / S.lotSize : NaN, inst = S.inst || ctInstr(S.name || '');
  const kind = o.orderType === 2 || o.orderType === 'LIMIT' ? 'limit' : 'stop', nosl = !(Number(o.stopLoss) > 0);
  return mlBtn(w, 'o' + id, `Ordre ${inst} qui attend un prix`, `<span class="ml-w"><b>${cvIc2(d)}${esc(inst)}</b><small>${mlLots(lots)}</small></span><span class="ml-m"><b>${ordFmt(Number(o.limitPrice || o.stopPrice), ordDg(S))}</b><small>${OR.busy['o' + id] ? 'envoi…' : 'ordre ' + ordKindShort(kind)}</small></span><span class="ml-v"><b data-odr="${id}">${mlAway(o)}</b><small>${nosl ? '<em class="bad">sans stop</em>' : exMini(exOrd(o)) || '<em>risque inconnu</em>'}</small></span>`, gfCid(o) ? mlDuo('c:' + gfCid(o)) : '', 'pend');
}
function mlLnRow(s, w = 's') {
  const h = Math.max(0, Math.round((s.exp - Date.now()) / 36e5));
  return mlBtn(w, 'l' + s.sid, `Entrée ${s.inst} sur une ligne`, `<span class="ml-w"><b>${cvIc2(s.side)}${esc(s.inst)}</b><small>${mlLots(s.lot)}</small></span><span class="ml-m"><b>${({ touch: 'Au contact', break: 'Sur cassure', retest: 'Au retour' })[s.kind]}</b><small>${lnIc(s.geo)} ${esc((s.geo && s.geo.type === 'h' ? 'horizontale' : (s.geo && s.geo.nm) || 'oblique') + ' ' + ((s.geo && s.geo.ut) || ''))}</small></span><span class="ml-v"><b>${h >= 1 ? `reste ${h} h` : 'bientôt fini'}</b><small>${exMini(exLn(s)) || '<em>risque inconnu</em>'}</small></span>`, mlDuo('s:' + s.sid) + (w === 'j' ? mlLnSay(s) : ''), 'pend');
}
function mlSheet(P, O, LN, RV = []) { /* '' = une seule chose en cours : les cartes d'avant suffisent */
  if (P.length + O.length + LN.length + RV.length < 2) return '';
  const f = OR.edit ? String(OR.edit.pos) : OR.trp ? String(OR.trp.pos) : ''; if (f) ML.s = f; /* un réglage en cours garde sa carte ouverte */
  const M = mlSort(P.map(po => mlOfPo(po))), op = (k, row, card) => ML.s === k ? mlOpen('s', k, card()) : row();
  const wO = O.map(exOrd), wL = LN.map(exLn), wait = v => exWith(v, `${opEur(v)} de plus`);
  /* graphique ouvert : ce qui est sur CE graphique d'abord, le reste dessous */
  const I = CV.on ? String(CV.inst || '').toUpperCase() : '', me = i => String(i || '').toUpperCase() === I, here = M.filter(m => me(m.inst)), away = M.filter(m => !me(m.inst)), cut = here.length > 0 && away.length > 0;
  if (I) { const z = o => me((OR.spec[Number(o.tradeData.symbolId)] || {}).inst) ? 0 : 1; O = O.slice().sort((a, b) => z(a) - z(b)); LN = LN.slice().sort((a, b) => (me(a.inst) ? 0 : 1) - (me(b.inst) ? 0 : 1)); }
  const part = (A, l) => A.length ? mlHead(A.length, l, [cut && A.length > 1 && mlSum(A.map(m => m.risk), v => exWith(v, expTxt(v))), mlNoSl(A)].filter(Boolean).join(', ')) + A.map(m => op(m.key, () => mlRow('s', m), () => ordPosCard(OR.pos[m.key]))).join('') : '', pl = A => A.length > 1 ? 'positions' : 'position';
  return `<div class="ml">${cut ? part(here, `${pl(here)} ${esc(here[0].inst)}`) + part(away, 'sur d’autres marchés') : part(M, pl(M))}
    ${O.length ? mlHead(O.length, O.length > 1 ? 'attendent un prix' : 'attend un prix', O.length > 1 && mlSum(wO, wait)) + O.map(o => op('o' + o.orderId, () => mlOrdRow(o), () => ordOrdCard(o))).join('') : ''}
    ${LN.length ? mlHead(LN.length, LN.length > 1 ? 'attendent ta ligne' : 'attend ta ligne', LN.length > 1 && mlSum(wL, wait)) + LN.map(s => op('l' + s.sid, () => mlLnRow(s), () => lnCardHtml(s))).join('') : ''}
    ${RV.length ? mlHead(RV.length, 'en réserve') + RV.map(r => op('r' + r.id, () => rsRow(r), () => rsCard(r))).join('') : ''}</div>`;
}

/* un ordre ou une entrée précise, dans Ordre → En cours, sa carte ouverte */
function mlShow(k) { ML.s = k; ML.at = Date.now(); ordOpen({ fresh: false, tab: 'pos' }); setTimeout(mlSee, 80); }

/* Journal, tout en haut : ce qui est ouvert, ce qui attend un prix, ce qui attend une ligne. Une liste à la fois, les nombres toujours visibles.
   Avant (25/12, sa question) : les entrées armées étaient plus bas, sous la frise, et un ordre à un prix passé sans fiche n'apparaissait nulle part. */
let mlJ = 'p';
function mlJournal() { /* { h: ce qui s'affiche, ids: fiches déjà montrées par leur ordre } */
  const st = $('jStatus').value, asks = ['', 'today', 'open'].includes(st) && !jQ() && !jM(), wait = ['', 'open', 'today', 'prep'].includes(st) && !jM(), me = i => !jQ() || String(i || '').toLowerCase().includes(jQ());
  const A = asks ? opAsk() : [], M = mlSort(trades.filter(t => isExec(t) && !isClosed(t) && jMatch(t) && passStatus(t, st)).map(mlOfT)), sp = exSpec;
  const O = wait ? ordListOrds().filter(o => me(sp(o).inst)) : [], L = wait ? lnList().filter(s => me(s.inst)).sort((a, b) => a.exp - b.exp) : [], V = wait ? rsList().filter(r => me(r.inst)) : [];
  const fo = o => trades.find(t => ordPendOf(t) && String(t.ctOrd.orderId || '') === String(o.orderId)), fic = t => t ? `<button type="button" class="op-prep" data-t="${t.id}">Voir ma fiche</button>` : '', g = (a, b) => b ? `<div class="ml-g">${a}${b}</div>` : a, plus = v => exWith(v, `${opEur(v)} de plus si tout part`) + (exPc(v) ? ' ' + EX_L : '');
  const S = [
    ['p', 'En cours', A.length + M.length, [mlSum(M.map(m => m.risk), v => exWith(v, expTxt(v)) + (exPc(v) ? ' ' + EX_L : '')), mlNoSl(M)].filter(Boolean).join(', '), () => `${opFreshHtml()}${A.length ? `<div class="js-l">${opAskRows(A)}</div>` : ''}${M.map(m => mlRow('j', m)).join('')}`],
    ['o', O.length > 1 ? 'Attendent un prix' : 'Attend un prix', O.length, mlSum(O.map(exOrd), plus), () => O.map(o => g(mlOrdRow(o, 'j'), fic(fo(o)))).join('')],
    ['l', L.length > 1 ? 'Attendent ta ligne' : 'Attend ta ligne', L.length, mlSum(L.map(exLn), plus), () => L.map(s => g(mlLnRow(s, 'j'), s.fid ? fic(trades.find(t => t.id === s.fid)) : opPrepBtn(s))).join('')],
    ['r', 'En réserve', V.length, V.length ? 'Rien n’est posé chez cTrader' : '', () => V.map(r => g(rsRow(r, 'j'), r.fid ? fic(trades.find(t => t.id === r.fid)) : '')).join('')]
  ].filter(x => x[2]), ids = new Set([...O.map(fo).filter(Boolean).map(t => t.id), ...L.map(s => s.fid).filter(Boolean), ...V.map(r => r.fid).filter(Boolean)]);
  if (!S.length) return { h: '', ids }; const on = S.find(x => x[0] === mlJ) || S[0];
  const head = S.length > 1 ? `<div class="ml-tabs" role="tablist">${S.map(x => `<button type="button" role="tab" class="${x === on ? 'on' : ''} ${x[0]}" aria-selected="${x === on}" data-mljt="${x[0]}"><b>${x[2]}</b><span>${x[1]}</span></button>`).join('')}</div><p class="ml-sum">${[on[3]].filter(Boolean).join(', ')}</p>` : mlHead(on[2], on[1].replace(/^./, c => c.toLowerCase()), on[3]);
  return { h: `<section class="ml">${head}${on[4]()}</section>`, ids };
}

/* chiffres en direct des lignes, sans les redessiner */
function mlLive() {
  document.querySelectorAll('[data-mlb]').forEach(el => {
    if (!el.offsetParent) return; const m = mlFind(el.dataset.mlb); if (!m) return;
    const h = ordPosBar(m.d, m.e, m.sl, m.tp, m.px), v = el.parentElement.querySelector('[data-mlv]'), n = mlNow(m);
    if (el.__h !== h) { el.__h = h; el.innerHTML = h; } if (v && v.textContent !== n) v.textContent = n;
  });
  document.querySelectorAll('[data-odr],[data-odist]').forEach(el => { if (!el.offsetParent) return; const r = el.dataset.odr, o = OR.ord[r || el.dataset.odist], h = o && (r ? mlAway(o) : mlDist(o)); if (h && h !== '—' && el.__h !== h) { el.__h = h; el.innerHTML = h; } }); /* partout où il est affiché : avant, seulement au premier endroit trouvé */
}
/* ouvrir ou replier : ce que tu touches reste sous ton doigt */
function mlTog(w, k, el) {
  if (OR.hold || Date.now() - (OR.tapAt || 0) < 450 || (w === 's' && Date.now() - (ML.at || 0) < 500)) return; /* la feuille vient de s'ouvrir sous le doigt : un double toucher ne referme pas la carte */ const y = el.getBoundingClientRect().top, open = ML[w] !== k; ordVib(8);
  if (w === 's') { if (OR.edit || OR.trp) { OR.edit = null; OR.trp = null; } } ML[w] = open ? k : '';
  if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
  if (w === 'h') renderHome(); else { ordRenderPos(); mlFit(ML.s); }
  const root = w === 'h' ? $('hLive') : $('orMain'), n = root && root.querySelector(`[data-mlk="${CSS.escape(k)}"]`); if (!n) return;
  const sc = w === 'h' ? document.scrollingElement : $('orPanel'); sc.scrollTop += n.getBoundingClientRect().top - y;
  if (!open) return; n.classList.add('in');
  const r = n.getBoundingClientRect(), lim = (w === 'h' ? $('nav').getBoundingClientRect() : sc.getBoundingClientRect()), bas = w === 'h' ? (lim.top > innerHeight / 2 ? lim.top : innerHeight) - 10 : lim.bottom - 10, haut = w === 'h' ? 76 : lim.top + 62;
  if (r.bottom > bas) sc.scrollBy({ top: Math.max(0, Math.min(r.bottom - bas, r.top - haut)), behavior: 'smooth' }); /* la carte entière si elle tient, sinon son début */
}
document.addEventListener('click', e => {
  const j = e.target.closest && e.target.closest('[data-mlj],[data-mljt]');
  if (j) { ordVib(8); const k = j.dataset.mlj; if (!k) { mlJ = j.dataset.mljt; jOpenRender(); } else if (trades.some(t => t.id === k)) showT(k); else mlShow(k); return; }
  const b = e.target.closest && e.target.closest('[data-ml]'); if (b) { mlTog(b.dataset.ml, b.dataset.mlk, b.closest('.ml-o') || b); return; }
  const h = e.target.closest && e.target.closest('.ml-o .lv-head,.ml-o .or-pos-h'); if (h && !e.target.closest('button')) { const o = h.closest('.ml-o'); mlTog(o.dataset.mlo, o.dataset.mlk, o); }
});

/* ---------- sur le graphique : deux positions ou ordres et plus sur le même instrument ----------
   Avant : entrée, stop et objectif de tout le monde, tous nommés « SL » et « TP », empilés sur les bougies. Maintenant une étiquette par position ;
   celle que tu touches (ou dont la carte est ouverte) montre SON stop et SON objectif, les autres gardent un petit trait au bord droit. Aucun ordre n'est touché : dessin seulement. */
const mlHere = () => { const I = String(CV.inst || '').toUpperCase(), z = x => String((OR.spec[Number(x.tradeData.symbolId)] || {}).inst || '').toUpperCase() === I; return { P: Object.values(OR.pos).filter(z), O: ordVisOrds().filter(z) }; };
function mlLines(lines, x, y, PW, PH) {
  const { P, O } = mlHere(); if (P.length + O.length < 2) return false;
  const tk = ordTicketOnChart(), sel = tk ? '' : ML.s, any = P.some(p => String(p.positionId) === sel) || O.some(o => 'o' + o.orderId === sel), A = [];
  const add = (k, on, e, sl, tp, d, col, lab, txt, pend, trail) => {
    const w = on ? 2 : 1;
    if (on && CV.yMap) { const band = (v, c) => { if (!(v > 0)) return; const a = y(e), b = y(v); x.fillStyle = c; x.fillRect(0, Math.min(a, b), PW, Math.abs(a - b)); }; x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip(); band(sl, d * (sl - e) >= 0 ? 'rgba(59,199,139,.10)' : 'rgba(255,92,108,.10)'); band(tp, 'rgba(59,199,139,.08)'); x.restore(); }
    const L = [{ p: e, col, lab, txt, dash: pend, w, mk: k, sel: on, on, a: any && !on ? .4 : .8 }];
    if (sl > 0) L.push({ p: sl, col: ORC.sl, lab: trail ? 'SL suiveur' : 'SL', dash: pend, w: 1.5, mk: k, sel: on, tick: !on }); if (tp > 0) L.push({ p: tp, col: ORC.tp, lab: 'TP', dash: pend, w: 1.5, mk: k, sel: on, tick: !on });
    if (on) A.unshift(...L); else A.push(...L);
  };
  P.forEach(po => { const m = mlOfPo(po), on = m.key === sel, no = !(m.sl > 0); add(m.key, on, m.e, m.sl, m.tp, m.d, ORC.e, `${m.d > 0 ? '▲' : '▼'} ${ordLotTxt(m.lots)}  ${no ? 'sans stop' : mlNow(m)}`, no ? '#ff8a96' : '', false, !!po.trailingStopLoss); if (on || !any) ordArrow(x, y, PW, PH, po, m.d); });
  O.forEach(o => { const S = OR.spec[Number(o.tradeData.symbolId)], d = ordSide(o.tradeData.tradeSide), k = 'o' + o.orderId; add(k, k === sel, Number(o.limitPrice || o.stopPrice), Number(o.stopLoss), Number(o.takeProfit), d, ORC.pend, `${d > 0 ? '▲' : '▼'} ${ordLotTxt(Number(o.tradeData.volume) / S.lotSize)} attend`, '', true); });
  lines.push(...A); return true;
}
/* hors de l'écran : une seule étiquette par bord, avec le nombre ; la toucher les ramène toutes */
function mlEdges(x, far, edge, PH) {
  for (const k of ['u', 'd']) {
    const F = far[k]; if (!F.length) continue; const o = F.filter(L => L.mk[0] === 'o').length, p = F.length - o, n = edge[k] || 0;
    const s = `${k === 'u' ? '↑' : '↓'} ${[p ? plur(p, 'position') : '', o ? plur(o, 'ordre') : ''].filter(Boolean).join(', ')}`, tw = x.measureText(s).width + 16, xx = k === 'u' && OR.sheet ? 54 : 6, yo = k === 'u' ? (CV.shot ? 58 : 14) + n * 20 : PH - 14 - n * 20 - (CV.shot || !$('srBtn') || !$('srBtn').offsetHeight ? 0 : 42);
    x.fillStyle = '#111c2df2'; cvRR(x, xx, yo - 11, tw, 22, 7); x.fill(); x.fillStyle = F.some(L => L.txt) ? '#ff8a96' : p ? ORC.e : ORC.pend; x.textAlign = 'left'; x.fillText(s, xx + 8, yo);
    ML.hits.push({ k: '*', x0: xx, x1: xx + tw, y0: yo - 11, y1: yo + 11 });
  }
}
/* ses niveaux entrent dans l'écran, seulement s'ils n'y sont pas déjà */
function mlFit(k) {
  if (!CV.on || CV.shot) return; const { P, O } = mlHere(), px = CV.last; let V = [];
  if (k === '*') V = [px, ...P.map(p => Number(p.price)), ...O.map(o => Number(o.limitPrice || o.stopPrice))];
  else { const z = P.find(p => String(p.positionId) === k) || O.find(o => 'o' + o.orderId === k); if (z) V = [px, Number(z.price || z.limitPrice || z.stopPrice), Number(z.stopLoss), Number(z.takeProfit)]; }
  V = V.filter(v => v > 0); if (!V.length) OR.posFit = null; else { const m = CV.yMap; if (!m || V.some(v => v < m.lo || v > m.hi)) { CV.ym = null; OR.posFit = { inst: String(CV.inst).toUpperCase(), v: V }; } }
  cvPosSync.at = 0; cvDirty();
}
/* la carte ouverte, visible dans la feuille */
function mlSee() { const n = $('orMain') && $('orMain').querySelector('.ml-o'), sc = $('orPanel'); if (n && sc) sc.scrollTop += n.getBoundingClientRect().top - sc.getBoundingClientRect().top - 66; }
/* un toucher sur une étiquette : cette position ; encore, ou dans le vide : aucune */
function mlTap(px, py) {
  if (WT.on || CV.tool || PHO.mode || (OR.sheet && OR.tab !== 'pos') || !ML.hits.length) return false;
  const h = ML.hits.map(b => ({ b, d: Math.max(b.x0 - px, px - b.x1, 0) + Math.max(b.y0 - py, py - b.y1, 0) })).filter(q => q.d <= 12).sort((a, b) => a.d - b.d)[0], { P, O } = mlHere(), cur = P.some(p => String(p.positionId) === ML.s) || O.some(o => 'o' + o.orderId === ML.s);
  if (!h) { if (!cur || OR.sheet || cvDrHit(px, py)) return false; ML.s = ''; mlFit(''); return true; }
  ordVib(8); CV.sel = null; ID.sel = ''; idChrome(); cvDrChrome(); if (h.b.k === '*') { mlFit('*'); return true; }
  ML.s = ML.s === h.b.k ? '' : h.b.k; OR.edit = null; OR.trp = null; if (OR.sheet) { ordRenderPos(); mlSee(); } mlFit(ML.s); return true;
}
/* bouton du bas, une position choisie : son R, et un toucher ouvre sa carte */
function mlPick() {
  if (!ML.s || !CV.on) return null; const { P, O } = mlHere(); if (P.length + O.length < 2) return null;
  const p = P.find(q => String(q.positionId) === ML.s); if (p) return [mlNow(mlOfPo(p)), 'sa carte']; const o = O.find(q => 'o' + q.orderId === ML.s); return o ? [`${ordSide(o.tradeData.tradeSide) > 0 ? '▲' : '▼'}`, 'son ordre'] : null;
}
/* « Graph » d'une carte parmi plusieurs : la feuille se ferme, le graphique la montre */
function mlOnGraph(id) {
  const po = OR.pos[id], S = po && OR.spec[Number(po.tradeData.symbolId)]; if (!S || Object.keys(OR.pos).length + ordListOrds().length + lnList().length < 2) return false;
  ordClose(); ML.s = String(id); if (!CV.on) chartOpen(); if (CV.inst !== S.inst) cvSet(S.inst, CV.ut); CV.off = 0; CV.ym = null; OR.posFit = { inst: String(S.inst).toUpperCase(), v: [po.price, po.stopLoss, po.takeProfit].map(Number).filter(v => v > 0) }; cvPosSync.at = 0; cvDirty(); return true;
}
