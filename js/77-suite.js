/* ==========================================================================
   LA SUITE VIENT À LUI (28/12, sa demande : « que je ne perde pas de temps à cliquer, à remonter »)
   Après une réponse, ce qui suit est à l'écran, touchable, sans défiler. Une seule règle partout :
   · déjà visible = RIEN ne bouge ;
   · caché = le plus petit mouvement qui le montre en entier (s'il est plus haut que l'écran : son début) ;
   · on n'avance que vers ce qui manque APRÈS ce qu'il vient de toucher, jamais en arrière ;
   · il a retouché l'écran entre-temps = on ne touche plus à la page.
   À l'arrivée sur une étape, la page reste en haut (sa règle du 27/12) : ceci ne vaut qu'après une réponse.
   ========================================================================== */
function flSee(a, b) {
  const el = typeof a === 'string' ? [...document.querySelectorAll(a)].find(x => x.offsetParent) : a, fin = b || el; if (!el || !el.offsetParent) return;
  const top = revealTop() + 10, bot = bottomObstacle() - 14, r = el.getBoundingClientRect().top, z = fin.getBoundingClientRect().bottom;
  const y = r < top ? r - top : z > bot ? Math.min(z - bot, r - top) : 0; if (Math.abs(y) > 4) scrollTo({ top: Math.max(0, scrollY + y), behavior: 'smooth' });
}
/* maintenant, puis une fois la barre du bas et le clavier en place ; rien s'il a repris la main */
function flAfter(run, ms = 70, again = 420) { const t0 = Date.now(), go = () => { if (kbTouch <= t0) run(); }; setTimeout(go, ms); if (again) setTimeout(go, again); }

/* ---------- étape Trade : ce qui manque ensuite, d'un seul tenant ---------- */
const FL_TR = [
  ['dir', () => !cfV('tDirection'), '.seg[data-for=tDirection]'],
  ['px', () => !cfV('tEntryPlan') || !cfV('tStop'), '#tPxGrid'],
  ['tp', () => !isTrailPlan() && !cfV('tTarget'), '[data-rrctx=pos]'],
  ['mode', () => !cfV('tMode'), '.pp-mode'],
  ['risk', () => !cfV('tRisk') || !cfV('tLotPlan'), '.rcard']
];
function flTrade(k) {
  if (curPage !== 'prepare' || pTab !== 'levels' || cfV('tKind') === 'wait') return;
  const L = FL_TR.slice(FL_TR.findIndex(x => x[0] === k) + 1), i = L.findIndex(x => x[1]()); if (i < 0) return;
  let j = i; while (j + 1 < L.length && L[j + 1][1]()) j++;
  const E = L.slice(i, j + 1).map(x => $('prepPos').querySelector(x[2])).filter(x => x && x.offsetParent); if (!E.length) return;
  const h = bottomObstacle() - revealTop() - 24; let z = E.length - 1; while (z > 0 && E[z].getBoundingClientRect().bottom - E[0].getBoundingClientRect().top > h) z--;
  flSee(E[0], E[z]);
}
$('prepPos').addEventListener('click', e => {
  const b = e.target.closest('button'), s = b && b.closest('.seg[data-for],[data-rrctx=pos]'); if (!s || pTab !== 'levels') return;
  const k = s.dataset.rrctx ? 'tp' : { tDirection: 'dir', tExitMode: 'dir', tMode: 'mode' }[s.dataset.for]; if (k && (k === 'tp' ? cfV('tTarget') : s.dataset.for === 'tExitMode' || cfV(s.dataset.for))) flAfter(() => flTrade(k));
});
/* touche « suivant » du clavier dans les prix : l'entrée puis le stop ; ensuite seulement ce qui est VIDE. Un objectif vide se choisit au doigt (1 R, 2 R…) : le clavier se ferme.
   undefined = pas concerné, null = plus rien à écrire */
function flKey(el) {
  if (!['tTarget', 'tEntryPlan', 'tStop', 'tRisk', 'tLotPlan'].includes(el.id) || !notExecuted()) return undefined;
  const ok = id => kbUsable($(id)) ? $(id) : null, vide = L => L.map(ok).find(x => x && x !== el && !x.value.trim()) || null;
  if (el.id === 'tEntryPlan') return ok('tStop');
  return vide(['tEntryPlan', 'tStop']) || (!isTrailPlan() && !cfV('tTarget') ? null : vide(['tRisk', 'tLotPlan']));
}
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.id && flKey(e.target) === null) flAfter(() => flTrade('dir'), 380, 760); }, true);

/* ---------- Marché : l'instrument choisi, les six UT à l'écran ---------- */
$('instChips').addEventListener('click', e => { if (e.target.closest('[data-v]') && curPage === 'prepare' && pTab === 'uts' && !UTS.some(([k]) => (newPUT[k] || {}).trend)) flAfter(() => luSix(true)); });

/* ---------- Accueil et plan du jour : ce qui vient de s'ouvrir, en entier ---------- */
document.addEventListener('click', e => {
  const q = s => e.target.closest(s); let b;
  if ((b = q('[data-hm-lane]'))) { const el = $('lane-' + b.dataset.hmLane); flAfter(() => { if (el && el.classList.contains('open')) flSee('#' + el.id); }, 90, 0); }
  else if (q('[data-hm-act=state]')) flAfter(() => flSee('.hs'), 70, 0);
  else if ((b = q('[data-pl-n]'))) flAfter(() => flSee('.pl [data-pl-s=o]'), 70, 0);
  else if (q('[data-rclear],[data-rdone],[data-rpass]') && curPage === 'home') flAfter(() => scrollTo({ top: 0, behavior: 'smooth' }), 90, 0); /* état dit : l'anneau, qui vient de changer */
  else if ((b = q('[data-pa-ans]')) && /\|ok$/.test(b.dataset.paAns) && pTab === 'uts' && UTS.filter(([k]) => (newPUT[k] || {}).trend).length < 4) flAfter(() => luSix(true)); /* « toujours vraie » : ce qui reste à lire */
});

/* ---------- Confrontation : « Franchement ? » répondu et plus rien à remplir = le verdict entier ---------- */
$('cfHonest').addEventListener('click', e => { if (e.target.closest('button')) setTimeout(() => { if (cfV('tHonest') === 'yes' && !cfRes.or.length && !cfRes.rd.length) cfEnd(); }, 60); });

/* la hauteur des barres du bas, pour ce qui doit rester collé juste au-dessus (« C'est bien ça ») */
{ const f = () => { const b = $('prepareStickyBar'); if (b.offsetHeight) document.documentElement.style.setProperty('--barb', Math.round(innerHeight - b.getBoundingClientRect().top) + 'px'); };
  if (window.ResizeObserver) new ResizeObserver(f).observe($('prepareStickyBar')); addEventListener('resize', () => requestAnimationFrame(f)); }

/* un message vert d'avant ne couvre pas l'écran où il vient d'arriver ; une alerte, ou « Annuler », reste */
function flToasts() { $('toastBox').querySelectorAll('.toast:not(.err)').forEach(x => { if (!x.querySelector('.t-act') && Date.now() - (x._at || 0) > 600) x.remove(); }); }

/* ---------- ordinateur : Échap ferme ce qui est ouvert, du dessus vers le dessous (comme ✕, rien n'est envoyé ni perdu) ---------- */
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('.ie,.lb,.ask,.sitg,.cv-le')) return;
  const a = document.activeElement; if (a && a.matches && a.matches(TYPING_SEL)) { a.blur(); return; }
  if (EG.on) history.back(); else if (OR.sheet) ordClose(); else if (CV.on && !CV.tool) chartClose();
});
