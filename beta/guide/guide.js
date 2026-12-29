/* Le guide s'ouvre seul (adresse web) ou par-dessus l'appli (82-aide.js). Dans l'appli, un lien ne doit rien ajouter à l'historique : sinon « retour » recule dans le guide au lieu de rendre la fiche. */
const dedans = self !== top; if (dedans) document.documentElement.classList.add('in');
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a) return; const h = a.getAttribute('href');
  if (h[0] === '#') { const x = document.getElementById(h.slice(1)); if (!x) return; e.preventDefault(); x.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  else if (dedans) { e.preventDefault(); location.replace(a.href); }
});
