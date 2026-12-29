/* ==========================================================================
   CE QUE L'APPLI VOIT SUR TON GRAPHIQUE (23/12)
   Elle lit tes traits (cvDraws) et les bougies cTrader pour répondre à ta place aux questions de fait :
   · autour d'une entrée : quelles lignes, de quelle UT, touchées combien de fois, cassées ou non (rdRead) ;
   · depuis une analyse : entrée, stop ou objectif déjà touchés, distance du prix (rdSince).
   Règle : elle ne propose QUE ce que tu as tracé, elle ne coche jamais rien toute seule.
   Lecture seule. Les bougies arrivent en différé : rdBars rend ce qu'il a, puis rdDone redessine l'écran.
   ========================================================================== */
var RD = { C: {}, v: 0, c: null, p: null, offT: 0, dT: 0 };
/* une connexion déjà ouverte si possible, sinon une petite à part, refermée après 20 s : ne touche jamais à celle des ordres */
async function rdConn() {
  if (typeof OR !== 'undefined' && OR.c) return OR.c;
  if (typeof CV !== 'undefined' && CV.c) return CV.c;
  if (RD.c) return RD.c;
  if (!RD.p) RD.p = ctSession().then(c => { RD.c = c; c.onClose = () => { if (RD.c === c) RD.c = null; }; return c; }).finally(() => { RD.p = null; });
  return RD.p;
}
function rdIdle(ms) { clearTimeout(RD.offT); RD.offT = setTimeout(() => { if (ms && typeof OGA !== 'undefined' && OGA.busy) return rdIdle(ms); /* une fiche attend encore sa réponse */ const c = RD.c; RD.c = null; if (c) c.close(); }, ms); }
document.addEventListener('visibilitychange', () => { if (document.hidden) rdIdle(0); });
/* BOUGIES PÉRIMÉES (28/12, sa remarque : la phrase a changé sous ses yeux) : l'appli restée ouverte la nuit jugeait d'abord avec les bougies de la veille (« elle a tenu »), puis se corrigeait 3 s après.
   Au-delà de 8 min, elles ne servent plus à juger : rdBars rend null et redemande ; chacun dit « je regarde ». `bt` = heure des dernières bougies REÇUES (`at` compte aussi les échecs) */
const RD_OLD = 48e4, rdOk = X => !!(X && X.B && X.B.length && Date.now() - (X.bt || 0) < RD_OLD);
function rdBars(inst, ut) {
  inst = String(inst || '').trim(); if (!inst || typeof ctReady !== 'function' || !ctReady() || !CV_UT[ut]) return null;
  const k = inst.toUpperCase() + '|' + ut, X = RD.C[k] || (RD.C[k] = {}), now = Date.now();
  if (!X.busy && !document.hidden && !(X.at && now - X.at < (X.err ? 3e4 : curPage === 'home' && !CV.c && !OR.c && !RD.c ? 3e5 : 6e4))) {
    X.busy = true;
    (async () => {
      const c = await rdConn(), sym = await cvSymbol(c, inst); if (!sym) throw new Error('instrument inconnu');
      X.B = await cvFetch(c, sym, ut, Date.now() + 6e4, 300); X.bt = Date.now(); X.err = false;
    })().catch(() => { X.err = true; }).finally(() => { X.busy = false; X.at = Date.now(); rdIdle(2e4); rdDone(); });
  }
  return rdOk(X) ? X.B : null;
}
function rdDone() {
  RD.v++; clearTimeout(RD.dT);
  RD.dT = setTimeout(() => { egDraw(); wtTick(); if (curPage === 'home' && dataLoaded && !hmTyping()) { idRefresh(); return; } jFresh(); if (dataLoaded && curPage === 'prepare') { renderBridge(); if (fpJudge()) updatePrepareStatus(); else { fxSync('t'); cfSync(); } } else if (dataLoaded && daList().length) { if (curPage === 'home' && daTodo().length) renderHome(); else if (curPage === 'journal' && $('jStatus').value === 'skip') renderTrades(); } }, 120);
}
const rdDraws = inst => { if (!CV.drAll) { if (db && Date.now() - (CV.drErr || 0) > 5000) cvDrLoad().then(rdDone); return null; } const u = String(inst || '').trim().toUpperCase(), k = Object.keys(CV.drAll).find(x => x.toUpperCase() === u); return k ? CV.drAll[k].filter(d => d.st !== 'r') : []; }; /* un brouillon rangé ne compte plus nulle part */

const rdNum = (v, ref) => { const d = ref > 500 ? 0 : ref > 20 ? 2 : 5; return Number(v).toLocaleString('fr-FR', { maximumFractionDigits: v < 10 && ref > 500 ? 1 : d }); };
const rdPts = (v, ref) => `${rdNum(v, ref)} pt${v >= 2 ? 's' : ''}`;
const rdAgo = t => { const m = Math.max(1, Math.round((Date.now() - t) / 6e4)); return m < 60 ? `il y a ${m} min` : m < 48 * 60 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };

/* ---------- autour de ton entrée ---------- */
const RD_RANK = CV_UTS, RD_BIG = ['W1', 'D1', '4H', 'H3']; /* la fiche ne connaît que six UT : un trait 4H y compte comme H3, M10 comme M15, M2 comme M5 (`utNear`) */
const rdTol = x => x.zone ? lnTol({ ...x, tol: 0 }) : lnTol(x); /* « près » d'une zone : comme près d'une ligne, compté depuis son bord */
function rdRead(inst, dir, E, S, ofE = 'de ton entrée') {
  const L = [], all = rdDraws(inst), out = { L, F: { el: [] }, why: {}, ready: !!all, bars: true, all: all || [] };
  if (!all || !Number.isFinite(E)) return out;
  const now = Date.now(), R = Number.isFinite(S) ? Math.abs(E - S) : 0;
  for (const d of all) {
    const e = cvReads(d, inst).map(x => ({ x, p: lnAt(x, now, inst) })).filter(x => Number.isFinite(x.p)).sort((a, b) => Math.abs(a.p - E) - Math.abs(b.p - E))[0]; if (!e) continue;
    const dist = cvIsBox(d) ? bxGap(d, E) : Math.abs(e.p - E); if (dist > Math.max(3 * rdTol(e.x), .25 * R)) continue; /* zone : 0 dedans, sinon jusqu'à son bord */
    const ut = CV_UT[d.ut] ? d.ut : 'H1', B = rdBars(inst, ut), ev = B ? lnEvents(e.x, B, cvPer(ut), inst) : null; if (!B) out.bars = false;
    const n = ev ? ev.n : NaN, brk = ev && ev.brk, bk = brk && B.length - 1 - brk.i <= 15 && (!dir || brk.dir === dir) ? brk : null;
    const k = d.type === 'chan' ? 'canal' : d.type === 'tri' ? 'tri' : lnOblique(d) ? 'obl' : n >= 2 ? 'sr' : 'hz';
    if (['sr', 'hz', 'obl'].includes(k) && L.some(q => q.k === k && q.ut === ut && Math.abs(q.p - e.p) <= lnTol(e.x))) continue; /* deux traits au même endroit ne font pas deux preuves */
    L.push({ k, d, e: e.x, p: e.p, dist, ut, n, ev, brk, bk, next: ev && !brk ? (ev.armed ? n + 1 : n) : 0 });
  }
  L.sort((a, b) => RD_RANK.indexOf(a.ut) - RD_RANK.indexOf(b.ut) || a.dist - b.dist);
  const F = out.F, at = q => q.dist <= rdTol(q.e) ? (ofE === 'du prix' ? 'sous le prix actuel' : 'sur ton entrée') : `à ${rdPts(q.dist, E)} ${ofE}`, hit = q => !Number.isFinite(q.n) ? '' : q.n ? `, touché${q.n > 1 ? ` ${q.n} fois` : ' une fois'}` : ', jamais touché';
  const say = (k, q, t) => { if (!F.el.includes(k)) F.el.push(k); (out.why[k] = out.why[k] || []).push(t); };
  L.forEach(q => { q.t = `${q.e.nm ? (/haut/.test(q.e.nm) ? 'bord haut' : 'bord bas') : ''}${hit(q)}, ${at(q)}`.replace(/^, /, ''); say(q.k, q, `${q.ut}${q.e.nm ? ' · ' + (/haut/.test(q.e.nm) ? 'bord haut' : 'bord bas') : ''}${hit(q)}, ${at(q)}`); });
  /* ce que fait le prix sur la ligne la plus forte : numéro du passage, puis réaction */
  const m = L.find(q => q.ev); if (m) {
    const ev = m.ev, B = rdBars(inst, m.ut) || RD.C[inst.toUpperCase() + '|' + m.ut].B /* passées de date entre les deux lignes */, last = B[B.length - 1], tol = lnTol(m.e), br = ev.ev.filter(x => x.k === 'break'), b1 = br[br.length - 1], b0 = br[br.length - 2], old = x => B.length - 1 - x.i, up = d => d > 0 ? 'vers le haut' : 'vers le bas', tc = ev.ev.filter(x => x.k === 'touch').pop();
    /* après une cassure, on compte les retours, comme sur le graphique */
    const n = Math.max(1, ev.brk ? ev.nR + (ev.armed ? 1 : 0) : m.next || 1); F.ps = String(Math.min(4, n)); out.pn = { ut: m.ut, n: F.ps }; out.why.ps = [ev.brk ? `Ligne ${m.ut} cassée ${rdAgo(ev.brk.t)}, ${ev.nR ? `${ev.nR} retour${ev.nR > 1 ? 's' : ''} depuis` : 'pas revue depuis'}` : n === 1 ? `Jamais touchée avant, ta ligne ${m.ut}` : `Déjà ${n - 1} passage${n > 2 ? 's' : ''} sur ta ligne ${m.ut}`];
    if (b1 && old(b1) <= 15) {
      const f = b0 && b0.dir !== b1.dir && b1.i - b0.i <= 4, back = Math.abs(last.c - m.p) <= 3 * tol && old(b1) >= 1;
      if (f) { F.re = 'faux'; out.why.re = [`Cassée ${up(b0.dir)}, puis revenue ${rdAgo(b1.t)}`]; } else { F.re = back ? 'ret' : 'cas'; out.why.re = [`Cassée ${up(b1.dir)} ${rdAgo(b1.t)}${back ? ', le prix y revient' : ''}`]; }
      if (dir && b1.dir !== dir) { out.against = `Ta ligne ${m.ut} vient de céder ${up(b1.dir)}, et tu ${dir > 0 ? 'achètes' : 'vends'}.`; delete F.re; delete out.why.re; } /* cassée contre toi : jamais proposée comme un argument */
    } else if (tc && old(tc) <= 3 && Math.abs(last.c - m.p) > 1.5 * tol) { F.re = 'rej'; out.why.re = [`Le prix a rebondi dessus ${rdAgo(tc.t)}`]; } else { F.re = 'att'; out.why.re = ['Pas encore de réaction']; }
  }
  const sr = L.filter(q => q.k === 'sr');
  if (sr.length) { F.srN = Math.min(5, sr.length); F.srU = sr.slice(1, 5).map(q => utNear(q.ut)); }
  if (L.length) { F.ut = utNear(L[0].ut); if (out.bars) F.w = RD_BIG.includes(F.ut) && L.some(q => RD_BIG.includes(q.ut) && q.n >= 2) ? 'dec' : 'sec'; }
  fxMove(F); return out;
}
/* faits de prix vérifiables quand tu les coches : plus haut / plus bas d'hier et de la semaine passée, prix rond (jamais proposés d'office) */
function rdCheck(k, inst, E, S) {
  if (!Number.isFinite(E)) return null; const R = Number.isFinite(S) ? Math.abs(E - S) : 0; let L = [];
  if (k === 'psy') { const st = lnNice(E * .004), v = Math.round(E / st) * st; L = [[`${rdNum(v, v)}`, v]]; if (Math.abs(v - E) <= Math.max(.06 * st, .15 * R)) return { ok: 1, t: rdNum(v, v) }; }
  else { [['D1', 'hier'], ['W1', 'la semaine passée']].forEach(([u, w]) => { const B = rdBars(inst, u), b = B && B.filter(x => x.t + cvPer(u) <= Date.now()).pop(); if (b) L.push([`plus haut de ${w}`.replace('de hier', 'd’hier'), b.h], [`plus bas de ${w}`.replace('de hier', 'd’hier'), b.l]); }); }
  if (!L.length) return null; const [n, v] = L.sort((a, b) => Math.abs(a[1] - E) - Math.abs(b[1] - E))[0], d = Math.abs(v - E), near = k !== 'psy' && d <= Math.max(E * 9e-4, .25 * R);
  return near ? { ok: 1, t: n } : { ok: 0, t: `${k === 'psy' ? 'le prix rond le plus proche est ' + n : `le plus proche est le ${n} (${rdNum(v, v)})`}, à ${rdPts(d, E)}` };
}
/* la tendance qui compte : la plus grande UT utile à ton mode, telle que tu l'as lue à l'étape Marché */
function rdTrend(mode, uts, dir) {
  if (!dir) return null; const pri = UT_PRIO[mode] || [], ord = [...pri, ...UTS.map(([k]) => k).filter(k => !pri.includes(k))];
  const ut = ord.find(k => ['up', 'down', 'range'].includes(((uts || {})[k] || {}).trend)); if (!ut) return null;
  const t = uts[ut].trend; return { ut, t, v: t === 'range' ? 'range' : (t === 'up') === (dir > 0) ? 'with' : 'against' };
}

/* ---------- le vrai graphique, en petit : bougies grises (décor), tes lignes jaunes, tes trois prix en couleur ---------- */
function rdChart(o) {
  const all = rdBars(o.inst, o.ut), W = 360, H = o.h || 172, AX = 64, N = 58, P = cvPer(o.ut); if (!all || all.length < 10) return '';
  const B = all.slice(-N), last = B[B.length - 1], FW = 9, bw = (W - AX) / (B.length + FW), lv = [['e', o.E], ['s', o.S], ['t', o.T]].filter(x => Number.isFinite(x[1]));
  let lo = Math.min(...B.map(b => b.l)), hi = Math.max(...B.map(b => b.h)); const span = hi - lo || 1;
  lv.forEach(([, v]) => { if (v > lo - 1.2 * span && v < hi + 1.2 * span) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }); /* un niveau très loin n'écrase pas les bougies */
  const pad = (hi - lo) * .07 || 1; lo -= pad; hi += pad;
  const f = v => v.toFixed(1), X = i => (i + .5) * bw, Y = v => H - 6 - (v - lo) / (hi - lo) * (H - 12), inn = v => v >= lo && v <= hi;
  let g = '';
  if (inn(o.E)) [['s', o.S], ['t', o.T]].forEach(([k, v]) => { if (Number.isFinite(v)) { const a = Y(o.E), b = Math.max(0, Math.min(H, Y(v))); g += `<rect class="z${k}" x="${f(B.length * bw)}" width="${f(FW * bw)}" y="${f(Math.min(a, b))}" height="${f(Math.abs(a - b))}"/>`; } });
  g += B.map((b, i) => `<path class="${b.c >= b.o ? 'u' : 'd'}" d="M${f(X(i))} ${f(Y(b.h))}V${f(Y(b.l))}"/><rect class="${b.c >= b.o ? 'u' : 'd'}" x="${f(X(i) - bw * .34)}" width="${f(bw * .68)}" y="${f(Y(Math.max(b.o, b.c)))}" height="${f(Math.max(1, Math.abs(Y(b.o) - Y(b.c))))}"/>`).join('');
  const near = new Set((o.L || []).map(q => q.d.id)), t = i => i < B.length ? B[i].t + P / 2 : last.t + (i - B.length + 1.5) * P;
  (o.all || []).filter(d => near.has(d.id) || (d.st === 'b' ? d.ut === o.ut : d.st !== 'a')).forEach(d => cvEdges(d, o.inst).forEach(e => { let p = '', on = false; for (let i = 0; i < B.length + FW; i++) { const v = lnAt(e, t(i), o.inst); if (!Number.isFinite(v)) { on = false; continue; } p += `${on ? 'L' : 'M'}${f(X(i))} ${f(Y(v))}`; on = true; } if (p) g += `<path class="ln${near.has(d.id) ? ' on' : ''}" d="${p}"/>`; }));
  /* passages numérotés de la ligne la plus forte, visibles seulement si elle a été tracée sur cette UT */
  const q = (o.L || []).find(x => x.ev && x.ut === o.ut);
  if (q) q.ev.ev.filter(e => e.k === 'touch' && !e.after && e.t >= B[0].t).slice(-5).forEach(e => { const i = B.findIndex(b => b.t === e.t); if (i >= 0) { const y = Y(e.p) + (q.ev.side < 0 ? -12 : 12); g += `<circle class="n" cx="${f(X(i))}" cy="${f(y)}" r="7.500"/><text class="n" x="${f(X(i))}" y="${f(y + 3.6)}">${e.n}</text>`; } });
  const tags = lv.map(([k, v]) => ({ k, v, y: Math.max(11, Math.min(H - 11, Y(v))), out: !inn(v) })).sort((a, b) => a.y - b.y); for (let i = 1; i < tags.length; i++) tags[i].y = Math.max(tags[i].y, tags[i - 1].y + 21);
  const ov = tags.length ? tags[tags.length - 1].y - (H - 11) : 0; if (ov > 0) tags.forEach(x => { x.y -= ov; });
  g += lv.filter(([, v]) => inn(v)).map(([k, v]) => `<path class="l${k}" d="M0 ${f(Y(v))}H${W - AX}"/>`).join('');
  g += inn(last.c) ? `<circle class="px" cx="${f(X(B.length - 1))}" cy="${f(Y(last.c))}" r="3.500"/>` : '';
  g += tags.map(x => `<rect class="t${x.k}" x="${W - AX + 3}" y="${f(x.y - 10)}" width="${AX - 3}" height="19" rx="6"/><text class="tg" x="${W - AX / 2 + 1.5}" y="${f(x.y + 4)}">${rdNum(x.v, x.v)}</text>`).join('');
  return `<button type="button" class="rd-c" data-rd-open="${esc(o.inst)}|${o.ut}|${lv.map(x => x[1]).join(',')}" aria-label="Ouvrir le graphique ${esc(o.inst)} en ${o.ut}"><svg viewBox="0 0 ${W} ${H}">${g}</svg><i>${esc(o.inst)} ${o.ut}</i></button>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rd-open]'); if (!b) return;
  const [inst, ut, V] = b.dataset.rdOpen.split('|'); if (typeof ordVib === 'function') ordVib(8);
  if (V) OR.posFit = { inst: inst.toUpperCase(), v: V.split(',').map(Number) };
  chartOpen(); cvSet(inst, ut || CV.ut); CV.off = 0; CV.ym = null; cvDirty();
});

/* ---------- depuis ton analyse : le scénario vit-il encore ? ---------- */
function rdSince(a) {
  const dir = sgn(a.aOppDir), t0 = toTs(a.lvAt || a.updated || a.created), age = Date.now() - t0, ut = age < 20 * 36e5 ? 'M5' : age < 3 * 864e5 ? 'M15' : age < 11 * 864e5 ? 'H1' : 'H3', B = rdBars(a.aInstrument, ut);
  if (!B) return null;
  const px = B[B.length - 1].c, N = B.filter(b => b.t >= t0), P = cvPer(ut), r = { px, st: '' };
  if (N.length) { r.hi = Math.max(...N.map(b => b.h)); r.lo = Math.min(...N.map(b => b.l)); }
  /* un niveau posé sur une ligne se compare à la ligne, pas au prix écrit ce jour-là */
  const at = (k, ln) => { const v = num(a[k]); let g = null; try { const o = JSON.parse(a[ln] || ''); if (String(o.v) === String(a[k])) g = lkShift(o.geo, o); } catch { } return t => { const x = g ? lnAt(g, t, a.aInstrument) : NaN; return Number.isFinite(x) ? x : v; }; };
  const fE = at('aOppEntry', 'aLnE'), fS = at('aOppStop', 'aLnS'), fT = at('aOppTarget', 'aLnT'), now = Date.now();
  Object.assign(r, { E: fE(now), S: fS(now), T: fT(now) }); if (a.aNextKind !== 'opp' || !dir || !Number.isFinite(r.E) || !Number.isFinite(r.S)) return r;
  const first = (f, side) => N.find(b => { const v = f(b.t + P / 2); return Number.isFinite(v) && (side > 0 ? b.h >= v : b.l <= v); }), iS = first(fS, -dir), iT = Number.isFinite(r.T) ? first(fT, dir) : null;
  const iE = N.find(b => { const v = fE(b.t + P / 2); return b.l <= v && b.h >= v; });
  const R = Math.abs(r.E - r.S); r.r = dir * (px - r.E) / R; r.d = Math.abs(px - r.E);
  if (iS && (!iT || iS.t <= iT.t)) { r.st = 'dead'; r.at = iS.t; } else if (iT) { r.st = 'done'; r.at = iT.t; r.in = !!iE && iE.t <= iT.t; } else if (iE) { r.st = 'in'; r.at = iE.t; } else r.st = 'wait';
  return r;
}
