/* ==========================================================================
   « J'ATTENDS » SURVEILLÉ, ET LE POINT DU MATIN (24/12, son accord)
   Avant : « Clôture H3 au-dessus de 98 500 » était une phrase, et l'appli demandait « C'est arrivé ? » alors qu'elle voit les bougies.
   · L'attente se pose sur une de tes lignes ou un prix : le prix la touche, ou une bougie clôture au-dessus / au-dessous (wtStart).
   · L'appli ouverte regarde ; appli fermée, elle rattrape à l'ouverture et donne l'heure exacte (wtTick, bougies cTrader).
   · a.watch = { k: touch | up | dn, ut, inst, did, geo, p, at, on0 } ; arrivé = a.hit = { at, p }. Elle prévient, elle ne prépare ni n'envoie rien.
   · Le point du matin (mn*) : après 4 h d'absence, ce que tes lignes et tes idées ont vécu sans toi. « Vu » le referme. Une info balayée s'efface seule (86-effacer.js).
   Lecture seule : aucun ordre ne part d'ici.
   ========================================================================== */
var WT = { on: null, busy: false, last: 0, ok: {} };
const wtGeo = w => w.geo ? lnGeo({ did: w.did, geo: w.geo, inst: w.inst }) : null;
function wtAt(w, t) { const g = wtGeo(w); return g ? lnAt(g, t, w.inst) : Number(w.p); }
/* « ton canal bas D1 », « ton horizontale H1 » */
const wtLn = g => `${g.zone ? 'ta zone' : /zone$/.test(g.nm || '') ? `le ${g.nm.replace('zone', 'ta zone')}` : g.type === 'h' ? 'ton horizontale' : g.nm ? 'ton ' + g.nm : 'ton oblique'} ${g.ut || ''}`.trim();
const wtPx = v => Number.isFinite(v) ? rdNum(v, v) : '—';
function wtTxt(w) { const v = wtAt(w, Date.now()), g = wtGeo(w); return `${w.k === 'touch' ? 'Le prix touche' : `Clôture ${w.ut} ${w.k === 'up' ? 'au-dessus' : 'au-dessous'} de`} ${wtPx(v)}${g ? `, ${wtLn(g)}` : ''}`; }
/* « à 14 h 35 », « hier à 22 h 10 », « le 21 à 9 h 05 » */
function wtWhen(ts) {
  const d = new Date(ts), h = `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`, k = dayOf(ts), n = Date.now();
  return k === dayOf(n) ? `à ${h}` : k === dayOf(n - 864e5) ? `hier à ${h}` : `le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} à ${h}`;
}
const wtHitTxt = a => a.hit ? `${wtWhen(a.hit.at).replace(/^./, c => c.toUpperCase())} : ${(a.watch ? a.watch.k === 'touch' ? 'touché' : `clôture ${a.watch.ut} ${a.watch.k === 'up' ? 'au-dessus' : 'au-dessous'} de` : '')} ${wtPx(a.hit.p)}` : '';

/* ---------- est-ce arrivé ? ---------- */
/* { at, p } si oui, null sinon ou si les bougies ne sont pas là. Touche : le prochain passage (déjà dessus au départ = il doit d'abord s'éloigner).
   Clôture : une bougie fermée de l'UT choisie, close après la pose. */
const wtUt = (w, age = Date.now() - w.at) => w.k !== 'touch' ? w.ut : age < 9 * 36e5 ? 'M2' : age < 24 * 36e5 ? 'M5' : age < 3 * 864e5 ? 'M15' : age < 11 * 864e5 ? 'H1' : 'H3';
function wtRun(w, B = rdBars(w.inst, wtUt(w))) {
  const now = Date.now(), touch = w.k === 'touch', ut = wtUt(w);
  if (!B) return null; const P = cvPer(ut), g = wtGeo(w), tol = g ? lnTol(g) : 0, at = t => g ? lnAt(g, t, w.inst) : Number(w.p); let free = !w.on0;
  for (const b of B) {
    if (touch) { if (b.t < w.at) continue; const L = at(b.t + P / 2); if (!Number.isFinite(L)) continue; const hit = b.h >= L - tol && b.l <= L + tol; if (!free) { free = !hit; continue; } if (hit) return { at: b.t, p: L }; }
    else { const e = b.t + P; if (e <= w.at || e > now) continue; const L = at(e); if (Number.isFinite(L) && (w.k === 'up' ? b.c > L : b.c < L)) return { at: e, p: L }; }
  }
  return null;
}
/* les bougies depuis la pose de l'attente : 300 ne suffisent pas pour une clôture M5 attendue depuis vendredi. Remontées une fois, puis seulement la suite (WT.ok : regardé jusque-là, rien) */
async function wtBars(id, w) {
  const ut = wtUt(w), B = rdBars(w.inst, ut), from = Math.max(w.at, w.k === 'touch' ? 0 : WT.ok[id + w.at] || 0); if (!B || !B.length || B[0].t <= from) return B;
  const c = await rdConn(), sym = await cvSymbol(c, w.inst); let L = B; if (!sym) return B;
  for (let i = 0; i < 15 && L[0].t > from; i++) { const t0 = L[0].t, N = (await cvFetch(c, sym, ut, t0 - 1, 400)).filter(b => b.t < t0); if (!N.length) break; L = N.concat(L); await new Promise(r => setTimeout(r, 230)); }
  return L;
}
const wtList = () => { const tk = idTaken(); return analyses.filter(a => a.aNextKind === 'wait' && a.watch && !a.hit && !a.end && !tk.has(a.id)); };
async function wtTick() {
  if (WT.busy || document.hidden || !db || !dataLoaded || WIN.off || !ctReady() || !navigator.onLine) return; const L = wtList(); if (!L.length) return; WT.busy = true; WT.last = Date.now();
  try {
    for (const a of L) {
      const w = a.watch, g = wtGeo(w); if (g && lnOblique(g)) await fmEnsure(await rdConn(), w.inst, fmFrom([g])); /* oblique : les jours fermés d'abord, sinon son prix est faux */
      const B = await wtBars(a.id, w), h = B && wtRun(w, B); if (h && w.k === 'touch' && wtUt(w) !== 'M2') { /* à la minute près : c'est l'heure qu'il ira voir sur son graphique */
        try { const c = await rdConn(), sym = await cvSymbol(c, w.inst), M = await rcBars(c, sym, 1, 6e4, Math.max(h.at, w.at), h.at + cvPer(wtUt(w))), g2 = wtGeo(w), tol = g2 ? lnTol(g2) : 0, m = M.find(q => { const L = g2 ? lnAt(g2, q.t + 3e4, w.inst) : Number(w.p); return q.h >= L - tol && q.l <= L + tol; }); if (m) h.at = m.t; } catch { }
      }
      if (h) await wtHit(a.id, h); else if (B && B.length) WT.ok[a.id + w.at] = B[B.length - 1].t;
    }
  } catch { } finally { WT.busy = false; }
}
async function wtHit(id, h) {
  const a = analyses.find(x => x.id === id); if (!a || a.hit || !a.watch) return; const u = { ...a, hit: { at: h.at, p: h.p } }; await dbPut('analyses', u); upsert(analyses, u);
  if (curPage === 'home') renderHome(); else if (curPage === 'prepare') { bridgeKey = ''; renderBridge(); } cvDirty();
  if (Date.now() - h.at > 15 * 6e4) return; /* arrivé pendant ton absence : la carte le dit, pas un message de plus */
  ordVib([40, 80, 40]); toast(`${a.aInstrument} : c’est arrivé. ${wtTxt(a.watch)}.`); const t = $('toastBox').lastElementChild; if (!t) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 't-act'; b.textContent = 'Voir'; b.onclick = () => { t.remove(); if (CV.on) chartClose(); goHomeTo(id); }; t.insertBefore(b, t.querySelector('.t-x'));
}
/* une connexion déjà ouverte : chaque minute ; sinon toutes les 3 minutes (on n'en ouvre pas une exprès à chaque fois) */
setInterval(() => { const open = CV.c || OR.c || RD.c; if (Date.now() - WT.last >= (open ? 55e3 : 175e3)) wtTick(); }, 20000);

/* ---------- choisir quoi surveiller, sur le graphique ---------- */
function wtStart() {
  const inst = idS($('tInstrument').value); if (!inst) { toast('Choisis d’abord ton instrument.', true); prepGoto('instrument'); return; }
  if (!ctReady()) { toast('Connecte d’abord ton compte : Réglages, cTrader.', true); return; }
  if (document.activeElement) document.activeElement.blur(); let w = wtForm(); if (OR.sheet) ordClose();
  WT.on = w ? { ...w } : { inst, k: 'touch', ut: '' }; ID.sel = '';
  chartOpen(); cvSet(inst, w && w.k !== 'touch' ? w.ut : CV.ut); CV.off = 0; CV.ym = null; cvBare(true); CV.el.classList.add('wt'); if (w) OR.posFit = { inst: inst.toUpperCase(), v: [wtAt(w, Date.now())].filter(Number.isFinite) };
  cvDrChrome(); idChrome(); cvHintSync(); cvDirty();
}
function wtStop() { WT.on = null; if (CV.el) CV.el.classList.remove('wt'); if (CV.on) { idChrome(); cvHintSync(); cvDirty(); } }
/* l'attente écrite dans le formulaire (nulle si l'instrument a changé depuis) */
function wtForm() { try { const w = JSON.parse($('tWatch').value || 'null'); return w && w.inst && w.inst.toUpperCase() === idS($('tInstrument').value).toUpperCase() ? w : null; } catch { return null; } }
function wtTap(px, py) {
  if (px > cvPW()) return true; const W = WT.on, h = cvDrHit(px, py), l = h && cvLineOf(h.d, h.edge); let g = null, p = NaN;
  if (l) { g = lnReach(l, W.inst); if (!g) return true; } else { const m = ordMagnet(px, py); if (!m) return true; p = Number(m.p.toFixed(cvDig())); }
  WT.on = { ...W, did: g ? g.id : '', geo: g ? lnCopy(g) : null, p: g ? null : p, ut: W.ut || (u => ['W1', 'M2'].includes(u) ? 'H1' : u)(utNear(CV.ut)) }; ordVib(12); idChrome(); cvHintSync(); cvDirty(); return true;
}
const wtSet = W => !!W && (!!W.geo || Number.isFinite(W.p) && W.p > 0);
function wtBar(b) {
  const W = WT.on, ok = wtSet(W), L = ok ? wtAt(W, Date.now()) : NaN, g = ok && wtGeo(W), up = Number.isFinite(CV.last) && Number.isFinite(L) && CV.last > L, K = [['touch', 'Touche'], ['up', 'Clôture au-dessus'], ['dn', 'Clôture au-dessous']];
  const late = ok && (W.k === 'up' && up || W.k === 'dn' && Number.isFinite(CV.last) && CV.last < L);
  const h = `<div class="ib-h"><b>${ok ? `Préviens-moi : <span style="color:#f7b95c">${wtPx(L)}</span>` : 'Tu attends quoi ?'}</b><button type="button" data-wt="x" aria-label="Annuler">${cvIc('x')}</button></div>
    ${ok ? `${g ? `<p class="s">${esc(wtLn(g))}${lnOblique(g) ? ', son prix avance avec elle' : ''}</p>` : ''}<div class="or-seg wt-k">${K.map(([k, t]) => `<button type="button" data-wt="k:${k}" class="${W.k === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      ${W.k === 'touch' ? '' : `<div class="or-seg wt-u">${['D1', 'H3', 'H1', 'M15', 'M5'].map(u => `<button type="button" data-wt="u:${u}" class="${W.ut === u ? 'on' : ''}">${u}</button>`).join('')}</div>`}
      ${late ? `<p class="s warn">Le prix est déjà ${up ? 'au-dessus' : 'au-dessous'} : ce sera dit dès la prochaine clôture ${W.ut}.</p>` : ''}
      <div class="ib-a"><button type="button" class="go" data-wt="ok">Surveiller</button></div>` : '<p>Touche une de tes lignes, ou un prix.</p>'}`;
  if (b._h !== h) { b._h = h; b.innerHTML = h; } b.classList.remove('hide');
}
function wtBarTap(q) {
  const [k, v] = q.dataset.wt.split(':'); ordVib(8);
  if (k === 'x') { wtStop(); chartClose(); return; }
  if (k === 'k') WT.on = { ...WT.on, k: v }; else if (k === 'u') WT.on = { ...WT.on, ut: v };
  else if (k === 'ok') {
    const W = WT.on, now = Date.now(), L = wtAt(W, now), tol = W.geo ? lnTol(W.geo) : 0; if (!wtSet(W) || !Number.isFinite(L)) return;
    const w = { k: W.k, ut: W.k === 'touch' ? '' : W.ut || 'H1', inst: W.inst, did: W.did || '', geo: W.geo || null, p: W.geo ? null : W.p, at: now, ...(W.k === 'touch' && Number.isFinite(CV.last) && Math.abs(CV.last - L) <= tol ? { on0: true } : {}) };
    $('tWatch').value = JSON.stringify(w); if ($('tKind').value !== 'wait') $('tKind').value = 'wait'; ordVib([10, 30, 14]); wtStop(); chartClose(); fuKind(); updatePrepareStatus(); saveDraftT(); toast(`Surveillé : ${wtTxt(w)}.`); return;
  }
  idChrome(); cvDirty();
}
/* ce qu'on est en train de choisir, dessiné en orange (attente) */
function wtDraw(x, PW, PH) {
  const W = WT.on, m = CV.yMap; if (!wtSet(W) || !m || CV.shot) return; const g = wtGeo(W), L = wtAt(W, Date.now()); x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip(); lnStroke(x, g ? lnPx(g, PW) : lnPxFlat(L, PW), '#f0a13b', 3); x.restore();
  if (L > m.lo && L < m.hi) cvTag(x, cvFmt(L, cvDig()), cvYp(L), '#f0a13b', '#1c1204');
}

/* ==========================================================================
   LE POINT DU MATIN : ce que tes lignes ont vécu pendant ton absence
   Bougies M15 (H1 au-delà de 3 jours), tolérance de chaque ligne. L'HISTOIRE dans l'ordre (28/12, sa remarque : « ça me dit qu'il a tenu alors qu'ensuite il a cassé ») :
   tenue puis cassée, cassée puis reprise, cassée et revenue dessus, en train de passer. Une cassure = deux clôtures de l'autre côté (comme les passages d'une ligne) ; une mèche ou une seule clôture ne casse pas.
   ========================================================================== */
const MN_K = 'tp-matin' + (IS_BETA ? '-beta' : ''), MN_GAP = 4 * 36e5;
const mnGet = () => { try { return JSON.parse(localStorage.getItem(MN_K)) || {}; } catch { return {}; } }, mnPut = o => { try { localStorage.setItem(MN_K, JSON.stringify(o)); } catch { } };
function mnSeen() {
  if (document.hidden || !dataLoaded || WIN.off) return; const m = mnGet(), now = Date.now();
  if (m.seen && now - m.seen >= MN_GAP) { m.from = m.from && !m.ok && now - m.from < 3 * 864e5 ? m.from : m.seen; m.at = now; m.ok = false; if (m.from !== m.offF) { m.off = {}; m.offF = m.from; } m.vide = false; } /* pas encore lu : on garde le début de l'absence précédente */
  m.seen = now; mnPut(m);
}
const mnOpen = () => { const m = mnGet(); return m.from && !m.ok && Date.now() - m.at < 12 * 36e5 ? m : null; };
const MN_UT = ['W1', 'D1', '4H', 'H3', 'H1', 'M15'];
/* ce qu'une ligne a vécu depuis `from`. lev(t) = son prix à l'instant t. k : x cassée, v en train de passer, on dessus, r cassée puis reprise, t touchée et tenue, n proche, '' rien */
function mnJudge(B, lev, tol, from, P, now, near) {
  const C = B.filter(b => b.t + P <= now), side = b => { const L = lev(b.t + P); return !Number.isFinite(L) || Math.abs(b.c - L) <= tol ? 0 : sgn2(b.c - L); }, last = B[B.length - 1], L1 = lev(Math.min(now, last.t + P)); if (!Number.isFinite(L1)) return null;
  /* le côté d'où l'on vient : si le prix était posé sur la ligne au départ, on remonte dans les bougies d'avant (sinon une cassure passait pour « elle a tenu ») */
  let i0 = C.findIndex(b => b.t + P > from); if (i0 < 0) i0 = C.length; let s0 = 0; for (let i = i0 - 1; i >= 0 && i >= i0 - 192 && !s0; i--) s0 = side(C[i]);
  let cur = s0, pend = null, held = [], touch = 0, fx = null; const E = [];
  for (const b of C.slice(i0)) {
    const s = side(b), L = lev(b.t + P / 2), hit = Number.isFinite(L) && b.h >= L - tol && b.l <= L + tol;
    if (!cur) { cur = s; if (hit) touch = b.t; continue; }
    if (s && s !== cur) { pend = pend || { at: b.t + P, n: 0 }; if (++pend.n >= 2) { E.push({ at: pend.at, dir: s, held: held.filter(t => pend.at - t > 3 * P).pop() || 0 }); /* le contact juste avant de céder n'est pas « avoir tenu » */ cur = s; pend = fx = null; held = []; touch = 0; } continue; }
    if (hit) touch = b.t; if (s === cur) { if (pend) fx = { at: pend.at, back: b.t + P }; /* une seule clôture dehors, puis rentrée : fausse sortie, à dire (28/12, son biseau DAX) */ pend = null; if (touch) { held.push(touch); touch = 0; } } /* touchée, puis une clôture repartie du bon côté : là, elle a tenu */
  }
  const dist = Math.abs(last.c - L1), s1 = dist <= tol ? 0 : sgn2(last.c - L1), ev = E[E.length - 1] || null, base = { p: L1, d: dist, dir: s1 || cur, ev, at: held[held.length - 1] || touch, fx };
  if (!s1) return { ...base, k: 'on' }; if (cur && s1 !== cur) return { ...base, k: 'v' };
  if (ev) return s0 && cur === s0 ? { ...base, k: 'r', out: E[E.length - 2] || null } : { ...base, k: 'x', dir: cur };
  return { ...base, k: base.at ? 't' : dist <= near ? 'n' : '' };
}
const MN_C = {}; /* dernière lecture, par marché */
/* null = bougies pas encore là */
function mnData(from) {
  const now = Date.now(), ID0 = idLive(), I = [...new Set([...cvInsts(), ...ID0.filter(o => o.a || o.t).map(o => o.inst)].map(x => x.trim()).filter(Boolean))].slice(0, 5), out = [], miss = []; let wait = false, any = false;
  for (const inst of I) {
    const D = rdDraws(inst), ids = ID0.filter(o => o.inst.toUpperCase() === inst.toUpperCase() && !['armed', 'res'].includes(o.st)); if (!D) { wait = true; continue; } const Lz = D.filter(d => MN_UT.includes(d.ut) && !ntFree(d)); if (!Lz.length && !ids.length) continue; any = true;
    const ut = now - from < 2.8 * 864e5 ? 'M15' : 'H1', P = cvPer(ut), B = rdBars(inst, ut); if (!B) { const X = RD.C[inst.toUpperCase() + '|' + ut] || {}, w = !X.err; if (w) wait = true; miss.push({ inst, w }); continue; }
    const N = B.filter(b => b.t + P > from), last = B[B.length - 1], b0 = B.filter(b => b.t + P <= from).pop() || N[0]; if (!N.length || !b0) continue;
    /* MÊMES BOUGIES, MÊMES LIGNES = MÊME LECTURE (31/12) : cette carte se relit à chaque retour sur l'Accueil et à chaque nouvelle du marché ; seul ce qui a changé est rejugé. 30 s au plus : une oblique avance */
    const mk = inst.toUpperCase(), mc = MN_C[mk], ms = [from, B.length, last.t, last.o, last.h, last.l, last.c, FJ.v, Math.floor(now / 3e4), JSON.stringify(Lz)].join('|'), S = (lnSym(inst) || {}).sched;
    if (mc && mc.B === B && mc.S === S && mc.ms === ms) out.push({ inst, px: last.c, ch: last.c / b0.c - 1, rows: mc.rows, ev: evOf(ids) });
    else {
    const day = B.slice(-Math.round(864e5 / P)), rng = Math.max(...day.map(b => b.h)) - Math.min(...day.map(b => b.l)), rows = [];
    for (const d of Lz) { const E = cvReads(d, inst); E.forEach((e, i) => {
      const q = mnJudge(B, t => lnAt(e, t, inst), lnTol(e), from, P, now, .2 * rng); if (!q || !q.k || rows.some(r => r.k === q.k && Math.abs(r.p - q.p) <= lnTol(e))) return;
      /* canal, triangle : sorti de la figure, ou rentré dedans */
      const m = (e.nm || '').match(/^(canal|triangle|biseau) (haut|bas)$/), o = E.length === 2 ? lnAt(E[1 - i], Math.min(now, last.t + P), inst) : NaN, inn = Number.isFinite(o) && (last.c - q.p) * (last.c - o) < 0;
      rows.push({ inst, ut: d.ut, id: e.id, P, nm: wtLn(e), fg: !!m && inn && (m[2] === 'bas') === (q.dir > 0), fig: m && q.k === 'x' ? (inn ? `retour dans le ${m[1]}` : (m[2] === 'haut') === (q.dir > 0) ? `sortie du ${m[1]}` : '') : '', ...q });
    }); }
    rows.sort((a, b) => 'xvortn'.indexOf(a.k[0]) - 'xvortn'.indexOf(b.k[0]) || MN_UT.indexOf(a.ut) - MN_UT.indexOf(b.ut) || a.d - b.d);
    MN_C[mk] = { B, S, ms, rows }; out.push({ inst, px: last.c, ch: last.c / b0.c - 1, rows, ev: evOf(ids) });
    }
    function evOf(ids) { return ids.map(o => { if (o.st === 'came') return o.a.hit.at > from ? { o, k: 'came', t: `Ce que tu attendais est arrivé ${wtWhen(o.a.hit.at)}` } : null; if (o.st === 'wait') return null; const r = rdSince(idAs(o.a || o.t)); if (!r || !r.at || r.at < from - P) return null; return { o, k: r.st, t: r.st === 'dead' ? `Stop touché ${wtWhen(r.at)} : cette idée est terminée` : r.st === 'done' ? (r.in ? `Objectif atteint ${wtWhen(r.at)}` : `Partie sans toucher ton entrée ${wtWhen(r.at)}`) : `Ton entrée a été touchée ${wtWhen(r.at)}` }; }).filter(Boolean); }
  }
  return { L: out, any, wait, miss };
}
const MN_SVG = { x: '<path class="l" d="M2 12h28"/><path d="M4 20 11 16l5 3 6-11 6-3"/>', xd: '<path class="l" d="M2 12h28"/><path d="M4 4 11 8l5-3 6 11 6 3"/>', t: '<path class="l" d="M2 18h28"/><path d="M4 5 13 16l4-2 5-7 6 1"/>', fx: '<path class="l" d="M2 13h28"/><path d="M4 4 12 9l5 11 5-11 6-3"/>', fxu: '<path class="l" d="M2 11h28"/><path d="M4 20 12 15l5-11 5 11 6 3"/>', on: '<path class="l" d="M2 12h28"/><path d="M4 4 12 8l6-2 6 6"/><circle cx="25" cy="12" r="3"/>', n: '<path class="l" d="M2 20h28"/><path d="M4 4 12 9l6-2 9 7"/>' };
/* en mots : ce qui s'est passé en dernier d'abord, puis ce qui l'a précédé */
const mnSens = d => d > 0 ? 'vers le haut' : 'vers le bas';
function mnTxt(r) {
  const c = r.ev && `cassure ${mnSens(r.ev.dir)} ${wtWhen(r.ev.at)}`, up = t => t.replace(/^./, x => x.toUpperCase());
  if (r.k === 'x') return `<strong>${up(c)}</strong>${[r.fig && up(r.fig), r.ev.held ? `Avait tenu ${wtWhen(r.ev.held)}` : ''].filter(Boolean).map(t => t + '.').join(' ')}`;
  if (r.k === 'v') return `en train de passer ${r.dir > 0 ? 'au-dessus' : 'au-dessous'}, pas encore confirmé`;
  if (r.k === 'on') return r.ev ? `${c}, le prix est revenu dessus` : 'le prix est dessus';
  if (r.k === 'r') return r.out ? `cassure ${mnSens(r.out.dir)} ${wtWhen(r.out.at)}, reprise ${wtWhen(r.ev.at)}` : `reprise ${wtWhen(r.ev.at)}`;
  if (r.k === 't' && r.fx) return r.fg ? `sorti par le ${r.dir > 0 ? 'bas' : 'haut'} ${wtWhen(r.fx.at)}, rentré ${wtWhen(r.fx.back)}` : `passé ${r.dir > 0 ? 'au-dessous' : 'au-dessus'} ${wtWhen(r.fx.at)}, revenu ${wtWhen(r.fx.back)}`;
  return r.k === 't' ? `touchée ${wtWhen(r.at)}, elle a tenu` : `à ${rdPts(r.d, r.p)} du prix`;
}
/* touchée : son trait s'allume sur le graphique, et un rond montre l'endroit (83-montrer.js) */
const mnRow = r => `<div class="mn-s" data-noswipe data-mn-k="${esc(meKey(r))}" data-mn-v="${esc(meVal(r))}"><button type="button" class="mn-r ${r.k}" data-mn-go="${esc(r.inst)}|${r.ut}|${r.p}" data-mn-f="${esc(JSON.stringify({ id: r.id, k: r.k, dir: r.dir, ...mfWhat(r, r.P) }))}"><svg viewBox="0 0 32 24" aria-hidden="true">${MN_SVG[(r.k === 'x' || r.k === 'v') ? (r.dir < 0 ? 'xd' : 'x') : r.k === 'r' ? 't' : r.k === 't' && r.fx ? (r.dir > 0 ? 'fx' : 'fxu') : r.k]}</svg><span><b>${esc(r.nm.replace(/^ton /, '').replace(/^./, c => c.toUpperCase()))}</b><small>${mnTxt(r)}</small></span><em>${wtPx(r.p)}</em></button></div>`;
var mnAll = false;
function mnHtml() {
  const m = mnOpen(); if (!m || !ctReady()) return ''; const D = mnData(m.from); if (!D || !D.any) return ''; const gone = meFilter(D, m);
  const h = `<div class="mn"><div class="mn-h">${hmIc('wait')}<div><b>Pendant ton absence</b><small>depuis ${wtWhen(m.from).replace(/^à /, '').replace(/^hier à /, 'hier ').replace(/^le (.*) à /, 'le $1, ')}</small></div></div>`;
  const nR = D.L.reduce((s, x) => s + x.rows.length, 0), max = mnAll ? 99 : D.L.length > 1 ? 2 : 4; let cut = 0;
  const body = D.L.map(x => { const R = x.rows.slice(0, max); cut += x.rows.length - R.length; if (!R.length && !x.ev.length) return ''; return `<section><h4>${esc(x.inst)} <span>${wtPx(x.px)}</span><small>${x.ch > 0 ? '+' : ''}${frN(100 * x.ch, 1).replace('-', '−')} %</small></h4>${x.ev.map(v => `<div class="mn-s" data-noswipe data-mn-k="${esc(meKey(v))}" data-mn-v="${esc(meVal(v))}"><button type="button" class="mn-e ${v.k}" data-mn-id="${v.o.id}"><i></i><span><b>${v.o.dir ? `${idArw(v.o.dir)} ${v.o.dir > 0 ? 'Achat' : 'Vente'}` : 'Ton attente'}</b><small>${esc(v.t)}</small></span>${hmIc('go')}</button></div>`).join('')}${R.map(mnRow).join('')}</section>`; }).join('');
  /* pas encore lues, ou cTrader muet : on le dit, on ne conclut pas (avant : « aucune ligne touchée » sans avoir rien lu) */
  const M = w => D.miss.filter(x => x.w === w).map(x => x.inst).join(', '), mw = M(true), me = M(false), miss = (mw ? `<p class="mn-w">${esc(mw)} : je lis les bougies…</p>` : '') + (me ? `<p class="mn-w">${esc(me)} : bougies pas reçues. Regarde ton graphique.</p>` : '');
  if (!body && (m.vide || gone && !miss)) return ''; /* tout effacé une par une : comme « Vu », pas « aucune ligne touchée » */
  return h + (body + miss || '<p>Aucune de tes lignes n’a été touchée. Rien à rattraper.</p>') + (!body && D.wait ? '</div>' : `<div class="mn-f">${cut || mnAll && nR > 4 ? `<button type="button" data-mn-all>${mnAll ? 'Moins' : `Voir ${plur(cut, 'autre ligne', 'autres lignes')}`}</button>` : ''}<button type="button" class="go" data-mn-ok>Vu</button></div></div>`); /* pas de « Vu » tant qu'il n'y a rien à voir */
}
function mnDraw(V) { if (ME.g || ME.n) { ME.late = true; return; } /* jamais redessinée sous le doigt */ hmSet('hMorn', V && V.vt === 'bad' ? '' : mnHtml()); } /* journée finie : le graphique n'est pas remis sous ton nez */
document.addEventListener('click', e => {
  const q = s => e.target.closest(s); let b;
  if (q('[data-mn-ok]')) { ordVib(12); const m = mnGet(); m.ok = true; mnPut(m); mnAll = false; hmSet('hMorn', ''); }
  else if (q('[data-mn-all]')) { ordVib(8); mnAll = !mnAll; mnDraw(hmVerdict()); }
  else if ((b = q('[data-mn-go]'))) { ordVib(8); const [i, u, p] = b.dataset.mnGo.split('|'); OR.posFit = { inst: i.toUpperCase(), v: [Number(p)] }; chartOpen(); cvSet(i, u); CV.off = 0; CV.ym = null; CV.sel = null; mfGo({ ...JSON.parse(b.dataset.mnF), inst: i, ut: u }); }
  else if ((b = q('[data-mn-id]'))) { ordVib(8); hmGo('idee'); goHomeTo(b.dataset.mnId); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { mnSeen(); setTimeout(() => { wtTick(); if (curPage === 'home') renderHome(); }, 300); } });
setInterval(mnSeen, 60000);
