/* ==========================================================================
   UNE IDÉE = UN SEUL FIL (24/12, son accord : « ça passe toujours par une analyse qui finira par une position mise en place
   et une prise d'action ou une invalidation »)
   Analyse, attente, fiche préparée, ordre posé : c'est la même idée à des étapes différentes.
   · idList : toutes tes idées vivantes, avec leur étape et ce que le prix en a fait (rdSince) ;
   · l'Accueil n'a plus qu'UNE ligne « Tes idées » (avant : attente, opportunité, préparée, armée) ;
   · le graphique les montre, discrètes, à toucher (idDraw) ;
   · une idée se termine : prise, « pas prise », ou rangée (a.end = { k, at }), jamais oubliée en silence.
   Deux stockages gardés (analyses et trades) : rien à convertir, rien à perdre.
   ========================================================================== */
var ID = { sel: '', hits: [], C: {} };
const idS = v => String(v ?? '').trim(), idIsT = x => x.tInstrument !== undefined || x.tDirection !== undefined;
/* une fiche lue comme une analyse : mêmes calculs pour les deux (rdSince, paState) */
const idAs = x => !idIsT(x) ? x : { id: x.id, aInstrument: x.tInstrument, aNextKind: 'opp', aOppDir: x.tDirection, aOppEntry: x.tEntryPlan, aOppStop: x.tStop, aOppTarget: x.tTarget, aLnE: x.tLnE, aLnS: x.tLnS, aLnT: x.tLnT, created: x.created, updated: x.lvAt || x.snapshot && x.snapshot.takenAt || x.created, uts: x.uts, aName: '', aScenario: x.tAnticip, aReading: x.tContext };
const idTaken = () => { if (ID.tk && ID.tkV === dataRev) return ID.tk; ID.tkV = dataRev; return ID.tk = new Set([...trades, ...skipped].flatMap(t => t.links || [])); };
/* étape : [mot, couleur, rang dans la liste, avancée sur 3] ; bleu = à toi, orange = on attend le prix */
const ID_ST = {
  came: ['C’est arrivé', 'blue', 0, 1], prep: ['Prête', 'blue', 1, 2], opp: ['À préparer', 'blue', 2, 1], armed: ['Ordre posé', 'amber', 3, 3], res: ['En réserve', 'amber', 3.5, 2], wait: ['J’attends', 'amber', 4, 1], draft: ['À finir', 'grey', 5, 1]
};
const ID_OLD = 14 * 864e5, idKeep = (o, now) => ['armed', 'res', 'prep', 'came'].includes(o.st) || !!(o.a && o.st === 'wait' && o.a.watch) || now - o.ts < ID_OLD; /* ce que l'appli surveille encore reste visible, même vieux */
function idList() {
  const out = [], A = typeof lnList === 'function' && typeof CT !== 'undefined' && CT ? lnList() : [], byF = new Map(A.filter(s => s.fid).map(s => [s.fid, s])), tk = idTaken();
  trades.forEach(t => { if (isClosed(t) || idS(t.tEntryActual)) return; const s = byF.get(t.id), r = !s && rsOfFid(t.id), p = r || (!s && typeof ordPendOf === 'function' && ordPendOf(t)); out.push({ id: t.id, t, s, ...(r ? { r } : {}), st: p && p !== true ? 'res' : s || p ? 'armed' : 'prep', inst: idS(t.tInstrument), dir: sgn(t.tDirection), ts: toTs(t.updated || t.created) }); });
  A.forEach(s => { if (s.fid && trades.some(t => t.id === s.fid)) return; out.push({ id: s.sid, s, st: 'armed', inst: idS(s.inst), dir: s.side, ts: toTs(s.at) }); });
  const own = new Set(trades.filter(t => ordPendOf(t)).map(t => String(t.ctOrd.orderId || '')));
  ordListOrds().forEach(o => { if (own.has(String(o.orderId))) return; const S = OR.spec[Number(o.tradeData.symbolId)] || {}; out.push({ id: 'o' + o.orderId, o, st: 'armed', inst: idS(S.inst || ctInstr(S.name || '')), dir: ordSide(o.tradeData.tradeSide), ts: Number(o.tradeData.openTimestamp) || Date.now() }); }); /* ordre à un prix, sans fiche : avant, visible seulement dans Ordre → En cours */
  rsList().forEach(r => { if (r.fid && trades.some(t => t.id === r.fid)) return; out.push({ id: r.id, r, st: 'res', inst: idS(r.inst), dir: r.side, ts: r.at }); }); /* en réserve, sans fiche */
  analyses.forEach(a => { if (a.end || tk.has(a.id)) return; const k = a.aNextKind; out.push({ id: a.id, a, st: k === 'wait' ? (a.hit ? 'came' : 'wait') : k === 'opp' ? 'opp' : 'draft', inst: idS(a.aInstrument), dir: k === 'opp' ? sgn(a.aOppDir) : 0, ts: paTs(a) }); });
  return out;
}
/* ce que le prix en a fait : [ton, phrase courte] */
function idSay(o) {
  if (o.st === 'came') return ['blue', wtHitTxt(o.a)];
  if (o.st === 'wait') { const w = o.a.watch, x = w ? wtTxt(w) : idS(o.a.aWaitUntil || o.a.aWaitWhat); return ['warn', x || 'Tu avais choisi d’attendre']; }
  if (o.st === 'draft') return ['', 'Lecture gardée, sans niveaux'];
  if (o.st === 'armed' || o.st === 'res') return ['', ''];
  const p = paState(idAs(o.a || o.t)); return [p[0], p[1]];
}
const idDead = o => (o.st === 'opp' || o.st === 'prep') && idSay(o)[0] === 'bad';
/* celles qu'on montre : ni trop vieilles, ni enterrées ; les mortes en dernier */
function idLive() {
  const now = Date.now(), L = idList(), V = L.filter(o => idKeep(o, now));
  V.forEach(o => { o.dead = idDead(o); }); V.sort((x, y) => x.dead - y.dead || ID_ST[x.st][2] - ID_ST[y.st][2] || (x.r && y.r ? x.r.rank - y.r.rank : 0) || y.ts - x.ts); V.old = L.length - V.length; return V;
}
const idArw = d => d > 0 ? '▲' : d < 0 ? '▼' : '';
const idName = o => idNm0(o).replace(/^\p{Ll}/u, c => c.toUpperCase()), idNm0 = o => { if (o.a) return idS(o.a.aName) || idS(brParse(o.a.aScenario, ['main', 'alt', 'inv', 'cond']).main) || idS(o.a.aReading).split('\n')[0].replace(/^[^:\n]{1,30}:\s*/, ''); return o.t ? idS(o.t.tName) || idS(brParse(o.t.tAnticip, ['main', 'alt', 'inv', 'cond']).main) : ''; };

/* ---------- l'Accueil : une ligne, une carte par idée, la même forme à toutes les étapes ---------- */
function idCard(o) {
  const [w, c, , n] = ID_ST[o.st], x = o.a || o.t, sy = idSay(o), nm = idName(o), OA = typeof ordAvail === 'function' && ordAvail();
  const lv = o.t ? [o.t.tEntryPlan, o.t.tStop, o.t.tTarget] : o.a && o.a.aNextKind === 'opp' ? [o.a.aOppEntry, o.a.aOppStop, o.a.aOppTarget] : null;
  const track = `<i class="id-p" aria-hidden="true">${[1, 2, 3].map(i => `<u class="${i < n ? 'on' : i === n ? 'cur' : ''}"></u>`).join('')}</i>`;
  const graph = OA || typeof ctReady === 'function' && ctReady() ? `<button type="button" class="g" data-id-graph="${o.id}" aria-label="Voir sur le graphique">${cvIc('chart')}</button>` : '';
  let act = '';
  if (o.a) act = `<div class="id-a"><button type="button" class="go" data-prep-a="${o.id}">${o.st === 'opp' ? 'Préparer' : o.st === 'came' ? 'Préparer maintenant' : 'Continuer'}</button>${graph}<button type="button" class="x" data-id-end="${o.id}">Ranger</button></div>`;
  else if (o.t) act = (o.st === 'armed' && o.s) || o.r ? '' : xcHtml(o.t);
  return `<div class="idc ${o.dead ? 'dead' : c}" ${o.a ? `data-open-a="${o.id}"` : o.t ? `data-open-t="${o.id}"` : ''}>
    <div class="id-h"><b>${esc(o.inst || 'Sans instrument')} ${o.dir ? `<span class="${o.dir > 0 ? 'dir-buy' : 'dir-sell'}">${idArw(o.dir)} ${o.dir > 0 ? 'Achat' : 'Vente'}</span>` : ''}</b>${o.t && o.st !== 'armed' && o.st !== 'res' ? `<span data-stylive="${o.id}">${styleBadge(o.t)}</span>` : ''}<em>${o.dead ? 'Dépassée' : o.st === 'armed' ? (o.s ? 'Attend ta ligne' : 'Attend un prix') : w}</em></div>${track}
    ${nm ? `<p class="n">${esc(nm.slice(0, 90))}</p>` : ''}${sy[1] ? `<p class="s ${sy[0]}">${hmNb(esc(sy[1]))}</p>` : ''}
    ${lv && lv.some(idS) ? `<div class="id-l"><span><small>stop</small>${esc(pxTxt(lv[1]) || '—')}</span><span><small>entrée</small>${esc(pxTxt(lv[0]) || '—')}</span>${idS(lv[2]) ? `<span><small>objectif</small>${esc(pxTxt(lv[2]))}</span>` : ''}${o.t && !o.s && !o.r ? graph : ''}</div>` : ''}
    ${o.s ? lnHomeHtml([o.s]) : ''}${o.o ? mlOrdRow(o.o, 'j') : ''}${o.r ? rsRow(o.r, 'j') : ''}${act}</div>`;
}
function idLaneHtml(L) { return L.slice(0, 4).map(idCard).join('') + (L.length > 4 || L.old ? `<p class="hint" style="margin:8px 2px 0">${[L.length > 4 ? `+ ${plur(L.length - 4, 'autre')} dans le Journal` : '', L.old ? `${plur(L.old, 'plus ancienne', 'plus anciennes')} dans Journal, Idées` : ''].filter(Boolean).join(', ')}.</p>` : ''); }
/* la ligne elle-même : [clé, icône, titre, aperçu, ton, nombre, contenu, demande un geste maintenant ?] */
function idLane() {
  const L = idLive(), alive = L.filter(o => !o.dead), n = k => alive.filter(o => o.st === k).length, C = alive.find(o => o.st === 'came'), P = alive.find(o => o.st === 'prep'), H = alive.find(o => o.r && rsHot(o.r));
  const one = o => `${o.inst || '—'} ${idArw(o.dir)}`.trim();
  const sub = H ? `${one(H)} en réserve : à toi de répondre` : C ? `${one(C)} : c’est arrivé` : P ? `${one(P)} prête${n('prep') > 1 ? `, et ${n('prep') - 1} autre${n('prep') > 2 ? 's' : ''}` : ''}` : n('opp') ? `${one(alive.find(o => o.st === 'opp'))} à préparer` : n('armed') ? `${n('armed') > 1 ? n('armed') + ' attendent' : 'Une attend'} le prix, rien à faire` : n('res') ? `${n('res') > 1 ? n('res') + ' en réserve' : 'Une en réserve'}, rien à faire` : n('wait') ? `${alive.filter(o => o.st === 'wait').slice(0, 2).map(one).join(', ')} : tu attends` : L.length ? 'À ranger ou à refaire' : '';
  return ['idee', 'target', L.every(o => o.t) && L.length ? L.length > 1 ? 'Tes entrées en attente' : 'Ton entrée en attente' : L.some(o => o.t) ? 'Tes idées et tes entrées' : L.length > 1 ? 'Tes idées' : 'Ton idée', sub, H || C || P || n('opp') ? 'blue' : 'amber', L.length, () => idLaneHtml(L), H || n('came') + n('prep') + n('opp') ? 1 : 0];
}
/* les bougies viennent d'arriver : l'Accueil se met à jour, sans refermer ce qu'il est en train de remplir */
function idRefresh() { if (!$('hTodo').querySelector('.xc-panel:not(.hide)')) renderHome(); }
/* anciennes lignes de l'Accueil : elles mènent toutes à « Tes idées » */
const ID_KEY = { prep: 'idee', armed: 'idee', opp: 'idee', wait: 'idee' };

/* ---------- ranger une idée ---------- */
async function idEnd(id, back) {
  const a = analyses.find(x => x.id === id); if (!a) return; const r = back ? null : paState(a), k = r && r[0] === 'bad' ? 'inv' : 'left', u = { ...a };
  if (back) delete u.end; else u.end = { k, at: new Date().toISOString() };
  await dbPut('analyses', u); upsert(analyses, u); renderAll(); cvDirty();
}
async function idEndAsk(id) {
  const a = analyses.find(x => x.id === id); if (!a) return; ordVib(10);
  try { await idEnd(id); } catch (e) { toast('Pas rangée : ' + e.message, true); return; }
  toast(`${anaTitle(a)} : idée rangée. Elle reste dans le Journal.`); const t = $('toastBox').lastElementChild; if (!t) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 't-act'; b.textContent = 'Remettre'; b.onclick = async () => { t.remove(); try { await idEnd(id, true); toast('Idée remise.'); } catch (e) { toast('Pas remise : ' + e.message, true); } }; t.insertBefore(b, t.querySelector('.t-x'));
}
/* voir une idée sur le graphique : son instrument, ses niveaux dans l'écran, elle est choisie */
function idGraph(id) {
  const o = idList().find(x => x.id === id); if (!o || !o.inst) return; if (OR.sheet) ordClose();
  const x = o.a || o.t, w = o.a && o.a.watch && !o.a.hit ? o.a.watch : null, ut = w ? (w.k === 'touch' ? '' : w.ut) : o.t ? PH_UT[o.t.tMode] : '';
  chartOpen(); cvSet(o.inst, ut || CV.ut); CV.off = 0; CV.ym = null; CV.sel = null; CV.tool = null; ID.sel = id; idFit(o); idChrome(); cvDrChrome(); cvDirty();
}
document.addEventListener('click', e => {
  const q = s => e.target.closest(s); let b;
  if ((b = q('[data-id-end]'))) { e.stopPropagation(); idEndAsk(b.dataset.idEnd); }
  else if ((b = q('[data-id-graph]'))) { e.stopPropagation(); ordVib(8); idGraph(b.dataset.idGraph); }
}, true);

/* ---------- ton plan sur le graphique ----------
   Discret : une petite étiquette au bord gauche et un pointillé fin, à la couleur du sens. Le stop et l'objectif n'apparaissent
   que quand tu la touches. Rien pendant un ticket, un tracé, une photo ou en plein écran ; jamais une idée déjà morte. */
const idOn = () => CV.on && !WT.on && !CV.shot && !CV.full && !CV.tool && !OR.sheet && !PHO.mode && !(CT && CT.cvPlan === false);
function idHere() { /* gardé quelques secondes : le dessin passe ici à chaque image */
  const k = [CV.inst, dataRev, RD.v, Math.floor(Date.now() / 4000), typeof lnList === 'function' ? lnList().length : 0].join('|'); if (ID.hK === k) return ID.hL; ID.hK = k;
  const I = idS(CV.inst).toUpperCase();
  return ID.hL = idList().filter(o => o.st !== 'armed' && o.st !== 'res' && o.st !== 'draft' && o.inst.toUpperCase() === I && idKeep(o, Date.now()) && !idDead(o)).map(o => {
    const now = Date.now();
    if (o.a && o.a.aNextKind === 'wait') { const w = o.a.watch; return w ? { ...o, w: true, E: wtAt(w, now), ln: !!w.geo && w.geo.type !== 'p' } : null; }
    const x = idAs(o.a || o.t), f = (v, k) => { let g = null; try { const q = JSON.parse(x[k] || ''); if (String(q.v) === String(v)) g = { did: q.did, geo: q.geo, m: q.m, s: q.s }; } catch { } const p = g ? lkAt(g, CV.inst) : NaN; return [Number.isFinite(p) ? p : ordNum(v), !!g]; };
    const [E, ln] = f(x.aOppEntry, 'aLnE'), [S] = f(x.aOppStop, 'aLnS'), [T] = f(x.aOppTarget, 'aLnT'); return Number.isFinite(E) ? { ...o, E, S, T, ln } : null;
  }).filter(o => o && Number.isFinite(o.E));
}
const idCol = o => o.w ? '#f0a13b' : o.dir > 0 ? '#6dd5ed' : o.dir < 0 ? '#c4a1ff' : '#9fb2ca';
function idDraw(x, PW, PH) {
  ID.hits = []; const m = CV.yMap; if (!m || !idOn()) return; const L = idHere(); if (!L.length) { if (ID.sel) { ID.sel = ''; idChrome(); } return; }
  const y = cvYp, sel = L.find(o => o.id === ID.sel); if (ID.sel && !sel) { ID.sel = ''; idChrome(); }
  x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip(); x.lineWidth = 1;
  const ln = (v, col, dash, w = 1, a = 1) => { const yy = Math.round(y(v)) + .5; x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash); x.beginPath(); x.moveTo(0, yy); x.lineTo(PW, yy); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; };
  if (sel && !sel.w && Number.isFinite(sel.S)) {
    const band = (v, c) => { const a = y(sel.E), b = y(v); x.fillStyle = c; x.fillRect(0, Math.min(a, b), PW, Math.abs(a - b)); };
    band(sel.S, 'rgba(255,92,108,.09)'); ln(sel.S, ORC.sl, [6, 5], 1.4); if (Number.isFinite(sel.T)) { band(sel.T, 'rgba(59,199,139,.08)'); ln(sel.T, ORC.tp, [6, 5], 1.4); }
  }
  L.forEach(o => { if (!o.ln && o.E > m.lo && o.E < m.hi) ln(o.E, idCol(o), o === sel ? [6, 4] : [2, 6], o === sel ? 1.6 : 1, o === sel ? 1 : .6); });
  x.font = '600 10.5px system-ui,sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left';
  const sr = $('srBtn'), srW = sr && sr.offsetWidth ? sr.offsetLeft + sr.offsetWidth : 0, srT = srW ? sr.offsetTop : 1e9; /* « Second regard » occupe le coin : l'étiquette se pose à côté, jamais dessous */
  const boxes = []; let up = 0, dn = 0;
  L.slice().sort((a, b) => (b === sel) - (a === sel)).forEach(o => {
    const out = o.E <= m.lo ? -1 : o.E >= m.hi ? 1 : 0; if (out > 0 ? up++ : out < 0 ? dn++ : 0) return; /* hors de l'écran : une seule étiquette par côté */
    const t = `${out > 0 ? '↑ ' : out < 0 ? '↓ ' : ''}${o.w ? '' : idArw(o.dir) + ' '}${o.w ? 'J’attends' : o.st === 'prep' ? 'Prête' : 'Idée'}${out ? ' ' + rdNum(o.E, o.E) : ''}`, w = Math.ceil(x.measureText(t).width) + 14, h = 19, col = idCol(o);
    let bx = out ? PW - w - 6 : 6, by = out > 0 ? 40 : out < 0 ? PH - 92 : Math.round(y(o.E)) - 9; if (!out) { by = Math.max(4, Math.min(PH - 26, by)); if (by + h > srT - 3 && by < srT + sr.offsetHeight + 3) bx = srW + 8; else bx = miX(by, by + h) || bx; }
    for (let i = 0; i < 6 && boxes.some(b => bx < b.x + b.w + 4 && bx + w + 4 > b.x && by < b.y + b.h + 3 && by + h + 3 > b.y); i++) by += 22;
    x.fillStyle = o === sel ? col : '#0d1826f2'; cvRR(x, bx, by, w, h, 8); x.fill(); x.strokeStyle = col; x.lineWidth = 1.2; x.stroke(); x.fillStyle = o === sel ? '#06121d' : col; x.fillText(t, bx + 7, by + 10);
    boxes.push({ x: bx, y: by, w, h }); ID.hits.push({ id: o.id, x: bx, y: by, w, h, out });
  });
  const tag = (v, c) => { if (Number.isFinite(v) && v > m.lo && v < m.hi) { const q = cvTagC(c); cvTag(x, cvFit(v), y(v), q[0], q[1]); } };
  if (sel) { tag(sel.E, idCol(sel)); if (!sel.w) { tag(sel.S, ORC.sl); tag(sel.T, ORC.tp); } }
  x.restore();
}
/* ses niveaux entrent dans l'écran (seulement s'ils n'y sont pas déjà) */
function idFit(o) {
  const z = o.E !== undefined ? o : idHere().find(q => q.id === o.id); if (!z) { const x = o.a || o.t, a = x && idAs(x), V = a ? [a.aOppEntry, a.aOppStop, a.aOppTarget].map(ordNum).filter(Number.isFinite) : []; if (V.length) OR.posFit = { inst: idS(CV.inst).toUpperCase(), v: V }; return; }
  const V = [z.E, z.S, z.T].filter(Number.isFinite), m = CV.yMap; if (m && V.every(v => v > m.lo && v < m.hi)) return; CV.ym = null; OR.posFit = { inst: idS(CV.inst).toUpperCase(), v: V };
}
/* un toucher sur le graphique ; vrai = il était pour nous. La carte naît sous le doigt : ses boutons sont inertes 400 ms (sinon le même toucher tombait sur « Préparer ») */
function idTap(px, py) {
  ID.at = Date.now();
  if (WT.on) return wtTap(px, py);
  if (!idOn()) return false;
  const h = ID.hits.map(b => ({ b, d: Math.max(b.x - px, px - b.x - b.w, 0) + Math.max(b.y - py, py - b.y - b.h, 0) })).filter(q => q.d <= 10).sort((a, b) => a.d - b.d)[0];
  if (h) { const o = idHere().find(q => q.id === h.b.id), same = ID.sel === h.b.id && !h.b.out; ordVib(8); CV.sel = null; ID.sel = same ? '' : h.b.id; if (!same && o) idFit(o); else OR.posFit = null; cvDrChrome(); idChrome(); return true; }
  if (ID.sel && !cvDrHit(px, py)) { ID.sel = ''; OR.posFit = null; idChrome(); return true; }
  if (ID.sel) { ID.sel = ''; OR.posFit = null; idChrome(); }
  return false;
}
/* la carte, au-dessus de la ligne des UT : où elle en est, ce que le prix a fait, le pas suivant */
function idChrome() {
  const b = $('cvIdB'); if (!b) return; if (WT.on) { wtBar(b); return; }
  const o = ID.sel && idOn() && !CV.sel ? idHere().find(q => q.id === ID.sel) : null; CV.el.classList.toggle('idc-on', !!o); if (!o) { b.classList.add('hide'); if (b._h) { b._h = ''; b.innerHTML = ''; } return; }
  const sy = idSay(o), nm = idName(o), R = !o.w && Number.isFinite(o.S) && Number.isFinite(o.T) && o.E !== o.S ? Math.abs(o.T - o.E) / Math.abs(o.E - o.S) : NaN;
  const h = `<div class="ib-h"><b>${o.dir ? `<span style="color:${idCol(o)}">${idArw(o.dir)} ${o.dir > 0 ? 'Achat' : 'Vente'}</span>` : 'J’attends'}${Number.isFinite(R) ? `<i>${frN(R, 1).replace(',0', '')} R</i>` : ''}</b><em class="${ID_ST[o.st][1]}">${ID_ST[o.st][0]}</em><button type="button" data-ib="x" aria-label="Fermer">${cvIc('x')}</button></div>
    ${nm ? `<p>${esc(nm.slice(0, 110))}</p>` : ''}${sy[1] ? `<p class="s ${sy[0]}">${hmNb(esc(sy[1]))}</p>` : ''}
    <div class="ib-a"><button type="button" data-ib="open">Relire</button><button type="button" class="go" data-ib="next">${o.st === 'prep' ? 'Passer l’ordre' : o.st === 'wait' ? 'Ouvrir l’idée' : 'Préparer'}</button></div>`;
  if (b._h !== h) { b._h = h; b.innerHTML = h; } b.classList.remove('hide');
}
function idBarTap(k) {
  const o = idHere().find(q => q.id === ID.sel); ordVib(8);
  if (k === 'x' || !o) { ID.sel = ''; OR.posFit = null; idChrome(); cvDirty(); return; }
  if (k === 'open') { chartClose(); if (o.t) { go('journal'); showT(o.id); } else { go('analyses'); showA(o.id); } return; }
  chartClose(); if (o.t) opOrderGo(o.id); else positionFromAnalysis(o.id);
}
/* une seule fois, à la création du graphique */
function idInit() {
  const b = document.createElement('div'); b.id = 'cvIdB'; b.className = 'cv-idb hide'; $('cvSelU').appendChild(b);
  b.addEventListener('click', e => { if (Date.now() - (ID.at || 0) < 400) return; const q = e.target.closest('[data-ib]'), w = e.target.closest('[data-wt]'); if (w) wtBarTap(w); else if (q) idBarTap(q.dataset.ib); });
}
function idReset() { ID.sel = ''; ID.hits = []; ID.hK = ''; if (WT.on) wtStop(); if (CV.el) { CV.el.classList.remove('idc-on'); idChrome(); } }
