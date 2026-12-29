/* ==========================================================================
   82. LE « ? » ET LE GUIDE (30/12, sa demande du 29/12 : « une partie dans l'app, une partie hors app avec des explications et des captures »)
   · Le « ? » explique SEULEMENT ce qu'il a sous les yeux : la carte ouverte, ou le verdict. Trois lignes au plus, avec les dessins de l'appli.
   · La fiche complète est une vraie page (beta/guide/), ouverte PAR-DESSUS l'appli : elle continue de tourner derrière (ses lignes armées, sa fiche en cours). Jamais un changement de page.
   · « Ta tête », « Si ça tourne mal » et « Le miroir » : le « ? » dit à quoi ça sert, jamais quelle réponse passe. Souffler la « bonne » réponse au moment de répondre viderait la question.
   Le mode d'emploi de ce fichier et des captures : notes/ecrans.md, « LE GUIDE ».
   ========================================================================== */
const GD_DOT = { ok: '#1f8a5b', no: '#c07a22', x: '#b03643' };
const gdRow = (d, t, s) => `<li>${GD_DOT[d] ? `<i class="gd-dot" style="background:${GD_DOT[d]}"><svg viewBox="0 0 24 24" aria-hidden="true">${FP_IC[d]}</svg></i>` : `<i class="gd-dr">${fxTrd(d, sgn(cfV('tDirection')) || 1)}</i>`}<span><b>${t}</b><small>${s}</small></span></li>`;
const gdTxt = (t, s) => `<li><span><b>${t}</b><small>${s}</small></span></li>`;
/* clé : [titre, lignes, endroit de la fiche complète] */
const GD = {
  lu: () => ['Le graphique', gdTxt('L’appli a relu tes traits', 'Ceux qui passent près de ton entrée, et ta tendance de l’étape Marché.') + gdTxt('« C’est bien ça »', 'Tu confirmes tout d’un coup.') + gdTxt('« Corriger »', 'Tu réponds toi-même, lieu par lieu.'), 'graphique'],
  fx: () => ['Le graphique', gdRow('lvl', 'Où es-tu ?', 'Touche chaque endroit qui compte. Plusieurs, c’est possible.') + gdRow('with', 'La grande tendance', 'Elle vient de l’étape Marché. Tu peux répondre autrement.') + gdRow('cas', 'Tu joues quoi ?', 'Ton plan. L’appli compare tout le reste à cette réponse.'), 'graphique'],
  head: () => ['Ta tête', gdTxt('Qui veut ce trade ?', 'Ton plan, ou ce qui vient de se passer. Toi seul peux le dire.') + gdTxt('Un refus ici te protège', 'Il ne juge pas ton analyse. Elle reste dans ton Journal.'), 'tete'],
  loss: () => ['Si ça tourne mal', gdTxt('Le montant exact', 'Ce que tu perds au stop. L’appli le compare à ton lot et à ton stop.') + gdTxt('Pourquoi il aurait mal fini', 'Une phrase. Tu la retrouveras dans ton bilan, face à ce qui s’est passé.'), 'perte'],
  life: () => ['Ton temps de vie', gdTxt('Facultatif', 'Quatre questions : ce trade va-t-il t’encombrer la tête ?') + gdTxt('Un signal de pollution', 'La Confrontation passe en version complète.'), 'temps'],
  mir: () => ['Le miroir', gdTxt('Ton trade, en une phrase', 'Le lot, le risque, ta raison, et ce qui vient de se passer.') + gdTxt('Tes chiffres dans le même cas', 'À partir de 3 trades. Les plus coûteux d’abord.'), 'miroir'],
  vd: () => ['Ce que dit le verdict', gdRow('ok', 'Vert', 'Tout va avec ton plan. Tu peux passer l’ordre.') + gdRow('no', 'Orange', 'Un fait contredit ton plan. Corrige-le, ou écris pourquoi tu passes : c’est une exception.') + gdRow('x', 'Rouge', 'Pas de position : tu n’es nulle part, ton plan se contredit, ou ta réponse dit non.'), 'verdict']
};
/* ce qu'il a sous les yeux dans la Confrontation */
function gdHere() {
  const see = s => { const x = document.querySelector(s); return !!x && !!x.offsetParent; };
  if (CF.open === 'fx') return see('#cfCards [data-cf-ok]') ? 'lu' : 'fx';
  if (CF.open && GD[CF.open]) return CF.open; return see('#cfMir') ? 'mir' : 'vd';
}
function gdOpen(k) {
  if (document.querySelector('.nxs') || !GD[k]) return; const [t, L, at] = GD[k](), el = document.createElement('div'); el.className = 'nxs gds'; el.setAttribute('data-noswipe', '');
  el.innerHTML = `<div class="nx-scrim" data-nx-x></div><div class="nx-p" role="dialog" aria-modal="true" aria-label="Aide : ${t}"><div class="nx-h"><b>${t}</b><button type="button" class="or-x" data-nx-x aria-label="Fermer">${cvIc('x')}</button></div><ul class="gd-l">${L}</ul><button type="button" class="nx-go gd-more" data-gd-full="${at}">La fiche complète${hmIc('go')}</button></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); navPush({ ...(history.state || { page: curPage }), nx: 1 }); /* « retour » du téléphone : fermé par nxClose, comme les autres feuilles */
}
/* la fiche prend toute la feuille : un seul « retour » ramène à l'appli. Page demandée AVANT de l'afficher : hors ligne et jamais ouverte, il le lit ici au lieu d'un écran d'erreur */
async function gdFull(at, b) {
  const el = document.querySelector('.gds'); if (!el || b.disabled) return; b.disabled = true; const url = 'guide/confrontation.html';
  let ok = false; try { ok = (await fetch(url, { cache: 'no-cache' })).ok; } catch { }
  if (!el.isConnected) return; if (!ok) { b.disabled = false; toast('Fiche pas encore sur ce téléphone. Ouvre-la une fois avec du réseau.', true); return; }
  el.classList.add('full'); el.innerHTML = `<div class="gd-f" role="dialog" aria-modal="true" aria-label="Guide"><button type="button" class="gd-b" data-nx-x>${hmIc('go')}Revenir à ma fiche</button><iframe title="Guide : Confrontation" src="${url}#${at}"></iframe></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-gd]'); if (b) { ordVib(8); gdOpen(b.dataset.gd === 'ici' ? gdHere() : b.dataset.gd); return; }
  const f = e.target.closest && e.target.closest('[data-gd-full]'); if (f) { ordVib(8); gdFull(f.dataset.gdFull, f); }
});
