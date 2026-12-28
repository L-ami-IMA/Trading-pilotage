/* ==========================================================================
   42. SECOND REGARD : les zones de support / résistance et le canal que tu n'as pas tracés (23/12, à sa demande)
   À l'essai : pour tout retirer, enlever ce fichier de index.html (les appels ailleurs sont tous gardés par « typeof sr… »).
   Accord du 23/12 : « tu traces d'abord, elle complète ensuite ».
   · Le bouton ne répond que si tu as déjà tracé quelque chose de récent sur cette UT ; jamais ticket ouvert (une envie d'entrer y trouverait toujours une bonne raison).
   · 3 tracés au plus par UT (un canal, un triangle ou biseau, le reste en zones ; 1 200 bougies lues pour les zones), sur bougies FERMÉES ; rien là où tu as déjà un trait. Figées au moment où tu regardes : elles ne bougent plus, elles cassent (et c'est écrit).
   · Bleu-gris pâle, bande en pointillés, SOUS les bougies ; plus l'UT est grande, plus c'est marqué. Tes traits restent pleins, à tes couleurs.
   · Elles ne vivent pas dans cvDraws : elles ne comptent ni dans tes éléments, ni dans ton droit, ni pour un ordre, sauf « Garder » (→ horizontale à toi, ± la zone, canal ou triangle à toi, `src:'sr'`). La zone gardée va du premier au dernier contact (`t1`), et s'allonge en tirant un bout.
   · « Sur le passé » mesure si elles tiennent mieux que des niveaux pris au hasard (srCheck). Calcul pur en haut du fichier, essayé dans tests/zones.js.
   ========================================================================== */
/* WIN : bougies lues pour les zones (1 200 depuis le 23/12 soir : « plus de contacts, sur un plus grand historique ») ; OWN : âge maximum de TON trait pour ouvrir le second regard */
const SR = { K: 3, WIN: 1200, OWN: 300, HW: .35, REACT: 1.2, SEP: 5, MIN: 4, GAP: 1.4, FAR: 14, MAX: 3 };
/* taille normale d'une bougie : médiane, pour qu'une annonce ne gonfle pas tout */
function srAtr(B) { const L = B.slice(-120).map((b, i, A) => i ? Math.max(b.h, A[i - 1].c) - Math.min(b.l, A[i - 1].c) : b.h - b.l).sort((a, b) => a - b); return L[L.length >> 1] || 0; }
/* sommets et creux d'où le prix est vraiment reparti */
function srPiv(B, A, K = SR.K, re = SR.REACT) {
  const n = B.length, P = [];
  for (let i = K; i < n - K; i++) for (const s of [1, -1]) { /* s = 1 : sommet, −1 : creux */
    const v = s > 0 ? B[i].h : B[i].l; let ok = true;
    for (let j = 1; j <= K && ok; j++) ok = s > 0 ? v >= B[i - j].h && v > B[i + j].h : v <= B[i - j].l && v < B[i + j].l;
    if (!ok) continue; let far = 0; for (let j = i + 1; j <= Math.min(n - 1, i + 4 * K); j++) far = Math.max(far, s > 0 ? v - B[j].l : B[j].h - v);
    if (far >= re * A) P.push({ i, t: B[i].t, p: v, s, r: Math.min(3, far / A) }); /* le prix est vraiment reparti */
  }
  return P;
}
/* bougies fermées, de la plus ancienne à la plus récente → zones, de la plus solide à la moins solide */
function srFind(B, now) {
  B = B.slice(-SR.WIN); const n = B.length, A = srAtr(B); if (n < 60 || !(A > 0)) return [];
  const P = srPiv(B, A);
  const C = P.map(c => {
    const M = P.filter(q => Math.abs(q.p - c.p) <= SR.HW * A).sort((a, b) => a.i - b.i), T = []; M.forEach(q => { const L = T[T.length - 1]; if (L && q.i - L.i < SR.SEP) { if (q.r > L.r) T[T.length - 1] = q; } else T.push(q); });
    if (T.length < SR.MIN) return null;
    const S = T.map(q => q.p).sort((a, b) => a - b), p = (S[(S.length - 1) >> 1] + S[S.length >> 1]) / 2, h = Math.max(.15 * A, (S[S.length - 1] - S[0]) / 2), lo = Math.min(S[0], p - h), hi = Math.max(S[S.length - 1], p + h);
    let side = 0, flips = 0; for (let i = T[0].i; i < n; i++) { const k = B[i].c > hi ? 1 : B[i].c < lo ? -1 : 0; if (k && side && k !== side) flips++; if (k) side = k; }
    if (flips > T.length) return null; /* traversée plus souvent que respectée : ce n'est pas un niveau */
    return { p, lo, hi, n: T.length, pts: T.map(q => ({ t: q.t, p: q.p, s: q.s })), t0: T[0].t, tl: T[T.length - 1].t, atr: A, side, flips, sc: T.reduce((a, q) => a + q.r * (.5 + .5 * q.i / n), 0) - 1.2 * flips };
  }).filter(z => z && z.sc > 0).sort((a, b) => b.sc - a.sc);
  const out = []; for (const z of C) if (!out.some(q => Math.abs(q.p - z.p) < SR.GAP * A)) out.push(z);
  return out;
}
/* les 3 qui servent : proches du prix, des deux côtés si possible, jamais là où un trait passe déjà (L = prix de tes traits maintenant) */
function srPick(Z, px, L) {
  const near = Z.filter(z => Math.abs(z.p - px) <= SR.FAR * z.atr && !L.some(v => v >= z.lo - .5 * z.atr && v <= z.hi + .5 * z.atr)), out = near.slice(0, SR.MAX);
  if (out.length === SR.MAX) for (const s of [1, -1]) if (!out.some(z => s * (z.p - px) > 0)) { const o = near.find(z => s * (z.p - px) > 0); if (o) { out[SR.MAX - 1] = o; break; } }
  return out;
}
/* LE canal du moment, ou rien (un seul : deux canaux à la fois, c'est qu'il n'y en a pas de clair).
   Exigences : 2 touches par bord et 5 au total, chaque bord touché dans la seconde moitié (`AGE`), 3 allers-retours au moins, 30 bougies, presque aucune clôture dehors, prix encore dedans.
   Rendu : bord bas en début (t0, p0) et à la dernière bougie (t1, p1), largeur w. */
/* deux échelles pour les figures : les 300 dernières bougies, puis les 700 dernières avec de plus grands sommets et une tolérance double (son grand canal D1 dure plus de 600 jours) */
const SW = [{ f: 1, WIN: 300, K: 3 }, { f: 2, WIN: 700, K: 6 }];
const SC = { AGE: .5, TOL: .3, OUT: .25, LEN: 30, NB: 5, ALT: 3, WMIN: 2.5, WMAX: 14 };
/* un bord que le prix n'a plus touché depuis longtemps n'est plus un bord : chaque côté doit avoir servi dans la dernière partie de la figure */
const srOld = (T, last, len) => [1, -1].some(s => { const L = T.filter(q => q.s === s).pop(); return !L || last - L.i > SC.AGE * len; });
function srChan(B0) {
  let best = null;
  for (const Q of SW) {
  const B = B0.slice(-Q.WIN), n = B.length, A0 = srAtr(B); if (n < 60 || !(A0 > 0) || (Q.f > 1 && n < 200)) continue;
  const A = A0 * Q.f, P = srPiv(B, A0, Q.K, SR.REACT * Q.f), tol = SC.TOL * A, out = SC.OUT * A, last = n - 1, LEN = SC.LEN * Q.f, sep = SR.SEP * Q.f;
  for (const s of [1, -1]) { /* s = 1 : on part du bord haut */
    const S = P.filter(q => q.s === s), O = P.filter(q => q.s === -s);
    for (let x = 0; x < S.length; x++) for (let y = S.length - 1; y > x; y--) {
      const a = S[x], b = S[y]; if (b.i - a.i < .5 * LEN || last - a.i < LEN) continue; const m = (b.p - a.p) / (b.i - a.i); if (Math.abs(m) > .5 * A0) continue;
      const L = k => a.p + m * (k - a.i), len = last - a.i, max = Math.max(1, Math.floor(len * .02)); if (s * (B[last].c - L(last)) > out) continue;
      let v = 0; for (let k = a.i; k <= last && v <= max; k++) if (s * (B[k].c - L(k)) > out || s * ((s > 0 ? B[k].h : B[k].l) - L(k)) > .9 * A) v++; if (v > max) continue;
      const D = O.filter(q => q.i >= a.i - 5).map(q => ({ q, d: s * (L(q.i) - q.p) })).sort((u, w) => w.d - u.d);
      for (let c = 0; c < Math.min(3, D.length); c++) {
        const w = D[c].d; if (w < SC.WMIN * A || w > SC.WMAX * A) continue; if (s * (L(last) - B[last].c) > w + out) continue;
        let u = v; for (let k = a.i; k <= last && u <= max; k++) { const e = s * (L(k) - B[k].c); if (e > w + out || s * (L(k) - (s > 0 ? B[k].l : B[k].h)) > w + .9 * A) u++; } if (u > max) continue;
        const T = []; [...S.filter(q => q.i >= a.i && Math.abs(q.p - L(q.i)) <= tol), ...D.filter(q => Math.abs(q.d - w) <= tol).map(q => q.q)].sort((g, h) => g.i - h.i).forEach(q => { const l = T.filter(z => z.s === q.s).pop(); if (!l || q.i - l.i >= sep) T.push(q); });
        const nh = T.filter(q => q.s > 0).length, nb = T.length - nh; if (nh < 2 || nb < 2 || T.length < SC.NB) continue; let alt = 0; for (let k = 1; k < T.length; k++) if (T[k].s !== T[k - 1].s) alt++; if (alt < SC.ALT || last - T[T.length - 1].i > .5 * len || srOld(T, last, len)) continue;
        const sc = T.reduce((g, q) => g + Math.min(3, q.r / Q.f) * (.5 + .5 * q.i / n), 0) + .6 * alt + Math.min(3, len / 60) - 1.2 * u; if (best && best.sc >= sc) continue;
        const i0 = Math.min(a.i, T[0].i), off = s > 0 ? -w : 0; best = { ch: true, t0: B[i0].t, p0: L(i0) + off, t1: B[last].t, p1: L(last) + off, w, m, n: T.length, nh, nb, pts: T.map(q => ({ t: q.t, p: q.p, s: q.s })), tl: T[T.length - 1].t, atr: A0, sc, f: Q.f, len: last - i0 };
      }
    }
  }
  }
  return best;
}
/* LA figure qui se resserre : triangle ou biseau (sa capture du 23/12, 18 h 37 : « cette concentration de prix »). Deux droites NON parallèles, prix coincé entre les deux.
   Chaque bord : 2 touches au moins, 5 en tout (6 si la figure est courte), 3 allers-retours ; l'écart a fondu d'au moins 30 % (la sienne : 36 à 41 %) ; la pointe est devant (à 2,3 fois sa longueur au plus, par construction) ; aucune clôture nette dehors.
   Cherchée à deux échelles : les 300 dernières bougies, puis les 700 dernières avec de plus grands sommets et une tolérance double. */
function srWedge(B0) {
  let best = null;
  for (const Q of SW) {
    const B = B0.slice(-Q.WIN), n = B.length, A0 = srAtr(B); if (n < 60 || !(A0 > 0) || (Q.f > 1 && n < 200)) continue;
    const A = A0 * Q.f, P = srPiv(B, A0, Q.K, SR.REACT * Q.f), tol = SC.TOL * A, out = SC.OUT * A, last = n - 1, LEN = SC.LEN * Q.f, sep = SR.SEP * Q.f;
    const lines = s => { /* bords possibles d'un côté : touchés, jamais franchis pour de bon */
      const S = P.filter(q => q.s === s), R = [];
      for (let x = 0; x < S.length; x++) for (let y = S.length - 1; y > x; y--) {
        const a = S[x], b = S[y]; if (b.i - a.i < .5 * LEN || last - a.i < LEN) continue; const m = (b.p - a.p) / (b.i - a.i), L = k => a.p + m * (k - a.i), max = Math.max(1, Math.floor((last - a.i) * .02)); if (s * (B[last].c - L(last)) > out) continue;
        let v = 0; for (let k = a.i; k <= last && v <= max; k++) if (s * (B[k].c - L(k)) > out || s * ((s > 0 ? B[k].h : B[k].l) - L(k)) > .9 * A) v++; if (v > max) continue;
        let hi = -1e18, lo = 1e18; for (let k = a.i; k <= last; k++) { if (B[k].h > hi) hi = B[k].h; if (B[k].l < lo) lo = B[k].l; } const tl = Math.max(tol, .02 * (hi - lo)); /* grande figure : on touche à quelques points près */
        const T = []; for (const q of S) if (q.i >= a.i && Math.abs(q.p - L(q.i)) <= tl && (!T.length || q.i - T[T.length - 1].i >= sep)) T.push(q); if (T.length < 2) continue;
        R.push({ i: a.i, m, L, T, v, sc: T.reduce((g, q) => g + Math.min(3, q.r / Q.f) * (.5 + .5 * q.i / n), 0) - 1.2 * v });
      }
      return R.sort((a, b) => b.sc - a.sc).slice(0, 40);
    };
    const H = lines(1), D = H.length ? lines(-1) : [];
    for (const h of H) for (const d of D) {
      const i0 = Math.max(h.i, d.i), len = last - i0, w0 = h.L(i0) - d.L(i0), w1 = h.L(last) - d.L(last), g = d.m - h.m; if (len < LEN || Math.abs(h.i - d.i) > .5 * len || !(g > 0) || w1 < .8 * A || w0 < SC.WMIN * A || w1 > .7 * w0) continue;
      const T = [...h.T, ...d.T].sort((a, b) => a.i - b.i); if (T.length < (len >= 2 * LEN ? SC.NB : SC.NB + 1) || last - T[T.length - 1].i > .4 * len || srOld(T, last, len)) continue; let alt = 0; for (let k = 1; k < T.length; k++) if (T[k].s !== T[k - 1].s) alt++; if (alt < SC.ALT) continue;
      const sc = h.sc + d.sc + .6 * alt + Math.min(3, len / 60); if (best && best.sc >= sc) continue;
      const j0 = Math.min(h.i, d.i), E = x => { const u = x.T[0], w = x.T[x.T.length - 1]; return { a: { t: B[u.i].t, p: x.L(u.i) }, b: { t: B[w.i].t, p: x.L(w.i) } }; }, fl = .2 * w0 / len, up = h.m > fl ? 1 : h.m < -fl ? -1 : 0, lo = d.m > fl ? 1 : d.m < -fl ? -1 : 0;
      best = { ch: true, tri: true, t0: B[j0].t, t1: B[last].t, lo: E(d), hi: E(h), p1: d.L(last), h1: h.L(last), ml: d.m, mh: h.m, w0, w1, n: T.length, nh: h.T.length, nb: d.T.length, pts: T.map(q => ({ t: q.t, p: q.p, s: q.s })), tl: T[T.length - 1].t, atr: A0, sc, len: last - j0,
        nm: up > 0 && lo > 0 ? 'Biseau montant' : up < 0 && lo < 0 ? 'Biseau descendant' : !up && lo > 0 ? 'Triangle ascendant' : up < 0 && !lo ? 'Triangle descendant' : 'Triangle' };
    }
  }
  return best;
}
/* canal ou triangle, quand les deux collent au même mouvement : deux droites libres s'ajustent toujours un peu mieux que deux parallèles, donc le triangle doit être meilleur d'au moins 15 % */
const srArb = (C, W) => W.sc > 1.15 * C.sc ? W : C;
/* ce qui lui est arrivé depuis qu'elle est figée : clôture nette de l'autre côté = cassée */
function srBroke(z, B, P, now) { let s = z.side; for (const b of B) { if (b.t < z.at || b.t + P > now) continue; const k = b.c > z.hi + .25 * z.atr ? 1 : b.c < z.lo - .25 * z.atr ? -1 : 0; if (k && s && k !== s) return { t: b.t + P, dir: k }; if (k) s = k; } return null; }

/* ---------- est-ce que ça marche ? Le passé rejoué, sans jamais regarder devant ----------
   Toutes les 10 bougies : zones calculées avec les 1 200 précédentes au plus, puis on suit les 120 suivantes. Au premier contact : repart de 1,5 bougie normale avant de clôturer derrière = « tient ».
   Témoin : même largeur, même côté, distance voisine, tirée au hasard. Chaque contact ne compte qu'une fois. */
function srFate(B, i, z, s, m = 0) { /* s = 1 : le prix est au-dessus (support) ; m : pente par bougie (bord de canal) */
  const A = z.atr, top = k => (s > 0 ? z.hi : z.lo) + m * (k - i), bot = k => (s > 0 ? z.lo : z.hi) + m * (k - i); let j = i; const e = Math.min(B.length, i + 120);
  for (; j < e; j++) if (s > 0 ? B[j].l <= top(j) : B[j].h >= top(j)) break; if (j >= e) return null;
  for (let k = j; k < Math.min(B.length, j + 60); k++) { if (s * (B[k].c - bot(k)) < -.25 * A) return { j, ok: 0 }; if (k > j && (s > 0 ? B[k].h - top(k) : top(k) - B[k].l) >= 1.5 * A) return { j, ok: 1 }; }
  return null;
}
function srReplay(B, rnd = Math.random) {
  const r = { z: [0, 0], h: [0, 0], c: [0, 0], g: [0, 0], w: [0, 0], x: [0, 0], nc: 0, nw: 0, nt: 0 }, seen = new Map(), dup = (k, j, p, w) => { const L = seen.get(k + j) || []; if (L.some(q => Math.abs(q - p) <= w)) return true; L.push(p); seen.set(k + j, L); return false; };
  for (let i = 300; i < B.length - 20; i += 10) {
    const px = B[i - 1].c, V = B.slice(Math.max(0, i - SR.WIN), i), Z = i >= 600 ? srFind(V) : [], W = srPick(Z, px, []);
    for (const z of W) {
      const s = px > z.hi ? 1 : px < z.lo ? -1 : 0, d = Math.abs(px - z.p); if (!s || d < .8 * z.atr) continue;
      const f = srFate(B, i, z, s); if (f && !dup('z', f.j, z.p, z.atr * .5)) { r.z[0]++; r.z[1] += f.ok; }
      for (let q = 0, g = 0; q < 4 && g < 30; g++) { const p = px - s * d * (.6 + .8 * rnd()); if (Math.abs(p - px) < .8 * z.atr || Z.some(o => Math.abs(o.p - p) < .8 * z.atr)) continue; q++; const c = { atr: z.atr, p, lo: p - (z.p - z.lo), hi: p + (z.hi - z.p) }, m = srFate(B, i, c, s); if (m && !dup('h', m.j, p, z.atr * .1)) { r.h[0]++; r.h[1] += m.ok; } }
    }
    /* canal et triangle : leurs deux bords, contre des droites de même pente tirées au hasard */
    if (i % 20 === 0) {
      r.nt++; const fig = (C, k, g) => { for (const s of [1, -1]) { /* k : la figure, g : son témoin */
        const m = C.tri ? (s > 0 ? C.ml : C.mh) : C.m, e = (s > 0 ? C.p1 : C.tri ? C.h1 : C.p1 + C.w) + m, d = Math.abs(px - e); if (s * (px - e) < .8 * C.atr) continue; const h = SC.TOL * C.atr, E = p => ({ atr: C.atr, p, lo: p - h, hi: p + h }), f = srFate(B, i, E(e), s, m); if (f && !dup(k, f.j, e, C.atr)) { r[k][0]++; r[k][1] += f.ok; }
        for (let q = 0, n = 0; q < 6 && n < 30; n++) { const p = px - s * d * (.6 + .8 * rnd()); if (Math.abs(p - px) < .8 * C.atr || Math.abs(p - e) < .6 * C.atr) continue; q++; const o = srFate(B, i, E(p), s, m); if (o && !dup(g, o.j, p, C.atr * .1)) { r[g][0]++; r[g][1] += o.ok; } }
      } };
      const C = srChan(V), D = srWedge(V); if (C) { r.nc++; fig(C, 'c', 'g'); } if (D) { r.nw++; fig(D, 'w', 'x'); }
    }
  }
  return r;
}
/* verdict prudent : l'écart doit dépasser nettement ce que le hasard donne avec ce nombre de cas */
function srVerdict(r, Z = 'z', H = 'h') {
  const [n, a] = r[Z], [m, b] = r[H]; if (n < 80 || m < 80) return { k: 'few', n, m }; const p = a / n, q = b / m, se = Math.sqrt(p * (1 - p) / n + q * (1 - q) / Math.min(m, 2 * n)), d = p - q;
  return { k: d > Math.max(.03, 2.5 * se) ? 'yes' : d < -Math.max(.03, 2.5 * se) ? 'bad' : 'no', p, q, d, se, n, m };
}
/* ===== fin du calcul pur ===== */

/* ---------- à l'écran ---------- */
CV_I.eye = '<path d="M2.500 12s3.500-6.500 9.500-6.500S21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>';
const SR_C = '143,169,201', SR_A = { W1: .3, D1: .26, H3: .22, H1: .18, M15: .14, M5: .11 }; /* bleu-gris : ni le vert / rouge des bougies, ni une de tes couleurs */
var SV = { busy: false, R: {}, on: {}, sel: null, tipT: 0, ck: null };
const srKey = () => CV.inst + '|' + CV.ut, srOn = () => !!SV.on[srKey()] && !(typeof OR !== 'undefined' && OR.sheet);
const srClosed = () => { const now = Date.now(), P = cvPer(CV.ut); return CV.bars.filter(b => b.t + P <= now); };
/* tes propres traits récents sur CETTE UT : la condition pour demander un second regard */
function srMine() { const B = CV.bars; if (!B.length) return []; const t0 = B[Math.max(0, B.length - SR.OWN)].t; return cvDrList().filter(d => d.ut === CV.ut && vtLn(d) && d.src !== 'sr' && toTs(d.at) >= t0); }
/* où passent maintenant les traits que tu vois ici : là, l'appli se tait */
function srYours() { const now = Date.now(); return cvDrVis(true).flatMap(d => cvEdges(d)).map(e => lnAt(e, now, CV.inst)).filter(Number.isFinite); }
function srNo(x = '') { const N = ((CT && CT.srNo) || {})[srKey() + x] || [], t0 = Date.now() - SR.OWN * cvPer(CV.ut); return N.filter(x => x[1] > t0); }
function srTip(s, ms = 6000) { CV.tip = s; clearTimeout(SV.tipT); SV.tipT = setTimeout(() => { if (CV.tip === s) { CV.tip = ''; cvHintSync(); } }, ms); cvHintSync(); }
/* plus d'historique : le graphique charge ses anciennes bougies, 400 par 400 (3 demandes au plus) */
async function srDeep() { for (let g = 0; g < 4 && CV.bars.length < SR.WIN + 5 && CV.more; g++) { for (let w = 0; CV.loading && w < 20; w++) await new Promise(r => setTimeout(r, 150)); const n = CV.bars.length; await cvMore(); if (CV.bars.length === n) break; } }
async function srLook() {
  const k = srKey(); SV.sel = null; if (SV.busy) return; navigator.vibrate?.(8);
  if (SV.on[k]) { delete SV.on[k]; delete SV.R[k]; CV.tip = ''; srChrome(); cvHintSync(); cvDirty(); return; }
  if (!CV.bars.length) { srTip('Attends les bougies de cTrader'); return; }
  if (!srMine().length) { srTip(`Trace d’abord ta lecture en ${CV.ut} : une ligne suffit`); const t = CV.el.querySelector('.cv-draw'); t.classList.remove('sr-nud'); void t.offsetWidth; t.classList.add('sr-nud'); return; }
  if (CV.bars.length < SR.WIN && CV.more) { SV.busy = true; srChrome(); srTip('Je remonte dans l’historique…', 15000); try { await srDeep(); } catch { } SV.busy = false; if (!CV.on || srKey() !== k) { CV.tip = ''; srChrome(); cvHintSync(); return; } }
  const B = srClosed(), L = B[B.length - 1]; if (!L) { srChrome(); return; } const no = srNo(), at = L.t + cvPer(CV.ut);
  let F = [srChan(B), srWedge(B)].map((z, i) => z && Object.assign(z, { id: i ? 't' : 'c', at })).filter(Boolean); const out = [];
  F = F.filter(z => { z.who = srWho(z); if (!z.who && !srNo('|' + z.id).some(x => Math.abs(lnAt(cvEdges(srCd(z))[0], x[1], CV.inst) - x[0]) < .8 * z.atr)) return true; out.push(z); return false; });
  if (F.length > 1) { const [E, G] = F.map(z => cvEdges(srCd(z))); if (E.some(e => G.some(g => srNear(e, g, F[1]))) || srSame(E, G, F[0].t0, F[0].t1, F[1].t0)) { const w = srArb(...F), o = F.find(z => z !== w); w.alt = o; o.alt = w; F = [w]; } } /* canal OU triangle ? Deux lectures du même mouvement : une seule (`srArb`), l'autre reste à un toucher (« Autre lecture »). Deux mouvements différents : les deux. */
  const Z = srPick(srFind(B).filter(z => !no.some(x => Math.abs(x[0] - z.p) < z.atr)), L.c, srYours()).slice(0, SR.MAX - F.length).map((z, i) => ({ ...z, id: i, at, side: z.side || (L.c > z.hi ? 1 : L.c < z.lo ? -1 : 0) })), n = Z.length;
  const say = out.length && !F.length ? out.reduce((g, z) => z.sc > g.sc ? z : g) : null; SV.say = say && say.who && say.who.ut === CV.ut && srKind(say, say.who) ? { k, z: say } : null; /* une nouvelle figure à montrer : on ne parle que d'elle. Sinon, ses touches s'affichent sur ton tracé */
  SV.R[k] = [...Z, ...F]; SV.on[k] = 1; const W = [...F.map(z => 'un ' + srNm(z).toLowerCase()), ...(n ? [n > 1 ? `${n} zones` : 'une zone'] : [])], one = W.length === 1 && n < 2, s = W.length > 1 ? W.slice(0, -1).join(', ') + ' et ' + W[W.length - 1] : W[0] || '';
  srTip(s ? (say && say.who ? srSay(say) + '. ' : '') + `${s[0].toUpperCase()}${s.slice(1)} : touche ${one ? (F.length ? 'son bord' : 'la zone') : 'ce que tu veux garder'}` : say ? srSay(say) : `Pas de canal ni de biseau net en ${CV.ut}, et pas de zone que tu n’aies déjà`, s && !say ? 6000 : 9000); srChrome(); cvDirty();
}
const srNm = z => z.tri ? z.nm : z.ch ? 'Canal' : 'Zone';
/* la figure proposée, écrite comme une des tiennes : même calcul des bords, donc même place une fois gardée. Bord bas d'abord. */
const srCd = z => z.tri ? { id: '_sr' + srKey() + z.id, type: 'tri', ut: CV.ut, a: { ...z.lo.a }, b: { ...z.lo.b }, c: { ...z.hi.a }, d: { ...z.hi.b } } : { id: '_sr' + srKey() + z.id, type: 'chan', ut: CV.ut, a: { t: z.t0, p: z.p0 }, b: { t: z.t1, p: z.p1 }, dp: z.w, ext: 1 };
/* deux bords confondus sur la seconde moitié de la figure (une oblique plus courte est prolongée pour comparer) */
const srNear = (e, m, z) => [z.t0 + (z.t1 - z.t0) * .5, z.t1].every(t => Math.abs(lnAt({ ...e, ext: 2 }, t, CV.inst) - lnAt(m.type === 'h' ? m : { ...m, ext: 2 }, t, CV.inst)) < .8 * z.atr);
/* deux figures du MÊME mouvement : durées voisines (du simple au double) et plus de la moitié de l'espace en commun, au milieu et à la fin. Un petit triangle dans un grand canal reste une autre lecture. */
function srSame(E, G, t0, t1, s0) {
  if (E.length < 2 || G.length < 2) return false; const a = lnOpenMs(t0, t1, CV.inst), b = lnOpenMs(s0, t1, CV.inst); if (!(b > 0) || a / b > 2 || b / a > 2) return false;
  const at = (Q, t) => Q.map(e => lnAt({ ...e, ext: 2 }, t, CV.inst)).sort((x, y) => x - y);
  return [t0 + (t1 - t0) * .5, t1].every(t => { const [l, h] = at(E, t), [m, k] = at(G, t); return Math.min(h, k) - Math.max(l, m) > .5 * Math.max(h - l, k - m); });
}
/* tu l'as déjà : un de tes traits passe dans la zone ; pour une figure, un bord d'un de tes canaux ou triangles, ou tes traits sur les deux bords */
function srClash(z, Y = srYours()) {
  if (!z.ch) return Y.some(v => v >= z.lo - .5 * z.atr && v <= z.hi + .5 * z.atr);
  return !!srWho(z);
}
/* celui de tes tracés qui dit déjà la même chose : les deux bords au même endroit, ou une figure de la MÊME sorte sur le même mouvement (même UT : un bord commun suffit).
   Un biseau n'est pas le doublon d'un canal : son petit canal D1 lui cachait son biseau D1 (23/12, 23 h 18). */
const srKind = (z, d) => (d.type === 'tri') === !!z.tri;
function srWho(z) {
  const E = cvEdges(srCd(z)), L = cvDrVis(true), hit = (d, e) => cvEdges(d).some(m => srNear(e, m, z));
  return L.find(d => cvIsZone(d) && (E.every(e => hit(d, e)) || (srKind(z, d) && ((d.ut === CV.ut && E.some(e => hit(d, e))) || srSame(E, cvEdges(d), z.t0, z.t1, Math.min(...cvPts(d).map(k => d[k].t))))))) || (E.every(e => L.some(d => hit(d, e))) ? L.find(d => hit(d, E[0])) : null);
}
/* rien de nouveau : dire pourquoi, sinon « rien de plus solide » laisse chercher */
function srSay(z) {
  const nm = srNm(z).toLowerCase(), d = z.who, t = `${z.n} touches`; if (!d) return `Tu avais caché ce ${nm} : ${t}`;
  const his = d.type === 'chan' ? 'canal' : d.type === 'tri' ? cvFig(d) : d.type === 'h' || d.type === 'seg' ? 'trait' : 'tracé';
  return d.ut === CV.ut && srKind(z, d) && cvIsZone(d) ? `Ton ${his} ${CV.ut}, je le vois aussi : ${t}` : `Je vois un ${nm} (${t}), mais ton ${his} ${d.ut} passe déjà là`;
}
function srBrokeC(z, B, P, now) { const [lo, hi] = cvEdges(srCd(z)), q = .25 * z.atr; for (const b of B) { if (b.t < z.at || b.t + P > now) continue; const t = b.t + P; if (b.c > lnAt(hi, t, CV.inst) + q) return { t, dir: 1 }; if (b.c < lnAt(lo, t, CV.inst) - q) return { t, dir: -1 }; } return null; }
/* ce qui reste à montrer : si tu traces dessus, la sienne s'efface */
function srShown() {
  if (!srOn()) return []; const Y = srYours(), B = CV.bars, P = cvPer(CV.ut), now = Date.now();
  return (SV.R[srKey()] || []).filter(z => !z.off && !srClash(z, Y)).map(z => { if (!z.brk) { const q = (z.ch ? srBrokeC : srBroke)(z, B, P, now); if (q) z.brk = q; } return z; });
}
const srX = (z, PW) => [Math.max(0, cvX(cvIdxT(z.t0))), z.brk ? Math.min(PW, cvX(cvIdxT(z.brk.t))) : PW];
function srBands(x, PW, PH) { /* sous les bougies */
  const Z = CV.srZ = srShown(); if (!Z.length) return; x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip();
  for (const z of Z) {
    if (z.ch) { /* canal : intérieur à peine teinté, deux bords en pointillés, coupé net s'il est cassé */
      const [g, h] = cvEdges(srCd(z)).map(cvSegPx), on = SV.sel === z.id; x.save(); x.beginPath(); x.rect(0, 0, srX(z, PW)[1], PH); x.clip();
      if (on) { x.fillStyle = `rgba(${SR_C},${(SR_A[CV.ut] || .16) * .5})`; x.beginPath(); x.moveTo(...g.s0); x.lineTo(...g.s1); x.lineTo(...h.s1); x.lineTo(...h.s0); x.closePath(); x.fill(); } /* teinté seulement une fois touché (24/12 : trop de remplissages) */
      x.strokeStyle = `rgba(${SR_C},${z.brk ? .45 : on ? 1 : .85})`; x.lineWidth = on ? 2 : 1.4; x.setLineDash([8, 6]); for (const l of [g, h]) { x.beginPath(); x.moveTo(...l.s0); x.lineTo(...l.s1); x.stroke(); } x.restore(); continue;
    }
    const [a, b] = srX(z, PW), t = cvYp(z.hi), h = Math.max(4, cvYp(z.lo) - t), on = SV.sel === z.id, f = (SR_A[CV.ut] || .16) * (z.brk ? .45 : 1) * (on ? 1.6 : 1); if (b <= 0 || a >= PW) continue;
    x.fillStyle = `rgba(${SR_C},${f})`; x.fillRect(a, t, b - a, h); x.strokeStyle = `rgba(${SR_C},${z.brk ? .4 : on ? 1 : .75})`; x.lineWidth = on ? 1.6 : 1; x.setLineDash([5, 5]);
    for (const yy of [t, t + h]) { x.beginPath(); x.moveTo(a, Math.round(yy) + .5); x.lineTo(b, Math.round(yy) + .5); x.stroke(); }
  }
  x.restore();
}
function srLabels(x, PW, PH) { /* le nombre de touches ; les touches elles-mêmes seulement sur la zone choisie */
  const Z = CV.srZ || [], me = SV.say && SV.say.k === srKey() && SV.on[SV.say.k] && srWho(SV.say.z) ? SV.say.z : null; CV.srE = []; if (!Z.length && !me) return; x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip(); x.font = '600 11px system-ui,sans-serif'; x.textBaseline = 'bottom'; x.lineJoin = 'round';
  const ys = []; /* étiquettes déjà posées : celle du canal, dessinée en dernier, s'écarte */
  const dots = z => { if (SV.sel === z.id || z === me) for (const q of z.pts) { const qx = cvX(cvIdxT(q.t)), qy = cvYp(q.p) - q.s * 9; x.beginPath(); x.arc(qx, qy, 4, 0, 7); x.fillStyle = '#000'; x.fill(); x.strokeStyle = `rgb(${SR_C})`; x.lineWidth = 2; x.stroke(); } };
  if (me) dots(me);
  for (const z of Z) {
    if (z.ch) { /* son nom, au bord droit, sur le bord du canal qui est à l'écran */
      const [lo, hi] = cvEdges(srCd(z)).map(cvSegPx), b = Math.min(srX(z, PW)[1], z.tri ? Math.max(lo.s1[0], hi.s1[0]) : 1e9), at = (g, X) => g.ay + (g.by - g.ay) * (X - g.ax) / ((g.bx - g.ax) || 1), nm = srNm(z).toLowerCase(), s = z.brk ? nm + ' cassé' : `${nm}, ${z.n} touches`, w = x.measureText(s).width + 5;
      const up = Math.min(at(hi, b), at(hi, b - w)) - 5, dn = Math.max(at(lo, b), at(lo, b - w)) + 17; let y = up > 64 && up < PH ? up : dn > 20 && dn < PH - 6 ? dn : 0; /* 64 : sous la consigne */
      for (let k = 0; k < 3 && y && ys.some(v => Math.abs(v - y) < 14); k++) y += y === up || y < up ? -15 : 15;
      if (y && b > w) { x.textAlign = 'right'; x.strokeStyle = '#000'; x.lineWidth = 3; x.strokeText(s, b - 5, y); x.fillStyle = `rgba(${SR_C},${z.brk ? .7 : 1})`; x.fillText(s, b - 5, y); }
      dots(z); continue;
    }
    const [a, b] = srX(z, PW), t = cvYp(z.hi), s = z.brk ? 'zone cassée' : `zone, ${z.n} touches`; if (b <= 0 || a >= PW) continue;
    const up = cvYp(z.lo) < 4, dn = t > PH - 4;
    if (up || dn) { /* hors de l'écran : un repère au bord, à toucher pour la voir */
      const k = CV.srE.filter(e => e.up === up).length, y = up ? 56 + k * 32 : PH - 34 - k * 32, q = `${up ? '↑' : '↓'} zone à ${cvFmt(z.p, z.p > 500 ? 0 : cvDig())}`, w = x.measureText(q).width + 20;
      x.fillStyle = '#0b1420ee'; cvRR(x, PW - w - 5, y, w, 26, 13); x.fill(); x.strokeStyle = `rgba(${SR_C},.8)`; x.lineWidth = 1; x.setLineDash([4, 4]); x.stroke(); x.setLineDash([]); x.fillStyle = `rgb(${SR_C})`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q, PW - 5 - w / 2, y + 13.5); x.textBaseline = 'bottom';
      CV.srE.push({ id: z.id, up, x: PW - w - 5, y }); continue;
    }
    x.textAlign = 'right'; x.strokeStyle = '#000'; x.lineWidth = 3; x.strokeText(s, b - 5, t - 3); ys.push(t - 3); x.fillStyle = `rgba(${SR_C},${z.brk ? .7 : 1})`; x.fillText(s, b - 5, t - 3);
    dots(z);
  }
  x.restore();
}
function srTap(px, py) {
  const ed = srOn() && (CV.srE || []).find(e => px >= e.x - 8 && py >= e.y - 9 && py <= e.y + 35);
  if (ed) { const z = CV.srZ.find(q => q.id === ed.id), m = CV.yMap, lo = Math.min(m.lo, z.lo), hi = Math.max(m.hi, z.hi), pad = (hi - lo) * .06; CV.ym = { mid: (lo + hi) / 2, span: hi - lo + 2 * pad }; } /* l'échelle s'ouvre jusqu'à elle ; « Échelle auto » revient */
  let h = ed ? CV.srZ.find(q => q.id === ed.id) : null, bd = 1e9; if (!h && srOn() && CV.yMap) for (const z of CV.srZ || []) { const [a, b] = srX(z, cvPW()); if (z.ch) { for (const l of cvEdges(srCd(z)).map(cvSegPx)) { const vx = l.bx - l.ax, vy = l.by - l.ay, q = Math.abs((px - l.ax) * vy - (py - l.ay) * vx) / (Math.hypot(vx, vy) || 1); if (px >= Math.max(a, l.s0[0]) - 8 && px <= Math.min(b, l.s1[0]) + 8 && q <= 14 && q - 10 < bd) { h = z; bd = q - 10; } } continue; } const t = cvYp(z.hi), q = cvYp(z.lo), d = py < t ? t - py : py > q ? py - q : 0; if (px >= a - 8 && px <= b + 8 && d <= 13 && d < bd) { h = z; bd = d; } }
  if (!h && SV.sel === null) return false; SV.sel = h ? h.id : null; navigator.vibrate?.(6); CV.tip = ''; srChrome(); cvHintSync(); cvDirty(); return true;
}
function srAct(k) {
  const z = (SV.R[srKey()] || []).find(q => q.id === SV.sel); if (!z) return; navigator.vibrate?.(k === 'keep' ? 15 : 8);
  if (k === 'alt') { if (!z.alt) return; SV.R[srKey()] = SV.R[srKey()].map(q => q === z ? z.alt : q); SV.sel = z.alt.id; srChrome(); cvDirty(); return; }
  if (k === 'keep' && z.ch) {
    const dg = 10 ** cvDig(), rd = v => Math.round(v * dg) / dg, d = { ...srCd(z), id: 'd' + Date.now().toString(36), at: new Date().toISOString(), src: 'sr' }; for (const q of cvPts(d)) d[q].p = rd(d[q].p); if (d.dp) d.dp = rd(d.dp);
    cvDrSet([...cvDrList(), d]); z.off = true; SV.sel = null; cvDrChrome(); toast(`C’est ton ${z.tri ? srNm(z).split(' ')[0].toLowerCase() : 'canal'} maintenant : il compte comme les autres.`);
  } else if (k === 'keep') { /* devient une vraie ligne à toi : elle suit alors toutes les règles de tes traits */
    const dg = 10 ** cvDig(), rd = v => Math.round(v * dg) / dg, d = { id: 'd' + Date.now().toString(36), ut: CV.ut, at: new Date().toISOString(), type: 'h', a: { t: z.t0, p: rd(z.p) }, t1: (i => cvHEnd(i + Math.max(5, Math.min(15, .08 * (i - cvIdxT(z.t0))))))(cvIdxT(z.tl)), tol: rd(Math.max(z.hi - z.p, z.p - z.lo)) || 1 / dg, src: 'sr' };
    cvDrSet([...cvDrList(), d]); z.off = true; SV.sel = null; cvDrChrome(); /* pas sélectionnée : sinon « Entrer sur cette ligne » s'afficherait aussitôt */ toast('C’est ton trait maintenant, du premier au dernier contact. Touche-le pour l’allonger.');
  } else { z.off = true; SV.sel = null; const x = z.ch ? '|' + z.id : '', k2 = srKey() + x; if (CT) ctSave({ srNo: { ...(CT.srNo || {}), [k2]: [...srNo(x), z.ch ? [z.p1, z.t1] : [z.p, Date.now()]].slice(-12) } }).catch(() => { }); srChrome(); }
  cvDirty();
}
function srChrome() {
  const b = $('srBtn'), bar = $('cvSrBar'); if (!b) return; const on = !!SV.on[srKey()], ready = CV.bars.length && srMine().length;
  b.classList.toggle('hide', !!CV.tool || !!CV.pendA || !!CV.sel || SV.sel !== null); b.disabled = !!SV.busy; b.classList.toggle('busy', !!SV.busy); b.classList.toggle('on', on); b.classList.toggle('wait', !on && !ready);
  const t = SV.busy ? 'Je cherche…' : on ? 'Masquer' : 'Second regard'; if (b.dataset.t !== t) { b.dataset.t = t; b.innerHTML = `${cvIc('eye')}<span>${t}</span>`; } b.setAttribute('aria-pressed', on);
  const z = on && !CV.sel && (SV.R[srKey()] || []).find(q => q.id === SV.sel && !q.off); if (!z) SV.sel = null; bar.classList.toggle('hide', !z); if (!z) return;
  const ck = CT && CT.srCk, dg = cvDig() > 1 && (z.p || z.p1) > 500 ? 0 : cvDig(), kv = ck && (z.tri ? ck.w : z.ch ? ck.c : ck.v), sl = z.ch && z.p1 - z.p0, way = !z.ch || z.tri ? '' : Math.abs(sl) < .5 * z.w ? 'à plat' : sl > 0 ? 'montant' : 'descendant';
  bar.innerHTML = `<div class="sr-t"><b>${z.brk ? `${srNm(z)} cassé${z.ch ? '' : 'e'} vers le ${z.brk.dir > 0 ? 'haut' : 'bas'}` : z.ch ? `${srNm(z)}${way ? ' ' + way : ''} ${CV.ut} : ${z.n} touches` : `Zone ${CV.ut} : ${z.n} touches`}</b><small>${z.ch ? `${z.nh} en haut, ${z.nb} en bas, ${z.tri ? `écart passé de ${cvFmt(z.w0, dg)} à ${cvFmt(z.w1, dg)} points` : `large de ${cvFmt(z.w, dg)} points`}` : `${cvFmt(z.lo, dg)} à ${cvFmt(z.hi, dg)}`}, dernière touche ${rdAgo(z.tl)}</small></div>
    <div class="sr-a"><button type="button" data-sr="no">Cacher</button><button type="button" class="go" data-sr="keep">Garder comme mon ${z.tri ? srNm(z).split(' ')[0].toLowerCase() : z.ch ? 'canal' : 'trait'}</button></div>
    ${z.alt ? `<button type="button" class="sr-alt" data-sr="alt">${hmIc('loop')}<span>Autre lecture : ${srNm(z.alt).toLowerCase()}, ${z.alt.n} touches</span></button>` : ''}
    <button type="button" class="sr-q" data-sr="ck">${kv && kv.n ? srCkLine(kv) : `Ces ${z.tri ? 'triangles tiennent-ils' : z.ch ? 'canaux tiennent-ils' : 'zones tiennent-elles'} mieux que le hasard ?`}</button>`;
}
const srPc = v => Math.round(100 * v) + ' %';
const srCkLine = v => v.k === 'few' ? 'Pas assez de cas pour juger' : `Sur le passé, ${srPc(v.p)} tiennent. Au hasard : ${srPc(v.q)}`;

/* ---------- « sur le passé » : lancé par toi, avec les bougies de ton broker ---------- */
const SR_UTS = ['H3', 'H1', 'M15', 'M5'];
function srSheet() {
  let el = $('srSh'); if (!el) { el = document.createElement('div'); el.id = 'srSh'; el.className = 'sr-sh hide'; CV.el.appendChild(el); el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-sr-x]')) { SV.ck = null; el.classList.add('hide'); srChrome(); } else if (e.target.closest('[data-sr-go]')) srCheck(); }); }
  const c = SV.ck, k = CT && CT.srCk, v = k && k.v, L = cvInsts().slice(0, 4);
  const row = (n, p, m, c2) => `<div class="sr-r ${c2}"><span>${n}</span><i><em style="width:${Math.round(100 * p)}%"></em></i><b>${srPc(p)}</b></div>`;
  const W = { yes: 'mieux que le hasard', no: 'pas mieux que le hasard', bad: 'moins bien que le hasard', few: 'pas assez de cas' };
  const blk = (nm, q) => q ? `<section><h3 class="${q.k}">${nm} : ${W[q.k]}</h3>${q.k === 'few' ? '' : row('Repoussé', q.p, q.n, 'z') + row('Au hasard', q.q, q.m, '')}<small>${plur(q.n, 'contact')} rejoué${q.n > 1 ? 's' : ''}</small></section>` : '';
  const say = v && ([v, k.c, k.w].some(q => q && q.k === 'yes') ? 'Même quand c’est mieux que le hasard, ça reste un repère : jamais une raison d’entrer à lui seul.' : 'Sur ce passé, rien ne prouve que ces tracés aident. Ne les prends jamais comme une raison d’entrer.');
  el.innerHTML = `<div class="sr-in" role="dialog" aria-modal="true" aria-label="Fiabilité des tracés proposés"><header><b>Ces tracés tiennent-ils ?</b><button type="button" data-sr-x aria-label="Fermer">${cvIc('x')}</button></header>
    ${c ? `<p>Je rejoue ${esc(c.w)}…</p><div class="sr-p"><i style="width:${Math.round(100 * c.n / c.N)}%"></i></div>`
      : `${v ? `${blk('Zones', v)}${blk('Canaux', k.c)}${blk('Triangles et biseaux', k.w)}<p>${say}</p><small>« Repoussé » : après le contact, le prix repart nettement sans clôturer derrière. ${esc(k.who || '')}, le ${new Date(k.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.${k.miss ? ` Pas lu : ${esc(k.miss)}.` : ''}</small>` : `<p>Je reprends les anciennes bougies de ${esc(L.join(', '))} et je regarde chaque fois qu’une zone, un bord de canal ou de triangle a été touché : repoussé ou traversé ? Puis pareil avec des tracés tirés au sort.</p>`}
      ${SV.ckErr ? `<p class="er">${esc(SV.ckErr)}</p>` : ''}<button type="button" class="go" data-sr-go>${v ? 'Refaire' : 'Vérifier sur le passé'}</button><small>Environ une minute. Aucun ordre, lecture seule.</small>`}</div>`;
  el.classList.remove('hide');
}
async function srCheck() {
  if (SV.ck) return; const L = cvInsts().slice(0, 4), T = L.flatMap(i => SR_UTS.map(u => [i, u])), PG = 8, me = SV.ck = { n: 0, N: T.length * PG, w: L[0] || '' }, sum = { z: [0, 0], h: [0, 0], c: [0, 0], g: [0, 0], w: [0, 0], x: [0, 0] }, miss = new Set(), got = new Set(); SV.ckErr = ''; srSheet();
  try {
    if (!T.length) throw new Error('Aucun instrument favori.');
    for (const [i, u] of T) {
      me.w = `${i} en ${u}`; let B = [], to = Date.now(); const base = me.n;
      for (let g = 0; g < PG; g++) {
        if (SV.ck !== me) return; const c = CV.c || await rdConn(), sym = await cvSymbol(c, i); if (!sym) { miss.add(i); break; }
        let R; try { R = await cvFetch(c, sym, u, to, CV_N); } catch (e) { if (e.lost && !e.mute) throw e; miss.add(`${i} ${u}`); break; }
        R = R.filter(b => !B.length || b.t < B[0].t); if (!R.length) break; B = R.concat(B); to = B[0].t - 1; me.n = base + g + 1; if (SV.ck === me) srSheet(); await new Promise(r => setTimeout(r, 230)); /* cTrader limite les demandes d'historique */
      }
      me.n = base + PG; const P = cvPer(u), r = srReplay(B.filter(b => b.t + P <= Date.now())); if (r.z[0]) got.add(i); for (const k in sum) { sum[k][0] += r[k][0]; sum[k][1] += r[k][1]; }
    }
    if (SV.ck !== me) return; if (!sum.z[0] && miss.size) throw new Error('cTrader n’a pas donné les anciennes bougies. Réessaie dans un moment.');
    await ctSave({ srCk: { at: Date.now(), v: srVerdict(sum), c: srVerdict(sum, 'c', 'g'), w: srVerdict(sum, 'w', 'x'), who: [...got].join(', '), miss: [...miss].join(', ') } });
  } catch (e) { if (SV.ck === me) SV.ckErr = e.lost ? 'Connexion à cTrader coupée. Réessaie.' : e.message; }
  finally { if (!CV.c) rdIdle(2e4); if (SV.ck === me) { SV.ck = null; if (CV.on) srSheet(); } }
}
/* une seule fois, à la création du graphique */
function srInit() {
  const b = document.createElement('button'); b.type = 'button'; b.id = 'srBtn'; b.className = 'cv-sr'; $('cvWrap').appendChild(b); b.addEventListener('click', srLook);
  const s = document.createElement('div'); s.id = 'cvSrBar'; s.className = 'cv-srbar hide'; $('cvSelU').appendChild(s);
  s.addEventListener('click', e => { const q = e.target.closest('[data-sr]'); if (!q) return; if (q.dataset.sr === 'ck') { navigator.vibrate?.(6); srSheet(); } else srAct(q.dataset.sr); });
}
/* graphique fermé : la prochaine fois, tu regardes d'abord seul */
function srReset() { SV.on = {}; SV.R = {}; SV.say = null; SV.sel = null; SV.busy = false; SV.ck = null; SV.ckErr = ''; const s = $('srSh'); if (s) s.classList.add('hide'); }
