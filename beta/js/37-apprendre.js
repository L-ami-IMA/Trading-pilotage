/* ==========================================================================
   37. L'APPLI APPREND CE QUI MARCHE POUR LUI (23/12, à sa demande)
   · Une règle à la fois, comptée en OCCASIONS (pas en jours). Acquise = ses rappels se taisent ; ils reviennent au premier écart.
     Une limite, un blocage ou une sécurité ne s'efface jamais : seuls les MESSAGES se taisent.
   · Messages : plusieurs phrases par situation, qui tournent ; on compte celles après lesquelles il renonce, les inutiles sortent.
   · Agitation : des faits relevés en silence à chaque entrée, montrés seulement quand il y a assez de positions pour en dire quelque chose.
   · Méthode : le résultat des seules positions propres, avec sa marge d'erreur.
   ========================================================================== */

/* ---------- une règle, en occasions ---------- */
const GOAL_N = 10, GOAL_OK = 9;
const glDone = W => W.length >= GOAL_N && W.slice(-GOAL_N).filter(Boolean).length >= GOAL_OK;
const glLeft = W => { let n = 0; const L = [...W]; while (!glDone(L) && n < GOAL_N) { L.push(true); n++; } return n; }; /* combien de fois encore, si tout est tenu */
const glJudged = (R, since = 0) => trades.filter(t => isExec(t) && execTsOf(t) >= since).sort((a, b) => execTsOf(a) - execTsOf(b)).map(t => [t, R[3](t)]);
const glCells = W => `<div class="gl big" role="img" aria-label="${W.filter(Boolean).length} fois tenue sur les ${W.length} dernières">${Array.from({ length: GOAL_N }, (_, i) => `<i class="${i < W.length ? (W[i] ? 'ok' : 'bad') : ''}"></i>`).join('')}</div>`;
/* acquise : tenue 9 fois sur ses 10 dernières occasions, dernière comprise. Un écart = les rappels reviennent tout de suite. */
let glC = { k: '', v: {} };
function ruleAcq(k) {
  const key = trades.length + '|' + trades.reduce((a, t) => (t.updated || '') > a ? t.updated : a, ''); if (glC.k !== key) glC = { k: key, v: {} };
  if (k in glC.v) return glC.v[k];
  const R = ruleOf(k), W = R ? glJudged(R).map(x => x[1]).filter(x => x !== null) : [];
  return glC.v[k] = !!R && glDone(W) && W.at(-1) === true;
}
const acqList = () => COMMIT.filter(R => ruleAcq(R[0]));
const SIT_RULE = { loss: 'seq', rush: 'prep', noprep: 'prep', big: 'lot' }, sitQuiet = k => !!SIT_RULE[k] && ruleAcq(SIT_RULE[k]);

/* ---------- des messages qui tournent, et qu'on mesure ---------- */
const MSG_X = {
  overright: ['Ton palier monte quand tu tiens tes règles, pas quand tu forces la taille.', 'Avec ce lot, un simple stop te coûte plus que ce que tu as décidé de risquer à froid.'],
  pol: ['Tu connais déjà la soirée qui va avec ce trade.', 'S’il fallait noter ce trade sur 10 avant de le prendre, tu lui mettrais combien ?'],
  gage: ['Le gage, c’est toi au calme qui protège toi à chaud.', 'Tenir jusqu’au bout du gage vaut plus que ce trade.'],
  offplan: ['Le plan de ce matin n’avait rien à gagner ni à perdre. Toi maintenant, si.', 'Si c’était évident, ce serait dans ton plan.'],
  loss: ['Ta perte est finie. Ce trade-ci n’a pas le pouvoir de l’effacer.', 'Imagine que tu viens d’ouvrir l’appli, sans rien savoir de la perte. Ce setup existe encore ?'],
  gains: ['Deux gains ne rendent pas le troisième plus probable.', 'Le compte est vert. Qu’est-ce que tu cherches de plus, là ?'],
  nth: ['Ta première position avait une raison écrite. Celle-ci, c’est laquelle ?', 'Si tu n’avais droit qu’à une position aujourd’hui, ce serait celle-là ?'],
  noprep: ['Où est-ce que tu as tort ? Si la réponse ne vient pas tout de suite, il manque la fiche.', 'Une fiche prend 3 minutes. Un setup qui ne les vaut pas ne vaut pas ton argent.'],
  rush: ['Moins de trois minutes : tu as rempli des cases, ou tu as réfléchi ?', 'Relis seulement ton invalidation. Tu y crois encore ?'],
  big: ['Le même trade avec ton lot habituel te gêne ? Alors c’est le montant qui t’attire.', 'Une perte à cette taille, tu la prends calmement ?'],
  late: ['À cette heure-ci, tu ne serais pas mieux à préparer demain ?', 'Ce trade sera-t-il encore bon au réveil ? Sinon, pourquoi maintenant ?']
};
const msgOpts = k => [SIT_SHOCK[k], ...(MSG_X[k] || [])].filter(Boolean), MSG_ON = {};
/* [vu, suivi d'un renoncement] ; après 4 fois sans effet, une phrase se tait si une autre a déjà servi */
const msgSt = id => (settings.msgs || {})[id] || [0, 0];
function msgPick(k, more = 0) {
  const c = MSG_ON[k]; if (c && Date.now() - c.at < 30 * 6e4 && (c.i !== 'm' || more)) return c.i; /* la même phrase pendant une demi-heure */
  let L = [...msgOpts(k).map((_, i) => i), ...fwOwn('calm').map(x => 'o' + x.id)]; if (more) L.push('m'); /* les siennes aussi (58-paroles.js) */
  const S = L.map(i => [i, ...msgSt(k + ':' + i)]), best = Math.max(0, ...S.map(x => x[1] >= 4 ? x[2] / x[1] : 0)); if (best > 0) { const ok = S.filter(x => !(x[1] >= 4 && !x[2])); if (ok.length) L = ok.map(x => x[0]); }
  /* jamais les quatre dernières lues ; d'abord celles qu'il n'a pas encore vues au moment de décider ; ensuite, celles après lesquelles il a renoncé reviennent plus souvent */
  const last = msgLast(k).slice(0, Math.max(0, Math.min(4, L.length - 2))), N = L.filter(i => !last.includes(String(i))); if (N.length) L = N;
  const nw = L.filter(i => !msgSt(k + ':' + i)[0]), W = (nw.length ? nw : L).map(i => { const [n, ok] = msgSt(k + ':' + i); return [i, nw.length ? 1 : ((ok + 1) / (n + 2)) ** 2]; }); let r = Math.random() * W.reduce((a, x) => a + x[1], 0), i = W[0][0]; for (const [x, w] of W) { i = x; if ((r -= w) <= 0) break; }
  msgSeen(k, i); MSG_ON[k] = { i, at: Date.now() }; return i;
}
/* la phrase d'une situation ; règle acquise = le fait, rien de plus */
function sitSay(k) { return sitQuiet(k) ? evCap(SIT_DEF[k][2]) + '.' : msgTxt(k, msgPick(k)) || SIT_DEF[k][2]; }
const msgFor = k => sitQuiet(k) ? '' : sitSay(k);
/* ce qu'il a fait juste après l'avoir lue : seulement là où il y a une vraie décision (fenêtre d'entrée, ticket sans fiche) */
function msgOut(k, gaveUp) {
  const K = (Array.isArray(k) ? k : [k]).filter(x => MSG_ON[x] && !sitQuiet(x)); if (!K.length) return;
  const ids = K.map(x => x + ':' + MSG_ON[x].i); K.forEach(x => { delete MSG_ON[x]; });
  patchSettings(b => { const M = { ...(b.msgs || {}) }; ids.forEach(i => { const o = M[i] || [0, 0]; M[i] = [o[0] + 1, o[1] + (gaveUp ? 1 : 0)]; }); return { msgs: M }; }).catch(() => { });
}
function msgEvoHtml() {
  const L = Object.entries(settings.msgs || {}).map(([id, [n, ok]]) => { const [k, i] = id.split(':'); return { k, n, ok, t: i === 'm' ? 'Tes propres chiffres' : msgTxt(k, i) }; }).filter(x => x.t && x.n && SIT_DEF[x.k]), n = L.reduce((a, x) => a + x.n, 0), ok = L.reduce((a, x) => a + x.ok, 0);
  if (n < 5) return { n, ok, html: '' };
  return { n, ok, html: `<div class="mg">${L.sort((a, b) => b.ok / b.n - a.ok / a.n || b.n - a.n).slice(0, 6).map(x => `<div><p>${hmNb(esc(x.t))}</p><small>${esc(SIT_DEF[x.k][1])}</small><b class="${x.ok ? 'ok' : ''}">${x.ok} <span>sur ${x.n}</span></b></div>`).join('')}</div><p class="en">Une phrase sans effet après 4 fois se tait, dès qu’une autre a servi.</p>` };
}

/* ---------- agitation : des faits, relevés en silence ---------- */
var AG = { ut: [], tk: [], open: 0 };
const agAdd = k => { const L = AG[k]; L.push(Date.now()); if (L.length > 80) L.splice(0, 40); };
{ /* changements d'unité de temps et retouches du ticket */
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cvut) agAdd('ut'); /* avant le 24/12 : mauvais nom de bouton, aucun changement d'UT n'était compté */
    if (b.closest('.or-panel') && (b.dataset.orSide || b.dataset.orMax || b.dataset.or === 'lotrisk')) agAdd('tk');
  }, true);
  document.addEventListener('pointerdown', e => { const s = e.target.closest('.or-panel .or-stp'); if (s && /lot|sl|lnSl/.test(s.dataset.stp || '')) agAdd('tk'); }, true);
}
function agOpen() { try { const L = JSON.parse(localStorage.agO || '[]').filter(x => Date.now() - x < 36e5); L.push(Date.now()); localStorage.agO = JSON.stringify(L.slice(-60)); } catch { } }
function agSnap(tkAt) {
  const now = Date.now(), n = (L, m) => L.filter(x => now - x < m * 6e4).length, last = trades.filter(t => isClosed(t) && isLossT(t)).map(closedTs).filter(x => now - x >= 0 && now - x < 24 * 36e5).sort((a, b) => b - a)[0];
  let op = 0; try { op = n(JSON.parse(localStorage.agO || '[]'), 30); } catch { }
  return { op, ut: n(AG.ut, 10), tk: n(AG.tk, 10), ...(last ? { loss: Math.round((now - last) / 6e4) } : {}), ...(tkAt ? { s: Math.round((now - tkAt) / 1000) } : {}) };
}
const AG_K = [['loss', 'Entrée dans l’heure après une perte', a => a.loss !== undefined && a.loss <= 60], ['op', 'Appli ouverte 5 fois ou plus en 30 min', a => a.op >= 5], ['ut', 'Unité de temps changée 8 fois ou plus', a => a.ut >= 8], ['tk', 'Ticket retouché 6 fois ou plus', a => a.tk >= 6], ['s', 'Ordre envoyé en moins de 20 s', a => a.s !== undefined && a.s < 20]], AG_MIN = 20;
agOpen(); document.addEventListener('visibilitychange', () => { if (!document.hidden) agOpen(); });
/* « écart » sans compter la préparation : une entrée sans fiche est déjà un écart, elle fausserait la comparaison */
const agBad = t => stopWidened(t) || addViolation(t) || lotOverPlan(t) || (t.close?.plan && t.close.plan !== 'yes');
function agEvo() {
  const L = trades.filter(t => t.ag && isClosed(t) && !processScore(t).pending); if (!L.length) return null;
  if (L.length < AG_MIN) return { n: L.length, sub: `Relevé en cours : ${L.length} positions sur ${AG_MIN}`, html: '<p class="en">L’appli note des faits à chaque entrée : temps depuis ta dernière perte, ouvertures, changements d’unité de temps, retouches du ticket. Trop peu de positions pour en tirer quoi que ce soit : elle se tait.</p>' };
  const pc = A => Math.round(100 * A.filter(agBad).length / A.length), rows = AG_K.map(([k, l, f]) => { const I = L.filter(t => f(t.ag)), O = L.filter(t => !f(t.ag)); return I.length >= 5 && O.length >= 5 ? { l, n: I.length, i: pc(I), o: pc(O) } : null; }).filter(Boolean).sort((a, b) => (b.i - b.o) - (a.i - a.o)), top = rows.find(x => x.i - x.o >= 20);
  return { n: L.length, sub: top ? `À surveiller : ${top.l.replace(/^./, c => c.toLowerCase())}` : 'Aucun signe ne se détache pour l’instant', html: (rows.length ? `<div class="mg ag">${rows.map(x => `<div><p>${x.l}</p><small>${x.n} positions</small><b class="${x.i - x.o >= 20 ? 'bad' : ''}">${x.i} % <span>d’écarts, sinon ${x.o} %</span></b></div>`).join('')}</div>` : '') + '<p class="en">Un lien, pas une preuve. L’appli ne s’en sert pas pour t’alerter.</p>' };
}

/* ---------- la méthode, sans les écarts ---------- */
const MT_N = 30;
function mtCalc() {
  const R = trades.filter(t => isClosed(t) && !t.scalp && processScore(t).n === 5).map(jR).filter(Number.isFinite), n = R.length; if (!n) return null;
  const m = R.reduce((a, b) => a + b, 0) / n, sd = n > 1 ? Math.sqrt(R.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)) : NaN, w = n >= 5 && sd > 0 ? 2 * sd / Math.sqrt(n) : NaN;
  return { n, m, lo: m - w, hi: m + w };
}
function mtHtml() {
  const M = mtCalc(); if (!M) return '';
  const early = M.n < MT_N, h = early ? 'Trop tôt pour le dire' : M.lo > 0 ? 'Suivie, elle gagne' : M.hi < 0 ? 'Suivie, elle perd' : 'Pas encore tranché', band = Number.isFinite(M.lo);
  const mx = band ? Math.max(1, Math.abs(M.lo), Math.abs(M.hi)) * 1.08 : 1, X = v => (50 + 50 * v / mx).toFixed(1);
  const s = early ? `${M.n} position${M.n > 1 ? 's' : ''} propre${M.n > 1 ? 's' : ''} sur ${MT_N}. Avant, la chance pèse plus que ta méthode.` : M.lo > 0 ? `Sur ${M.n} positions propres, même le bas de la fourchette est positif.` : M.hi < 0 ? `Sur ${M.n} positions propres, même le haut de la fourchette est négatif. Le chantier est ta lecture, pas ta discipline.` : `Sur ${M.n} positions propres, la fourchette passe encore par zéro. Continue à l’identique.`;
  return evSec('Ta méthode, sans les écarts', `<div class="ev-c mth"><b>${h}</b>${early ? `<div class="mt-p"><i style="width:${Math.round(100 * M.n / MT_N)}%"></i></div>` : ''}${band && !early ? `<div class="mt-b" role="img" aria-label="Entre ${rR(M.lo)} et ${rR(M.hi)} par position"><u style="left:${X(M.lo)}%;right:${(100 - X(M.hi)).toFixed(1)}%"></u><i style="left:${X(M.m)}%"></i></div><div class="mt-l"><span>${rR(M.lo)}</span><b>${rR(M.m)} par position</b><span>${rR(M.hi)}</span></div>` : ''}<p>${s}</p></div>`, '<small>depuis le début</small>');
}

/* ---------- bilan : deux questions, à froid ---------- */
var BIL = {}, bilOpen = ''; /* réponse 1 donnée, en attente de la 2 ; perdue si on quitte : rien n'est à moitié écrit */
const BIL_COLD = 60 * 6e4, bilCold = t => Math.max(0, closedTs(t) + BIL_COLD - Date.now());
function bilCard(p) {
  const t = p.t, v = BIL[t.id], r = jR(t), F = bfFacts(t), les = v ? bfLes(F, v) : [], a = (k, l) => `<button type="button" data-bl="${k}" class="${F.v === k ? 'sug' : ''}">${l}${F.v === k ? '<small>selon les faits</small>' : ''}</button>`;
  return `<div class="item bl" data-bil="${t.id}"><div class="row" style="margin-top:0;justify-content:space-between"><b>${esc(t.tInstrument || '—')} ${dirHtml(t)}</b><small>${Number.isFinite(r) ? rR(r) + ', ' : ''}encore ${p.left} h</small></div>
    ${!v ? `${bfHtml(F)}<h5>Tu as suivi ton plan ?</h5><div class="bl-g">${a('yes', 'Oui')}${a('partial', 'En partie')}${a('no', 'Non')}</div>`
    : `<h5>Une chose à retenir ?</h5>${les.length ? `<div class="bf-l">${les.map(x => `<button type="button" data-bf>${hmNb(esc(x))}</button>`).join('')}</div>` : ''}<textarea rows="2" data-bl-t placeholder="${les.length ? 'Ou avec tes mots' : v === 'yes' ? 'Ce que tu refais la prochaine fois' : 'Ce qui t’en a éloigné'}"></textarea><div class="bl-g two"><button type="button" data-bl="none">Rien à noter</button><button type="button" class="go" data-bl="save">Garder</button></div>`}
    <button type="button" class="linkbtn" data-hm-bil="${t.id}">Aller plus loin</button></div>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-bl]'), c = b && b.closest('[data-bil]'); if (!c || c.classList.contains('busy')) return;
  const id = c.dataset.bil, k = b.dataset.bl, t = trades.find(x => x.id === id); if (!t) return; ordVib(8);
  if (['yes', 'partial', 'no'].includes(k)) { BIL[id] = k; b.classList.add('on'); setTimeout(() => { renderHome(); flAfter(() => flSee(`[data-bil="${id}"]`), 30, 0); }, 120); return; }
  c.classList.add('busy'); document.activeElement?.blur();
  const les = k === 'save' ? c.querySelector('[data-bl-t]').value.trim() : '', v = BIL[id], at = new Date().toISOString(), F = bfFacts(t);
  const rec = { ...t, close: { ...t.close, plan: v, ...(les ? { lesson: les } : {}), ...(F.read && !(t.close || {}).read ? { read: F.read, readBy: 'faits' } : {}) }, events: [...(t.events || []), { date: at, label: `Bilan : plan ${{ yes: 'respecté', partial: 'respecté en partie', no: 'non respecté' }[v]}` }], updated: at };
  try { await dbPut('trades', rec); } catch (err) { c.classList.remove('busy'); toast('Erreur : ' + err.message, true); return; }
  upsert(trades, rec); delete BIL[id]; ordVib(12); hmDirty = false; renderAll();
  { const ok = jTone(rec) === 'ok'; fwShow(ok ? isLossT(rec) ? 'clean' : 'held' : 'honest', ok ? 'Bilan fait, règles tenues' : 'Bilan fait'); }
});
/* fiche : les deux questions d'abord, tout le reste dans un pli */
function bilanShort(d, t) {
  const P = d.querySelector('.tpanel[data-p="bilan"]'), V = d.querySelector('.tpanel[data-p="verdict"]'), N = d.querySelector('.tpanel[data-p="notes"]'), g = P && P.querySelector('.grid'); if (!P || !V || !N || d.querySelector('.bl-more')) return;
  const F = id => $(id)?.closest('.full'), les = F('cLesson'), more = document.createElement('details'); more.className = 'bl-more'; more.dataset.ts = 's4';
  more.innerHTML = '<summary><b>Aller plus loin</b><small>Fierté, lecture, notes. Facultatif.</small></summary><div id="bLive" class="blive"></div><div class="tpanel bl-x"><div class="grid"></div></div>';
  const x = more.querySelector('.grid'); [...g.children].forEach(c => { if (c !== F('cPlan')) x.appendChild(c); });
  if (les) { les.querySelector('label').textContent = 'Une chose à retenir'; g.appendChild(les); }
  { const F = bfFacts(t); g.insertAdjacentHTML('afterbegin', `<div class="full">${bfHtml(F)}</div>`); if (F.v && !(t.close || {}).plan) { const b = d.querySelector(`.seg[data-for="cPlan"] [data-v="${F.v}"]`); if (b) { b.classList.add('sug'); b.insertAdjacentHTML('beforeend', '<small>selon les faits</small>'); } } }
  P.after(more); more.append(V, N);
}
