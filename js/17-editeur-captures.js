/* ==========================================================================
   37. ÉDITEUR DE CAPTURES : flèche, niveau, droite, zone, texte, crayon, point
   Même main que le graphique : l'image prend toute la place, tout se règle sous le pouce.
   · Dessiner : l'outil reste actif, on enchaîne. Toucher une annotation = la choisir (poignées), on la glisse, on la recolore, on l'efface.
   · Outil éteint (le retoucher) = le doigt déplace l'image. Deux doigts = zoom, toujours. Deux tapes = zoom / vue entière.
   · UNE rangée, UNE barre (26/12) : les outils, dessous Fermer / Défaire / Refaire / Terminé, au même endroit que Fermer et Annoter sur la photo en grand. L'image ne change ni de place ni de taille en passant de l'une à l'autre.
   · Annotation choisie = la rangée montre SES réglages (couleurs, copier, effacer), comme un trait sur le graphique. Réglages et mots flottent au-dessus, l'image ne bouge jamais.
   · Rien ne se perd : ✕ ou « retour » du téléphone demandent avant d'abandonner un dessin.
   ========================================================================== */
const IE_COLORS = ['#3bc78b', '#e6535b', '#4b9af5', '#f0a13b', '#ffffff', '#c084fc'];
const IE_NAMES = ['Vert', 'Rouge', 'Bleu', 'Orange', 'Blanc', 'Violet'];
const IE_I = {
  arrow: '<path d="M5 19 18.500 5.500"/><path d="M10 5.500h8.500V14"/>', hline: '<path d="M2.500 12h19"/><circle cx="12" cy="12" r="2.600" fill="currentColor"/>', line: '<path d="M4.500 19.500l15-15"/><circle cx="4.500" cy="19.500" r="1.600" fill="currentColor"/><circle cx="19.500" cy="4.500" r="1.600" fill="currentColor"/>',
  rect: '<rect x="3.500" y="6" width="17" height="12" rx="1.500" fill="currentColor" fill-opacity=".25"/>', text: '<path d="M5 7V5h14v2M12 5v14.500M9 19.500h6"/>', pen: '<path d="M3 17c3-9 6-9 6-4s3 5 5 0 4-5 7-3"/>', dot: '<circle cx="12" cy="12" r="5.500" fill="currentColor"/>',
  undo: '<path d="M8 4.500 3.500 9 8 13.500"/><path d="M4 9h10a5.500 5.500 0 0 1 0 11H8"/>', redo: '<path d="M16 4.500 20.500 9 16 13.500"/><path d="M20 9H10a5.500 5.500 0 0 0 0 11h6"/>'
};
const ieIc = k => `<svg class="ci" viewBox="0 0 24 24" aria-hidden="true">${IE_I[k] || CV_I[k] || ''}</svg>`;
const IE_TOOLS = [['arrow', 'Flèche', 'Glisse du départ vers la pointe'], ['hline', 'Niveau', 'Touche le prix : la ligne traverse l’image'], ['line', 'Droite', 'Glisse d’un point à l’autre'], ['rect', 'Zone', 'Glisse en diagonale'], ['text', 'Texte', 'Touche l’endroit où écrire'], ['pen', 'Crayon', 'Dessine librement'], ['dot', 'Point', 'Touche pour poser un point']];
/* mots tout prêts : un toucher au lieu du clavier ; entrée, stop et objectif gardent leurs couleurs de partout */
const IE_WORDS = [['Entrée', '#4b9af5'], ['Stop', '#e6535b'], ['Objectif', '#3bc78b'], ['Cassure'], ['Retest'], ['Rejet'], ['Support'], ['Résistance']];
function openImageEditor(im) {
  return new Promise(resolve => {
    const base = new Image();
    base.onerror = () => { toast('Image illisible.', true); resolve(null); };
    base.onload = () => run();
    base.src = im.orig || im.data;
    function run() {
      const W = base.naturalWidth, H = base.naturalHeight, u = Math.max(W, H) / 900;
      let shapes = JSON.parse(JSON.stringify(im.marks || [])), hist = [JSON.stringify(shapes)], hi = 0;
      let st = {}; try { st = JSON.parse(localStorage.getItem('ieSty') || '{}') || {}; } catch { }
      let tool = IE_TOOLS.some(t => t[0] === st.tool) ? st.tool : 'arrow', color = IE_COLORS.includes(st.color) ? st.color : IE_COLORS[0], lw = [1, 2, 3].includes(st.lw) ? st.lw : 2, dash = !!st.dash;
      let sel = -1, zoom = 1, fit = 1, drag = null, temp = null, pinch = null, pan = false, ask = false, tapAt = 0, raf = 0, finger = null;
      const ptrs = new Map(), TAP = ['hline', 'dot', 'text'];
      const ov = document.createElement('div');
      ov.className = 'ie'; ov.setAttribute('data-noswipe', '');
      const COLS = IE_COLORS.map((c, n) => `<button type="button" data-col="${c}" style="--c:${c}" aria-label="${IE_NAMES[n]}"></button>`).join('');
      ov.innerHTML = `<div class="ie-mid"><div class="ie-stage"><canvas width="${W}" height="${H}"></canvas></div><div class="ie-hint"></div><button type="button" class="ie-fit hide" data-fit>${ieIc('fit')}Voir tout</button><canvas class="ie-loupe hide" width="224" height="224"></canvas></div>
        <div class="ie-bot">
          <div class="ie-pop ie-txt hide"><div class="ie-words">${IE_WORDS.map(([w, c]) => `<button type="button" data-word="${w}"${c ? ` data-wc="${c}"` : ''}>${w}</button>`).join('')}</div><div class="ie-in"><input type="text" placeholder="Ou écris ici" maxlength="80" enterkeyhint="done" autocomplete="off"><button type="button" data-txtok>OK</button></div></div>
          <div class="ie-pop ie-pan hide"><button type="button" class="ie-all hide" data-clear>Tout effacer</button><button type="button" class="ie-ray" data-ray>Prolonger jusqu’au bord</button><div class="ie-seg">${[1, 2, 3].map(n => `<button type="button" data-lw="${n}"></button>`).join('')}</div><div class="ie-seg" id="ieDash"><button type="button" data-dash="0" aria-label="Trait plein"><i></i></button><button type="button" data-dash="1" aria-label="Pointillés"><i class="dash"></i></button></div><div class="ie-cols" id="ieCols">${COLS}</div></div>
          <div class="ie-row">
            <div class="ie-tools">${IE_TOOLS.map(([k, l]) => `<button type="button" data-tool="${k}" aria-label="${l}" title="${l}">${ieIc(k)}</button>`).join('')}</div>
            <div class="ie-sel"><div class="ie-cols">${COLS}</div><button type="button" data-dup aria-label="Copier">${ieIc('dup')}</button><button type="button" data-del class="del" aria-label="Effacer">${ieIc('del')}</button></div>
            <button type="button" class="ie-st" data-pan aria-label="Couleur et trait"></button>
            <b class="ie-q">Garder ton dessin ?</b>
          </div>
          <div class="ie-acts"><button type="button" data-x>${ieIc('x')}Fermer</button><div class="ie-hist"><button type="button" data-undo aria-label="Défaire">${ieIc('undo')}<span>Défaire</span></button><button type="button" data-redo aria-label="Refaire">${ieIc('redo')}<span>Refaire</span></button></div><button type="button" class="ie-save" data-save>${ieIc('ok')}Terminé</button></div>
          <div class="ie-acts ie-ask"><button type="button" data-keep>${ieIc('pen')}Continuer</button><button type="button" class="del" data-drop>${ieIc('del')}Abandonner</button><button type="button" class="ie-save" data-ok>${ieIc('ok')}Garder</button></div>
        </div>`;
      document.body.appendChild(ov);
      const q = x => ov.querySelector(x), cv = q('.ie-stage canvas'), ctx = cv.getContext('2d'), stage = q('.ie-stage'), hintEl = q('.ie-hint'), lp = q('.ie-loupe'), lx = lp.getContext('2d'), txtBar = q('.ie-txt'), txtIn = q('.ie-in input');
      const W_PX = l => [0, 2, 4, 7][l] * u;
      const layout = () => { fit = Math.min((stage.clientWidth - 16) / W, (stage.clientHeight - 20) / H); /* mêmes marges que la photo en grand */ cv.style.width = Math.max(1, W * fit * zoom) + 'px'; };
      const toImg = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      const scrPx = () => W / cv.getBoundingClientRect().width; /* px image par px écran */
      const same = () => JSON.stringify(shapes) === hist[hi];
      const commit = () => { if (!same()) { hist = hist.slice(0, hi + 1); hist.push(JSON.stringify(shapes)); hi = hist.length - 1; } syncUI(); };
      const remember = () => { try { localStorage.setItem('ieSty', JSON.stringify({ tool: tool || 'arrow', color, lw, dash })); } catch { } };
      const cur = () => sel >= 0 ? shapes[sel] : null;
      /* lâcher la sélection : un texte resté vide disparaît, un texte écrit est gardé */
      const drop = () => { if (sel < 0) return; const s = cur(); if (s.t === 'text' && !s.s.trim()) shapes.splice(sel, 1); sel = -1; txtIn.blur(); commit(); };
      const pick = n => { if (n === sel) return; drop(); sel = n; const s = cur(); if (s) { color = s.c; lw = s.w; if (s.dash !== undefined) dash = !!s.dash; if (s.t === 'text') txtIn.value = s.s; } syncUI(); };
      const syncUI = () => {
        const s = cur(), t = s ? s.t : tool, isT = t === 'text', isL = t === 'line' || t === 'ray';
        ov.querySelectorAll('[data-tool]').forEach(b => { b.classList.toggle('on', b.dataset.tool === tool); b.setAttribute('aria-pressed', b.dataset.tool === tool); });
        ov.querySelectorAll('[data-col]').forEach(b => b.classList.toggle('on', b.dataset.col === color));
        q('.ie-st').innerHTML = isT ? `<b style="color:${color};font-size:${[0, 15, 20, 26][lw]}px">A</b>` : `<i style="height:${[0, 2, 4, 7][lw]}px;background:${dash && t !== 'dot' ? `repeating-linear-gradient(90deg,${color} 0 7px,transparent 7px 12px)` : color}"></i>`;
        q('.ie-st').classList.toggle('on', pan); q('.ie-pan').classList.toggle('hide', !pan);
        ov.querySelectorAll('[data-lw]').forEach(b => { const n = Number(b.dataset.lw); b.classList.toggle('on', n === lw); b.setAttribute('aria-label', isT ? ['', 'Petit', 'Moyen', 'Grand'][n] : ['', 'Fin', 'Moyen', 'Épais'][n]); b.innerHTML = isT ? `<b style="font-size:${[0, 14, 19, 25][n]}px">A</b>` : `<i style="height:${[0, 2, 4, 7][n]}px"></i>`; });
        ov.querySelectorAll('[data-dash]').forEach(b => b.classList.toggle('on', (b.dataset.dash === '1') === dash));
        q('#ieDash').classList.toggle('hide', isT || t === 'dot');
        q('#ieCols').classList.toggle('hide', !!s);
        q('.ie-ray').classList.toggle('hide', !isL); q('.ie-ray').classList.toggle('on', s ? s.t === 'ray' : !!st.ray);
        q('[data-undo]').disabled = hi <= 0 && same(); q('[data-redo]').disabled = hi >= hist.length - 1 || !same();
        q('[data-clear]').classList.toggle('hide', !!s || shapes.length < 2);
        txtBar.classList.toggle('hide', !(s && isT) || pan); q('.ie-bot').classList.toggle('asking', ask); q('.ie-bot').classList.toggle('pk', !!s && !ask);
        hold(!!(s && isT)); hint(); layoutSoon(); draw();
      };
      let shown = ''; const done = new Set(); /* la consigne d'un outil disparaît dès qu'il a servi : l'image reste dégagée */
      const hint = () => { const s = cur(), t = drag || temp || pinch || ask ? '' : s ? (s.t === 'text' ? '' : handles(s).length ? 'Glisse-la, tire un rond, ou touche à côté' : 'Glisse-la, ou touche à côté') : tool ? (done.has(tool) ? '' : (IE_TOOLS.find(x => x[0] === tool) || [])[2]) : shapes.length ? 'Touche une annotation pour la modifier' : 'Choisis un outil en bas'; if (t === shown) return; shown = t; hintEl.textContent = t; hintEl.classList.toggle('off', !t); };
      /* pendant qu'on écrit (clavier, mots), l'image garde sa taille ; elle monte juste ce qu'il faut pour que le texte reste visible */
      let held = false;
      const hold = on => {
        if (on && !held) { stage.style.height = stage.clientHeight + 'px'; stage.style.bottom = 'auto'; held = true; } else if (!on && held) { held = false; stage.style.height = stage.style.bottom = ''; layout(); }
        const s = cur(), y = on && s ? cv.offsetTop - stage.scrollTop + (s.a[1] + fontPx(s) * 1.6) * cv.offsetHeight / H : 0, free = q('.ie-mid').clientHeight - txtBar.offsetHeight - 14;
        stage.style.transform = on && y > free ? `translateY(${Math.round(free - y)}px)` : '';
      };
      let lh = 0; const layoutSoon = () => { if (stage.clientHeight !== lh) { lh = stage.clientHeight; layout(); } };
      const rayEnd = (a, b) => {
        const dx = b[0] - a[0], dy = b[1] - a[1];
        if (!dx && !dy) return b;
        const ts = [dx > 0 ? (W - a[0]) / dx : dx < 0 ? -a[0] / dx : Infinity, dy > 0 ? (H - a[1]) / dy : dy < 0 ? -a[1] / dy : Infinity];
        const k = Math.max(1, Math.min(...ts));
        return [a[0] + dx * k, a[1] + dy * k];
      };
      const fontPx = s => [0, 20, 28, 40][s.w] * u;
      const paint = (g, s) => {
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
        } else if (s.t === 'text' && s.s) {
          const fp = fontPx(s);
          g.font = `700 ${fp}px system-ui,-apple-system,sans-serif`; g.textBaseline = 'top';
          const tw = g.measureText(s.s).width, pad = fp * 0.28;
          g.shadowBlur = 0; g.fillStyle = 'rgba(5,10,18,.72)';
          g.beginPath(); if (g.roundRect) g.roundRect(s.a[0] - pad, s.a[1] - pad, tw + pad * 2, fp * 1.15 + pad * 2, pad); else g.rect(s.a[0] - pad, s.a[1] - pad, tw + pad * 2, fp * 1.15 + pad * 2); g.fill();
          g.fillStyle = s.c; g.fillText(s.s, s.a[0], s.a[1]);
        }
        g.restore();
      };
      /* poignées : même dessin que sur le graphique, taille constante à l'écran quel que soit le zoom */
      const marks = (g, s) => {
        const k = scrPx(), hs = handles(s); g.save();
        if (!hs.length) { const b = bbox(s), m = 6 * k; g.strokeStyle = '#fff'; g.lineWidth = 1.5 * k; g.setLineDash([5 * k, 4 * k]); g.strokeRect(b[0] - m, b[1] - m, b[2] - b[0] + 2 * m, b[3] - b[1] + 2 * m); }
        g.setLineDash([]); hs.forEach(h => { g.beginPath(); g.arc(h.p[0], h.p[1], 8 * k, 0, Math.PI * 2); g.fillStyle = s.c; g.fill(); g.lineWidth = 2.5 * k; g.strokeStyle = s.c === '#ffffff' ? '#0c1522' : '#fff'; g.stroke(); });
        g.restore();
      };
      const handles = s => ['line', 'arrow', 'ray'].includes(s.t) ? [{ x: 'a', y: 'a', p: s.a }, { x: 'b', y: 'b', p: s.b }]
        : s.t === 'rect' ? ['aa', 'ba', 'bb', 'ab'].map(k => ({ x: k[0], y: k[1], p: [s[k[0]][0], s[k[1]][1]] })) : [];
      const bbox = s => {
        if (s.t === 'hline') return [0, s.y - 4 * u, W, s.y + 4 * u];
        if (s.t === 'dot') { const r = Math.max(7 * u, W_PX(s.w) * 2.2); return [s.a[0] - r, s.a[1] - r, s.a[0] + r, s.a[1] + r]; }
        if (s.t === 'text') { ctx.font = `700 ${fontPx(s)}px system-ui,-apple-system,sans-serif`; return [s.a[0], s.a[1], s.a[0] + Math.max(fontPx(s) * 0.6, ctx.measureText(s.s).width), s.a[1] + fontPx(s) * 1.15]; }
        const pts = s.t === 'pen' ? s.pts : [s.a, s.t === 'ray' ? rayEnd(s.a, s.b) : s.b];
        return [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
      };
      const dSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; const k = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
      /* distance du doigt au trait (une zone s'attrape par son bord : on peut dessiner dedans) */
      const dist = (p, s) => {
        if (s.t === 'line' || s.t === 'arrow') return dSeg(p, s.a, s.b);
        if (s.t === 'ray') return dSeg(p, s.a, rayEnd(s.a, s.b));
        if (s.t === 'hline') return Math.abs(p[1] - s.y);
        if (s.t === 'pen') { let d = Infinity; for (let j = 1; j < s.pts.length; j++) d = Math.min(d, dSeg(p, s.pts[j - 1], s.pts[j])); return d; }
        const b = bbox(s); if (s.t === 'rect') { const c = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]; return Math.min(...c.map((a, n) => dSeg(p, a, c[(n + 1) % 4]))); }
        return Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[2]), Math.max(b[1] - p[1], 0, p[1] - b[3]));
      };
      const tolPx = () => Math.max(16 * scrPx(), 6 * u);
      /* l'annotation la plus proche du doigt ; à défaut, la zone dans laquelle on touche */
      const hit = (p, type) => {
        let best = -1, bd = tolPx();
        shapes.forEach((s, i) => { if (type && s.t !== type) return; const d = dist(p, s); if (d <= bd) { bd = d; best = i; } });
        if (best < 0 && !type) for (let i = shapes.length - 1; i >= 0; i--) if (shapes[i].t === 'rect') { const b = bbox(shapes[i]); if (p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3]) return i; }
        return best;
      };
      const render = () => { raf = 0; ctx.clearRect(0, 0, W, H); ctx.drawImage(base, 0, 0, W, H); shapes.forEach(s => paint(ctx, s)); if (temp && !temp.wait) paint(ctx, temp); if (sel >= 0 && shapes[sel]) marks(ctx, shapes[sel]); loupe(); };
      const draw = () => { if (!raf) raf = requestAnimationFrame(render); };
      /* loupe : le détail sous le doigt quand on pose ou qu'on règle un point (pas quand on déplace en entier) */
      const loupe = () => {
        const on = !!finger && !!((temp && !temp.wait && temp.t !== 'pen') || (drag && drag.k === 'h')); lp.classList.toggle('hide', !on); if (!on) return;
        const r = q('.ie-mid').getBoundingClientRect(), D = 112, x = finger[0] - r.left, y = finger[1] - r.top, p = toImg({ clientX: finger[0], clientY: finger[1] }), h = 28 * scrPx();
        lp.style.left = Math.max(4, Math.min(r.width - D - 4, x - D / 2)) + 'px'; lp.style.top = (y - D - 46 < 4 ? y + 46 : y - D - 46) + 'px';
        lx.fillStyle = '#050a12'; lx.fillRect(0, 0, 224, 224); lx.drawImage(cv, p[0] - h, p[1] - h, 2 * h, 2 * h, 0, 0, 224, 224);
        lx.strokeStyle = '#ffffffb0'; lx.lineWidth = 2; lx.beginPath(); lx.moveTo(94, 112); lx.lineTo(130, 112); lx.moveTo(112, 94); lx.lineTo(112, 130); lx.stroke();
      };
      const setZoom = (z, cx, cy) => {
        const r0 = cv.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        cx = cx ?? sr.left + sr.width / 2; cy = cy ?? sr.top + sr.height / 2;
        const fx = (cx - r0.left) / r0.width, fy = (cy - r0.top) / r0.height;
        zoom = Math.max(1, Math.min(6, z)); if (zoom < 1.04) zoom = 1;
        layout();
        const r1 = cv.getBoundingClientRect();
        stage.scrollLeft += (r1.left + fx * r1.width) - cx;
        stage.scrollTop += (r1.top + fy * r1.height) - cy;
        q('[data-fit]').classList.toggle('hide', zoom === 1); draw();
      };
      const styled = t => ({ t, c: color, w: lw, dash });
      cv.addEventListener('pointerdown', e => {
        e.preventDefault(); if (ask) return;
        cv.setPointerCapture?.(e.pointerId);
        ptrs.set(e.pointerId, [e.clientX, e.clientY]);
        if (ptrs.size === 2) { /* deux doigts : zoom ; le geste commencé avec le premier est annulé */
          if (drag && drag.s0) shapes[sel] = JSON.parse(drag.s0);
          temp = null; drag = null; finger = null;
          const [p1, p2] = [...ptrs.values()];
          pinch = { d: Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) || 1, z: zoom, m: [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2] };
          hint(); draw(); return;
        }
        if (ptrs.size > 2) return;
        if (pan) { pan = false; syncUI(); }
        const p = toImg(e); finger = [e.clientX, e.clientY];
        const s = cur();
        if (s) { /* seule l'annotation choisie s'attrape : ailleurs, on dessine librement */
          const h = handles(s).map(h => ({ ...h, d: Math.hypot(p[0] - h.p[0], p[1] - h.p[1]) })).sort((a, b) => a.d - b.d)[0];
          if (h && h.d < Math.max(22 * scrPx(), 8 * u)) { drag = { k: 'h', h, p0: p, s0: JSON.stringify(s) }; hint(); draw(); return; }
          if (dist(p, s) <= tolPx()) { drag = { k: 'm', p0: p, s0: JSON.stringify(s) }; hint(); return; }
        }
        if (!tool || TAP.includes(tool)) {
          const n = hit(p, tool || '');
          if (n >= 0) { pick(n); drag = { k: 'm', p0: p, s0: JSON.stringify(shapes[n]) }; navigator.vibrate?.(6); return; }
          if (s) { drag = { k: 'pan', c0: finger, sc: [stage.scrollLeft, stage.scrollTop], off: true }; return; } /* toucher à côté : on lâche seulement */
        }
        if (!tool) { drag = { k: 'pan', c0: finger, sc: [stage.scrollLeft, stage.scrollTop] }; return; }
        if (tool === 'text') { drag = { k: 'txt', p, c0: finger }; return; }
        temp = tool === 'hline' ? { ...styled('hline'), y: p[1] } : tool === 'pen' ? { ...styled('pen'), pts: [p] } : tool === 'dot' ? { t: 'dot', c: color, w: lw, a: p } : { ...styled(tool === 'line' && st.ray ? 'ray' : tool), a: p.slice(), b: p.slice() };
        hint(); if (TAP.includes(tool)) draw(); else temp.wait = true;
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
        if (!drag && !temp) return;
        const p = toImg(e); finger = [e.clientX, e.clientY];
        if (drag) {
          if (drag.k === 'pan' || drag.k === 'txt') { if (Math.hypot(finger[0] - drag.c0[0], finger[1] - drag.c0[1]) > 7) drag.moved = true; if (drag.k === 'pan') { stage.scrollLeft = drag.sc[0] - (finger[0] - drag.c0[0]); stage.scrollTop = drag.sc[1] - (finger[1] - drag.c0[1]); } else drag.p = p; return; }
          const s0 = JSON.parse(drag.s0), dx = p[0] - drag.p0[0], dy = p[1] - drag.p0[1], s = shapes[sel];
          if (!drag.moved && Math.hypot(dx, dy) < 4 * scrPx()) return;
          if (drag.k === 'h') { s[drag.h.x][0] = s0[drag.h.x][0] + dx; s[drag.h.y][1] = s0[drag.h.y][1] + dy; }
          else {
            const mv = v => [v[0] + dx, v[1] + dy];
            if (s0.a) s.a = mv(s0.a);
            if (s0.b) s.b = mv(s0.b);
            if (s0.pts) s.pts = s0.pts.map(mv);
            if (s.t === 'hline') s.y = Math.max(0, Math.min(H, s0.y + dy));
          }
          drag.moved = true; draw(); return;
        }
        if (temp.t === 'hline') temp.y = Math.max(0, Math.min(H, p[1]));
        else if (temp.t === 'dot') temp.a = p;
        else if (temp.t === 'pen') { const l = temp.pts[temp.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.5 * u) temp.pts.push(p); }
        else temp.b = p;
        delete temp.wait; draw();
      });
      const up = e => {
        if (!ptrs.has(e.pointerId)) return;
        const f = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); finger = null;
        if (pinch) { if (!ptrs.size) { pinch = null; hint(); } return; } /* un doigt encore posé après le zoom ne dessine pas */
        const dbl = () => { const n = Date.now(), d = n - tapAt < 320; tapAt = d ? 0 : n; if (d) setZoom(zoom > 1 ? 1 : 2.5, f[0], f[1]); return d; };
        if (e.type === 'pointercancel') { if (drag && drag.s0) shapes[sel] = JSON.parse(drag.s0); drag = null; temp = null; hint(); draw(); return; }
        if (drag) {
          const d = drag; drag = null;
          if (d.k === 'txt') { done.add('text'); shapes.push({ t: 'text', c: color, w: lw, a: d.p, s: '' }); sel = shapes.length - 1; txtIn.value = ''; navigator.vibrate?.(8); syncUI(); return; }
          if (d.k === 'pan') { if (!d.moved) { if (sel >= 0) drop(); else dbl(); } hint(); return; }
          if (d.moved) { navigator.vibrate?.(8); commit(); } else { hint(); draw(); }
          return;
        }
        if (!temp) return;
        const t = temp; temp = null; delete t.wait;
        const px = scrPx(), big = TAP.includes(t.t) || (t.t === 'pen' ? t.pts.length > 2 : Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]) > 9 * px);
        if (big) { sel >= 0 && drop(); done.add(tool); shapes.push(t); navigator.vibrate?.(10); commit(); return; }
        const n = hit(toImg({ clientX: f[0], clientY: f[1] })); /* un simple toucher : choisir ce qui est dessous, sinon lâcher */
        if (n >= 0) { navigator.vibrate?.(6); pick(n); } else if (sel >= 0) drop(); else dbl();
        hint(); draw();
      };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      cv.addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });
      const restyle = patch => { const s = cur(); if (s) { Object.assign(s, patch); if (s.t !== 'text' || s.s) commit(); } remember(); syncUI(); };
      const undo = d => { if (d < 0 && !same()) { shapes = JSON.parse(hist[hi]); } else if (hist[hi + d] !== undefined) { hi += d; shapes = JSON.parse(hist[hi]); } sel = -1; txtIn.blur(); syncUI(); };
      const dirty = () => JSON.stringify(shapes) !== hist[0];
      const quit = () => { drop(); if (dirty()) { ask = true; pan = false; syncUI(); } else close(null); };
      const setText = v => { const s = cur(); if (s && s.t === 'text') { s.s = v; draw(); } };
      txtIn.addEventListener('input', () => setText(txtIn.value));
      /* couleur : un toucher ouvre, ou bien le pouce glisse jusqu'à la couleur et la prend en se levant */
      const stB = q('.ie-st'); let sl = null;
      const under = e => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ie [data-col]'); return b && ov.contains(b) ? b : null; };
      const heat = b => { ov.querySelectorAll('.hot').forEach(x => x !== b && x.classList.remove('hot')); if (b && !b.classList.contains('hot')) { b.classList.add('hot'); navigator.vibrate?.(6); } };
      stB.addEventListener('pointerdown', e => { if (e.button || ask) return; try { stB.setPointerCapture(e.pointerId); } catch { } sl = { was: pan, y: e.clientY, x: e.clientX, id: e.pointerId }; pan = true; navigator.vibrate?.(6); syncUI(); });
      stB.addEventListener('pointermove', e => { if (!sl || e.pointerId !== sl.id) return; if (Math.hypot(e.clientX - sl.x, e.clientY - sl.y) > 12) sl.go = true; if (sl.go) heat(under(e)); });
      const slEnd = e => { if (!sl || e.pointerId !== sl.id) return; const S = sl, b = S.go && e.type === 'pointerup' ? under(e) : null; sl = null; heat(null); if (b) { color = b.dataset.col; pan = false; restyle({ c: color }); return; } if (S.was) pan = false; syncUI(); };
      stB.addEventListener('pointerup', slEnd); stB.addEventListener('pointercancel', slEnd);
      const born = performance.now();
      ov.addEventListener('click', e => {
        const b = e.target.closest('button'), D = b && b.dataset; if (!b || b.disabled) return;
        if (performance.now() - born < 350 && b.closest('.ie-acts')) return; /* le toucher sur « Annoter » ne doit pas tomber sur « Terminé », au même endroit */
        if (D.tool) { drop(); tool = tool === D.tool ? null : D.tool; navigator.vibrate?.(6); if (tool) remember(); syncUI(); return; }
        if (D.col) { color = D.col; navigator.vibrate?.(6); if (b.closest('.ie-pan')) pan = false; restyle({ c: color }); return; }
        if (D.lw) { lw = Number(D.lw); restyle({ w: lw }); return; }
        if (D.dash) { dash = D.dash === '1'; const s = cur(); restyle(s && (s.t === 'text' || s.t === 'dot') ? {} : { dash }); return; }
        if ('ray' in D) { const s = cur(); if (s) restyle({ t: s.t === 'ray' ? 'line' : 'ray' }); else { st.ray = !st.ray; syncUI(); } return; }
        if ('pan' in D) { if (!e.detail) { pan = !pan; syncUI(); } return; } /* au doigt : déjà fait ci-dessus */
        if (D.word) { const s = cur(); if (!s) return; txtIn.value = D.word; s.s = D.word; if (D.wc) s.c = D.wc; navigator.vibrate?.(8); drop(); return; }
        if ('txtok' in D) { drop(); return; }
        if ('undo' in D) { navigator.vibrate?.(8); undo(-1); return; }
        if ('redo' in D) { navigator.vibrate?.(8); undo(1); return; }
        if ('del' in D) { shapes.splice(sel, 1); sel = -1; txtIn.blur(); navigator.vibrate?.(12); commit(); return; }
        if ('dup' in D) { const c = JSON.parse(JSON.stringify(cur())), o = 24 * scrPx(), mv = v => [v[0] + o, v[1] + o]; if (c.t === 'text' && !c.s) return; ['a', 'b'].forEach(k => { if (c[k]) c[k] = mv(c[k]); }); if (c.pts) c.pts = c.pts.map(mv); if (c.t === 'hline') c.y = c.y + o < H ? c.y + o : c.y - o; drop(); shapes.push(c); commit(); pick(shapes.length - 1); return; }
        if ('clear' in D) { drop(); shapes = []; pan = false; commit(); toast('Tout est effacé. « Défaire » le ramène.'); return; }
        if ('fit' in D) { setZoom(1); return; }
        if ('keep' in D) { ask = false; syncUI(); return; }
        if ('drop' in D) { close(null); return; }
        if ('x' in D) { quit(); return; }
        if ('save' in D || 'ok' in D) {
          navigator.vibrate?.(10);
          drop(); if (same() && hi === 0 || JSON.stringify(shapes) === hist[0]) { close(null); return; } /* rien n'a changé */
          if (!shapes.length) { close(im.orig ? { data: im.orig, orig: null, marks: null } : null); return; }
          const out = document.createElement('canvas'); out.width = W; out.height = H;
          const g = out.getContext('2d'); g.drawImage(base, 0, 0, W, H); shapes.forEach(s => paint(g, s));
          close({ data: out.toDataURL('image/jpeg', 0.85), orig: im.orig || im.data, marks: shapes });
        }
      });
      const onKey = e => {
        if (e.target === txtIn) { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); drop(); } e.stopPropagation(); return; }
        if ((e.key === 'Delete' || e.key === 'Backspace') && sel >= 0) q('[data-del]').click();
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(e.shiftKey ? 1 : -1); }
        else if (e.key === 'Escape') { if (ask) q('[data-keep]').click(); else if (sel >= 0) drop(); else quit(); }
        e.stopPropagation();
      };
      document.addEventListener('keydown', onKey, true);
      const ro = new ResizeObserver(() => { if (held) hold(true); else layout(); draw(); }); ro.observe(q('.ie-mid')); ro.observe(txtBar);
      function close(result, fromPop) {
        document.removeEventListener('keydown', onKey, true); ro.disconnect(); cancelAnimationFrame(raf);
        ov.remove();
        if (fromPop !== true && history.state?.ie) { ignorePop++; history.back(); }
        resolve(result);
      }
      const push = () => navPush({ ...(history.state || { page: curPage }), ie: 1 });
      /* « retour » du téléphone (facile à déclencher en dessinant près du bord) : jamais de dessin perdu sans l'avoir demandé */
      ov._back = () => { if (!ask && (pan || sel >= 0)) { push(); pan = false; drop(); syncUI(); return; } if (dirty()) { push(); ask = !ask; pan = false; syncUI(); } else close(null, true); };
      ov._close = close;
      push(); layout(); syncUI();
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
  [newPUT, newT].forEach(n => walk(n, null, 0));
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
  walk([newPUT, newT, trades, analyses, skipped], 0);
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
