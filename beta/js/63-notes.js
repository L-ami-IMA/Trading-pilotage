/* ---------- LES NOTES ÉCRITES SUR LE GRAPHIQUE (25/12, 16 h 43, sa demande : « que je puisse marquer une annotation en texte pour que j'explique et que je le vois sur le graphe ») ----------
   Un tracé comme les autres (`type: 'txt'` : a = l'endroit expliqué, s = le texte, ox / oy = place du texte par rapport à cet endroit, en pixels) : rangé, sauvegardé, envoyé avec eux.
   Sur SON UT : le texte entier, relié à l'endroit. Sur les plus petites : une bulle, un toucher la lit. Jamais sur les plus grandes (sa règle des traits).
   Ce n'est pas une ligne : ni passage, ni élément, ni ordre ne la voient (`cvEdges` rend une liste vide). Le texte n'est jamais mis dans une page en HTML.
   LE MOT D'UN TRAIT (27/12, 21 h 40, « je la voulais sur le trait, là où il y a marqué D1, W1, et que ça suive ») : `d.nt`, une ligne, sur n'importe quel trait sauf flèche et note. Canal, triangle, biseau : un mot PAR LIGNE (22 h 39, « haut du canal » et « bas du canal »), `nt` pour la première (#0), `nt1` pour la seconde (#1) ; on écrit celui de la ligne touchée. Il prolonge le nom de l'UT, penche avec le trait et le suit partout (déplacé, copié, autres UT, photos). Même case pour l'écrire. */
const NT = { k: 's', L: new Map(), R: new Map(), at: 0, d: null, isNew: false, was: '' }; /* R : place de chaque note au dernier dessin */
const NT_MAX = 240, NT_F = '500 11px system-ui,sans-serif', NT_LH = 14, NT_WORDS = ['Support', 'Résistance', 'Cassure', 'Rejet', 'Fausse cassure', 'Retest', 'J’attends', 'Plus haut', 'Plus bas'];
const ntFree = d => d.type === 'arr' || d.type === 'txt'; /* pas une ligne : ne suit pas les réglages d'épaisseur d'une UT */
const ntClean = s => String(s || '').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u2028\u2029]/g, ' ').replace(/ *\n\s*/g, '\n').trim().slice(0, NT_MAX);
const NT_ONE = 80, NT_FL = '600 11.5px system-ui,sans-serif', ntOne = s => ntClean(s).replace(/\s+/g, ' ').slice(0, NT_ONE);
function ntLines(x, s, W, max, F = NT_F) {
  x.font = F; const out = [];
  for (const par of String(s).split('\n')) { let l = ''; for (let w of par.split(/\s+/)) {
    while (x.measureText(w).width > W && w.length > 1) { let k = w.length - 1; while (k > 1 && x.measureText((l ? l + ' ' : '') + w.slice(0, k)).width > W) k--; out.push((l ? l + ' ' : '') + w.slice(0, k)); l = ''; w = w.slice(k); } /* un mot plus long que la case */
    const t = l ? l + ' ' + w : w; if (x.measureText(t).width > W) { out.push(l); l = w; } else l = t; } out.push(l); }
  if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].replace(/[\s,.;:]*$/, '') + '…'; } return out;
}
function ntSize(x, d, full) { const L = ntLines(x, d.s, Math.min(180, cvPW() * .5), full ? 14 : 4); return { L, w: Math.ceil(Math.max(...L.map(l => x.measureText(l).width))) + 17, h: L.length * NT_LH + 9 }; }
/* un trait traverse-t-il cette case ? */
function ntCut(p, q, l, t, w, h) { let a = 0, b = 1; const dx = q[0] - p[0], dy = q[1] - p[1]; for (const [d, u] of [[-dx, p[0] - l], [dx, l + w - p[0]], [-dy, p[1] - t], [dy, t + h - p[1]]]) { if (Math.abs(d) < 1e-9) { if (u < 0) return false; continue; } const k = u / d; if (d < 0) a = Math.max(a, k); else b = Math.min(b, k); if (a > b) return false; } return true; }
/* où poser le texte : à côté de l'endroit, là où il cache le moins de bougies, le moins de traits et aucune autre note. Choisi une fois, ensuite il ne bouge plus tout seul. */
function ntPlace(d) {
  const x = CV.ctx, z = ntSize(x, d), PW = cvPW(), PH = cvPH(), ax = cvX(cvIdxT(d.a.t)), ay = cvYp(d.a.p), O = [...NT.R].filter(([id, r]) => id !== d.id && !r.b).map(([, r]) => r); let best = null;
  const S = cvDrVis().flatMap(q => cvEdges(q)).map(e => { if (e.type === 'h') { const [a, b] = cvHx(e), y = cvYp(e.a.p); return [[a, y], [b, y]]; } const g = cvSegPx(e); return [g.s0, g.s1]; }); /* ses traits, à ne pas couvrir */
  for (const r of [14, 34, 60, 92, 130]) for (const [sx, sy] of [[1, -1], [-1, -1], [1, 1], [-1, 1]]) {
    const ox = sx > 0 ? r * .7 : -r * .7 - z.w, oy = sy > 0 ? r : -r - z.h, l = ax + ox, t = ay + oy; let c = r * .06;
    if (l < 4 || l + z.w > PW - 4 || t < 4 || t + z.h > PH - 46) c += 500; if (t < 34) c += 1.5; /* la consigne passe là un instant */
    c += 5 * S.filter(([p, q]) => ntCut(p, q, l - 2, t - 2, z.w + 4, z.h + 4)).length;
    for (let i = Math.max(0, Math.floor(cvIdx(l))); i <= Math.min(CV.bars.length - 1, Math.ceil(cvIdx(l + z.w))); i++) { const b = CV.bars[i]; if (cvYp(b.h) < t + z.h + 2 && cvYp(b.l) > t - 2) c += 1; }
    if (O.some(q => l < q.x + q.w + 4 && l + z.w > q.x - 4 && t < q.y + q.h + 4 && t + z.h > q.y - 4)) c += 60;
    if (!best || c < best.c) best = { c, ox, oy };
  }
  d.ox = Math.round(best.ox); d.oy = Math.round(best.oy); return d;
}
const ntHere = d => d.ut === CV.ut || d.id === CV.sel || d === NT.d;
function ntDraw(x, L, PW, PH) {
  NT.R = new Map(); if (!L.length) return; x.save(); x.setLineDash([]); x.textAlign = 'left'; x.textBaseline = 'middle';
  for (const d of L.slice().sort((a, b) => (a.id === CV.sel) - (b.id === CV.sel))) {
    const ax = cvX(cvIdxT(d.a.t)), ay = cvYp(d.a.p), sel = d.id === CV.sel, c = cvLabC(d); if (ax < 2 || ax > PW - 2 || ay < 2 || ay > PH - 2) continue;
    if (!d.s) { x.fillStyle = c; x.beginPath(); x.arc(ax, ay, 5, 0, 7); x.fill(); continue; }
    if (!ntHere(d)) { if (CV.shot) continue; const w = 15, h = 11, l = Math.max(2, Math.min(PW - w - 2, ax - w / 2)), t = ay - h - 7 < 3 ? ay + 7 : ay - h - 7; /* bulle : « ici, tu as écrit quelque chose » */
      x.fillStyle = CV_COL.bg; cvRR(x, l - 1.5, t - 1.5, w + 3, h + 3, 5); x.fill(); x.fillStyle = c; cvRR(x, l, t, w, h, 3.5); x.fill(); x.fillStyle = '#0b1420'; x.fillRect(l + 3.5, t + 3, 8, 1.4); x.fillRect(l + 3.5, t + 6.4, 5.5, 1.4); x.fillStyle = c; x.beginPath(); x.arc(ax, ay, 1.8, 0, 7); x.fill(); NT.R.set(d.id, { x: l, y: t, w, h, b: 1 }); continue; }
    const z = ntSize(x, d, sel), l = Math.max(3, Math.min(PW - z.w - 3, ax + (d.ox || 10))), t = Math.max(3, Math.min(PH - z.h - 3, ay + (d.oy === undefined ? -z.h - 12 : d.oy)));
    const nx = Math.max(l, Math.min(l + z.w, ax)), ny = Math.max(t, Math.min(t + z.h, ay)); x.strokeStyle = c; x.lineWidth = 1; x.globalAlpha = .75; if (nx !== ax || ny !== ay) { x.beginPath(); x.moveTo(ax, ay); x.lineTo(nx, ny); x.stroke(); } x.globalAlpha = 1;
    x.fillStyle = '#0b121cdc'; cvRR(x, l, t, z.w, z.h, 6); x.fill(); x.fillStyle = c; cvRR(x, l, t, 2.5, z.h, 1.2); x.fill(); if (sel) { x.lineWidth = 1.2; cvRR(x, l, t, z.w, z.h, 6); x.stroke(); }
    x.fillStyle = '#e3ebf5'; x.font = NT_F; z.L.forEach((s, i) => x.fillText(s, l + 9, t + 4.5 + NT_LH * (i + .5) + .5));
    x.fillStyle = c; x.beginPath(); x.arc(ax, ay, sel && !d.lock ? 6.5 : 2.4, 0, 7); x.fill(); if (sel && !d.lock) { x.strokeStyle = CV_COL.bg; x.lineWidth = 2; x.stroke(); }
    NT.R.set(d.id, { x: l, y: t, w: z.w, h: z.h, ax, ay });
  }
  x.restore();
}
/* ---------- le mot d'un trait, à la suite du nom de son UT ---------- */
const ntKey = (d, i = CV.selEdge) => cvIsZone(d) && i ? 'nt1' : 'nt';
const ntHitBox = (L, b) => L.some(r => b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]);
/* p, q : les bouts du trait à l'écran. Rend vrai s'il a trouvé sa place : le plus à droite possible, au-dessus du trait (dessous s'il est tout en haut), jamais sur un autre nom.
   Trait court ou serré : le mot raccourcit (…), puis devient une petite bulle. Trait touché : le mot entier. */
function ntLab(x, d, p, q, i, low, PW, PH, done, cam) {
  const key = ntKey(d, i || 0), txt = NT.d === d && NT.k === key ? ntOne(d[key]) : d[key]; if (!txt) return false;
  let [a, b] = p[0] <= q[0] ? [p, q] : [q, p]; const dx = b[0] - a[0], dy = b[1] - a[1], R = PW - (VT.tick.length ? 19 : 5); if (dx < 24) return false;
  /* la partie visible seulement */
  let k0 = Math.max(0, (3 - a[0]) / dx), k1 = Math.min(1, (R - a[0]) / dx); if (dy) { const u = (4 - a[1]) / dy, v = (PH - 4 - a[1]) / dy; k0 = Math.max(k0, Math.min(u, v)); k1 = Math.min(k1, Math.max(u, v)); } else if (a[1] < 4 || a[1] > PH - 4) return false;
  if (k1 <= k0) return false; [a, b] = [[a[0] + dx * k0, a[1] + dy * k0], [a[0] + dx * k1, a[1] + dy * k1]];
  let an = Math.atan2(dy, dx); const big = !CV.shot && d.id === CV.sel && ntKey(d) === key; if (Math.abs(an) > 1.05 && !big) return false; /* presque debout : illisible en penché, le nom seul reste */
  let len = Math.hypot(b[0] - a[0], b[1] - a[1]) - 8;
  x.save(); x.font = '600 10px system-ui,sans-serif'; const wu = x.measureText(d.ut).width + 6; x.font = NT_FL; let ok = false; const wt = x.measureText(txt).width;
  if (big && (Math.abs(an) > 1.05 || len < Math.min(PW * .82, wu + wt))) { const w = Math.min(PW * .82, wu + wt), X = Math.max(w + 6, Math.min(R - 4, (a[0] + b[0]) / 2 + w / 2)), y = Math.min(a[1], b[1]); a = [X - w - 8, y]; b = [X + 4, y]; an = 0; len = w + 4; } /* trait court ou debout, touché : son mot entier, à plat au-dessus */
  const c = Math.cos(an), s = Math.sin(an);
  const tries = big ? [Math.min(PW * .82, len)] : [Math.min(PW * (Math.abs(an) < .1 ? .8 : .62), len), Math.min(PW * .62, len), Math.min(PW * .4, len), wu + 16];
  for (const W of tries) {
    const dot = W < wu + 76 && wt > W - wu; if (W < wu + 14) continue;
    const T = dot ? [''] : ntLines(x, txt, W - wu, big ? 4 : 1, NT_FL), w = wu + (dot ? 13 : Math.max(...T.map(l => x.measureText(l).width))), h = T.length * 14 + 3;
    for (let o = 0; o + w <= len + 4 && !ok; o += 10) for (const up of low ? [-1, 1] : [1, -1]) { /* la ligne du bas écrit dessous : l'intérieur de la figure reste libre */
      const X = b[0] - c * (o + 4), Y = b[1] - s * (o + 4), gap = up > 0 ? -4 : 4 + h, P = [[-w, gap - h], [0, gap - h], [-w, gap], [0, gap]].map(([u, v]) => [X + u * c - v * s, Y + u * s + v * c]), B = [Math.min(...P.map(v => v[0])), Math.min(...P.map(v => v[1])), Math.max(...P.map(v => v[0])), Math.max(...P.map(v => v[1]))];
      if (B[1] < 2 || B[3] > PH - 2 || (cam && B[3] > PH - 44 && B[2] > PW - 46) || ntHitBox(done, B)) continue;
      done.push(B); x.save(); x.translate(X, Y); x.rotate(an); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.strokeStyle = CV_COL.bg;
      x.globalAlpha = .62; x.fillStyle = '#0b121c'; cvRR(x, -w - 4, gap - h - 1, w + 8, h + 1, 4); x.fill(); x.globalAlpha = 1; /* un voile : les bougies restent devinées, le mot se lit */
      const y0 = gap - h + 12; x.lineWidth = 3; x.font = '600 10px system-ui,sans-serif'; x.strokeText(d.ut, -w, y0); x.fillStyle = cvLabC(d); x.fillText(d.ut, -w, y0);
      if (dot) { cvRR(x, -w + wu, y0 - 8.5, 12, 8.5, 2.5); x.fill(); x.fillStyle = '#0b1420'; x.fillRect(-w + wu + 2.6, y0 - 6.4, 6.8, 1.2); x.fillRect(-w + wu + 2.6, y0 - 3.8, 4.4, 1.2); }
      else { x.font = NT_FL; x.fillStyle = '#eef4fb'; T.forEach((l, i) => { x.strokeText(l, -w + wu, y0 + 14 * i); x.fillText(l, -w + wu, y0 + 14 * i); }); }
      x.restore(); NT.L.set(d.id + (key === 'nt1' ? '#1' : ''), { B, T, dot, an }); ok = true; break;
    }
    if (ok) break;
  }
  x.restore(); return ok;
}

/* sous le doigt : le texte (ou la bulle), sinon le rond de l'endroit quand elle est choisie */
function ntHit(d, px, py) {
  const r = NT.R.get(d.id); if (!r) return null; if (d.id === CV.sel && !d.lock && r.ax !== undefined && Math.hypot(px - r.ax, py - r.ay) < 20 && !(px > r.x && px < r.x + r.w && py > r.y && py < r.y + r.h)) return { dist: 0, handle: 'a' };
  const m = r.b ? 13 : 5, k = Math.hypot(Math.max(r.x - px, 0, px - r.x - r.w), Math.max(r.y - py, 0, py - r.y - r.h)); return k <= m ? { dist: k * .5, handle: null } : null;
}
function ntMove(d, o, dx, dy) { const r = NT.R.get(d.id); if (!r) return; if (o.nx === undefined) { o.nx = r.x - r.ax; o.ny = r.y - r.ay; } d.ox = Math.round(o.nx + dx); d.oy = Math.round(o.ny + dy); }

/* ---------- écrire ---------- */
function ntInit() {
  const e = document.createElement('div'); e.id = 'cvNt'; e.className = 'cv-nt hide'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Écrire une note');
  e.innerHTML = `<div class="nt-w">${NT_WORDS.map(w => `<button type="button" data-ntw="${w}">${w}</button>`).join('')}</div><textarea id="ntTxt" rows="2" maxlength="${NT_MAX}" enterkeyhint="done" placeholder="Explique ce que tu vois ici"></textarea><div class="nt-b"><button type="button" data-nt="no">Annuler</button><button type="button" data-nt="ok" class="go">Garder</button></div>`;
  CV.el.appendChild(e); const T = $('ntTxt');
  e.addEventListener('pointerdown', ev => { if (ev.target.closest('[data-ntw]')) ev.preventDefault(); }); /* le clavier reste ouvert */
  CV.cv.addEventListener('mousedown', ev => { if (NT.d) ev.preventDefault(); }); /* la fin du même toucher ne referme pas le clavier */
  e.addEventListener('click', ev => {
    if (Date.now() - NT.at < 400) return; /* la case vient de naître sous le doigt */
    const w = ev.target.closest('[data-ntw]'), b = ev.target.closest('[data-nt]');
    if (w) { const M = T.maxLength, s = T.selectionStart ?? T.value.length, v = T.value, a = v.slice(0, s); T.setRangeText((a && !/\s$/.test(a) ? ' ' : '') + w.dataset.ntw + ' ', s, T.selectionEnd ?? s, 'end'); if (T.value.length > M) T.value = T.value.slice(0, M); navigator.vibrate?.(6); ntLive(); }
    if (b) ntEnd(b.dataset.nt === 'ok');
  });
  T.addEventListener('input', ntLive); T.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); ntEnd(true); } else if (ev.key === 'Escape') { ev.stopPropagation(); ntEnd(false); } });
  if (window.visualViewport) ['resize', 'scroll'].forEach(k => visualViewport.addEventListener(k, ntKb));
}
/* juste au-dessus du clavier */
function ntKb() { const e = $('cvNt'), v = window.visualViewport; if (!e || !NT.d || !v) return; e.style.bottom = Math.max(0, innerHeight - v.offsetTop - v.height) + 'px'; ntSee(); }
/* le texte se voit sur le graphique pendant qu'on l'écrit */
function ntLive() { if (!NT.d) return; const M = NT.k !== 's' ? NT_ONE : NT_MAX; NT.d[NT.k] = $('ntTxt').value.slice(0, M); const n = M - NT.d[NT.k].length; $('cvNt').querySelector('[data-nt=ok]').textContent = n < 30 ? `Garder (${n})` : 'Garder'; if (NT.isNew && NT.k === 's' && NT.d.s.trim()) ntPlace(NT.d); cvDirty(); }
/* l'endroit caché par le clavier ou la case : l'échelle remonte, elle revient après */
function ntSee() { if (!NT.d || !CV.yMap) return; const top = $('cvNt').getBoundingClientRect().top - CV.cv.getBoundingClientRect().top, l = NT.k !== 's' && NT.L.get(NT.d.id + (NT.k === 'nt1' ? '#1' : '')), y = l ? l.B[3] : cvYp(NT.d.a.p); if (y < top - 24 || top < 80) return; const m = CV.yMap; if (!NT.ym) NT.ym = [CV.ym]; const dv = (y - top * .55) / (cvPH() - 16) * (m.hi - m.lo); CV.ym = { mid: (m.hi + m.lo) / 2 - dv, span: m.hi - m.lo }; cvDirty(); }
/* line : le mot d'un trait (`nt`) ; sinon le texte d'une note posée (`s`). En grand écran, on y reste */
function ntEdit(d, isNew, line) {
  NT.k = line ? ntKey(d) : 's'; NT.d = d; NT.isNew = !!isNew; NT.was = d[NT.k] || ''; NT.ym = null; NT.at = Date.now(); CV.styOpen = false; const T = $('ntTxt'); T.maxLength = line ? NT_ONE : NT_MAX; const nm = line && cvIsZone(d) ? ((cvEdges(d)[NT.k === 'nt1' ? 1 : 0] || {}).nm || '').match(/^(canal|triangle|biseau) (haut|bas)$/) : null, side = nm && nm[2].replace(/^./, c => c.toUpperCase());
  $('cvNt').querySelector('.nt-w').innerHTML = [...(nm ? [nm[1], ...(nm[1] === 'canal' ? [] : [nm[1] === 'biseau' ? 'triangle' : 'biseau'])].map(f => `${side} du ${f}`) : []), ...NT_WORDS].map(w => `<button type="button" data-ntw="${w}">${w}</button>`).join(''); $('cvNt').querySelector('.nt-w').scrollLeft = 0;
  T.placeholder = nm ? `Ligne du ${nm[2]}, ${d.ut}` : line ? `Ce que dit ce trait ${d.ut}` : 'Explique ce que tu vois ici'; T.value = NT.was; $('cvNt').classList.remove('hide'); CV.el.classList.add('nt'); if (!line) cvFull(false); ntLive(); ntKb();
  T.focus({ preventScroll: true }); T.setSelectionRange(T.value.length, T.value.length); setTimeout(() => { if (NT.d === d && document.activeElement !== T) T.focus({ preventScroll: true }); ntKb(); }, 320); cvDrChrome();
}
/* mot enlevé d'un trait : remis d'une touche, même si on a changé d'instrument entre-temps */
function ntBack(id, inst, was, k) {
  toast('Note enlevée du trait.'); const t = $('toastBox').lastElementChild; if (!t) return; const b = document.createElement('button'); b.type = 'button'; b.className = 't-act'; b.textContent = 'Remettre';
  b.onclick = () => { const d = ((CV.drAll || {})[inst] || []).find(q => q.id === id); if (d && !d[k]) { d[k] = was; cvDrSave(); cvDrChrome(); cvDirty(); } t.remove(); }; t.insertBefore(b, t.querySelector('.t-x'));
}
/* fini : rien d'écrit = pas de note ; effacer tout le texte d'une note = l'effacer (avec « Remettre »). Quitter le graphique garde ce qui est écrit. */
function ntEnd(keep) {
  const d = NT.d; if (!d) return; const k = NT.k, line = k !== 's', s = (line ? ntOne : ntClean)($('ntTxt').value), isNew = NT.isNew, was = NT.was; NT.d = null; $('ntTxt').blur(); $('cvNt').classList.add('hide'); CV.el.classList.remove('nt'); if (NT.ym) { CV.ym = NT.ym[0]; NT.ym = null; }
  if (line) { /* vidé puis gardé = le trait n'a plus de mot */
    const v = keep ? s : was; if (v) d[k] = v; else delete d[k]; if (keep && v !== was) { cvDrSet(cvDrList()); navigator.vibrate?.(12); if (!v) ntBack(d.id, CV.inst, was, k); } if (CV.full) CV.sel = null;
  } else if (isNew) { if (keep && s) { d.s = s; cvDrSet([...cvDrList(), d]); CV.sel = CV.many ? null : d.id; if (!CV.many) CV.tool = null; navigator.vibrate?.(15); } else if (!CV.many) CV.tool = null; }
  else if (!keep) d.s = was;
  else if (s) { d.s = s; if (s !== was) { cvDrSet(cvDrList()); navigator.vibrate?.(12); } }
  else { d.s = was; cvDrSet(cvDrList().filter(q => q.id !== d.id)); CV.sel = null; CV.undo = { inst: CV.inst, d }; cvUndoToast(); }
  { const o = CV.drJ && CV.drJ.get(d.id); if (o && cvDrList().includes(d) && o[0] !== JSON.stringify(d)) cvDrSave(); } /* un enregistrement est passé pendant qu'il écrivait (ordre, veille) : le mot annulé ne doit pas revenir au prochain démarrage (29/12) */
  cvDrChrome(); cvDirty();
}
