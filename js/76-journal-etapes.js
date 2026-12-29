/* ==========================================================================
   LE JOURNAL PAR ÉTAPES (28/12, sa demande : « positions en attente, en cours, fini, et les idées »)
   Une seule rangée en haut, dans l'ordre où une position se vit : Idées → En attente → En cours → Finies.
   Avant : deux rangées d'onglets l'une sur l'autre, la fiche prête cachée sous l'historique, les ordres rangés dans des sous-onglets.
   · Un nombre = ce qui est là. Un point = quelque chose t'attend (bleu), ou une position sans stop (rouge).
   · Le Journal s'ouvre sur ce qui vit : en cours, sinon en attente, sinon fini (jEnter). Une fiche refermée rend la liste où elle se trouve (jStepOf).
   · Ce qui est en cours ou en attente n'est JAMAIS filtré : les filtres ne servent qu'aux finies.
   Idées = l'écran #analyses (son adresse ne change pas) ; les trois autres = #journal. Affichage seulement : aucun ordre ne part d'ici.
   ========================================================================== */
var jStep = 'live';
const J_STEPS = [['idea', 'Idées'], ['wait', 'En attente'], ['live', 'En cours'], ['done', 'Finies']];
const jIsLive = t => isExec(t) && !isClosed(t), jStepOf = t => isClosed(t) ? 'done' : jIsLive(t) ? 'live' : 'wait';
/* fiches prêtes dont aucun ordre n'attend : d'abord celles qui tiennent encore, puis celles que le prix a dépassées */
function jReady(ids) {
  const L = trades.filter(t => !isClosed(t) && !isExec(t) && !ids.has(t.id)).sort((a, b) => toTs(b.tDate || b.created) - toTs(a.tDate || a.created)).map(t => ({ t, say: paState(idAs(t)) }));
  return { ok: L.filter(x => x.say[0] !== 'bad'), past: L.filter(x => x.say[0] === 'bad') };
}
function jState() {
  const J = mlJournal(), P = jReady(J.ids), W = J.wait.reduce((a, g) => a + g.n, 0);
  return { J, P, live: J.live.n, wait: W + P.ok.length + P.past.length, alive: W + P.ok.length, bil: trades.filter(t => isClosed(t) && processScore(t).pending).length };
}

/* ---------- la rangée des étapes ---------- */
function jStepsDraw(S = jState()) {
  const G = aGroups(), on = curPage === 'analyses' ? 'idea' : jStep, n = { idea: G.n, wait: S.wait, live: S.live, done: 0 };
  const dot = { idea: G.came.length || G.opp.length ? 'b' : '', wait: S.P.ok.length || S.J.hot ? 'b' : '', live: S.J.live.noSl ? 'r' : S.J.live.ask ? 'b' : '', done: S.bil ? 'b' : '' };
  const say = { idea: 'à toi', wait: S.J.hot ? 'une réponse attendue' : 'à toi', live: S.J.live.noSl ? 'une position sans stop' : 'une réponse attendue', done: `${S.bil} bilan${S.bil > 1 ? 's' : ''} à faire` };
  const h = J_STEPS.map(([k, l]) => `<button type="button" role="tab" class="${k}${on === k ? ' on' : ''}${n[k] || k === 'done' ? '' : ' nil'}" data-jstep="${k}" aria-selected="${on === k}"${dot[k] ? ` aria-label="${l}, ${k === 'done' ? '' : n[k] + ', '}${say[k]}"` : ''}><b>${k === 'done' ? hmIc('ok') : n[k]}${dot[k] ? `<i class="${dot[k]}"></i>` : ''}</b><span>${l}</span></button>`).join('');
  document.querySelectorAll('.jsteps').forEach(x => setHtml(x, h));
}
/* passer d'une étape à l'autre : pas une page de plus à « retour » */
function jGo(k) {
  const pg = k === 'idea' ? 'analyses' : 'journal'; if (k !== 'idea') jStep = k;
  if (curPage !== pg) { go(pg, true); try { history.replaceState({ page: pg }, ''); } catch { } } else window.scrollTo(0, 0);
  if (pg === 'journal') jPanes(); jStepsDraw();
}
/* une fiche s'ouvre : refermée, elle rendra la liste où elle se trouve */
function jStepFor(t) { const k = jStepOf(t); if (k === jStep) return; jStep = k; jPanes(); jStepsDraw(); }
/* on arrive au Journal depuis un autre écran : ce qui vit d'abord */
function jEnter() { const S = jState(); jStep = S.live ? 'live' : S.alive ? 'wait' : 'done'; }
const jPanes = () => document.querySelectorAll('[data-jp]').forEach(x => x.classList.toggle('hide', !x.dataset.jp.split(' ').includes(jStep)));
/* ouvrir les finies avec un filtre (« Relire mes positions du jour », « Toutes les entrées désarmées ») */
function jDone(st) { go('journal'); jStep = 'done'; $('jStatus').value = st; jShowAll = false; jPick = ''; renderTrades(); }
function jToday() { const k = todayKey(); if (trades.some(t => isClosed(t) && passStatus(t, 'today'))) jDone('today'); else { go('journal'); jGo(trades.some(jIsLive) ? 'live' : 'done'); } }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-jstep]'); if (b) { ordVib(8); jGo(b.dataset.jstep); } });

/* ---------- En cours, En attente ---------- */
const jNone = (t, s) => `<div class="je"><b>${t}</b><span>${s}</span></div>`;
/* une fiche prête : son idée en une phrase, ce que le prix en a fait, ses niveaux, son geste */
function jReadyRow({ t, say }) {
  const nm = idName({ t }), past = say[0] === 'bad', px = (l, v, c) => idS(v) ? `<span class="${c}"><small>${l}</small>${esc(pxTxt(v))}</span>` : '';
  return `<div class="jw rd${past ? ' past' : ''}"><button type="button" class="jr prep ${past ? 'grey' : 'wait'}" data-t="${t.id}"><span class="jr-m"><b>${esc(t.tInstrument || 'Sans instrument')} ${dirHtml(t)}<small>${esc(ago(t.updated || t.created))}</small></b>${nm ? `<span class="jr-t">${esc(nm)}</span>` : ''}${say[1] ? `<span class="jr-s">${hmNb(esc(say[1]))}</span>` : ''}</span>${hmIc('go')}</button><div class="jr-px">${px('Stop', t.tStop, 'sl')}${px('Entrée', t.tEntryPlan, 'ent')}${px('Objectif', t.tTarget, 'tp')}</div>${xcHtml(t, true)}</div>`;
}
function jLiveDraw(S) {
  const { J, P } = S;
  setHtml($('jOpen'), J.live.n ? `${J.live.s && (J.live.n > 1 || J.live.noSl) ? `<p class="jsay">${J.live.s}</p>` : ''}<section class="ml">${J.live.h}</section>` : jNone('Aucune position en cours', 'Elle s’affiche ici dès que tu es entré.'));
  const E = J.wait.some(g => g.k !== 'r') ? exNow() : null, sum = E && E.nw && E.wait > 0 ? `<p class="jsay"><b>${opEur(E.wait)}</b> de plus si tout part${exPc(E.wait) ? `, ${exPc(E.wait)} ${EX_L}` : ''}</p>` : '';
  const h = sum + (P.ok.length ? jSec(P.ok.length > 1 ? 'Prêtes, à toi de jouer' : 'Prête, à toi de jouer', '', P.ok.map(jReadyRow).join('')) : '')
    + J.wait.map(g => `<section class="js"><h3><span>${g.l}</span><i></i>${g.r ? `<b>${g.r}</b>` : ''}</h3><div class="ml">${g.h}</div></section>`).join('')
    + (P.past.length ? jSec(P.past.length > 1 ? 'Dépassées par le prix' : 'Dépassée par le prix', '', P.past.map(jReadyRow).join('')) : '');
  /* « Pas prise » en train d'être rempli : on ne referme rien sous le doigt, tant que cette fiche attend encore */
  const pn = $('jWait').offsetParent && $('jWait').querySelector('.xc-panel:not(.hide)'); if (!pn || ![...P.ok, ...P.past].some(x => x.t.id === pn.dataset.id)) setHtml($('jWait'), h || jNone('Rien en attente', 'Une fiche prête ou un ordre posé s’affiche ici.'));
}

/* les bougies viennent d'arriver : ce que le prix a fait de chaque idée et de chaque fiche prête se met à jour, sur l'écran ouvert seulement */
function jFresh() {
  if (!dataLoaded) return;
  if (curPage === 'journal' && !$('jListCard').classList.contains('hide')) jOpenRender(); else if (curPage === 'analyses' && !$('aListCard').classList.contains('hide')) renderAnalyses();
}

/* ---------- les idées, rangées par ce qu'elles te demandent ----------
   Avant : par date, et une idée déjà morte s'y disait encore « à préparer » alors que l'Accueil la disait dépassée. Même jugement partout maintenant (paState). */
const A_OLD = 14 * 864e5;
function aGroups(L = analyses) {
  const now = Date.now(), tk = idTaken(), G = { came: [], opp: [], wait: [], draft: [], past: [], old: [], end: [] };
  L.forEach(a => {
    const k = a.aNextKind, st = k === 'wait' ? (a.hit ? 'came' : 'wait') : k === 'opp' ? 'opp' : 'draft';
    G[a.end || tk.has(a.id) ? 'end' : !idKeep({ a, st, ts: paTs(a) }, now) ? 'old' : st === 'opp' && paState(a)[0] === 'bad' ? 'past' : st].push(a);
  });
  Object.values(G).forEach(x => x.sort((a, b) => paTs(b) - paTs(a))); G.n = G.came.length + G.opp.length + G.wait.length + G.draft.length + G.past.length; return G;
}
const A_TON = { came: 'wait', opp: 'wait', wait: 'warn', draft: 'grey', past: 'grey', old: 'grey', end: 'grey' };
function aThumb(a) { const im = (a.images || []).find(x => x && x.data), K = aSeen(a.uts); return im ? `<img src="${im.data}" alt="" loading="lazy">` : K.length ? ppUtPath(a.uts, K, 86, 48) : `<span class="jr-0">${hmIc('read')}</span>`; }
/* vivante : où, dans quel sens, quoi (son scénario), où en est le prix */
function aRowLive(a, g) {
  const nm = idName({ a }), dir = a.aNextKind === 'opp' ? sgn(a.aOppDir) : 0, say = g === 'draft' ? 'Lecture gardée, sans niveaux' : g === 'came' ? wtHitTxt(a) : g === 'wait' ? (a.watch ? wtTxt(a.watch) : idS(a.aWaitUntil || a.aWaitWhat) || 'Tu avais choisi d’attendre') : paState(a)[1];
  const b = (at, l, go) => `<button type="button"${go ? ' class="go"' : ''} ${at}="${a.id}">${l}</button>`;
  const act = g === 'came' ? b('data-aprep', 'Préparer maintenant', 1) : g === 'opp' ? b('data-aprep', 'Préparer', 1) : g === 'past' ? b('data-aprep', 'Refaire') + b('data-id-end', 'Ranger') : g === 'old' ? b('data-aprep', 'Reprendre') + b('data-id-end', 'Ranger') : '';
  return `<div class="jw ${g}"><button type="button" class="jr an ${A_TON[g]}" data-a="${a.id}">${aThumb(a)}<span class="jr-m"><b>${esc(a.aInstrument || 'Sans instrument')} ${jArw(dir > 0 ? 'Achat' : dir < 0 ? 'Vente' : '')}<small>${esc(ago(a.updated || a.created))}</small></b>${nm ? `<span class="jr-t">${esc(nm)}</span>` : ''}<span class="jr-s">${hmNb(esc(say))}</span></span>${hmIc('go')}</button>${act ? `<div class="jq">${act}</div>` : ''}</div>`;
}
/* terminée : ce qu'elle est devenue */
function aRowEnd(a) {
  const ps = posOf(a), done = ps.filter(isClosed), rs = done.map(jR).filter(Number.isFinite), rated = done.filter(t => ['ok', 'partial', 'ko'].includes(t.close?.read)), ok = rated.filter(t => t.close.read === 'ok').length, nm = idName({ a });
  const say = [a.end ? a.end.k === 'inv' ? 'Invalidée' : a.end.k === 'beta' ? 'Déjà tradée' : 'Rangée' : '', ps.length ? `${ps.length > 1 ? `${ps.length} positions` : 'Devenue une position'}${ps.length > done.length ? ', en cours' : ''}` : idTaken().has(a.id) ? 'Pas prise' : '', a.rd ? RC_L[a.rd.r] : ''].filter(Boolean).join(', ');
  return `<div class="jw end"><button type="button" class="jr an grey" data-a="${a.id}">${aThumb(a)}<span class="jr-m"><b>${esc(a.aInstrument || 'Sans instrument')} ${jArw(a.aNextKind === 'opp' ? a.aOppDir : '')}<small>${jWhen(toTs(a.aDate || a.created))}</small></b>${nm ? `<span class="jr-t">${esc(nm)}</span>` : ''}<span class="jr-s">${esc(say)}</span>${rated.length ? `<small>scénario juste ${ok} fois sur ${rated.length}</small>` : ''}</span>${rs.length ? `<b class="jr-r">${rR(rs.reduce((x, y) => x + y, 0))}</b>` : hmIc('go')}</button></div>`;
}
