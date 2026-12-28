/* ==========================================================================
   FLUIDITÉ DE SAISIE : la question en cours bien placée, ce que tu écris jamais sous le clavier
   - « Suivant » (clavier ou carte) : la question suivante se pose juste au-dessus du clavier, bouton « Suivant » compris
   - toucher un champ : déplacement minimal, seulement si le clavier le cache
   - en écrivant : le bloc grandit vers le haut, son bas (curseur, boutons) reste au ras du clavier
   ========================================================================== */
const KB_STICKY = 'header, #sessionBar, #pTabs, #eTabs, #tTabs, #aTabs, #rTabs, .ut-strip-wrap';
/* « question » = le bloc qui donne son sens au champ ; un groupe (les trois prix) reste immobile quand on passe d'un champ à l'autre */
const KB_Q = ['.fold', '.cfq', '.pxgrid', '.rcard', '#cfExc', '#scaleRows', '.utblock', '.chk-big', '.full', '.duo > div', '.grid > div'];
const kbQ = el => { for (const s of KB_Q) { const c = el.closest(s); if (c) return c; } return el; };
let kbEl = null, kbMode = 'min', kbAt = 0, kbTouch = 0, kbTouchEl = null, kbTimers = [];
function kbTop() {
  let b = 0;
  document.querySelectorAll(KB_STICKY).forEach(el => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || (cs.position !== 'sticky' && cs.position !== 'fixed')) return;
    const r = el.getBoundingClientRect(), st = parseFloat(cs.top);
    if (r.height <= 0 || r.bottom <= 0 || r.top > innerHeight / 2) return;
    if (cs.position === 'sticky' && Number.isFinite(st) && r.top > st + 2) return; /* pas encore collée : elle défile avec la page */
    b = Math.max(b, r.bottom);
  });
  return b;
}
function kbArea() {
  const vv = window.visualViewport, t = vv ? vv.offsetTop : 0, h = vv ? vv.height : innerHeight;
  return { top: Math.max(t, kbTop()) + 8, bottom: t + h - 14 };
}
const kbIsField = el => !!el && el.matches && el.matches(TYPING_SEL) && el.type !== 'hidden' && !el.closest('.ie,.ask,.lb,.cv-le');
/* bas de la ligne du curseur (approximation sans recopie du texte) ; champ d'une ligne : son bas */
function kbCaretBottom(el) {
  const r = el.getBoundingClientRect();
  if (el.tagName !== 'TEXTAREA') return r.bottom;
  const v = el.value, pos = el.selectionEnd ?? v.length;
  const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize) || 16, lh = parseFloat(cs.lineHeight) || fs * 1.4;
  const cpl = Math.max(8, Math.floor((el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0)) / (fs * 0.52)));
  if (pos >= v.length - 1 && (v.length > cpl * .7 || v.includes('\n'))) return r.bottom; /* à la fin : le bas du champ, sauf une ligne seule dans un champ plus haut qu'elle */
  const lines = v.slice(0, pos).split('\n').reduce((a, p) => a + Math.max(1, Math.ceil(p.length / cpl)), 0);
  return Math.min(r.bottom, r.top + (parseFloat(cs.paddingTop) || 0) + lines * lh + 6);
}
/* Règle unique : ce que tu remplis se place JUSTE AU-DESSUS DU CLAVIER (bas du bloc, boutons « Suivant » compris),
   là où sont déjà tes yeux et tes pouces. Jamais en haut de l'écran.
   mode 'kb'  : « Suivant », carte ou note ouverte → le bloc vient au niveau du clavier (déjà proche : on ne bouge pas)
   mode 'min' : toucher un champ visible → on ne bouge que s'il est caché par le clavier */
const KB_NEAR = 150; /* « au niveau du clavier ou pas loin » : bas du bloc à moins de 150 px du clavier */
function kbPlace(smooth) {
  const el = kbEl;
  if (!el || !el.isConnected || document.activeElement !== el || !el.offsetParent) return;
  const a = kbArea(), q = kbQ(el).getBoundingClientRect(), f = el.getBoundingClientRect(), cb = kbCaretBottom(el);
  const visible = q.bottom <= a.bottom && f.top >= a.top;
  let d = q.bottom - a.bottom;                                  /* bas du bloc posé sur le clavier */
  if (kbMode === 'min' && visible) d = 0;
  if (kbMode === 'kb' && visible && q.bottom >= a.bottom - KB_NEAR) d = 0;
  if (cb - d > a.bottom) d = cb - a.bottom;                     /* le curseur jamais sous le clavier */
  if (cb - d < a.top + 32) d = cb - a.top - 32;                 /* ni sous les barres du haut (bloc plus haut que l'écran) */
  if (el.tagName === 'INPUT' && f.top - d < a.top) d = f.top - a.top;
  if (Math.abs(d) < 4) return;
  scrollTo({ top: Math.max(0, scrollY + d), behavior: smooth ? 'smooth' : 'auto' });
}
/* place le champ maintenant, puis de nouveau quand le clavier a fini de s'ouvrir */
function kbFocus(el, mode) {
  kbEl = el; kbMode = mode; kbAt = Date.now();
  kbTimers.forEach(clearTimeout);
  requestAnimationFrame(() => kbPlace(true));
  kbTimers = [220, 450].map(ms => setTimeout(() => kbPlace(true), ms));
}
document.addEventListener('touchstart', e => { kbTouch = Date.now(); kbTouchEl = e.target; }, { passive: true, capture: true });
document.addEventListener('mousedown', e => { kbTouch = Date.now(); kbTouchEl = e.target; }, true);
document.addEventListener('focusin', e => {
  const el = e.target;
  if (!kbIsField(el)) return;
  kbHint(el);
  if (kbEl === el && Date.now() - kbAt < 150) return; /* déjà placé par « Suivant » */
  /* toucher le champ lui-même : déplacement minimal ; un bouton qui ouvre une note, ou la touche « suivant » du clavier : le bloc vient au niveau du clavier */
  const direct = Date.now() - kbTouch < 700 && kbTouchEl && (kbTouchEl === el || el.contains(kbTouchEl));
  kbFocus(el, direct ? 'min' : 'kb');
});
/* le clavier s'ouvre ou change de hauteur : on replace le champ en cours */
if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (kbEl && document.activeElement === kbEl) requestAnimationFrame(() => kbPlace(false)); });
/* en écrivant : un message ou un calcul qui change de hauteur au-dessus du champ ne le déplace plus.
   Position notée avant tous les traitements de la frappe (capture), compensée après eux. */
let kbPre = null;
/* tout part de la capture : le scénario arrête la frappe en route, et « Suivant » restait sous le clavier (27/12). */
let kbWrote = 0;
document.addEventListener('input', e => {
  const el = e.target; if (!kbIsField(el) || document.activeElement !== el) return;
  if (!kbPre || kbPre.el !== el) kbPre = { el, top: el.getBoundingClientRect().top };
  kbWrote = Date.now();
  requestAnimationFrame(() => {
    const k = kbPre; kbPre = null; if (!k || k.el !== el || document.activeElement !== el) return;
    const d = el.getBoundingClientRect().top - k.top; if (Math.abs(d) > 1) scrollTo(0, Math.max(0, scrollY + d));
    if (el.tagName === 'TEXTAREA') kbKeep(el);
  });
}, true);
function kbKeep(el) { kbEl = el; const m = kbMode; kbMode = 'min'; kbPlace(false); kbMode = m; }
/* un message calculé juste après la frappe change encore la hauteur : replacé aussi, jamais sous son doigt ni quand il a fini d'écrire */
if (window.ResizeObserver) new ResizeObserver(() => { const el = document.activeElement; if (Date.now() - kbWrote < 1500 && kbWrote > kbTouch && kbIsField(el) && el.tagName === 'TEXTAREA') requestAnimationFrame(() => { if (document.activeElement === el) kbKeep(el); }); }).observe(document.body);
/* champ suivant dans le même formulaire : visible, ou rangé dans une carte repliée (elle s'ouvre) */
function kbScope(el) { for (const s of ['#tDetail', '#aDetail', '#prepPos', '.card', '.page']) { const c = el.closest(s); if (c) return c; } return document.body; }
function kbUsable(x) {
  if (!kbIsField(x) || x.disabled || x.readOnly || x.closest('.hide')) return false;
  if (x.closest('details:not([open])')) return false; /* rangé dans « Plus de détails » fermé : on n'y envoie pas */
  if (x.offsetParent) return true;
  const f = x.closest('.fold'); return !!f && !!f.offsetParent; /* dans une carte repliée mais visible */
}
function kbNext(el) {
  const tr = typeof flKey === 'function' ? flKey(el) : undefined; if (tr !== undefined) return tr; /* les prix ont leur ordre (77-suite.js) */
  const all = [...kbScope(el).querySelectorAll('input, textarea')], i = all.indexOf(el);
  /* lignes de prix : on enchaîne les prix (TP → entrée → stop) ; le montant en $ est une autre façon de saisir, pas une étape */
  const usd = x => !!x.closest('.pxrow .pxusd'), fromUsd = usd(el);
  return i < 0 ? null : all.slice(i + 1).find(x => kbUsable(x) && (fromUsd || !usd(x))) || null;
}
function kbGo(nx) {
  const f = nx.closest('.fold');
  if (f && !f.classList.contains('open') && f.dataset.fold) { toggleFold(f.dataset.fold, true); return; }
  nx.focus({ preventScroll: true });
  if (nx.select && nx.tagName === 'INPUT' && nx.value && !/date|time/.test(nx.type)) try { nx.select(); } catch (er) { }
  kbFocus(nx, 'kb');
}
/* touche Entrée / Suivant d'un champ d'une ligne : question suivante ; sur le dernier champ, le clavier se ferme */
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || e.defaultPrevented) return;
  const el = e.target;
  if (!kbIsField(el) || el.tagName !== 'INPUT') return;
  e.preventDefault();
  const nx = kbNext(el);
  if (nx) kbGo(nx); else el.blur();
});
/* même touche dans TOUTES les questions à texte (27/12, sa demande : « comme dans scénario, pas un retour à la ligne ») :
   une carte → son « Suivant » ; « Imagine : ce trade a mal fini » → son « Suivant » ; sinon le champ d'après ; le dernier ferme le clavier.
   Restent libres, avec retour à la ligne : ce qu'il écrit à côté d'une photo et la note libre du bilan. Maj + Entrée = une ligne de plus partout. */
const KB_FREE = '.annot, #cNote, #tNotes, #ntTxt';
const kbQst = el => kbIsField(el) && el.tagName === 'TEXTAREA' && !el.matches(KB_FREE + ', .br-in');
function kbBtn(el) { const f = el.closest('.fold'), b = f ? f.querySelector('[data-foldnext]') : el.id === 'tPremortem' ? $('cfLossNext') : el.id === 'tExcWhy' && el.value.trim().length >= RAISON_MIN ? $('cfExcGo') : null; return b && b.offsetParent ? b : null; }
function kbAfter(el) { const nx = kbNext(el); return nx && nx.tagName === 'TEXTAREA' && kbScope(nx) === kbScope(el) ? nx : null; } /* un texte mène à un texte : jamais projeté sur un prix plus loin */
function kbHint(el) {
  if (el.tagName === 'INPUT') { el.enterKeyHint = kbNext(el) ? 'next' : 'done'; return; }
  if (!kbQst(el)) return; const f = el.closest('.fold'); el.enterKeyHint = (f ? foldNextOf(f) : kbBtn(el) || kbAfter(el)) ? 'next' : 'done';
}
function kbEnter(el) { const b = kbBtn(el); if (b) { b.click(); return; } const nx = el.closest('.fold') ? null : kbAfter(el); if (nx) kbGo(nx); else el.blur(); }
let kbEnt = 0;
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.defaultPrevented || !kbQst(e.target)) return; kbEnt = Date.now(); if (e.shiftKey) return; e.preventDefault(); if (!e.repeat) kbEnter(e.target); });
/* certains claviers n'envoient pas la touche, seulement le retour à la ligne */
document.addEventListener('beforeinput', e => { if (!/^insert(LineBreak|Paragraph)$/.test(e.inputType) || !kbQst(e.target) || Date.now() - kbEnt < 60) return; e.preventDefault(); kbEnter(e.target); });
document.addEventListener('touchstart', e => { if (kbIsField(e.target)) kbHint(e.target); }, { passive: true, capture: true }); /* avant que le clavier s'ouvre : il lit la touche à ce moment-là */
