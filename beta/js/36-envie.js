/* ==========================================================================
   36. L'IMPULSION, AVANT ET PENDANT (23/12, à sa demande)
   · Ordre SANS fiche : trois touches avant l'appui (où tu es, ce que fait le prix, ce qui te pousse). Ni attente, ni refus :
     le chemin improvisé demande enfin un peu plus que rien. Les réponses partent avec l'ordre et remplissent la fiche créée seule.
   · « J'ai envie » : l'envie se note AVANT le geste, on la laisse passer, et une envie passée compte comme une réussite.
   · Clôture à la main : le plan écrit réapparaît sous le doigt, puis une seule question. Jamais de blocage, jamais de délai.
   ========================================================================== */

/* ---------- 1. ordre sans fiche : trois touches ---------- */
const SF_ME = [['chart', 'Le graphique'], ['loss', 'Ma dernière perte'], ['gain', 'Mon dernier gain'], ['fomo', 'Peur de rater'], ['bored', 'L’ennui'], ['want', 'Juste l’envie']], SF_SELF = { loss: 'revenge', fomo: 'fomo', bored: 'bored' };
const SF_Q = { pl: 'Où est le prix ?', re: 'Que fait-il ?', me: 'Ce qui te pousse ?' };
const SF_LNP = { h: 'sr' }, SF_LNK = { touch: 'att', break: 'att', retest: 'ret' };
/* entrée sur une ligne : l'appli sait déjà où, et ce qui est attendu ; on ne le redemande pas */
function sfKnown(T) {
  const g = T.ln && (T.ln.geo || {}); if (!g) return {};
  return { pl: /canal/i.test(g.nm || '') ? 'canal' : /triangle|biseau/i.test(g.nm || '') ? 'tri' : SF_LNP[g.type] || 'obl', re: SF_LNK[T.ln.kind] || 'att' };
}
const sfOf = T => ({ ...(T.sf || {}), ...sfKnown(T) });
const sfOn = T => !!T && !T.fid && T.mode !== 'plan' && !T.scalp; /* scalp : trois boutons, pas trois questions (84) */
const sfNext = T => { if (!sfOn(T)) return ''; const s = sfOf(T); return ['pl', 're', 'me'].find(k => !s[k]) || ''; };
const sfLbl = { pl: v => (FX_LB[v] || [''])[0], re: v => (FX_RT.find(x => x[0] === v) || [])[1] || '', me: v => (SF_ME.find(x => x[0] === v) || [])[1] || '' };
/* dernière position fermée il y a moins d'une heure : dite telle quelle, jamais cochée à sa place */
function sfJust() {
  const t = trades.filter(isClosed).sort((a, b) => closedTs(b) - closedTs(a))[0], m = t ? Math.round((Date.now() - closedTs(t)) / 6e4) : 99; if (!t || m < 0 || m > 60) return null;
  return isLossT(t) ? { k: 'loss', m } : isWinT(t) ? { k: 'gain', m } : null;
}
function sfAskHtml(T) {
  const k = sfNext(T), s = sfOf(T), K = ['pl', 're', 'me'], J = k === 'me' ? sfJust() : null, kn = sfKnown(T);
  const L = k === 'pl' ? FX_PLC.map(v => [v, FX_LB[v][0]]) : k === 're' ? FX_RT.map(x => [x[0], x[1]]) : SF_ME;
  return `<div class="sfq" role="group" aria-label="${SF_Q[k]}"><div class="sfq-h"><b>${SF_Q[k]}</b><span aria-hidden="true">${K.filter(x => !kn[x]).map(x => `<i class="${s[x] ? 'on' : x === k ? 'cur' : ''}"></i>`).join('')}</span><button type="button" data-or="prep">Préparer plutôt</button></div>
    <div class="sfq-g">${L.map(([v, l]) => `<button type="button" data-sf="${k}" data-v="${v}">${k === 'pl' ? fpIc(v) : k !== 'me' && FX_ICON[v] ? FX_ICON[v] : ''}<b>${l}</b>${J && J.k === v ? `<small>il y a ${Math.max(1, J.m)} min</small>` : ''}</button>`).join('')}</div>
    ${k !== 'pl' && s.pl && !kn.pl ? '<button type="button" class="sfq-b" data-sf="back">Revenir</button>' : ''}</div>`;
}
/* réponses données : une ligne au-dessus du bouton, avec la sortie toujours à portée de doigt */
function sfDoneHtml(T) {
  const s = sfOf(T), M = msgFor('noprep');
  return `<div class="sfd${s.me === 'chart' ? '' : ' w'}"><button type="button" class="sfd-t" data-sf="redo"><b>${esc(sfLbl.me(s.me))}</b><small>${hmNb(esc(M || [sfLbl.pl(s.pl), sfLbl.re(s.re).toLowerCase()].filter(Boolean).join(', ')))}</small></button><button type="button" class="sfd-x" data-sf="wait">Laisser passer</button></div>`;
}
function sfClick(b) {
  const T = OT, k = b.dataset.sf; if (!T || T.state === 'sending') return;
  ordVib(8);
  if (k === 'redo') T.sf = {};
  else if (k === 'back') { const s = { ...(T.sf || {}) }; if (s.re && !s.me) delete s.re; else delete s.pl; T.sf = s; }
  else if (k === 'wait') { const s = sfOf(T); msgOut('noprep', true); ordClose(); setTimeout(() => nvOpen({ loss: 'back', gain: 'more', fomo: 'miss', bored: 'bored' }[s.me]), 200); return; }
  else T.sf = { ...(T.sf || {}), [k]: b.dataset.v, at: Date.now() };
  ordCalc();
}
/* ce qui part avec l'ordre */
const sfPack = T => { if (!sfOn(T)) return undefined; const s = sfOf(T); return s.me ? { pl: s.pl, re: s.re, me: s.me } : undefined; };
/* « Préparer » : ce qu'il a répondu le suit dans la fiche (28/12, son accord). Le lieu y est coché, sa question ouverte ; il peut le corriger.
   Ce que fait le prix et ce qui le poussait sont REDITS (`tk`), jamais cochés : la fiche ne pose plus la première question, et une envie dite dans le ticket n'est pas forcément la sienne une fois qu'il prépare.
   Un lieu déjà répondu dans la fiche n'est pas touché. `n` = pas encore confirmé : ce que l'appli lit sur ses traits passe devant. */
function sfToFiche(s, kn) {
  s = s || {}; kn = kn || {}; if (!s.pl && !s.re && !s.me) return false; const F = fxGet('t');
  F.tk = { at: Date.now(), ...(s.pl && !kn.pl ? { pl: s.pl } : {}), ...(s.re && !kn.re ? { re: s.re } : {}), ...(s.me ? { me: s.me } : {}) };
  if (s.pl && FP_PL.includes(s.pl) && !(F.el || []).length) { F.v = 2; F.el = [s.pl]; F.d = {}; F.tk.n = 1; FP_OPEN.t = s.pl === 'psy' ? '' : s.pl; }
  fxWrite('t', F); return !!(F.tk.pl || F.tk.re || F.tk.me);
}
const SF_TK = 6 * 36e5, sfTk = F => F.tk && Date.now() - F.tk.at < SF_TK ? F.tk : null; /* redit le jour même seulement */
const sfTkHtml = F => { const k = sfTk(F), w = k && [sfLbl.pl(k.pl), sfLbl.re(k.re)].filter(Boolean).map((x, i) => i ? x.toLowerCase() : x).join(', '); return w ? `<p class="fn sf-tk">Dans le ticket, tu as dit : <b>${esc(w)}</b></p>` : ''; };
/* … et ce que la fiche créée seule en garde (opAdopt) */
function sfToRec(rec, sf, nowIso) {
  if (!sf || !sf.me) return;
  rec.sf = sf; if (SF_SELF[sf.me]) rec.tSelf = [SF_SELF[sf.me]];
  if (sf.pl) rec.tFx = JSON.stringify({ v: 2, el: [sf.pl], d: {}, re: sf.re || '' });
  rec.events.push({ date: nowIso, label: `Dit avant d’entrer : ${[sfLbl.pl(sf.pl), sfLbl.re(sf.re).toLowerCase()].filter(Boolean).join(', ')}. Ce qui te poussait : ${sfLbl.me(sf.me).toLowerCase()}` });
}

/* ---------- 2. « J'ai envie » ---------- */
const NV_MIN = 10, NV_MAX = 300;
const NV_K = [['back', 'Me refaire', 'Une perte se referme toute seule quand tu n’en ajoutes pas une autre.', 'loop'], ['miss', 'Ça part sans moi', 'Ce mouvement ne te doit rien. Il y en aura un autre, avec une fiche.', 'go'], ['bored', 'Je m’ennuie', 'Attendre fait partie du travail. Ferme le graphique, il ne bougera pas plus vite.', 'wait'],
  ['more', 'En gagner plus', 'Ce que tu as gagné est à toi tant que tu ne l’exposes pas de nouveau.', 'coin'], ['prove', 'Prouver que j’ai raison', 'Le marché ne sait pas que tu existes. Tu n’as rien à lui prouver.', 'flag'], ['dunno', 'Je ne sais pas', 'Pas besoin de savoir. Regarde seulement si elle monte ou si elle descend.', 'mind']];
const nvAll = () => settings.envies || [], nvL = k => (NV_K.find(x => x[0] === k) || NV_K[5]);
const nvCur = () => { const e = nvAll().at(-1); return e && !e.r && Date.now() - toTs(e.at) < 12 * 36e5 ? e : null; }; /* sans réponse après 12 h : inconnue, ni passée ni ratée */
const nvLeft = e => Math.max(0, toTs(e.until) - Date.now());
/* une position SANS fiche partie pendant l'envie : l'appli le voit, elle ne demande pas */
const nvWent = e => trades.find(t => isExec(t) && t.source === 'retro' && execTsOf(t) >= toTs(e.at) - 3e4 && execTsOf(t) <= (e.end ? toTs(e.end) : Date.now()));
const nvR = e => e.r === 'pass' && nvWent(e) ? 'went' : e.r || (nvWent(e) ? 'went' : '');
async function nvSave(fn) { await patchSettings(b => { const L = fn([...(b.envies || [])]); return { envies: L.slice(-NV_MAX) }; }); }
/* sa parade : celle écrite ce matin si elle répond à cette envie, sinon celle de sa règle en cours, sinon la phrase de l'envie */
function nvParade(k, e) {
  const P = dayPlan(), map = { back: 'revenge', more: 'gains', bored: 'bored', miss: 'early' };
  if (P && P.obst === map[k]) { const O = OBST.find(o => o[0] === P.obst); return { t: P.parade || (O && O[2]) || '', by: 'écrit ce matin' }; }
  const c = settings.commit; if (c && c.text && ['seq', 'prep', 'limits'].includes(c.rule)) return { t: c.text, by: 'ton engagement' };
  return { t: e ? nvWord(e) : nvL(k)[2], by: '' };
}
/* la vague : elle monte, elle redescend, le point avance tout seul */
function nvWaveHtml(e) {
  const tot = Math.max(1, toTs(e.until) - toTs(e.from || e.at)), p = Math.min(1, 1 - nvLeft(e) / tot), X = i => 8 + 304 * i, Y = i => 104 - 84 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(i, 0.62))), 2), pt = Array.from({ length: 49 }, (_, i) => i / 48), d = L => L.map((i, j) => `${j ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(i).toFixed(1)}`).join('');
  return `<svg class="nv-w" viewBox="0 0 320 116" aria-hidden="true"><path class="g" d="${d(pt)}L312 110L8 110Z"/><path class="b" d="${d(pt)}"/><path class="f" d="${d([...pt.filter(i => i < p), p])}"/><circle cx="${X(p).toFixed(1)}" cy="${Y(p).toFixed(1)}" r="8"/></svg>`;
}
const nvClock = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
let nvT = 0, nvKey = '', nvDrop = 0; /* nvDrop : « je n'y crois plus » ouvert (58-paroles.js) */
function nvOpen(k) {
  if (document.querySelector('.nvs')) return; document.querySelectorAll('.fwo').forEach(x => x.remove());
  const el = document.createElement('div'); el.className = 'nxs nvs'; el.setAttribute('data-noswipe', '');
  el.innerHTML = '<div class="nx-scrim" data-nv="x"></div><div class="nx-p" role="dialog" aria-modal="true" aria-label="J’ai envie de trader"></div>';
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); navPush({ ...(history.state || { page: curPage }), nx: 1 });
  nvKey = ''; nvDrop = 0; if (k && !nvCur()) nvStart(k); else nvDraw();
  clearInterval(nvT); nvT = setInterval(nvTick, 1000);
}
function nvClose(fromPop) {
  const el = document.querySelector('.nvs'); if (!el) return; el.remove(); clearInterval(nvT);
  if (!fromPop && history.state && history.state.nx) { ignorePop++; history.back(); }
  renderHome();
}
function nvDraw() {
  const box = document.querySelector('.nvs .nx-p'); if (!box) return;
  const e = nvCur(), went = e && nvWent(e), over = e && !nvLeft(e), st = !e ? nvDrop ? 'drop' + nvDrop : 'ask' : went ? 'went' : over ? 'end' : 'run';
  const x = '<button type="button" class="or-x" data-nv="x" aria-label="Fermer">' + cvIc('x') + '</button>', head = t => `<div class="nx-h"><b>${t}</b>${x}</div>`, key = st + (e ? e.at + e.until : '');
  if (key === nvKey) return; nvKey = key;
  if (!e && nvDrop) box.innerHTML = head('Je n’y crois plus') + nvDropHtml(nvDrop);
  else if (!e) box.innerHTML = `${head('Qu’est-ce qui t’appelle ?')}<div class="nv-g">${NV_K.map(([k, l, , ic]) => `<button type="button" data-nv="k" data-v="${k}">${hmIc(ic)}<b>${l}</b></button>`).join('')}</div><button type="button" class="nv-d" data-nv="drop">Je n’y crois plus</button>`;
  else if (went) box.innerHTML = `${head('Tu y es allé')}<p>C’est noté, sans plus. La position est ouverte : maintenant, c’est ton stop qui travaille.</p><button type="button" class="nx-go" data-nv="r" data-v="went">Compris</button>`;
  else {
    const P = nvParade(e.k, e);
    box.innerHTML = `${head(over ? 'Et maintenant ?' : esc(nvL(e.k)[1]))}${nvWaveHtml(e)}${over ? '' : `<div class="nv-c" id="nvC">${nvClock(nvLeft(e))}</div>`}<p class="nv-p">${hmNb(esc(P.t))}${P.by ? `<small>${P.by}</small>` : ''}</p>
      <button type="button" class="nx-go" data-nv="r" data-v="pass">C’est passé</button><div class="nv-b">${over ? '<button type="button" data-nv="r" data-v="more">Encore là</button><button type="button" data-nv="r" data-v="went">J’y suis allé</button>' : '<button type="button" data-nv="x">Je pose le téléphone</button>'}</div>`;
  }
}
function nvTick() {
  const e = nvCur(), c = $('nvC'); if (!document.querySelector('.nvs')) { clearInterval(nvT); return; }
  if (e && c) c.textContent = nvClock(nvLeft(e));
  if (e && document.querySelector('.nv-w') && nvLeft(e)) { const w = document.querySelector('.nv-w'); w.outerHTML = nvWaveHtml(e); }
  nvDraw();
}
async function nvStart(k) {
  const now = Date.now(), e = { at: new Date(now).toISOString(), from: new Date(now).toISOString(), k, until: new Date(now + NV_MIN * 6e4).toISOString() };
  try { await nvSave(L => L.length && L.at(-1).at === e.at ? L : [...L, e]); } catch (err) { toast('Erreur : ' + err.message, true); }
  nvDraw();
}
async function nvReply(v) {
  const e = nvCur(); if (!e) { nvClose(); return; }
  const now = Date.now();
  try {
    await nvSave(L => L.map(x => x.at !== e.at ? x : v === 'more' ? { ...x, from: new Date(now).toISOString(), until: new Date(now + NV_MIN * 6e4).toISOString(), n: (x.n || 1) + 1 } : { ...x, r: v, end: new Date(now).toISOString() }));
  } catch (err) { toast('Erreur : ' + err.message, true); return; }
  if (v === 'more') { nvKey = ''; nvDraw(); return; }
  nvClose();
  if (v === 'pass') fwPassed('Envie passée');
  else toast('Noté.');
  renderEvolution();
}
/* envies tranchées sur n jours (0 = tout) */
function nvStat(days, k) {
  const L = nvAll().filter(e => (!days || Date.now() - toTs(e.at) < days * 864e5) && (!k || e.k === k)), R = L.map(nvR), pass = R.filter(r => r === 'pass').length, went = R.filter(r => r === 'went').length;
  return { n: pass + went, pass, went, seq: L.map((e, i) => R[i]).filter(Boolean) };
}
/* Accueil : seulement si une envie court ou attend sa réponse */
function nvHomeHtml() {
  const e = nvCur(); if (!e) return '';
  const w = nvWent(e), l = nvLeft(e);
  return `<button type="button" class="nv-h${l && !w ? '' : ' end'}" data-nv="open">${hmIc('wave')}<span><b>${w ? 'Une position est partie' : l ? `Encore ${Math.ceil(l / 6e4)} min` : 'Et maintenant ?'}</b><small>${w ? 'Pendant une envie : dis-le en une touche' : l ? `${esc(nvL(e.k)[1])}. ${hmNb('Laisse passer.')}` : 'L’envie est-elle passée ?'}</small></span>${hmIc('go')}</button>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-nv]'); if (!b) return;
  const a = b.dataset.nv; e.preventDefault(); if (a !== 'x') ordVib(8);
  if (a === 'open') nvOpen(); else if (a === 'drop') { nvDrop = Date.now(); nvDraw(); patchSettings(x => ({ drops: [...(x.drops || []), new Date().toISOString()].slice(-60) })).catch(() => { }); } else if (a === 'x') nvClose(); else if (a === 'k') { b.classList.add('on'); nvStart(b.dataset.v); } else if (a === 'r') nvReply(b.dataset.v);
});
/* Évolution, onglet Mental : ce qui t'appelle, et ce que tu en fais */
function nvEvoHtml(days) {
  const S = nvStat(days); if (!S.n) return '';
  const rows = NV_K.map(x => ({ l: x[1], ...nvStat(days, x[0]) })).filter(x => x.n).sort((a, b) => b.n - a.n);
  return evSec('Tes envies', `<div class="ev-c"><b class="nv-e">${S.pass} laissée${S.pass > 1 ? 's' : ''} passer sur ${S.n}</b><div class="gl">${S.seq.slice(-30).map(r => `<i class="${r === 'pass' ? 'ok' : 'bad'}"></i>`).join('')}</div>${rows.map((x, i) => evRow('nv' + i, x.l, x.pass, x.n, { cls: 'ok' })).join('')}</div>`);
}

/* ---------- 3. clôture à la main : le plan, puis une question ---------- */
const CW = [['plan', 'C’était prévu'], ['mkt', 'Le marché a changé'], ['fear', 'Peur de rendre'], ['done', 'Envie d’en finir']], cwL = k => (CW.find(x => x[0] === k) || [])[1] || '';
/* ses mots d'avant l'entrée ; sans mots, la sortie prévue. Rien d'écrit = rien d'affiché. */
function cwPlan(t) {
  if (!t || t.source === 'retro') return '';
  const inv = planInvalidation(t).replace(/^invalidation\s*:\s*/i, '').trim(), X = exitPlanOf(t), tp = String(tp0Of(t) || t.tTarget || '').trim();
  return inv ? `Tu avais écrit : « ${inv.length > 110 ? inv.slice(0, 108) + '…' : inv} »` : X.mode !== 'tp' ? `Ta sortie prévue : ${X.how}` : tp ? `Ta sortie prévue : ${pxTxt(tp)}, ou ton stop` : '';
}
const cwPlanHtml = t => { const s = cwPlan(t); return s ? `<p class="op-plan">${hmNb(esc(s))}</p>` : ''; };
/* après la clôture confirmée par cTrader, seulement entre le stop et l'objectif */
function cwCtx(posId) {
  const t = ordFicheOf(posId), po = OR.pos[posId]; if (!t || !po) return null;
  const q = ordQuote(Number(po.tradeData.symbolId)), d = Number(po.tradeData.tradeSide) === 2 ? -1 : 1, px = d > 0 ? q.bid : q.ask, sl = Number(po.stopLoss), tp = Number(po.takeProfit), e = Number(po.price), s0 = num(stop0(t) || t.tStop), R = Math.abs(e - s0);
  if (Number.isFinite(px) && ((sl > 0 && d * (px - sl) <= 0) || (tp > 0 && d * (tp - px) <= 0.05 * (R || 0)))) return null;
  return { id: t.id, r: Number.isFinite(px) && R > 0 ? +(d * (px - e) / R).toFixed(2) : null };
}
function cwAsk(C) {
  if (!C || document.querySelector('.cwq')) return;
  const el = document.createElement('div'); el.className = 'cwq'; el.dataset.id = C.id; el.dataset.r = C.r ?? ''; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Pourquoi maintenant ?');
  el.innerHTML = `<div class="cwq-h"><b>Fermée. Pourquoi maintenant ?</b><button type="button" class="or-x" data-cw="" aria-label="Passer">${cvIc('x')}</button></div><div class="cwq-g">${CW.map(([k, l]) => `<button type="button" data-cw="${k}">${l}</button>`).join('')}</div>`;
  /* jamais dans le chemin : en haut quand la console est ouverte, et elle s'efface au premier geste ailleurs ou après 20 s */
  if (OR.sheet || (typeof CV !== 'undefined' && CV.on)) el.classList.add('top');
  document.body.appendChild(el); const t0 = Date.now(), off = e => { if (!el.isConnected) document.removeEventListener('pointerdown', off, true); else if (!el.contains(e.target) && Date.now() - t0 > 600) { el.remove(); document.removeEventListener('pointerdown', off, true); } };
  document.addEventListener('pointerdown', off, true); setTimeout(() => { if (!el.classList.contains('busy')) el.remove(); }, 2e4);
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-cw]'); if (!b) return;
  const el = b.closest('.cwq'), k = b.dataset.cw; if (el.classList.contains('busy')) return; ordVib(8);
  if (!k) { el.remove(); return; }
  el.classList.add('busy'); b.classList.add('on');
  const t = trades.find(x => x.id === el.dataset.id), r = el.dataset.r === '' ? null : Number(el.dataset.r);
  if (t) await liveSave(t, { closeWhy: { k, at: new Date().toISOString(), r } }, `Fermée à la main : ${cwL(k).toLowerCase()}`);
  el.remove(); toast(k === 'plan' || k === 'mkt' ? 'Noté.' : 'Noté. Le dire tout de suite, c’est déjà le voir venir la prochaine fois.');
});
/* Évolution : pourquoi il ferme avant */
function cwEvoHtml(PE) {
  const L = PE.filter(t => t.closeWhy && isClosed(t)); if (!L.length) return '';
  const R = CW.map(([k, l]) => { const A = L.filter(t => t.closeWhy.k === k); return { k, l, A, avg: A.length >= CMP_MIN ? evAvg(A) : NaN }; }).filter(x => x.A.length).sort((a, b) => b.A.length - a.A.length);
  return evSec('Pourquoi tu fermes avant', `<div class="ev-c">${R.map((x, i) => evRow('cw' + i, x.l, x.A.length, L.length, { cls: ['fear', 'done'].includes(x.k) ? 'bad' : 'neu', txt: `${x.A.length} fois${Number.isFinite(x.avg) ? `, ${rR(x.avg)}` : ''}`, list: x.A })).join('')}</div>`);
}
