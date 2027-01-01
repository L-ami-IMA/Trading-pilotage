/* ==========================================================================
   89 — TES GAINS PROTÉGÉS (01/01/2027, sa demande : « un mécanisme de protection des gains, autant journalier, hebdomadaire, mensuel et annuel…
   cohérent avec la limite journalière, que j'aie de quoi exposer pour pouvoir entrer en laissant de la respiration »)
   UNE SEULE IDÉE : LA LIGNE D'ARRÊT SUIT SES GAINS COMME UN STOP SUIVEUR. Elle part à −300 €, passe à 0 dès qu'il a gagné assez, puis monte. Elle ne redescend pas.
   · JOUR : le plancher EST la ligne d'arrêt du jour. Touché = même chose que la ligne d'arrêt (48, réserve, scalp, ticket, robot) : aucune règle nouvelle à apprendre.
   · SEMAINE, MOIS, ANNÉE : le plancher n'arrête jamais rien. Plus le résultat s'en approche, plus la ligne d'arrêt DU JOUR se resserre : au plus la moitié de ce qui reste au-dessus.
     Donc on n'y arrive pas d'un coup, et il reste toujours une demi-position (`PG_MIN`) : jamais enfermé jusqu'à la fin du mois. Au plus haut, la ligne du jour est entière (sauf « Serrée »).
   · Plancher = sommet − respiration. Respiration = la plus grande de : `r` unités, ou la part du sommet qu'il accepte de rendre (1 − g). Unité : un stop plein pour le jour, une ligne d'arrêt entière pour le reste.
   · Resserrement de la semaine, du mois, de l'année : calculé au DÉBUT de la journée, donc la ligne ne bouge pas pendant qu'il perd.
   · Gains ENCAISSÉS seulement (comme la ligne d'arrêt) : une position ouverte garde son stop et son suiveur. Tout est recalculé depuis les positions : rien n'est enregistré, rien ne peut se perdre.
   · Réglage : `settings.pg` = 0 éteinte, 1 large, 2 équilibrée (départ), 3 serrée. Assouplir = 24 h, comme ses autres limites (18).
   Pourquoi ces chiffres : notes/ordres.md, « TES GAINS PROTÉGÉS ».
   ========================================================================== */
const PG_K = { d: 'Jour', w: 'Semaine', m: 'Mois', y: 'Année' }, PG_MA = { w: 'ta semaine', m: 'ton mois', y: 'ton année' }, PG_MIN = .5;
/* r : respiration, en unités ; n : part du coussin que la journée peut perdre (1/n) ; g : part du sommet gardée */
const PG_L = {
  1: { nm: 'Large', d: { r: 2, n: 1, g: 1 / 2 }, w: { r: 3, n: 2, g: 1 / 2 }, m: { r: 5, n: 2, g: 1 / 2 }, y: { r: 8, n: 2, g: 2 / 3 } },
  2: { nm: 'Équilibrée', d: { r: 1, n: 1, g: 1 / 2 }, w: { r: 2, n: 2, g: 1 / 2 }, m: { r: 4, n: 2, g: 2 / 3 }, y: { r: 6, n: 2, g: 3 / 4 } },
  3: { nm: 'Serrée', d: { r: 1, n: 1, g: 2 / 3 }, w: { r: 1.5, n: 2, g: 2 / 3 }, m: { r: 3, n: 2, g: 3 / 4 }, y: { r: 4, n: 2, g: 4 / 5 } }
};
const pgNm = v => (PG_L[pgLv(v)] || { nm: 'Éteinte' }).nm;
const pgR2 = v => Math.round(v * 100) / 100;

/* ---------- les unités : son risque par trade et sa ligne d'arrêt de base, au palier qu'il avait à ce moment-là ---------- */
function pgUnit(ts) {
  const own = cfg0('riskDef'); let X = null; try { X = expoLadder(); } catch { }
  let u = own; if (X) { let l = 0; for (const h of X.hist) if (h.at <= ts) l = h.to; const e = EXPO_T[l] * X.base / 100; u = own > 0 ? Math.min(own, e) : e; }
  const l0 = cfg0('loss'), mp = cfg0('maxPos'), l = l0 > 0 ? (own > 0 && u > 0 && u < own ? l0 * u / own : l0) : 0, w = mp > 0 && u > 0 ? mp * u : 0;
  return { u, L: l > 0 && w > 0 ? Math.min(l, w) : l || w };
}
/* tout ce qui est fermé, dans l'ordre : ses fiches, et les positions cTrader pas encore reliées (même somme que la ligne d'arrêt) */
function pgClosed() {
  const A = trades.filter(isClosed).map(t => ({ ts: closeTsOf(t), v: Number(t.close.pnl) || 0, id: t.id, pid: t.ct && t.ct.posId ? String(t.ct.posId) : '' }));
  try { opLoose().forEach(p => { if (p.closed) A.push({ ts: p.closeTs, v: Number(p.net) || 0, id: '', pid: String(p.id || '') }); }); } catch { }
  return A.filter(x => x.ts > 0).sort((a, b) => a.ts - b.ts);
}
/* le plancher quand un nouveau sommet est atteint : il monte, ou reste où il est */
const pgUp = (F, top, r, g) => r > 0 && top >= r - .005 ? Math.max(F ?? 0, pgR2(top - Math.max(r, (1 - g) * top))) : F;
/* une période rejouée, clôture par clôture. F : son plancher, null = pas encore assez gagné */
function pgRun(A, from, to, C, day) {
  let s = 0, top = 0, F = null, U = null;
  for (const x of A) { if (x.ts < from || x.ts >= to) continue; s += x.v; if (s <= top + 1e-9) continue; top = s; U = pgUnit(x.ts); F = pgUp(F, top, C.r * (day ? U.u : U.L), C.g); }
  return { v: pgR2(s), top: pgR2(top), F };
}
const pgFrom = (k, ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); if (k === 'w') d.setDate(d.getDate() - (d.getDay() + 6) % 7); else if (k === 'm') d.setDate(1); else if (k === 'y') d.setMonth(0, 1); return +d; };
let _pg = null;
/* gardé tant que rien n'a changé : lu des centaines de fois par écran */
function pgAll() {
  const k = [dataRev, trades.length, todayKey(), settings.pg, settings.riskDef, settings.loss, settings.maxPos, settings.acctBase, settings.expoStart].join('|');
  if (_pg && _pg.k === k && _pg.T === trades && _pg.ct === CT) return _pg.v;
  const C = PG_L[pgLv()], A = C && dataLoaded ? pgClosed() : [], now = Date.now(), d0 = pgFrom('d', now), U = C ? pgUnit(now) : null, v = { on: !!(C && U && U.L > 0), A, C, U, P: {} };
  if (v.on) for (const p in PG_K) v.P[p] = { ...pgRun(A, pgFrom(p, now), Infinity, C[p], p === 'd'), need: pgR2(C[p].r * (p === 'd' ? U.u : U.L)) };
  v.cap = v.on ? pgCapAt(v, d0) : null; _pg = { k, T: trades, ct: CT, v }; return v;
}
/* la ligne d'arrêt que la semaine, le mois et l'année laissent à la journée qui commence à `d0` ; null = rien à resserrer */
function pgCapAt(V, d0) {
  let c = null; for (const k of ['w', 'm', 'y']) { const R = pgRun(V.A, pgFrom(k, d0), d0, V.C[k]); if (R.F === null) continue; const e = pgR2(Math.max(PG_MIN * V.U.u, (R.v - R.F) / V.C[k].n)); if (!c || e < c.eur) c = { eur: e, k, F: R.F }; }
  return c;
}
/* la même chose, mais seulement si elle est plus basse que la ligne qu'il aurait eue */
function pgCap() { const c = pgAll().cap; return c && c.eur < dayBaseLine() - .005 ? c : null; }
const pgCapEur = () => { const c = pgAll().cap; return c ? c.eur : Infinity; };
/* les jours suivants, pour le robot : comme si demain commençait maintenant */
function pgNextEur() { const V = pgAll(); if (!V.on) return Infinity; const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1); const c = pgCapAt(V, +d); return c ? c.eur : Infinity; }

/* ---------- le jour ---------- */
/* plancher du jour : null = la ligne d'arrêt est encore du côté de la perte. cut, t : vu juste avant l'entrée de cette position */
function pgDayF(cut = Infinity, t = null) {
  const V = pgAll(); if (!V.on) return null; if (cut === Infinity && !t) return V.P.d.F;
  const pid = t && t.ct && t.ct.posId ? String(t.ct.posId) : ''; return pgRun(V.A.filter(x => x.ts < cut && !(t && x.id && x.id === t.id) && !(pid && x.pid === pid)), pgFrom('d', Date.now()), Infinity, V.C.d, true).F;
}
/* la part de la ligne d'arrêt fermée par ce qu'il garde : il reste au plus (résultat du jour − plancher) à perdre. Toujours ≥ 0, jamais compté comme une perte */
function pgLock(pnl, F = pgDayF(), lim = dayStopLine()) { return F === null || !(lim > 0) ? 0 : Math.max(0, Math.min(lim, pgR2(lim - (pnl - F))) - Math.max(0, -pnl)); }
/* la journée est revenue sur son plancher : tout est gardé, c'est fini */
const pgHit = (pnl = dayStats().pnl) => { const F = pgDayF(); return F !== null && dayStopLine() > 0 && pnl <= F + .004; };

/* ticket : pas la place pour ce lot, mais assez pour un plus petit → une touche, au lieu de chercher */
function pgFit(T, risk, room) {
  const S = T.spec, st = ordLotStep(S), lot = ordNum(T.lot); if (!S || T.mode === 'plan' || !(risk > 0) || !(lot > 0) || !(room > 0)) return {};
  const h = expoFree(T), cap = h ? h.cap : riskCap(), l = +(Math.floor(lot * (cap > 0 ? Math.min(room, cap) : room) / risk / st + 1e-6) * st).toFixed(6); return l >= ordLotMin(S) - 1e-9 && l < lot ? { act: 'fit', al: `Lot ${ordLotTxt(l)}`, lot: l } : {};
}

/* ---------- les mots : une ligne d'arrêt s'écrit avec son signe ---------- */
const pgSg = v => (v > .004 ? `+${opEur(v)}` : v < -.004 ? `−${opEur(-v)}` : `0 ${cuS()}`).replace(/ /g, '\u00a0');
const dayLineTxt = () => { const F = pgDayF(); return F === null ? `−${opEur(dayStopLine())}` : pgSg(F); };
/* le vrai résultat, pas le plancher : un stop peut glisser un peu dessous */
const pgBlock = (v = dayStats().pnl) => `Ligne d’arrêt du jour touchée : ${v > .5 ? `tu gardes ${pgSg(v)}` : v > -.1 * pgAll().U.u ? 'tu arrêtes à l’équilibre' : `ta journée s’arrête à ${pgSg(v)}`}`;
const pgCapWhy = () => { const c = pgCap(); return c ? `${PG_MA[c.k]} est protégé${c.k === 'm' ? '' : 'e'}` : ''; };
/* ce qui est protégé en ce moment, en une ligne (Accueil) */
function pgHome() {
  const V = pgAll(); if (!V.on) return ''; const L = Object.keys(PG_K).filter(k => V.P[k].F !== null), c = pgCap(); if (!L.length && !c) return '';
  const N = [...new Set([...L, ...(c ? [c.k] : [])])].sort((a, b) => 'dwmy'.indexOf(a) - 'dwmy'.indexOf(b)).map(k => PG_K[k].toLowerCase());
  return `<button type="button" class="pg-h" data-pg>${hmIc('shield')}<span><b>Gains protégés</b><small>${N.join(', ').replace(/^./, x => x.toUpperCase())}${c ? `. ${pgDayF() === null ? 'Ligne d’arrêt resserrée' : 'Place réduite'}` : ''}</small></span>${hmIc('go')}</button>`;
}
/* une période : 0 à gauche, son sommet à droite. Plein = gardé, hachuré = ce qui peut encore être rendu, point blanc = maintenant */
function pgRow(k, P) {
  const mx = Math.max(P.top, P.F === null ? P.need : 0, 1), x = v => Math.max(0, Math.min(100, 100 * v / mx)).toFixed(1), on = P.F !== null;
  return `<div class="pg-r${on ? ' on' : ''}" role="img" aria-label="${PG_K[k]} : ${pgSg(P.v)}. ${on ? `Plancher ${pgSg(P.F)}` : `Protection dès ${pgSg(P.need)}`}">
    <div class="pg-t"><b>${PG_K[k]}</b><span>${on ? `plancher <b>${pgSg(P.F)}</b>` : `dès ${pgSg(P.need)}`}</span></div>
    <div class="pg-b">${on ? `<i class="k" style="width:${x(P.F)}%"></i><i class="b" style="left:${x(P.F)}%;width:${(x(P.top) - x(P.F)).toFixed(1)}%"></i><s style="left:${x(P.F)}%"></s>` : `<i class="n" style="width:${x(P.v)}%"></i>`}<u style="left:${x(P.v)}%"></u></div>
    <small>${pgSg(P.v)} maintenant${P.top > Math.max(P.v, 0) + .5 ? `, ${pgSg(P.top)} au plus haut` : ''}</small></div>`;
}
const pgRows = () => { const V = pgAll(); return Object.keys(PG_K).map(k => pgRow(k, V.P[k])).join(''); };
function pgSay() {
  const c = pgCap(), F = pgDayF(); return hmNb(F !== null ? `Aujourd’hui, ta ligne d’arrêt est montée à ${pgSg(F)}.${c ? ` ${PG_MA[c.k].replace(/^./, x => x.toUpperCase())} reste près de son plancher : ta place du jour est réduite.` : ''}` : c ? `Ta ligne d’arrêt du jour est resserrée à −${opEur(c.eur)} : ${PG_MA[c.k]} se rapproche de son plancher. Si tu remontes, elle se rouvre dès le lendemain.` : '');
}
/* Évolution → Résultats */
function pgEvo() {
  const V = pgAll(), set = '<button type="button" class="ev-lk" data-pg-set>Régler</button>';
  if (!V.on) return evSec('Tes gains protégés', `<div class="ev-c"><p class="en" style="margin:0">${pgLv() ? 'Il faut d’abord une perte max par jour, dans Réglages.' : 'La protection est éteinte.'}</p></div>`, set);
  return evSec('Tes gains protégés', `<div class="ev-c pg">${pgRows()}${pgSay() ? `<p class="pg-s">${pgSay()}</p>` : ''}</div>`, set);
}
/* la feuille, depuis l'Accueil : la même chose, plus la règle en trois phrases */
function pgOpen() {
  if (document.querySelector('.nxs') || !pgAll().on) return; const el = document.createElement('div'); el.className = 'nxs pgs'; el.setAttribute('data-noswipe', '');
  el.innerHTML = `<div class="nx-scrim" data-nx-x></div><div class="nx-p" role="dialog" aria-modal="true" aria-label="Tes gains protégés"><div class="nx-h"><b>Tes gains protégés</b><button type="button" class="or-x" data-nx-x aria-label="Fermer">${cvIc('x')}</button></div>
    ${pgSay() ? `<p class="pg-s top">${pgSay()}</p>` : ''}<div class="pg">${pgRows()}</div>
    <ul class="pg-l"><li><b>Jour</b>Au plancher, ta journée s’arrête.</li><li><b>Semaine, mois, année</b>Rien ne s’arrête. Plus tu t’approches du plancher, plus ta ligne d’arrêt du jour se resserre. Il te reste toujours une demi-position.</li></ul>
    <button type="button" class="st-lo" data-pg-set>Régler la protection</button></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); navPush({ ...(history.state || { page: curPage }), nx: 1 });
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-pg]')) { ordVib(8); pgOpen(); return; }
  if (e.target.closest('[data-pg-set]')) { ordVib(8); const o = !!document.querySelector('.nxs'); if (o) nxClose(); setTimeout(() => { go('backup'); setGo('pg'); }, o ? 260 : 0); }
});

/* ---------- Réglages : quatre touches, et ce que ça donne avec SES montants ---------- */
function pgSetHtml(v) {
  const l = pgLv(v), C = PG_L[l], U = pgUnit(Date.now()), B = [[0, 'Éteinte'], [1, 'Large'], [2, 'Équilibrée'], [3, 'Serrée']].map(([k, t]) => `<button type="button" class="${k === l ? 'on' : ''}" data-pg-v="${k}" aria-pressed="${k === l}">${t}</button>`).join('');
  const s = !C ? '<p>Un gain peut être rendu en entier. Seule ta perte max du jour t’arrête.</p>' : !(U.L > 0) ? '<p>Règle d’abord ta perte max par jour : tout se compte à partir d’elle.</p>'
    : `<div class="pg-d">${Object.keys(PG_K).map(k => { const r = C[k].r * (k === 'd' ? U.u : U.L); return `<span><small>${PG_K[k]}</small><b>${pgSg(r)}</b><small>garde ${({ 50: 'la moitié', 67: 'les 2/3', 75: 'les 3/4', 80: 'les 4/5' })[Math.round(100 * C[k].g)]}</small></span>`; }).join('')}</div><p>À partir de ces gains, la période ne doit plus finir en perte. Puis le plancher monte avec toi, jusqu’à garder la part écrite.</p>`;
  return `<div class="pg-v" role="group" aria-label="Protection des gains">${B}</div>${s}`;
}

/* la ligne vient de monter : il le voit et le sent, une fois. Gardé sur l'appareil, par jour */
function pgTell() {
  if (!dataLoaded || document.hidden) return; const F = pgDayF(); if (F === null) return; const K = IS_BETA ? 'tp-pg-beta' : 'tp-pg', k = todayKey(); let m = null; try { m = JSON.parse(localStorage.getItem(K) || 'null'); } catch { }
  if (m && m.k === k && F <= m.F + .5) return; try { localStorage.setItem(K, JSON.stringify({ k, F })); } catch { return; }
  if (pgHit()) return; if (!navigator.userActivation || navigator.userActivation.hasBeenActive) ordVib([15, 40, 15]); toast(F > .004 ? `Ta ligne d’arrêt monte à ${pgSg(F)}.` : 'Journée protégée : ta ligne d’arrêt monte à zéro.');
}
setInterval(pgTell, 3000);
