/* ==========================================================================
   LIGNES : PASSAGES NUMÉROTÉS ET ENTRÉE SUR LIGNE (horizontale ou oblique)
   Prix d'une ligne à l'instant t : interpolation en TEMPS DE COTATION (horaires cTrader du symbole), comme le
   graphique qui saute week-ends et pauses → même prix pour l'appli, quelle que soit l'UT, et plus tard pour le robot.
   Passage : une bougie touche la ligne (à ± tolérance, mèche comprise) ; le suivant ne compte qu'après un éloignement
   d'au moins 3 × la tolérance. Cassure : clôture de l'autre côté (au-delà de la tolérance) ; les contacts qui suivent
   sont des retours (numérotés à part, en orange).
   Entrée sur ligne (armée depuis le ticket) : au contact (ordre limite qui suit la ligne, à partir du Nᵉ passage),
   cassure clôturée (au marché à la clôture de la bougie de l'UT choisie), cassure puis retour (limite sur la ligne
   après la cassure ; une clôture revenue de l'autre côté annule). Tant que l'appli est ouverte.
   Sécurité oblique : l'ordre limite chez cTrader expire de lui-même 15 min après son dernier recalage (appli fermée =
   pas d'ordre figé à un prix que la ligne a quitté) ; l'appli le repose à la réouverture si le scénario tient toujours.
   Robot cloud en marche (battement vu) : l'appli pose tout de suite un ordre GARÉ (limite très loin, volume minimum) dont
   le commentaire porte tout le plan (lnPlanComment) ; le robot le pose sur la ligne / entre au marché quand il le faut,
   même appli fermée. L'appli ne fait alors qu'observer ; si le robot s'arrête, elle reprend la main (tant qu'elle est ouverte).
   ========================================================================== */
const LN_UTS = ['M5', 'M15', 'H1', 'H3'];
const LN_EXP = [[4, '4 h'], [24, '24 h'], [72, '3 j'], [168, '1 sem']];
const LN_KIND = { touch: '👆 Contact', break: '💥 Cassure', retest: '↩ Retour' };
const LN_TOLF = { W1: 0.0015, D1: 0.0008, '4H': 0.00045, M10: 0.00018, M2: 0.0001, H3: 0.0004, H1: 0.0003, M15: 0.0002, M5: 0.00015 };
const LN_GTD = 15 * 6e4; /* durée de vie d'un ordre sur oblique sans recalage */
var LN = { bars: {}, busy: false, ev: {}, t: 0, off: {}, go: {}, rp: {} }; /* off : en train d'être désarmée (plus rien ne part) · go : son envoi en route · rp : en train d'être confiée au robot */

/* ---------- temps de cotation ---------- */
function lnSym(inst) {
  const k = (CT && CT.cvSyms) || {}, u = String(inst || '').toUpperCase();
  return k[inst] || Object.values(k).find(s => s && String(ctInstr(s.name)).toUpperCase() === u) || xtSym(inst); /* sans cTrader : horaires venus avec le fichier (60-traces.js) */
}
const ln24 = inst => /BTC|ETH|CRYPTO|XBT/i.test(String(inst || ''));
/* millisecondes de cotation entre t0 et t1 (signé), jours fermés enlevés (50-jours-fermes.js) */
function lnOpenMs(t0, t1, inst) { return t1 < t0 ? -lnOpenMs(t1, t0, inst) : t1 === t0 ? 0 : lnSchedMs(t0, t1, inst) - fmOff(t0, t1, inst); }
/* les horaires habituels seuls.
   VITE (31/12, « l'Accueil met du temps ») : une oblique vieille de deux ans recomptait 100 semaines pour CHAQUE bougie, jusqu'à 2,7 s pour « Pendant ton absence ».
   Les semaines entières du milieu valent toutes pareil : comptées d'un coup, seules celles des bords sont mesurées. Même résultat, à la milliseconde (`tests/vite.py`). */
const lnScM = new WeakMap(); /* horaires → { k : une semaine entière, m : durées déjà calculées } */
function lnScOf(S, tz) {
  let C = lnScM.get(S); if (C && C.tz === tz) return C;
  C = { tz, k: S.every(([a, b]) => a >= 0 && b >= a && b <= 14 * 86400) ? S.reduce((s, [a, b]) => s + (b - a) * 1000, 0) : NaN, m: new Map() }; lnScM.set(S, C); return C;
}
function lnSchedMs(t0, t1, inst) {
  if (t1 < t0) return -lnSchedMs(t1, t0, inst);
  if (t1 === t0) return 0;
  const sym = lnSym(inst), S = sym && sym.sched, W = 7 * 864e5;
  if (!S && ln24(inst)) return t1 - t0;
  const ov = (s, e) => Math.max(0, Math.min(e, t1) - Math.max(s, t0));
  let tot = 0;
  if (S) {
    const tz = sym.tz || 'UTC', C = lnScOf(S, tz), key = t0 + '|' + t1, had = C.m.get(key); if (had !== undefined) return had;
    const wsOf = t => { const off = cvTzOff(tz, t); return Math.floor((t + off - 3 * 864e5) / W) * W + 3 * 864e5 - off; }; /* dimanche 00:00 local */
    const w0 = wsOf(t0) - W;
    for (let ws = w0; ws < t1; ws += W) {
      if (ws >= w0 + 4 * W && ws + 4 * W <= t1 && C.k >= 0) { const n = Math.floor((t1 - 3 * W - ws) / W); tot += n * C.k; ws += (n - 1) * W; continue; }
      const dz = cvTzOff(tz, ws) - cvTzOff(tz, ws + 864e5);
      for (const [a, b] of S) tot += ov(ws + a * 1000 + dz, ws + b * 1000 + dz);
    }
    if (C.m.size > 12000) C.m.clear(); C.m.set(key, tot); return tot;
  }
  /* sans horaires : fermé du vendredi 21:00 au dimanche 22:00 UTC */
  tot = t1 - t0;
  const fri = t => Math.floor((t - 1 * 864e5) / W) * W + 1 * 864e5 + 21 * 36e5; /* un vendredi 21:00 UTC (1970-01-02 = vendredi) */
  for (let s = fri(t0) - W; s < t1; s += W) tot -= ov(s, s + 49 * 36e5);
  return tot;
}
/* prix de la ligne à l'instant t (NaN si elle n'existe pas à cet instant) */
function lnAt(d, t, inst) {
  if (!d || !d.a) return NaN;
  if (d.type === 'h') return d.a.p;
  if (d.type !== 'seg') return NaN;
  const ab = lnOpenMs(d.a.t, d.b.t, inst); if (!ab) return NaN;
  const u = lnOpenMs(d.a.t, t, inst) / ab, e = cvExt(d) < 1 && !d.tip && svOn(d) ? 1 : cvExt(d) /* il suit le prix (84) : il se lit jusqu'où il se voit */, ka = Math.min(0, Number(d.ka) || 0), kb = Math.max(1, Number(d.kb) || 1);
  if ((u < ka - 1e-9 && e < 2) || (u > kb + 1e-9 && e < 1)) return NaN;
  return d.a.p + (d.b.p - d.a.p) * u;
}
const lnOblique = d => d && d.type === 'seg' && Math.abs(d.b.p - d.a.p) > 1e-9;
/* tolérance de contact (points) : réglée sur la ligne, sinon selon l'UT de tracé */
function lnNice(v) { const k = 10 ** Math.floor(Math.log10(v)), m = v / k; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * k; }
const lnTol = d => Number(d.tol) > 0 ? Number(d.tol) : lnNice(Math.abs(d.a.p) * (LN_TOLF[d.ut] || 3e-4));

/* ---------- passages et cassures sur une série de bougies (P = durée d'une bougie) ---------- */
function lnEvents(d, bars, P, inst, closedOnly) {
  const tol = lnTol(d), sep = 3 * tol, ev = [];
  let armed = true, side = 0, n = 0, nR = 0, brk = null, last = null;
  const from = d.type === 'h' ? (d.a.t - P) : -Infinity;
  const now = Date.now();
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i]; if (b.t < from) continue;
    if (closedOnly && b.t + P > now) break;
    const L = lnAt(d, b.t + P / 2, inst), Lc = lnAt(d, b.t + P, inst); if (!Number.isFinite(L)) continue;
    const touch = b.h >= L - tol && b.l <= L + tol;
    let tEv = null;
    if (touch && armed) { tEv = brk ? { k: 'touch', n: ++nR, after: true, i, t: b.t, p: L } : { k: 'touch', n: ++n, i, t: b.t, p: L }; ev.push(tEv); armed = false; }
    if (b.l > L + sep || b.h < L - sep) armed = true;
    const fin = !(b.t + P > now); /* bougie close : sa clôture compte pour une cassure */
    const cl = Number.isFinite(Lc) ? Lc : L, cs = !fin ? 0 : b.c > cl + tol ? 1 : b.c < cl - tol ? -1 : 0;
    if (cs) {
      if (side && cs !== side) {
        if (tEv) { ev.pop(); if (tEv.after) nR--; else n--; } /* la bougie qui traverse n'est pas un passage */
        brk = { k: 'break', dir: cs, i, t: b.t, p: cl }; ev.push(brk); nR = 0; armed = false;
      }
      side = cs;
    }
    last = { i, L, side };
  }
  return { ev, n, nR, brk, side, armed, tol, sep, last };
}

/* ---------- graphique : passages numérotés, ligne armée, ticket sur ligne ---------- */
function lnChartDraw(x, PW, PH) {
  if (typeof CV === 'undefined' || !CV.on || !CV.yMap || !CV.bars.length) return;
  const inst = CV.inst, P = cvPer(CV.ut), list = cvDrList();
  const armed = Object.values((CT && CT.orLines) || {}).filter(s => !CV.shotT && lnActive(s) && String(s.inst).toUpperCase() === String(inst).toUpperCase());
  const tk = OR.sheet && OT && OT.ln && String(OT.inst).toUpperCase() === String(inst).toUpperCase() ? OT.ln : null;
  const show = cvDrVis().flatMap(d => cvIsBox(d) && d.pass ? [bxMid(d), ...cvEdges(d)] : cvEdges(d)).filter(d => (d.pass || armed.some(s => s.did === d.id) || (tk && tk.did === d.id)));
  x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip();
  x.font = 'bold 10.5px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const d0 of show) { const d = cvLong(d0) ? lnLong(d0) : d0;
    const key = [d.id, d.a.t, d.a.p, d.b && d.b.t, d.b && d.b.p, d.ka, d.kb, d.ext, d.tol, CV.ut, CV.bars.length, CV.bars[CV.bars.length - 1].t, CV.bars[CV.bars.length - 1].c].join('|');
    let E = LN.ev[d.id]; if (!E || E.key !== key) E = LN.ev[d.id] = { key, r: lnEvents(d, CV.bars, P, inst) };
    const cut = cvCut(d); for (const e of E.r.ev) { if (cut && CV.bars[e.i] && CV.bars[e.i].t > cut) continue; /* figure raccourcie : pas de rond dans le vide */
      const xx = cvX(e.i), yy = cvYp(e.p); if (xx < -10 || xx > PW + 10) continue;
      if (e.k === 'break') {
        x.fillStyle = e.dir > 0 ? '#3bc78b' : '#ff5c6c'; x.beginPath(); x.moveTo(xx, yy - 9); x.lineTo(xx + 8, yy); x.lineTo(xx, yy + 9); x.lineTo(xx - 8, yy); x.closePath(); x.fill();
        x.fillStyle = '#05080f'; x.fillText('✕', xx, yy + 0.5);
      } else {
        const off = ((E.r.side || 1) > 0 ? 1 : -1) * (13 + (d.zone ? Math.abs(cvYp(d.a.p) - cvYp(d.a.p + d.tol)) : 0)); /* le rond se pose du côté où le prix revient */
        x.fillStyle = e.after ? '#f0a13b' : '#e6edf7'; x.beginPath(); x.arc(xx, yy + off, 8.5, 0, 7); x.fill();
        x.fillStyle = '#05080f'; x.fillText(String(e.n), xx, yy + off + 0.5);
      }
    }
  }
  /* ticket sur ligne : stop et objectif parallèles à la ligne, zones de risque / d'objectif */
  if (tk && OT.side) {
    const d = lnGeo(tk, list); const X = ordState(OT);
    if (d && X.ln) {
      /* stop et objectif : leur propre ligne s'ils y sont accrochés (trait plein), sinon parallèles à l'entrée (pointillé) */
      const s = OT.side, K = OT.lk || {}, base = lnPx(d, PW), gS = lkGeo(K.sl, inst), gT = OT.exit.m === 'tp' ? lkGeo(K.tp, inst) : null;
      const pS = gS ? lnPx(gS, PW) : X.ln.slD > 0 ? lnPxOff(base, -s * X.ln.slD) : null, pT = gT ? lnPx(gT, PW) : X.ln.tpD > 0 && OT.exit.m === 'tp' ? lnPxOff(base, s * X.ln.tpD) : null;
      if (pS) lnBand(x, base, pS, 'rgba(255,92,108,.14)'); if (gS && K.sl.m > 0) lkBand(x, K.sl, inst, PW); if (pT) lnBand(x, base, pT, 'rgba(59,199,139,.12)');
      lnStroke(x, base, ORC.e, 3); if (pS) lnStroke(x, pS, ORC.sl, gS ? 3 : 1.8, gS ? null : [7, 4]); if (pT) lnStroke(x, pT, ORC.tp, gT ? 3 : 1.8, gT ? null : [7, 4]);
    }
  }
  /* lignes armées : étiquette au bout droit */
  x.textAlign = 'left'; x.font = '600 10px system-ui,sans-serif';
  for (const s of armed) {
    if (!tk && !CV.shot && ML.s === 'l' + s.sid) { const d = lnGeo(s, list); if (d) { /* « Graph » d'une entrée armée : SON stop et SON objectif, comme dans le ticket */
      const K = s.lk || {}, base = lnPx(d, PW), gS = K.sl && lkGeo(K.sl, inst), gT = K.tp && lkGeo(K.tp, inst), tp = lnTpD(s), pS = gS ? lnPx(gS, PW) : ordNum(s.slD) > 0 ? lnPxOff(base, -s.side * s.slD) : null, pT = gT ? lnPx(gT, PW) : tp > 0 ? lnPxOff(base, s.side * tp) : null;
      if (pS) lnBand(x, base, pS, 'rgba(255,92,108,.12)'); if (pT) lnBand(x, base, pT, 'rgba(59,199,139,.10)'); lnStroke(x, base, ORC.pend, 2.4);
      const nm = (q, c, t) => { if (!q) return; lnStroke(x, q, c, 1.8, [7, 4]); const v = lnAt(t === 'Stop' && gS ? gS : t === 'TP' && gT ? gT : d, cvTIdx(cvIdx(PW - 8)), inst) + (t === 'Stop' && !gS ? -s.side * s.slD : t === 'TP' && !gT ? s.side * tp : 0); if (!Number.isFinite(v)) return; const w = x.measureText(t).width + 12, yy = cvYp(v); x.fillStyle = '#111c2df2'; cvRR(x, PW - w - 6, yy - 9, w, 18, 6); x.fill(); x.fillStyle = c; x.fillText(t, PW - w, yy + .5); };
      nm(pS, ORC.sl, 'Stop'); nm(pT, ORC.tp, 'TP');
    } }
    const d = lnGeo(s, list), L = d ? lnAt(d, cvTIdx(cvIdx(PW - 8)), inst) : NaN; if (!Number.isFinite(L)) continue;
    const yy = cvYp(L), lab = `${s.side > 0 ? '▲' : '▼'} Attend : ${lnStateTxt(s, true).replace('☁️ ', '')}`, tw = x.measureText(lab).width + 12;
    const x0 = miX(yy - 23, yy - 4) || 8;
    x.fillStyle = '#111c2df2'; cvRR(x, x0, yy - 23, tw, 19, 6); x.fill();
    x.fillStyle = '#cfe4ff'; x.fillText(lab, x0 + 6, yy - 13);
  }
  x.restore();
}
/* une ligne par son identifiant : le trait, ou le bord d'un canal / triangle (« <trait>#0 », « #1 ») */
function lnFind(did, list, inst) {
  const [id, n] = String(did || '').split('#'), d = CV.ed && CV.ed.held && CV.ed.d.id === id ? CV.ed.orig : (list || []).find(x => x.id === id); if (!d) return null; /* ligne armée tenue au doigt : l'ordre reste où il est (75-ligne-armee.js) */
  return lnLong(n === undefined ? (cvIsLine(d) ? d : null) : cvEdges(d, inst)[+n] || null);
}
/* QUAND LA LIGNE FINIT (29/12, 20 h 51, sa règle)
   · Oblique, canal : pour un ordre, ils continuent tout seuls vers la droite, même angle. Son trait n'est pas modifié : il est dessiné long tant qu'un ordre ou le ticket s'en sert (`cvLong`), puis redevient court.
   · Triangle, biseau : finis à leur pointe (`tip`). Un ordre qui attend et s'en sert, pour l'entrée, le stop OU l'objectif, se désactive (`lkFin`) ; en position, stop et objectif restent au dernier prix, le suiveur continue. */
const lnLong = l => { if (!l || l.type !== 'seg' || l.tip || cvExt(l) >= 1) return l; const g = { ...l, ext: 1 }; return g.a.t > g.b.t ? cvNorm(g) : g; };
const LN_FIG = /^(biseau|triangle)/, lnEndC = new Map();
/* l'heure où cette ligne finit (Infinity = jamais), en temps de cotation */
function lnEnd(g, inst) {
  if (!g || g.type !== 'seg' || !g.b || cvExt(g) >= 1) return Infinity; const k = [inst, g.a.t, g.b.t, g.kb, Math.floor(Date.now() / 6e4)].join('|'); if (lnEndC.has(k)) return lnEndC.get(k);
  const ab = lnOpenMs(g.a.t, g.b.t, inst), need = ab * Math.max(1, Number(g.kb) || 1), at = t => lnOpenMs(g.a.t, t, inst); let r = Infinity;
  if (ab > 0) { let lo = g.b.t, w = 864e5; while (at(lo + w) < need && w < 400 * 864e5) w *= 2; if (at(lo + w) >= need) { let hi = lo + w; while (hi - lo > 1000) { const m = (lo + hi) / 2; if (at(m) < need) lo = m; else hi = m; } r = hi; } }
  if (lnEndC.size > 80) lnEndC.clear(); lnEndC.set(k, r); return r;
}
const lnFin1 = (g, inst) => { if (!g || !LN_FIG.test(g.nm || '')) return null; const t = lnEnd(g, inst); return Number.isFinite(t) ? { t, nm: g.nm.split(' ')[0] } : null; };
/* la première figure qui finit parmi les lignes du stop et de l'objectif : { t : quand, nm : biseau ou triangle } ; null = aucune */
function lkFin(K, inst, exit) { return ['sl', 'tp'].map(k => !K || !K[k] || K[k].fix || (k === 'tp' && exit && exit.m !== 'tp') ? null : lnFin1(lkGeo(K[k], inst), inst)).filter(Boolean).sort((a, b) => a.t - b.t)[0] || null; }
const lnFinSay = nm => `Ton ${nm} est fini : entrée désactivée`;
const lnFinWhen = t => t - Date.now() < 6 * 864e5 ? gfClk(t) : `le ${new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
/* la vraie raison quand c'est la figure qui a fini, avec les mêmes mots pour l'appli et le robot */
const lnFinWhy = (s, why) => { const g = s && s.geo; return why === LN_WHY.l() && g && LN_FIG.test(g.nm || '') ? lnFinSay(g.nm.split(' ')[0]) : why === LN_WHY.e() && s && s.fin && Date.now() > s.exp - 36e5 - 6e4 ? lnFinSay(s.fin) : why; };
/* durée d'une entrée : la sienne, ou la fin de la figure de son stop ou de son objectif si elle vient avant (figure déplacée = recalculé) */
function lnFinExp(s) { const e0 = s.exp0 || s.exp, F = lkFin(s.lk, s.inst, s.exit), E = F && lnFin1(lnGeo(s), s.inst), on = !!F && F.t < e0 && !(E && E.t <= F.t + 6e4), /* l'entrée est sur la même figure : elle finit déjà avec elle, à la minute */ exp = on ? F.t : e0; return Math.abs(exp - s.exp) > 6e4 || (on ? F.nm : '') !== (s.fin || '') ? { exp, exp0: e0, fin: on ? F.nm : '' } : null; }
/* géométrie à jour d'une ligne (si tu la déplaces, l'entrée suit) ; sinon celle gardée à l'armement */
function lnGeo(s, list) { return lnFind(s.did, list || (CV.drAll || {})[s.inst] || [], s.inst) || s.geo || null; }
const lnCopy = d => ({ type: d.type, a: { ...d.a }, b: d.b ? { ...d.b } : null, ka: d.ka, kb: d.kb, ext: d.ext, tol: d.tol, ut: d.ut, id: d.id, ...(d.nm ? { nm: d.nm } : {}) });
const lnIc = g => !g ? '📏' : g.type === 'h' ? (g.nm ? '▭' : '―') : /^canal/.test(g.nm || '') ? '▱' : g.nm ? '△' : '╱';
const lnName = g => !g ? 'ligne' : g.px ? 'ton prix' : `${lnIc(g)} ${g.nm || (g.type === 'h' ? 'horizontale' : 'oblique')}`;
const lnGn = g => g && g.px ? 'ton prix' : `${(g && g.nm) || (g && g.type === 'h' ? 'horizontale' : 'oblique')} ${(g && g.ut) || ''}`.trim();
/* la ligne choisie doit passer par maintenant : trop courte, elle continue vers la droite pour l'ordre (`lnLong`) ; null = impossible */
function lnReach(l, inst) {
  const L = (CV.drAll || {})[inst] || [], [id, n] = String(l.id).split('#'), d = L.find(x => x.id === id); if (d && d.x0 !== undefined) { delete d.x0; cvDrSave(); } /* un ancien prolongé, choisi ici : il ne raccourcira plus (69-etats.js) */
  const now = Date.now(), ok = x => x && Number.isFinite(lnAt(x, now, inst)), g = (d && lnFind(l.id, L, inst)) || l; if (ok(g)) return g;
  if (!d || now < Math.min(d.a.t, d.b ? d.b.t : Infinity)) { toast('Cette ligne ne commence pas encore : choisis-en une qui passe par maintenant.', true); return null; }
  { toast(d.type === 'tri' ? `La pointe de ce ${cvFig(d, inst)} est déjà passée : ce bord n’existe plus maintenant.` : 'Cette ligne ne passe pas par maintenant.', true); return null; }
}

/* ---------- niveaux accrochés à une ligne (`T.lk` = { price, sl, tp } → { did, geo }) ----------
   Entrée, stop ou objectif posés sur une horizontale, une oblique ou un bord de canal / triangle : le prix du niveau est celui de la ligne,
   maintenant, et il la suit. Dans la fiche : champs cachés tLnE / tLnS / tLnT (aLn… pour l'analyse), valables tant que le prix écrit n'a pas été changé à la main. */
const LK_LAB = { price: '➜ Entrée', sl: '⛔ Stop', tp: '🎯 Objectif' };
const lkRefOf = l => ({ did: l.id, geo: lnCopy(l) });
/* RESPIRATION (24/12, à sa demande) : le stop vise la ligne, mais se pose `m` points DERRIÈRE elle. `s` = de quel côté (−1 dessous pour un achat, +1 dessus pour une vente).
   La ligne lue partout (prix, dessin, suivi, marque du robot) est alors la sienne, décalée : le robot v3 n'a rien à apprendre, il reçoit la ligne déjà décalée. */
const lkShift = (g, k) => { const o = k && k.m > 0 ? k.m * (k.s || 0) : 0; return g && o ? { ...g, a: { ...g.a, p: g.a.p + o }, b: g.b ? { ...g.b, p: g.b.p + o } : null } : g; };
const lkRaw = (k, inst) => k ? lnGeo({ did: k.did, geo: k.geo, inst }) : null;
const lkGeo = (k, inst) => lkShift(lkRaw(k, inst), k);
const lkMTxt = (m, dg = 2) => ordFmt(m, m >= 10 && m % 1 === 0 ? 0 : Math.min(dg, m < 1 ? dg : 1)).replace(/,0$/, '');
const lkMemo = new Map();
function lkAt(k, inst, t) { /* prix de la ligne maintenant (gardé 5 s : appelé à chaque image) */
  const g = lkGeo(k, inst); if (!g) return NaN; if (g.type === 'h') return g.a.p;
  const now = t || Date.now(); if (t) return lnAt(g, t, inst);
  const key = [inst, g.a.t, g.a.p, g.b.t, g.b.p, g.ka, g.kb, g.ext, Math.floor(now / 5000)].join('|'), C = lkMemo.get(g.id); if (C && C.key === key) return C.v;
  const v = lnAt(g, now, inst); if (lkMemo.size > 100) lkMemo.clear(); lkMemo.set(g.id, { key, v }); return v;
}
const lkSame = (a, b) => !!a && !!b && a.did === b.did;
const lkPts = (v, dg) => v >= 10 ? Math.round(v * 10) / 10 : ordRound(v, dg);
/* le ticket suit ses lignes : appelé à chaque calcul */
function lkSync(T) {
  const K = T && T.lk; if (!K) return; const dg = T.spec ? ordDg(T.spec) : 2; T.lkEnd = '';
  for (const k of ['price', 'sl', 'tp']) { if (!K[k]) continue;
    if (k === 'sl' && K.sl.m > 0) { const raw = lkAt({ ...K.sl, m: 0 }, T.inst), e = ordNum(T.price), s = T.mode === 'plan' ? (Number.isFinite(e) && Number.isFinite(raw) ? -sgn2(e - raw) : 0) : -T.side || 0; if (K.sl.s !== s) K.sl = { ...K.sl, s }; } /* derrière la ligne : côté opposé à l'entrée */
    const v = lkAt(K[k], T.inst); if (Number.isFinite(v)) T[k] = ordInp(ordRaw(v, dg)); else if (!T.lkEnd) T.lkEnd = k; }
}
/* LE BON CÔTÉ (son retour du 25/12, 23 h 56) : une seule règle, quel que soit le geste (prix touché, ligne ou bord touché, ligne tracée, étiquette tirée).
   Vente : stop au-dessus de l'entrée, objectif dessous ; achat : l'inverse. Rend la phrase à dire, ou '' si c'est bon (ou pas encore jugeable). */
const lvRef = T => !T || !T.side ? NaN : T.ln ? lnAt(lnGeo(T.ln), Date.now(), T.inst) : ordState(T).ref;
function lvBad(T, k, v, ref) {
  if (k !== 'sl' && k !== 'tp' || !T.side || !Number.isFinite(v)) return '';
  if (T.mode === 'plan' && (k === 'sl' || !Number.isFinite(ordNum(T.sl)))) return ''; /* fiche : c'est le stop qui dit le sens */
  if (ref === undefined) ref = lvRef(T); if (!Number.isFinite(ref)) return '';
  if ((k === 'sl' ? -1 : 1) * T.side * (v - ref) > 0) return '';
  const up = (k === 'sl') !== (T.side > 0); return `${LK_LAB[k]} ${up ? 'au-dessus de' : 'sous'} ${T.ln ? 'ta ligne d’entrée' : 'l’entrée'} pour ${T.side > 0 ? 'un achat' : 'une vente'} : touche de l’autre côté.`;
}
/* accroche un niveau du ticket à une ligne ; faux = refusé (le ticket attend toujours) */
function lkSet(T, k, l) {
  const other = k !== 'price' && (T.ln ? T.ln.did : T.lk.price && T.lk.price.did);
  if (other === l.id) { toast('C’est déjà ta ligne d’entrée : choisis-en une autre.', true); return false; }
  const g = lnReach(l, T.inst); if (!g) return false;
  { const bad = lvBad(T, k, lkAt(lkRefOf(g), T.inst)); if (bad) { ordVib(20); toast(bad, true); return false; } }
  T.lk = { ...T.lk, [k]: lkRefM(T, k, g) }; T.state = ''; lkSync(T); return true;
}
const sgn2 = v => v > 0 ? 1 : v < 0 ? -1 : 0;
/* stop posé sur une ligne : la respiration du ticket, sinon la dernière choisie sur cet instrument (rien tant qu'il n'en a pas choisi) */
const lkRefM = (T, k, l) => { const m = k !== 'sl' ? 0 : T.lk.sl ? Number(T.lk.sl.m) || 0 : Number((CT.lkM || {})[String(T.inst).toUpperCase()]) || 0; return m > 0 ? { ...lkRefOf(l), m } : lkRefOf(l); };
let lkMT = 0;
function lkSetM(T, m) { /* change la respiration ; retenue pour cet instrument */
  if (!T || !T.lk || !T.lk.sl) return; m = Number.isFinite(m) && m > 0 ? +m.toFixed(6) : 0; T.lk = { ...T.lk, sl: { ...T.lk.sl, m } }; if (T.state === 'err') T.state = '';
  clearTimeout(lkMT); const i = String(T.inst).toUpperCase(); lkMT = setTimeout(() => { if ((CT.lkM || {})[i] !== m) ctSave({ lkM: { ...(CT.lkM || {}), [i]: m } }).catch(() => { }); }, 600);
}
/* de combien les mèches ont déjà dépassé cette ligne sans la casser (bougies affichées) : le repère pour choisir. Vente : l'écart achat / vente en plus, son stop se déclenche au prix acheteur. */
function lkWick(T) {
  if (typeof CV === 'undefined' || !CV.on || !CV.bars.length || !T.lk.sl || !T.spec || String(CV.inst).toUpperCase() !== String(T.inst).toUpperCase()) return null;
  const g = lkRaw(T.lk.sl, T.inst); if (!g) return null; lkSync(T); const raw = lkAt({ ...T.lk.sl, m: 0 }, T.inst), d = T.mode === 'plan' ? sgn2(ordNum(T.price) - raw) : T.side; if (!d) return null;
  const P = cvPer(CV.ut), E = lnEvents(g, CV.bars, P, T.inst), n = E.brk ? E.nR : E.n; if (E.side !== d || n < 2) return null;
  let pen = 0; for (let i = E.brk ? E.brk.i + 1 : 0; i < CV.bars.length; i++) { const b = CV.bars[i]; if (g.type === 'h' && b.t < g.a.t - P) continue; const L = lnAt(g, b.t + P / 2, T.inst); if (Number.isFinite(L)) pen = Math.max(pen, d > 0 ? L - b.l : b.h - L); }
  const q = ordQuote(T.spec.id), st = Math.max(10 ** -ordDg(T.spec), ordStep(T.spec, raw) / 5); /* au point près : le chiffre affiché doit être vrai */ if (d < 0 && q.ask > q.bid) pen += q.ask - q.bid;
  return { n, pen, v: pen > 0 ? +(Math.ceil(pen / st - 1e-6) * st).toFixed(6) : 0 };
}
function lkOff(T, k) { if (!T.lk || !T.lk[k]) return false; lkSync(T); const K = { ...T.lk }; delete K[k]; T.lk = K; return true; }
/* fiche et analyse : la ligne est gardée à côté du prix ; prix, instrument ou ligne changés à la main = le prix seul compte */
function lkForm(F, k) {
  try { const o = JSON.parse($(F.ln[k]).value || 'null'); return o && o.did && String(o.inst).toUpperCase() === String($(F.inst).value).trim().toUpperCase() && ordNum($(F[k]).value) === ordNum(o.v) ? { did: o.did, geo: o.geo, ...(o.m > 0 ? { m: o.m, s: o.s } : {}) } : null; } catch (e) { return null; }
}
function lkWrite(F, k, ref, inst) {
  const el = $(F.ln[k]), g = ref && lkRaw(ref, inst), s = g ? JSON.stringify({ did: ref.did, geo: lnCopy(g), inst, v: $(F[k]).value, ...(ref.m > 0 ? { m: ref.m, s: ref.s } : {}) }) : ''; if (el.value === s) return false; el.value = s; return true;
}
const lkBadge = (F, k) => { const f = lkForm(F, k), g = f && lkGeo(f, String($(F.inst).value).trim()); return g ? `${lnIc(g)} ${g.ut}${f.m > 0 ? ' +' + lkMTxt(f.m) : ''}` : ''; };
const lkNoFix = K => Object.fromEntries(Object.entries(K || {}).filter(([, v]) => !(v && v.fix)));
/* les lignes du stop et de l'objectif (s.lk) */
const lkGeos = s => s.lk ? [lkGeo(s.lk.sl, s.inst), lkGeo(s.lk.tp, s.inst)] : [];
/* ce qui part avec l'ordre : les lignes à suivre ensuite (27-suivi-lignes.js) */
const lkFol = (K, exit, D0) => { const f = {}; if (K && K.sl) f.sl = K.sl; if (K && K.tp && (!exit || exit.m === 'tp')) f.tp = K.tp; return f.sl || f.tp ? { ...f, D0 } : undefined; };
/* tracés à l'écran : une ligne, un prix fixe, une zone entre deux */
function lnPx(g, PW) { if (g.type === 'h') return lnPxFlat(g.a.p, PW); const s = cvSegPx(g), [p, q] = s.s0[0] <= s.s1[0] ? [s.s0, s.s1] : [s.s1, s.s0]; return { x0: p[0], y0: p[1], x1: q[0], y1: q[1] }; }
const lnPxFlat = (p, PW) => ({ x0: 0, y0: cvYp(p), x1: PW, y1: cvYp(p) });
const lnPxOff = (A, off) => { const dy = cvYp(off) - cvYp(0); return { ...A, y0: A.y0 + dy, y1: A.y1 + dy }; };
const lnYat = (A, px) => A.y0 + (A.y1 - A.y0) * (px - A.x0) / ((A.x1 - A.x0) || 1);
function lnBand(x, A, B, col) { const a = Math.max(A.x0, B.x0, -60), b = Math.min(A.x1, B.x1, CV.w + 60); if (!(b > a)) return; x.beginPath(); x.moveTo(a, lnYat(A, a)); x.lineTo(b, lnYat(A, b)); x.lineTo(b, lnYat(B, b)); x.lineTo(a, lnYat(B, a)); x.closePath(); x.fillStyle = col; x.fill(); }
/* entre la ligne et le stop : la respiration, hachurée */
function lkBand(x, k, inst, PW) {
  const g = lkRaw(k, inst), h = lkGeo(k, inst); if (!g || !h || g === h) return; const A = lnPx(g, PW), B = lnPx(h, PW); lnBand(x, A, B, 'rgba(255,92,108,.16)');
  const a = Math.max(A.x0, 0), b = Math.min(A.x1, PW); x.save(); x.strokeStyle = 'rgba(255,140,150,.5)'; x.lineWidth = 1; x.setLineDash([]); x.beginPath(); for (let i = Math.ceil(a / 9) * 9; i < b; i += 9) { x.moveTo(i, lnYat(A, i)); x.lineTo(i, lnYat(B, i)); } x.stroke(); x.restore();
}
function lnStroke(x, A, col, w, dash) { x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash || []); x.beginPath(); x.moveTo(A.x0, A.y0); x.lineTo(A.x1, A.y1); x.stroke(); x.setLineDash([]); }

/* ---------- barre du trait sélectionné : passages, tolérance, entrée ---------- */
function lnSelAct(k, d, L) {
  if (k === 'pass') { if (d.pass) delete d.pass; else d.pass = true; cvDrSet(L); toast(d.pass && cvIsBox(d) ? 'Passages affichés : chaque retour dans la zone.' : d.pass ? `①②③ Passages affichés · contact à ±${ordFmt(lnTol(d), lnTol(d) < 1 ? 2 : 0)} pts` : 'Passages masqués.'); return true; }
  if (k === 'tol-' || k === 'tol+') { const t = lnTol(d), st = lnNice(t / 4); d.tol = Math.max(st, +(t + (k === 'tol+' ? st : -st)).toFixed(6)); cvDrSet(L); LN.ev = {}; return true; }
  if (k === 'lnent') {
    if (!ordOn()) { toast('Connecte d’abord ton compte : Réglages → cTrader.', true); return true; }
    if (!OR.sheet) ordOpen({ inst: CV.inst, from: 'free' });
    { const l = cvLineOf(d, CV.selEdge); if (l) lnBind(OT, l); } return true;
  }
  return false;
}

/* ---------- ticket : mode « sur une ligne » ---------- */
function lnBind(T, d) {
  if (!T || !cvIsLine(d)) return;
  d = lnReach(d, T.inst); if (!d) return;
  for (const k of ['sl', 'tp']) if (T.lk && T.lk[k] && T.lk[k].did === d.id) lkOff(T, k); /* la ligne d'entrée ne peut pas être aussi le stop */
  const fresh = !T.ln; lnMake(T, d);
  const q = T.spec ? ordQuote(T.spec.id) : {}, mid = (q.bid + q.ask) / 2, L = lnAt(d, Date.now(), T.inst);
  OR.fit = null; /* échelle du graphique recalée une fois sur la nouvelle ligne */
  if (Number.isFinite(L) && Number.isFinite(mid) && !T.fid) lnAutoSide(T, L, mid);
  if (fresh && !T.plan && T.side && Number.isFinite(L)) { /* stop et objectif déjà placés à un prix : ils restent là, comptés depuis la ligne */
    const dg = T.spec ? ordDg(T.spec) : 2, D = T.side * (L - ordNum(T.sl)), G = T.side * (ordNum(T.tp) - L); if (D > 0) T.ln.slD = String(lkPts(D, dg)); if (G > 0) T.ln.tpD = String(lkPts(G, dg)); else if (D > 0) T.ln.tpD = String(2 * lkPts(D, dg));
  }
  T.pick = ''; T.foc = 'price'; T.state = ''; T.typeAuto = false; /* comment entrer et jusqu'à quand : sous les yeux tout de suite */
  if (CV.on && CV.sel) { CV.sel = null; cvDrChrome(); } /* elle est devenue l'entrée : sa barre de réglages s'en va, le bas du graphique se revoit (29/12) */
  ordRender(); ordChartDirty(); ordVib(12);
  toast(`📏 Entrée sur ${lnName(d)} ${d.ut} : choisis contact, cassure ou retour.`);
}
/* réglages d'une entrée sur ligne (sans rien afficher : sert aussi au ticket ouvert depuis une fiche) */
function lnMake(T, d) {
  const prev = T.ln || {};
  /* stop et objectif en POINTS depuis la ligne, indépendants : régler l'un ne bouge jamais l'autre (le R s'affiche à côté) */
  T.ln = { did: d.id, geo: { ...lnCopy(d), ...(d.px ? { px: 1 } : {}) }, kind: prev.kind || (T.wait ? 'retest' : 'touch'), ut: prev.ut || (LN_UTS.includes(utNear(CV.ut)) ? utNear(CV.ut) : 'M15'), minN: prev.minN || 0, exp: prev.exp || 24, slD: prev.slD || '', tpD: prev.tpD || '' };
  if (!T.ln.slD) { /* par défaut : les distances de la fiche, sinon stop = 3 × la tolérance de contact et objectif = 2 × le stop */
    const pe = T.plan && ordNum(T.plan.entry), ps = T.plan && ordNum(T.plan.sl), pt = T.plan && ordNum(T.plan.tp);
    T.ln.slD = Number.isFinite(pe) && Number.isFinite(ps) ? String(+Math.abs(pe - ps).toFixed(6)) : String(3 * lnTol(d));
    if (!T.ln.tpD) T.ln.tpD = Number.isFinite(pt) && Number.isFinite(pe) ? String(+Math.abs(pt - pe).toFixed(6)) : String(2 * ordNum(T.ln.slD));
  }
  lnKeep(T, d);
}
/* PRIX FIXES = PRIX FIXES (28/12, sa règle : « quand j'indique une entrée et un stop fixe… »). Stop et objectif écrits à un prix dans la fiche : ils restent à CE prix, même si l'entrée est sur une oblique.
   Écrits comme une horizontale (`fix`), donc l'appli et le robot recomptent la distance. Seule limite : jamais plus loin de l'entrée que le risque accepté à l'armement. */
function lnKeep(T, d) {
  if (!T.plan || T.ln.geo.px) return; const L = lnAt(d, Date.now(), T.inst); if (!Number.isFinite(L)) return;
  for (const k of ['sl', 'tp']) { const v = ordNum(T.plan[k]); if ((T.lk || {})[k] || !Number.isFinite(v) || !T.side || (k === 'sl' ? 1 : -1) * T.side * (L - v) <= 0) continue; T.lk = { ...T.lk, [k]: { did: 'fixe', fix: 1, geo: { type: 'h', id: 'fixe', ut: d.ut, a: { t: Date.now(), p: v } } } }; }
}
/* « après un signal » et un prix d'entrée écrit : une clôture du bon côté de TON prix, puis l'ordre attend CE prix. Pas de retour = pas de position */
function lnPrice(T, p) { lnMake(T, { type: 'h', id: 'prix', px: 1, ut: 'M15', a: { t: Date.now(), p } }); }
/* sens logique : au contact on achète un support (prix au-dessus), sur cassure on vend la cassure d'un support */
function lnAutoSide(T, L, mid) { const above = mid > L; T.side = T.ln.kind === 'touch' ? (above ? 1 : -1) : (above ? -1 : 1); }
function lnUnbind(T) { T.ln = null; const e = T.plan ? ordNum(T.plan.entry) : NaN; T.type = Number.isFinite(e) ? 'px' : 'mkt'; if (T.type === 'px') T.price = ordInp(T.plan.entry); T.lk = lkNoFix(T.lk); /* venu d'une fiche : retour à SON prix, jamais au marché */ T.foc = 'price'; ordRender(); ordChartDirty(); }
/* état du ticket en mode ligne (appelé par ordState) */
function lnTicket(T) {
  const d = lnGeo(T.ln), now = Date.now(), L = d ? lnAt(d, now, T.inst) : NaN, K = T.lk || {}, dg = T.spec ? ordDg(T.spec) : 2;
  /* stop / objectif sur leur propre ligne : la distance est l'écart entre les deux lignes, maintenant */
  const vs = K.sl ? lkAt(K.sl, T.inst) : NaN, vt = K.tp ? lkAt(K.tp, T.inst) : NaN;
  if (Number.isFinite(L)) { if (Number.isFinite(vs)) T.ln.slD = String(lkPts(Math.abs(L - vs), dg)); if (Number.isFinite(vt)) T.ln.tpD = String(lkPts(Math.abs(vt - L), dg)); }
  const slD = ordNum(T.ln.slD), tpD = lnTpD(T.ln), tpR = slD > 0 && tpD > 0 ? tpD / slD : NaN;
  const q = T.spec ? ordQuote(T.spec.id) : {}, s = T.side, px = s > 0 ? q.ask : q.bid, tol = d ? lnTol(d) : 0, warn = [], miss = [];
  if (!d) miss.push('Ligne introuvable');
  else if (!Number.isFinite(L)) miss.push('La ligne ne passe pas par maintenant (hors de sa longueur)');
  if (!(slD > 0)) miss.push('Indique la distance du stop (pts)');
  if (s && Number.isFinite(L)) {
    if (Number.isFinite(vs) && s * (L - vs) <= 0) miss.push(`Stop du mauvais côté : ${s > 0 ? 'sous' : 'au-dessus de'} ta ligne d’entrée`);
    if (Number.isFinite(vt) && T.exit.m === 'tp' && s * (vt - L) <= 0) miss.push(`Objectif du mauvais côté : ${s > 0 ? 'au-dessus de' : 'sous'} ta ligne d’entrée`);
  }
  if (s && Number.isFinite(L) && Number.isFinite(px)) {
    const beyond = s * (px - L); /* > 0 : du côté d'où l'on achète (au-dessus pour un achat au contact) */
    if (T.ln.kind === 'touch' && beyond < -tol) warn.push({ t: s > 0 ? 'Prix déjà sous la ligne : support cassé ?' : 'Prix déjà au-dessus : résistance cassée ?', heavy: 1 });
    if (T.ln.kind === 'break') { const far = slD > 0 && lnFar(px, L, slD), pt = v => ordFmt(v, v >= 10 ? 0 : Math.min(dg, 1));
      warn.push(far ? { t: `Prix déjà à ${pt(Math.abs(px - L))} pts de ta ligne : en Cassure, rien ne partira`, heavy: 1, act: 'lnret', al: 'Retour' } : { t: `Entre au marché après la clôture ${T.ln.ut}, pas à ton prix. Rien au-delà de ${pt(slD)} pts${K.sl || (T.ln.geo.px && T.plan && ordNum(T.plan.sl)) ? '. Stop à sa place, lot réduit s’il est plus loin' : ''}` });
      if (!far && beyond > tol) warn.push({ t: 'Prix déjà de l’autre côté : la cassure attendue est passée ?', heavy: 1 }); }
  }
  if (T.ln.kind === 'retest' && s) { const p = T.ln.geo.px ? 'ton prix' : 'ta ligne'; warn.push({ info: 1, t: `Attend une clôture ${T.ln.ut} ${s > 0 ? 'au-dessus de' : 'sous'} ${p}, puis entre à ${T.ln.geo.px ? 'ce prix' : 'son prix'}. Pas de retour : pas de position` }); }
  { const z = [d && lnFin1(d, T.inst), lkFin(K, T.inst, T.exit)].filter(Boolean).sort((a, b) => a.t - b.t)[0]; if (z && z.t < now + T.ln.exp * 36e5) warn.push({ info: 1, t: `Ton ${z.nm} finit ${lnFinWhen(z.t)} : l’entrée se désactivera là` }); }
  /* qui surveille : dit seulement quand ce n'est pas ce que tu attends */
  if (s && slD > 0) { const sp = spWide('tk', T.spec && T.spec.id, slD); if (sp) warn.push({ t: `Spread de ${spPts(sp)} pts, plus du quart de ton stop ${ordRobotAlive() && !ordRobot5() ? '' : ' : l’entrée attendra qu’il se calme'}` }); }
  if (T.ln.kind === 'break' && ordRobotAlive() && !ordRobot8()) warn.push({ t: 'Cassure surveillée seulement appli ouverte : robot à mettre à jour (version 11)' });
  if (!ordRobotAlive() && CT.robotSeen) warn.push({ t: 'Robot arrêté : surveillée seulement appli ouverte' });
  if (ordRobotAlive() && !ordRobotFol() && (K.sl || (K.tp && T.exit.m === 'tp'))) warn.push({ info: 1, t: 'Appli fermée : stop et objectif gardent leur dernière distance' });
  return { L, slD, tpD, tpR, tol, d, miss, warn };
}
/* objectif en points (anciens réglages en R convertis) */
const lnTpD = o => { const d = ordNum(o.tpD); if (Number.isFinite(d)) return d; const r = ordNum(o.tpR), s = ordNum(o.slD); return r > 0 && s > 0 ? r * s : NaN; };
const lnMinTxt = n => n > 0 ? `dès le ${n === 1 ? '1ᵉʳ' : n + 'ᵉ'} passage` : 'au prochain contact';
function lnTicketHtml(T) {
  if (T.ln.tpD == null && T.ln.tpR) T.ln.tpD = String(lnTpD(T.ln)); /* brouillon d'avant : objectif en R converti en points */
  const l = T.ln, k = l.kind, b = (key, v, lab) => `<button type="button" data-ln="${key}" data-v="${v}" class="${String(l[key]) === String(v) ? 'on' : ''}">${lab}</button>`;
  const opt = k === 'touch' ? ['Passage', `${b('minN', 0, 'Prochain')}${[2, 3, 4].map(n => b('minN', n, n + 'ᵉ')).join('')}`] : ['Clôture', LN_UTS.map(u => b('ut', u, u)).join('')];
  const way = ordRobotAlive() && lnRobOk({ kind: k }) ? ['cloud', 'par le robot'] : ['phone', 'appli ouverte'];
  /* trois façons d'entrer, dessinées (‹ = revenir à « au marché / à un prix ») ; puis quand, et jusqu'à quand */
  return `<div class="ln-kind"><button type="button" class="bk" data-or="lnoff" aria-label="Ne plus entrer sur une ligne">${cvIc('chev')}</button>${[['touch', 'Contact'], ['break', 'Cassure'], ['retest', 'Retour']].map(([v, lab]) => `<button type="button" data-ln="kind" data-v="${v}" class="${k === v ? 'on' : ''}">${cvIc(({ touch: 'touch', break: 'brk', retest: 'back' })[v])}${lab}</button>`).join('')}</div>
    <div class="ln-opts"><div><small>${opt[0]}</small><span>${opt[1]}</span></div><div><small>Valable ${cvIc(way[0])}${way[1]}</small><span>${LN_EXP.map(([h, lab]) => b('exp', h, lab)).join('')}</span></div></div>`;
}
/* clics du mode ligne (renvoie vrai si traité) */
function lnClick(b) {
  const T = OT; if (!T) return false;
  if (b.dataset.ln) {
    const k = b.dataset.ln, v = b.dataset.v;
    T.ln[k] = k === 'kind' || k === 'ut' ? v : Number(v); if (k === 'kind') T.ln.me = 1; /* choisi par lui : « Cassure » n'arrive jamais autrement */
    if (k === 'kind') { const d = lnGeo(T.ln), q = T.spec ? ordQuote(T.spec.id) : {}, L = d ? lnAt(d, Date.now(), T.inst) : NaN; if (!T.fid && Number.isFinite(L)) lnAutoSide(T, L, (q.bid + q.ask) / 2); }
    ordVib(6); ordRenderNew(); return true;
  }
  if (b.dataset.or === 'lnret' && T.ln) { T.ln.kind = 'retest'; T.ln.me = 1; ordVib(10); ordRenderNew(); ordChartDirty(); return true; }
  if (b.dataset.or === 'lnoff') { lnUnbind(T); return true; }
  return false;
}
function lnPassTxt(T) {
  if (!T.ln || typeof CV === 'undefined' || !CV.on || String(CV.inst).toUpperCase() !== String(T.inst).toUpperCase()) return '';
  const d = lnGeo(T.ln); if (!d) return '';
  const r = lnEvents(d, CV.bars, cvPer(CV.ut), T.inst);
  return r.brk ? `, cassée${r.nR ? `, ${r.nR} retour${r.nR > 1 ? 's' : ''}` : ''}` : `, ${r.n} passage${r.n > 1 ? 's' : ''} en ${CV.ut}`;
}

/* ---------- armement ---------- */
/* CASSURE TROP LOIN (28/12, son accord : « Oui, fait tout, même le robot ») : prix plus loin de la ligne que la distance du stop = rien ne part. Le robot v8 fait le même calcul (`LineStep`) ;
   un robot plus ancien ne le connaît pas : une cassure ne lui est plus confiée, l'appli la garde. */
const lnFar = (px, L, slD) => Number.isFinite(px) && Number.isFinite(L) && ordNum(slD) > 0 && Math.abs(px - L) > ordNum(slD);
/* Robot v10 : à la minute, rien de tout ça. Avant lui, le robot compte la durée en heures entières. Biseau du stop ou de l'objectif qui finit dans moins d'une heure : l'appli garde l'entrée (sur une horizontale, l'ordre est chez cTrader avec sa vraie heure de fin). Plus d'une heure : le robot arrondit AVANT la fin, jamais après (`lnPlanComment`) */
const lnFinNear = x => { const s = x.ln && x.ln.armT ? x.ln : x; return !!s.fin && s.exp - s.armT < 36e5 && !ordRobot10(); }; /* x : une entrée sur ligne, ou en réserve */
const lnPlanNew = o => !ordRobot10() && /\/~/.test(ordCmt(o)); /* durée en minutes, et un robot plus ancien est revenu : il ne sait pas la lire, l'appli reprend l'entrée */
const lnRobOk = s => (s.kind !== 'break' || ordRobot8()) && !lnFinNear(s) && !(s.kind === 'px' && !ordRobot10() && lkFin(s.lk, s.inst, s.exit)); /* à un prix, en réserve : une fois armé par le robot, l'ordre n'aurait plus d'heure de fin */
/* CASSURE EN RETARD (28/12) : plus de 5 min après la clôture, elle ne part plus (avant : jusqu'à une bougie entière, 3 h en H3) */
const LN_LATE = 5 * 6e4;
/* pourquoi une entrée s'arrête : les MÊMES mots que ce soit l'appli ou le robot. Le robot v8 écrit la lettre (et ses chiffres) dans une marque « TP-suit <cid> F=<lettre>,… » avant de retirer l'ordre */
const LN_WHY = {
  e: () => '⌛ Entrée sur ligne expirée', l: () => 'La ligne s’arrête ici', p: () => '💥 Cassure passée depuis plus de 5 min (appli ou robot arrêté, ou spread trop large) : pas d’entrée en retard',
  r: () => '💥 Cassure ratée : le prix est revenu de l’autre côté, rien n’est parti', t: (a, b) => `💥 Cassure trop loin de ta ligne (${a} pts, limite ${b}) : rien n’est parti`,
  a: () => '↩ Cassure ratée : clôture revenue de l’autre côté', c: (a, b, sd) => `Clôture ${sd > 0 ? 'sous le support' : 'au-dessus de la résistance'} : contact annulé`, n: n => `Le ${n}ᵉ passage a déjà eu lieu sans toi`,
  m: a => `Ton stop serait à ${a} pts de l’entrée, trop pour le plus petit lot. Rien n’est parti`, o: () => '💥 Cassure : le prix est déjà à ton objectif, rien n’est parti',
  d: () => 'En double chez cTrader : le robot l’a retirée'
};
const LN_BAD = ['r', 'a', 'c'];
const lnTrace = cid => cid && Object.values(OR.ord).find(o => ordCmt(o).startsWith(`TP-suit ${cid} F=`));
const lnTraceWhy = (o, sd) => { const [k, a, b] = ordCmt(o).split('F=')[1].split(','), n = v => ordFmt(Number(v), Number(v) >= 10 ? 0 : 1); return LN_WHY[k] ? { k, t: LN_WHY[k](k === 'n' ? a : a ? n(a) : '', b ? n(b) : '', sd) } : null; };
const lnActive = s => s && ['wait', 'placed', 'broken'].includes(s.state);
/* cassure depuis une fiche, sur « ton prix » : son stop et son objectif sont des prix, eux aussi (sur un trait, `lnKeep` les a déjà notés) */
function lnFixed(T, X) {
  const K = { ...(T.lk || {}) }, L = X.ln.L, d = X.d; if (!T.plan || !T.ln.geo.px) return K;
  for (const [k, D] of [['sl', X.ln.slD], ['tp', -X.ln.tpD]]) { const v = ordNum(T.plan[k]); if (!K[k] && Number.isFinite(v) && Math.abs(L - d * D - v) < 0.1) K[k] = { did: 'fixe', fix: 1, geo: { type: 'h', id: 'fixe', ut: 'M15', a: { t: Date.now(), p: v } } }; }
  return K;
}
/* l'entrée telle qu'elle sera surveillée (aussi gardée telle quelle en réserve, 64) */
function lnRec(T, X) {
  const d = lnGeo(T.ln), now = Date.now(), sid = 'ln' + now.toString(36) + Math.random().toString(36).slice(2, 5);
  const s = {
    sid, inst: T.inst, symId: X.S.id, did: d.id || T.ln.did, geo: { ...T.ln.geo, ...(d.a ? { type: d.type, a: { ...d.a }, b: d.b ? { ...d.b } : null, ka: d.ka, kb: d.kb, ext: d.ext, tol: d.tol, ut: d.ut, ...(d.nm ? { nm: d.nm } : {}) } : {}) },
    kind: T.ln.kind, ut: T.ln.kind === 'touch' ? (LN_UTS.includes(utNear(d.ut)) ? utNear(d.ut) : T.ln.ut) : T.ln.ut, minN: T.ln.kind === 'touch' ? T.ln.minN : 0,
    ...(sfPack(T) ? { sf: sfPack(T) } : {}), ag: T.ag, exp: now + T.ln.exp * 36e5, side: X.d, lot: X.lot, slD: X.ln.slD, tpD: T.exit.m === 'tp' && X.ln.tpD > 0 ? X.ln.tpD : 0, exit: T.exit, fid: T.fid && T.fid !== '__new' ? T.fid : '',
    exp0: now + T.ln.exp * 36e5, fin: '', lk: lkFol(T.ln.kind === 'break' ? lnFixed(T, X) : d.type === 'h' ? lkNoFix(T.lk) : T.lk, T.exit, X.ln.slD), slD0: X.ln.slD, state: 'wait', phase: T.ln.kind === 'retest' ? 'break' : '', orderId: '', cid: '', ordPx: NaN, at: new Date(now).toISOString(), armT: now, msg: ''
  };
  return { ...s, ...lnFinExp(s) };
}
async function lnArm(T, X) {
  { const a = X.ref; await fmFor(T.inst, lnGeo(T.ln), ...lkGeos({ lk: T.lk, inst: T.inst })); X = ordState(T); if (X.miss.length) throw new Error(X.miss[0]); if (Math.abs(X.ref - a) > Math.max(lnTol(lnGeo(T.ln)), X.ln.slD / 4)) throw new Error(`Un jour fermé vient d’être pris en compte : ta ligne est à ${ordFmt(X.ref, X.dg)}, pas à ${ordFmt(a, X.dg)}. Vérifie, puis maintiens à nouveau.`); }
  const s = lnRec(T, X), sid = s.sid, fits = rsFits(T, X);
  if (T.from === 'prep' && T.fid) {
    await saveTrade({ ordered: { kind: 'line', status: 'armed', cid: sid, orderId: '', price: ordRaw(X.ref, X.dg), lot: ordRaw(X.lot, 3), stop: ordRaw(X.ref - X.d * X.ln.slD, X.dg), target: T.exit.m === 'tp' && X.ln.tpD > 0 ? ordRaw(X.ref + X.d * X.ln.tpD, X.dg) : '', exit: T.exit, at: s.at, ln: { kind: s.kind, ut: s.ut, minN: s.minN, sid } } });
    s.fid = (trades.find(t => t.ctOrd && t.ctOrd.cid === sid) || {}).id || '';
  } else if (s.fid) await lnFiche(s, `🎯 Entrée sur ligne armée : ${LN_KIND[s.kind]} ${lnMinTxt(s.minN)}`, { status: 'armed', cid: sid, kind: 'line' });
  await duoSave(T, 's:' + sid); await hxSave(T, 's:' + sid);
  await ctSave({ orLines: { ...lnPrune(), [sid]: s } });
  if (fits) await rsTrack(T, X, { sid, fid: s.fid }).catch(() => { });
  let rob = false;
  if (typeof ordRobotAlive === 'function' && ordRobotAlive() && lnRobOk(s)) { try { await lnRobotPlace(s); rob = true; } catch (e) { await lnSave(s, { robotErr: Date.now(), msg: '☁️ Robot : ' + ordHuman(e) + ' · l’appli surveille tant qu’elle est ouverte' }); } }
  daRearmed(T); await gfSettle(T);
  T.state = 'done'; T.res = { kind: 'line', d: X.d, lot: X.lot, price: X.ref, sl: X.ref - X.d * X.ln.slD, tp: X.tp, fiche: !!s.fid, ln: s };
  ordDraftClear(ordSlot(T)); ordVib([30, 50, 30]); ordRenderNew();
  toast(`🎯 Elle attend ${s.geo.px ? 'ton prix' : 'ta ligne'} : ${LN_KIND[s.kind]} · valable ${LN_EXP.find(e => e[0] === T.ln.exp)?.[1] || ''}. ${rob ? '☁️ Le robot surveille, même appli fermée.' : 'L’appli surveille tant qu’elle est ouverte.'}`);
  ordEnsure(); gfSoon(); setTimeout(() => lnTick().catch(() => { }), 300);
}
function lnPrune() { /* on garde les terminées 3 jours pour l'historique de l'onglet */
  return Object.fromEntries(Object.entries((CT && CT.orLines) || {}).filter(([, s]) => lnActive(s) || s.state === 'held' || Date.now() - toTs(s.end || s.at) < 3 * 864e5));
}
async function lnSave(s, patch) {
  const A = { ...((CT && CT.orLines) || {}) }, cur = A[s.sid]; if (!cur) return s;
  if (!lnActive(cur) && patch.state && (lnActive(patch) || cur.state === 'filled' && patch.state !== 'filled')) return cur; /* terminée ou désarmée entre-temps : aucun traitement en retard ne la réarme, ni ne dit « expirée » celle qui est partie */
  if (Object.keys(patch).every(k => JSON.stringify(cur[k]) === JSON.stringify(patch[k]))) return cur; /* rien de neuf : pas d'écriture */
  A[s.sid] = { ...cur, ...patch }; await ctSave({ orLines: A }); return A[s.sid];
}
async function lnFiche(s, label, ctOrdPatch) {
  const t = s.fid && trades.find(x => x.id === s.fid); if (!t) return;
  const nowIso = new Date().toISOString(), u = { ...t, ctOrd: { ...(t.ctOrd || {}), ...(ctOrdPatch || {}) }, events: [...(t.events || []), ...(label ? [{ date: nowIso, label }] : [])], updated: nowIso };
  await dbPut('trades', u); upsert(trades, u);
}

/* ---------- surveillance (toutes les 15 s, appli visible) ---------- */
const lnList = () => Object.values((CT && CT.orLines) || {}).filter(lnActive);
async function lnBarsFor(s) {
  const key = s.symId + '|' + s.ut, P = cvPer(s.ut), C = LN.bars[key], now = Date.now();
  if (C && Math.floor(C.at / P) === Math.floor(now / P) && now - C.at < 6e4) return C.B;
  const sym = { id: s.symId }, c = await ordC();
  const B = await cvFetch(c, sym, s.ut, now + 6e4, 300);
  LN.bars[key] = { at: now, B }; return B;
}
async function lnTick() {
  if (LN.busy || !lnList().length || !ordOn() || ordHid()) return;
  LN.busy = true;
  try {
    if (typeof cvDrLoad === 'function') await cvDrLoad();
    if (!await arBefore()) return; /* ligne d'arrêt du jour d'abord (48-ligne-arret.js) */
    await ordC(); if (OR.rec !== OR.gen) return; /* positions et ordres pas encore relus : on n'agit pas à l'aveugle */
    await duoTick(); /* « une seule des deux » : la vraie raison d'abord */
    for (const s1 of lnList()) {
      let s0 = (CT.orLines || {})[s1.sid]; if (!lnActive(s0) || LN.off[s1.sid] || LN.rp[s1.sid] /* le ticket est en train de la confier au robot */ || (document.hidden && !s0.tb)) continue; /* remplie ou désarmée pendant qu'on s'occupait des autres */
      try {
        if (s0.quit) { await lnDisarm(s0.sid, ...s0.quit); continue; } /* désarmée par toi, mais un envoi pouvait encore arriver : on finit */
        if (s0.pk) { s0 = await lnParkFind(s0); if (!s0) continue; }
        if (ordNoLive() && !s0.robot && !s0.orderId && !(s0.cid && s0.sendAt)) { await lnSave(s0, { msg: ORD_NOLIVE }); continue; }
        if (!s0.robot && !s0.orderId && !(s0.cid && s0.sendAt) /* envoi sans réponse : son ordre est peut-être chez cTrader. `lnStep` le relit d'abord ; avant (29/12), le robot en posait un 2ᵉ */ && ['wait', 'broken'].includes(s0.state) && ordRobotAlive() && lnRobOk(s0) && !(Date.now() - (s0.robotErr || 0) < 10 * 6e4)) { /* robot (re)lancé : il prend le relais */
          try { await lnRobotPlace(s0); continue; }
          catch (e) { await lnSave(s0, { robotErr: Date.now(), msg: '☁️ Robot : ' + ordHuman(e) + ' · l’appli surveille tant qu’elle est ouverte' }); if (e.lost) continue; } /* réponse perdue : on relit d'abord */
        }
        await lnStep(CT.orLines[s0.sid] || s0);
      } catch (e) { if (!e.said) await lnSave(s0, { msg: ordHuman(e) }); }
    }
  } finally { LN.busy = false; ordRenderSoft(); ordChartDirty(); if (OR.c && ordHid()) ordDisconnect(); /* fini en arrière-plan : on coupe maintenant */ }
}
async function lnStep(s) {
  if (s.robot) return lnRobotObserve(s);
  const now = Date.now();
  if (s.rcid && lnPosOf(s.rcid)) return lnRobotFilled(s, lnPosOf(s.rcid)); /* entrée faite par le robot juste avant son arrêt */
  /* ordre qui n'attend plus (rempli ou expiré appli fermée), ou envoi resté sans réponse : on demande à cTrader AVANT de reposer quoi que ce soit */
  if (s.orderId ? !OR.ord[s.orderId] : s.cid && s.sendAt) { s = await lnResolve(s); if (!s) return; }
  if (s.orderId && lnPosOf(s.cid)) return lnSave(s, { msg: 'Remplie en partie : le reste attend au même prix' }); /* on ne déplace plus rien : une entrée = une position */
  { const x = lnFinExp(s); if (x) s = await lnSave(s, x); }
  if (now > s.exp) return lnStop(s, 'expired', LN_WHY.e());
  const d = lnGeo(s); if (!d) return lnStop(s, 'invalid', 'Ligne introuvable');
  if (d !== s.geo && JSON.stringify([d.a, d.b, d.ka, d.kb, d.ext, d.tol]) !== JSON.stringify([s.geo.a, s.geo.b, s.geo.ka, s.geo.kb, s.geo.ext, s.geo.tol])) s = await lnSave(s, { geo: lnCopy(d), koN: 0, koT: 0, koM: '' }); /* ligne déplacée : l'entrée suit */
  await fmFor(s.inst, d, ...lkGeos(s)); /* jours fermés d'abord : ils décalent une oblique */
  const L = lnAt(d, now, s.inst);
  if (!Number.isFinite(L)) { /* hors de la longueur de la ligne : finie (elle existait à l'armement) ou pas encore commencée */
    if (Number.isFinite(lnAt(d, s.armT, s.inst))) return lnStop(s, 'expired', LN_WHY.l());
    await lnCancelOrder(s); return lnSave(s, { msg: 'La ligne ne commence pas encore' });
  }
  await ordSpecById(s.symId); await ordSubNeeded();
  s = await lnLkFollow(s, L, lnTol(d) / 4);
  const B = await lnBarsFor(s), P = cvPer(s.ut), tol = lnTol(d), sd = s.side;
  /* bougies closes depuis l'armement */
  const closed = B.filter(b => b.t + P <= now && b.t + P > s.armT);
  const clo = b => { const Lc = lnAt(d, b.t + P, s.inst); return Number.isFinite(Lc) ? sd * (b.c - Lc) : NaN; }; /* > 0 : clôture du côté du sens (au-dessus pour un achat) */
  for (let i = 0; i < 12 && !(ordQuote(s.symId).ask > 0); i++) await new Promise(r => setTimeout(r, 250)); /* jamais d'ordre sans connaître le prix */
  const q = ordQuote(s.symId), px = sd > 0 ? q.ask : q.bid; if (!(px > 0)) return lnSave(s, { msg: 'Prix en direct en attente' });
  if (s.kind === 'break' || (s.kind === 'retest' && s.phase === 'break')) {
    const hit = closed.find(b => clo(b) > tol);
    if (!hit) return lnSave(s, { msg: '' });
    if (s.kind === 'break') {
      const back = sd * (q.bid - L) <= 0; /* clôture et ligne se comparent au prix de vente, comme les bougies */
      if (hit.t + P < now - LN_LATE) return lnStop(s, 'expired', s.koM ? 'cTrader a refusé l’entrée' : back ? LN_WHY.r() : LN_WHY.p());
      if (back) return lnSave(s, { msg: '💥 Cassure clôturée, mais le prix est revenu : rien ne part' }); /* il repasse la ligne dans les 5 min : elle compte encore */
      const far = s.slD0 || s.slD; /* la limite dite à l'armement, même si le stop suit une ligne depuis : l'appli et le robot ont la même au dixième près */
      if (lnFar(px, L, far)) { const n = v => ordFmt(v, v >= 10 ? 0 : 1); return lnStop(s, 'expired', LN_WHY.t(n(Math.abs(px - L)), n(far))); }
      { const sp = spWide(s.sid, s.symId, s.slD); if (sp) return lnSave(s, { msg: spMsg(sp) }); }
      return lnMarket(s, d, hit);
    }
    await lnFiche(s, `💥 Cassure clôturée en ${s.ut} : j’attends le retour sur la ligne`);
    toast(`💥 ${s.inst} : cassure clôturée en ${s.ut}, j’attends le retour sur la ligne.`); ordVib([20, 40, 20]);
    s = await lnSave(s, { phase: 'retest', state: 'broken', brkT: hit.t + P, msg: '' });
  }
  /* au contact (ou retour après cassure) : une clôture de l'autre côté de la ligne annule */
  const since = s.kind === 'retest' ? closed.filter(b => b.t + P > (s.brkT || 0)) : closed;
  if (since.some(b => clo(b) < -tol)) return lnStop(s, 'invalid', s.kind === 'retest' ? LN_WHY.a() : LN_WHY.c('', '', sd));
  if (s.kind === 'touch' && s.minN > 0 && !s.orderId) {
    const r = lnEvents(d, B, P, s.inst);
    if (r.n >= s.minN) return lnStop(s, 'expired', LN_WHY.n(s.minN));
    if (r.n < s.minN - 1) return lnSave(s, { msg: `${r.n} passage${r.n > 1 ? 's' : ''} fait${r.n > 1 ? 's' : ''} : j’attends le ${s.minN - 1 === 1 ? '1ᵉʳ' : (s.minN - 1) + 'ᵉ'} avant le tien` });
    if (!r.armed) return lnSave(s, { msg: `${r.n}ᵉ passage en cours : j’attends que le prix s’éloigne de la ligne` });
  }
  return lnLimit(s, d, L, px, tol);
}
/* que s'est-il passé pendant l'absence ? Jamais deux ordres pour une même entrée.
   position à notre nom → déclenchée ; ordre retrouvé → repris ; transaction → déclenchée puis déjà fermée ; rien → l'ordre a expiré, on peut le reposer.
   Une erreur (réseau) remonte : on ne repose rien tant qu'on ne sait pas. */
async function lnResolve(s) {
  await ordReconcile();
  const po = lnPosOf(s.cid) || lnPosOf(s.rcid); if (po) { await lnFilled(s, String(po.positionId)); return null; }
  if (s.orderId && OR.ord[s.orderId]) return s;
  const o = s.cid && Object.values(OR.ord).find(x => x.clientOrderId === s.cid || ordCmt(x).startsWith('TP-app ' + s.cid));
  if (o) return lnSave(s, { state: 'placed', orderId: String(o.orderId), ordPx: Number(o.limitPrice || o.stopPrice), gtd: Number(o.expirationTimestamp) || s.exp, sendAt: 0 });
  const d = await lnDealOf(s, s.sendAt || 0); if (d) { await lnFilled(s, String(d.positionId)); return null; }
  if (s.sendAt && ordLostWait(s.sendAt)) { await lnSave(s, { msg: 'Envoi sans réponse : il peut encore arriver, je n’en repose pas un deuxième' }); return null; } /* `LOST_MS` : avant (29/12), elle repartait au bout de 25 s, et un premier envoi livré en retard faisait deux ordres */
  if (s.sendK === 'mkt') { await lnStop(s, 'expired', 'Envoi au marché pas confirmé par cTrader : rien n’est ouvert, pas de 2ᵉ essai'); return null; }
  return lnSave(s, { orderId: '', cid: '', sendAt: 0, msg: '', state: s.kind === 'retest' ? 'broken' : 'wait' });
}
/* transaction d'ouverture de cette entrée : par n° d'ordre, sinon (réponse perdue, robot) même instrument, sens et volume depuis l'envoi, non reliée ailleurs */
/* Deux entrées identiques (même prix, même lot) : le commentaire de l'ordre tranche, sinon l'une prendrait la transaction de l'autre */
async function lnDealOf(s, since) {
  const S = await ordSpecById(s.symId), c = await ordC(), from = Math.floor(Math.max(s.armT, since || 0) - 6e4), vol = ordVol(s.lot, S), known = ctLinkedIds();
  const r = await c.send(CT_PT.DEALS, { ctidTraderAccountId: Number(CT.acc), fromTimestamp: from, toTimestamp: Date.now() + 6e4, maxRows: 500 }, 15000);
  const L = (r.deal || []).filter(d => ctOk(d) && !d.closePositionDetail);
  const own = s.orderId && L.find(d => String(d.orderId) === s.orderId); if (own) return own;
  if (!since && s.orderId) return null;
  const ids = [s.cid, s.rcid, s.pk].filter(Boolean), others = new Set(Object.values(CT.orLines || {}).filter(x => x.sid !== s.sid && x.orderId).map(x => String(x.orderId)));
  const cm = pid => OR.pos[pid] ? ordCmt(OR.pos[pid]) : (ogOf(pid) || {}).cmt || '', my = k => ids.some(i => k === 'TP-app ' + i || k.startsWith('TP-app ' + i + ' '));
  /* cassure, ou stop sur sa ligne : le lot a pu être réduit. La preuve : le commentaire de l'ordre, sinon c'est EXACTEMENT le lot que la règle donne à ce prix d'entrée (déjà refermée, cTrader n'a pas toujours rendu le commentaire) */
  const dv = d => Number(d.filledVolume ?? d.volume), less = d => (s.kind === 'break' || !!(s.lk && s.lk.sl)) && dv(d) < vol - 0.5;
  const cutOk = d => { try { const g = lnGeo(s), t = Number(d.executionTimestamp), x = Number(d.executionPrice), L = lnAt(g, t, s.inst), st = S.stepVol || 1, V = lnLevels(s, g, L, x, true, t); return x > 0 && Math.abs(lnLotFit(S, s.lot, V.D0, V.D) - dv(d)) <= Math.max(st, vol * .02); } catch { return false; } };
  for (const d of L.filter(d => Number(d.symbolId) === s.symId && ordSide(d.tradeSide) === s.side && (Math.abs(dv(d) - vol) < 0.5 || less(d)) && (!known.has(String(d.positionId)) || my(cm(String(d.positionId)))) && !others.has(String(d.orderId)))) { /* reliée à une fiche créée seule, mais son commentaire dit que c'est la nôtre : partie, pas « retirée » */
    const pid = String(d.positionId); let k = cm(pid);
    if (!k) try { k = ordCmt((await c.send(2181, { ctidTraderAccountId: Number(CT.acc), orderId: Number(d.orderId) }, 8000)).order); } catch (e) { if (e.lost) throw e; } /* refusé : on reste prudent, comme avant */
    if ((!k && (!less(d) || cutOk(d))) || my(k)) return d;
  }
  return null;
}
async function lnFilled(s, posId) {
  if (((CT.orLines || {})[s.sid] || {}).state === 'filled') return; /* déjà notée : pas deux fois le même événement */
  await lnSave(s, { state: 'filled', robot: false, sendAt: 0, msg: 'Entrée déclenchée pendant ton absence', end: new Date().toISOString() });
  await lnFiche(s, '✅ Entrée sur ligne déclenchée', { status: 'filled', posId }); lnExact(s.cid, OR.pos[posId]).catch(() => { });
  toast(`✅ ${s.inst} : ton entrée sur ligne s’est déclenchée.`); ordVib([30, 50, 30]);
  if (typeof ctSyncNow === 'function') setTimeout(() => ctSyncNow(false), 2500);
}
/* stop / objectif accrochés à leur propre ligne : leurs distances suivent. LE STOP RESTE SUR SA LIGNE (29/12, son choix) : s'il s'éloigne de l'entrée, c'est le lot qui baisse (`lnLot`), jamais le stop qui quitte la ligne.
   Avant, il était gardé à la distance de départ : devant sa ligne, il pouvait sauter avant elle. Le robot fait pareil depuis la v9. Jamais collé à l'entrée (au plus près : ¼ de la distance de départ) */
/* chez un robot d'avant la v9 (ou qui ne connaît pas la ligne du stop) : gardé à la distance de départ */
const lnCap = s => s.robot && !(ordRobot9() && folReady(s));
function lnLkDist(s, L, t) {
  const K = s.lk, S = OR.spec[s.symId], dg = S ? ordDg(S) : 2, p = {}; if (!K || !Number.isFinite(L)) return p;
  const vs = K.sl ? lkAt(K.sl, s.inst, t) : NaN, vt = K.tp ? lkAt(K.tp, s.inst, t) : NaN, D0 = s.slD0 || s.slD;
  if (Number.isFinite(vs)) { const d = s.side * (L - vs), D = lnCap(s) ? Math.min(D0, d) : d; if (D >= Math.max(lnTol(lnGeo(s)), D0 / 4)) p.slD = lkPts(D, dg); }
  if (Number.isFinite(vt)) { const D = s.side * (vt - L); if (D > lnTol(lnGeo(s))) p.tpD = lkPts(D, dg); }
  return p;
}
async function lnLkFollow(s, L, step) {
  const p = lnLkDist(s, L), ch = {}; for (const k of ['slD', 'tpD']) if (p[k] !== undefined && Math.abs(p[k] - (ordNum(s[k]) || 0)) >= Math.max(step, 1e-9)) ch[k] = p[k];
  return Object.keys(ch).length ? lnSave(s, ch) : s;
}
/* ordre limite sur la ligne, recalé quand elle bouge ; sur oblique, il expire de lui-même s'il n'est plus recalé */
async function lnLimit(s, d, L, px, tol) {
  const S = await ordSpecById(s.symId), dg = ordDg(S), sd = s.side, now = Date.now(), tick = 10 ** -dg;
  const tpD = lnTpD(s), price = ordRound(L, dg), sl = ordRound(price - sd * s.slD, dg), tp = tpD > 0 ? ordRound(price + sd * tpD, dg) : undefined;
  const obl = lnOblique(d), exp = obl ? Math.min(s.exp, now + LN_GTD) : s.exp, wide = spWide(s.sid, s.symId, s.slD);
  if (wide) { if (s.orderId && OR.ord[s.orderId]) { if (!await lnPull(s)) return; s = await lnSave(s, { orderId: '', cid: '', state: s.kind === 'retest' ? 'broken' : 'wait' }); } return lnSave(s, { msg: spMsg(wide) }); }
  const vol = lnLotFit(S, s.lot, s.slD0 || s.slD, s.slD); if (!(vol > 0)) return lnStop(s, 'expired', LN_WHY.m(ordFmt(s.slD, s.slD >= 10 ? 0 : 1)));
  /* BE ou suiveur comptés en R : la distance est écrite dans l'ordre, et ne se change pas. Trop différente = ordre retiré, puis reposé */
  if (s.orderId && OR.ord[s.orderId] && s.exit && s.exit.m !== 'tp' && s.ordD > 0 && Math.abs(s.slD / s.ordD - 1) > .1) { if (!await lnPull(s)) return; s = await lnSave(s, { orderId: '', cid: '', state: s.kind === 'retest' ? 'broken' : 'wait' }); }
  if (s.orderId && OR.ord[s.orderId]) {
    const lvOk = Math.abs(sl - Number(OR.ord[s.orderId].stopLoss)) < Math.max(tick, tol / 4) + Math.abs(price - s.ordPx) && (!tp || Math.abs(tp - Number(OR.ord[s.orderId].takeProfit)) < Math.max(tick, tol / 4) + Math.abs(price - s.ordPx));
    if (lvOk && vol === Number(OR.ord[s.orderId].tradeData.volume) && Math.abs(price - s.ordPx) < Math.max(tick / 2, tol / 4) && (obl ? (s.gtd || 0) - now > LN_GTD / 2 : !s.fin || Math.abs((s.gtd || 0) - exp) < 6e4)) return; /* FTMO : 2 000 requêtes / jour max */
    const c = await ordC(), o = OR.ord[s.orderId];
    const req = { ctidTraderAccountId: Number(CT.acc), orderId: Number(s.orderId), volume: vol, limitPrice: price, stopLoss: sl, expirationTimestamp: exp };
    if (tp) req.takeProfit = tp; if (o.trailingStopLoss || (s.exit && s.exit.m === 'trail' && s.exit.d === 1)) req.trailingStopLoss = true; /* un champ absent est effacé : le suiveur prévu dès l'entrée disparaissait au premier recalage */
    try { const r = await c.send(OR_PT.AMEND_ORD, req, 15000); ordExec(r); await lnSave(s, { ordPx: price, gtd: exp, msg: '' }); const q = (CT.orSent || {})[s.cid]; if (q) await ctSave({ orSent: { ...CT.orSent, [s.cid]: { ...q, lot: vol / S.lotSize } } }); }
    catch (e) { if (!ordNothing(e)) throw e; }
    return;
  }
  /* prix déjà sur la ligne (à la tolérance près) : on entre au marché, une limite serait refusée */
  if (Number.isFinite(px) && sd * (px - price) <= 0) { if (Math.abs(px - price) <= tol && sd * (px - sl) >= s.slD / 4) return lnMarket(s, d, null); return; }
  if (lnNo(s)) return lnSave(s, { msg: s.koM });
  const cid = 'tp' + now.toString(36) + Math.random().toString(36).slice(2, 6), comment = 'TP-app ' + cid + ordExitTok(s.exit, s.slD);
  await ctSave({ orSent: { ...(CT.orSent || {}), [cid]: { at: new Date().toISOString(), fid: s.fid, inst: s.inst, d: sd, lot: vol / S.lotSize, sl, tp, exit: s.exit, kind: 'limit', ln: s.sid, fol: s.lk } } });
  const req = { ctidTraderAccountId: Number(CT.acc), symbolId: s.symId, orderType: 2, tradeSide: sd > 0 ? 1 : 2, volume: vol, limitPrice: price, stopLoss: sl, timeInForce: 1, expirationTimestamp: exp, label: 'Trading-pilotage', comment, clientOrderId: cid };
  if (tp) req.takeProfit = tp;
  if (s.exit && s.exit.m === 'trail' && s.exit.d === 1) req.trailingStopLoss = true;
  const r = await lnSend(s, cid, 'limit', req), oid = String((r.order || {}).orderId || '');
  await lnSave(s, { state: 'placed', orderId: oid, cid, ordPx: price, ordD: s.slD, gtd: exp, sendAt: 0, msg: '', koN: 0, koT: 0, koM: '' });
  await lnFiche(s, `🎯 Ordre limite posé sur la ligne à ${ordRaw(price, dg)}${obl ? ' (il suit la ligne)' : ''}`, { orderId: oid, status: 'pending', cid });
  toast(`🎯 ${s.inst} : ordre posé sur la ligne à ${ordFmt(price, dg)}.`);
}
/* où vont le stop et l'objectif quand l'entrée part AU MARCHÉ (28/12, son accord ; le robot v8 fait le même calcul, `Levels`)
   · contact, retour : là où l'ordre limite les aurait mis, comptés depuis la ligne ;
   · cassure : un prix écrit dans la fiche, ou une ligne, reste à SA place ; une simple distance se compte depuis l'entrée. */
function lnLevels(s, d, L, px, bar, t) {
  const sd = s.side, D0 = s.slD0 || s.slD, tpD = lnTpD(s), K = bar ? s.lk || {} : { sl: 1, tp: 1 }, at = k => bar && K[k] ? lkAt(K[k], s.inst, t || Date.now()) : NaN;
  let sl = NaN, tp = NaN;
  if (K.sl) { sl = at('sl'); if (!(sd * (px - sl) >= D0 / 4)) sl = L - sd * s.slD; }
  if (!(sd * (px - sl) > 0)) sl = px - sd * s.slD;
  if (tpD > 0) { if (K.tp) { tp = at('tp'); if (!Number.isFinite(tp)) tp = L + sd * tpD; } else tp = px + sd * tpD; }
  return { sl, tp, D: sd * (px - sl), D0 };
}
/* stop plus loin de l'entrée que prévu : le lot baisse pour garder le même risque. Arrondi au pas le plus proche, jamais plus d'un quart de risque en trop ; 0 = même le plus petit lot risquerait trop */
function lnLotFit(S, lot, D0, D) {
  const v0 = ordVol(lot, S); if (!(D > D0 * 1.0001)) return v0;
  const st = S.stepVol || 1, mn = Math.max(S.minVol || 0, st), raw = v0 * D0 / D; let v = Math.max(mn, Math.round(raw / st) * st);
  if (v > raw * 1.25) v -= st; return v >= mn ? Math.min(v, v0) : 0;
}
/* le lot du moment : celui choisi, ou moins si le stop s'est éloigné avec sa ligne. 0 = même le plus petit risquerait trop */
const lnLot = s => { const S = OR.spec[s.symId], D0 = ordNum(s.slD0) || ordNum(s.slD), D = ordNum(s.slD); return !(D > D0 * 1.0001) ? s.lot : S ? lnLotFit(S, s.lot, D0, D) / S.lotSize : s.lot * D0 / D; };
/* cassure clôturée (ou contact immédiat) : au marché */
async function lnMarket(s, d, bar) {
  const S = await ordSpecById(s.symId), dg = ordDg(S), sd = s.side, now = Date.now();
  if (lnNo(s)) return lnSave(s, { msg: s.koM });
  if (!await lnPull(s)) return;
  const unit = 10 ** (5 - dg), rel = v => Math.max(unit, Math.round(v * 1e5 / unit) * unit), pt = v => ordFmt(v, v >= 10 ? 0 : 1);
  const q = ordQuote(s.symId), ref = sd > 0 ? q.ask : q.bid, L = lnAt(d, now, s.inst); if (!(ref > 0) || !Number.isFinite(L)) return lnSave(s, { msg: 'Prix en direct en attente' });
  const V = lnLevels(s, d, L, ref, bar), vol = lnLotFit(S, s.lot, V.D0, V.D), sl = ordRound(V.sl, dg), tp = ordRound(V.tp, dg);
  if (!(vol > 0)) return lnStop(s, 'expired', LN_WHY.m(pt(V.D)));
  if (Number.isFinite(tp) && sd * (tp - ref) <= 10 ** -dg) return lnStop(s, 'expired', LN_WHY.o());
  const lot = vol / S.lotSize, cut = vol < ordVol(s.lot, S), cid = 'tp' + now.toString(36) + Math.random().toString(36).slice(2, 6), comment = 'TP-app ' + cid + ordExitTok(s.exit, +V.D.toFixed(dg)) + ' D=' + +V.D.toFixed(dg);
  await ctSave({ orSent: { ...(CT.orSent || {}), [cid]: { at: new Date().toISOString(), fid: s.fid, inst: s.inst, d: sd, lot, sl, tp, exit: s.exit, kind: 'mkt', ln: s.sid, fol: s.lk, ...(!bar || (s.lk && (s.lk.sl || s.lk.tp)) ? { fit: { D: V.D, sl: !bar || !!s.lk.sl, tp: Number.isFinite(tp) && (!bar || !!s.lk.tp) } } : {}) } } });
  const req = { ctidTraderAccountId: Number(CT.acc), symbolId: s.symId, orderType: 1, tradeSide: sd > 0 ? 1 : 2, volume: vol, relativeStopLoss: rel(V.D), label: 'Trading-pilotage', comment, clientOrderId: cid };
  if (Number.isFinite(tp)) req.relativeTakeProfit = rel(Math.abs(tp - ref));
  if (s.exit && s.exit.m === 'trail' && s.exit.d === 1) req.trailingStopLoss = true;
  const r = await lnSend(s, cid, 'mkt', req), oid = String((r.order || {}).orderId || '');
  if (lnActive((CT.orLines || {})[s.sid])) await lnSave(s, { state: 'placed', orderId: oid, msg: '' });
  await lnFiche(s, bar ? `💥 Cassure clôturée en ${s.ut} : entrée au marché${cut ? `, lot réduit à ${ordLotTxt(lot)} (stop à ${pt(V.D)} pts de l’entrée)` : ''}` : '👆 Contact : entrée au marché', { orderId: oid, status: 'pending', cid });
  toast(bar ? `💥 ${s.inst} : cassure clôturée en ${s.ut}, entrée au marché${cut ? `, lot réduit à ${ordLotTxt(lot)}` : ''}.` : `👆 ${s.inst} : contact, entrée au marché.`); ordVib([30, 50, 30]);
}
/* l'entrée au marché a glissé d'un rien : stop et objectif remis au prix exact voulu (`fit`), une seule fois, sauf si l'un d'eux a déjà bougé (pilote, toi) */
async function lnExact(cid, po) {
  const q = (CT.orSent || {})[cid]; if (!q || !q.fit || !po) return; const id = String(po.positionId), S = await ordSpecById(po.tradeData.symbolId), dg = ordDg(S), tk = 10 ** -dg, d = q.d, e = Number(po.price), F = q.fit;
  await ctSave({ orSent: { ...CT.orSent, [cid]: { ...q, fit: undefined } } }); if (!await ordKnown(id)) return; /* cTrader annonce l'entrée SANS son stop : tant qu'on ne l'a pas lu, on ne touche à rien. Avant (29/12), l'appli renvoyait la position sans stop ni objectif, et cTrader les retirait */
  const p = OR.pos[id], cs = p ? Number(p.stopLoss) : NaN, ct = p ? Number(p.takeProfit) : NaN, Q = ordQuote(S.id), out = d > 0 ? Q.bid : Q.ask;
  if (!(cs > 0) || p.trailingStopLoss || OR.busy[id] || Math.abs(cs - (e - d * F.D)) > 2 * tk) return;
  const mS = F.sl && Math.abs(cs - q.sl) > tk / 2 && d * (out - q.sl) > 0, mT = F.tp && ct > 0 && Math.abs(ct - q.tp) > tk / 2 && d * (q.tp - out) > 0;
  if (mS || mT) await ordAmendPos(id, { ...(mS ? { sl: q.sl } : {}), ...(mT ? { tp: q.tp } : {}), back: 1 });
}
/* juste avant tout envoi : désarmée ou terminée entre-temps = rien ne part */
function lnGuard(s) { if (LN.off[s.sid] || !lnActive((CT.orLines || {})[s.sid])) throw new Error('Entrée désarmée : rien n’est parti.'); if ([s.cid, s.rcid, s.pk].some(k => lnPosOf(k))) throw new Error('Elle vient de se déclencher : rien n’est renvoyé.'); /* une position porte déjà son nom (le robot vient d'entrer) : à la porte de CHAQUE envoi (29/12) */
  const mine = x => { const q = (CT.orSent || {})[ordCid(x)]; return !!q && q.ln === s.sid; }; /* et la même question sans se fier au nom (1/1) : quoi que ce soit de CETTE entrée, vivant chez cTrader = rien ne part */
  if (Object.values(OR.pos).some(mine)) throw new Error('Elle est déjà partie : rien n’est renvoyé.'); if (Object.values(OR.ord).some(mine)) throw new Error('Elle a déjà un ordre chez cTrader : rien n’est renvoyé.');
}
/* cTrader refuse d'emblée (marge, stop trop près…) : nouvel essai dans 2, 10 puis 30 min, ou dès qu'une position se ferme (de la marge en moins de prise), et c'est dit.
   Marché fermé = chaque minute ; occupé un instant = 20 s. Avant (29/12) : le même ordre repartait toutes les 15 s, en silence (FTMO : 2 000 demandes par jour) */
const lnNo = s => s.koT > Date.now() && Object.keys(OR.pos).length >= (s.koP || 0);
async function lnRefused(s, was, e) {
  const c = `${e.code} ${e.message}`, shut = /MARKET_CLOSED|HOLIDAY/i.test(c), soon = /PENDING_EXECUTION|LOCKED|FREQUENCY|NO_QUOTES|NOT_REACHABLE|MAINTENANCE/i.test(c), n = (s.koN || 0) + (shut || soon ? 0 : 1), T = Date.now() + (soon ? 20 : shut ? 60 : [120, 600, 1800][Math.min(2, n - 1)]) * 1e3;
  const why = ordHuman(e).replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '').replace(/\.$/, ''), M = `cTrader refuse l’entrée : ${why[0].toLowerCase() + why.slice(1)}. Nouvel essai ${soon ? 'dans quelques secondes' : gfClk(T)}`; e.said = 1;
  await lnSave(s, { ...was, sendAt: 0, koN: n, koT: T, koP: Object.keys(OR.pos).length, koM: M, msg: M });
  if (n === 1 && !shut && !soon) { ordVib([60, 40, 60]); toast(`${s.inst} : ${M}.`, true); }
}
function lnGo(s, job) { const w = job.catch(() => { }).then(() => { if (LN.go[s.sid] === w) delete LN.go[s.sid]; }); LN.go[s.sid] = w; return job; }
/* envoi noté AVANT de partir (n° à nous) : si la réponse se perd, lnResolve retrouve l'ordre au lieu d'en envoyer un 2ᵉ ; refus net = on efface la note */
async function lnSend(s, cid, k, req) {
  ordGate(); const c = await ordC(), was = { state: s.state, cid: s.cid || '' }; await c.fresh(); lnGuard(s);
  await lnSave(s, { cid, sendAt: Date.now(), sendK: k, orderId: '', ...(k === 'mkt' ? { state: 'placed', msg: 'Envoi au marché…' } : {}) });
  try { lnGuard(s); const r = await lnGo(s, c.send(OR_PT.NEW, req, 20000)); ordExec(r); return r; }
  catch (e) { if (e.lost) { if (OR.c === c) ordDisconnect(); setTimeout(() => lnTick().catch(() => { }), 2500); } else if (e.no && !e.dead) await lnRefused(s, was, e); else await lnSave(s, { ...was, sendAt: 0 }); throw e; }
}
/* annulation refusée ou sans réponse = l'ordre vit peut-être encore : l'erreur remonte, l'entrée reste affichée armée. faux = il n'y était déjà plus : rempli, ou expiré */
async function lnCancelOrder(s) {
  if (!s.orderId || !OR.ord[s.orderId]) return true;
  if (ordKoWait(s.orderId)) throw new Error('cTrader refuse de retirer son ordre : il attend encore, je réessaie.');
  const c = await ordC(); let was = true;
  try { const r = await c.send(OR_PT.CANCEL, { ctidTraderAccountId: Number(CT.acc), orderId: Number(s.orderId) }, 15000); ordExec(r); if (OR_EX[r.executionType] === 'cancelRej') throw new Error('Annulation refusée par cTrader.'); }
  catch (e) { if (!/NOT_FOUND/i.test((e.code || '') + e.message)) { if (!e.lost) ordKo(s.orderId); throw e; } was = false; } /* déjà parti : rempli ou expiré, la relecture le dira */
  ordKoOff(s.orderId); delete OR.ord[s.orderId]; return was;
}
/* retirer son ordre pour en faire autre chose : vrai = plus rien à son nom chez cTrader. Rempli entre-temps, même en partie = elle est partie, rien d'autre ne part ; déjà plus là = `lnResolve` tranchera au tour suivant */
async function lnPull(s) { const ok = await lnCancelOrder(s), po = lnPosOf(s.cid); if (!po) return ok; await lnFilled(s, String(po.positionId)); return false; }
async function lnStop(s, state, why) {
  why = lnFinWhy(s, why);
  if (!lnActive((CT.orLines || {})[s.sid] || s)) return;
  if (!await lnCancelOrder(s)) { /* il n'attendait plus : rempli à la seconde où sa durée finissait ? Avant (29/12), l'entrée était dite « expirée », position ouverte */
    await ordReconcile(); const po = lnPosOf(s.cid) || lnPosOf(s.rcid), d = po || await lnDealOf(s, s.robot ? s.armT : 0); if (d) return po && s.robot ? lnRobotFilled(s, po) : lnFilled(s, String(d.positionId));
  }
  if (!lnActive((CT.orLines || {})[s.sid] || s)) return; /* partie pendant ces attentes */
  await lnSave(s, { state, msg: why, end: new Date().toISOString() });
  await lnFiche(s, `${state === 'invalid' ? '✕' : '⌛'} ${why}`, { status: state === 'invalid' ? 'cancelled' : 'expired' });
  toast(`🎯 ${s.inst} : ${why}.`, state === 'invalid');
  if (typeof renderAll === 'function') renderAll();
}
/* appelé par ordExec : nos ordres sur ligne remplis, ou retirés (expiration de sécurité) */
const lnOwner = o => o && lnList().find(s => (s.cid && s.cid === o.clientOrderId) || (s.orderId && s.orderId === String(o.orderId)));
async function lnOnFill(o, po) {
  const s = lnOwner(o); if (!s) return; if (po && s.cid) lnExact(s.cid, po).catch(() => { });
  await lnSave(s, { state: 'filled', msg: 'Entrée déclenchée', end: new Date().toISOString() });
  toast(`✅ ${s.inst} : entrée sur ligne déclenchée.`); ordVib([30, 50, 30]);
}
function lnOrderGone(o, no) { /* no : refusé par cTrader au moment d'entrer, dit en clair */
  /* un ordre d'une entrée sur ligne (même terminée) n'est pas un « ordre en attente annulé » de fiche */
  const all = Object.values((CT && CT.orLines) || {}), mine = all.find(s => (s.cid && s.cid === o.clientOrderId) || (s.orderId && s.orderId === String(o.orderId)));
  if (!mine) return false;
  if (mine.robot) { if (lnActive(mine)) setTimeout(() => lnTick().catch(() => { }), 4000); return true; } /* position du robot en route, ou scénario terminé */
  if (no && lnActive(mine)) { lnStop({ ...mine, orderId: '' }, 'invalid', no).catch(() => { }); return true; } /* la reposer ferait le même refus toutes les 15 s */
  if (lnActive(mine)) setTimeout(() => lnTick().catch(() => { }), 60); /* expiration de sécurité : reposé si le scénario tient, mais `lnResolve` demande d'abord à cTrader s'il en est resté quelque chose. Avant (29/12), un ordre rempli EN PARTIE puis retiré était reposé en entier */
  return true;
}
async function lnDisarm(sid, why = 'Entrée sur ligne désarmée par toi', by = 'me', hit = 0) {
  let s = ((CT && CT.orLines) || {})[sid]; if (!s || !lnActive(s) || LN.off[sid]) return;
  if (by === 'me' || by === 'day') ordKoOff(s.orderId); LN.off[sid] = 1; /* à partir d'ici plus aucun envoi pour elle, même si la surveillance est en plein tour */
  const gone = async () => { const po = lnPosOf(s.cid) || lnPosOf(s.rcid) || lnPosOf(s.pk); if (po) { if (s.orderId && OR.ord[s.orderId]) await lnCancelOrder(s); /* remplie en partie : le reste ne doit pas rester seul */ await lnFilled(s, String(po.positionId)); throw new Error('elle vient de se déclencher.'); } };
  try {
    if (LN.go[sid]) { await LN.go[sid]; await new Promise(r => setTimeout(r, 30)); } /* un ordre était déjà parti : on attend sa réponse pour pouvoir le retirer */
    s = (CT.orLines || {})[sid]; if (s.state === 'filled') throw new Error('elle vient de se déclencher.'); if (!lnActive(s)) return;
    if (s.orderId || s.sendAt || s.pk || s.tb) { /* l'ordre est relu avant d'être annulé, retrouvé par son commentaire si sa réponse s'est perdue */
      if (s.tb) await new Promise(r => setTimeout(r, Math.max(0, s.tb + LN_REST - Date.now()))); /* elle change de main : le robot venait peut-être d'entrer */
      await ordC(); await ordReconcile(); await gone();
      if (!OR.ord[s.orderId]) { const o = Object.values(OR.ord).find(x => [s.cid, s.pk].some(k => k && (ordCmt(x) + ' ').startsWith('TP-app ' + k + ' '))); if (o) s = await lnSave(s, { orderId: String(o.orderId) });
        else { const n = Math.max(s.sendAt ? ordLostWait(s.sendAt) : 0, s.pk ? ordLostWait(s.pkAt) : 0); /* envoi sans réponse : il peut encore arriver. Plus rien ne part, et elle sera désarmée quand c'est sûr */
          if (n) { await lnSave(s, { quit: [why, by, hit], msg: 'Désarmée dans un instant : un envoi sans réponse peut encore arriver' }); setTimeout(() => lnTick().catch(() => { }), n * 1000 + 300); throw new Error(`un envoi sans réponse peut encore arriver. Garde l’appli ouverte : je la désarme dans ${n} s, rien d’autre ne part.`); }
          const dl = await lnDealOf(s, s.robot ? s.armT : s.sendAt || 0); if (dl) { await lnFilled(s, String(dl.positionId)); throw new Error('elle vient de se déclencher, et elle est déjà refermée.'); } } } /* son ordre n'est plus là : partie sans qu'on l'ait vu, et pas « désarmée » */
      if (OR.ord[s.orderId]) { await lnCancelOrder(s); if (s.robot) await new Promise(r => setTimeout(r, 800)); /* une entrée du robot déjà en route a le temps d'arriver */ await ordReconcile(); await gone(); if (OR.ord[s.orderId]) throw new Error('cTrader n’a pas retiré l’ordre.'); }
    }
    await lnStop(s, 'expired', why); await daKeep(daOfLine(s, by, hit)).catch(() => { });
  } finally { delete LN.off[sid]; }
}
/* ---------- robot cloud : ordre garé porteur du plan, observation, reprise ---------- */
/* horaires de cotation (semaine de t) en secondes depuis dimanche 00:00 UTC, comme lnOpenMs les applique */
function lnWeekTok(inst, t) {
  const sym = lnSym(inst), S = sym && sym.sched;
  if (!S || !S.length) return ln24(inst) ? 'c' : 'd';
  const tz = sym.tz || 'UTC', W = 7 * 864e5;
  const wsOf = x => { const off = cvTzOff(tz, x); return Math.floor((x + off - 3 * 864e5) / W) * W + 3 * 864e5 - off; };
  const ws = wsOf(t), corr = cvTzOff(tz, ws) - cvTzOff(tz, ws + 864e5), wsU = Math.floor((t - 3 * 864e5) / W) * W + 3 * 864e5;
  return S.map(([a, b]) => { const r = (((ws + a * 1000 + corr - wsU) % W) + W) % W / 1000; return `${Math.round(r)}-${Math.round(r + b - a)}`; }).join('.');
}
/* tout le plan dans le commentaire de l'ordre (lu par robot/TradingPilotage.cs) — 100 caractères MAX chez cTrader :
   TP-app <cid> L<t|b|r (MAJUSCULE = achat)><N><UT : 5 f h 3 = M5 M15 H1 H3>/<armement : minutes depuis 1970, b36>/<heures b36>
     /<tol>/<lot>/<stop pts>[f|l]/<obj pts>[f|l]/<sortie : - | bBE,act,dist | tBE,act,dist>/<ligne>/<horaires>
   ligne : h,<prix>,<minutes de l'ancre à l'armement, b36>  |  s,<prix à l'armement>,<pente par heure cotée>,<début>,<fin>
     (début / fin en minutes cotées depuis l'armement, b36 ; vide = prolongée)
   horaires (oblique) : c (24/7) | d (fermé ven 21 h → dim 22 h UTC) | <début du jour>.<durée>.<jours> (b36, minutes UTC, même
     séance chaque jour) | <début-fin>.<début-fin>… (minutes de la semaine depuis dimanche 00:00 UTC, b36) | - (horizontale) */
function lnWeekMin(tok) {
  if (tok === 'c' || tok === 'd') return tok;
  const iv = tok.split('.').map(x => x.split('-').map(Number)).map(([a, b]) => [Math.round(a / 60), Math.round(b / 60)]);
  const S0 = ((iv[0][0] % 1440) + 1440) % 1440, L0 = iv[0][1] - iv[0][0];
  let mask = 0, uni = iv.every(([a, b]) => ((a % 1440) + 1440) % 1440 === S0 && b - a === L0);
  if (uni) for (const [a] of iv) { const d = Math.floor(a / 1440) % 7; if (mask & (1 << d)) uni = false; mask |= 1 << d; }
  if (!uni && ordRobotFol()) { /* robot v3 : séances différentes selon le jour (vendredi écourté, pause…) → groupes « début.durée.jours » joints par + */
    const G = {}; for (const [a, b] of iv) { const m = ((a % 10080) + 10080) % 10080, k = `${(m % 1440).toString(36)}.${(b - a).toString(36)}`; G[k] = (G[k] || 0) | (1 << Math.floor(m / 1440)); }
    return Object.entries(G).map(([k, m]) => `${k}.${m.toString(36)}`).join('+');
  }
  return uni ? `${S0.toString(36)}.${L0.toString(36)}.${mask.toString(36)}` : iv.map(([a, b]) => `${a.toString(36)}-${b.toString(36)}`).join('.');
}
const lnExitTxt = ex => !ex || ex.m === 'tp' ? '-' : `${ex.m === 'betrail' ? 'b' : 't'}${+(ex.be || 1)},${+(ex.at || 2)},${+(ex.d || 1)}`;
const LN_UTC = { M5: '5', M15: 'f', H1: 'h', H3: '3' };
/* une ligne écrite pour le robot, relative à l'instant aT : [ligne, horaires] */
function lnGeoTok(d, inst, aT, dg, slopeDigits, l0Extra) {
  const f = v => String(+(+v).toFixed(6)), b = v => Math.round(v).toString(36);
  let geo, w = '-';
  if (d.type === 'h') geo = `h,${f(d.a.p)},${b(Math.max(0, (aT - d.a.t) / 6e4))}`;
  else {
    const ab = lnOpenMs(d.a.t, d.b.t, inst), qa = lnOpenMs(d.a.t, aT, inst); if (!ab) throw new Error('Ligne sans durée cotée');
    const L0 = d.a.p + (d.b.p - d.a.p) * qa / ab, slope = (d.b.p - d.a.p) / ab * 36e5, e = cvExt(d);
    const ka = Math.min(0, Number(d.ka) || 0), kb = Math.max(1, d.kb === undefined ? 1 : Number(d.kb) || 1);
    const lo = e >= 2 ? '' : b(Math.floor((ka * ab - qa) / 6e4)), hi = e >= 1 ? '' : b(Math.ceil((kb * ab - qa) / 6e4));
    geo = `s,${+L0.toFixed(dg + (l0Extra === undefined ? 2 : l0Extra))},${+slope.toPrecision(slopeDigits || 6)},${lo},${hi}`;
    w = lnWeekMin(lnWeekTok(inst, Math.min(d.a.t, aT)));
  }
  return [geo, w];
}
function lnPlanComment(s, cid, slopeDigits, l0Extra) {
  const d = lnGeo(s) || s.geo, f = v => String(+(+v).toFixed(6)), aM = Math.floor(s.armT / 6e4), S0 = OR.spec[s.symId], dg = S0 ? ordDg(S0) : 2;
  const [geo, w] = lnGeoTok(d, s.inst, aM * 6e4, dg, slopeDigits, l0Extra), slD = s.lk && s.lk.sl && folReady(s) ? s.slD0 || s.slD : Math.min(s.slD0 || s.slD, s.slD); /* robot v3 : il recalcule la distance lui-même, le plan dit le maximum accepté */
  const K = s.side > 0 ? s.kind[0].toUpperCase() : s.kind[0], own = k => s.kind === 'break' && s.lk && s.lk[k] ? s.lk[k].fix ? 'f' : 'l' : ''; /* cassure : ce niveau a sa propre place (f prix fixe, l ligne) */
  return `TP-app ${cid} L${K}${s.minN || 0}${LN_UTC[s.ut]}/${aM.toString(36)}/${s.fin && ordRobot10() ? '~' + Math.max(1, Math.floor(s.exp / 6e4) - aM).toString(36) : (s.fin ? Math.max(1, Math.floor((s.exp - s.armT) / 36e5)) : Math.round((s.exp - s.armT) / 36e5)).toString(36)}/${f(lnTol(d))}/${f(s.lot)}/${f(slD)}${own('sl')}/${f(lnTpD(s) || 0)}${lnTpD(s) > 0 ? own('tp') : ''}/${lnExitTxt(s.exit)}/${geo}/${w}`;
}
const lnPlanFit = (s, cid, max = 100) => { for (const [pd, x] of [[6, 2], [5, 1], [4, 0]]) { const c = lnPlanComment(s, cid, pd, x); if (c.length <= max) return c; } return ''; }; /* précision réduite seulement si nécessaire */
/* le nom d'un plan confié au robot : 3 caractères sont l'empreinte de l'entrée. Le robot v11 reconnaît ainsi deux plans de la MÊME entrée, sans confondre deux entrées identiques armées exprès */
function ordTwinCid(p, key) {
  let h = 2166136261; for (const c of String(key)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const k = p + (h % 46656).toString(36).padStart(3, '0'), had = (CT && CT.orSent) || {}; let c = '';
  for (let i = 0; i < 200; i++) { c = k + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0'); if (!had[c]) break; } return c;
}
/* UN SEUL PLAN PAR ENTRÉE (1/1) : le ticket (`lnArm`) et la surveillance (`lnTick`, toutes les 15 s) pouvaient la confier au robot en même temps, pendant que l'un attendait des bougies ou la ligne d'arrêt.
   Deux plans chez le robot = deux positions. Une seule remise à la fois, et un dernier regard juste avant de partir */
function lnRobotPlace(s) { const k = s.sid; return LN.rp[k] || (LN.rp[k] = lnRobotPut(s).finally(() => { delete LN.rp[k]; })); }
async function lnRobotPut(s) {
  ordGate();
  await fmFor(s.inst, lnGeo(s), ...lkGeos(s));
  const S = await ordSpecById(s.symId), now = Date.now(), cid = ordTwinCid('r', s.sid), comment = lnPlanFit(s, cid);
  if (!comment) throw new Error('plan trop long pour cTrader (100 caractères max)');
  await ctSave({ orSent: { ...(CT.orSent || {}), [cid]: { at: new Date().toISOString(), fid: s.fid, inst: s.inst, d: s.side, lot: s.lot, sl: NaN, tp: NaN, exit: s.exit, kind: 'line', ln: s.sid, robot: true, fol: s.lk } } });
  if (ordRobotCut()) await arMark(S).catch(() => { }); /* la ligne d'arrêt d'abord : tu peux fermer l'appli juste après */
  if (lnCap({ ...s, robot: true })) s = await lnSave(s, { slD: Math.min(s.slD0 || s.slD, s.slD) }); /* chez un robot d'avant la v9 : pas plus loin que la distance de départ, et le lot entier */
  { const x = (CT.orLines || {})[s.sid]; if (x && (x.robot || x.pk || x.orderId || (x.cid && x.sendAt))) throw new Error('Entrée déjà en route : rien n’est renvoyé.'); }
  await lnSave(s, { pk: cid, pkAt: Date.now() }); /* noté AVANT de partir : si la réponse se perd, on cherche ce plan chez cTrader au lieu de surveiller en double */
  let r; try { lnGuard(s); r = await lnGo(s, ordParkSend(S, s.side, s.slD, { timeInForce: 1, expirationTimestamp: Math.round(s.exp), comment, clientOrderId: cid })); }
  catch (e) { if (!e.lost) await lnSave(s, { pk: '' }); throw e; }
  const oid = String((r.order || {}).orderId || '');
  await lnSave(s, { pk: '', robot: true, orderId: oid, cid, rcid: cid, ordPx: NaN, state: s.state === 'placed' ? 'wait' : s.state, msg: '' });
  folSoon(100);
  await lnFiche(s, '☁️ Confiée au robot cloud : il surveille la ligne, même appli fermée', { orderId: oid, cid, status: 'armed' });
}
/* plan confié au robot sans réponse : est-il arrivé ? Tant qu'on ne sait pas, ni l'appli ni un 2ᵉ plan ne prennent la main */
async function lnParkFind(s) {
  await ordReconcile(); const k = s.pk, po = lnPosOf(k); if (po) { await lnSave(s, { pk: '', rcid: k, cid: k }); await lnRobotFilled(s, po); return null; }
  const o = Object.values(OR.ord).find(x => (ordCmt(x) + ' ').startsWith('TP-app ' + k + ' '));
  if (o) return lnSave(s, { pk: '', robot: true, robotErr: 0, orderId: String(o.orderId), cid: k, rcid: k, state: s.state === 'placed' ? 'wait' : s.state, msg: '' });
  const d = await lnDealOf({ ...s, orderId: '', cid: k }, s.armT); if (d) { await lnFilled(s, String(d.positionId)); return null; }
  if (s.pkAt && ordLostWait(s.pkAt)) { await lnSave(s, { msg: 'Plan envoyé au robot sans réponse : j’attends avant d’en envoyer un autre' }); return null; } /* il peut encore arriver : jamais un deuxième plan avant d'en être sûr */
  return lnSave(s, { pk: '' });
}
const lnPosOf = cid => cid && Object.values(OR.pos).find(p => { const c = ordCmt(p); return c === 'TP-app ' + cid || c.startsWith('TP-app ' + cid + ' '); });
async function lnRobotFilled(s, po) {
  const at = Number(po.tradeData && po.tradeData.openTimestamp) || Date.now();
  await lnSave(s, { ...lnLkDist(s, lnAt(lnGeo(s), at, s.inst), at), state: 'filled', robot: false, msg: '☁️ Entrée déclenchée par le robot', end: new Date().toISOString() });
  await lnFiche(s, '☁️ Entrée déclenchée par le robot', { status: 'filled', posId: String(po.positionId) });
  toast(`✅ ${s.inst} : entrée sur ligne déclenchée par le robot.`); ordVib([30, 50, 30]);
  if (typeof ctSyncNow === 'function') setTimeout(() => ctSyncNow(false), 2500); /* la fiche se relie à sa position */
}
/* l'appli ouverte regarde ce que fait le robot ; elle ne touche à rien tant qu'il tourne */
async function lnRobotObserve(s) {
  if (s.tb) return lnRest(s);
  if (!(s.orderId && OR.ord[s.orderId]) && !lnPosOf(s.cid)) { /* il a retiré un doublon et gardé l'autre (v11) : c'est le même plan, on suit celui qui reste */ const x = Object.values(OR.ord).find(o => { const q = (CT.orSent || {})[ordCid(o)]; return q && q.ln === s.sid && ordCid(o) !== s.cid; }); if (x) s = await lnSave(s, { orderId: String(x.orderId), cid: ordCid(x), rcid: ordCid(x) }); }
  const now = Date.now(), alive = ordRobotAlive(), o = s.orderId && OR.ord[s.orderId];
  if (o) {
    if (!alive) return lnRobotTakeBack(s);
    if (lnPlanNew(o)) return lnRobotTakeBack(s, 'Robot à mettre à jour : l’appli garde cette entrée');
    if (!lnRobOk(s)) return lnRobotTakeBack(s, lnFinNear(s) ? `Ton ${s.fin} finit bientôt : l’appli garde cette entrée` : 'Robot à mettre à jour : l’appli garde cette cassure');
    const d = lnGeo(s); if (!d) return lnStop(s, 'invalid', 'Ligne introuvable');
    if (JSON.stringify([d.a, d.b, d.ka, d.kb, d.ext, d.tol]) !== JSON.stringify([s.geo.a, s.geo.b, s.geo.ka, s.geo.kb, s.geo.ext, s.geo.tol])) { /* ligne déplacée : nouveau plan pour le robot */
      return lnReplan(s, { geo: lnCopy(d), ...lnFinExp(s) });
    }
    { const x = lnFinExp(s); if (x) return now > x.exp ? lnStop(await lnSave(s, x), 'expired', LN_WHY.e()) : lnReplan(s, x); if (s.fin && now > s.exp) return lnStop(s, 'expired', LN_WHY.e()); } /* biseau du stop ou de l'objectif : bougé, ou fini */
    if (s.lk && folReady(s)) { const p = lnLkDist(s, lnAt(d, now, s.inst)), ch = {}; for (const k of ['slD', 'tpD']) if (p[k] !== undefined && Math.abs(p[k] - ordNum(s[k])) >= lnTol(d) / 4) ch[k] = p[k]; if (Object.keys(ch).length) s = await lnSave(s, ch); } /* le robot v3 suit les lignes du stop et de l'objectif : l'appli affiche seulement */
    else if (s.lk && now - (s.lkAt || 0) > 5 * 6e4) { /* stop / objectif sur une ligne non parallèle : nouveau plan quand l'écart a vraiment changé (5 min au moins entre deux) */
      const p = lnLkDist(s, lnAt(d, now, s.inst)), far = k => p[k] !== undefined && Math.abs(p[k] - ordNum(s[k])) >= Math.max(lnTol(d), 0.05 * ordNum(s[k]));
      if (far('slD') || far('tpD')) return lnReplan(s, { ...p, lkAt: now });
    }
    return lnSave(s, ordParked(o) ? { state: s.state === 'placed' ? 'wait' : s.state, msg: '' } : { state: 'placed', ordPx: Number(o.limitPrice), msg: '' });
  }
  const po = lnPosOf(s.cid); if (po) return lnRobotFilled(s, po);
  if (!alive) return lnRobotTakeBack(s);
  if (now > s.exp) return lnStop(s, 'expired', LN_WHY.e());
  { const dl = await lnDealOf({ ...s, orderId: '' }, s.armT); if (dl) return lnFilled(s, String(dl.positionId)); } /* entrée faite, et déjà refermée */
  if (ordRobotCut()) { await new Promise(r => setTimeout(r, 1500)); await ordReconcile(); if (!lnActive((CT.orLines || {})[s.sid])) return; } /* peut-être ta ligne d'arrêt : sa trace le dit */
  { const o = lnTrace(s.cid), w = o && lnTraceWhy(o, s.side); if (w) { await lnStop(s, LN_BAD.includes(w.k) ? 'invalid' : 'expired', w.t); await gfDrop(o).catch(() => { }); return; } }
  if (s.fin && now > s.exp - 36e5) return lnStop(s, 'expired', LN_WHY.e()); /* retiré à l'heure entière d'avant la fin de son biseau */
  return lnStop(s, 'invalid', '☁️ Le robot a retiré l’ordre. Le détail est dans son journal (cTrader → Algo).');
}
/* CHANGER DE MAIN EN DEUX TEMPS (29/12) : nouveau plan pour le robot (`lnReplan`), ou reprise par l'appli (`lnRobotTakeBack`).
   1. son ordre est retiré (refusé = l'erreur remonte, rien d'autre ne part) ; 2. au moins `LN_REST` plus tard (`lnRest`), cTrader est relu, et seulement alors la suite part.
   Entre les deux, une entrée que le robot venait d'envoyer a le temps d'arriver. Avant, l'appli relisait dans la même demi-seconde, ne la voyait pas, et en envoyait une deuxième.
   Pendant ces secondes, personne d'autre ne tient l'entrée : mise en arrière-plan ou téléphone verrouillé, l'appli finit avant de couper (`lnHand`, 10 s au plus). */
const lnHand = () => !!LN.hand || lnList().some(s => s.tb && Date.now() - s.tb < 1e4);
const LN_REST = 2500, lnRestSoon = () => setTimeout(() => lnTick().catch(() => { }), LN_REST + 200);
async function lnReplan(s, patch) {
  await lnCancelOrder(s); s = await lnSave(s, { ...patch, orderId: '', tb: Date.now(), tbW: '' }); lnRestSoon(); return s;
}
async function lnRobotTakeBack(s, why = 'Robot arrêté : l’appli reprend la surveillance de la ligne') {
  await lnCancelOrder(s); s = await lnSave(s, { orderId: '', tb: Date.now(), tbW: why }); lnRestSoon(); return s;
}
async function lnRest(s) {
  if (Date.now() - s.tb < LN_REST) return;
  await ordReconcile(); { const po = lnPosOf(s.cid) || lnPosOf(s.rcid); if (po) return lnRobotFilled(s, po); }
  { const o = Object.values(OR.ord).find(x => s.cid && ordCid(x) === s.cid); if (o) { await lnCancelOrder(await lnSave(s, { orderId: String(o.orderId), tb: Date.now() })); lnRestSoon(); return; } } /* toujours là : le retrait n'était pas passé */
  { const d = await lnDealOf({ ...s, orderId: '' }, s.armT); if (d) return lnFilled(s, String(d.positionId)); } /* le robot est entré, et c'est déjà refermé : pas de 2ᵉ entrée */
  const why = s.tbW; LN.hand = 1;
  try {
    s = await lnSave(s, { robot: false, orderId: '', cid: '', sendAt: 0, msg: '', tb: 0, tbW: '' }); /* plus chez le robot : si l'envoi d'après échoue, l'entrée reste armée ici */
    if (ordRobotAlive() && lnRobOk(s)) return await lnRobotPlace(s);
  } finally { LN.hand = 0; }
  if (why) { await lnFiche(s, '☁️ ' + why); toast(`☁️ ${s.inst} : ${why[0].toLowerCase() + why.slice(1)}, tant qu’elle est ouverte.`, true); }
  return lnStep(s);
}

/* phrase d'état, courte (étiquette du graphique) ou complète (onglet En cours) */
function lnStateTxt(s, short) {
  if (s.quit) return short ? 'bientôt désarmée' : s.msg;
  if (lnNo(s)) return short ? 'refusée pour l’instant' : s.koM;
  if ((s.sendAt && !s.orderId && Date.now() - s.sendAt > 5e3) || (s.pk && Date.now() - s.pkAt > 5e3)) return short ? 'sans réponse' : 'Pas de réponse de cTrader. Je vérifie avant tout nouvel envoi';
  if (s.tb && s.robot) return short ? '☁️ un instant' : s.tbW ? 'L’appli reprend cette entrée au robot. Quelques secondes.' : 'Le robot reçoit ton nouveau plan. Garde l’appli ouverte quelques secondes.';
  if (s.robot && s.state === 'placed') return short ? '☁️ ordre posé' : `☁️ Ordre posé par le robot à ${ordFmt(s.ordPx, ordDg(OR.spec[s.symId]))}${lnOblique(s.geo) ? ' · il le fait suivre la ligne' : ''}`;
  if (s.robot && s.state === 'wait' && !short) { const sp = spWide(s.sid, s.symId, s.slD); if (sp) return '☁️ ' + spMsg(sp); }
  if (s.robot && s.state === 'wait' && !short) return '☁️ Le robot attend ton scénario : ' + (s.kind === 'touch' ? lnMinTxt(s.minN) : `clôture ${s.ut} ${s.side > 0 ? 'au-dessus' : 'en dessous'} de la ligne${s.kind === 'retest' ? ', puis retour' : ''}`);
  if (s.state === 'placed') return short ? 'ordre posé' : (s.orderId ? `Ordre posé à ${ordFmt(s.ordPx, ordDg(OR.spec[s.symId]))}${lnOblique(s.geo) ? ' · il suit la ligne' : ''}` : 'Envoi…');
  if (s.state === 'broken') return short ? 'retour attendu' : `Cassure vue · j’attends le retour sur la ligne (clôture ${s.ut})`;
  if (s.state === 'wait') return s.kind === 'touch' ? (short ? (s.minN ? `${s.minN}ᵉ passage` : 'contact') : (s.msg || lnMinTxt(s.minN))) : (short ? `cassure ${s.ut}` : `J’attends une clôture ${s.ut} ${s.side > 0 ? 'au-dessus' : 'en dessous'} de la ligne`);
  return s.msg || s.state;
}
const lnCardsHtml = () => lnList().sort((a, b) => toTs(b.at) - toTs(a.at)).map(lnCardHtml).join('') + lnDoneHtml();
function lnDoneHtml() {
  const done = Object.values((CT && CT.orLines) || {}).filter(s => !lnActive(s) && s.state !== 'held').sort((a, b) => toTs(b.at) - toTs(a.at)).slice(0, 3);
  /* terminées : une ligne chacune (les 3 dernières), pour savoir ce qui s'est passé sans encombrer */
  return done.length ? `<div class="ln-done"><b>Terminées</b>${done.map(s => `<div>${cvIc(s.state === 'filled' ? 'ok' : s.state === 'invalid' ? 'x' : 'wait')}<b>${esc(s.inst)}</b> ${({ touch: 'contact', break: 'cassure', retest: 'retour' })[s.kind]}<span>${esc(s.msg || '')}</span></div>`).join('')}</div>` : '';
}
function lnCardHtml(s) {
    const pt = v => ordFmt(v, v < 10 ? 1 : 0) + ' pts';
    const h = Math.max(0, Math.round((s.exp - Date.now()) / 36e5)), tp = lnTpD(s), at = (l, st) => l ? l.fix ? '<small>à ton prix, fixe</small>' : `<small>${lnIc(l.geo)} ${st && lkFixe(l.geo, s.side) ? 'fixe une fois en position' : l.m > 0 ? lkMTxt(l.m) + ' pts derrière sa ligne' : 'suit sa ligne'}</small>` : '';
    return `<div class="or-pos ln"><div class="or-pos-h"><span class="or-who">${cvIc2(s.side)}<b>${esc(s.inst)}</b><small>${ordLotTxt(lnLot(s))} lot${lnLot(s) >= 2 ? 's' : ''}, ${({ touch: 'au contact', break: 'sur cassure ' + s.ut, retest: 'au retour ' + s.ut })[s.kind]}</small></span><span class="or-pl"><b>${h >= 1 ? h + ' h' : 'fin'}</b><small>${h >= 1 ? 'restantes' : 'bientôt'}</small></span></div>
      <p class="ln-st${lnNo(s) ? ' ko' : ''}">${cvIc(lnNo(s) ? 'warn' : s.robot ? 'cloud' : 'phone')}<span><b>${esc(hmNb(lnStateTxt(s).replace('☁️ ', '')))}</b><small>${s.robot ? 'Même appli fermée' : 'Tant que l’appli est ouverte'}</small></span></p>
      <div class="or-facts"><span class="sl"><small>stop</small><b>${pt(s.slD)}</b>${at(s.lk && s.lk.sl, 1)}</span><span class="e"><small>entrée</small><b>${lnIc(s.geo)} ${esc(lnGn(s.geo))}</b></span><span class="tp"><small>objectif</small><b>${tp > 0 ? `${frN(tp / s.slD, 1).replace(',0', '')} R` : 'suiveur'}</b>${at(s.lk && s.lk.tp)}</span></div>${lnLot(s) < s.lot - 1e-9 ? `<small class="or-note">Lot réduit de ${ordLotTxt(s.lot)} à ${ordLotTxt(lnLot(s))} : ton stop reste sur sa ligne, plus loin de l’entrée. Même risque.</small>` : ''}${exWaitLine(exLn(s), !(ordNum(s.slD) > 0))}${gfCard('s:' + s.sid)}
      ${LN.off[s.sid] ? '<div class="or-sending">Je la retire de cTrader…</div>' : `<div class="or-closes">${exGraphBtn('l' + s.sid)}${typeof opPrepBtn === 'function' ? opPrepBtn(s) : ''}<button type="button" class="or-hold sm" data-hold="lnoff" data-sid="${s.sid}" data-ms="700"><span class="or-hold-fill"></span><b>Désarmer</b><small>maintiens</small></button></div>`}</div>`;
}
/* ---------- Accueil et Journal : les entrées armées sont visibles partout, pas seulement dans la console ---------- */
function lnHomeHtml(L0) {
  const A = L0 || lnList().sort((a, b) => a.exp - b.exp); if (!A.length) return '';
  return A.map(s => {
    const h = Math.max(0, Math.round((s.exp - Date.now()) / 36e5)), ob = lnName(s.geo);
    const L = (() => { try { const d = lnGeo(s); return d ? lnAt(d, Date.now(), s.inst) : NaN; } catch (e) { return NaN; } })();
    return `<div class="ln-wrap"><button type="button" class="ln-home ${s.state === 'placed' ? 'on' : ''}" data-ln-open="${s.sid}">
      <span class="lh-ic">${s.state === 'placed' ? '📌' : '🎯'}</span>
      <span class="lh-t"><b>${esc(s.inst)} ${s.side > 0 ? '<span class="dir-buy">▲ achat</span>' : '<span class="dir-sell">▼ vente</span>'} ${ordLotTxt(lnLot(s))} · ${LN_KIND[s.kind]}</b>
        <small>${esc(ob)}${Number.isFinite(L) ? ` à ${ordFmt(L, ordDg(OR.spec[s.symId]) || 2)}` : ''} · ${esc(lnStateTxt(s))}</small>
        <small>${exMini(exLn(s)) ? `<b>${exMini(exLn(s))}</b> · ` : ''}${h >= 1 ? `encore ${h} h` : 'expire bientôt'} · ${s.robot ? '☁️ robot : même appli fermée' : '📱 surveillée appli ouverte'}${s.fid ? ' · 📋 fiche' : ''}</small>${gfHome('s:' + s.sid)}</span>
      <span class="lh-go">›</span></button>${typeof opPrepBtn === 'function' ? opPrepBtn(s) : ''}</div>`;
  }).join('');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ln-open]'); if (b) mlShow('l' + b.dataset.lnOpen); });
/* rafraîchit Accueil / Journal quand une entrée change d'état (seulement si ce qu'on y montre a changé) */
let LN_VSIG = '';
function lnViewsRefresh() {
  const sig = lnList().map(s => s.sid + s.state + (s.ordPx || '') + (s.robot ? 1 : 0) + (s.fid || '')).join('|') + '/' + ordListOrds().map(o => [o.orderId, o.limitPrice || o.stopPrice, o.stopLoss, o.takeProfit].join(':')).sort().join('|') + '/' + rsSig(); if (sig === LN_VSIG) return; LN_VSIG = sig;
  try { if (curPage === 'home' && typeof renderHome === 'function') renderHome(); if (curPage === 'journal' && typeof renderTrades === 'function' && !$('jListCard').classList.contains('hide')) renderTrades(); } catch (e) { }
}
setInterval(() => { lnTick().catch(() => { }); }, 15000);
setInterval(() => { try { lnViewsRefresh(); } catch (e) { } }, 3000);
