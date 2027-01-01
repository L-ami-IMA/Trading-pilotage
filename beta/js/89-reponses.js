/* ==========================================================================
   Réponses pas enregistrées (01/01). Une fiche à moitié remplie, quittée par « ‹ », « Liste » ou le retour du téléphone, perdait tout sans rien dire.
   Gardées à part (`localStorage`, par fiche), remises dans les cases à la réouverture ; la fiche, elle, ne change que par « Enregistrer ».
   Un champ n'est rendu que si la fiche dit encore ce qu'elle disait quand il a écrit : une clôture importée entre-temps n'est jamais écrasée.
   ========================================================================== */
var FD = { id: '', base: null, on: false, back: false };
const FD_K = 'tp-reponses' + (IS_BETA ? '-beta' : ''), FD_MS = 30 * 864e5;
function fdAll() { try { return JSON.parse(localStorage.getItem(FD_K) || '{}') || {}; } catch { return {}; } }
function fdPut(o) { try { const n = Date.now(), L = Object.entries(o).filter(([, x]) => n - x.at < FD_MS).sort((a, b) => b[1].at - a[1].at).slice(0, 20); if (L.length) localStorage.setItem(FD_K, JSON.stringify(Object.fromEntries(L))); else localStorage.removeItem(FD_K); } catch { } }
/* tout ce qui se remplit dans la fiche ouverte : cases et menus, mots cochés, questions de sortie */
function fdVals() {
  const d = $('tDetail'), o = {}; d.querySelectorAll('.tpanel :is(input,select,textarea)[id]').forEach(el => { if (!el.readOnly && !['file', 'button'].includes(el.type)) o['#' + el.id] = el.type === 'checkbox' ? String(el.checked) : el.value; });
  [['cSelf', 'self'], ['cSelfG', 'selfg']].forEach(([i, k]) => { if ($(i)) o['@' + i] = [...$(i).querySelectorAll('.on')].map(b => b.dataset[k]).sort().join('|'); });
  Object.entries((EMS.c && EMS.c.st) || {}).forEach(([k, v]) => { if (v === null || typeof v !== 'object') o['=' + k] = String(v ?? ''); });
  return o;
}
/* on quitte la fiche (ou elle va être redessinée) : ce qui a changé depuis l'ouverture est mis de côté. Rend true s'il y avait quelque chose. */
function fdKeep(say) {
  if (!FD.on || !FD.base || !$('tDetail').querySelector('.tpanel')) return false;
  const v = fdVals(), ch = {}; Object.keys(v).forEach(k => { const b = FD.base[k] ?? ''; if (v[k] !== b) ch[k] = [b, v[k]]; });
  FD.on = false; const A = fdAll(); if (Object.keys(ch).length) A[FD.id] = { at: Date.now(), ch }; else delete A[FD.id]; fdPut(A);
  if (say && Object.keys(ch).length) setTimeout(() => toast('Pas enregistré. Tes réponses t’attendent dans la fiche.'), 120);
  return Object.keys(ch).length > 0;
}
function fdDrop(id) { if (FD.id === id) { FD.on = false; FD.back = false; } const A = fdAll(); if (A[id]) { delete A[id]; fdPut(A); } }
/* la fiche vient d'être dessinée : ce qu'il avait répondu revient */
function fdOpen(t) {
  FD.id = t.id; FD.base = fdVals(); FD.on = false; FD.back = false; const S = fdAll()[t.id]; if (!S) return;
  const L = Object.entries(S.ch).filter(([k, [b, n]]) => (k in FD.base || k[0] === '=') && (FD.base[k] ?? '') === b && n !== b); if (!L.length) { fdDrop(t.id); return; }
  const ev = [], em = {}; L.forEach(([k, [, n]]) => {
    const i = k.slice(1); if (k[0] === '=') { em[i] = n; return; }
    if (k[0] === '@') { const w = n ? n.split('|') : []; $(i).querySelectorAll('[data-self],[data-selfg]').forEach(b => b.classList.toggle('on', w.includes(b.dataset.self || b.dataset.selfg))); return; }
    const el = $(i); if (el.type === 'checkbox') el.checked = n === 'true'; else el.value = n; ev.push(el);
  });
  if (Object.keys(em).length && EMS.c) emMount('c', { ...EMS.c.st, ...em }, EMS.c.ctx, emFacts(t));
  $('tDetail').querySelectorAll('.seg[data-for]').forEach(g => { const s = $(g.dataset.for); if (s) [...g.children].forEach(b => b.classList.toggle('on', s.value === b.dataset.v)); });
  ev.forEach(el => el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })));
  L.forEach(([k, [, n]]) => { if (k[0] === '#' && $(k.slice(1)).type !== 'checkbox') $(k.slice(1)).value = n; }); /* un calcul ne remplace pas ce qu'il avait écrit */
  FD.on = false; FD.back = true;
}
function fdSay() { if (!FD.back) return; FD.back = false; toast('Tes réponses sont revenues. Il reste à enregistrer.'); }
{ const d = $('tDetail'), hit = e => { if (d.classList.contains('m-edit') && d.dataset.tid === FD.id && e.target.closest('.tpanel') && (e.type === 'input' || e.target.closest('.seg button,.eseg button,.chip,.pgrid button,[data-emset],[data-cexit]'))) FD.on = true; };
  d.addEventListener('input', hit, true); d.addEventListener('click', hit, true); }
addEventListener('pagehide', () => fdPause()); document.addEventListener('visibilitychange', () => { if (document.hidden) fdPause(); });
/* l'appli passe derrière (Android peut la fermer) : gardé, et il continue d'écrire au retour */
function fdPause() { if (FD.on) { fdKeep(); FD.on = true; } }
