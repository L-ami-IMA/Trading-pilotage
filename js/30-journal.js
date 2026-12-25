/* ==========================================================================
   JOURNAL (refonte du 22/12) : se relire d'un coup d'œil, Positions ET Analyses.
   · UNE COULEUR = UN SENS : vert = dans tes règles, rouge = un écart, bleu = bilan à faire. Le gain ou la perte se lit
     à la hauteur (au-dessus / au-dessous de zéro), jamais à la couleur : une perte propre est verte, un gain de chance est rouge.
   · LA FRISE = tes dernières positions côte à côte. On la parcourt au doigt, on touche la légende pour ne garder qu'une couleur.
   · LE TRACÉ = chaque position redessinée depuis ses vrais chiffres : entrée, plus haut atteint, sortie, entre le stop et l'objectif.
   · « Plan respecté ? » se répond dans la liste : c'est la seule réponse qui manque pour classer une position.
   Aucun montant en € (sauf réglage), aucune règle changée : tout vient de processScore / rReal.
   ========================================================================== */
var jShowAll = false, jFold = false, jPick = '', jIds = [];
const J_BARS = 26, J_MAX = 30;
Object.assign(HM_I, {
  ok: '<path d="m5.500 12.500 4.300 4.300 8.700-9.800"/>', no: '<path d="m7 7 10 10M17 7 7 17"/>', filt: '<path d="M4 7h16M7 12h10M10 17h4"/>',
  back: '<path d="m15 5-7 7 7 7"/>', pen: '<path d="M4 20l1-4.500L16.500 4 20 7.500 8.500 19ZM14 6.500 17.500 10"/>', moon: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z"/>'
});

/* ---------- lire une position : son ton, ce qu'il faut en retenir ---------- */
const jTone = t => { const x = hmTone(t); return x === 'live' ? 'wait' : x; };
const jBroke = t => { const P = processScore(t); return P.items.map(([, o], i) => !o && !(i === 4 && P.pending) ? PROC_BROKE[i] : '').filter(Boolean); };
const jR = t => { const r = rReal(t); return r !== null && Number.isFinite(r) ? r : NaN; };
const jUp = t => { const r = jR(t), v = Number.isFinite(r) ? r : Number(t.close?.pnl); return v > 0.005 ? 1 : v < -0.005 ? -1 : 0; };
const jRes = t => { const r = jR(t); return Number.isFinite(r) ? rR(r) : sg(Number(t.close?.pnl) || 0); };
function jWord(t, short) {
  const b = jBroke(t), u = short ? 0 : jUp(t);
  if (b.length) return `${u > 0 ? 'Gain de chance : ' : ''}${u > 0 ? b[0].toLowerCase() : b[0]}${b.length > 1 ? ` et ${b.length - 1} autre${b.length > 2 ? 's' : ''}` : ''}`;
  if (processScore(t).pending) return 'Bilan à faire';
  const w = jUp(t); return w < 0 ? 'Perte propre' : w > 0 ? 'Gain mérité' : 'Dans tes règles';
}
/* remarques utiles, seulement s'il y en a */
function jNotes(t, rv) {
  const s = isClosed(t) ? styleCheck(t) : null;
  return [isClosed(t) && jUp(t) > 0 && jBroke(t).length ? 'gain de chance' : '', resultMismatch(t) ? 'résultat à vérifier' : '', t.cold && (t.cold.wrong || []).length ? 'corrigée à froid' : '', rv.has(t.id) ? 'sortie à relire' : '', s && s.tag ? String(s.tag).replace(/^[^\wÀ-ÿ]+/, '') : ''].filter(Boolean);
}

/* ---------- le tracé : stop et objectif en pointillés, le chemin entre les deux ----------
   Schéma fait avec les vrais chiffres (entrée, partiel, plus haut atteint, sortie), pas une courbe de prix. */
function jTrace(t, big) {
  const W = big ? 340 : 86, H = big ? 150 : 48, L = big ? 16 : 5, Rg = big ? 68 : 6, Tp0 = big ? 16 : 6, B = big ? 26 : 6, em = t.exitm || {}, c = exitCalc(emCtxT(t), em), closed = isClosed(t);
  const r0 = closed ? (Number.isFinite(c.exitR) && !(Number(t.tAdds) > 0) ? c.exitR : jR(t)) : NaN, ex = closed ? (Number.isFinite(r0) ? r0 : jUp(t)) : NaN, tp = c.rTP, scale = c.rp > 0;
  const pkU = num(t.tPeak), pk = Number.isFinite(num(t.latAuto?.r)) ? num(t.latAuto.r) : t.tLatent === 'profit' && pkU > 0 && c.usdR > 0 ? pkU / c.usdR : NaN;
  const part = em.part === 'yes' ? c.partR : NaN, s1 = c.R(num(t.tStop)), after = big && closed ? c.R(em.how === 'tp' ? num(em.pxT) : em.how === 'sl' ? num(em.pxS) : num(em.pxM)) : NaN;
  const cl = v => Math.max(-2.2, Math.min(6, v)), pts = [[0, 'e']];
  if (Number.isFinite(part)) pts.push([part, 'part']);
  if (Number.isFinite(pk) && pk > Math.max(0, Number.isFinite(ex) ? ex : 0) + 0.08) pts.push([pk, 'pk']);
  if (closed) pts.push([ex, 'x']);
  const all = [...pts.map(p => cl(p[0])), scale ? -1 : 0, ...(Number.isFinite(tp) ? [cl(tp)] : []), ...(Number.isFinite(after) ? [cl(after)] : [])], lo = Math.min(...all), hi = Math.max(...all, lo + 0.5);
  const Tp = big && pts.some(p => p[1] === 'pk' && cl(p[0]) > hi - 0.35) ? 32 : Tp0, x1 = W - Rg - (big && Number.isFinite(after) ? 44 : 0), X = i => L + (x1 - L) * i / Math.max(1, pts.length - 1), Y = v => Tp + (hi - cl(v)) / (hi - lo) * (H - Tp - B), f = v => v.toFixed(1);
  const line = (v, k) => `<line x1="${big ? 6 : 0}" x2="${big ? W - Rg + 6 : W}" y1="${f(Y(v))}" y2="${f(Y(v))}" class="${k}"/>`;
  const lab = (v, a, b) => `<text x="${W - 4}" y="${f(Y(v) + 4)}" text-anchor="end">${a} <tspan>${b}</tspan></text>`;
  let g = line(0, 'z') + (scale ? line(-1, 'lv') : '') + (Number.isFinite(tp) ? line(tp, 'lv') : ''), d = '';
  if (!closed) { if (Number.isFinite(tp)) g += `<path class="pv" d="M${L} ${f(Y(0))}C${f(W / 2)} ${f(Y(0))} ${f(W / 2)} ${f(Y(tp))} ${f(W - Rg)} ${f(Y(tp))}"/>`; }
  else {
    pts.forEach(([v], i) => { if (!i) { d = `M${L} ${f(Y(0))}`; return; } const xa = X(i - 1), xb = X(i), m = (xa + xb) / 2; d += `C${f(m)} ${f(Y(pts[i - 1][0]))} ${f(m)} ${f(Y(v))} ${f(xb)} ${f(Y(v))}`; });
    g += `<path class="pa" d="${d}"/>`;
    if (Number.isFinite(after) && Math.abs(after - ex) > 0.05) g += `<path class="af" d="M${f(x1)} ${f(Y(ex))}C${f(x1 + 22)} ${f(Y(ex))} ${f(x1 + 18)} ${f(Y(after))} ${f(x1 + 40)} ${f(Y(after))}"/>`;
  }
  g += `<circle cx="${L}" cy="${f(Y(0))}" r="${big ? 5 : 2.6}" class="o"/>`;
  if (closed) g += `<circle cx="${f(x1)}" cy="${f(Y(ex))}" r="${big ? 7 : 3.8}" class="x"/>`;
  if (!big) return `<svg class="jt" viewBox="0 0 ${W} ${H}" aria-hidden="true">${g}</svg>`;
  /* grand format : les mots à côté des points, sans légende à déchiffrer */
  const close = (a, b) => Math.abs(Y(a) - Y(b)) < 14; let t2 = '';
  if (Number.isFinite(tp) && hi > 0) t2 += lab(tp, 'TP', rS(tp).replace(/\s?R/, ''));
  if (scale) t2 += lab(-1, 'Stop', '−1');
  pts.forEach(([v, k], i) => { if (k !== 'pk' && k !== 'part') return; t2 += `<circle cx="${f(X(i))}" cy="${f(Y(v))}" r="4" class="k"/><text x="${f(X(i) + (k === 'pk' ? 0 : 9))}" y="${f(Y(v) + (k === 'pk' ? -11 : 14))}" text-anchor="${k === 'pk' ? 'middle' : 'start'}">${k === 'pk' ? 'plus haut' : 'partiel'} <tspan>${rS(v).replace(/\s?R/, '')}</tspan></text>`; });
  if (Number.isFinite(s1) && Math.abs(s1 + 1) > 0.02 && !close(s1, -1) && !close(s1, ex) && s1 < cl(hi) + 0.01 && s1 > lo - 0.01) t2 += `<line x1="${f(x1 - 34)}" x2="${f(x1 + 12)}" y1="${f(Y(s1))}" y2="${f(Y(s1))}" class="s2"/><text x="${f(x1 - 11)}" y="${f(Y(s1) + 15)}" text-anchor="middle">stop final</text>`;
  const hm = v => v ? new Date(v).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  const a = hm(t.tExecAt), z = closed ? hm(t.tExitAt || t.closedAt) : ''; /* heures, sous l'entrée et sous la sortie */
  t2 += (a ? `<text x="${L - 6}" y="${H - 5}">${a}</text>` : '') + (z ? `<text x="${f(x1)}" y="${H - 5}" text-anchor="middle">${z}</text>` : '');
  return `<svg class="jt big" viewBox="0 0 ${W} ${H}" role="img" aria-label="Entrée, ${Number.isFinite(pk) ? `plus haut ${rR(pk)}, ` : ''}${closed ? `sortie ${rR(ex)}` : 'pas encore sortie'}${Number.isFinite(tp) ? `, objectif ${rR(tp)}` : ''}">${g}${t2}</svg>`;
}

/* ---------- la frise ---------- */
const J_CAT = { ok: ['dans tes règles', 'ok'], bad: ['avec un écart', 'ko'], wait: ['bilan à faire', 'bil'] };
function jFrise(L, sel) {
  const A = L.slice(0, J_BARS).reverse(); if (A.length < 2) return ''; /* une seule barre ne raconte rien */
  const W = 340, H = 92, n = Math.max(A.length, 10), st = W / n, bw = Math.min(16, st * 0.72), v = A.map(t => { const r = jR(t); return Math.max(-2, Math.min(3, Number.isFinite(r) ? r : jUp(t))); });
  const hi = Math.max(1, ...v), lo = Math.min(-1, ...v), Y = r => 4 + (hi - r) / (hi - lo) * (H - 8), y0 = Y(0), off = W - A.length * st;
  return `<div class="jf" id="jFrise"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="${W}" y1="${y0.toFixed(1)}" y2="${y0.toFixed(1)}"/>${A.map((t, i) => {
    const y = Y(v[i]), h = Math.max(4, Math.abs(y - y0)), dim = sel && !sel.has(t.id);
    return `<rect data-jb="${t.id}" class="${jTone(t)}${dim ? ' dim' : ''}${jPick === t.id ? ' on' : ''}" x="${(off + i * st + (st - bw) / 2).toFixed(1)}" y="${(v[i] >= 0 ? y0 - h : y0).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3"/>`; }).join('')}</svg></div>`;
}
const jArw = d => sgn(d) > 0 ? '<span class="dir-buy" aria-label="achat">▲</span>' : sgn(d) < 0 ? '<span class="dir-sell" aria-label="vente">▼</span>' : '';
const jDayLab = k => { const y = dayOf(Date.now() - 864e5), l = !k ? 'Sans date' : k === todayKey() ? 'Aujourd’hui' : k === y ? 'Hier' : new Date(k + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }); return l.charAt(0).toUpperCase() + l.slice(1); };
/* blocs de la liste : aujourd'hui, hier, puis semaine par semaine (le jour est dans la ligne) */
const jMon = ts => { const d = new Date(ts); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
function jGrp(ts) {
  if (!Number.isFinite(ts)) return ['x', 'Sans date'];
  const k = dayOf(ts); if (k === todayKey() || k === dayOf(Date.now() - 864e5)) return [k, jDayLab(k)];
  const m = jMon(ts), w = Math.round((jMon(Date.now()) - m) / 6048e5), e = new Date(+m + 6 * 864e5), mo = (d, y) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(y ? { year: 'numeric' } : {}) });
  return ['w' + dayOf(+m), w === 0 ? 'Cette semaine' : w === 1 ? 'Semaine dernière' : `${m.getMonth() === e.getMonth() ? m.getDate() : mo(m)} au ${mo(e, e.getFullYear() !== new Date().getFullYear())}`];
}
const jWhen = ts => { if (!Number.isFinite(ts)) return ''; const d = new Date(ts), h = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); return jGrp(ts)[0][0] === 'w' ? `${d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')} ${d.getDate()}, ${h}` : h; };
const jGroups = (L, ts) => { const D = []; L.forEach(x => { const [k, l] = jGrp(ts(x)); if (!D.length || D[D.length - 1].k !== k) D.push({ k, l, T: [] }); D[D.length - 1].T.push(x); }); return D; };
function jCapHtml(L) {
  const t = jPick && trades.find(x => x.id === jPick);
  if (t) return `<button type="button" class="jc-p" data-t="${t.id}"><i class="jd-o ${jTone(t)}"></i><span><b>${esc(t.tInstrument || '—')} ${jArw(t.tDirection)} ${jRes(t)}</b><small>${jDayLab(dayOf(execTsOf(t)))}, ${esc(jWord(t).replace(/^./, c => c.toLowerCase()))}</small></span>${hmIc('go')}</button>`;
  const rs = L.map(jR).filter(Number.isFinite), sum = rs.reduce((a, b) => a + b, 0), win = L.filter(t => jUp(t) > 0).length, pnl = L.reduce((a, t) => a + (Number(t.close.pnl) || 0), 0);
  return L.length ? `<p><b>${rs.length ? rR(sum) : sg(pnl)}</b>${money() && rs.length ? ` (${sg(+pnl.toFixed(0))})` : ''} au total, ${win} gagnante${win > 1 ? 's' : ''} sur ${L.length}</p>` : '';
}

/* ---------- la mise ----------
   À R égal, 0,01 lot et 0,1 lot ne se vivent pas pareil (sa remarque du 23/12). La liste montre le lot sous le résultat ; la fiche le compare à ce que son droit permettait CE JOUR-LÀ. */
const jLot = t => { const v = num(String(t.tLotActual ?? '').trim() || t.tLotFirst); return v > 0 ? `${String(+v.toFixed(3)).replace('.', ',')} lot${v >= 2 ? 's' : ''}` : ''; };
const jEur = v => v < 10 ? frN(v, 2) + ' €' : Math.round(v) + ' €';
function jMise(t) {
  const lot = jLot(t), r = riskReal(t, { entry: t.tEntryFirst || t.tEntryActual, lot: t.tLotFirst || t.tLotActual, stop: stop0(t) || t.tStop }), X = expoLadder(), at = execTsOf(t);
  let right = NaN; if (X && at >= X.start) { const h = X.hist.filter(x => x.at < at).pop(); right = EXPO_T[h ? h.to : 0] * X.base / 100; }
  const q = r > 0 && right > 0 ? r / right : NaN;
  return { lot, r, right, q, k: !Number.isFinite(q) ? '' : q > 1.1 ? 'over' : q >= 0.75 ? 'full' : q >= 0.25 ? 'part' : 'test' };
}
const J_MISE = { test: ['Mise d’essai', 'Ton R se compare aux autres positions. La pression ressentie, non.'], part: ['Mise réduite', ''], full: ['Pleine mise', ''], over: ['Au-dessus de ton droit', ''] };
function jMiseHtml(t) {
  const M = jMise(t); if (!M.lot) return ''; const [w, say] = J_MISE[M.k] || ['', ''], pc = 100 * M.q;
  return `<div class="jm ${M.k}"><div><b>${M.lot}</b>${w ? `<span>${w}</span>` : ''}</div>${M.k ? `<i><u style="width:${Math.max(2, Math.min(100, pc)).toFixed(0)}%"></u></i>` : ''}<small>${M.r > 0 ? `${jEur(M.r)} ${M.r < 2 ? 'exposé' : 'exposés'} à l’entrée${M.k ? `, ${pc < 1 ? 'moins de 1' : Math.round(pc)} % des ${jEur(M.right)} permis ce jour-là` : ''}.` : 'Risque inconnu : il manque le stop de départ ou la valeur du point.'}${say ? ' ' + say : ''}${(X => X && X.small.has(t.id))(expoLadder()) ? ' Trop petite pour faire monter ton droit.' : ''}</small></div>`;
}

/* ---------- lignes de la liste ---------- */
function jAskHtml(t) {
  return `<div class="jq" data-jq="${t.id}"><span>Plan respecté ?</span><button type="button" data-v="yes">Oui</button><button type="button" data-v="partial">En partie</button><button type="button" data-v="no">Non</button></div>`;
}
function jRow(t, rv) {
  const cl = isClosed(t), tn = cl ? jTone(t) : 'live', N = jNotes(t, rv), when = jWhen(execTsOf(t)), ic = { ok: 'ok', bad: 'no', wait: 'pen' }[tn];
  return `<div class="jw"><button type="button" class="jr ${tn}" data-t="${t.id}">${jTrace(t)}<span class="jr-m"><b>${esc(t.tInstrument || 'Sans instrument')} ${jArw(t.tDirection)}<small>${when}</small></b><span class="jr-s">${ic ? hmIc(ic) : ''}${esc(cl ? jWord(t, true) : stopState(t).label || 'En cours')}</span>${N.length ? `<small>${esc(N.join(', '))}</small>` : ''}</span><b class="jr-r">${cl ? jRes(t) : ''}${jLot(t) ? `<small>${jLot(t)}</small>` : ''}</b></button>${cl && processScore(t).pending ? jAskHtml(t) : ''}</div>`;
}
/* préparée, pas encore prise : ses niveaux et ses gestes */
function jPrepRow(t) {
  const px = pxTxt;
  return `<div class="jw"><button type="button" class="jr prep" data-t="${t.id}">${jTrace(t)}<span class="jr-m"><b>${esc(t.tInstrument || 'Sans instrument')} ${dirHtml(t)}</b><span class="jr-s">entrée ${esc(px(t.tEntryPlan))}, stop ${esc(px(t.tStop))}</span></span>${hmIc('go')}</button>${xcHtml(t, true)}</div>`;
}
const jSec = (h, r, body) => `<section class="js"><h3><span>${h}</span>${r}</h3><div class="js-l">${body}</div></section>`;

/* ---------- filtres : la légende d'abord, le reste dans un tiroir ---------- */
const J_MORE = [['today', 'Aujourd’hui'], ['review', 'Sortie à relire'], ['prep', 'Préparées'], ['open', 'En cours'], ['retro', 'Sans fiche avant'], ['impulse', 'Impulsives'], ['skip', 'Pas prises']];
const jQ = () => $('jSearch').value.trim().toLowerCase(), jM = () => $('jMode').value;
const jMatch = t => (t.tInstrument || '').toLowerCase().includes(jQ()) && (!jM() || t.tMode === jM());
function jFiltHtml() {
  const st = $('jStatus').value, chip = (a, v, l, n, on) => `<button type="button" class="jx${on ? ' on' : ''}" data-${a}="${esc(v)}" aria-pressed="${!!on}">${esc(l)}${n !== '' ? `<i>${n}</i>` : ''}</button>`;
  const T = trades.filter(jMatch), row = (l, h) => h ? `<div class="jx-r"><small>${l}</small><div>${h}</div></div>` : '';
  const cnt = (f, L) => { const m = {}; L.forEach(t => { const k = f(t); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const ins = cnt(t => String(t.tInstrument || '').trim(), trades), md = cnt(t => t.tMode, trades);
  return row('Montrer', J_MORE.map(([k, l]) => { const n = k === 'skip' ? skipped.filter(jMatch).length + daList().filter(daMatch).length : T.filter(t => passStatus(t, k)).length; return n || st === k ? chip('jst', k, l, n, st === k) : ''; }).join(''))
    + (ins.length > 1 ? row('Instrument', ins.map(([k, n]) => chip('jin', k, k, n, jQ() === k.toLowerCase())).join('')) : '')
    + (md.length > 1 ? row('Mode', md.map(([k, n]) => chip('jmd', k, k, n, jM() === k)).join('')) : '');
}
const jActive = () => { const st = $('jStatus').value, m = J_MORE.find(x => x[0] === st); return [m ? ['st', m[1]] : null, jQ() ? ['in', $('jSearch').value.toUpperCase()] : null, jM() ? ['md', jM()] : null].filter(Boolean); };

/* ---------- en cours et armées : en tête, dès qu'elles existent ---------- */
function jOpenRender() {
  const st = $('jStatus').value, f = t => jMatch(t) && passStatus(t, st), asks = ['', 'today', 'open'].includes(st) && !jQ() && !jM();
  setHtml($('jOpen'), typeof opHeadHtml === 'function' ? opHeadHtml(f, asks) : '');
}
function jArmedRender() { /* elles n'ont pas forcément de fiche */
  const A = ['', 'open', 'today', 'prep'].includes($('jStatus').value) && !jM() && typeof lnList === 'function' && typeof CT !== 'undefined' && CT ? lnList().filter(s => !jQ() || String(s.inst).toLowerCase().includes(jQ())) : [];
  setHtml($('jArmed'), A.length ? jSec('Entrées armées', '<b>attendent le prix</b>', lnHomeHtml()) : '');
}

/* ---------- l'écran Positions ---------- */
function renderTrades() {
  syncSeg();
  const st = $('jStatus').value, act = jActive(), L = trades.filter(t => isClosed(t) && jMatch(t)).sort((a, b) => execTsOf(b) - execTsOf(a));
  jOpenRender(); jArmedRender();
  const lines = $('jFiltBtn'); lines.classList.toggle('on', jFold || act.length > 0); lines.setAttribute('aria-expanded', jFold);
  $('jFilt').classList.toggle('hide', !jFold); setHtml($('jFilt'), jFold ? jFiltHtml() : '');
  setHtml($('jAct'), jFold ? '' : act.map(([k, l]) => `<button type="button" class="jx on" data-jclr="${k}">${esc(l)}${hmIc('no')}</button>`).join(''));
  const N = { ok: 0, bad: 0, wait: 0 }; L.forEach(t => N[jTone(t)]++);
  const cat = Object.entries(J_CAT).find(([, c]) => c[1] === st), sel = st ? new Set(L.filter(t => passStatus(t, st)).map(t => t.id)) : null, shown = sel ? L.filter(t => sel.has(t.id)) : L;
  if (jPick && !L.slice(0, J_BARS).some(t => t.id === jPick)) jPick = '';
  $('jTop').classList.toggle('hide', !L.length || st === 'skip'); $('jFiltBtn').parentNode.classList.toggle('hide', !trades.length && !skipped.length);
  if (L.length) {
    const ev = N.ok + N.bad;
    setHtml($('jHead'), ev ? `<b>${N.ok}</b> position${N.ok > 1 ? 's' : ''} sur ${ev} dans tes règles` : 'Dis si ton plan a été respecté pour voir ta discipline');
    setHtml($('jFr'), jFrise(L, sel)); setHtml($('jCap'), jCapHtml(shown));
    setHtml($('jLeg'), Object.entries(J_CAT).filter(([k]) => N[k]).map(([k, [l, v]]) => `<button type="button" class="jl ${k}${cat && cat[0] === k ? ' on' : ''}" data-jcat="${v}" aria-pressed="${!!(cat && cat[0] === k)}" aria-label="${N[k]} ${l}"><i class="jd-o ${k}"></i><b>${N[k]}</b>${{ ok: 'tenue' + (N[k] > 1 ? 's' : ''), bad: 'écart' + (N[k] > 1 ? 's' : ''), wait: 'bilan' + (N[k] > 1 ? 's' : '') }[k]}</button>`).join(''));
  }
  if (st === 'skip') { jIds = []; renderSkipped(); return; }
  const rv = new Set(reviewQueue().map(x => x.id)), P = trades.filter(t => !isClosed(t) && !isExec(t) && jMatch(t) && passStatus(t, st)).sort((a, b) => toTs(b.tDate || b.created) - toTs(a.tDate || a.created));
  const pick = jShowAll ? shown : shown.slice(0, J_MAX), more = shown.length - pick.length, D = jGroups(pick, execTsOf);
  jIds = shown.map(t => t.id);
  const dayR = T => { const r = T.map(jR).filter(Number.isFinite); return r.length > 1 ? `<b>${rR(r.reduce((a, b) => a + b, 0))}</b>` : ''; };
  const h = (P.length ? jSec(P.length > 1 ? 'Préparées' : 'Préparée', '', P.map(jPrepRow).join('')) : '')
    + D.map(d => jSec(esc(d.l), dayR(d.T), d.T.map(t => jRow(t, rv)).join(''))).join('')
    + (more > 0 ? `<button type="button" class="jmore2" data-jmore>${more > 1 ? `Voir les ${more} plus anciennes` : 'Voir la plus ancienne'}</button>` : '');
  $('jListCard').querySelector('.jext').textContent = typeof ordAvail === 'function' && ordAvail() ? 'Prise ailleurs que dans cTrader ? La noter' : 'Déjà en position ? La noter';
  const top = $('jOpen').innerHTML || $('jArmed').innerHTML;
  $('tList').innerHTML = h || (top ? '' : trades.length ? `<div class="je"><b>Rien ici avec ce filtre</b><button type="button" class="ghost" data-jclr="all">Tout afficher</button></div>`
    : `<div class="je big">${jEmptyArt()}<b>Ton journal commence ici</b><span>Chaque position y laissera son tracé. Tout part d’une fiche préparée avant l’entrée.</span><button type="button" class="ha-go" data-jnew>${hmIc('target')}Préparer une position</button></div>`);
}
const jEmptyArt = () => '<svg class="jt big" viewBox="0 0 220 90" aria-hidden="true"><line x1="0" x2="220" y1="14" y2="14" class="lv"/><line x1="0" x2="220" y1="78" y2="78" class="lv"/><path class="pv" d="M12 56C70 56 60 70 96 62S150 14 206 14"/><circle cx="12" cy="56" r="5" class="o"/></svg>';

/* ---------- pas prises : savoir pourquoi tu renonces ---------- */
const skipL = k => String((SKIP_R.find(r => r[0] === k) || ['', 'Autre raison'])[1]).replace(/^[^\wÀ-ÿ]+/, '');
const daMatch = e => !jM() && (!jQ() || String(e.inst).toLowerCase().includes(jQ()));
function renderSkipped() {
  const da = daHistHtml(daMatch);
  const arr = skipped.filter(jMatch).sort((a, b) => toTs(b.skip.at) - toTs(a.skip.at)), by = SKIP_R.map(([k]) => [skipL(k), arr.filter(t => t.skip.reason === k).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), mx = by.length ? by[0][1] : 1;
  $('tList').innerHTML = arr.length ? (arr.length > 1 ? jSec('Pourquoi tu renonces', '', `<div class="jz">${by.map(([l, n]) => `<div><span>${esc(l)}</span><i><u style="width:${Math.round(100 * n / mx)}%"></u></i><b>${n}</b></div>`).join('')}</div>`) : '')
    + jSec('Pas prises', `<b>${arr.length}</b>`, arr.map(t => `<div class="jw"><div class="jr prep">${jTrace(t)}<span class="jr-m"><b>${esc(t.tInstrument || 'Sans instrument')} ${dirHtml(t)}</b><span class="jr-s">${esc(skipL(t.skip.reason))}</span><small>${esc(fmtWhen(t.skip.at || t.tDate))}, entrée ${esc(pxTxt(t.tEntryPlan))}, stop ${esc(pxTxt(t.tStop))}${S2(t.tTarget) ? `, objectif ${esc(pxTxt(t.tTarget))}` : ''}${S2(t.skip.note) ? `<br>${esc(t.skip.note)}` : ''}</small></span></div><div class="jq"><button type="button" data-unskip="${t.id}">Remettre en préparée</button></div></div>`).join('')) + da
    : da || `<div class="je"><b>Aucune position abandonnée</b><span>Quand une fiche ne se déclenche pas, touche « Pas prise » : tu sauras ensuite pourquoi tu renonces.</span></div>`;
}

/* ---------- « plan respecté ? » en une touche (même donnée que le bilan) ---------- */
async function jPlanSave(id, val, el) {
  const t = trades.find(x => x.id === id); if (!t || !isClosed(t)) return false;
  if (el) el.classList.add('busy');
  const at = new Date().toISOString(), rec = { ...t, close: { ...t.close, plan: val }, events: [...(t.events || []), { date: at, label: `Bilan : plan ${{ yes: 'respecté', partial: 'respecté en partie', no: 'non respecté' }[val]}` }], updated: at };
  try { await dbPut('trades', rec); } catch (err) { if (el) el.classList.remove('busy'); toast('Erreur : ' + err.message, true); return false; }
  upsert(trades, rec); ordVib(12); renderAll();
  toast(jTone(rec) === 'ok' ? 'Classée dans tes règles.' : 'Écart noté : ce que tu écris au bilan te servira.');
  return true;
}

/* ---------- gestes ---------- */
function jSet(st) { $('jStatus').value = $('jStatus').value === st ? '' : st; jShowAll = false; jPick = ''; renderTrades(); }
$('jFiltBtn').innerHTML = hmIc('filt'); $('aFiltBtn').innerHTML = hmIc('filt');
$('jFiltBtn').onclick = () => { ordVib(8); jFold = !jFold; renderTrades(); };
$('jStatus').onchange = $('jMode').onchange = renderTrades;
$('jListCard').addEventListener('click', async e => {
  const q = s => e.target.closest(s); let b;
  if ((b = q('[data-jcat]'))) { ordVib(8); jSet(b.dataset.jcat); return; }
  if ((b = q('[data-jst]'))) { ordVib(8); jSet(b.dataset.jst); return; }
  if ((b = q('[data-jin]'))) { ordVib(8); $('jSearch').value = jQ() === b.dataset.jin.toLowerCase() ? '' : b.dataset.jin; renderTrades(); return; }
  if ((b = q('[data-jmd]'))) { ordVib(8); $('jMode').value = jM() === b.dataset.jmd ? '' : b.dataset.jmd; renderTrades(); return; }
  if ((b = q('[data-jclr]'))) { ordVib(8); const k = b.dataset.jclr; if (k === 'st' || k === 'all') $('jStatus').value = ''; if (k === 'in' || k === 'all') $('jSearch').value = ''; if (k === 'md' || k === 'all') $('jMode').value = ''; renderTrades(); return; }
  if (q('[data-jmore]')) { jShowAll = true; renderTrades(); return; }
  if (q('[data-jnew]')) { newTrade(); return; }
  if ((b = q('.jq [data-v]'))) { const w = b.closest('.jq'); if (!w.classList.contains('busy')) { b.classList.add('on'); await jPlanSave(w.dataset.jq, b.dataset.v, w); } return; }
  if (q('.xc')) return;
  if ((b = q('[data-t]'))) showT(b.dataset.t);
});
$('tList').addEventListener('click', async e => {
  const b = e.target.closest('[data-unskip]'), t = b && skipped.find(x => x.id === b.dataset.unskip); if (!t) return;
  const nowIso = new Date().toISOString(), rec = { ...t, events: [...(t.events || []), { date: nowIso, label: 'Remise en préparée' }], updated: nowIso }; delete rec.skip;
  try { await dbPut('trades', rec); skipped = skipped.filter(x => x.id !== t.id); upsert(trades, rec); renderAll(); toast('Position remise dans les préparées.'); } catch (err) { toast('Erreur : ' + err.message, true); }
});
/* frise : on pose le doigt et on glisse, la légende suit ; le défilement vertical de la page reste libre */
{
  let on = false; const at = e => {
    const f = $('jFrise'); if (!f) return; let best = null, d = 1e9;
    f.querySelectorAll('[data-jb]').forEach(r => { const b = r.getBoundingClientRect(), g = Math.abs(b.left + b.width / 2 - e.clientX); if (g < d) { d = g; best = r; } });
    if (!best || jPick === best.dataset.jb) return; jPick = best.dataset.jb; ordVib(4);
    f.querySelectorAll('.on').forEach(x => x.classList.remove('on')); best.classList.add('on'); setHtml($('jCap'), jCapHtml([]));
  };
  $('jFr').addEventListener('pointerdown', e => { on = true; at(e); });
  $('jFr').addEventListener('pointermove', e => { if (on) at(e); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => $('jFr').addEventListener(k, () => { on = false; }));
}

/* ---------- fiche ouverte : passer à la voisine sans revenir à la liste ---------- */
function jNavHtml(id) {
  const i = jIds.indexOf(id); if (i < 0 || jIds.length < 2) return '';
  const b = (j, l, ic) => `<button type="button" data-jgo="${jIds[j] || ''}" ${jIds[j] ? '' : 'disabled'} aria-label="${l}">${hmIc(ic)}</button>`;
  return `<div class="jn">${b(i - 1, 'Position plus récente', 'back')}<span>${i + 1} sur ${jIds.length}</span>${b(i + 1, 'Position plus ancienne', 'go')}</div>`;
}
/* ce qui a cassé, en toutes lettres et avec les vrais chiffres (les cases seules obligeaient à deviner) */
function jBrokeWhy(t) {
  const P = processScore(t), sf = t.snapshot?.fields || {}, S = v => String(v ?? '').trim(), d = sgn(t.tDirection), dot = v => esc(S(v).replace('.', ','));
  const W = (t.stopLog || []).filter(x => x.widened), s0 = S(stop0(t)), far = [...W.map(x => S(x.to)), S(t.tStop)].filter(x => Number.isFinite(num(x))).sort((a, b) => d * (num(a) - num(b)))[0]; /* le plus loin où il est allé */
  const lp = S(sf.tLotPlan || t.tLotPlan), la = S(t.tLotFirst || t.tLotActual), br = (t.execBreach || []).map(x => String(x)), av = [...new Set((t.addsLog || []).filter(a => a.violation).flatMap(a => a.why || []))];
  const why = [t.source === 'retro' || !t.snapshot ? 'entrée sans fiche écrite avant' : br.length ? br.join(' ; ') : 'fiche écrite après l’entrée', s0 && far && num(s0) !== num(far) ? `de ${fmPx(num(s0))} à ${fmPx(num(far))}` : '', lp && la ? `${dot(la)} au lieu de ${dot(lp)}` : '', av.length ? av.join(', ') : Number(t.tAdds) > 0 && !(t.addsLog || []).length ? 'renfort sans détail noté' : '', S(t.close?.plan) === 'partial' ? 'suivi en partie seulement' : ''];
  return P.items.map(([, o], i) => !o && !(i === 4 && P.pending) ? [i === 0 && br.length && t.source !== 'retro' ? 'Entrée hors de tes limites' : i === 4 && why[4] ? 'Plan pas suivi jusqu’au bout' : PROC_BROKE[i], i === 0 || i === 3 ? esc(why[i]) : why[i]] : null).filter(Boolean);
}
/* les 5 règles, une case chacune : ce qui a cassé se voit d'un coup d'œil, puis se lit juste dessous */
function jRulesHtml(t) {
  const P = processScore(t);
  return `<div class="j5">${P.items.map(([l, o], i) => { const w = i === 4 && P.pending, k = w ? 'wait' : o ? 'ok' : 'bad'; return `<span class="${k}" title="${esc(l)}">${hmIc(w ? 'pen' : o ? 'ok' : 'no')}${PROC_SH[i]}</span>`; }).join('')}</div>${(() => { const B = jBrokeWhy(t); return B.length ? `<ul class="j5-w">${B.map(([l, w]) => `<li><b>${l}</b>${w ? `<span>${w}</span>` : ''}</li>`).join('')}</ul>` : ''; })()}${P.pending ? jAskHtml(t) : ''}`;
}
$('tDetail').addEventListener('click', async e => {
  const n = e.target.closest('[data-jgo]'), q = e.target.closest('.jq [data-v]');
  if (n && n.dataset.jgo) { ordVib(8); try { history.replaceState({ page: 'journal', detail: { k: 't', id: n.dataset.jgo } }, ''); } catch { } showT(n.dataset.jgo, true, 'read'); return; }
  if (q) { const w = q.closest('.jq'); if (w.classList.contains('busy')) return; q.classList.add('on'); if (await jPlanSave(w.dataset.jq, q.dataset.v, w)) { const y = scrollY; showT(w.dataset.jq, true, 'read'); window.scrollTo(0, y); } }
});

/* ==========================================================================
   Idées (avant le 24/12 : « Analyses ») : la même liste, avec la structure dessinée à la place du tracé
   ========================================================================== */
var aFold = false;
const A_CAT = { opp: ['ok', 'niveaux'], wait: ['warn', 'attente'], none: ['grey', 'lecture'] }, aCat = a => a.aNextKind === 'opp' ? 'opp' : a.aNextKind === 'wait' ? 'wait' : 'none';
const aSeen = u => UTS.map(([k]) => k).filter(k => (u || {})[k] && u[k].trend);
function renderAnalyses() {
  syncSeg();
  const q = $('aSearch').value.toLowerCase().trim(), su = $('aSuiteF').value, per = Number($('aPeriod').value) || 0;
  $('aFiltBtn').classList.toggle('on', aFold || !!q || !!per); $('aFiltBtn').setAttribute('aria-expanded', aFold); $('aFilt').classList.toggle('hide', !aFold);
  const base = analyses.filter(a => !q || [a.aName, a.aInstrument, a.aUT, a.aType, a.aReading, a.aScenario, a.aNote, ...Object.values(a.uts || {}).map(u => u.note)].some(x => String(x || '').toLowerCase().includes(q)))
    .filter(a => !per || toTs(a.aDate || a.created) >= Date.now() - per * 864e5).sort((a, b) => toTs(b.aDate || b.created) - toTs(a.aDate || a.created));
  const N = { opp: 0, wait: 0, none: 0 }; base.forEach(a => N[aCat(a)]++);
  const arr = su ? base.filter(a => aCat(a) === su) : base, used = base.filter(a => posOf(a).length).length;
  $('aTop').classList.toggle('hide', !analyses.length);
  setHtml($('aCount'), `<b>${base.length}</b> idée${base.length > 1 ? 's' : ''}${used ? `, ${used} suivie${used > 1 ? 's' : ''} d’une position` : ''}`);
  setHtml($('aLeg'), Object.entries(A_CAT).filter(([k]) => N[k]).map(([k, [tn, l]]) => `<button type="button" class="jl ${tn}${su === k ? ' on' : ''}" data-acat="${k}" aria-pressed="${su === k}"><i class="jd-o ${tn}"></i><b>${N[k]}</b>${l}</button>`).join(''));
  const row = a => {
    const im = (a.images || []).find(x => x && x.data), K = aSeen(a.uts), c = aCat(a), up = K.filter(k => a.uts[k].trend === 'up').length, dn = K.filter(k => a.uts[k].trend === 'down').length, ps = posOf(a), done = ps.filter(isClosed);
    const rs = done.map(jR).filter(Number.isFinite), rated = done.filter(t => ['ok', 'partial', 'ko'].includes(t.close?.read)), ok = rated.filter(t => t.close.read === 'ok').length;
    const say = c === 'opp' ? `${a.aOppDir === 'Vente' ? '▼ Vente' : a.aOppDir === 'Achat' ? '▲ Achat' : 'Opportunité'}${ps.length || a.end || a.rd ? '' : ' à préparer'}` : c === 'wait' ? a.hit ? 'C’est arrivé' : a.watch ? wtTxt(a.watch) : 'En attente' : 'Lecture seule', fin = [a.end ? a.end.k === 'inv' ? 'invalidée' : a.end.k === 'beta' ? 'déjà tradée' : 'rangée' : '', a.rd ? RC_L[a.rd.r] : ''].filter(Boolean).join(', ');
    const out = ps.length ? `${plur(ps.length, 'position')}${rated.length ? `, scénario juste ${ok} fois sur ${rated.length}` : ps.length > done.length ? ', en cours' : ''}` : K.length ? (up === dn ? `${K.length} UT lues` : `${Math.max(up, dn)} UT sur ${K.length} en ${up > dn ? 'hausse' : 'baisse'}`) : '';
    return `<div class="jw"><button type="button" class="jr an ${A_CAT[c][0]}" data-a="${a.id}">${im ? `<img src="${im.data}" alt="" loading="lazy">` : K.length ? ppUtPath(a.uts, K, 86, 48) : `<span class="jr-0">${hmIc('read')}</span>`}<span class="jr-m"><b>${a.aInstrument && !anaTitle(a).includes(a.aInstrument) ? esc(a.aInstrument) + ', ' : ''}${esc(anaTitle(a))}<small>${jWhen(toTs(a.aDate || a.created))}</small></b><span class="jr-s">${esc(say)}${fin ? `<i class="jr-f">${fin}</i>` : ''}</span>${out ? `<small>${out}</small>` : ''}</span>${rs.length ? `<b class="jr-r">${rR(rs.reduce((x, y) => x + y, 0))}</b>` : hmIc('go')}</button>${c === 'opp' && !ps.length && !a.end ? `<div class="jq"><button type="button" class="go" data-aprep="${a.id}">Préparer cette position</button></div>` : ''}</div>`;
  };
  $('aList').innerHTML = jGroups(arr, a => toTs(a.aDate || a.created)).map(d => jSec(esc(d.l), '', d.T.map(row).join(''))).join('') || (analyses.length ? `<div class="je"><b>Rien ici avec ce filtre</b><button type="button" class="ghost" data-aclr>Tout afficher</button></div>`
    : `<div class="je big">${jEmptyArt()}<b>Aucune idée pour l’instant</b><span>Tout part de la lecture du marché : une idée finit en position, ou rangée.</span><button type="button" class="ha-go" data-anew>${hmIc('read')}Commencer ma première idée</button></div>`);
}
$('aSearch').oninput = renderAnalyses; $('aPeriod').onchange = $('aSuiteF').onchange = renderAnalyses;
$('aFiltBtn').onclick = () => { ordVib(8); aFold = !aFold; renderAnalyses(); };
$('aFiltReset').onclick = () => { $('aSearch').value = ''; $('aPeriod').value = ''; renderAnalyses(); };
$('aListCard').addEventListener('click', e => {
  const q = s => e.target.closest(s); let b;
  if ((b = q('[data-acat]'))) { ordVib(8); $('aSuiteF').value = $('aSuiteF').value === b.dataset.acat ? '' : b.dataset.acat; renderAnalyses(); }
  else if (q('[data-aclr]')) { ['aSearch', 'aPeriod', 'aSuiteF'].forEach(k => { $(k).value = ''; }); renderAnalyses(); }
  else if (q('[data-anew]')) newTrade();
  else if ((b = q('[data-aprep]'))) { ordVib(8); positionFromAnalysis(b.dataset.aprep); }
  else if ((b = q('[data-a]'))) showA(b.dataset.a);
});
