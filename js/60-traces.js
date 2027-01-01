/* ==========================================================================
   60. TES TRACÉS D'UN APPAREIL À L'AUTRE (25/12, sa demande : tracer sur le téléphone, continuer sur une tablette, revenir)
   Un fichier, dans les deux sens. Dans les deux versions de l'appli.
   · ENVOYER : tes traits par instrument, tes couleurs d'UT et les BOUGIES (neuf UT). La tablette n'a donc pas besoin de cTrader.
   · RECEVOIR : trait par trait, le changement le plus récent gagne (heures gardées à côté des traits : 23, `cvDrMark`). Nouveau, changé, effacé : montré avant, annulable après.
     Un trait qui porte un ordre ou une position ne bouge JAMAIS par un fichier. Reçu deux fois = rien de plus.
   · SANS cTRADER : le graphique s'ouvre sur les bougies du fichier (`CV.xf` = leur heure). On trace pareil ; « Envoyer » remplace « Ordre ».
   Le fichier est en .txt : Android refuse de partager un .json. Il ne contient ni trade, ni clé, ni compte.
   ========================================================================== */
const XT = { st: '', k: '', L: [], on: {}, F: null, P: null, U: null, prep: null, err: '', idx: { L: {} }, C: {}, mem: {} };
const XT_APP = 'trading-traces', XT_N = { W1: 700, D1: 4500, '4H': 10500, H1: 40000, M15: 6000, M10: 4500, M5: 6000, M2: 3000 }, XT_PG = 1500, XT_T = ['h', 'seg', 'chan', 'tri', 'arr', 'txt', 'box'];
const xtUp = v => String(v || '').trim().toUpperCase(), xtN = (n, a, b) => `${n} ${n > 1 ? b || a + 's' : a}`;
const xtCan = o => Array.isArray(o) ? o.map(xtCan) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map(k => [k, xtCan(o[k])])) : o, xtJ = d => JSON.stringify(xtCan(d));
const xtTs = (d, up) => Number((up || {})[d.id]) || toTs(d.at) || 0;

/* ---------- 1. lire un fichier, sans jamais lui faire confiance ---------- */
function xtPt(p) { return p && Number.isFinite(Number(p.t)) && Number.isFinite(Number(p.p)) ? { ...Object.fromEntries(Object.entries(p).filter(([k, v]) => /^\w{1,8}$/.test(k) && (typeof v === 'boolean' || Number.isFinite(v)))), t: Number(p.t), p: Number(p.p) } : null; }
function xtTrait(d) {
  if (!d || typeof d !== 'object' || !/^[\w-]{1,40}$/.test(String(d.id || '')) || !XT_T.includes(d.type) || !CV_UT[d.ut]) return null; const o = {};
  for (const [k, v] of Object.entries(d)) {
    if (!/^\w{1,10}$/.test(k)) continue;
    if (['a', 'b', 'c', 'd'].includes(k)) { const p = xtPt(v); if (!p) return null; o[k] = p; }
    else if (k === 'nt' || k === 'nt1') { const n = ntOne(v); if (n && (k === 'nt' ? !ntFree(d) : cvIsZone(d))) o[k] = n; }
    else if (k === 's') { if (d.type === 'txt') o.s = ntClean(v); }
    else if (k === 'st') { if (['a', 'b', 'r'].includes(v)) o.st = v; }
    else if (k === 'col') { if (/^#[0-9a-f]{6}$/i.test(v)) o.col = v; }
    else if (typeof v === 'boolean' || Number.isFinite(v) || (typeof v === 'string' && v.length <= 40 && !/[<>"'&]/.test(v))) o[k] = v;
  }
  if (!o.a || (o.type !== 'h' && o.type !== 'txt' && !o.b) || (o.type === 'txt' && !o.s) || (o.type === 'tri' && (!o.c || !o.d)) || (o.type === 'chan' && !Number.isFinite(o.dp))) return null; if (o.w !== undefined) o.w = Math.max(1, Math.min(CV_WMAX, Math.round(Number(o.w)) || 2)); return o;
}
const xtSty = s => { const o = {}; for (const [u, x] of Object.entries(s || {})) { if (!CV_UT[u] || !x) continue; const y = {}; if (/^#[0-9a-f]{6}$/i.test(x.col || '')) y.col = x.col; if (Number.isFinite(x.w)) y.w = Math.max(1, Math.min(CV_WMAX, Math.round(x.w))); if (typeof x.dash === 'boolean' || x.dash === 'p') y.dash = x.dash; if (typeof x.fill === 'boolean') y.fill = x.fill; if (Object.keys(y).length) o[u] = y; } return o; };
function xtRead(txt) {
  let j; try { j = JSON.parse(String(txt).replace(/^\ufeff/, '')); } catch { throw new Error('Ce n’est pas un fichier de tracés.'); }
  const full = j && j.app !== XT_APP && j.drawings && Array.isArray(j.trades); if (!j || (j.app !== XT_APP && !full)) throw new Error('Ce n’est pas un fichier de tracés.'); if (Number(j.v) > 1 && !full) throw new Error('Ce fichier vient d’une version plus récente. Mets cette appli à jour, puis réessaie.');
  const M = full ? j.drawMeta || {} : j, F = { at: toTs(full ? j.exported : j.at) || 0, full, dr: {}, up: {}, del: {}, sty: xtSty(full ? (j.settings || {}).utSty : j.sty), bars: {}, bad: 0, n: 0 };
  for (const [i, L] of Object.entries((full ? j.drawings : j.dr) || {})) { const k = String(i).trim(); if (!/^[^<>"'&]{1,24}$/.test(k) || !Array.isArray(L)) continue; F.dr[k] = L.map(d => { const o = xtTrait(d); if (!o) F.bad++; return o; }).filter(Boolean); F.n += F.dr[k].length; }
  for (const L of Object.values(F.dr)) for (const d of L) { const u = Number((M.up || {})[d.id]); if (u > 0) F.up[d.id] = u; }
  for (const [id, x] of Object.entries(M.del || {})) if (/^[\w-]{1,40}$/.test(id) && Array.isArray(x) && Number(x[0]) > 0) F.del[id] = [Number(x[0]), String(x[1] || '')];
  for (const [i, b] of Object.entries((!full && j.bars) || {})) {
    if (!/^[^<>"'&]{1,24}$/.test(i) || !b || !b.ut) continue; const o = { at: Number(b.at) || F.at, sym: { digits: Math.max(0, Math.min(5, Number((b.sym || {}).digits) || 0)), tz: /^[\w/+-]{1,40}$/.test((b.sym || {}).tz || '') ? b.sym.tz : 'UTC', sched: Array.isArray((b.sym || {}).sched) ? b.sym.sched.filter(x => Array.isArray(x) && x.every(Number.isFinite)).map(x => [x[0], x[1]]) : null }, off: b.off && typeof b.off === 'object' ? Object.fromEntries(['iv', 'cov', 'covD', 'hol'].map(k => [k, (Array.isArray(b.off[k]) ? b.off[k] : []).filter(x => Array.isArray(x) && x.every(Number.isFinite))])) : {}, ut: {} };
    if (o.sym.sched && !o.sym.sched.length) o.sym.sched = null;
    for (const [u, B] of Object.entries(b.ut)) if (CV_UT[u] && Array.isArray(B)) { const G = B.filter(x => Array.isArray(x) && x.length >= 5 && x.every(Number.isFinite)); if (G.length > 1) o.ut[u] = G; }
    if (Object.keys(o.ut).length) F.bars[i] = o;
  }
  return F;
}

/* ---------- 2. se mettre d'accord, trait par trait ---------- */
/* here = { byInst, up, del } de cet appareil ; bound = traits dont dépend un ordre ou une position ici */
function xtPlan(F, here, bound = new Set(), names = []) {
  const by = here.byInst || {}, P = { I: [], add: 0, mod: 0, del: 0, bound: 0, newer: 0, gone: 0, same: 0 }, at = new Map(); for (const [k, L] of Object.entries(by)) for (const d of L || []) if (d) at.set(d.id, [d, k]);
  const row = k => { const key = Object.keys(by).find(x => xtUp(x) === xtUp(k)) || names.find(x => xtUp(x) === xtUp(k)) || k; let r = P.I.find(x => x.key === key); if (!r) P.I.push(r = { key, src: k, add: [], mod: [], del: [], n: 0 }); return r; }, inF = new Set(Object.values(F.dr).flat().map(d => d.id));
  for (const [i, L] of Object.entries(F.dr)) {
    const r = row(i), sh = new Set((by[r.key] || []).map(btShape)); r.n = L.length;
    for (const d of L) {
      const u = xtTs(d, F.up), h = at.get(d.id);
      if (!h) { const x = (here.del || {})[d.id]; if (x && x[0] >= u) { P.gone++; continue; } if (sh.has(btShape(d))) { P.same++; continue; } sh.add(btShape(d)); r.add.push(d); continue; }
      if (xtJ(h[0]) === xtJ(d)) { P.same++; continue; } if (u <= xtTs(h[0], here.up)) { P.newer++; continue; } if (bound.has(d.id)) { P.bound++; continue; } r.mod.push(d);
    }
  }
  for (const [id, [t]] of Object.entries(F.del)) { const h = at.get(id); if (!h || inF.has(id) || t <= xtTs(h[0], here.up)) continue; if (bound.has(id)) { P.bound++; continue; } row(h[1]).del.push(h[0]); }
  P.I = P.I.filter(r => { P.add += r.add.length; P.mod += r.mod.length; P.del += r.del.length; return r.add.length || r.mod.length || r.del.length; }).sort((x, y) => y.add.length + y.mod.length + y.del.length - x.add.length - x.mod.length - x.del.length); return P;
}
/* le résultat, sans rien écrire : on = instruments cochés */
function xtMerge(P, F, here, on) {
  const by = btCopy(here.byInst || {}), up = { ...(here.up || {}) }, del = { ...(here.del || {}) };
  for (const r of P.I) {
    if (!on[r.key]) continue; const M = new Map(r.mod.map(d => [d.id, d])), X = new Set(r.del.map(d => d.id));
    for (const k of Object.keys(by)) by[k] = (by[k] || []).filter(d => d && !X.has(d.id)).map(d => M.has(d.id) ? btCopy(M.get(d.id)) : d);
    by[r.key] = [...(by[r.key] || []), ...btCopy(r.add)]; [...r.add, ...r.mod].forEach(d => { up[d.id] = xtTs(d, F.up); delete del[d.id]; }); r.del.forEach(d => { delete up[d.id]; del[d.id] = [F.del[d.id][0], r.key]; });
  }
  for (const k of Object.keys(by)) if (!by[k].length) delete by[k]; return { byInst: by, up, del };
}
/* traits dont dépend quelque chose de vrai : entrée armée ou en réserve, stop ou objectif qui suit une ligne. cTrader injoignable = dans le doute, tous ceux d'un ordre récent */
async function xtBound() {
  const S = new Set(), add = k => { if (k && k.did) S.add(String(k.did).split('#')[0]); }, fol = f => { if (f) { add(f.sl); add(f.tp); } }; if (!CT) return S;
  for (const s of Object.values(CT.orLines || {})) if (lnActive(s)) { add(s); fol(s.lk); } if (OT) { add(OT.ln); fol(OT.lk); }
  for (const r of rsAll()) if (r.st === 'res') { if (r.ln) { add(r.ln); fol(r.ln.lk); } fol(r.lk); fol(r.fol); } /* en réserve : elle s'armera seule, au prix de SA ligne (29/12) */
  const R = Object.values(CT.orSent || {}).filter(s => s && s.fol); if (!R.length) return S; let ok = false;
  try { await Promise.race([ordC().then(() => ordReconcile()), new Promise((y, n) => setTimeout(() => n(new Error('lent')), 8000))]); ok = !!OR.c; } catch { }
  if (ok) for (const o of [...Object.values(OR.pos), ...Object.values(OR.ord)]) { const f = folOf(o); if (f) fol(f.f); } else R.filter(s => Date.now() - toTs(s.at) < 30 * 864e5).forEach(s => fol(s.fol)); return S;
}

/* ---------- 3. les bougies qui partent avec ---------- */
async function xtBars(inst, tick) {
  const mk = CT.acc + '|' + inst, m = XT.mem[mk]; if (m && Date.now() - m.at < 6e5) { tick(CV_UTS.length); return m; } /* renvoyé dans les 10 min : rien à redemander */
  const c = await rdConn(), sym = await cvSymbol(c, inst); if (!sym) throw new Error(`${inst} inconnu chez ton courtier`); const o = { at: Date.now(), sym: { digits: sym.digits, sched: sym.sched, tz: sym.tz }, off: {}, ut: {} };
  /* page après page, comme le graphique qu'on fait défiler (25/12, sa question : « pourquoi aussi peu d'historique ? », 4H s'arrêtait au 14 juillet). H3 = les H1 déjà là, regroupées */
  const pack = B => B.map(b => [Math.round(b.t / 6e4), +b.o.toFixed(5), +b.h.toFixed(5), +b.l.toFixed(5), +b.c.toFixed(5)]), H = {};
  for (const u of CV_UTS.filter(x => x !== 'H3')) {
    let A = [], n = Math.min(XT_PG, XT_N[u]), part = 0; const f = n / XT_N[u];
    for (let g = 0; g < 60 && A.length < XT_N[u]; g++) {
      let old = []; for (const m of n > 300 ? [n, 300] : [n]) { try { const to = A.length ? A[0].t - 1 : Date.now() + 6e4; old = (await cvFetch(c, sym, u, to, m)).filter(b => b.t <= to); } catch (e) { if (e.lost || !e.code) throw e; old = []; } if (old.length) { n = m; break; } }
      if (!old.length) break; A = old.concat(A); const q = Math.min(f, 1 - part); part += q; tick(q);
    }
    H[u] = A; if (A.length > 1) o.ut[u] = pack(A); tick(1 - part);
  }
  const h3 = cvAgg(H.H1, cvPer('H3')); if (h3.length > 2) o.ut.H3 = pack(h3.slice(1)); tick(1); /* la première tranche peut être incomplète */
  if (!Object.keys(o.ut).length) throw new Error(`pas de bougies pour ${inst}`); const r = fmRec(sym.id); o.off = { iv: r.iv || [], cov: r.cov || [], covD: r.covD || [], hol: r.hol || [] }; XT.mem = { ...XT.mem, [mk]: o }; return o;
}
async function xtPrep(L) {
  const me = XT.prep = { n: 0, N: L.length * CV_UTS.length, B: {}, err: '', done: false };
  try { if (ctReady()) for (const i of L) { me.B[i] = await xtBars(i, (q = 1) => { if (!document.querySelector('.xt-sh')) throw new Error('feuille fermée'); me.n += q; if (XT.prep === me) xtTick(); }); } else for (const i of L) { const f = await xtFile(i); if (f) me.B[i] = f; } }
  catch (e) { me.err = e.message || 'cTrader ne répond pas'; }
  finally { if (ctReady()) rdIdle(2e4); me.done = true; if (XT.prep === me) xtDraw(); }
}
function xtPack(L) {
  const by = CV.drAll || {}, ids = new Set(L.flatMap(i => (by[i] || []).map(d => d.id))), S = new Set(L.map(xtUp)), B = (XT.prep || {}).B || {};
  return { app: XT_APP, v: 1, at: new Date().toISOString(), dr: Object.fromEntries(L.map(i => [i, by[i] || []])), up: Object.fromEntries(Object.entries(CV.drUp || {}).filter(([id]) => ids.has(id))), del: Object.fromEntries(Object.entries(CV.drDel || {}).filter(([, x]) => S.has(xtUp(x[1])))), sty: settings.utSty || {}, bars: Object.fromEntries(L.filter(i => B[i]).map(i => [i, B[i]])) };
}

/* ---------- 4. le graphique sans cTrader ---------- */
const xtInsts = () => Object.keys(XT.idx.L || {});
async function xtInit() { try { XT.idx = (await dbGet('meta', 'xtf')) || { L: {} }; } catch { } $('xtRow').innerHTML = `<div class="sr"><span><b>Tes tracés sur un autre appareil</b><small>Un fichier, dans les deux sens. Tes trades n’y sont pas</small></span></div><div class="xt-2"><button type="button" class="hl-do" data-xt="out">${cvIc('up')}Envoyer</button><button type="button" class="hl-do" data-xt="in">${cvIc('down')}Recevoir</button></div>`; }
async function xtFile(inst) { const k = xtInsts().find(x => xtUp(x) === xtUp(inst)); if (!k) return null; if (!XT.C[k]) { try { XT.C[k] = ((await dbGet('meta', 'xtf-' + k)) || {}).f || null; } catch { return null; } } return XT.C[k]; }
const xtOf = inst => ctReady() ? null : XT.C[xtInsts().find(x => xtUp(x) === xtUp(inst))] || null;
const xtSym = inst => { const f = xtOf(inst); return f ? { ...f.sym, id: 'x:' + xtUp(inst), name: inst } : null; };
const xtOff = id => { const f = typeof id === 'string' && id.startsWith('x:') && xtOf(id.slice(2)); return f ? f.off : null; };
async function xtShow() {
  const inst = CV.inst, ut = CV.ut, f = await xtFile(inst); if (!CV.on || ctReady() || inst !== CV.inst || ut !== CV.ut) return; const B = f && f.ut[ut];
  if (!B) {
    CV.xf = 0; CV.bars = []; const has = xtInsts().length;
    cvMsg(f ? `Pas de bougies ${esc(ut)} dans le fichier.` : `${has ? `<b>${esc(inst)}</b> n’est pas dans ton fichier.` : 'Pas de bougies ici pour l’instant.'}<br><span class="xt-m">Reçois tes tracés depuis ton téléphone : les bougies viennent avec. Ou branche cTrader pour le direct.</span><button type="button" class="small-btn" data-xt="in">Recevoir mes tracés</button><button type="button" class="small-btn xt-g" data-cvset>Brancher cTrader</button>`); cvChrome(); return;
  }
  CV.sym = xtSym(inst); CV.bars = Object.assign(B.map(x => ({ t: x[0] * 6e4, o: x[1], h: x[2], l: x[3], c: x[4] })), { inst, ut }); CV.last = CV.bars[CV.bars.length - 1].c; CV.xf = f.at; CV.more = false; CV.endWhy = ''; CV.live = false; CV.err = ''; CV.fut = null; CV.pastC = null;
  await cvDrLoad(); cvMsg(''); cvChrome(); cvDrChrome(); cvDirty(); upPlace();
}
/* jusqu'à quand vont ces bougies : sous le dernier prix, à la place du compte à rebours (29/12, sa demande : la bulle au milieu passait sur la petite vue). Pas d'aujourd'hui = en orange. */
const xtToday = () => dayOf(CV.xf) === dayOf(Date.now());
function xtWhen() {
  const d = new Date(CV.xf), h = `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;
  return xtToday() ? h : dayOf(CV.xf) === dayOf(Date.now() - 864e5) ? 'hier ' + h.replace(' h ', 'h') : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
/* sous la main sans gêner (25/12, son retour : « ça gêne le switch des indices ») : UNE ligne repliée, en HAUT de la liste. Elle se déplie vers le haut : les instruments, eux, ne bougent jamais.
   Sans cTrader, « Envoyer » est déjà le gros bouton : il ne reste que « Recevoir ». */
const xtPop = () => { const o = !!CV.xtO, b = (k, ic, t) => `<button type="button" data-xt="${k}">${cvIc(ic)}${t}</button>`; if (!ctReady()) return `<div class="xt-pop">${b('in', 'down', 'Recevoir')}</div>`;
  return `<div class="xt-pop${o ? ' o' : ''}">${o ? b('out', 'up', 'Envoyer') + b('in', 'down', 'Recevoir') : ''}<button type="button" class="xt-f" data-xtf aria-expanded="${o}">Tes tracés${cvIc('chev')}</button></div>`; };

/* ---------- 5. les deux feuilles ---------- */
const xtIco = L => { const n = k => L.filter(d => d.type === k).length; return `<em class="bt-c">${[['chan', 'canal', 'canaux'], ['tri', 'triangle ou biseau', 'triangles ou biseaux'], ['seg', 'oblique'], ['h', 'horizontale'], ['box', 'zone'], ['arr', 'flèche'], ['txt', 'note']].filter(([k]) => n(k)).map(([k, a, b]) => `<u class="xt-k">${CV_ICO[k]}${xtN(n(k), a, b)}</u>`).join('')}</em>`; };
/* le dessin d'un instrument : le prix en gris, ce qui change en couleur, ce qui part en pointillé. Une bougie = un pas (pas de trou le week-end) */
function xtMini(inst, L, hot, gone, f, sty) {
  const All = [...L, ...gone].filter(d => !ntFree(d)), n = {}, W = 330, H = 96; All.filter(d => !hot || hot.has(d.id) || gone.includes(d)).forEach(d => { n[d.ut] = (n[d.ut] || 0) + 1; }); if (!All.length) return '';
  const u = Object.keys(n).sort((x, y) => n[y] - n[x])[0] || 'H1', B = f && (f.ut[u] || f.ut.D1 || f.ut.H1), E = All.map(d => [d, cvEdges(d, inst)]), pts = E.flatMap(([, x]) => x.flatMap(e => e.type === 'h' ? [] : [e.a.t, e.b.t]));
  const C = B ? B.slice(-160).map(x => [x[0] * 6e4, x[4]]) : null, now = Date.now(), T = C ? C.map(x => x[0]) : (a => Array.from({ length: 50 }, (_, k) => a + (Math.max(now, ...pts) - a) * k / 49))(Math.min(now - 5 * 864e5, ...pts)), N = T.length - 1, st = (T[N] - T[0]) / N;
  const ix = t => { if (t >= T[N]) return N + (t - T[N]) / st; if (t <= T[0]) return (t - T[0]) / st; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; } return a + (t - T[a]) / (T[b] - T[a]); }, X1 = N * 1.1;
  const seg = e => { if (e.type === 'h') { const a = e.t1 ? Math.max(0, ix(e.a.t)) : 0, b = e.t1 ? Math.min(X1, ix(e.t1)) : X1; return b > a ? [[a, e.a.p], [b, e.a.p]] : null; } const p = e.a.t <= e.b.t ? [e.a, e.b] : [e.b, e.a], A = ix(p[0].t), Z = ix(p[1].t), ext = Number(e.ext) || 0, a = Math.max(0, ext > 1 ? 0 : A), b = Math.min(X1, ext > 0 ? X1 : Z), at = i => p[0].p + (p[1].p - p[0].p) * (i - A) / ((Z - A) || 1); return b > a ? [[a, at(a)], [b, at(b)]] : null; };
  const S = E.flatMap(([d, x]) => x.map(e => [d, seg(e)])).filter(x => x[1]), LV = S.flatMap(x => x[1].map(q => q[1])), V = C ? C.map(x => x[1]) : LV; if (!V.length) return ''; let lo = Math.min(...V), hi = Math.max(...V); const h0 = hi - lo || Math.abs(hi) * .01 || 1; if (C) LV.forEach(v => { if (v > lo - h0 * .7 && v < hi + h0 * .7) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }); const pad = (hi - lo || h0) * .1; lo -= pad; hi += pad;
  const X = i => (i / X1 * W).toFixed(1), Y = p => (H - (p - lo) / (hi - lo) * H).toFixed(1), col = d => cvLabC({ ...d, col: d.col || ((sty || {})[d.ut] || {}).col }), ln = (q, cls, c) => `<path class="${cls}" d="M${X(q[0][0])} ${Y(q[0][1])}L${X(q[1][0])} ${Y(q[1][1])}"${c ? ` stroke="${c}"` : ''}/>`;
  const is = (d, k) => (gone.includes(d) ? 'gone' : hot && !hot.has(d.id) ? 'old' : 'hot') === k;
  return `<svg class="xt-map" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${C ? `<path class="px" d="M${C.map((x, i) => X(i) + ' ' + Y(x[1])).join('L')}"/>` : ''}${['old', 'gone', 'hot'].map(k => S.filter(([d]) => is(d, k)).map(([d, q]) => ln(q, k, k === 'hot' && col(d))).join('')).join('')}</svg>`;
}
function xtSheet(k) {
  if (document.querySelector('.nxs')) return false; Object.assign(XT, { k, st: 'load', on: {}, F: null, P: null, U: null, err: '', ns: false }); if (typeof CV !== 'undefined' && CV.instOpen) { CV.instOpen = false; cvChrome(); }
  const el = document.createElement('div'); el.className = 'nxs bt-sh xt-sh'; el.setAttribute('data-noswipe', ''); el.innerHTML = `<div class="nx-scrim" data-xt="x"></div><div class="nx-p" role="dialog" aria-modal="true" aria-label="${k === 'out' ? 'Envoyer tes tracés' : 'Recevoir tes tracés'}"></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); navPush({ ...(history.state || { page: curPage }), nx: 1 }); xtDraw(); return true;
}
async function xtOut() {
  if (!xtSheet('out')) return; await cvDrLoad(); const by = CV.drAll || {}; XT.L = Object.keys(by).filter(i => (by[i] || []).length).sort((a, b) => (xtUp(b) === xtUp(CV.inst)) - (xtUp(a) === xtUp(CV.inst)) || by[b].length - by[a].length);
  XT.L.forEach(i => { XT.on[i] = true; }); XT.st = !CV.drAll ? 'err' : XT.L.length || Object.keys(CV.drDel || {}).length ? 'out' : 'empty'; if (XT.st === 'err') XT.err = 'Tes traits ne se lisent pas pour l’instant. Ferme l’appli et rouvre-la'; if (XT.st === 'out' && !XT.L.length) XT.L = [...new Set(Object.values(CV.drDel).map(x => x[1]))].filter(Boolean).map(i => (XT.on[i] = true, i)); xtDraw(); if (XT.st === 'out') xtPrep(XT.L);
}
function xtPick() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.txt,.json,text/plain,application/json'; i.onchange = () => { const f = i.files[0]; if (f) xtIn(f); }; XT.inp = i; i.click(); }
async function xtIn(file) {
  document.querySelector('.nxs') && nxClose(); await new Promise(r => setTimeout(r, 80)); if (!xtSheet('in')) return;
  try {
    if (file.size > 6e7) throw new Error('Fichier trop lourd pour des tracés.'); XT.F = xtRead(await file.text()); XT.bd = await xtBound(); XT.P = xtPlan(XT.F, (await dbGet('meta', 'cvDraws')) || {}, XT.bd, cvInsts()); const P = XT.P, s = btSty(XT.F.sty); P.I.forEach(r => { XT.on[r.key] = true; });
    P.sty = s !== '[]' && s !== btSty(settings.utSty); P.styHere = btSty(settings.utSty) !== '[]'; XT.ns = P.sty && !P.styHere; P.fresh = !ctReady() && Object.entries(XT.F.bars).some(([i, b]) => !((XT.idx.L || {})[xtInsts().find(x => xtUp(x) === xtUp(i))] >= b.at)); XT.st = P.I.length || P.sty || P.fresh ? 'in' : 'same';
  } catch (e) { XT.st = 'err'; XT.err = e.message || 'Fichier illisible.'; }
  xtDraw();
}
function xtTick() { const p = XT.prep, b = document.querySelector('.xt-go'); if (!b || !p || p.done) return; const q = Math.round(100 * p.n / Math.max(1, p.N)); b.style.setProperty('--q', q + '%'); b.querySelector('b').textContent = `Je prépare les bougies, ${q} %`; }
function xtDraw() {
  const p = document.querySelector('.xt-sh .nx-p'); if (!p) return; const S = XT.st, by = CV.drAll || {}, head = t => `<div class="nx-h"><b>${t}</b><button type="button" class="or-x" data-xt="x" aria-label="Fermer">${cvIc('x')}</button></div>`, T = XT.k === 'out' ? 'Envoyer tes tracés' : 'Recevoir tes tracés', top = p.scrollTop;
  const row = (k, t, sub) => `<button type="button" class="bt-r${XT.on[k] ? ' on' : ''}" role="checkbox" aria-checked="${!!XT.on[k]}" data-xt="t" data-k="${esc(k)}"${S === 'busy' ? ' disabled' : ''}><i>${cvIc('ok')}</i><span><b>${t}</b>${sub}</span></button>`;
  if (S === 'load') { p.innerHTML = head(T) + `<p class="bt-w">${XT.k === 'out' ? 'Je rassemble tes tracés…' : 'Je lis le fichier…'}</p>`; return; }
  if (S === 'err') { p.innerHTML = head(T) + `<p>${esc(XT.err.replace(/\.$/, ''))}. Rien n’a changé ici.</p>${XT.k === 'in' ? '<button type="button" class="nx-go" data-xt="in">Choisir un autre fichier</button>' : ''}`; return; }
  if (S === 'empty') { p.innerHTML = head(T) + '<p>Tu n’as encore rien tracé sur cet appareil.</p><button type="button" class="nx-go" data-xt="x">Fermer</button>'; return; }
  if (S === 'same') { const P = XT.P; p.innerHTML = head('Tout est déjà ici') + `<p>Ce fichier n’apporte rien de nouveau.</p>${xtNotes(P)}<button type="button" class="nx-go" data-xt="x">Fermer</button>`; return; }
  if (S === 'out') {
    const q = XT.prep || {}, n = XT.L.filter(i => XT.on[i]), wait = !q.done;
    p.innerHTML = head(T) + `<p>Ouvre l’appli sur l’autre appareil, puis touche « Recevoir ». Tes trades ne partent pas.</p>${XT.L.map(i => row(i, esc(i), xtMini(i, by[i] || [], null, [], (q.B || {})[i]) + xtIco(by[i] || []))).join('')}
      ${q.err ? `<p class="bt-n">Bougies non jointes (${esc(q.err)}). L’autre appareil devra être branché à cTrader, ou les avoir déjà.</p>` : ''}
      <button type="button" class="nx-go xt-go${wait || !n.length ? ' off' : ''}" data-xt="send"${wait || !n.length ? ' disabled' : ''}><b>${!n.length ? 'Coche au moins un instrument' : wait ? 'Je prépare les bougies' : 'Envoyer'}</b></button><button type="button" class="st-lo" data-xt="save"${wait || !n.length ? ' disabled' : ''}>Garder le fichier sur cet appareil</button>`; p.scrollTop = top; if (wait) xtTick(); return;
  }
  const P = XT.P;
  if (S === 'done') {
    const U = XT.U, L = [U.add && xtN(U.add, 'nouveau tracé', 'nouveaux tracés'), U.mod && xtN(U.mod, 'tracé changé', 'tracés changés'), U.del && xtN(U.del, 'tracé effacé', 'tracés effacés'), U.sty && 'Tes couleurs d’UT', U.bars && !U.add && !U.mod && !U.del && 'Bougies mises à jour'].filter(Boolean);
    p.innerHTML = head('C’est reçu') + `<ul class="bt-ok">${L.map(x => `<li>${cvIc('ok')}${x}</li>`).join('')}</ul>${U.miss.length ? `<p class="bt-n">${esc(U.miss.join(', '))} : pour voir ces tracés, mets cet instrument parmi les six premiers de Réglages, Instruments.</p>` : ''}<button type="button" class="nx-go" data-xt="see">Voir le graphique</button>${U.add || U.mod || U.del || U.sty ? '<button type="button" class="st-lo" data-xt="undo">Annuler</button>' : ''}`; return;
  }
  const any = P.I.some(r => XT.on[r.key]) || XT.ns || P.fresh, chip = (n, ic, t) => n ? `<u class="xt-k">${ic}${n} ${t}${n > 1 && !/s$/.test(t) ? (/eau$/.test(t) ? 'x' : 's') : ''}</u>` : '';
  p.innerHTML = head(T) + `<p>${XT.F.full ? 'Sauvegarde complète : je n’en prends que les tracés. ' : ''}Fichier d${XT.F.at ? enWhen(XT.F.at).replace(/^aujourd/, '’aujourd').replace(/^hier/, '’hier').replace(/^(?!’)/, 'u ') : '’une date inconnue'}.</p>
    ${P.I.map(r => { const now = by[r.key] || [], X = new Set([...r.mod, ...r.del].map(d => d.id)), L = [...now.filter(d => !X.has(d.id)), ...r.add, ...r.mod]; return row(r.key, esc(r.key), xtMini(r.key, L, new Set([...r.add, ...r.mod].map(d => d.id)), r.del, XT.F.bars[r.src], XT.ns && XT.F.sty) + `<em class="bt-c">${chip(r.add.length, '<s>+</s>', 'nouveau')}${chip(r.mod.length, '<s>~</s>', 'changé')}${chip(r.del.length, '<s>−</s>', 'effacé')}</em>`); }).join('')}
    ${P.sty ? `<button type="button" class="bt-r${XT.ns ? ' on' : ''}" role="checkbox" aria-checked="${XT.ns}" data-xt="s"><i>${cvIc('ok')}</i><span><b>Tes couleurs d’UT</b><em class="bt-c">${CV_UTS.filter(u => XT.F.sty[u]).map(u => btLine(u, XT.F.sty[u])).join('')}</em>${P.styHere ? '<small>Elles remplaceraient celles réglées ici.</small>' : ''}</span></button>` : ''}
    ${!P.I.length && P.fresh ? '<p class="bt-n xt-q">Tes tracés sont déjà ici. Les bougies, elles, sont plus récentes.</p>' : ''}${xtNotes(P)}${XT.err ? `<p class="bt-n bad">${esc(XT.err)}</p>` : ''}
    <button type="button" class="nx-go${any ? '' : ' off'}" data-xt="go"${any && S !== 'busy' ? '' : ' disabled'}>${S === 'busy' ? 'Un instant…' : any ? 'Recevoir' : 'Coche ce que tu veux'}</button>`; p.scrollTop = top;
}
const xtNotes = P => [P.bound && (P.bound > 1 ? `${P.bound} tracés portent un ordre ou une position ici : ils ne bougent pas.` : 'Un tracé porte un ordre ou une position ici : il ne bouge pas.'), P.newer && (P.newer > 1 ? `${P.newer} tracés ont changé ici plus récemment : ils restent comme ici.` : 'Un tracé a changé ici plus récemment : il reste comme ici.'), P.gone && (P.gone > 1 ? `${P.gone} tracés effacés ici ne reviennent pas.` : 'Un tracé effacé ici ne revient pas.')].filter(Boolean).map(t => `<p class="bt-n">${t}</p>`).join('');

/* ---------- 6. les gestes ---------- */
const xtName = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `traces-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}h${z(d.getMinutes())}.txt`; };
async function xtSend(save) {
  const L = XT.L.filter(i => XT.on[i]); if (XT.st !== 'out' || !L.length || !(XT.prep || {}).done) return; ordVib(12); const name = xtName(), file = new File([JSON.stringify(xtPack(L))], name, { type: 'text/plain' });
  if (!save) { try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Mes tracés' }); nxClose(); toast('Tracés envoyés.'); return; } } catch (e) { if (e && e.name === 'AbortError') return; } }
  downloadBlob(file, name); nxClose(); toast(`Fichier « ${name} » enregistré dans tes téléchargements.`);
}
async function xtGo() {
  if (XT.st !== 'in') return; XT.st = 'busy'; XT.err = ''; ordVib(12); xtDraw(); const F = XT.F, U = { add: 0, mod: 0, del: 0, sty: null, set: {}, miss: [], bars: 0, inst: '', was: null };
  try {
    if (WIN.off) throw new Error('l’appli est ouverte dans une autre fenêtre'); if (XT.P.I.some(r => XT.on[r.key])) await bkCopy('traces').catch(() => { });
    const here = (await dbGet('meta', 'cvDraws')) || {}, P = xtPlan(F, here, XT.bd, cvInsts()), G = P.I.filter(r => XT.on[r.key]); /* relu au moment d'écrire */
    if (G.length) { U.was = here; await dbPut('meta', { ...here, id: 'cvDraws', ...xtMerge(P, F, here, XT.on) }); G.forEach(r => { U.add += r.add.length; U.mod += r.mod.length; U.del += r.del.length; }); U.inst = G[0].key; CV.drAll = null; CV.drErr = 0; await cvDrLoad(); CV.sel = null; }
    XT.U = U; const form = setDirty();
    if (!ctReady()) for (const [i, b] of Object.entries(F.bars)) { const k = xtInsts().find(x => xtUp(x) === xtUp(i)) || i; if ((XT.idx.L || {})[k] >= b.at) continue; await dbPut('meta', { id: 'xtf-' + k, f: b }); XT.C[k] = b; XT.idx = { id: 'xtf', L: { ...XT.idx.L, [k]: b.at } }; await dbPut('meta', XT.idx); U.bars++; U.inst = U.inst || k; }
    if (XT.ns) { U.sty = { was: settings.utSty }; await patchSettings(() => ({ utSty: btCopy(F.sty) })); CV.us = null; }
    if (ctReady()) await btInst(G.filter(r => r.add.length).map(r => r.key), '', U, form); fmBump(); if (!form) await loadSettings(); renderAll(); XT.st = 'done'; ordVib([20, 40, 20]);
    if (CV.on) { if (!ctReady()) xtShow(); cvChrome(); cvDrChrome(); }
  } catch (e) { XT.st = XT.U ? 'done' : 'in'; XT.err = `Rien n’a été reçu : ${e.message}.`; if (XT.U) toast('Tracés reçus, mais pas tout le reste : ' + e.message, true); }
  cvDirty(); xtDraw();
}
async function xtUndo() {
  const U = XT.U; if (!U || XT.st !== 'done') return; XT.st = 'busy'; ordVib(10);
  try {
    if (U.was) { await dbPut('meta', { ...U.was, id: 'cvDraws' }); CV.drAll = null; CV.drErr = 0; await cvDrLoad(); CV.sel = null; } const form = setDirty(), back = { ...(U.sty ? { utSty: U.sty.was || {} } : {}), ...U.set }; if (Object.keys(back).length) { await patchSettings(() => back); CV.us = null; }
    fmBump(); if (!form) await loadSettings(); renderAll(); if (CV.on) { cvChrome(); cvDrChrome(); } cvDirty(); nxClose(); toast('Annulé : tes tracés sont comme avant.');
  } catch (e) { XT.st = 'done'; toast('Pas annulé : ' + e.message, true); }
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-xtf]')) { ordVib(6); CV.xtO = !CV.xtO; cvChrome(); return; }
  const b = e.target.closest('[data-xt]'); if (!b) return; const k = b.dataset.xt;
  if (k === 'x') { if (XT.st !== 'busy') nxClose(); return; }
  if (k === 'out') { ordVib(8); xtOut(); return; }
  if (k === 'in') { ordVib(8); xtPick(); return; } /* le choix du fichier s'ouvre tout de suite, dans le geste */
  if (k === 't') { ordVib(8); XT.on[b.dataset.k] = !XT.on[b.dataset.k]; xtDraw(); return; }
  if (k === 's') { ordVib(8); XT.ns = !XT.ns; xtDraw(); return; }
  if (k === 'send') { xtSend(); return; } if (k === 'save') { xtSend(true); return; }
  if (k === 'go') { xtGo(); return; } if (k === 'undo') { xtUndo(); return; }
  if (k === 'see') { ordVib(8); const i = XT.U && XT.U.inst; nxClose(); setTimeout(() => { if (!CV.on) chartOpen(); const g = cvInsts().find(x => xtUp(x) === xtUp(i)); if (g && g !== CV.inst) cvSet(g, CV.ut); }, 60); }
});
