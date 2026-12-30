/* ==========================================================================
   PRÉPARER (refonte du 22/12) : une étape = un écran, le trade se construit sous tes yeux.
   · LA PISTE = les étapes. Chaque segment se REMPLIT à mesure que tu prépares (sur l'Accueil, l'anneau, lui, s'use quand tu entres).
   · Le titre devient ton trade : instrument, sens, UT dans ton sens, ratio, risque.
   · LA STRUCTURE = tes tendances dessinées de W1 à M5 : grands mouvements, puis petits.
   · Ta situation se lit une fois, en tête de l'étape Marché. Barre du pouce : ce qui manque ICI, puis un seul gros bouton.
   Les règles et les blocages n'ont pas changé : ils restent dans updatePrepareStatus / renderWork / renderConfront.
   ========================================================================== */
const PP_I = {
  uts: HM_I.read, read: '<path d="M4 18c3-1 4-9 8-9s4 5 8-4"/><path d="M15.500 5H20v4.500"/><circle cx="4" cy="18" r="1.300"/>',
  levels: HM_I.target, test: '<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 8v4.500l3 2M16 3.500l2 2 3.500-4"/>',
  scen: '<path d="M4 18c3-1 4-9 8-9s4 5 8-4"/><path d="M15.500 5H20v4.500"/><circle cx="4" cy="18" r="1.300"/>', next: '<path d="M5 20V10a5 5 0 0 1 5-5h9M15.500 1.500 19 5l-3.500 3.500M5 14h7a4 4 0 0 1 4 4v2"/>'
};
const ppIc = k => `<svg class="hm-ic" viewBox="0 0 24 24" aria-hidden="true">${PP_I[k] || HM_I[k]}</svg>`;
const PP_ORDER = P_STEPS.map(s => s[0]), ppName = (S, k) => (S.find(s => s[0] === k) || [])[2] || '';
const ppV = k => String($(k).value ?? '').trim();
/* quelque chose de saisi (hors risque, rempli tout seul) */
const ppDirty = () => ['tInstrument', 'tDirection', 'tMode', 'tEntryPlan', 'tStop', 'tTarget', 'tContext', 'tAnticip', 'tReason', 'tEntryType', 'tFx', 'tKind', 'tWaitWhat', 'tName'].some(k => ppV(k)) || newT.length > 0 || linkedIds().length > 0 || UTS.some(([k]) => utHas(newPUT[k]));

/* ---------- la structure dessinée : W1 = grand mouvement, M5 = petit (dessin de prix, pas une courbe réelle) ---------- */
function ppUtPath(src, vis, W = 340, H = 66) { /* petit format : vignette du Journal */
  const n = vis.length; if (!n) return '';
  const z = H / 66, T = vis.map(k => (src[k] || {}).trend || ''), amp = i => z * (30 - (n > 1 ? 16 * i / (n - 1) : 0));
  const shape = { up: [[.4, -.85], [.6, -.45], [1, -1]], down: [[.4, .85], [.6, .45], [1, 1]], range: [[.22, -.3], [.48, .3], [.76, -.3], [1, 0]] };
  let y = 0; const S = T.map((t, i) => { const p = [[0, y]]; (shape[t] || [[1, 0]]).forEach(([x, d]) => p.push([x, y + d * amp(i)])); y = p[p.length - 1][1]; return p; });
  const ys = S.flat().map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), k = Math.min(1, (H - 16 * z) / ((hi - lo) || 1)), oy = H / 2 - k * (lo + hi) / 2, f = v => v.toFixed(1);
  const g = S.map((p, i) => `<path class="${T[i] || 'none'}" d="${p.map(([x, v], j) => `${j ? 'L' : 'M'}${f(4 + (i + x) * (W - 8) / n)} ${f(oy + k * v)}`).join('')}"/>`).join('');
  const any = T.some(Boolean), nm = { up: 'hausse', down: 'baisse', range: 'range', unsure: 'incertain' };
  return `<div class="us${any ? '' : ' void'}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${vis.map((u, i) => `${u} ${nm[T[i]] || 'à lire'}`).join(', ')}">${g}${any ? `<circle cx="${W - 4}" cy="${f(oy + k * y)}" r="3.500"/>` : ''}</svg><div style="grid-template-columns:repeat(${n},1fr)">${vis.map((u, i) => `<b class="${T[i] || 'none'}">${u}</b>`).join('')}</div></div>`;
}

/* ---------- la piste ---------- */
function ppTrackInit(tabs, attr, steps) {
  $(tabs).classList.remove('tabbar'); $(tabs).classList.add('pt'); $(tabs).style.setProperty('--n', steps.length);
  $(tabs).querySelectorAll(`[data-${attr}]`).forEach(b => { const k = b.dataset[attr], s = steps.find(x => x[0] === k); if (s) b.innerHTML = `${ppIc(k)}<span>${s[2]}</span><i><u></u></i>`; });
}
function ppTrack(tabs, attr, ratio) {
  $(tabs).querySelectorAll(`[data-${attr}]`).forEach(b => {
    const r = ratio[b.dataset[attr]]; if (r === undefined) return; const u = b.querySelector('u'), w = Math.round(100 * r) + '%';
    if (u && u.style.width !== w) u.style.width = w;
    const full = r >= 1; if (full && !b.classList.contains('full') && b.dataset.seen) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } /* étape bouclée : elle le dit une fois */
    b.classList.toggle('full', full); b.dataset.seen = 1; b.setAttribute('aria-label', `${b.querySelector('span').textContent}, ${full ? 'complète' : Math.round(100 * r) + ' %'}`);
  });
}
const ppRt = L => L.filter(Boolean).length / L.length;
function ppRatios() {
  const pri = UT_PRIO[ppV('tMode')], need = pri ? pri.length : 4, nT = Math.min(need, UTS.filter(([k]) => (newPUT[k] || {}).trend).length), conf = ppV('tEntryType') === 'Confirmation';
  const full = !lastFx || lastFx.full, self = $('tSelfP').querySelector('.chip.on');
  return {
    uts: ((ppV('tInstrument') ? 1 : 0) + 2 * nT / need) / 3,
    read: ppRt([ppV('tEntryType'), ppV('tAnticip'), ppV('tReason').length >= RAISON_MIN, ...(conf ? [sigReal(ppV('tConfirm'))] : [])]),
    levels: fuWait() ? (ppV('tWatch') || ppV('tWaitWhat') ? 1 : .5) : ppRt([ppV('tDirection'), ppV('tEntryPlan'), ppV('tStop'), ppV('tTarget') || isTrailPlan(), ppV('tMode'), ppV('tLotPlan'), ppV('tRisk')]),
    test: full ? ppRt([ppV('tProba') && fpPass(), ppV('tAnsMiss') && self, ppV('tPremortem').length >= 10 && ppV('tAccept'), ppV('tHonest')]) : ppRt([ppV('tProba') && fpPass(), ...(lastFx.mid ? [ppV('tAnsMiss') && self] : [])])
  };
}
/* ---------- le titre : ton trade tel qu'il est maintenant ---------- */
function ppHead(o) {
  const dir = sgn(o.dir), set = UTS.map(([k]) => (o.src[k] || {}).trend).filter(Boolean), up = set.filter(t => t === 'up').length, dn = set.filter(t => t === 'down').length;
  const e = num(o.e), st = num(o.s), tp = num(o.t), pv = pvMap()[String(o.inst).toUpperCase()], lot = num(o.lot), c = [];
  if (o.mode) c.push(['', STY_SHORT[o.mode]]);
  if (set.length) { const w = dir ? (dir > 0 ? up : dn) : Math.max(up, dn), ag = dir ? (dir > 0 ? dn : up) : Math.min(up, dn), a = dir || up !== dn ? (dir || (up > dn ? 1 : -1)) > 0 ? '▲' : '▼' : ''; c.push([ag > w ? 'bad' : ag ? 'warn' : w ? 'ok' : '', `${w} UT sur ${set.length}${a ? ' ' + a : ''}`]); }
  if (o.exit) c.push(['ok', o.exit]);
  else if ([e, st, tp].every(Number.isFinite) && e !== st) { const bad = dir && (dir * (e - st) <= 0 || dir * (tp - e) <= 0), r = Math.abs(tp - e) / Math.abs(e - st); c.push([bad ? 'bad' : r >= 1 ? 'ok' : 'warn', bad ? 'niveaux inversés' : `${frN(r, 1).replace(',0', '')} R`]); }
  if (pv && lot > 0 && Number.isFinite(e) && Number.isFinite(st) && e !== st) { const rk = lot * Math.abs(e - st) * pv; c.push([num(o.risk) > 0 && rk > num(o.risk) * 1.05 ? 'bad' : '', `${fmM(+rk.toFixed(rk < 10 ? 2 : 0))} ${cuS()} risqués`]); }
  const has = !!o.inst; $(o.h).classList.toggle('hide', has); $(o.title).classList.toggle('hide', !has);
  setHtml($(o.title), has ? `${esc(o.inst)}${dirPill(o.dir)}` : ''); setHtml($(o.sum), c.map(([t, x]) => `<span class="${t}">${esc(x)}</span>`).join(''));
}

/* ---------- barre du pouce ---------- */
/* étape où se règle un point manquant */
const ppStepOf = l => l === 'instrument' || secOf(l) === 'state' ? 'uts' : l === 'raison écrite' || /signal|anticipation ou/.test(l) ? 'read' : secOf(l);
const ppShort = l => l === 'relevé d’état (situation à risque)' ? 'ton état' : l === 'raison écrite' ? (ppV('tReason') ? 'raison trop courte' : 'raison') : l.replace(/^réponse (\d).*/, 'question $1').replace(/ : risque réel incalculable$/, '');
function ppChips(viol, todo, attr, steps, cur) {
  const here = todo.filter(l => l[1] === cur), last = steps[steps.length - 1][0] === cur, L = here.length ? here : last ? todo : [];
  return viol.map(m => `<button type="button" class="mchip m-miss" data-${attr}="${esc(m)}">⛔ ${esc(m)}</button>`).join('')
    + (L.length ? `<span class="pp-w">${here.length ? 'Reste ici' : 'Reste'}</span>` + L.slice(0, 3).map(([l, s]) => `<button type="button" class="mchip m-todo" data-${attr}="${esc(l)}">${s !== cur ? esc(ppName(steps, s)) + ' : ' : ''}${esc(ppShort(l))}</button>`).join('') + (L.length > 3 ? `<span class="pd-left">+${L.length - 3}</span>` : '') : '');
}
function ppNextBtn(id, steps, cur, done, tight) {
  const i = steps.findIndex(s => s[0] === cur), nx = steps[i + 1], b = $(id); b.classList.toggle('hide', !nx); if (!nx) return;
  b.dataset.to = nx[0]; b.classList.toggle('done', done); setHtml(b, `<span>${tight ? '' : 'Suivant : '}${nx[2]}</span>${hmIc('go')}`);
}
function ppSync() {
  const todo = prepTodo.map(l => [l, ppStepOf(l)]); if (notExecuted()) { /* pas bloquants, mais demandés à l'étape où ils servent */
    if (!ppV('tAnticip')) todo.unshift(['scénario', 'read']); if (!ppV('tEntryType')) todo.unshift(['type d’entrée', 'read']);
    if (!ppV('tMode')) { const i = todo.findIndex(l => l[1] === 'levels' && /lot|risque/.test(l[0])); todo.splice(i < 0 ? todo.length : i, 0, ['mode', 'levels']); } /* demandé une fois le stop et l'objectif posés (26/12, sa remarque : au début, il n'en sait rien) */
  }
  const wait = fuWait(); fuKind();
  if (wait) { for (let i = todo.length - 1; i >= 0; i--) if (todo[i][1] === 'levels' || todo[i][1] === 'test') todo.splice(i, 1); if (!ppV('tWatch') && !ppV('tWaitWhat')) todo.push(['ce que tu attends', 'levels']); } /* tu attends : ni prix, ni lot, ni confrontation pour l'instant */
  const R = ppRatios(), ready = !prepMissing.length, isNew = !$('tId').value, last = pTab === 'test', open = notExecuted();
  ppTrack('pTabs', 'ptab', R); ppModes();
  ppHead({ h: 'tHeading', title: 'ppTitle', sum: 'ppSum', inst: ppV('tInstrument'), dir: ppV('tDirection'), src: newPUT, mode: ppV('tMode'), e: ppV('tEntryPlan'), s: ppV('tStop'), t: ppV('tTarget'), lot: ppV('tLotPlan'), risk: ppV('tRisk'), exit: isTrailPlan() ? exitPlanOf({ tExitMode: ppV('tExitMode'), tTrailD: ppV('tTrailD'), tBeR: ppV('tBeR'), tTrailAt: ppV('tTrailAt') }).label : '' });
  const dirty = ppDirty(); $('ppClear').classList.toggle('hide', !dirty); $('dupLast').classList.toggle('hide', dirty || !isNew || !trades.length);
  const cf = last && open ? cfNextCard() : ''; /* confrontation : les cartes disent elles-mêmes ce qui leur manque */
  setHtml($('pdMissing'), ppChips(last && cfRes.hard.size ? prepViol.filter(m => !/^réponse \d|contradiction|avantage faible/.test(m)) : prepViol, last && open ? [] : todo, 'gotol', P_STEPS, pTab));
  /* un seul gros bouton : avancer tant qu'il reste des étapes, passer l'ordre quand tout est vert ou à la dernière */
  const end = last || (ready && isNew);
  ppNextBtn('ppNext', P_STEPS, pTab, R[pTab] >= 1, !isNew || dirty && !!ppV('tInstrument')); $('ppNext').classList.toggle('hide', !cf && (end || last));
  if (cf) { $('ppNext').dataset.to = 'cf:' + cf; $('ppNext').classList.toggle('done', !!cfDone()[CF.open]); setHtml($('ppNext'), `<span>${isNew && !ready ? '' : 'Suivant : '}${CF_N[cf]}</span>${hmIc('go')}`); }
  $('btnExecuted').classList.toggle('hide', !end || !open || !!cf);
  document.querySelectorAll('.btn-save-pos').forEach(b => b.classList.toggle('hide', isNew && !ready)); /* incomplète : le brouillon se garde tout seul */
  /* « Garder » à tout moment : l'idée attend, avec tout ce qui est écrit */
  { const k = $('ppKeep'), on = isNew && open && !ready && dirty && !!ppV('tInstrument'), big = on && wait && (pTab === 'levels' || last); k.classList.toggle('hide', !on); k.classList.toggle('main', big); setHtml(k, big ? 'Garder, j’attends' : 'Garder'); if (wait && (pTab === 'levels' || last)) { $('ppNext').classList.add('hide'); $('btnExecuted').classList.add('hide'); } }
  ppPrevSync();
}
/* une tendance, une capture : la piste et le titre suivent (sans tout recalculer) */
var ppRaf = 0;
function ppSoon() { if (!ppRaf) ppRaf = requestAnimationFrame(() => { ppRaf = 0; if (dataLoaded) { ppSync(); renderBridge(); } }); }
/* « ‹ » juste avant le bouton de l'étape suivante : défait un pas (27/12, sa demande). Dans la confrontation, la carte d'avant, puis l'étape d'avant. */
const ppCards = () => [...document.querySelectorAll('#cfCards [data-cq]')].filter(x => x.offsetParent).map(x => x.dataset.cq);
function ppBack() { /* [où, son nom] */
  const i = P_STEPS.findIndex(s => s[0] === pTab), pv = P_STEPS[i - 1]; if (!pv) return null;
  if (pTab === 'test' && notExecuted()) { const S = ppCards(), at = CF.open ? S.indexOf(CF.open) : Object.values(cfDone()).some(Boolean) ? S.length : 0; if (at > 0) return ['cf:' + S[at - 1], 'la carte d’avant']; }
  return [pv[0], pv[2]];
}
function ppPrevSync() { const b = $('ppPrev'), w = ppBack(); b.classList.toggle('hide', !w); if (w) { setHtml(b, hmIc('go')); b.setAttribute('aria-label', 'Revenir : ' + w[1]); } }
$('ppPrev').onclick = () => { const w = ppBack(); if (!w) return; ordVib(8); if (document.activeElement) document.activeElement.blur(); if (w[0].startsWith('cf:')) { cfGo(w[0].slice(3)); ppSync(); } else setPTab(w[0], true); };
$('ppNext').onclick = () => { ordVib(8); const to = $('ppNext').dataset.to; if (to.startsWith('cf:')) { cfStep(to.slice(3)); return; } setPTab($('ppNext').dataset.to, true); };
$('pdMissing').addEventListener('click', e => {
  const l = e.target.closest('[data-gotol]')?.dataset.gotol, T = { 'ce que tu attends': ['levels', '#fuWait'], mode: ['levels', '.pp-mode'], 'type d’entrée': ['read', '#scnChips'], 'scénario': ['read', '.fold[data-fold=tAnticip]'] }[l]; if (!T) return;
  e.stopImmediatePropagation(); ordVib(8); setPTab(T[0], pTab !== T[0]); if (l === 'scénario') { toggleFold('tAnticip', true); return; }
  const g = $('prepPos').querySelector(T[1]); g.scrollIntoView({ block: 'center', behavior: 'smooth' }); ppFlash(g);
}, true);
function ppFlash(el) { if (!el) return; el.classList.remove('hflash'); void el.offsetWidth; el.classList.add('hflash'); setTimeout(() => el.classList.remove('hflash'), 1800); }
const ppWipe = (id, run) => { $(id).onclick = () => { const b = $(id); if (!armOnce(b)) { b.textContent = 'Toucher encore'; b.classList.add('arm'); setTimeout(() => { b._armed = 0; b.textContent = 'Vider'; b.classList.remove('arm'); }, 4000); return; } b.textContent = 'Vider'; b.classList.remove('arm'); ordVib([20, 40]); run(); window.scrollTo(0, 0); }; };
ppWipe('ppClear', () => clearT());

/* changement d'étape : l'écran glisse dans le sens du parcours et repart d'en haut */
function ppStepShown(sc, from, to, scroll, sit) {
  const O = PP_ORDER, root = $('prepPos');
  document.body.dataset.pt = to; if (to !== from && typeof flToasts === 'function') flToasts();
  const pn = root.querySelector(`.ppanel[data-pp="${to}"]`), d = O.indexOf(to) - O.indexOf(from);
  if (pn && d && scroll) { pn.style.setProperty('--dx', (d > 0 ? 22 : -22) + 'px'); pn.classList.remove('slid'); void pn.offsetWidth; pn.classList.add('slid'); }
  /* toujours en haut de la page (27/12) : avant, on visait la place des étapes à l'écran ; une fois collées en haut, elle valait « là où tu es », donc le bas */
  if (sit || (scroll && d)) { kbTimers.forEach(clearTimeout); window.scrollTo(0, 0); }
  if (dataLoaded) { if (to === 'test') updatePrepareStatus(); else ppSync(); } /* le verdict est relu à l'arrivée : il gardait « signal non écrit » d'avant la réponse */
}

/* ---------- ta situation : la même carte que l'Accueil, une seule fois, avec ce qu'elle exige ---------- */
var ppSitOpen = false;
function ppSitHtml() {
  const t0 = trades.find(x => x.id === $('tId').value), ks = sitsNow({ id: $('tId').value, created: t0 && t0.created, tLotPlan: ppV('tLotPlan'), tRisk: ppV('tRisk'), tEntryPlan: ppV('tEntryPlan'), tStop: ppV('tStop'), tInstrument: ppV('tInstrument'), tDirection: ppV('tDirection') });
  if (pauseLeft() > 0) return gageBannerHtml(); /* la pause (juste au-dessus) dit déjà tout */
  const out = [gageBannerHtml(), dayPlan() ? '' : '<div data-dplan="home"></div>']; /* rempli par renderDayPlan : ne perd pas ce que tu écris */
  if (!notExecuted() || !ks.length) return out.join('');
  const k = ks[0], more = ks.slice(1), P = dayPlan(), O = P && OBST.find(o => o[0] === P.obst), les = sitLesson(ks), mir = sitMirrorTxt(k), mp = dayMaxPos(), o = ppSitOpen, need = actAge() > cfgN('fresh');
  const rule = hmRuleNow(ks) ? P.parade || (O && O[2]) || '' : k === 'gains' ? `Lot du plan, pas plus${mp ? `. ${plur(mp, 'position')} max` : ''}. Aucun stop éloigné.` : '';
  out.push(`<div class="hw${o ? ' open' : ''}"><button type="button" class="hw-t" data-pp-sit aria-expanded="${o}">${hmIc('alert')}<b>${esc(SIT_DEF[k][1])}</b>${more.length ? `<i>+${more.length}</i>` : ''}${hmIc('down')}</button>
    ${o || !rule ? `<p>${hmNb(esc(sitSay(k)))}</p>` : ''}${rule ? `<p class="hw-r">${esc(rule)}</p>` : ''}
    ${o ? `${mir ? `<p>${mir}</p>` : ''}${les ? `<blockquote>« ${esc(les.txt)} »<small>ta leçon du ${esc(les.when)}</small></blockquote>` : ''}<div data-sitcards data-sitkeys="${ks.join(',')}">${sitCardsHtml(ks)}</div>` : ''}
    ${need ? `<div class="hw-s"><b>Ton état, là, maintenant ?</b><div class="hw-q"><button type="button" class="ok" data-l="3" data-u="1">Calme</button><button type="button" class="warn" data-l="6" data-u="5">Tendu</button><button type="button" class="bad" data-l="8" data-u="7">Chaud</button></div></div>` : `<div class="hw-s done">${hmIc('temp')}<span>État noté ${esc(ago(acts[0].date))} : <b>${isRed(acts[0]) ? 'chaud' : stTense(acts[0]) ? 'tendu' : 'calme'}</b></span><button type="button" class="linkbtn" data-goact>Changer</button></div>`}</div>`);
  return out.join('');
}
$('pStateCard').addEventListener('click', e => { if (e.target.closest('[data-pp-sit]')) { ordVib(8); ppSitOpen = !ppSitOpen; renderStateCards(); } });

/* ---------- mise en place (une fois, au chargement) ---------- */
(() => {
  ppTrackInit('pTabs', 'ptab', P_STEPS);
  /* type d'entrée : deux dessins de prix au lieu de deux mots à interpréter */
  const D = { anti: ['Sur le niveau', 'L’ordre attend le prix', '<path class="lv" d="M4 40H116"/><path d="M8 10 26 24 36 17 58 39 74 24 84 30 110 8"/><circle cx="58" cy="39" r="4.500"/>'], conf: ['Après un signal', 'Tu attends la preuve', '<path class="lv" d="M4 26H116"/><path d="M8 42 24 30 36 40 56 14 72 25 88 14 110 6"/><circle cx="72" cy="25" r="4.500"/>'] };
  const draw = (b, d) => { b.classList.add('pp-e'); b.innerHTML = `<svg viewBox="0 0 120 50" aria-hidden="true">${d[2]}</svg><b>${d[0]}</b><small>${d[1]}</small>`; };
  $('scnChips').querySelectorAll('.scn').forEach(b => { b.className = 'scn'; draw(b, D[b.dataset.sc]); });
  $('scnChips').classList.remove('chips'); $('scnChips').classList.add('pp-es');
  /* le cadre de chaque mode, sous son nom */
  const N = $('fuKindBox').querySelector('.seg'); N.querySelector('[data-v=""]').insertAdjacentHTML('afterbegin', ppIc('flag')); N.querySelector('[data-v=wait]').insertAdjacentHTML('afterbegin', ppIc('wait'));
  renderUtStrip('p');
})();
function ppModes() {
  const e = num(ppV('tEntryPlan')), st = num(ppV('tStop')), tp = num(ppV('tTarget')), r = !isTrailPlan() && [e, st, tp].every(Number.isFinite) && e !== st ? Math.abs(tp - e) / Math.abs(e - st) : NaN, cur = ppV('tMode'), out = m => { const c = styCfg(m); return Number.isFinite(r) && (Number.isFinite(c.rmin) && r < c.rmin - 1e-9 || Number.isFinite(c.rmax) && r > c.rmax + 1e-9); }, O = ['Scalping', 'Day trading', 'Swing'].filter(out);
  $('prepPos').querySelectorAll('.pp-mode [data-v]').forEach(b => { const v = b.dataset.v; b.classList.toggle('out', !cur && O.includes(v)); setHtml(b, `<b>${v}</b><small>${esc(styFrameTxt(v)).replace(/(\d)\.(\d)/g, '$1,$2').replace(' · ', '<br>')}</small>`); });
  /* ce que l'objectif exclut est pâli (souvent plusieurs modes vont, donc rien n'est proposé), toujours choisissable ; une fois choisi, ce que ce mode demande de lire et qui ne l'est pas encore */
  const miss = cur ? (UT_PRIO[cur] || []).filter(k => !(newPUT[k] || {}).trend) : [], t = cur ? miss.length ? `${cur} : ${miss.join(', ')} pas encore ${miss.length > 1 ? 'lues' : 'lue'}.` : '' : O.length ? `À ${frN(r, 1).replace(',0', '')} R, ton objectif sort du cadre ${O.join(' et ')}.` : '';
  scZDraw();
  setHtml($('utModeHint'), t ? esc(t) + (miss.length ? ' <button type="button" class="linkbtn" data-ppmiss>Les lire</button>' : '') : '');
}
$('utModeHint').addEventListener('click', e => { if (!e.target.closest('[data-ppmiss]')) return; ordVib(8); const k = (UT_PRIO[ppV('tMode')] || []).find(k => !(newPUT[k] || {}).trend); setPTab('uts', true); const b = k && utBlk('p', k); if (b) { b.scrollIntoView({ block: 'center', behavior: 'smooth' }); ppFlash(b); } });
