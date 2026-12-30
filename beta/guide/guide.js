/* Le guide s'ouvre seul (adresse web) ou par-dessus l'appli (82-aide.js). Dans l'appli, un lien ne doit rien ajouter à l'historique : sinon « retour » recule dans le guide au lieu de rendre la fiche. */
const dedans = self !== top; if (dedans) { document.documentElement.classList.add('in'); if (window.name === 'liste') document.documentElement.classList.add('liste'); } /* « liste » : ouvert depuis Réglages, on peut revenir à la liste */
/* jamais « : », « ? » ou « » » seul en début de ligne : fait ici pour toutes les fiches, on écrit donc avec des espaces normales */
{ const W = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (W.nextNode()) { const n = W.currentNode, t = n.data.replace(/ ([:;?!»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (h|min|minutes|secondes)\b/g, '$1\u00a0$2'); if (t !== n.data) n.data = t; } }
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a) return; const h = a.getAttribute('href');
  if (h[0] === '#') { const x = document.getElementById(h.slice(1)); if (!x) return; e.preventDefault(); x.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  else if (dedans) { e.preventDefault(); location.replace(a.href); }
});
/* recherche (page d'accueil du guide) : chaque titre des fiches avec son texte ; tous les mots tapés doivent y être, accents et majuscules ignorés */
const champ = document.getElementById('q');
if (champ) (async () => {
  const plat = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').replace(/\s+/g, ' ').toLowerCase(), net = t => t.replace(/\s+/g, ' ').trim(), S = [];
  const cartes = [...document.querySelectorAll('.card')], res = document.getElementById('res'), liste = document.getElementById('liste');
  const lu = Promise.all(cartes.map(async (c, n) => {
    const h = c.getAttribute('href'), d = new DOMParser().parseFromString(await (await fetch(h)).text(), 'text/html'), page = net(d.querySelector('h1').textContent); let id = '', cur = null;
    d.querySelectorAll('main h2,main h3,main p,main li,main td,main .way>b,main .way>small').forEach(x => { if (x.matches('.foot,.lead') || x.querySelector('p')) return; if (/^H/.test(x.tagName)) { id = x.id || id; S.push(cur = { n, h, page, id, t: net(x.textContent), x: '' }); } else if (cur) { const t = net(x.textContent); cur.x += t + (x.matches('td:first-child,.way>b') ? '\u00a0: ' : /[.!?;:]$/.test(t) ? ' ' : '. '); } });
  })).catch(() => { });
  const cherche = async () => {
    const M = plat(champ.value).split(' ').filter(m => m.length > 1); liste.hidden = M.length > 0; if (!M.length) { res.textContent = ''; return; } const v = champ.value; await lu; if (v !== champ.value) return;
    const L = S.map((s, i) => { const t = plat(s.t), x = plat(s.x); return M.every(m => t.includes(m) || x.includes(m)) ? { s, i, r: M.filter(m => t.includes(m)).length } : null; }).filter(Boolean).sort((a, b) => b.r - a.r || a.s.n - b.s.n || a.i - b.i).slice(0, 12);
    res.textContent = ''; if (!L.length) { const p = document.createElement('p'); p.textContent = 'Rien trouvé. Essaie un seul mot : stop, réserve, robot…'; res.append(p); return; }
    for (const { s } of L) { const a = document.createElement('a'), p = plat(s.x), k = Math.max(0, Math.min(...M.map(m => p.indexOf(m)).filter(z => z >= 0), 1e9)), d = k > 1e8 ? 0 : Math.max(0, p.lastIndexOf('. ', k) + 1 || 0), mot = (g, t) => { const e = document.createElement(g); e.textContent = t; return e; };
      a.href = s.h + '#' + s.id; a.append(mot('b', s.t), mot('small', s.page), mot('span', s.x.length > d + 130 ? net(s.x.slice(d, d + 130)).replace(/[\s.,:;]+$/, '') + '…' : net(s.x.slice(d)))); res.append(a); }
  };
  champ.addEventListener('input', cherche); champ.form.addEventListener('submit', e => { e.preventDefault(); champ.blur(); });
})();
