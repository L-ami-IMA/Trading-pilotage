/* ==========================================================================
   37. ÉDITEUR DE CAPTURES : flèches, droites, niveaux, points, zones, texte
   ========================================================================== */
const IE_COLORS = ['#3bc78b', '#e6535b', '#4b9af5', '#f0a13b', '#ffffff', '#c084fc'];
const IE_TOOLS = [['sel', '✋', 'Sélectionner / déplacer'], ['arrow', '➜', 'Flèche'], ['line', '╱', 'Droite'], ['ray', '⟋→', 'Demi-droite (prolongée)'], ['hline', '━', 'Niveau horizontal'], ['dot', '●', 'Point'], ['rect', '▭', 'Zone'], ['pen', '✎', 'Crayon'], ['text', 'T', 'Texte']];
function openImageEditor(im) {
  return new Promise(resolve => {
    const base = new Image();
    base.onerror = () => { toast('Image illisible.', true); resolve(null); };
    base.onload = () => run();
    base.src = im.orig || im.data;
    function run() {
      const W = base.naturalWidth, H = base.naturalHeight, u = Math.max(W, H) / 900;
      let shapes = JSON.parse(JSON.stringify(im.marks || [])), hist = [JSON.stringify(shapes)], hi = 0;
      let tool = 'arrow', color = IE_COLORS[0], lw = 2, dash = false, sel = -1, zoom = 1, fit = 1;
      let drag = null, temp = null, pendingText = null, armed = false;
      const ptrs = new Map();
      const ov = document.createElement('div');
      ov.className = 'ie';
      ov.innerHTML = `<div class="ie-top">
          <div class="ie-tools">${IE_TOOLS.map(([k, ic, l]) => `<button type="button" data-tool="${k}" title="${l}" aria-label="${l}">${ic}</button>`).join('')}</div>
        </div>
        <div class="ie-stage"><canvas width="${W}" height="${H}"></canvas></div>
        <div class="ie-bot">
          <div class="ie-txt hide"><input type="text" placeholder="Texte puis touche l’image pour le placer" maxlength="80"><button type="button" data-txtok>OK</button></div>
          ${IE_COLORS.map(c => `<button type="button" class="ie-sw" data-col="${c}" style="background:${c}" aria-label="Couleur"></button>`).join('')}
          <span class="ie-sep"></span>
          <button type="button" data-lw="1" title="Fin">─</button><button type="button" data-lw="2" title="Moyen" style="font-weight:700">━</button><button type="button" data-lw="3" title="Épais" style="font-size:19px;font-weight:900">━</button>
          <button type="button" data-dash title="Pointillés">┄</button>
          <span class="ie-sep"></span>
          <button type="button" data-undo title="Annuler">↶</button><button type="button" data-redo title="Rétablir">↷</button><button type="button" data-del title="Supprimer la forme sélectionnée">🗑</button><button type="button" data-clear title="Tout effacer">🧹</button>
          <span class="ie-sep"></span>
          <button type="button" data-zoom="-1" title="Dézoomer">−</button><button type="button" data-zoom="1" title="Zoomer">＋</button>
          <span style="flex:1"></span>
          <button type="button" class="ie-x" data-x>✕</button><button type="button" class="ie-save" data-save>✓ Enregistrer</button>
          <p class="ie-hint"></p>
        </div>`;
      document.body.appendChild(ov);
      const cv = ov.querySelector('canvas'), ctx = cv.getContext('2d'), stage = ov.querySelector('.ie-stage'), hintEl = ov.querySelector('.ie-hint');
      const txtBar = ov.querySelector('.ie-txt'), txtIn = txtBar.querySelector('input');
      const HINT = { sel: 'Touche une forme pour la sélectionner, glisse pour la déplacer ou tirer ses extrémités. Zoomé : glisse dans le vide pour te déplacer.', arrow: 'Glisse du départ vers la pointe.', line: 'Glisse d’un point à l’autre.', ray: 'Glisse sur deux points : la droite est prolongée jusqu’au bord.', hline: 'Touche le prix : la ligne traverse toute l’image.', dot: 'Touche pour poser un point.', rect: 'Glisse en diagonale pour tracer la zone.', pen: 'Dessine librement.', text: 'Écris le texte en bas, puis touche l’image pour le placer.' };
      const W_PX = l => [0, 2, 4, 7][l] * u;
      const layout = () => {
        fit = Math.min((stage.clientWidth - 8) / W, (stage.clientHeight - 8) / H);
        cv.style.width = (W * fit * zoom) + 'px';
      };
      const toImg = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      const scrPx = () => W / cv.getBoundingClientRect().width; /* px image par px écran */
      const commit = () => { hist = hist.slice(0, hi + 1); hist.push(JSON.stringify(shapes)); hi = hist.length - 1; syncUI(); };
      const syncUI = () => {
        ov.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === tool));
        ov.querySelectorAll('[data-col]').forEach(b => b.classList.toggle('on', b.dataset.col === color));
        ov.querySelectorAll('[data-lw]').forEach(b => b.classList.toggle('on', Number(b.dataset.lw) === lw));
        ov.querySelector('[data-dash]').classList.toggle('on', dash);
        ov.querySelector('[data-undo]').disabled = hi <= 0;
        ov.querySelector('[data-redo]').disabled = hi >= hist.length - 1;
        ov.querySelector('[data-del]').disabled = sel < 0;
        ov.querySelector('[data-clear]').disabled = !shapes.length;
        txtBar.classList.toggle('hide', tool !== 'text');
        cv.classList.toggle('sel', tool === 'sel');
        hintEl.textContent = HINT[tool] || '';
        draw();
      };
      const rayEnd = (a, b) => {
        const dx = b[0] - a[0], dy = b[1] - a[1];
        if (!dx && !dy) return b;
        const ts = [dx > 0 ? (W - a[0]) / dx : dx < 0 ? -a[0] / dx : Infinity, dy > 0 ? (H - a[1]) / dy : dy < 0 ? -a[1] / dy : Infinity];
        const k = Math.max(1, Math.min(...ts));
        return [a[0] + dx * k, a[1] + dy * k];
      };
      const fontPx = s => [0, 20, 28, 40][s.w] * u;
      const paint = (g, s, hl) => {
        g.save();
        const w = W_PX(s.w);
        g.strokeStyle = g.fillStyle = s.c;
        g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
        g.setLineDash(s.dash ? [w * 2.6, w * 2] : []);
        g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 3 * u;
        if (s.t === 'line' || s.t === 'arrow' || s.t === 'ray') {
          const b = s.t === 'ray' ? rayEnd(s.a, s.b) : s.b;
          const ang = Math.atan2(b[1] - s.a[1], b[0] - s.a[0]), hl2 = Math.max(12 * u, w * 4.2);
          const tip = s.t === 'arrow' ? [b[0] - Math.cos(ang) * hl2 * 0.6, b[1] - Math.sin(ang) * hl2 * 0.6] : b;
          g.beginPath(); g.moveTo(s.a[0], s.a[1]); g.lineTo(tip[0], tip[1]); g.stroke();
          if (s.t === 'arrow') {
            g.setLineDash([]);
            g.beginPath(); g.moveTo(b[0], b[1]);
            g.lineTo(b[0] - hl2 * Math.cos(ang - 0.45), b[1] - hl2 * Math.sin(ang - 0.45));
            g.lineTo(b[0] - hl2 * Math.cos(ang + 0.45), b[1] - hl2 * Math.sin(ang + 0.45));
            g.closePath(); g.fill();
          }
        } else if (s.t === 'hline') {
          g.beginPath(); g.moveTo(0, s.y); g.lineTo(W, s.y); g.stroke();
        } else if (s.t === 'dot') {
          g.setLineDash([]);
          g.beginPath(); g.arc(s.a[0], s.a[1], Math.max(7 * u, w * 2.2), 0, Math.PI * 2); g.fill();
          g.shadowBlur = 0; g.lineWidth = Math.max(1.5, u * 1.5); g.strokeStyle = 'rgba(0,0,0,.6)'; g.stroke();
        } else if (s.t === 'rect') {
          const x = Math.min(s.a[0], s.b[0]), y = Math.min(s.a[1], s.b[1]), rw = Math.abs(s.b[0] - s.a[0]), rh = Math.abs(s.b[1] - s.a[1]);
          g.globalAlpha = 0.16; g.fillRect(x, y, rw, rh); g.globalAlpha = 1; g.strokeRect(x, y, rw, rh);
        } else if (s.t === 'pen') {
          g.beginPath(); s.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
        } else if (s.t === 'text') {
          const fp = fontPx(s);
          g.font = `700 ${fp}px system-ui,-apple-system,sans-serif`; g.textBaseline = 'top';
          const tw = g.measureText(s.s).width, pad = fp * 0.28;
          g.shadowBlur = 0; g.fillStyle = 'rgba(5,10,18,.72)';
          g.fillRect(s.a[0] - pad, s.a[1] - pad, tw + pad * 2, fp * 1.15 + pad * 2);
          g.fillStyle = s.c; g.fillText(s.s, s.a[0], s.a[1]);
        }
        g.restore();
        if (hl) {
          const bb = bbox(s), m = 6 * u;
          g.save(); g.strokeStyle = '#fff'; g.lineWidth = 1.5 * u; g.setLineDash([5 * u, 4 * u]);
          g.strokeRect(bb[0] - m, bb[1] - m, bb[2] - bb[0] + 2 * m, bb[3] - bb[1] + 2 * m);
          g.setLineDash([]); g.fillStyle = '#fff';
          handles(s).forEach(p => { g.beginPath(); g.arc(p[0], p[1], 7 * u, 0, Math.PI * 2); g.fill(); });
          g.restore();
        }
      };
      const handles = s => ['line', 'arrow', 'ray', 'rect'].includes(s.t) ? [s.a, s.b] : [];
      const bbox = s => {
        if (s.t === 'hline') return [0, s.y - 4 * u, W, s.y + 4 * u];
        if (s.t === 'dot') { const r = Math.max(7 * u, W_PX(s.w) * 2.2); return [s.a[0] - r, s.a[1] - r, s.a[0] + r, s.a[1] + r]; }
        if (s.t === 'text') { ctx.font = `700 ${fontPx(s)}px system-ui,-apple-system,sans-serif`; return [s.a[0], s.a[1], s.a[0] + ctx.measureText(s.s).width, s.a[1] + fontPx(s) * 1.15]; }
        const pts = s.t === 'pen' ? s.pts : [s.a, s.t === 'ray' ? rayEnd(s.a, s.b) : s.b];
        return [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
      };
      const dSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; const k = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
      const hit = p => {
        const tol = Math.max(14 * scrPx(), 8 * u);
        for (let i = shapes.length - 1; i >= 0; i--) {
          const s = shapes[i];
          if (['line', 'arrow'].includes(s.t) && dSeg(p, s.a, s.b) < tol) return i;
          if (s.t === 'ray' && dSeg(p, s.a, rayEnd(s.a, s.b)) < tol) return i;
          if (s.t === 'hline' && Math.abs(p[1] - s.y) < tol) return i;
          if (s.t === 'pen' && s.pts.some((q, j) => j && dSeg(p, s.pts[j - 1], q) < tol)) return i;
          if (['dot', 'text', 'rect'].includes(s.t)) { const b = bbox(s); if (p[0] > b[0] - tol && p[0] < b[2] + tol && p[1] > b[1] - tol && p[1] < b[3] + tol) return i; }
        }
        return -1;
      };
      const draw = () => {
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(base, 0, 0, W, H);
        shapes.forEach((s, i) => paint(ctx, s, i === sel && tool === 'sel'));
        if (temp) paint(ctx, temp, false);
      };
      const mk = (t, p) => ({ t, c: color, w: lw, dash, a: p.slice(), b: p.slice() });
      const setZoom = (z, cx, cy) => {
        const r0 = cv.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        cx = cx ?? sr.left + sr.width / 2; cy = cy ?? sr.top + sr.height / 2;
        const fx = (cx - r0.left) / r0.width, fy = (cy - r0.top) / r0.height;
        zoom = Math.max(1, Math.min(5, z));
        layout();
        const r1 = cv.getBoundingClientRect();
        stage.scrollLeft += (r1.left + fx * r1.width) - cx;
        stage.scrollTop += (r1.top + fy * r1.height) - cy;
      };
      let pinch = null;
      cv.addEventListener('pointerdown', e => {
        e.preventDefault();
        cv.setPointerCapture?.(e.pointerId);
        ptrs.set(e.pointerId, [e.clientX, e.clientY]);
        if (ptrs.size === 2) {
          temp = null; drag = null;
          const [p1, p2] = [...ptrs.values()];
          pinch = { d: Math.hypot(p1[0] - p2[0], p1[1] - p2[1]), z: zoom, m: [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2] };
          draw(); return;
        }
        if (ptrs.size > 2) return;
        const p = toImg(e);
        if (tool === 'sel') {
          if (sel >= 0) {
            const tol = Math.max(16 * scrPx(), 9 * u), hs = handles(shapes[sel]);
            const hk = hs.findIndex(h => Math.hypot(p[0] - h[0], p[1] - h[1]) < tol);
            if (hk >= 0) { drag = { k: 'h', h: hk ? 'b' : 'a', p0: p, s0: JSON.stringify(shapes[sel]) }; return; }
          }
          sel = hit(p);
          drag = sel >= 0 ? { k: 'm', p0: p, s0: JSON.stringify(shapes[sel]) } : { k: 'pan', c0: [e.clientX, e.clientY], sc: [stage.scrollLeft, stage.scrollTop] };
          syncUI(); return;
        }
        if (tool === 'text') {
          const s0 = txtIn.value.trim();
          if (!s0) { txtIn.focus(); toast('Écris d’abord le texte en bas.'); return; }
          shapes.push({ t: 'text', c: color, w: lw, a: p, s: s0 }); txtIn.value = ''; commit(); return;
        }
        if (tool === 'dot') { shapes.push({ t: 'dot', c: color, w: lw, a: p }); commit(); return; }
        if (tool === 'hline') { temp = { t: 'hline', c: color, w: lw, dash, y: p[1] }; draw(); return; }
        if (tool === 'pen') { temp = { t: 'pen', c: color, w: lw, dash, pts: [p] }; draw(); return; }
        temp = mk(tool, p); draw();
      });
      cv.addEventListener('pointermove', e => {
        if (!ptrs.has(e.pointerId)) return;
        ptrs.set(e.pointerId, [e.clientX, e.clientY]);
        if (pinch && ptrs.size >= 2) {
          const [p1, p2] = [...ptrs.values()], m = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
          setZoom(pinch.z * Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) / pinch.d, m[0], m[1]);
          stage.scrollLeft -= m[0] - pinch.m[0]; stage.scrollTop -= m[1] - pinch.m[1]; pinch.m = m;
          return;
        }
        const p = toImg(e);
        if (drag) {
          if (drag.k === 'pan') { stage.scrollLeft = drag.sc[0] - (e.clientX - drag.c0[0]); stage.scrollTop = drag.sc[1] - (e.clientY - drag.c0[1]); return; }
          const s0 = JSON.parse(drag.s0), dx = p[0] - drag.p0[0], dy = p[1] - drag.p0[1], s = shapes[sel];
          if (drag.k === 'h') s[drag.h] = [s0[drag.h][0] + dx, s0[drag.h][1] + dy];
          else {
            const mv = q => [q[0] + dx, q[1] + dy];
            if (s0.a) s.a = mv(s0.a);
            if (s0.b) s.b = mv(s0.b);
            if (s0.pts) s.pts = s0.pts.map(mv);
            if (s.t === 'hline') s.y = s0.y + dy;
          }
          drag.moved = true; draw(); return;
        }
        if (!temp) return;
        if (temp.t === 'hline') temp.y = p[1];
        else if (temp.t === 'pen') { const l = temp.pts[temp.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.5 * u) temp.pts.push(p); }
        else temp.b = p;
        draw();
      });
      const up = e => {
        ptrs.delete(e.pointerId);
        if (pinch) { if (ptrs.size < 2) pinch = null; return; }
        if (drag) { if (drag.moved) commit(); drag = null; return; }
        if (!temp) return;
        const t0 = temp; temp = null;
        const big = t0.t === 'hline' || (t0.t === 'pen' ? t0.pts.length > 2 : Math.hypot(t0.b[0] - t0.a[0], t0.b[1] - t0.a[1]) > 6 * u);
        if (big) { shapes.push(t0); commit(); } else draw();
      };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      cv.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });
      const restyleSel = patch => { if (tool === 'sel' && sel >= 0) { Object.assign(shapes[sel], patch); commit(); } };
      ov.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        if (!b.hasAttribute('data-x')) { armed = false; ov.querySelector('[data-x]').classList.remove('arm'); ov.querySelector('[data-x]').textContent = '✕'; }
        if (b.dataset.tool) { tool = b.dataset.tool; if (tool !== 'sel') sel = -1; syncUI(); if (tool === 'text') txtIn.focus(); return; }
        if (b.dataset.col) { color = b.dataset.col; restyleSel({ c: color }); syncUI(); return; }
        if (b.dataset.lw) { lw = Number(b.dataset.lw); restyleSel({ w: lw }); syncUI(); return; }
        if (b.hasAttribute('data-dash')) { dash = !dash; restyleSel({ dash }); syncUI(); return; }
        if (b.hasAttribute('data-undo') && hi > 0) { hi--; shapes = JSON.parse(hist[hi]); sel = -1; syncUI(); return; }
        if (b.hasAttribute('data-redo') && hi < hist.length - 1) { hi++; shapes = JSON.parse(hist[hi]); sel = -1; syncUI(); return; }
        if (b.hasAttribute('data-del') && sel >= 0) { shapes.splice(sel, 1); sel = -1; commit(); return; }
        if (b.hasAttribute('data-clear') && shapes.length) { shapes = []; sel = -1; commit(); toast('Tout effacé. ↶ pour revenir.'); return; }
        if (b.dataset.zoom) { setZoom(zoom * (b.dataset.zoom === '1' ? 1.5 : 1 / 1.5)); return; }
        if (b.hasAttribute('data-txtok')) { txtIn.blur(); return; }
        if (b.hasAttribute('data-x')) {
          if (hi > 0 && !armed) { armed = true; b.classList.add('arm'); b.textContent = 'Abandonner ?'; return; }
          close(null); return;
        }
        if (b.hasAttribute('data-save')) {
          sel = -1;
          if (!shapes.length) { close(im.orig ? { data: im.orig, orig: null, marks: null } : null); return; }
          const out = document.createElement('canvas'); out.width = W; out.height = H;
          const g = out.getContext('2d'); g.drawImage(base, 0, 0, W, H); shapes.forEach(s => paint(g, s, false));
          close({ data: out.toDataURL('image/jpeg', 0.85), orig: im.orig || im.data, marks: shapes });
        }
      });
      const onKey = e => {
        if (e.target === txtIn) { if (e.key === 'Enter') txtIn.blur(); return; }
        if ((e.key === 'Delete' || e.key === 'Backspace') && sel >= 0) { shapes.splice(sel, 1); sel = -1; commit(); }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); ov.querySelector(e.shiftKey ? '[data-redo]' : '[data-undo]').click(); }
        else if (e.key === 'Escape') ov.querySelector('[data-x]').click();
        e.stopPropagation();
      };
      document.addEventListener('keydown', onKey, true);
      const onResize = () => layout();
      addEventListener('resize', onResize);
      function close(result, fromPop) {
        document.removeEventListener('keydown', onKey, true);
        removeEventListener('resize', onResize);
        ov.remove();
        if (fromPop !== true && history.state?.ie) { ignorePop++; history.back(); }
        resolve(result);
      }
      ov._close = close;
      navPush({ ...(history.state || { page: curPage }), ie: 1 });
      layout(); syncUI();
      if (!shapes.length) toast('Choisis un outil en haut, puis dessine sur la capture.');
    }
  });
}

/* applique une capture annotée partout où elle apparaît (formulaires, fiches enregistrées, vignettes) */
async function applyImgEdit(oldData, patch, extra = []) {
  const fix = o => { Object.assign(o, patch); if (patch.orig === null) delete o.orig; if (patch.marks === null) delete o.marks; };
  const touched = new Set();
  const walk = (node, rec, depth) => {
    if (!node || typeof node !== 'object' || depth > 7) return;
    if (Array.isArray(node)) { node.forEach(x => walk(x, rec, depth + 1)); return; }
    if (node.data === oldData) { fix(node); if (rec) touched.add(rec); }
    for (const k in node) { const v = node[k]; if (v && typeof v === 'object') walk(v, rec, depth + 1); }
  };
  [newUT, newPUT, newA, newT, newX].forEach(n => walk(n, null, 0));
  for (const [store, list] of [['trades', trades], ['analyses', analyses], ['trades', skipped]]) {
    for (const rec of list) {
      const before = touched.size;
      walk(rec, rec, 0);
      if (touched.size > before) {
        rec.events = store === 'trades' ? [...(rec.events || []), { date: new Date().toISOString(), label: 'Capture annotée' }] : rec.events;
        rec.updated = new Date().toISOString();
        try { await dbPut(store, rec); } catch (err) { toast('Erreur sauvegarde capture : ' + err.message, true); }
      }
    }
  }
  extra.forEach(o => o && o.data === oldData && fix(o));
  document.querySelectorAll('img').forEach(img => { if (img.getAttribute('src') === oldData) img.src = patch.data; });
  return touched.size;
}
function findImgObj(data) {
  let found = null;
  const walk = (node, depth) => {
    if (found || !node || typeof node !== 'object' || depth > 7) return;
    if (Array.isArray(node)) { node.forEach(x => walk(x, depth + 1)); return; }
    if (node.data === data && (node.orig || node.marks)) { found = node; return; }
    for (const k in node) { const v = node[k]; if (v && typeof v === 'object') walk(v, depth + 1); }
  };
  walk([newUT, newPUT, newA, newT, newX, trades, analyses, skipped], 0);
  return found;
}
async function editImg(obj, extra = []) {
  if (!obj || !obj.data) return false;
  const src = obj.orig || obj.marks ? obj : (findImgObj(obj.data) || obj);
  const res = await openImageEditor(src);
  if (!res) return false;
  const old = obj.data;
  await applyImgEdit(old, res, [obj, ...extra]);
  toast(res.marks ? 'Capture annotée.' : 'Annotations retirées.');
  return true;
}
