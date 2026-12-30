/* ==========================================================================
   7. MODULE ANALYSES
   ========================================================================== */
/* Écrire ou reprendre une analyse : même formulaire que la position depuis le 24/12 (54-fiche-unique.js). Ici, seulement la lecture. */
/* Scénario en fourche : principal (vert), alternative (orange), invalidation (rouge), condition (bleu) */
const scenarioFork = txt => scnHtml(txt, 2); /* 66-lire-idee.js : le même dessin sur la fiche d'une position */
/* Retour du marché : ce que sont devenues les positions issues de l'analyse */
function anaMarketHtml(a) {
  const ps = posOf(a), done = ps.filter(isClosed);
  if (!ps.length) return '';
  if (!done.length) return `<div class="rmkt">➜ ${ps.length} position${ps.length > 1 ? 's' : ''} issue${ps.length > 1 ? 's' : ''} de cette idée, pas encore clôturée${ps.length > 1 ? 's' : ''}.</div>`;
  const rs = done.map(rReal).filter(v => v !== null), sumR = rs.reduce((x, y) => x + y, 0);
  const rated = done.filter(t => ['ok', 'partial', 'ko'].includes(t.close?.read)), ok = rated.filter(t => t.close.read === 'ok').length;
  const wins = done.filter(t => Number(t.close.pnl) > 0).length;
  const head = rated.length ? `Scénario validé par <b>${ok}/${rated.length}</b> position${rated.length > 1 ? 's' : ''}` : `<b>${wins}/${done.length}</b> position${done.length > 1 ? 's' : ''} gagnante${wins > 1 ? 's' : ''}`;
  const sc = done.filter(t => !processScore(t).pending), conf = sc.filter(t => processScore(t).n === 5).length;
  const tone = rated.length ? (ok / rated.length >= .67 ? 'ok' : ok ? 'warn' : 'bad') : '';
  return `<div class="rmkt ${tone}">${head}${sc.length ? ` · <b class="${conf === sc.length ? 'tc-ok' : 'tc-bad'}">${confTxt(conf, sc.length, done.length)}</b>` : ''}${rs.length ? ` · ${fmtR(sumR)} au total` : ''}${ps.length > done.length ? ` · ${ps.length - done.length} en cours` : ''}</div>`;
}
/* la page d'une idée : 66-lire-idee.js */
