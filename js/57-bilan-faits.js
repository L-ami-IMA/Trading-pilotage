/* ==========================================================================
   57. LE BILAN PRÉREMPLI PAR LES FAITS (25/12, à sa demande)
   · Ce que cTrader et la fiche savent est déjà écrit : entrée, lot, stop, renforts, sortie, lecture. Il ne le redit pas.
   · « Tu as suivi ton plan ? » reste SA réponse : les faits en éclairent une, il touche. Rien n'est jamais enregistré à sa place.
   · « Une chose à retenir ? » : trois phrases tirées de CETTE position, à toucher puis à changer. Toujours une action, jamais ce que ça aurait rapporté.
   ========================================================================== */
const bfFr = v => String(v).replace('.', ',');
/* un fait = [ok | warn | bad, texte] ; v = la réponse que les faits proposent ; tags = de quoi tirer une leçon */
function bfFacts(t) {
  const L = [], G = [], sf = t.snapshot?.fields || {}, d = sgn(t.tDirection), S = v => String(v ?? '').trim(), add = (k, x) => L.push([k, x]), prep = t.source !== 'retro' && !!t.snapshot && !t.snapshot.legacy && !!t.snapshot.preExec;
  const br = (t.execBreach || []).map(String), s0 = num(stop0(t)), E = num(t.tEntryFirst || t.tEntryActual), P = num(sf.tEntryPlan || t.tEntryPlan), R = Math.abs(P - s0), W = jBrokeWhy(t), why = re => (W.find(x => re.test(x[0])) || [])[1] || '';
  if (!prep) { add('bad', t.source === 'retro' || !t.snapshot ? 'Prise sans fiche' : 'Fiche écrite après l’entrée'); G.push('noprep'); }
  else if (br.length) { add('bad', 'Entrée hors de tes limites : ' + br.join(', ')); G.push('limit'); }
  else if ((t.ctOrd || {}).kind === 'line') { add('ok', 'Entrée sur ta ligne'); G.push('line'); }
  else if ([E, P, R].every(Number.isFinite) && R > 0 && d) {
    const x = d * (E - P), k = x / R; /* positif = moins bien que prévu */
    if (k > .35) { add('bad', `Entrée à ${pxTxt(E)} au lieu de ${pxTxt(P)}`); G.push('far'); } else if (k > .1) { add('warn', `Entrée ${bfFr(+Math.abs(x).toFixed(1))} pts moins bien que prévu`); G.push('far'); } else { add('ok', k < -.1 ? `Entrée à ${pxTxt(E)}, mieux que ton prix` : 'Entrée à ton prix'); G.push('entry'); }
  } else add('ok', 'Fiche écrite avant d’entrer');
  const lp = num(sf.tLotPlan || t.tLotPlan), la = num(t.tLotFirst || t.tLotActual), Lo = v => bfFr(+v.toFixed(2));
  if (Number.isFinite(lp) && Number.isFinite(la)) { if (la > lp + 1e-9) { add('bad', `${Lo(la)} lot${la > 1 ? 's' : ''} au lieu de ${Lo(lp)}`); G.push('lot'); } else add('ok', la < lp - 1e-9 ? `${Lo(la)} lot${la > 1 ? 's' : ''}, moins que prévu` : 'Lot prévu'); }
  if (stopWidened(t)) { add('bad', `Stop éloigné ${why(/stop/i)}`.trim()); G.push('stop'); } else if (Number.isFinite(s0)) add('ok', 'Stop jamais éloigné');
  if (addViolation(t)) { add('bad', 'Renfort hors règle'); G.push('add'); }
  /* la sortie : cTrader l'a vue, ou lui l'a dite */
  const em = t.exitm || {}, how = t.closeWhy ? 'manual' : em.how || '', tr = trailOf(t), r = jR(t), rt = Number.isFinite(r) ? ` à ${rR(r)}` : '', cw = (t.closeWhy || {}).k, gc = em.how !== 'time' && t.ct && t.ct.posId && typeof CT !== 'undefined' && CT ? gfClosed(t) : ''; let soft = false;
  if (gc) { add('ok', gc.replace(/^./, c => c.toUpperCase())); G.push('tp'); }
  else if (how === 'tp') { if (tr) { add('warn', 'Sortie à l’objectif, suiveur prévu'); soft = true; } else { add('ok', 'Sortie à ton objectif'); G.push('tp'); } }
  else if (how === 'sl') { if (!stopWidened(t)) add('ok', 'Sortie à ton stop'); G.push('sl'); }
  else if (how === 'be') { add('ok', 'Stop remonté à l’entrée, sortie là'); G.push('be'); }
  else if (how === 'trail') { add('ok', `Sortie au suiveur${rt}`); G.push('trail'); }
  else if (how === 'time') { add('ok', `Fermée à l’heure prévue${rt}`); G.push('tp'); }
  else if (how === 'manual') { if (cw === 'plan') { add('ok', `Fermée à la main${rt}, c’était prévu`); G.push('tp'); } else { soft = true; add(cw === 'fear' || cw === 'done' ? 'bad' : 'warn', `Fermée à la main${rt}${cw ? ` : ${cwL(cw).toLowerCase()}` : ', avant ta sortie prévue'}`); G.push(cw === 'fear' ? 'fear' : cw === 'done' ? 'done' : 'hand'); } }
  /* la lecture se juge sur ce que le prix a fait, pas sur la discipline */
  const rd = (t.rd || {}).r, read = !prep ? '' : how === 'tp' || rd === 'ok' ? 'ok' : how === 'sl' && !tr ? em.afterS === 'tp' ? 'partial' : 'ko' : rd === 'ko' ? 'ko' : '';
  const hard = G.some(k => ['noprep', 'limit', 'lot', 'stop', 'add'].includes(k)) || L.some(([k], i) => k === 'bad' && i === 0);
  if (sitsOfTrade(t).includes('loss')) G.push('loss');
  return { L, G, read, v: hard ? 'no' : soft ? 'partial' : how ? 'yes' : '' };
}
const BF_READ = { ok: 'Lecture juste : ton objectif est venu avant ton stop', partial: 'Lecture juste, trop tôt : ton stop d’abord, puis ton objectif', ko: 'Lecture pas confirmée : ton stop est venu avant ton objectif' };
const bfHtml = (F, read = true) => `<div class="bf">${F.L.map(([k, x]) => `<div class="${k}">${hmIc(k === 'ok' ? 'ok' : k === 'bad' ? 'no' : 'pen')}<span>${hmNb(esc(x))}</span></div>`).join('')}${read && F.read ? `<div class="rd"><i></i><span>${hmNb(BF_READ[F.read])}</span></div>` : ''}</div>`;
/* de quoi se souvenir : ce qu'il fera, pas ce qu'il a raté */
const BF_LES = {
  fear: 'Peur de rendre : la prochaine fois, je laisse mon stop décider', done: 'Envie d’en finir : la prochaine fois, je pose le téléphone', hand: 'Fermée avant : la prochaine fois, je relis ma sortie prévue avant de toucher',
  stop: 'Stop éloigné : la prochaine fois, je le laisse prendre la position', lot: 'Lot trop gros : la prochaine fois, je garde celui de la fiche', noprep: 'Sans fiche : la prochaine fois, entrée, stop et objectif avant de cliquer',
  limit: 'Hors de mes limites : la prochaine fois, je ferme l’appli dès qu’elles sont atteintes', far: 'Entré trop loin : la prochaine fois, j’attends mon prix ou je laisse passer', add: 'Renfort en trop : la prochaine fois, une seule entrée', loss: 'Juste après une perte : la prochaine fois, une heure sans graphique',
  sl: 'Perte propre : même plan et même taille la prochaine fois', tp: 'J’ai laissé aller jusqu’au bout : à refaire', trail: 'J’ai laissé le suiveur travailler : à refaire', be: 'Stop remonté au bon moment : à refaire', line: 'J’ai attendu ma ligne : à refaire', entry: 'J’ai attendu mon prix : à refaire'
};
const BF_BAD = ['stop', 'noprep', 'lot', 'add', 'limit', 'fear', 'done', 'far', 'loss', 'hand'];
const bfLes = (F, v) => [...new Set(v === 'yes' ? F.G.filter(k => !BF_BAD.includes(k)).reverse() : [...BF_BAD.filter(k => F.G.includes(k)), ...F.G.filter(k => k === 'sl')])].map(k => BF_LES[k]).filter(Boolean).slice(0, 3);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-bf]'); if (!b) return; const a = b.closest('[data-bil]').querySelector('[data-bl-t]'); if (!a) return;
  ordVib(8); const on = b.classList.contains('on'); b.parentElement.querySelectorAll('.on').forEach(x => x.classList.remove('on')); a.value = on ? '' : b.textContent.trim(); if (!on) b.classList.add('on');
});
