/* ==========================================================================
   7. MODULE ANALYSES
   ========================================================================== */
/* Écrire ou reprendre une analyse : même formulaire que la position depuis le 24/12 (54-fiche-unique.js). Ici, seulement la lecture. */
/* Scénario en fourche : principal (vert), alternative (orange), invalidation (rouge), condition (bleu) */
const scenarioFork = txt => scnHtml(txt, 2); /* 66-lire-idee.js : le même dessin sur la fiche d'une position */
/* Retour du marché : ce que sont devenues les positions issues de l'analyse */
function anaMarketHtml(a) {
  const ps = posOf(a), done = ps.filter(isClosed), live = ps.filter(t => isExec(t) && !isClosed(t)).length;
  if (!done.length) return '';
  const rated = done.filter(t => ['ok', 'partial', 'ko'].includes(t.close?.read)), ok = rated.filter(t => t.close.read === 'ok').length;
  /* une seule position : la ligne dessous dit déjà le résultat et la discipline (01/01). Il ne reste à dire que ce que valait le scénario. */
  if (ps.length === 1) return rated.length ? `<div class="rmkt">${{ ok: 'Ton scénario était juste', partial: 'Ton scénario était en partie juste', ko: 'Ton scénario était faux' }[rated[0].close.read]}</div>` : '';
  const rs = done.map(rReal).filter(v => v !== null), wins = done.filter(t => jUp(t) > 0).length, sc = done.filter(t => !processScore(t).pending), conf = sc.filter(t => processScore(t).n === 5).length, up = x => x.charAt(0).toUpperCase() + x.slice(1);
  return `<div class="rmkt">${[up(winTxt(wins, done.length, jUp(done[0]))), sc.length ? `<b class="${conf === sc.length ? 'tc-ok' : 'tc-bad'}">${confTxt(conf, sc.length, done.length)}</b>` : '', rs.length > 1 ? `${fmtR(rs.reduce((x, y) => x + y, 0))} au total` : '', rated.length ? `scénario juste ${ok} fois sur ${rated.length}` : '', live ? `${live} en cours` : ''].filter(Boolean).join(' · ')}</div>`;
}
/* la page d'une idée : 66-lire-idee.js */
