/* ==========================================================================
   ZOOM D'UNE PHOTO (26/12, 22 h 12, sa remarque : « difficile de faire un zoom dézoom qui réagit correctement »)
   Un seul zoom, pour la photo en grand (openLightbox) et la feuille où il écrit (luSheet).
   · Deux doigts : le point sous les doigts reste sous les doigts ; la page et les boutons ne bougent jamais. Il suffit qu'UN des deux doigts soit sur la photo.
   · Un doigt : déplace la photo agrandie ; entière, passe à la voisine s'il y en a (elle suit le doigt).
   · Deux touchers : zoom là où il touche, puis vue entière. Au lâcher, la photo revient au bord toute seule.
   Défaut d'avant : « moins de 5 % = pas zoomé » était appliqué à CHAQUE petit mouvement ; un vrai doigt avance de 1 % à la fois, donc le zoom ne démarrait jamais.
   On calcule maintenant depuis le début du geste. Un essai doit avancer par petits pas (tests/zoom.py), jamais par bonds.
   ========================================================================== */
const ZP_MAX = 6;
function zpBind(host, sel, o = {}) {
  let z = 1, tx = 0, ty = 0, g = null, last = null, at = 0, raf = 0; const F = new Map();
  const box = () => host.querySelector(sel), pic = () => { const b = box(); return b && b.querySelector('img'); };
  const geo = () => { const b = box(), im = pic(); if (!b || !im) return null; const r = b.getBoundingClientRect(); return { l: r.left + b.clientLeft, t: r.top + b.clientTop, W: b.clientWidth, H: b.clientHeight, x: im.offsetLeft, y: im.offsetTop, w: im.offsetWidth, h: im.offsetHeight }; };
  /* bornes : centrée si elle tient, sinon jamais de trou au bord */
  const lim = (v, off, s, B) => s <= B ? (B - s) / 2 - off : Math.min(-off, Math.max(B - off - s, v));
  const paint = slow => { raf = 0; const im = pic(); if (!im) return; im.style.transition = slow ? 'transform .2s cubic-bezier(.2,.8,.3,1)' : 'none'; im.style.transform = z === 1 && !tx && !ty ? '' : `translate(${tx}px,${ty}px) scale(${z})`; box().classList.toggle('z', z > 1); };
  const soon = () => { if (!raf) raf = requestAnimationFrame(() => paint(false)); };
  const settle = slow => { const G = geo(); if (!G) return; z = Math.min(ZP_MAX, z); if (z < 1.06) { z = 1; tx = ty = 0; } else { tx = lim(tx, G.x, G.w * z, G.W); ty = lim(ty, G.y, G.h * z, G.H); } cancelAnimationFrame(raf); paint(slow); };
  /* k = nouveau zoom, en gardant le point (x, y) de l'écran au même endroit */
  const zoomTo = (k, x, y) => { const G = geo(); if (!G) return; const u = (x - G.l - G.x - tx) / z, v = (y - G.t - G.y - ty) / z; z = k; tx = x - G.l - G.x - k * u; ty = y - G.t - G.y - k * v; settle(true); };
  const two = () => { const [a, b] = [...F.values()]; return { d: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const begin = () => {
    const P = [...F.values()], G = geo(); g = null; if (!G) return;
    if (P.length >= 2 && P.slice(0, 2).some(p => p.on)) { const m = two(); g = { k: 'pinch', G, d: m.d, z, u: (m.x - G.l - G.x - tx) / z, v: (m.y - G.t - G.y - ty) / z }; at = Date.now(); }
    else if (P.length === 1 && P[0].on) g = { k: 'pan', G, x: P[0].x, y: P[0].y, tx, ty, t: Date.now(), far: P[0].far };
  };
  host.addEventListener('pointerdown', e => {
    if (e.button > 0 || e.target.closest('textarea')) return; const on = !!e.target.closest(sel); if (!on && !F.size && e.pointerType === 'mouse') return;
    F.set(e.pointerId, { x: e.clientX, y: e.clientY, on }); if (F.size === 2) F.forEach(p => { p.far = true; }); begin();
  });
  host.addEventListener('pointermove', e => {
    const p = F.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; if (!g) return; const G = g.G;
    if (g.k === 'pinch') { const m = two(); z = Math.max(.75, Math.min(ZP_MAX * 1.15, g.z * m.d / g.d)); tx = m.x - G.l - G.x - z * g.u; ty = m.y - G.t - G.y - z * g.v; at = Date.now(); soon(); return; }
    const dx = p.x - g.x, dy = p.y - g.y; if (!p.far && Math.hypot(dx, dy) < 8) return; p.far = true; at = Date.now();
    if (z > 1.06) { const soft = (v, off, s, B) => { const c = lim(v, off, s, B); return c + (v - c) * .3; }; tx = soft(g.tx + dx, G.x, G.w * z, G.W); ty = soft(g.ty + dy, G.y, G.h * z, G.H); soon(); }
    else if (o.step) { tx = dx; soon(); }
  });
  const lift = e => {
    const p = F.get(e.pointerId); if (!p) return; F.delete(e.pointerId); const was = g;
    if (F.size) { begin(); return; } g = null;
    if (e.type === 'pointerup' && was && was.k === 'pan' && !p.far) { /* un toucher */
      const n = Date.now(); if (n - was.t > 400) { last = null; return; }
      if (last && n - last.t < 330 && Math.hypot(p.x - last.x, p.y - last.y) < 44) { last = null; at = n; ordVib(8); if (z > 1) { z = 1; settle(true); } else zoomTo(2.6, p.x, p.y); } else last = { t: n, x: p.x, y: p.y };
      return;
    }
    last = null; const dx = was && was.k === 'pan' ? p.x - was.x : 0, dy = was ? p.y - was.y : 0;
    if (e.type === 'pointerup' && o.step && z <= 1.06 && was && was.k === 'pan' && was.far !== true && Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.3) { z = 1; tx = ty = 0; o.step(dx < 0 ? 1 : -1); return; }
    settle(true);
  };
  host.addEventListener('pointerup', lift); host.addEventListener('pointercancel', lift);
  new ResizeObserver(() => { if (F.size) begin(); else settle(false); }).observe(host); /* clavier ouvert ou fermé, téléphone tourné */
  return { z: () => z, hot: () => Date.now() - at < 350, reset: () => { z = 1; tx = ty = 0; g = null; last = null; F.clear(); cancelAnimationFrame(raf); raf = 0; paint(false); } };
}
