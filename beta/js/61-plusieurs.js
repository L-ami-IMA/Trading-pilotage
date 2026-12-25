/* ---------- PLUSIEURS POSITIONS ET ORDRES EN MÊME TEMPS (25/12, sa demande : « si j'en ai 5 en cours ? ») ----------
   Une seule chose en cours : sa grande carte, comme avant. À partir de deux : une ligne chacune (sens, prix entre stop et objectif, R, montant exposé) ;
   un toucher ouvre SA grande carte à la place de sa ligne, une seule à la fois. Même présentation sur l'Accueil et dans Ordre → En cours.
   L'ordre des lignes ne dépend jamais du prix : rien ne change de place sous le doigt. Sans stop en premier, puis par instrument, le plus récent d'abord. */
const ML = { h: '', s: '' }; /* carte ouverte : h = Accueil (fiche), s = Ordre → En cours (position, « o… » ordre, « l… » entrée sur ligne) */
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
  const g = m.d * (m.sl - m.e); if (Math.abs(g) <= Math.max(Math.abs(m.e) * 1e-9, 10 ** -m.dg / 2)) return ['ok', 'Break even'];
  if (g > 0) return ['ok', m.R > 0 ? `Protégé +${frN(g / m.R, 1).replace(',0', '')} R` : 'Stop protégé'];
  return m.risk > 0 ? ['', expTxt(m.risk)] : ['w', 'Risque inconnu'];
}
/* carte repliée : ce qui réclame une décision, ou change la suite, reste écrit sur la ligne */
const mlDuo = k => { const L = duoOf(k).filter(gfLive); return L.length ? `<span class="ml-n">Une seule des deux, avec ${L.map(x => gfNm(x)).join(' et ')}</span>` : ''; };
function mlNote(m) {
  if (!m.pos) return ''; const po = OR.pos[m.pos], pil = (CT.orPil || {})[m.pos], H = hxOfPos(po), bad = (pil && pil.alert) || FO.note[m.pos] || (m.t && trailOf(m.t) && !pil && !po.trailingStopLoss && !ordPosPlan(po) ? 'Ton plan de sortie n’est pas appliqué' : '');
  return `${bad ? `<span class="ml-n w">${esc(bad)}</span>` : ''}${H && H.due ? `<span class="ml-n">Fermée au plus tard ${gfClk(H.due)}</span>` : ''}`;
}
const mlNow = m => { const p = m.d * (m.px - m.e); return !Number.isFinite(p) ? '—' : m.R > 0 ? `${p >= 0 ? '+' : '−'}${frN(Math.abs(p / m.R), 1)} R` : `${p >= 0 ? '+' : '−'}${ordFmt(Math.abs(p), Math.abs(p) >= 10 ? 0 : 1)} pts`; };
const mlLots = v => Number.isFinite(v) ? `${ordLotTxt(v)} lot${v >= 2 ? 's' : ''}` : '';
const mlBtn = (w, k, lab, inner, note = '', cls = '') => `<button type="button" class="ml-r ${cls}" data-ml="${w}" data-mlk="${esc(k)}" aria-expanded="false" aria-label="${esc(lab)}. Toucher pour ouvrir">${inner}${cvIc('chev')}${note}</button>`;
function mlRow(w, m) {
  const [c, s] = mlSay(m), min = (Date.now() - m.at) / 6e4;
  return mlBtn(w, m.key, `${m.inst}, ${m.d > 0 ? 'achat' : 'vente'}, ${s}`, `<span class="ml-w"><b>${cvIc2(m.d)}${esc(m.inst)}</b><small>${mlLots(m.lots)}${m.t || !m.pos ? `<i>${min >= 0 && m.at ? ', ' + esc(fmtDur(min)) : ''}</i>` : ', <em>sans fiche</em>'}</small></span>
    <span class="ml-b" data-mlb="${esc(m.key)}">${ordPosBar(m.d, m.e, m.sl, m.tp, m.px)}</span><span class="ml-v"><b data-mlv="${esc(m.key)}">${mlNow(m)}</b><small class="${c}">${s}</small></span>`, mlNote(m));
}
/* carte ouverte : elle prend la place de sa ligne ; son titre ou la flèche la replie */
const mlOpen = (w, k, card) => `<div class="ml-o" data-mlo="${w}" data-mlk="${esc(k)}">${card}<button type="button" class="ml-x" data-ml="${w}" data-mlk="${esc(k)}" aria-expanded="true" aria-label="Replier">${cvIc('chev')}</button></div>`;
const mlHead = (n, l, r) => `<h4 class="ml-h"><b>${n}</b> ${l}${r ? `<span>${r}</span>` : ''}</h4>`;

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
function mlOrdRow(o) {
  const id = String(o.orderId), S = OR.spec[Number(o.tradeData.symbolId)] || {}, d = ordSide(o.tradeData.tradeSide), lots = S.lotSize ? Number(o.tradeData.volume) / S.lotSize : NaN, inst = S.inst || ctInstr(S.name || '');
  const kind = o.orderType === 2 || o.orderType === 'LIMIT' ? 'limit' : 'stop', nosl = !(Number(o.stopLoss) > 0);
  return mlBtn('s', 'o' + id, `Ordre ${inst} en attente`, `<span class="ml-w"><b>${cvIc2(d)}${esc(inst)}</b><small>${mlLots(lots)}</small></span><span class="ml-m"><b>${ordFmt(Number(o.limitPrice || o.stopPrice), ordDg(S))}</b><small>${OR.busy['o' + id] ? 'envoi…' : nosl ? '<em class="bad">sans stop</em>' : 'ordre ' + ordKindShort(kind)}</small></span><span class="ml-v" data-odist="${id}">—</span>`, gfCid(o) ? mlDuo('c:' + gfCid(o)) : '', 'pend');
}
function mlLnRow(s) {
  const h = Math.max(0, Math.round((s.exp - Date.now()) / 36e5));
  return mlBtn('s', 'l' + s.sid, `Entrée ${s.inst} sur une ligne`, `<span class="ml-w"><b>${cvIc2(s.side)}${esc(s.inst)}</b><small>${mlLots(s.lot)}</small></span><span class="ml-m"><b>${({ touch: 'Au contact', break: 'Sur cassure', retest: 'Au retour' })[s.kind]}</b><small>${lnIc(s.geo)} ${esc((s.geo && s.geo.type === 'h' ? 'horizontale' : (s.geo && s.geo.nm) || 'oblique') + ' ' + ((s.geo && s.geo.ut) || ''))}</small></span><span class="ml-v"><b>${h >= 1 ? h + ' h' : 'fin'}</b><small>${h >= 1 ? 'restantes' : 'bientôt'}</small></span>`, mlDuo('s:' + s.sid), 'pend');
}
function mlSheet(P, O, LN) { /* '' = une seule chose en cours : les cartes d'avant suffisent */
  if (P.length + O.length + LN.length < 2) return '';
  const f = OR.edit ? String(OR.edit.pos) : OR.trp ? String(OR.trp.pos) : ''; if (f) ML.s = f; /* un réglage en cours garde sa carte ouverte */
  const pv = pvMap(), M = mlSort(P.map(po => mlOfPo(po))), op = (k, row, card) => ML.s === k ? mlOpen('s', k, card()) : row();
  const wO = O.map(o => { const S = OR.spec[Number(o.tradeData.symbolId)] || {}; return Math.abs(Number(o.limitPrice || o.stopPrice) - Number(o.stopLoss || NaN)) * Number(o.tradeData.volume) / S.lotSize * pv[String(S.inst || '').toUpperCase()]; });
  const wL = LN.map(s => ordNum(s.slD) * s.lot * pv[String(s.inst || '').toUpperCase()]), wait = v => `${opEur(v)} de plus si tout part`;
  return `<div class="ml">${M.length ? mlHead(M.length, M.length > 1 ? 'positions' : 'position', [mlSum(M.map(m => m.risk), v => expTxt(v)), mlNoSl(M)].filter(Boolean).join(', ')) + M.map(m => op(m.key, () => mlRow('s', m), () => ordPosCard(OR.pos[m.key]))).join('') : ''}
    ${O.length ? mlHead(O.length, O.length > 1 ? 'ordres en attente' : 'ordre en attente', mlSum(wO, wait)) + O.map(o => op('o' + o.orderId, () => mlOrdRow(o), () => ordOrdCard(o))).join('') : ''}
    ${LN.length ? mlHead(LN.length, LN.length > 1 ? 'entrées sur une ligne' : 'entrée sur une ligne', mlSum(wL, wait)) + LN.map(s => op('l' + s.sid, () => mlLnRow(s), () => lnCardHtml(s))).join('') : ''}</div>`;
}

/* chiffres en direct des lignes, sans les redessiner */
function mlLive() {
  document.querySelectorAll('[data-mlb]').forEach(el => {
    if (!el.offsetParent) return; const m = mlFind(el.dataset.mlb); if (!m) return;
    const h = ordPosBar(m.d, m.e, m.sl, m.tp, m.px), v = el.parentElement.querySelector('[data-mlv]'), n = mlNow(m);
    if (el.__h !== h) { el.__h = h; el.innerHTML = h; } if (v && v.textContent !== n) v.textContent = n;
  });
}
/* ouvrir ou replier : ce que tu touches reste sous ton doigt */
function mlTog(w, k, el) {
  if (OR.hold || Date.now() - (OR.tapAt || 0) < 450) return; const y = el.getBoundingClientRect().top, open = ML[w] !== k; ordVib(8);
  if (w === 's') { if (OR.edit || OR.trp) { OR.edit = null; OR.trp = null; } } ML[w] = open ? k : '';
  if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
  if (w === 'h') renderHome(); else ordRenderPos();
  const root = w === 'h' ? $('hLive') : $('orMain'), n = root && root.querySelector(`[data-mlk="${CSS.escape(k)}"]`); if (!n) return;
  const sc = w === 'h' ? document.scrollingElement : $('orPanel'); sc.scrollTop += n.getBoundingClientRect().top - y;
  if (!open) return; n.classList.add('in');
  const r = n.getBoundingClientRect(), lim = (w === 'h' ? $('nav').getBoundingClientRect() : sc.getBoundingClientRect()), bas = w === 'h' ? (lim.top > innerHeight / 2 ? lim.top : innerHeight) - 10 : lim.bottom - 10, haut = w === 'h' ? 76 : lim.top + 62;
  if (r.bottom > bas) sc.scrollBy({ top: Math.max(0, Math.min(r.bottom - bas, r.top - haut)), behavior: 'smooth' }); /* la carte entière si elle tient, sinon son début */
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ml]'); if (b) { mlTog(b.dataset.ml, b.dataset.mlk, b.closest('.ml-o') || b); return; }
  const h = e.target.closest && e.target.closest('.ml-o .lv-head,.ml-o .or-pos-h'); if (h && !e.target.closest('button')) { const o = h.closest('.ml-o'); mlTog(o.dataset.mlo, o.dataset.mlk, o); }
});
