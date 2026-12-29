/* ==========================================================================
   18. GLISSÉ DU POUCE : sous-onglet d'abord, onglet du bas ensuite
   ========================================================================== */
const SCREENS = [
  { page: 'home' },
  { page: 'prepare' },
  { page: 'analyses', jst: 'idea' },
  { page: 'journal', jst: 'wait' },
  { page: 'journal', jst: 'live' },
  { page: 'journal', jst: 'done' },
  { page: 'evolution', etab: 'week' },
  { page: 'evolution', etab: 'disc' },
  { page: 'evolution', etab: 'stats' },
  { page: 'evolution', etab: 'mind' }
];
function curScreen() {
  if (curPage === 'evolution') { const k = $('eTabs').querySelector('.on')?.dataset.etab || 'week'; return SCREENS.findIndex(x => x.etab === k); }
  if (curPage === 'journal') return SCREENS.findIndex(x => x.jst === jStep);
  return SCREENS.findIndex(x => x.page === curPage);
}
/* ce qui bouge sous le doigt : le sous-écran si on reste sur la même page, sinon la page entière */
function swipePart(page) {
  if (page === 'evolution') return $('evolution').querySelector('.epanel.on');
  if (page === 'journal') return $('jListCard');
  return null;
}
function swipeTarget(n) {
  const sc = SCREENS[n], pg = document.querySelector('.page.active');
  return (sc && sc.page === curPage && swipePart(curPage)) || pg;
}
function gotoScreen(i, dir) {
  const sc = SCREENS[i], same = sc.page === curPage;
  if (!same && !(sc.jst && ['journal', 'analyses'].includes(curPage))) go(sc.page);
  if (sc.jst) jGo(sc.jst); /* l'étape voisine, pas celle où le Journal s'ouvrirait */
  if (sc.etab) setETab(sc.etab);
  const el = (same && swipePart(sc.page)) || $(sc.page);
  el.classList.remove('slide-l', 'slide-r');
  void el.offsetWidth;
  el.classList.add(dir > 0 ? 'slide-l' : 'slide-r');
}
/* zone qui défile horizontalement sous le doigt (barre d'onglets, puces, carrousel) : renvoyée, plus bloquante */
function hScrollable(el) {
  for (; el && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 2 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX)) return el;
  }
  return null;
}
let swX = 0, swY = 0, swT = 0, swEl = null, swOK = false, swDrag = false, swSc = null, swSc0 = 0;
/* le geste a-t-il fait défiler la zone sous le doigt ? si oui, c'était pour elle ; sinon, il change d'écran */
const swScrolled = () => !!swSc && Math.abs(swSc.scrollLeft - swSc0) > 2;
function swipeAllowed(el, x) {
  if (x < 24 || x > innerWidth - 24) return false;
  const f = el.closest('input, textarea, select');
  if (f && (f.type === 'range' || f === document.activeElement)) return false;
  if (el.closest('canvas, .lb, .ie, .sess, nav, [data-noswipe]')) return false;
  if (el.closest('body > *') && !el.closest('.page, main, header')) return false; /* graphique, feuilles et messages sont posés par-dessus : y glisser changeait l'écran derrière (retour à l'Accueil, 27/12) */
  if (!$('tDetail').classList.contains('hide') || !$('aDetail').classList.contains('hide')) return false;
  return curScreen() >= 0;
}
let swPg = null; /* élément réellement déplacé pendant le glissé */
function resetDrag(animate) {
  const pg = swPg || document.querySelector('.page.active');
  swPg = null;
  if (!pg) return;
  pg.style.transition = animate ? 'transform .15s ease-out, opacity .15s ease-out' : 'none';
  pg.style.transform = '';
  pg.style.opacity = '';
  setTimeout(() => { pg.style.transition = ''; }, 170);
}
document.addEventListener('touchstart', e => {
  swDrag = false;
  if (e.touches.length !== 1) { swEl = null; return; }
  const t = e.touches[0];
  swX = t.clientX; swY = t.clientY; swT = Date.now(); swEl = e.target;
  swOK = swipeAllowed(swEl, swX);
  swSc = swOK ? hScrollable(swEl) : null; swSc0 = swSc ? swSc.scrollLeft : 0;
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!swEl || !swOK) return;
  const t = e.touches[0], dx = t.clientX - swX, dy = t.clientY - swY;
  if (swScrolled()) { if (swDrag) resetDrag(true); swOK = false; return; }
  if (!swDrag) {
    if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.5) swDrag = true; else return;
  }
  if (swSc) return; /* sur une zone défilante, pas d'aperçu : on attend de savoir si elle a bougé */
  const n = curScreen() + (dx < 0 ? 1 : -1);
  const pg = swipeTarget(n);
  if (!pg) return;
  if (swPg && swPg !== pg) { swPg.style.transform = ''; swPg.style.opacity = ''; }
  swPg = pg;
  const k = n < 0 || n >= SCREENS.length ? 0.12 : 0.4;
  pg.style.transition = 'none';
  pg.style.transform = `translateX(${dx * k}px)`;
  pg.style.opacity = String(1 - Math.min(Math.abs(dx) / 500, 0.35));
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!swEl) return;
  const t = e.changedTouches[0], dx = t.clientX - swX, dy = t.clientY - swY, dur = Date.now() - swT;
  const ok = swOK && !swScrolled(), dragged = swDrag;
  swEl = null; swDrag = false; swSc = null;
  if (!ok) { if (dragged) resetDrag(true); return; }
  const far = Math.abs(dx) >= 56 || (Math.abs(dx) >= 36 && dur < 250);
  const n = curScreen() + (dx < 0 ? 1 : -1);
  if (!far || Math.abs(dx) < Math.abs(dy) * 1.5 || dur > 900 || n < 0 || n >= SCREENS.length || String(getSelection()).length) {
    if (dragged) resetDrag(true);
    return;
  }
  resetDrag(false);
  gotoScreen(n, dx < 0 ? 1 : -1);
}, { passive: true });
document.addEventListener('touchcancel', () => { if (swDrag) resetDrag(true); swEl = null; swDrag = false; }, { passive: true });

/* ==========================================================================
   19. ANALYSE → OPPORTUNITÉ / ATTENTE → POSITIONS RATTACHÉES
   ========================================================================== */
const posOf = a => trades.filter(t => (t.links || []).includes(a.id));
/* ==========================================================================
   21. FLUIDITÉ : puces, phrases de départ, brouillon d'analyse
   ========================================================================== */
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fill-to]');
  if (f) {
    const el = $(f.dataset.fillTo);
    el.value = f.dataset.val;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    [...f.parentNode.children].forEach(x => x.classList.toggle('on', x === f));
    return;
  }
  const t = e.target.closest('[data-starter-to]');
  if (t) {
    const el = $(t.dataset.starterTo);
    el.value += (el.value && !el.value.endsWith('\n') ? '\n' : '') + t.dataset.text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }
});
function bindDetailSegs(root) {
  const sync = () => root.querySelectorAll('.seg[data-for]').forEach(g => [...g.children].forEach(b => b.classList.toggle('on', $(g.dataset.for).value === b.dataset.v)));
  root.querySelectorAll('.seg[data-for]').forEach(g => {
    [...g.children].forEach(b => { b.dataset.tone = TONES[b.dataset.v] || ''; });
    g.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      const sel = $(g.dataset.for);
      sel.value = sel.value === b.dataset.v ? '' : b.dataset.v;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      sync();
    };
  });
  sync();
}

/* ==========================================================================
   22. BULLES DE SECTION : Position et Analyse
   ========================================================================== */
var pTab = 'uts';
/* Préparer = un parcours en étapes : une seule étape à l'écran, « Suivant » pour avancer. La situation reste au-dessus, repliable. */
function setPTab(tab, scroll) {
  if (tab === 'go') { setPTab('test'); if (scroll) setTimeout(() => { const z = $('goZone'); if (z) z.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60); return; }
  const sit = tab === 'state', from = pTab; if (sit) tab = 'uts'; /* ta situation est en tête de l'étape Marché */
  pTab = tab; document.body.dataset.pt = tab;
  $('pTabs').querySelectorAll('[data-ptab]').forEach(b => b.classList.toggle('on', b.dataset.ptab === tab));
  $('prepPos').querySelectorAll('.ppanel[data-pp]').forEach(p => p.classList.toggle('cur', p.dataset.pp === tab));
  if (typeof ppStepShown === 'function') ppStepShown('p', from, tab, scroll, sit);
}
function markPTabs() {
  const v = k => $(k).value.trim();
  const ok = {
    state: actAge() <= cfgN('fresh') && pauseLeft() <= 0,
    levels: ['tInstrument', 'tDirection', 'tEntryPlan', 'tStop', 'tLotPlan', 'tRisk'].every(v) && (!!v('tTarget') || isTrailPlan()),
    uts: !!v('tInstrument') && UTS.some(([k]) => utHas(newPUT[k])),
    read: ['tEntryType', 'tAnticip', 'tReason'].every(v) && (v('tEntryType') !== 'Confirmation' || !!v('tConfirm')),
    test: lastFx && !lastFx.full ? fpPass() && (!lastFx.mid || $('tNoMiss').checked) && v('tReason').length >= RAISON_MIN : !!v('tProba') && fpPass() && ['tNoMiss', 'tQuality', 'tPlan'].every(k => $(k).checked) && v('tAccept') === 'yes' && v('tHonest') === 'yes',
    go: !!v('tEntryActual')
  };
  $('pTabs').querySelectorAll('[data-ptab]').forEach(b => b.classList.toggle('done', !!ok[b.dataset.ptab]));
  if (typeof ppSoon === 'function') ppSoon();
}
$('pTabs').onclick = e => { const b = e.target.closest('[data-ptab]'); if (!b) return; if (b.dataset.ptab === pTab) scrollTo({ top: 0, behavior: 'smooth' }); else setPTab(b.dataset.ptab, true); }; /* ni carte ouverte ni clavier à l'arrivée : la page se voit d'abord en entier, d'en haut */
/* ==========================================================================
   BLOCS COMMUNS DE SAISIE (position et analyse)
   1. Scénario en branches : principal / alternative / invalidation (/ condition), stocké en lignes « Libellé : texte »
   2. Règle en R du plan : stop −1R, entrée 0, TP, niveaux fractionnés, sortie
   3. Anneau de progression
   ========================================================================== */
var BR_KIND = { 'scénario principal': 'main', 'mouvement attendu': 'main', 'alternative': 'alt', 'invalidation': 'inv', 'je n’entre que si': 'cond', "je n'entre que si": 'cond' };
var BR_DEF = { main: ['Scénario principal', 'Ce que j’anticipe'], alt: ['Alternative', 'Si ça ne part pas comme prévu'], inv: ['Invalidation', 'Ce qui annule tout (prix, clôture)'], cond: ['Je n’entre que si', 'La condition pour agir'] };
/* texte → branches ; une ligne sans libellé prolonge la branche précédente (le principal par défaut) ;
   une branche que ce formulaire n'affiche pas est gardée telle quelle (extra) : rien n'est perdu */
function brParse(txt, kinds) {
  const b = { main: '', alt: '', inv: '', cond: '', extra: [] };
  let last = 'main';
  String(txt || '').split('\n').forEach(l => {
    const L = l.trim(); if (!L) return;
    const m = L.match(/^([A-Za-zÀ-ÿ’'][^:]{1,48}?)\s*:\s*(.*)$/), k = m && BR_KIND[m[1].trim().toLowerCase()];
    if (k && !kinds.includes(k)) { b.extra.push(L); return; }
    if (k) { last = k; const r = m[2].trim(); if (r) b[k] = b[k] ? b[k] + ' ' + r : r; return; }
    b[last] = b[last] ? b[last] + ' ' + L : L;
  });
  return b;
}
function brCompose(b, kinds, extra) {
  return [...kinds.filter(k => String(b[k] || '').trim()).map(k => `${BR_DEF[k][0]} : ${String(b[k]).replace(/\s*\n\s*/g, ' ').trim()}`), ...(extra || [])].join('\n');
}
function brBox(id) { return document.querySelector(`.brx[data-br="${id}"]`); }
function brMount(id, kinds, ph = {}) {
  const ta = $(id); if (!ta || brBox(id)) return;
  ta.classList.add('hide');
  const box = document.createElement('div');
  box.className = 'brx'; box.dataset.br = id; box._kinds = kinds; box._extra = [];
  box.innerHTML = kinds.map(k => `<div class="brx-r br-${k}"><label>${BR_DEF[k][0]}</label><textarea rows="1" class="br-in" data-k="${k}" enterkeyhint="next" placeholder="${esc(ph[k] || BR_DEF[k][1])}"></textarea></div>`).join('');
  ta.insertAdjacentElement('afterend', box);
  box.addEventListener('input', e => { const i = e.target.closest('.br-in'); if (!i) return; e.stopPropagation(); autoGrow(i); brWrite(id); });
  box.addEventListener('keydown', e => {
    const i = e.target.closest('.br-in'); if (!i || e.key !== 'Enter' || e.shiftKey) return;
    e.preventDefault();
    const ins = [...box.querySelectorAll('.br-in')], nx = ins[ins.indexOf(i) + 1];
    if (nx) { nx.focus({ preventScroll: true }); kbFocus(nx, 'kb'); }
    else box.closest('.fold-b')?.querySelector('[data-foldnext]')?.click();
  });
}
function brWrite(id) {
  const box = brBox(id), b = {};
  box.querySelectorAll('.br-in').forEach(i => { b[i.dataset.k] = i.value; });
  const ta = $(id);
  ta.value = brCompose(b, box._kinds, box._extra);
  ta.dispatchEvent(new Event('input', { bubbles: true }));
}
function brRead(id) {
  const box = brBox(id); if (!box) return;
  const p = brParse($(id).value, box._kinds);
  box._extra = p.extra;
  box.querySelectorAll('.br-in').forEach(i => { if (document.activeElement !== i && i.value !== p[i.dataset.k]) { i.value = p[i.dataset.k] || ''; autoGrow(i); } });
}

/* Règle en R du plan, à l'horizontale : la même lecture que dans la fiche */
/* étiquettes sur deux couloirs : on mesure la largeur de chaque texte pour qu'aucun ne chevauche */
function rulerLanes(list, X, ys, W, txt) {
  const right = ys.map(() => -1e9);
  list.slice().sort((a, b) => X(a) - X(b)).forEach(m => {
    const x = X(m), w = txt(m).length * 7.3 + 4, a = x < 34 ? 'start' : x > W - 34 ? 'end' : 'middle';
    const L = a === 'start' ? x : a === 'end' ? x - w : x - w / 2;
    let i = right.findIndex(r => L >= r + 6), tx = null;
    /* aucun couloir libre : on décale l'étiquette juste après la précédente plutôt que de la superposer */
    if (i < 0) { i = right.indexOf(Math.min(...right)); tx = Math.min(right[i] + 6, W - w); }
    right[i] = (tx ?? L) + w; m.lane = i; m.ly = ys[i]; m.anc = tx === null ? a : 'start'; m.tx = tx;
  });
}
function planRuler(o) {
  const e = o.e, sl = o.sl, dist = Math.abs(e - sl);
  if (!(dist > 0)) return '';
  const dd = o.d || (sl < e ? 1 : -1), R = p => dd * (p - e) / dist, f = o.f || (p => p);
  const M = [{ k: 'sl', r: -1, l: 'Stop', px: sl, c: '#e6535b' }, { k: 'e', r: 0, l: 'Entrée', px: e, c: '#4b9af5' }];
  if (Number.isFinite(o.tp)) M.push({ k: 'tp', r: R(o.tp), l: 'Objectif', px: o.tp, c: '#3bc78b' });
  (o.scale || []).forEach((s, i) => { if (Number.isFinite(s.px)) M.push({ k: 'sc', r: R(s.px), l: '+' + (i + 1), px: s.px, c: '#8fb3e0' }); });
  if (Number.isFinite(o.exit)) M.push({ k: 'x', r: R(o.exit), l: 'Sortie', px: o.exit, c: '#f2c14e' });
  const rs = M.map(m => m.r), lo = Math.min(...rs), hi = Math.max(...rs, 0.5);
  const W = 340, X0 = 24, X1 = W - 24, X = m => X0 + (m.r - lo) / ((hi - lo) || 1) * (X1 - X0);
  const rTxtOf = m => m.k === 'e' ? '0' : rS(m.r);
  const top = M.map(m => ({ ...m })), bot = M.map(m => ({ ...m }));
  rulerLanes(top, X, [24, 11], W, rTxtOf); rulerLanes(bot, X, [58, 73], W, m => m.l + ' ' + f(m.px));
  const Y = 37, H = bot.some(m => m.lane) ? 80 : 66;
  const zone = (a, b, col, op) => `<rect x="${Math.min(a, b).toFixed(1)}" y="${Y - 5}" width="${Math.abs(a - b).toFixed(1)}" height="10" rx="3" fill="${col}" opacity="${op}"/>`;
  const xr = r => X({ r });
  let g = zone(xr(-1), xr(0), '#e6535b', .3) + (Number.isFinite(o.tp) ? zone(xr(0), xr(R(o.tp)), '#3bc78b', .28) : '');
  M.forEach((m, i) => {
    const x = X(m).toFixed(1);
    g += m.k === 'x' ? `<circle cx="${x}" cy="${Y}" r="6" fill="${m.c}" stroke="#0b1626" stroke-width="2.5"/>`
      : `<line x1="${x}" x2="${x}" y1="${Y - 9}" y2="${Y + 9}" stroke="${m.c}" stroke-width="${m.k === 'sc' ? 1.6 : 2.5}"${m.k === 'sc' ? ' stroke-dasharray="3 2"' : ''}/>`;
    const t = top[i], b = bot[i];
    if (t.lane) g += `<line x1="${x}" x2="${x}" y1="${t.ly + 3}" y2="${Y - 10}" stroke="#9dafc5" opacity=".3"/>`;
    if (b.lane) g += `<line x1="${x}" x2="${x}" y1="${Y + 10}" y2="${b.ly - 10}" stroke="${m.c}" opacity=".35"/>`;
    g += `<text x="${t.tx ?? x}" y="${t.ly}" text-anchor="${t.anc}" fill="#a9bad0" font-size="12">${rTxtOf(m)}</text>`;
    g += `<text x="${b.tx ?? x}" y="${b.ly}" text-anchor="${b.anc}" fill="${m.c}" font-size="12" font-weight="600">${esc(m.l)} <tspan fill="#cfdcec" font-weight="500">${esc(f(m.px))}</tspan></text>`;
  });
  return `<svg class="pruler" viewBox="0 0 ${W} ${H}" role="img" aria-label="Plan du trade en R" font-family="system-ui,sans-serif">${g}</svg>`;
}

/* Anneau de progression : n / total, rouge s'il y a une violation */
function ringSvg(n, tot, tone) {
  const p = tot ? n / tot : 0, Rr = 15, C = 2 * Math.PI * Rr;
  return `<svg class="pring ${tone}" viewBox="0 0 38 38" width="38" height="38" aria-hidden="true"><circle cx="19" cy="19" r="${Rr}" class="pr-bg"/><circle cx="19" cy="19" r="${Rr}" class="pr-fg" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 19 19)"/></svg>`;
}
/* va au prochain champ manquant : la bonne section, et le bon champ ouvert */
var GOTO_FIELD = { 'instrument': 'instChips', 'direction': 'tDirection', 'entrée': 'tEntryPlan', 'stop': 'tStop', 'objectif': 'tTarget', 'lot prévu': 'tLotPlan', 'risque max': 'tRisk' };
function prepGoto(label) {
  if (!label) return;
  if (label === 'raison écrite') { setPTab('read', true); toggleFold('tReason', true); return; }
  const sec = label === 'instrument' ? 'uts' : secOf(label);
  setPTab(sec, true);
  if (sec === 'test') { cfGo(cfCardOf(label)); return; }
  const id = GOTO_FIELD[label], el = id && $(id);
  if (el) setTimeout(() => { const tgt = el.classList.contains('hide') ? (el.parentNode.querySelector('.seg') || el.parentNode) : el; tgt.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (tgt.tagName === 'INPUT') tgt.focus({ preventScroll: true }); }, 350);
}
/* ---------- Synthèse et scénario : cartes repliables (titre + aperçu fermé, champ ouvert, « Suivant ») ---------- */
function foldify(ids, req, progId) {
  ids.forEach((id, i) => {
    const ta = $(id), wrap = ta && ta.closest('.full'); if (!wrap || wrap.classList.contains('fold')) return;
    const lab = wrap.querySelector('label');
    wrap.classList.add('fold'); wrap.dataset.fold = id; if (req.includes(id)) wrap.dataset.req = '1'; if (progId) wrap.dataset.prog = progId;
    const h = document.createElement('button'); h.type = 'button'; h.className = 'fold-h'; h.setAttribute('aria-expanded', 'false');
    h.innerHTML = `<span class="fold-st"></span><span class="fold-tx"><span class="fold-l">${lab ? lab.innerHTML : ''}</span><span class="fold-p"></span></span><span class="fold-c">›</span>`;
    if (lab) lab.classList.add('hide');
    const body = document.createElement('div'); body.className = 'fold-b';
    [...wrap.childNodes].filter(n => n !== lab).forEach(n => body.appendChild(n));
    wrap.append(h, body);
    body.insertAdjacentHTML('beforeend', `<div class="fold-nav"><button type="button" class="small-btn" data-foldnext="${id}">✓ C’est noté</button></div>`);
    h.onclick = () => toggleFold(id);
    ta.addEventListener('input', () => refreshFold(wrap));
  });
}
/* « Suivant » n'ouvre que la prochaine question INDISPENSABLE encore vide. S'il n'y en a pas, le bouton ferme la carte et rien d'autre :
   la suite (plus de détails, capture, étape suivante) est à toi de choisir. */
/* UNE seule règle pour la coche d'une carte et pour l'étape (27/12) : avant, une raison de moins de 15 lettres avait sa coche verte ici, et « raison non écrite » en Confrontation.
   Renvoie ce qui manque, en mots, ou '' si la carte est bonne. */
const RAISON_MIN = 15, encore = n => `encore ${n} lettre${n > 1 ? 's' : ''}`;
function foldMiss(w) {
  const id = w.dataset.fold, v = $(id).value.trim(); if (!v) return w.dataset.req ? 'à écrire · indispensable' : '';
  if (id === 'tReason' && v.length < RAISON_MIN) return encore(RAISON_MIN - v.length);
  if (id === 'tConfirm' && $('tEntryType').value === 'Confirmation' && !sigReal(v)) return 'ce n’est pas un signal';
  return '';
}
/* LONGUEUR MINIMALE, dite pendant qu'il écrit : une barre qui se remplit et « Encore 5 lettres ». Partout où l'appli en demande une (data-min), jamais cachée. */
function minShow(el) {
  const n = Number(el.dataset.min), v = el.value.trim().length, f = el.closest('.fold-b'), nav = f && f.querySelector('.fold-nav'); let m = nav ? nav.querySelector('.lg-min') : el.nextElementSibling; if (m && !m.classList.contains('lg-min')) m = null;
  if (!m) { m = document.createElement('div'); m.className = 'lg-min'; m.setAttribute('role', 'status'); m.innerHTML = '<i><u></u></i><span></span>'; if (nav) nav.prepend(m); else el.after(m); }
  const ok = v >= n; m.classList.toggle('ok', ok); m.querySelector('u').style.width = Math.min(100, Math.round(100 * v / n)) + '%'; const t = ok ? 'C’est bon' : v ? encore(n - v).replace(/^e/, 'E') : `${n} lettres au moins`; if (m.lastElementChild.textContent !== t) m.lastElementChild.textContent = t;
}
['input', 'focusin'].forEach(k => document.addEventListener(k, e => { if (e.target.matches && e.target.matches('textarea[data-min]')) minShow(e.target); }, true));
function foldNextOf(w) {
  const L = [...w.parentElement.querySelectorAll('.fold')], i = L.indexOf(w);
  return L.slice(i + 1).find(x => x.dataset.req && !x.classList.contains('hide') && !x.closest('details:not([open])') && foldMiss(x)) || null;
}
function toggleFold(id, force) {
  const w = document.querySelector(`[data-fold="${id}"]`); if (!w) return;
  const open = force ?? !w.classList.contains('open');
  w.parentElement.querySelectorAll('.fold.open').forEach(x => { if (x !== w) { x.classList.remove('open'); x.querySelector('.fold-h').setAttribute('aria-expanded', 'false'); refreshFold(x); } });
  if (open && id === 'tAnticip' && egOpen()) return; /* le scénario s'écrit face au graphique (74) */
  w.classList.toggle('open', open); w.querySelector('.fold-h').setAttribute('aria-expanded', String(open));
  refreshFold(w);
  if (open) { const bi = [...w.querySelectorAll('.br-in')], ta = bi.find(i => !i.value.trim()) || bi[0] || $(id); autoGrow(ta); ta.focus({ preventScroll: true }); kbFocus(ta, 'kb'); }
}
function refreshFold(w) {
  brRead(w.dataset.fold);
  const v = $(w.dataset.fold).value.trim(), open = w.classList.contains('open'), miss = foldMiss(w), cut = v.replace(/\s+/g, ' ').slice(0, 80) + (v.length > 80 ? '…' : '');
  w.classList.toggle('filled', !!v && !miss); w.classList.toggle('court', !!v && !!miss);
  w.querySelector('.fold-st').textContent = miss ? '!' : v ? '✓' : '+';
  { const nb = w.querySelector('[data-foldnext]'), nt = open && foldNextOf(w) ? 'Suivant ›' : '✓ C’est noté'; if (nb && nb.textContent !== nt) nb.textContent = nt; }
  w.querySelector('.fold-p').textContent = open ? '' : v ? (miss ? `${cut} · ${miss}` : cut) : miss || 'facultatif'; if (open) { const ta = $(w.dataset.fold); if (ta.dataset.min) minShow(ta); }
  if (w.dataset.prog) {
    const all = [...document.querySelectorAll(`.fold[data-req][data-prog="${w.dataset.prog}"]`)].filter(x => !x.classList.contains('hide')), n = all.filter(x => x.classList.contains('filled')).length, el = $(w.dataset.prog);
    if (el) { el.textContent = `${n}/${all.length}`; el.className = 'fold-prog' + (n === all.length ? ' ok' : ''); }
  }
}
function refreshFolds() {
  /* le signal ne se demande que si tu entres « après un signal » ; sur un niveau, il n'y en a pas */
  const sw = $('tConfirm').closest('.fold'), cf = $('tEntryType').value === 'Confirmation';
  if (sw) { if (cf) sw.dataset.req = '1'; else delete sw.dataset.req; sw.classList.toggle('hide', !cf && !sigReal($('tConfirm').value)); }
  $('pMore')?.classList.toggle('hide', !$('tExecution').value.trim() && !$('tManagement').value.trim());
  document.querySelectorAll('.fold').forEach(refreshFold); }
/* réponse validée, plus rien d'indispensable après elle : elle remonte tout en haut, sous les étapes, et la suite de la page prend l'écran (27/12, sa demande).
   Refait quand le clavier a fini de se fermer, sauf s'il a déjà repris la main. */
function foldAfter(w) {
  const t0 = Date.now(), go = () => { if (!w.offsetParent || kbTouch > t0 + 60 || w.parentElement.querySelector('.fold.open')) return; const d = w.getBoundingClientRect().top - kbTop() - 10; if (d > 4) scrollTo({ top: scrollY + d, behavior: 'smooth' }); };
  requestAnimationFrame(go); [260, 520].forEach(ms => setTimeout(go, ms));
}
document.addEventListener('click', e => {
  const n = e.target.closest('[data-foldnext]'); if (!n) return;
  const w = n.closest('.fold'), nx = foldNextOf(w);
  if (nx) { toggleFold(nx.dataset.fold, true); return; }
  if (document.activeElement && w.contains(document.activeElement)) document.activeElement.blur(); /* le clavier se range avec la carte */
  toggleFold(w.dataset.fold, false); try { navigator.vibrate?.(8); } catch (er) { }
  foldAfter(w);
});
foldify(['tContext', 'tAnticip', 'tReason', 'tConfirm', 'tExecution', 'tManagement'], ['tAnticip', 'tReason'], 'tFoldProg');
/* ---------- le parcours en étapes ---------- */
var P_STEPS = [['uts', '🔭', 'Marché'], ['read', '🧠', 'Scénario'], ['levels', '🎯', 'Trade'], ['test', '🪞', 'Confrontation']]; /* le déclenchement est à la fin de la confrontation : une seule étape pour décider */
function stepperInit(root, attr, tabsId, tabAttr, steps, setFn) {
  root.classList.add('stepper');
  const tb = $(tabsId);
  tb.querySelectorAll(`[data-${tabAttr}]`).forEach(b => { const i = steps.findIndex(x => x[0] === b.dataset[tabAttr]); if (i < 0) b.classList.add('hide'); else b.innerHTML = `<span class="stn">${i + 1}</span>${steps[i][1]} ${steps[i][2]}`; });
  steps.forEach(([k], i) => {
    const p = root.querySelector(`[data-${attr}="${k}"]`); if (!p || p.querySelector(':scope > .pstep-nav')) return;
    const prev = steps[i - 1], next = steps[i + 1];
    p.insertAdjacentHTML('beforeend', `<div class="pstep-nav">${prev ? `<button type="button" class="ghost pstep-prev" data-stepgo="${prev[0]}">← ${prev[2]}</button>` : '<span></span>'}${next ? `<button type="button" class="pstep-next" data-stepgo="${next[0]}">Suivant · ${next[1]} ${next[2]} →</button>` : ''}</div>`);
  });
  root.addEventListener('click', e => { const b = e.target.closest('[data-stepgo]'); if (b) { e.preventDefault(); setFn(b.dataset.stepgo, true); } });
}
(() => {
  const root = $('prepPos');
  const sp = root.querySelector('[data-pp="state"]');
  if (sp && !$('pSitBox')) {
    const det = document.createElement('details'); det.id = 'pSitBox'; det.className = 'psit';
    const sum = document.createElement('summary'); sum.id = 'pSitSum'; sum.textContent = '🧭 Ta situation'; det.open = false;
    det.appendChild(sum);
    [...sp.childNodes].filter(n => !(n.matches && n.matches('h3.sec-title'))).forEach(n => det.appendChild(n));
    sp.querySelector('h3.sec-title')?.remove(); sp.appendChild(det); sp.classList.add('psit-wrap');
    det.querySelector(':scope > p.hint')?.remove();
  }
  const rf = $('riskFrame'), lv = root.querySelector('[data-pp="levels"] .grid'); if (rf && lv) { lv.prepend(rf); rf.style.marginTop = '0'; rf.classList.add('full'); }
  const rd = root.querySelector('[data-pp="read"] .grid'), more = document.createElement('details');
  /* « moment d'entrée » et « gestion » : le ticket (au marché, à un prix, sur ligne) et la sortie choisie le disent déjà. Ces deux champs ne s'affichent plus que s'ils contiennent un ancien texte. */
  more.id = 'pMore'; more.className = 'full pmore hide'; more.innerHTML = '<summary>📄 Anciennes notes <span class="hint">· moment d’entrée, gestion</span></summary>';
  ['tExecution', 'tManagement'].forEach(id => { const w = $(id)?.closest('.fold'); if (w) more.appendChild(w); });
  const capl = rd && rd.querySelector('.scn-d'); if (rd && capl) { const cx = $('tContext')?.closest('.fold'); if (cx) rd.insertBefore(cx, capl); rd.insertBefore(more, capl); }
  /* déclenchement : rangé à la fin de la confrontation */
  const gp = root.querySelector('[data-pp="go"]'), tp = root.querySelector('[data-pp="test"]');
  if (gp && tp) { const z = document.createElement('div'); z.id = 'goZone'; gp.querySelector('h3.sec-title')?.remove(); [...gp.childNodes].forEach(n => z.appendChild(n)); tp.appendChild(z); gp.remove(); }
  stepperInit(root, 'pp', 'pTabs', 'ptab', P_STEPS, setPTab);
})();
function pSitSync() { /* la situation n'occupe de place que si elle a quelque chose à dire */
  const box = $('pSitBox'); if (!box) return; box.open = true;
  const say = ['pStateCard', 'pauseSas', 'relDetailP'].some(id => $(id) && $(id).innerHTML.trim());
  box.closest('.psit-wrap')?.classList.toggle('hide', !say);
}
brMount('tAnticip', ['main', 'alt', 'inv'], { main: 'Ex. Rebond sur 43 700 puis retour vers 44 000.', alt: 'Ex. Cassure de 43 700 : retour vers 43 400.', inv: 'Ex. Clôture H1 sous 43 650.' });
['input', 'change'].forEach(ev => {
  $('prepPos').addEventListener(ev, () => setTimeout(markPTabs, ev === 'change' ? 400 : 0));
});
/* « setPTab('state'); » : appel de démarrage, déplacé dans 99-demarrage.js */
function scrollToPanel(el, bar) {
  if (!el || !bar) return;
  const stack = (parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight + 10;
  window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - stack, behavior: 'smooth' });
}
function centerTab(bar) {
  const b = bar.querySelector('.on');
  if (b) bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
}
function spyPanels(sel, attr, bar, battr) {
  const ps = [...document.querySelectorAll(sel)];
  if (!ps.length) return;
  let cur = ps[0];
  const lim = (parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight + 24;
  ps.forEach(p => { if (p.getBoundingClientRect().top <= lim) cur = p; });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = ps[ps.length - 1];
  bar.querySelectorAll('[data-' + battr + ']').forEach(b => b.classList.toggle('on', b.dataset[battr] === cur.dataset[attr]));
  if (bar._cur !== cur) { bar._cur = cur; centerTab(bar); }
}
let spyBusy = false;
addEventListener('scroll', () => {
  if (spyBusy) return;
  spyBusy = true;
  requestAnimationFrame(() => {
    spyBusy = false;
    if ($('home').classList.contains('active')) return;
    if ($('evolution').classList.contains('active')) return; /* onglets réels : pas de suivi au défilement */
    if ($('journal').classList.contains('active') && !$('tDetail').classList.contains('hide')) { if ($('tDetail').classList.contains('m-read')) { if ($('rTabs')) spyPanels('#tDetail .rsec', 'r', $('rTabs'), 'r'); } return; }
    if ($('journal').classList.contains('active')) return;
    if (!$('prepare').classList.contains('active')) return; /* Préparer : étapes une à une, pas de suivi au défilement */
  });
}, { passive: true });

/* ==========================================================================
   23. LISTES : filtres en bulles
   ========================================================================== */
const toggleFilter = (inputId, chipVal, render) => {
  const el = $(inputId);
  el.value = el.value.trim().toUpperCase() === chipVal.toUpperCase() ? '' : chipVal;
  render();
  syncSeg();
};
$('aListInstChips').onclick = e => { const b = e.target.closest('[data-v]'); if (b) toggleFilter('aSearch', b.dataset.v, renderAnalyses); };

/* ==========================================================================
   25. ÉVOLUTION ET JOURNAL : bulles de saut
   ========================================================================== */
