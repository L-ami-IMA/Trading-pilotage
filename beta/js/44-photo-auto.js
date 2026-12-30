/* ==========================================================================
   LA PHOTO AUTOMATIQUE (24/12, son accord : « Fait le point numéro 4, je l'aime beaucoup »)
   Chaque position reliée à cTrader reçoit deux photos de SON graphique, sans rien toucher : à l'entrée (« pendant »), à la sortie (« après »).
   · Refaites avec les bougies de cTrader jusqu'à la minute exacte : une position partie ou fermée appli fermée a ses photos à la réouverture.
     Aucun prix d'après le moment n'y figure (la bougie du moment est reconstruite en M1), et un trait tracé ensuite non plus.
     Limite : un trait DÉPLACÉ depuis apparaît à sa place d'aujourd'hui → la photo faite après coup le dit (« refaite »).
   · Entrée : son UT de travail (mode de la fiche, sinon celle du graphique). Sortie : la plus petite UT où tout le trade tient.
   · `t.shots` = { in, out } : fait. Une photo qu'il efface ne revient jamais. `im.cv.auto` = 'in' | 'out' (1 : ancienne « Photo de mes UT », retirée le 26/12).
   · Rien avant l'arrivée de la fonction, sauf les 2 derniers jours (`CT.apFrom`). Réglages → cTrader pour couper (`CT.autoShot`).
   ========================================================================== */
var AP = { t: 0, busy: false, tries: {} };
const AP_LAB = { in: 'À l’entrée', out: 'À la sortie' }, AP_KEEP = 14 * 864e5;
const apOf = im => im && im.cv && (im.cv.auto === 'in' || im.cv.auto === 'out') ? im.cv.auto : '';
const apAt = (t, k) => k === 'in' ? Number(t.ct && t.ct.openTs) || execTsOf(t) : Number(t.ct && t.ct.closeTs) || closeTsOf(t);
function apSoon(ms = 2500) { clearTimeout(AP.t); AP.t = setTimeout(() => apRun().catch(e => console.warn('photo auto', e)), ms); }
function apTodo() {
  const now = Date.now(), from = Math.max(toTs(CT.apFrom) || now, now - AP_KEEP), L = [];
  for (const t of trades) {
    if (!t.ct || !t.ct.posId || !isExec(t) || !String(t.tInstrument || '').trim()) continue;
    for (const k of ['in', 'out']) {
      if ((t.shots || {})[k] || (k === 'out' && !isClosed(t))) continue; const at = apAt(t, k); if (!(at >= from && at <= now)) continue;
      const y = AP.tries[t.id + k]; if (y && (y.n >= 3 || now - y.at < 6e4)) continue; L.push({ id: t.id, k, at });
    }
  }
  return L.sort((a, b) => b.at - a.at);
}
/* un doigt posé, un appui maintenu ou une synchro en cours passent avant */
const apWait = () => OR.hold || OR.drag || CV.ed || ctBusy || OP.busy || PHO.busy;
async function apRun() {
  if (AP.busy || document.hidden || !db || !ctReady() || !navigator.onLine || CT.autoShot === false) return;
  if (!CT.apFrom) await ctSave({ apFrom: new Date(Date.now() - 2 * 864e5).toISOString() });
  if (!apTodo().length) return; if (apWait()) { apSoon(3000); return; }
  AP.busy = true; let ko = 0; const done = new Set(), M = {};
  try {
    await cvDrLoad();
    for (const j of apTodo().slice(0, 12)) {
      try { const im = await apMake(j, M); while (apWait() && !document.hidden) await new Promise(r => setTimeout(r, 400)); if (im && await apSave(j, im)) done.add(j.id); }
      catch (e) { ko++; const y = AP.tries[j.id + j.k] || { n: 0 }; AP.tries[j.id + j.k] = { n: y.n + 1, at: Date.now() }; console.warn('photo auto', j.k, e); }
    }
  } finally { AP.busy = false; rdIdle(1.5e4); }
  done.forEach(id => ogDraw(id, true)); if (ko && apTodo().length + ko) apSoon(65e3);
}
async function apM1(c, sym, a, b) {
  const r = await c.send(CT_PT.BARS, { ctidTraderAccountId: Number(CT.acc), symbolId: sym.id, period: 1, fromTimestamp: Math.floor(a), toTimestamp: Math.floor(b) });
  return (r.trendbar || []).map(cvBar).filter(q => Number.isFinite(q.t) && Number.isFinite(q.l) && q.t >= a && q.t + 6e4 <= b).sort((p, q) => p.t - q.t);
}
/* bougies telles qu'on les voyait à la minute `at` ; `px` = le vrai prix de l'entrée ou de la sortie, dernière clôture */
async function apBars(c, sym, ut, at, px) {
  const P = cvPer(ut), B = (await cvFetch(c, sym, ut, at, 220)).filter(b => b.t + P <= at); if (B.length < 5) throw new Error('pas de bougies');
  const end = B[B.length - 1].t + P, F = await apM1(c, sym, Math.max(end, at - P), at), t0 = Math.max(end, end + Math.floor((at - end) / P) * P), G = F.filter(b => b.t >= t0);
  B.push({ t: t0, o: G.length ? G[0].o : px, h: Math.max(px, ...G.map(b => b.h)), l: Math.min(px, ...G.map(b => b.l)), c: px }); return B;
}
async function apMake(j, M) {
  const t = trades.find(x => x.id === j.id); if (!t) return null; const inst = String(t.tInstrument).trim(), d = sgn(t.tDirection), e = num(t.tEntryActual), px = j.k === 'in' ? e : num(t.tExitActual); if (!(e > 0) || !(px > 0)) return null;
  const a = apAt(t, 'in'), w = 412, h = 560, PW = w - CV_AX, work = PH_UT[t.tMode] || (['H3', 'H1', 'M15', 'M5'].includes(utNear(CT.cvUt)) ? utNear(CT.cvUt) : 'M15');
  const ut = j.k === 'in' ? work : CV_UT6.slice().reverse().find(u => (j.at - a) / cvPer(u) < PW / cvBwFor(u) * .6) || 'D1';
  const one = async () => { const c = await rdConn(), sym = M[inst] || (M[inst] = await cvSymbol(c, inst)); if (!sym) throw new Error('instrument inconnu'); return [sym, await apBars(c, sym, ut, j.at, px)]; };
  let R; try { R = await one(); } catch (x) { if (!x.lost) throw x; R = await one(); } const [sym, bars] = R;
  const lv = [[e, ORC.e, 'Entrée'], [stop0(t) || t.tStop, ORC.sl, 'Stop'], [tp0Of(t) || t.tTarget, ORC.tp, 'Objectif'], ...(j.k === 'out' ? [[px, '#e6edf7', 'Sortie']] : [])].map(([p, col, lab]) => ({ p: num(p), col, lab })).filter(l => l.p > 0);
  const late = Date.now() - j.at > 10 * 6e4, im = phShot({ inst: phKey(inst), ut, sym, bars: Object.assign(bars, { inst, ut }), w, h, bw: cvBwFor(ut), at: j.at, sub: AP_LAB[j.k] + ', ', lv, dots: [{ t: a, p: e, col: ORC.e, d: d || 1 }, ...(j.k === 'out' ? [{ t: j.at, p: px, col: '#e6edf7' }] : [])], frame: () => apFrame(j.k === 'out' ? a : 0, lv) });
  Object.assign(im, { name: `${inst} ${ut}, ${AP_LAB[j.k].toLowerCase()}, ${phWhen(j.at)}${late ? ', refaite' : ''}`, phase: j.k === 'in' ? 'during' : 'after' }); im.cv.auto = j.k; return im;
}
/* l'entrée reste à gauche avec de quoi voir avant ; un niveau très loin est signalé au bord plutôt que d'écraser les bougies */
function apFrame(a, lv) {
  const B = CV.bars, n = B.length; if (a) CV.bw = Math.max(1.6, Math.min(cvBwFor(CV.ut), cvPW() * .62 / Math.max(1, n - 1 - cvIdxT(a)))); CV.off = Math.min(0, cvRm() - 78 / CV.bw); /* place pour les noms des niveaux, à droite de la dernière bougie */
  const V = B.slice(Math.max(0, Math.floor(cvIdx(0)))); let lo = Math.min(...V.map(b => b.l)), hi = Math.max(...V.map(b => b.h)); const s = hi - lo || 1, z0 = lo - 2 * s, z1 = hi + 2 * s;
  lv.forEach(l => { if (l.p > z0 && l.p < z1) { lo = Math.min(lo, l.p); hi = Math.max(hi, l.p); } }); const g = hi - lo; CV.ym = { mid: (lo + hi) / 2 + g * .05, span: g * 1.26 }; /* un peu d'air en haut : le titre de la photo */
}
async function apSave(j, im) {
  const t0 = trades.find(x => x.id === j.id); if (!t0 || (t0.shots || {})[j.k]) return false; const cur = PHO.fiche && PHO.fiche.id === j.id ? PHO.fiche.notes(t0.images) : t0.images || [];
  const u = { ...t0, images: [...cur, im], shots: { ...(t0.shots || {}), [j.k]: 1 }, events: [...(t0.events || []), { date: new Date().toISOString(), label: `Photo automatique ${AP_LAB[j.k].toLowerCase()}` }], updated: new Date().toISOString() };
  upsert(trades, u); await dbPut('trades', u); if (PHO.fiche && PHO.fiche.id === j.id) PHO.fiche.draw(); return true;
}
/* fiche en lecture : les deux moments côte à côte, en tête des captures */
function apPairHtml(imgs, gal) {
  const L = ['in', 'out'].map(k => imgs.find(im => im && im.data && apOf(im) === k)).filter(Boolean); if (!L.length) return '';
  return `<div class="ap2">${L.map(im => { gal.push({ data: im.data, name: im.name, note: im.note, cv: im.cv, label: AP_LAB[apOf(im)] }); return `<figure data-gz="${gal.length - 1}"><img src="${im.data}" alt="${AP_LAB[apOf(im)]}" loading="lazy"><figcaption><b>${AP_LAB[apOf(im)]}</b><small>${im.cv.ut}, ${phWhen(im.cv.t)}</small></figcaption></figure>`; }).join('')}</div>`;
}
