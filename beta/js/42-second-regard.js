/* ==========================================================================
   42. SECOND REGARD : les zones de support / résistance que tu n'as pas tracées (23/12, à sa demande)
   Accord du 23/12 : « tu traces d'abord, elle complète ensuite ».
   · Le bouton ne répond que si tu as déjà tracé quelque chose de récent sur cette UT ; jamais ticket ouvert (une envie d'entrer y trouverait toujours une bonne raison).
   · 3 zones au plus par UT, sur bougies FERMÉES ; rien là où tu as déjà un trait. Figées au moment où tu regardes : elles ne bougent plus, elles cassent (et c'est écrit).
   · Bleu-gris pâle, bande en pointillés, SOUS les bougies ; plus l'UT est grande, plus c'est marqué. Tes traits restent pleins, à tes couleurs.
   · Elles ne vivent pas dans cvDraws : elles ne comptent ni dans tes éléments, ni dans ton droit, ni pour un ordre, sauf « Garder » (→ horizontale à toi, ± la zone, `src:'sr'`).
   · « Sur le passé » mesure si elles tiennent mieux que des niveaux pris au hasard (srCheck). Calcul pur en haut du fichier, essayé dans tests/zones.js.
   ========================================================================== */
const SR = { K: 3, WIN: 300, HW: .35, REACT: 1.2, SEP: 5, MIN: 3, GAP: 1.4, FAR: 14, MAX: 3 };
/* taille normale d'une bougie : médiane, pour qu'une annonce ne gonfle pas tout */
function srAtr(B) { const L = B.slice(-120).map((b, i, A) => i ? Math.max(b.h, A[i - 1].c) - Math.min(b.l, A[i - 1].c) : b.h - b.l).sort((a, b) => a - b); return L[L.length >> 1] || 0; }
/* bougies fermées, de la plus ancienne à la plus récente → zones, de la plus solide à la moins solide */
function srFind(B, now) {
  B = B.slice(-SR.WIN); const n = B.length, A = srAtr(B); if (n < 60 || !(A > 0)) return [];
  const K = SR.K, P = [];
  for (let i = K; i < n - K; i++) for (const s of [1, -1]) { /* s = 1 : sommet, −1 : creux */
    const v = s > 0 ? B[i].h : B[i].l; let ok = true;
    for (let j = 1; j <= K && ok; j++) ok = s > 0 ? v >= B[i - j].h && v > B[i + j].h : v <= B[i - j].l && v < B[i + j].l;
    if (!ok) continue; let far = 0; for (let j = i + 1; j <= Math.min(n - 1, i + 12); j++) far = Math.max(far, s > 0 ? v - B[j].l : B[j].h - v);
    if (far >= SR.REACT * A) P.push({ i, t: B[i].t, p: v, s, r: Math.min(3, far / A) }); /* le prix est vraiment reparti */
  }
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
/* ce qui lui est arrivé depuis qu'elle est figée : clôture nette de l'autre côté = cassée */
function srBroke(z, B, P, now) { let s = z.side; for (const b of B) { if (b.t < z.at || b.t + P > now) continue; const k = b.c > z.hi + .25 * z.atr ? 1 : b.c < z.lo - .25 * z.atr ? -1 : 0; if (k && s && k !== s) return { t: b.t + P, dir: k }; if (k) s = k; } return null; }

/* ---------- est-ce que ça marche ? Le passé rejoué, sans jamais regarder devant ----------
   Toutes les 10 bougies : zones calculées avec les 300 précédentes, puis on suit les 120 suivantes. Au premier contact : repart de 1,5 bougie normale avant de clôturer derrière = « tient ».
   Témoin : même largeur, même côté, distance voisine, tirée au hasard. Chaque contact ne compte qu'une fois. */
function srFate(B, i, z, s) { /* s = 1 : le prix est au-dessus (support) */
  const A = z.atr, top = s > 0 ? z.hi : z.lo, bot = s > 0 ? z.lo : z.hi; let j = i; const e = Math.min(B.length, i + 120);
  for (; j < e; j++) if (s > 0 ? B[j].l <= top : B[j].h >= top) break; if (j >= e) return null;
  for (let k = j; k < Math.min(B.length, j + 60); k++) { if (s * (B[k].c - bot) < -.25 * A) return { j, ok: 0 }; if (k > j && (s > 0 ? B[k].h - top : top - B[k].l) >= 1.5 * A) return { j, ok: 1 }; }
  return null;
}
function srReplay(B, rnd = Math.random) {
  const r = { z: [0, 0], h: [0, 0] }, seen = new Map(), dup = (k, j, p, w) => { const L = seen.get(k + j) || []; if (L.some(q => Math.abs(q - p) <= w)) return true; L.push(p); seen.set(k + j, L); return false; };
  for (let i = SR.WIN; i < B.length - 20; i += 10) {
    const px = B[i - 1].c, Z = srFind(B.slice(i - SR.WIN, i)), W = srPick(Z, px, []);
    for (const z of W) {
      const s = px > z.hi ? 1 : px < z.lo ? -1 : 0, d = Math.abs(px - z.p); if (!s || d < .8 * z.atr) continue;
      const f = srFate(B, i, z, s); if (f && !dup('z', f.j, z.p, z.atr * .5)) { r.z[0]++; r.z[1] += f.ok; }
      for (let q = 0, g = 0; q < 4 && g < 30; g++) { const p = px - s * d * (.6 + .8 * rnd()); if (Math.abs(p - px) < .8 * z.atr || Z.some(o => Math.abs(o.p - p) < .8 * z.atr)) continue; q++; const c = { atr: z.atr, p, lo: p - (z.p - z.lo), hi: p + (z.hi - z.p) }, m = srFate(B, i, c, s); if (m && !dup('h', m.j, p, z.atr * .1)) { r.h[0]++; r.h[1] += m.ok; } }
    }
  }
  return r;
}
/* verdict prudent : l'écart doit dépasser nettement ce que le hasard donne avec ce nombre de cas */
function srVerdict(r) {
  const [n, a] = r.z, [m, b] = r.h; if (n < 80 || m < 80) return { k: 'few', n, m }; const p = a / n, q = b / m, se = Math.sqrt(p * (1 - p) / n + q * (1 - q) / Math.min(m, 2 * n)), d = p - q;
  return { k: d > Math.max(.03, 2.5 * se) ? 'yes' : d < -Math.max(.03, 2.5 * se) ? 'bad' : 'no', p, q, d, se, n, m };
}
/* ===== fin du calcul pur ===== */

/* ---------- à l'écran ---------- */
CV_I.eye = '<path d="M2.500 12s3.500-6.500 9.500-6.500S21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>';
const SR_C = '143,169,201', SR_A = { W1: .3, D1: .26, H3: .22, H1: .18, M15: .14, M5: .11 }; /* bleu-gris : ni le vert / rouge des bougies, ni une de tes couleurs */
var SV = { R: {}, on: {}, sel: null, tipT: 0, ck: null };
const srKey = () => CV.inst + '|' + CV.ut, srOn = () => !!SV.on[srKey()] && !(typeof OR !== 'undefined' && OR.sheet);
const srClosed = () => { const now = Date.now(), P = cvPer(CV.ut); return CV.bars.filter(b => b.t + P <= now); };
/* tes propres traits récents sur CETTE UT : la condition pour demander un second regard */
function srMine() { const B = CV.bars; if (!B.length) return []; const t0 = B[Math.max(0, B.length - SR.WIN)].t; return cvDrList().filter(d => d.ut === CV.ut && (cvIsLine(d) || cvIsZone(d)) && d.src !== 'sr' && toTs(d.at) >= t0); }
/* où passent tes traits maintenant (toutes UT) : là, l'appli se tait */
function srYours() { const now = Date.now(); return cvDrList().flatMap(d => cvEdges(d)).map(e => lnAt(e, now, CV.inst)).filter(Number.isFinite); }
function srNo() { const N = ((CT && CT.srNo) || {})[srKey()] || [], t0 = Date.now() - SR.WIN * cvPer(CV.ut); return N.filter(x => x[1] > t0); }
function srTip(s, ms = 6000) { CV.tip = s; clearTimeout(SV.tipT); SV.tipT = setTimeout(() => { if (CV.tip === s) { CV.tip = ''; cvHintSync(); } }, ms); cvHintSync(); }
function srLook() {
  const k = srKey(); SV.sel = null; navigator.vibrate?.(8);
  if (SV.on[k]) { delete SV.on[k]; delete SV.R[k]; CV.tip = ''; srChrome(); cvHintSync(); cvDirty(); return; }
  if (!CV.bars.length) { srTip('Attends les bougies de cTrader'); return; }
  if (!srMine().length) { srTip(`Trace d’abord ta lecture en ${CV.ut} : une ligne suffit`); const t = $('cvTools'); t.classList.remove('sr-nud'); void t.offsetWidth; t.classList.add('sr-nud'); return; }
  const B = srClosed(), L = B[B.length - 1]; if (!L) return; const no = srNo(), at = L.t + cvPer(CV.ut);
  SV.R[k] = srPick(srFind(B).filter(z => !no.some(x => Math.abs(x[0] - z.p) < z.atr)), L.c, srYours()).map((z, i) => ({ ...z, id: i, at, side: z.side || (L.c > z.hi ? 1 : L.c < z.lo ? -1 : 0) }));
  SV.on[k] = 1; const n = SV.R[k].length; srTip(n > 1 ? `${n} zones que tu n’as pas tracées : touches-en une` : n ? 'Une zone que tu n’as pas tracée : touche-la' : `Rien de plus solide que tes traits en ${CV.ut}`); srChrome(); cvDirty();
}
/* ce qui reste à montrer : si tu traces dessus, la sienne s'efface */
function srShown() {
  if (!srOn()) return []; const Y = srYours(), B = CV.bars, P = cvPer(CV.ut), now = Date.now();
  return (SV.R[srKey()] || []).filter(z => !z.off && !Y.some(v => v >= z.lo - .5 * z.atr && v <= z.hi + .5 * z.atr)).map(z => { if (!z.brk) { const q = srBroke(z, B, P, now); if (q) z.brk = q; } return z; });
}
const srX = (z, PW) => [Math.max(0, cvX(cvIdxT(z.t0))), z.brk ? Math.min(PW, cvX(cvIdxT(z.brk.t))) : PW];
function srBands(x, PW, PH) { /* sous les bougies */
  const Z = CV.srZ = srShown(); if (!Z.length) return; x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip();
  for (const z of Z) {
    const [a, b] = srX(z, PW), t = cvYp(z.hi), h = Math.max(4, cvYp(z.lo) - t), on = SV.sel === z.id, f = (SR_A[CV.ut] || .16) * (z.brk ? .45 : 1) * (on ? 1.6 : 1); if (b <= 0 || a >= PW) continue;
    x.fillStyle = `rgba(${SR_C},${f})`; x.fillRect(a, t, b - a, h); x.strokeStyle = `rgba(${SR_C},${z.brk ? .4 : on ? 1 : .75})`; x.lineWidth = on ? 1.6 : 1; x.setLineDash([5, 5]);
    for (const yy of [t, t + h]) { x.beginPath(); x.moveTo(a, Math.round(yy) + .5); x.lineTo(b, Math.round(yy) + .5); x.stroke(); }
  }
  x.restore();
}
function srLabels(x, PW, PH) { /* le nombre de touches ; les touches elles-mêmes seulement sur la zone choisie */
  const Z = CV.srZ || []; CV.srE = []; if (!Z.length) return; x.save(); x.beginPath(); x.rect(0, 0, PW, PH); x.clip(); x.font = '600 11px system-ui,sans-serif'; x.textBaseline = 'bottom'; x.lineJoin = 'round';
  for (const z of Z) {
    const [a, b] = srX(z, PW), t = cvYp(z.hi), s = z.brk ? 'cassée' : `${z.n} touches`; if (b <= 0 || a >= PW) continue;
    const up = cvYp(z.lo) < 4, dn = t > PH - 4;
    if (up || dn) { /* hors de l'écran : un repère au bord, à toucher pour la voir */
      const k = CV.srE.filter(e => e.up === up).length, y = up ? 56 + k * 32 : PH - 34 - k * 32, q = `${up ? '↑' : '↓'} zone à ${cvFmt(z.p, z.p > 500 ? 0 : cvDig())}`, w = x.measureText(q).width + 20;
      x.fillStyle = '#0b1420ee'; cvRR(x, PW - w - 5, y, w, 26, 13); x.fill(); x.strokeStyle = `rgba(${SR_C},.8)`; x.lineWidth = 1; x.setLineDash([4, 4]); x.stroke(); x.setLineDash([]); x.fillStyle = `rgb(${SR_C})`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q, PW - 5 - w / 2, y + 13.5); x.textBaseline = 'bottom';
      CV.srE.push({ id: z.id, up, x: PW - w - 5, y }); continue;
    }
    x.textAlign = 'right'; x.strokeStyle = '#000'; x.lineWidth = 3; x.strokeText(s, b - 5, t - 3); x.fillStyle = `rgba(${SR_C},${z.brk ? .7 : 1})`; x.fillText(s, b - 5, t - 3);
    if (SV.sel === z.id) for (const q of z.pts) { const qx = cvX(cvIdxT(q.t)), qy = cvYp(q.p) - q.s * 9; x.beginPath(); x.arc(qx, qy, 4, 0, 7); x.fillStyle = '#000'; x.fill(); x.strokeStyle = `rgb(${SR_C})`; x.lineWidth = 2; x.stroke(); }
  }
  x.restore();
}
function srTap(px, py) {
  const ed = srOn() && (CV.srE || []).find(e => px >= e.x - 8 && py >= e.y - 9 && py <= e.y + 35);
  if (ed) { const z = CV.srZ.find(q => q.id === ed.id), m = CV.yMap, lo = Math.min(m.lo, z.lo), hi = Math.max(m.hi, z.hi), pad = (hi - lo) * .06; CV.ym = { mid: (lo + hi) / 2, span: hi - lo + 2 * pad }; } /* l'échelle s'ouvre jusqu'à elle ; « Échelle auto » revient */
  let h = ed ? CV.srZ.find(q => q.id === ed.id) : null, bd = 1e9; if (!h && srOn() && CV.yMap) for (const z of CV.srZ || []) { const [a, b] = srX(z, cvPW()), t = cvYp(z.hi), q = cvYp(z.lo), d = py < t ? t - py : py > q ? py - q : 0; if (px >= a - 8 && px <= b + 8 && d <= 13 && d < bd) { h = z; bd = d; } }
  if (!h && SV.sel === null) return false; SV.sel = h ? h.id : null; navigator.vibrate?.(6); CV.tip = ''; srChrome(); cvHintSync(); cvDirty(); return true;
}
function srAct(k) {
  const z = (SV.R[srKey()] || []).find(q => q.id === SV.sel); if (!z) return; navigator.vibrate?.(k === 'keep' ? 15 : 8);
  if (k === 'keep') { /* devient une vraie ligne à toi : elle suit alors toutes les règles de tes traits */
    const dg = 10 ** cvDig(), rd = v => Math.round(v * dg) / dg, d = { id: 'd' + Date.now().toString(36), ut: CV.ut, at: new Date().toISOString(), type: 'h', a: { t: z.t0, p: rd(z.p) }, tol: rd(Math.max(z.hi - z.p, z.p - z.lo)) || 1 / dg, src: 'sr' };
    cvDrSet([...cvDrList(), d]); z.off = true; SV.sel = null; cvDrChrome(); /* pas sélectionnée : sinon « Entrer sur cette ligne » s'afficherait aussitôt */ toast('C’est ton trait maintenant : il compte comme les autres.');
  } else { z.off = true; SV.sel = null; const k2 = srKey(); if (CT) ctSave({ srNo: { ...(CT.srNo || {}), [k2]: [...srNo(), [z.p, Date.now()]].slice(-12) } }).catch(() => { }); srChrome(); }
  cvDirty();
}
function srChrome() {
  const b = $('srBtn'), bar = $('cvSrBar'); if (!b) return; const on = !!SV.on[srKey()], ready = CV.bars.length && srMine().length;
  b.classList.toggle('hide', !!CV.tool || !!CV.pendA || !!CV.sel || SV.sel !== null); b.classList.toggle('on', on); b.classList.toggle('wait', !on && !ready);
  const t = on ? 'Masquer' : 'Second regard'; if (b.dataset.t !== t) { b.dataset.t = t; b.innerHTML = `${cvIc('eye')}<span>${t}</span>`; } b.setAttribute('aria-pressed', on);
  const z = on && !CV.sel && (SV.R[srKey()] || []).find(q => q.id === SV.sel && !q.off); if (!z) SV.sel = null; bar.classList.toggle('hide', !z); if (!z) return;
  const ck = CT && CT.srCk, dg = cvDig() > 1 && z.p > 500 ? 0 : cvDig();
  bar.innerHTML = `<div class="sr-t"><b>${z.brk ? `Zone cassée vers le ${z.brk.dir > 0 ? 'haut' : 'bas'}` : `Zone ${CV.ut} : ${z.n} touches`}</b><small>${cvFmt(z.lo, dg)} à ${cvFmt(z.hi, dg)}, dernière touche ${rdAgo(z.tl)}</small></div>
    <div class="sr-a"><button type="button" data-sr="no">Cacher</button><button type="button" class="go" data-sr="keep">Garder comme mon trait</button></div>
    <button type="button" class="sr-q" data-sr="ck">${ck && ck.v && ck.v.n ? srCkLine(ck.v) : 'Ces zones tiennent-elles mieux que le hasard ?'}</button>`;
}
const srPc = v => Math.round(100 * v) + ' %';
const srCkLine = v => v.k === 'few' ? 'Pas assez de cas pour juger ces zones' : `Sur le passé, ${srPc(v.p)} tiennent. Au hasard : ${srPc(v.q)}`;

/* ---------- « sur le passé » : lancé par toi, avec les bougies de ton broker ---------- */
const SR_UTS = ['H3', 'H1', 'M15', 'M5'];
function srSheet() {
  let el = $('srSh'); if (!el) { el = document.createElement('div'); el.id = 'srSh'; el.className = 'sr-sh hide'; CV.el.appendChild(el); el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-sr-x]')) { SV.ck = null; el.classList.add('hide'); srChrome(); } else if (e.target.closest('[data-sr-go]')) srCheck(); }); }
  const c = SV.ck, k = CT && CT.srCk, v = k && k.v, L = cvInsts().slice(0, 4);
  const row = (n, p, m, c2) => `<div class="sr-r ${c2}"><span>${n}</span><i><em style="width:${Math.round(100 * p)}%"></em></i><b>${srPc(p)}</b></div>`;
  const W = v && { yes: ['Mieux que le hasard', 'L’écart est net. Ça reste un repère : une zone qui tient ne fait pas un trade.'], no: ['Pas mieux que le hasard', 'Sur ce passé, rien ne prouve que ces zones aident. Ne les prends jamais comme une raison d’entrer.'], bad: ['Moins bien que le hasard', 'Sur ce passé, le prix traverse ces zones plus souvent que des niveaux tirés au sort. Ne t’en sers pas.'], few: ['Pas assez de cas', 'Il en faut au moins 80 pour juger.'] }[v.k];
  el.innerHTML = `<div class="sr-in" role="dialog" aria-modal="true" aria-label="Fiabilité des zones"><header><b>Ces zones tiennent-elles ?</b><button type="button" data-sr-x aria-label="Fermer">${cvIc('x')}</button></header>
    ${c ? `<p>Je rejoue ${esc(c.w)}…</p><div class="sr-p"><i style="width:${Math.round(100 * c.n / c.N)}%"></i></div>`
      : `${v ? `<h3 class="${v.k}">${W[0]}</h3>${v.k === 'few' ? '' : row('Zones', v.p, v.n, 'z') + row('Au hasard', v.q, v.m, '')}<p>${W[1]}</p><small>« Tenir » : après le contact, le prix repart nettement sans clôturer derrière. ${v.n} contacts rejoués, ${esc(k.who || '')}, le ${new Date(k.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.${k.miss ? ` Pas lu : ${esc(k.miss)}.` : ''}</small>` : `<p>Je reprends les anciennes bougies de ${esc(L.join(', '))} et je regarde chaque fois qu’une zone a été touchée : repoussé ou traversé ? Puis pareil avec des niveaux tirés au sort.</p>`}
      ${SV.ckErr ? `<p class="er">${esc(SV.ckErr)}</p>` : ''}<button type="button" class="go" data-sr-go>${v ? 'Refaire' : 'Vérifier sur le passé'}</button><small>Environ une minute. Aucun ordre, lecture seule.</small>`}</div>`;
  el.classList.remove('hide');
}
async function srCheck() {
  if (SV.ck) return; const L = cvInsts().slice(0, 4), T = L.flatMap(i => SR_UTS.map(u => [i, u])), PG = 8, me = SV.ck = { n: 0, N: T.length * PG, w: L[0] || '' }, sum = { z: [0, 0], h: [0, 0] }, miss = new Set(), got = new Set(); SV.ckErr = ''; srSheet();
  try {
    if (!T.length) throw new Error('Aucun instrument favori.');
    for (const [i, u] of T) {
      me.w = `${i} en ${u}`; let B = [], to = Date.now(); const base = me.n;
      for (let g = 0; g < PG; g++) {
        if (SV.ck !== me) return; const c = CV.c || await rdConn(), sym = await cvSymbol(c, i); if (!sym) { miss.add(i); break; }
        let R; try { R = await cvFetch(c, sym, u, to, CV_N); } catch (e) { if (e.lost && !e.mute) throw e; miss.add(`${i} ${u}`); break; }
        R = R.filter(b => !B.length || b.t < B[0].t); if (!R.length) break; B = R.concat(B); to = B[0].t - 1; me.n = base + g + 1; if (SV.ck === me) srSheet(); await new Promise(r => setTimeout(r, 230)); /* cTrader limite les demandes d'historique */
      }
      me.n = base + PG; const P = cvPer(u), r = srReplay(B.filter(b => b.t + P <= Date.now())); if (r.z[0]) got.add(i); for (const k of ['z', 'h']) { sum[k][0] += r[k][0]; sum[k][1] += r[k][1]; }
    }
    if (SV.ck !== me) return; if (!sum.z[0] && miss.size) throw new Error('cTrader n’a pas donné les anciennes bougies. Réessaie dans un moment.');
    await ctSave({ srCk: { at: Date.now(), v: srVerdict(sum), who: [...got].join(', '), miss: [...miss].join(', ') } });
  } catch (e) { if (SV.ck === me) SV.ckErr = e.lost ? 'Connexion à cTrader coupée. Réessaie.' : e.message; }
  finally { if (!CV.c) rdIdle(2e4); if (SV.ck === me) { SV.ck = null; if (CV.on) srSheet(); } }
}
/* une seule fois, à la création du graphique */
function srInit() {
  const b = document.createElement('button'); b.type = 'button'; b.id = 'srBtn'; b.className = 'cv-sr'; $('cvWrap').appendChild(b); b.addEventListener('click', srLook);
  const s = document.createElement('div'); s.id = 'cvSrBar'; s.className = 'cv-srbar hide'; $('cvSelZ').appendChild(s);
  s.addEventListener('click', e => { const q = e.target.closest('[data-sr]'); if (!q) return; if (q.dataset.sr === 'ck') { navigator.vibrate?.(6); srSheet(); } else srAct(q.dataset.sr); });
}
/* graphique fermé : la prochaine fois, tu regardes d'abord seul */
function srReset() { SV.on = {}; SV.R = {}; SV.sel = null; SV.ck = null; SV.ckErr = ''; const s = $('srSh'); if (s) s.classList.add('hide'); }
