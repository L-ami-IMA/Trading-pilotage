/* ==========================================================================
   ÉVOLUTION (refonte du 22/12) : quatre questions, une réponse en tête de chaque écran.
   · Bilan : est-ce que je progresse ? · Règles : où est-ce que ça casse ? · Résultats : qu'est-ce que ça donne ? · Mental : qu'est-ce qui me pilote ?
   · LA PENTE = une colonne par semaine, remplie à hauteur de tes règles tenues. Jamais du nombre de trades : une semaine sans position n'est pas un trou.
   · Mêmes couleurs que le Journal (vert = règle tenue, rouge = écart, bleu = bilan à faire). Un résultat s'écrit en blanc et se lit au sens de la barre.
   · Chaque chiffre s'ouvre sur les positions qui le font. Le détail rare est replié, avec sa conclusion sur la ligne.
   ========================================================================== */
var evOpen = {}, evLanes = {}, evPick = '', evLists = {}, evB = [], evSeq = [];
const EV_I = { slope: '<path d="M4 20V14M10 20V10M16 20V12M22 20V5"/>', shield: '<path d="M12 2.500 20 6v6c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V6Z"/><path d="m8.500 12 2.500 2.500 4.500-5"/>', coin: '<path d="M3 17l5-6 4 3 8-9M15 5h5v5"/>', mind: '<path d="M9 20v-3H7a2 2 0 0 1-2-2v-2.500L3 12l2-3.500A7.500 7.500 0 1 1 17 15v5"/><path d="M12 6.500c2.500 0 3 3.500 0 4v1.500"/>', exit: '<path d="M10 4H5v16h5M9 12h11M16 8l4 4-4 4"/>', gauge: '<path d="M4 17a9 9 0 1 1 16 0M12 14l4-5"/><circle cx="12" cy="14" r="1.500"/>', stairs: '<path d="M3 20h5v-5h5v-5h5V5h4"/>', skip: '<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>' };
Object.assign(HM_I, EV_I);
const evN = (a, b) => `${a} sur ${b}`, evPc = (a, b) => b ? Math.round(100 * a / b) : null, evCap = s => String(s).replace(/^[^\wÀ-ÿ]+/, '').replace(/^./, c => c.toUpperCase());
const evAvg = L => { const v = L.map(jR).filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; }, evSum = L => L.map(jR).filter(Number.isFinite).reduce((a, b) => a + b, 0);
const evCnt = L => { const c = { ok: 0, bad: 0, wait: 0 }; L.forEach(t => c[jTone(t)]++); return { ...c, n: c.ok + c.bad }; };

/* ---------- briques ---------- */
const evHead = (h, s) => `<h2 class="eh">${hmNb(h)}</h2>${s ? `<p class="es">${hmNb(s)}</p>` : ''}`;
const evSec = (h, body, r = '') => body ? `<section class="ev-s"><h3><span>${h}</span>${r}</h3>${body}</section>` : '';
/* une ligne = une part tenue ; s'il y a des positions derrière, elle s'ouvre dessus */
function evRow(k, label, good, n, o = {}) {
  const bad = o.list || [], op = bad.length && evOpen[k]; evLists[k] = bad;
  const in1 = `<span class="er-t"><b>${label}</b><em>${o.txt || evN(good, n)}</em>${bad.length ? hmIc('down') : ''}</span>${o.nobar ? '' : `<span class="er-b ${n ? o.cls || '' : 'nul'}"><i style="width:${evPc(good, n) || 0}%"></i></span>`}${o.sub ? `<small>${o.sub}</small>` : ''}`;
  return `<div class="er-w${op ? ' open' : ''}">${bad.length ? `<button type="button" class="er" data-ev-open="${k}" aria-expanded="${!!op}">${in1}</button>` : `<div class="er">${in1}</div>`}${op ? evListHtml(bad) : ''}</div>`;
}
function evListHtml(L) {
  const rv = new Set(), S = [...L].sort((a, b) => execTsOf(b) - execTsOf(a));
  return `<div class="ev-l">${S.slice(0, 8).map(t => jRow(t, rv)).join('')}${S.length > 8 ? `<p>et ${S.length - 8} plus ancienne${S.length > 9 ? 's' : ''}</p>` : ''}</div>`;
}
/* face à face : la couleur dit la règle, le côté de la barre dit le résultat */
function evDuel(cap, la, A, lb, B, rule) {
  if (A.length < CMP_MIN || B.length < CMP_MIN) return (A.length || B.length) ? { miss: cap } : null;
  const a = evAvg(A), b = evAvg(B); if (!Number.isFinite(a) || !Number.isFinite(b)) return { miss: cap };
  const mx = Math.max(Math.abs(a), Math.abs(b), 0.5), bar = (l, v, n, c) => `<div class="ed-r"><span>${l}<small>${n}</small></span><i class="${c}"><u style="${v >= 0 ? 'left' : 'right'}:50%;width:${(50 * Math.abs(v) / mx).toFixed(1)}%"></u></i><b>${rR(v)}</b></div>`;
  return { luck: rule && b > 0, html: `<div class="ed"><h4>${cap}</h4>${bar(la, a, A.length, rule ? 'ok' : 'neu')}${bar(lb, b, B.length, rule ? 'bad' : 'neu')}</div>` };
}
function evDuels(D, note) {
  const L = D.filter(Boolean), ok = L.filter(x => x.html), miss = L.filter(x => x.miss).map(x => x.miss.toLowerCase());
  if (!ok.length && !miss.length) return '';
  return `${ok.length ? `<div class="ev-c">${ok.map(x => x.html).join('')}</div>` : ''}${ok.some(x => x.luck) ? `<p class="en">Quand le côté rouge gagne quand même, c’est de la chance\u00a0: la règle tient.</p>` : ''}${miss.length ? `<p class="en">Il faut ${CMP_MIN} positions de chaque côté pour comparer. ${ok.length ? 'Pas encore assez pour' : 'Bientôt visibles'}\u00a0: ${esc(miss.join(', '))}.</p>` : note || ''}`;
}
/* un repli : sa conclusion se lit sans l'ouvrir */
function evLane(k, ic, tn, title, sub) {
  const el = $('ev-' + k); if (!el) return; const hide = !title; el.classList.toggle('hide', hide); if (hide) return;
  el.className = `hl ${tn}${evLanes[k] ? ' open' : ''}`; el.querySelector('.hl-w').inert = !evLanes[k];
  setHtml(el.querySelector('.hl-h'), `<span class="hl-i">${hmIc(ic)}</span><span class="hl-t"><b>${title}</b><small>${sub}</small></span>${hmIc('down')}`); el.querySelector('.hl-h').setAttribute('aria-expanded', !!evLanes[k]);
}

/* ---------- la pente ---------- */
function evBuckets(L, from) {
  const now = Date.now(), day = 864e5, B = [];
  if (ePer === 7) { for (let i = 6; i >= 0; i--) { const d = new Date(now - i * day); B.push({ k: dayOf(+d), l: d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''), t: jDayLab(dayOf(+d)) }); } }
  const first = L.length ? Math.min(...L.map(closeTsOf)) : now, start = ePer ? from : first, span = (now - start) / day, mode = ePer === 7 ? 'd' : span > 126 ? 'm' : 'w', key = ts => { if (mode === 'd') return dayOf(ts); const d = mode === 'w' ? jMon(ts) : new Date(new Date(ts).getFullYear(), new Date(ts).getMonth(), 1, 12); return dayOf(+d); };
  if (mode !== 'd') for (let d = mode === 'w' ? jMon(start) : new Date(new Date(start).getFullYear(), new Date(start).getMonth(), 1, 12); +d <= now;) {
    const e = new Date(+d + 6 * day), sm = d.getMonth() === e.getMonth(); B.push({ k: dayOf(+d), l: mode === 'm' ? d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '') : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), t: mode === 'm' ? evCap(d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })) : +jMon(now) === +d ? 'Cette semaine' : `${d.toLocaleDateString('fr-FR', sm ? { day: 'numeric' } : { day: 'numeric', month: 'short' })} au ${e.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}` });
    if (mode === 'w') d.setDate(d.getDate() + 7); else d.setMonth(d.getMonth() + 1);
  }
  B.forEach(b => { b.T = []; }); L.forEach(t => { const b = B.find(x => x.k === key(closeTsOf(t))); if (b) b.T.push(t); });
  while (mode !== 'd' && B.length > 1 && !B[0].T.length) B.shift(); /* la période commence rarement un lundi */
  return B.map(b => ({ ...b, ...evCnt(b.T), one: b.T.filter(t => evOne(t) >= 0).length }));
}
function evSlope(B) {
  return `<div class="es-g" id="evSlope" style="--n:${B.length}">${B.map((b, i) => `<div class="es-c${evPick === 'b' + i ? ' on' : ''}" data-evb="${i}"><span class="${b.ok ? '' : 'z'}">${B.length <= 7 && b.n ? `${b.ok}/${b.n}` : ''}</span><i class="${b.n ? '' : b.wait ? 'wait' : 'rest'}">${b.one ? `<u class="po" style="height:${100 * (b.ok + b.one) / b.n}%"></u>` : ''}${b.n ? `<u style="height:${100 * b.ok / b.n}%"></u>` : ''}</i><small>${B.length <= 7 || i === 0 || i === B.length - 1 || (B.length <= 16 && i % 3 === 0 && i < B.length - 2) ? b.l : ''}</small></div>`).join('')}</div>`;
}
function evSlopeCap() {
  const b = evPick[0] === 'b' && evB[+evPick.slice(1)];
  if (!b) return '<p class="ec-l"><span><i class="jd-o ok"></i>tenues</span>' + (evB.some(x => x.one) ? '<span><i class="jd-o po"></i>à une règle près</span>' : '') + '<span><i class="jd-o bad"></i>écarts</span>' + (evB.some(x => x.wait && !x.n) ? '<span><i class="jd-o wait"></i>bilan à faire</span>' : '') + '</p>';
  const N = {}; b.T.flatMap(jBroke).forEach(x => { N[x] = (N[x] || 0) + 1; }); const br = Object.entries(N).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([x, n]) => `${x.toLowerCase()} ${n} fois`); /* les deux causes qui pèsent, comptées */
  return `<p class="ec-p"><b>${esc(b.t)}</b><span>${b.n ? `${evN(b.ok, b.n)} dans tes règles${b.one ? `, ${b.one} à une règle près` : ''}, ${rR(evSum(b.T))}` : b.wait ? `${plur(b.wait, 'bilan')} à faire` : 'Aucune position'}${br.length ? `<br>${esc(br.join(', ').replace(/^./, c => c.toUpperCase()))}` : ''}</span></p>${b.T.length ? `<button type="button" class="ec-v" data-ev-wk aria-expanded="${!!evOpen.wk}">${evOpen.wk ? 'Fermer' : 'Voir'}</button>` : ''}`;
}
/* la semaine ouverte vient à l'écran SOUS les onglets collants : la date et « Fermer » restent visibles */
function evSeeWk() { const r = $('evCap').getBoundingClientRect(), z = $('evWk').getBoundingClientRect().bottom, bot = bottomObstacle() - 14, top = $('eTabs').getBoundingClientRect().bottom + 8, y = Math.min(z - bot, r.top - top); if (y > 4) scrollTo({ top: scrollY + y, behavior: 'smooth' }); }
/* les positions de la barre touchée, juste dessous */
const evWk = () => { const b = evPick[0] === 'b' && evB[+evPick.slice(1)]; return b && evOpen.wk && b.T.length ? evListHtml(b.T) : ''; };
/* ce qui casse le plus parmi les 5 règles. « À une règle près » = UN seul écart ET le bilan fait : sans sa réponse sur le plan, on ne peut pas le dire (`evAsk`) */
const EV_LEV = ['pas de fiche avant d’entrer', 'le stop éloigné', 'le lot dépassé', 'un renfort hors règle', 'le plan pas suivi'];
const evBk = t => { const P = processScore(t); return P.items.map(([, o], i) => !o && !(i === 4 && P.pending) ? i : -1).filter(i => i >= 0); };
const evOne = t => { const k = evBk(t); return k.length === 1 && !processScore(t).pending ? k[0] : -1; };
const evAsk = t => processScore(t).pending && evBk(t).length === 1;
const evNoF = t => t.source === 'retro' || !t.snapshot || !!t.snapshot.legacy || !t.snapshot.preExec; /* vraiment sans fiche, pas « hors de tes limites » */
function evLever(L) { const K = L.map(evBk).filter(x => x.length), R = [0, 1, 2, 3, 4].map(i => ({ i, n: K.filter(x => x.includes(i)).length, t: i || L.every(t => !evBk(t).includes(0) || evNoF(t)) ? EV_LEV[i] : 'la préparation' })).sort((a, b) => b.n - a.n); return K.length && R[0].n ? { ...R[0], of: K.length } : null; }

/* ---------- 1. Bilan ---------- */
function evBilan(done, prev, from) {
  const C = evCnt(done), P = evCnt(prev), p = evPc(C.ok, C.n), q = P.n >= 3 && C.n >= 3 ? evPc(P.ok, P.n) : null;
  /* le titre dit la même chose que le dessin : 2ᵉ moitié de la période face à la 1ʳᵉ ; la période d'avant est donnée à côté */
  const E = done.filter(t => jTone(t) !== 'wait'), m = E.length >> 1, A = evCnt(E.slice(0, m)), B = evCnt(E.slice(m)), d = C.n >= 6 ? evPc(B.ok, B.n) - evPc(A.ok, A.n) : null;
  /* la dernière barre va dans l'autre sens que la moyenne : le titre le dit, sinon il contredisait le dessin (29/12) */
  evB = evBuckets(done, from); const Z = evB.filter(b => b.n), z = Z[Z.length - 1], y = Z[Z.length - 2], up = z && y && z.n > 1 ? (z.ok / z.n >= y.ok / y.n + .2 && z.ok / z.n >= .8 ? true : z.ok / z.n <= y.ok / y.n - .2 && z.ok / z.n < .6 ? false : null) : null;
  const h = !C.n ? 'Ta pente se dessinera ici' : p === 100 ? 'Tes règles tiennent' : d === null ? `${evN(C.ok, C.n)} dans tes règles` : d >= 10 ? up === false ? 'Mieux, puis un écart' : (q !== null && p < q ? 'Tu remontes' : 'Tu progresses') : d <= -10 ? (up ? 'Un creux, puis tu repars' : 'Ta discipline baisse') : p >= 85 ? 'Tu tiens bon' : p >= 50 ? 'Ta discipline est stable' : `${evN(C.ok, C.n)} dans tes règles`; /* « stable » à 1 sur 29 ne disait rien (28/12) : le chiffre, puis le levier */
  const LV = p !== null && p < 50 ? evLever(done) : null, bas = h.startsWith(evN(C.ok, C.n)), lev = LV && LV.n >= LV.of / 2 && LV.of >= 3 ? `Ce qui casse le plus : ${LV.t}, ${LV.n} fois sur ${LV.of}.` : '';
  const s = !C.n ? 'Dès ta première position clôturée avec son bilan.' : p === 100 ? `${plur(C.n, 'position')}, aucun écart.${q !== null && q < 100 ? ` Les ${ePer} jours d’avant : ${evN(P.ok, P.n)}.` : ''}`
    : [d === null || bas ? '' : `${evN(C.ok, C.n)} dans tes règles`, q !== null ? `${d === null || bas ? 'C’était ' : 'contre '}${evN(P.ok, P.n)} les ${ePer} jours d’avant` : ''].filter(Boolean).join(', ') + (d === null && q === null ? 'Encore quelques positions pour voir ta tendance' : '');
  const S = [s && !/\.$/.test(s) ? s + '.' : s, lev].filter(Boolean).join(' ');
  setHtml($('evTop'), `${evHead(h, S)}${C.n || C.wait ? `<div data-noswipe>${evSlope(evB)}</div><div id="evCap" class="ec">${evSlopeCap()}</div><div id="evWk">${evWk()}</div>` : ''}`);
  setHtml($('evWork'), evWorkHtml(C)); setHtml($('evModel'), evModel()); evCommit(); setHtml($('evStairs'), evStairs());
}
/* ce que ce point faible a coûté, en R ; s'il a rapporté, on le dit aussi : c'est de la chance */
function evCost(L) {
  const V = L.filter(t => isClosed(t) && Number.isFinite(jR(t))), s = evSum(V); if (V.length < 2) return '';
  const q = `Ces ${V.length} positions`; return `<p class="ew-c">${s < -0.2 ? `${q} t’ont coûté <b>${rR(Math.abs(s)).replace('+', '')}</b>.` : s > 0.2 ? `${q} ont rapporté <b>${rR(s)}</b>. C’est de la chance\u00a0: la règle tient.` : `${q} n’ont presque rien changé (<b>${rR(s)}</b>). La règle tient quand même.`}</p>`;
}
/* le même point faible que sur l'Accueil (topWeakness), sur la période choisie, avec quoi faire et les positions concernées */
function evWorkHtml(C) {
  if (C.n < 3) return '';
  const w = topWeakness(ePer), W = w && WEAK.find(x => x[0] === w.label);
  if (!W) return evSec('À travailler en premier', `<div class="ev-c ev-w ok">${hmIc('ok')}<b>Rien qui revienne assez souvent</b><p>Garde le même cadre.</p></div>`);
  const L = trades.filter(t => (!ePer || closeTsOf(t) >= Date.now() - ePer * 864e5)).filter(weakBase(w.label)).filter(W[1]); evLists.work = L; const RE = evReach(w.label, L, C);
  return evSec('À travailler en premier', `<div class="ev-c ev-w"><b>${esc(evCap(w.label.replace(/\s*\([^)]*\)/, '')))}</b><div class="ew-d" aria-label="${w.n} fois sur ${w.total}">${w.total <= 14 ? Array.from({ length: w.total }, (_, i) => `<i class="${i < w.n ? 'on' : ''}"></i>`).join('') : ''}<em>${w.n} fois sur ${w.total}</em></div>${RE[0]}${evCost(L)}<p>${esc(W[2])}</p>${RE[1]}<button type="button" class="ew-b" data-ev-open="work" aria-expanded="${!!evOpen.work}">${evOpen.work ? 'Refermer' : L.length > 1 ? `Voir ces ${L.length} positions` : 'Voir cette position'}${hmIc('down')}</button>${evOpen.work ? evListHtml(L) : ''}</div>`);
}
/* ce que ce SEUL geste aurait changé, compté sur ses positions (la part se voit dans la pente) ; et celles où il ne manque que sa réponse */
const EV_WR = { 'position saisie après coup': 0, 'stop éloigné après l’entrée': 1, 'plan non respecté': 4 };
const EV_IF = { 0: 'Avec une fiche avant', 1: 'Le stop laissé en place', 4: 'Le plan suivi' };
function evReach(label, L, C) {
  const i = EV_WR[label], n = i === undefined ? 0 : L.filter(t => evOne(t) === i).length, M = i === undefined ? [] : L.filter(t => evAsk(t) && evBk(t)[0] === i), o = !!evOpen.ask; evLists.ask = M;
  return [n && C.n ? `<p class="ew-s">${EV_IF[i]} : <b>${evN(C.ok + n, C.n)}</b> au lieu de ${C.ok}.</p>` : '', M.length ? `<button type="button" class="ew-q" data-ev-open="ask" aria-expanded="${o}"><span>${M.length > 1 ? `Sur ${M.length} positions, il manque` : 'Sur une position, il manque'} ta réponse : plan respecté ?</span>${hmIc('down')}</button>${o ? evListHtml(M) : ''}` : ''];
}
/* la dernière position où tout a tenu : ce qu'il sait déjà faire. Choisie par la date, jamais par le gain. */
function evModel() {
  const L = trades.filter(t => isClosed(t) && jTone(t) === 'ok').sort((a, b) => closedTs(b) - closedTs(a)), t = L[0]; if (!t) return '';
  return evSec('À refaire', `<button type="button" class="ev-m" data-ev-t="${t.id}"><i>${hmIc('ok')}</i><span><b>${esc(t.tInstrument || '—')} ${jArw(t.tDirection)}<small>${esc(jDayLab(dayOf(closeTsOf(t))))}</small></b><small>Tes 5 règles tenues, du début à la fin</small></span>${hmIc('go')}</button>`, L.length > 1 ? `<small>la dernière de ${L.length}</small>` : '');
}
/* une seule règle à la fois, comptée en occasions : 10 cases, acquise à 9 (37-apprendre.js) */
function evCommit() {
  if (document.activeElement && document.activeElement.id === 'weekCommit') return;
  const c = settings.commit || null, st = commitStatus(c), sug = commitSuggest(), hist = (settings.commitHist || []).slice(-4).reverse(), run = st && !st.over, w = topWeakness(ePer), W = w && WEAK.find(x => x[0] === w.label);
  const pick = run ? c.rule : sug ? sug.R[0] : '', lead = sug ? sug.R : ruleOf(pick), chip = R => `<button type="button" class="jx${R[0] === pick ? ' on' : ''}" data-cm="${R[0]}">${esc(R[2])}</button>`;
  const form = `<div id="cmRules">${lead ? `${sug ? `<small>La règle que tu as le moins tenue : ${sug.bad} fois cassée sur ${sug.n} en 30 jours</small>` : ''}<div class="cm-l">${chip(lead)}</div><details class="cm-more"><summary>Une autre règle</summary><div class="cm-l">${COMMIT.filter(R => R !== lead).map(chip).join('')}</div></details>` : `<div class="cm-l">${COMMIT.map(chip).join('')}</div>`}</div>
    <label for="weekCommit">Comment tu vas t’y prendre (facultatif)</label><textarea id="weekCommit" rows="2" placeholder="${esc(W ? W[2] : 'Si je veux éloigner mon stop, je clôture et je repars d’une fiche.')}">${esc(run ? c.text || '' : '')}</textarea>
    <button type="button" id="weekSave" class="ew-go">${run ? 'Changer de règle' : 'C’est ma règle'}</button>`;
  const dots = st ? `${glCells(st.W)}<p>${st.over ? '<b>Acquise.</b> Ses rappels se taisent. Ils reviendront au premier écart.' : !st.of ? 'Comptée dès ta prochaine position.' : `Encore ${st.left} fois et elle est acquise. Un écart ne remet pas tout à zéro.`}</p>` : '', AQ = acqList().filter(R => !st || R !== st.R);
  const H = `${st ? `<b>${esc(st.R[2])}</b>${c.text ? `<p>« ${esc(c.text)} »</p>` : ''}${dots}${st.wait ? `<p>${plur(st.wait, 'position')} à évaluer au bilan.</p>` : ''}${st.broke.length ? `<div class="cm-l">${st.broke.slice(0, 3).map(t => `<button type="button" class="jx" data-ev-t="${t.id}">${esc(t.tInstrument || '—')}, ${esc(new Date(execTsOf(t)).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }))}</button>`).join('')}</div>` : ''}` : `<b>Une seule règle, jusqu’à ce qu’elle soit acquise</b>`}
    ${run ? `<details class="cm-edit"><summary>Changer</summary>${form}</details>` : `${st ? '<p>Choisis la suivante :</p>' : ''}${form}`}
    ${AQ.length ? `<p class="cm-h">Déjà acquises : ${AQ.map(R => esc(R[2].toLowerCase())).join(' ; ')}.</p>` : ''}${hist.length ? `<p class="cm-h">Avant : ${hist.map(h => { const R = ruleOf(h.rule); return R ? `${esc(R[2].toLowerCase())} ${h.of ? evN(h.kept, h.of) : '(aucune position)'}` : ''; }).filter(Boolean).join(' ; ')}.</p>` : ''}`;
  const box = $('evCommit'), was = box.querySelector('.cm-edit')?.open;
  setHtml(box, evSec('Ta règle du moment', `<div class="ev-c ev-k ${st && st.broke.length ? 'bad' : ''}">${H}</div>`, AQ.length ? `<small>${plur(AQ.length, 'acquise')}</small>` : '')); if (was && box.querySelector('.cm-edit')) box.querySelector('.cm-edit').open = true;
}
async function evCommitSave() {
  const rule = $('cmRules').querySelector('.on')?.dataset.cm; if (!rule) { toast('Choisis une règle.', true); return; }
  const text = $('weekCommit').value.trim(), prev = settings.commit, st = commitStatus(prev);
  if (st && !st.over && prev.rule === rule && (prev.text || '') === text) { toast('C’est déjà ta règle du moment.'); return; }
  if (st && !st.over && prev.rule !== rule && st.of && !armOnce($('weekSave'))) { $('weekSave').textContent = `Tu en es à ${st.kept} sur ${st.of}. Lâcher quand même ?`; ordVib(20); return; } /* changer reste possible, mais on voit ce qu'on laisse */
  if (st && prev.rule === rule && !st.over) { try { await patchSettings({ commit: { ...prev, text } }); document.activeElement?.blur(); toast('Noté.'); $('evCommit').dataset.h = ''; renderEvolution(); renderHome(); } catch (err) { toast('Erreur : ' + err.message, true); } return; } /* seule la phrase change : le compte continue */
  const hist = [...(settings.commitHist || [])];
  if (st) hist.push({ rule: prev.rule, text: prev.text || '', since: prev.since, kept: st.kept, of: st.of, changed: !st.over }); /* l'ancien est archivé avec son score réel */
  try {
    await patchSettings({ commit: { rule, text, since: new Date().toISOString() }, commitHist: hist.slice(-12), weekly: ruleOf(rule)[2] + (text ? ' · ' + text : '') });
    document.activeElement?.blur(); ordVib([20, 40, 20]); toast('Ta règle du moment : ' + ruleOf(rule)[2].toLowerCase() + '.'); $('evCommit').dataset.h = ''; renderEvolution(); renderHome();
  } catch (err) { toast('Erreur : ' + err.message, true); }
}
/* l'escalier : le droit qui se gagne (le compteur des 20 trades propres est sur l'Accueil) */
function evStairs() {
  const X = expoLadder(); if (!X) return '';
  const n = EXPO_T.length, W = 340, H = 104, w = W / n, y = i => H - 14 - (H - 40) * (i + 1) / n, f = v => v.toFixed(1);
  const S = EXPO_T.map((_, i) => `<rect x="${f(i * w + 1.5)}" y="${f(y(i))}" width="${f(w - 3)}" height="${f(H - 14 - y(i))}" rx="4" class="${i <= X.lvl ? 'on' : i === X.lvl + 1 ? 'nx' : ''}"/>`).join(''), cx = X.lvl * w + w / 2;
  const H6 = X.hist.filter(h => h.to !== h.from).slice(-4).reverse(), Z = X.hist.filter(h => h.to === h.from), zw = {}; Z.forEach(h => { zw[h.why] = (zw[h.why] || 0) + 1; }); const zt = Object.entries(zw).sort((a, b) => b[1] - a[1])[0]; /* cinq « Compteur à zéro » de suite décourageaient sans rien apprendre (28/12) */
  return evSec('Ton droit d’exposition', `<div class="ev-c ev-x"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Palier ${X.lvl + 1} sur ${n}">${S}<circle cx="${f(cx)}" cy="${f(y(X.lvl) - 9)}" r="6"/><text x="${f(Math.max(16, cx))}" y="${H}" text-anchor="middle" class="on">${fpct(X.pct).replace(' %', '')}</text>${X.lvl < n - 1 ? `<text x="${f(W - w / 2)}" y="${H}" text-anchor="middle">${fpct(EXPO_T[n - 1]).replace(' %', '')}</text>` : ''}</svg>
    <p><b>${fpct(X.pct)} du compte, ${Math.round(X.eur)} ${cuS()} par trade.</b> ${X.next ? `La marche suivante : ${fpct(X.next)}.` : 'C’est la dernière marche.'}</p>
    ${H6.length || Z.length ? `<ul>${H6.map(h => `<li class="${h.to > h.from ? 'ok' : 'bad'}"><small>${esc(new Date(h.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}</small><span>${h.to > h.from ? `Monté à ${fpct(EXPO_T[h.to])}` : `Descendu à ${fpct(EXPO_T[h.to])}`}<em>${esc(h.why)}</em></span></li>`).join('')}${Z.length ? `<li class="z"><small>${esc(new Date(Z[Z.length - 1].at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}</small><span>Compteur reparti à zéro${Z.length > 1 ? ` ${Z.length} fois` : ''}<em>${Z.length > 1 ? 'le plus souvent : ' : ''}${esc(zt[0])}</em></span></li>` : ''}</ul>` : ''}</div>`, '<button type="button" class="ev-lk" data-exi>Les règles</button>');
}

/* ---------- 2. Règles ---------- */
const EV_R5 = ['Préparée, dans tes limites', 'Stop jamais éloigné', 'Lot prévu respecté', 'Renforts conformes', 'Plan suivi jusqu’au bout'], EV_R5S = ['la préparation', 'le stop', 'le lot', 'les renforts', 'le plan'];
function evRules(PE, done) {
  if (!PE.length) { ['evRTop', 'evRSig', 'evRSit', 'evRead'].forEach(k => setHtml($(k), k === 'evRTop' ? evHead('Aucune position sur cette période', 'Tes 5 règles se lisent ici dès ta première entrée.') : '')); return; }
  const S = PE.map(t => [t, processScore(t).items]), R = [0, 1, 2, 3, 4].map(i => { const L = S.filter(([t]) => i !== 4 || t.close?.plan); return { i, n: L.length, bad: L.filter(([, I]) => !I[i][1]).map(([t]) => t) }; });
  const worst = [...R].sort((a, b) => b.bad.length - a.bad.length)[0], nb = R.filter(r => r.bad.length).length;
  const nb5 = PE.filter(t => isClosed(t) && !t.close?.plan).length; /* le plan ne se juge qu'au bilan (01/01) */
  setHtml($('evRTop'), evHead(!worst.bad.length ? nb5 ? 'Aucun écart pour l’instant' : 'Tes 5 règles tiennent' : `Ça casse surtout sur ${EV_R5S[worst.i]}`, !worst.bad.length ? nb5 ? `${plur(PE.length, 'position')}, ${plur(nb5, 'bilan')} à faire : le plan n’est pas encore jugé.` : `${plur(PE.length, 'position')} sur la période, aucun écart.` : nb < 5 ? `${5 - nb} règle${nb < 4 ? 's' : ''} sur 5 sans un seul écart.` : '')
    + `<div class="ev-c">${R.map(r => evRow('r' + r.i, EV_R5[r.i], r.n - r.bad.length, r.n, { list: r.bad, txt: r.n ? evN(r.n - r.bad.length, r.n) : '—' })).join('')}</div>`);
  /* autres habitudes à surveiller : seulement celles qui ont des cas */
  const sty = PE.map(t => [t, styleCheck(t)]).filter(([, r]) => r.mode), sB = sty.filter(([, r]) => r.dir === 'up' || r.dir === 'down' || r.relabel), lat = PE.filter(t => t.tLatent === 'profit'), gave = lat.filter(t => ['gave', 'lost'].includes(t.tSecure)), rec = PE.filter(t => riskContext(toTs(t.tExecAt || t.tDate || t.created), t.id).length), imp = PE.filter(t => t.tPrep === 'impulse'), unp = PE.filter(addUnplanned), xi = exposureInfo();
  const up = sB.filter(([, r]) => r.dir === 'up').length, dn = sB.filter(([, r]) => r.dir === 'down').length;
  const sig = [['sty', 'Durée hors de ton style', sB.map(x => x[0]), sty.length, [up ? `${up} trop longue${up > 1 ? 's' : ''}` : '', dn ? `${dn} trop courte${dn > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ')], ['gave', 'Gains rendus au marché', gave, lat.length, 'parmi tes positions passées en profit'], ['rec', 'Entrées juste après une perte ou une émotion', rec, PE.length, Number.isFinite(evSum(rec.filter(isClosed))) && rec.some(isClosed) ? `${rR(evSum(rec.filter(isClosed)))} au total` : ''], ['imp', 'Entrées impulsives', imp, PE.length, ''], ['unp', 'Renforts non prévus', unp, PE.length, '']];
  const on = sig.filter(x => x[2].length), off = sig.filter(x => !x[2].length).map(x => x[1].toLowerCase());
  setHtml($('evRSig'), evSec('À surveiller', on.length || (xi && xi.drift) ? `<div class="ev-c">${xi && xi.drift ? evRow('xi', 'Risque en hausse', 0, 1, { nobar: 1, txt: `+${Math.round((xi.ratio - 1) * 100)} %`, sub: `tes 5 dernières positions : ${esc(xi.last)}, d’habitude ${esc(xi.med)}` }) : ''}${on.map(([k, l, L, n, s]) => evRow(k, l, L.length, n, { list: L, cls: 'bad', sub: esc(s) })).join('')}</div>${off.length ? `<p class="en">Rien à signaler : ${esc(off.join(', '))}.</p>` : ''}` : '<p class="en">Rien à signaler : ni gains rendus, ni entrée impulsive, ni durée hors de ton style.</p>'));
  setHtml($('evRSit'), evSits()); setHtml($('evRead'), evReadHtml(done));
}
/* tes situations à risque : calculées sur les faits (heures, résultats), toutes périodes confondues */
function evSits() {
  const D = trades.filter(t => isClosed(t) && !processScore(t).pending); if (D.length < 5) return '';
  const m = L => ({ n: L.length, ok: L.filter(t => jTone(t) === 'ok').length, bad: L.filter(t => jTone(t) === 'bad'), r: evAvg(L) }), rs = x => Number.isFinite(x.r) ? `${rR(x.r)} par position` : '', rows = SIT_ORDER.map(k => ({ l: SIT_DEF[k][1], ...m(D.filter(t => sitsOfTrade(t).includes(k))) })).filter(x => x.n >= 3).sort((a, b) => a.ok / a.n - b.ok / b.n), base = m(D.filter(t => !sitsOfTrade(t).length));
  if (!rows.length) return '';
  return evSec('Quand tu tiens le moins', `<div class="ev-c">${rows.map((x, i) => evRow('s' + i, esc(x.l), x.ok, x.n, { list: x.bad, sub: rs(x) })).join('')}${base.n >= 3 ? evRow('sc', 'Quand tout est calme', base.ok, base.n, { list: base.bad, sub: rs(base) }) : ''}</div>`, '<small>depuis le début</small>');
}
/* ta lecture du marché : violet, pour ne pas la confondre avec la discipline */
function evReadHtml(done) {
  const N = { read: 'Lecture d’ensemble', anticip: 'Anticipation', confirm: 'Signal attendu', exec: 'Endroit et moment', redo: 'Je referais pareil' };
  const R = Object.entries(DQ).map(([k, [, mp]]) => { const v = done.map(t => mp[t.close?.[k]]).filter(x => x !== undefined && x !== null); return { l: N[k], n: v.length, p: v.length ? 100 * v.reduce((a, b) => a + b, 0) / v.length : 0 }; }).filter(x => x.n).sort((a, b) => a.p - b.p);
  if (!R.length) return '';
  const Q = done.map(t => [t, quadOf(t)]).filter(x => x[1]), c = k => Q.filter(([, q]) => q.k === k).length, qR = k => evSum(Q.filter(([, q]) => q.k === k).map(x => x[0])), few = R[0].n < 3, G = [['both', 'Bonne lecture'], ['tech', 'Lecture à revoir'], ['behav', 'Bonne lecture'], ['none', 'Lecture à revoir']], mx = Math.max(1, ...G.map(([k]) => c(k)));
  return evSec('Ta lecture du marché', `<div class="ev-c vi">${!few && R.length > 1 ? `<p class="ev-q">À travailler : <b>${R[0].l.toLowerCase()}</b>. Ton point fort : <b>${R[R.length - 1].l.toLowerCase()}</b>.</p>` : ''}${R.map(x => `<div class="er"><span class="er-t"><b>${x.l}</b><em>${Math.round(x.p)} %</em></span><span class="er-b vi"><i style="width:${x.p.toFixed(0)}%"></i></span></div>`).join('')}</div>
    ${Q.length >= 2 ? `<div class="ev-c eq"><div class="eq-g">${['Règles tenues', 'Règles cassées'].map((l, r) => `<small>${l}</small>${G.slice(r * 2, r * 2 + 2).map(([k, t]) => { const n = c(k); return `<div class="${r ? 'bad' : 'ok'}${n ? '' : ' z'}"><i style="width:${n ? Math.round(20 + 34 * Math.sqrt(n / mx)) : 8}px"></i><b>${n}</b><span>${t}</span>${n ? `<em>${rR(qR(k))}</em>` : ''}</div>`; }).join('')}`).join('')}</div>${(() => { const top = ['behav', 'none', 'tech'].map(k => [k, c(k)]).sort((a, b) => b[1] - a[1])[0]; return `<p class="en">${top[1] ? esc(QUAD[top[0]][3]) : 'Règles tenues et bonnes lectures : continue.'}${qR('behav') + qR('none') > 0.2 ? ' Un gain en cassant tes règles reste de la chance.' : ''}</p>`; })()}</div>` : ''}`);
}

/* ---------- 3. Résultats ---------- */
function evResults(done, prev) {
  const L = done.filter(t => Number.isFinite(jR(t))).sort((a, b) => closeTsOf(a) - closeTsOf(b)); evSeq = L;
  if (!L.length) { setHtml($('evCTop'), evHead('Pas encore de résultat sur cette période', 'Tes positions clôturées dessineront deux lignes : tes règles, et le reste.')); setHtml($('evPt'), ''); setHtml($('evCDuel'), rcHtml(ePer ? Date.now() - ePer * 864e5 : 0) + mtHtml()); return; }
  const R = L.map(jR), n = R.length, tot = evSum(L), ok = L.filter(t => jTone(t) !== 'bad'), bad = L.filter(t => jTone(t) === 'bad'), g = evSum(ok), b = evSum(bad);
  const h = bad.length ? `Tes règles : ${rR(g)}. Tes écarts : ${rR(b)}` : `${rR(tot)} en suivant tes règles`;
  const s = !bad.length ? `${plur(n, 'position')}, aucun écart.` : b < -0.2 ? `Sans tes écarts, tu serais à ${rR(g)} au lieu de ${rR(tot)}.` : b > 0.2 ? 'Tes écarts ont payé cette fois. C’est de la chance, ne compte pas dessus.' : `${rR(tot)} au total.`;
  setHtml($('evCTop'), `${evHead(h, s)}<div data-noswipe>${evLines(L)}</div><div id="evCap2" class="ec">${evLineCap()}</div>${evFacts(L, R, tot, prev)}`);
  const pl = v => done.filter(t => v.includes(t.close.plan)), sd = done.map(t => [t, styleCheck(t)]).filter(([, r]) => r.mode && Number.isFinite(r.dur));
  setHtml($('evCDuel'), rcHtml(ePer ? Date.now() - ePer * 864e5 : 0) + mtHtml() + evSec('Ce qui paie', evDuels([
    evDuel('Plan', 'Suivi', pl(['yes']), 'Pas suivi', pl(['no', 'partial']), 1), evDuel('Préparation', 'Avec fiche', done.filter(t => t.source !== 'retro'), 'Sans fiche', done.filter(t => t.source === 'retro'), 1),
    evDuel('Faits et plan', 'Vert', done.filter(t => fxParse(t.tFx).v === 2 && fxParse(t.tFx).vd === 'g'), 'Exception', done.filter(isExcT), 1), evDuel('Avantage', 'Fort', done.filter(t => t.tProba === 'high' && fxParse(t.tFx).v !== 2), 'Faible', done.filter(t => ['low', 'casino'].includes(t.tProba)), 1), evDuel('Durée', 'Dans ton style', sd.filter(([, r]) => !r.drift).map(x => x[0]), 'Hors style', sd.filter(([, r]) => r.drift).map(x => x[0]), 1),
    evDuel('Entrée', 'Sur le niveau', done.filter(t => t.tEntryType === 'Anticipation'), 'Après un signal', done.filter(t => t.tEntryType === 'Confirmation')), evDuel('Fiche', 'Express', done.filter(t => t.prepMode === 'express'), 'Complète', done.filter(t => t.prepMode === 'full'))
  ]), '<small>R moyen par position</small>'));
  setHtml($('evPt'), ptStatsHtml(done)); PT.L = done; ptAsk(done);
}
function evLines(L) {
  const W = 340, H = 168, Lm = 4, Rm = 46, T = 12, B = 20, n = L.length, X = i => Lm + (W - Lm - Rm) * (i + 1) / n, f = v => v.toFixed(1); let g = 0, b = 0; const G = [[0, 0]], K = [[0, 0]];
  L.forEach((t, i) => { if (jTone(t) === 'bad') { b += jR(t); } else g += jR(t); G.push([i + 1, g]); K.push([i + 1, b]); });
  const all = [...G, ...K].map(p => p[1]), lo = Math.min(-0.5, ...all), hi = Math.max(0.5, ...all), Y = v => T + (hi - v) / (hi - lo) * (H - T - B), x = i => i ? X(i - 1) : Lm, d = P => P.map(([i, v], j) => `${j ? 'L' : 'M'}${f(x(i))} ${f(Y(v))}`).join('');
  let yg = Y(g), yb = Y(b); if (Math.abs(yg - yb) < 17) { const m = (yg + yb) / 2, s = yg <= yb ? -1 : 1; yg = m + s * 8.5; yb = m - s * 8.5; }
  const has = K.some(p => p[1]), fr = t => new Date(closeTsOf(t)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), pk = evPick[0] === 'l' ? +evPick.slice(1) : -1, r1 = v => (v > 0.05 ? '+' : v < -0.05 ? '−' : '') + String(Math.abs(+v.toFixed(1))).replace('.', ',');
  return `<svg class="el" id="evLines" viewBox="0 0 ${W} ${H}" role="img" aria-label="Résultat cumulé : règles tenues ${rR(g)}, écarts ${rR(b)}"><line x1="0" x2="${W - Rm}" y1="${f(Y(0))}" y2="${f(Y(0))}"/><path class="fl" d="${d(G)}L${f(x(n))} ${f(Y(0))}L${Lm} ${f(Y(0))}Z"/>${has ? `<path class="bad" d="${d(K)}"/>` : ''}<path class="ok" d="${d(G)}"/><g id="evCur">${evCur(L, pk)}</g><text x="${W - Rm + 7}" y="${f(yg + 5)}" class="ok">${r1(g)}</text>${has ? `<text x="${W - Rm + 7}" y="${f(yb + 5)}" class="bad">${r1(b)}</text>` : ''}<text x="0" y="${H - 3}">${fr(L[0])}</text><text x="${W - Rm}" y="${H - 3}" text-anchor="end">${fr(L[n - 1])}</text></svg>`;
}
const evCur = (L, i) => i < 0 || !L[i] ? '' : `<line x1="${(4 + 290 * (i + 1) / L.length).toFixed(1)}" x2="${(4 + 290 * (i + 1) / L.length).toFixed(1)}" y1="6" y2="150" class="cu ${jTone(L[i])}"/>`;
function evLineCap() {
  const t = evPick[0] === 'l' && evSeq[+evPick.slice(1)];
  return t ? `<button type="button" class="jc-p" data-ev-t="${t.id}"><i class="jd-o ${jTone(t)}"></i><span><b>${esc(t.tInstrument || '—')} ${jArw(t.tDirection)} ${jRes(t)}</b><small>${jDayLab(dayOf(closeTsOf(t)))}, ${esc(jWord(t).replace(/^./, c => c.toLowerCase()))}</small></span>${hmIc('go')}</button>` : '<p class="ec-l"><span><i class="jd-o ok"></i>dans tes règles</span><span><i class="jd-o bad"></i>avec un écart</span></p>';
}
function evFacts(L, R, tot, prev) {
  const n = R.length, W = R.filter(r => r > 0.02), Lo = R.filter(r => r < -0.02), a = L => L.length ? L.reduce((x, y) => x + y, 0) / L.length : 0, aw = a(W), al = -a(Lo), mx = Math.max(aw, al, 0.1); let c = 0, pk = 0, dd = 0; R.forEach(r => { c += r; pk = Math.max(pk, c); dd = Math.min(dd, c - pk); });
  const pnl = L.reduce((x, t) => x + (Number(t.close.pnl) || 0), 0), pp = prev.reduce((x, t) => x + (Number(t.close.pnl) || 0), 0), f1 = v => String(+v.toFixed(1)).replace('.', ','), clean = L.filter(t => jTone(t) === 'ok' && jUp(t) < 0).length, luck = L.filter(t => jTone(t) === 'bad' && jUp(t) > 0).length;
  const d10 = Math.round(10 * W.length / n);
  const pR = prev.map(jR).filter(Number.isFinite), pT = pR.reduce((x, y) => x + y, 0), nW = L.filter(t => jTone(t) === 'wait').length; /* total, et la période d'avant : visibles même quand les montants sont masqués */
  const tS = [ePer && pR.length ? `contre ${rR(pT)} les ${ePer} jours d’avant (${plur(pR.length, 'position')})` : `en ${plur(n, 'position')}`, nW ? `${plur(nW, 'bilan')} à faire : compté${nW > 1 ? 's' : ''} avec tes règles en attendant` : ''].filter(Boolean);
  return `<div class="ef"><div class="ef-w ef-t"><small>Au total</small><b>${rR(tot)}</b>${tS.map(x => `<span>${x}</span>`).join('')}</div><div><small>En moyenne</small><b>${rR(tot / n)}</b><span>par position</span></div>
    <div><small>Gagnantes</small><b>${evN(W.length, n)}</b><span class="ef-d">${Array.from({ length: 10 }, (_, i) => `<i class="${i < d10 ? 'on' : ''}"></i>`).join('')}</span></div>
    <div class="ef-w"><small>Un gain moyen, une perte moyenne</small><p><i style="width:${Math.round(100 * aw / mx)}%"></i><b>${W.length ? rR(aw) : '—'}</b></p><p><i class="l" style="width:${Math.round(100 * al / mx)}%"></i><b>${Lo.length ? rR(-al) : '—'}</b></p>${W.length && Lo.length ? `<span>${aw >= al ? `Tes gains sont ${f1(aw / al)} fois plus gros que tes pertes.` : `Il te faut plus de ${Math.round(100 * al / (aw + al))} % de gagnantes pour rester positif.`}</span>` : ''}</div>
    <div><small>Pire creux</small><b>${dd < -0.05 ? rR(dd) : '0 R'}</b><span>depuis un sommet</span></div>
    <div><small>Pertes propres</small><b>${clean}</b><span>${luck ? `et ${luck} gain${luck > 1 ? 's' : ''} de chance` : 'le coût du métier'}</span></div>
    ${money() ? `<div class="ef-w"><small>En argent</small><b>${sg(+pnl.toFixed(0))} ${cuS()}</b><span>${ePer ? `période d’avant : ${sg(+pp.toFixed(0))} ${cuS()}` : 'depuis le début'}</span></div>` : ''}</div>`;
}
function evResLanes(done, PE, from) {
  const E = done.filter(t => ['manual', 'trail', 'be'].includes(t.exitm?.how)).map(t => exitCalc(emCtxT(t), t.exitm).diffR).filter(Number.isFinite), net = E.reduce((a, b) => a + b, 0), has = done.some(t => t.exitm && t.exitm.how);
  setHtml($('eExit'), has ? exitStatsHtml(done) : '');
  evLane('exit', 'exit', 'blue', has ? 'Tes sorties' : '', !E.length ? 'Stops, objectifs, break even' : Math.abs(net) < 0.05 ? 'Sortir à la main n’a rien changé' : `Sortir à la main t’a ${net > 0 ? 'rapporté' : 'coûté'} ${rR(Math.abs(net)).replace('+', '')}`);
  const base = num(settings.acctBase), ex = base > 0 ? done.map(t => 100 * riskAtEntry(t) / base).filter(v => v > 0).sort((a, b) => a - b) : [];
  setHtml($('eExpo'), done.length ? expoHtml(done) : ''); evLane('expo', 'gauge', 'blue', done.length ? 'Ton exposition' : '', ex.length ? `D’habitude ${ex[Math.floor(ex.length / 2)].toFixed(2).replace('.', ',')} % du compte par position` : 'Ce que tu exposes par position');
  renderTrail(); evLane('trail', 'stairs', 'blue', trades.some(isClosed) ? 'Et avec un stop suiveur ?' : '', 'Tes positions rejouées avec cTrader');
  const SK = skipped.filter(t => !ePer || toTs(t.skip.at) >= from), pn = trades.filter(t => t.source !== 'retro' && (!ePer || toTs(t.created || t.tDate) >= from)).length, by = SKIP_R.map(([k]) => [skipL(k), SK.filter(t => t.skip.reason === k).length, k]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), wise = SK.filter(t => DISC_SKIP.includes(t.skip.reason)).length;
  setHtml($('eCmp'), SK.length ? `<div class="jz">${by.map(([l, n, k]) => `<div><span>${esc(l)}</span><i><u class="${DISC_SKIP.includes(k) ? 'ok' : ''}" style="width:${Math.round(100 * n / by[0][1])}%"></u></i><b>${n}</b></div>`).join('')}</div><p class="en">En vert : renoncer était la bonne décision. En gris : une hésitation ou une entrée manquée.</p>${(F => F.length ? `<p class="en"><b>La peur t’a fait laisser ${plur(F.length, 'fiche')}</b>, dont ${F.filter(sitGreen).length} au feu vert.</p>` : '')(SK.filter(t => t.skip.reason === 'fear'))}` : '');
  evLane('skip', 'skip', 'green', SK.length ? 'Positions pas prises' : '', `${SK.length} sur ${plur(SK.length + pn, 'fiche')}${wise ? `, dont ${wise} par discipline` : ''}`);
  const fx = fxStatsHtml(); setHtml($('eFx'), fx); evLane('fx', 'read', 'violet', fx ? 'Tes faits du graphique' : '', 'Ce que valent tes éléments d’entrée');
}

/* ---------- 4. Mental ---------- */
/* ce que la position t'a fait : l'état noté à la clôture, face à celui de l'entrée */
function evAfter(done) {
  const E = done.filter(t => ['calm', 'tense', 'hot'].includes(t.close.emo)); if (E.length < 3) return '';
  const up = E.filter(t => stateOf(t) === 'calm' && t.close.emo !== 'calm'), inC = E.filter(t => stateOf(t) === 'calm').length, ko = E.filter(t => t.close.emo !== 'calm');
  return evSec('En sortant', `<div class="ev-c">${evRow('ea', 'Sorti calme', E.length - ko.length, E.length, { list: ko })}${up.length ? evRow('eb', 'Entré calme, sorti tendu ou chaud', up.length, inC, { list: up, cls: 'bad' }) : ''}</div>`);
}
function evMental(PE, done, from) {
  const tag = (D, get) => D.map(([k, l, tn]) => { const A = PE.filter(t => get(t).includes(k)), C = A.filter(isClosed); return { l: String(l).replace(/^[^\wÀ-ÿ]+/, ''), n: A.length, tn, avg: C.length >= CMP_MIN ? evAvg(C) : NaN, L: A }; }).filter(x => x.n).sort((a, b) => b.n - a.n);
  const E = tag(SELF, selfTrue), G = tag(SELFG, t => t.tSelfG || []), neg = L => L.filter(x => x.tn === 'neg').sort((a, b) => (Number.isFinite(a.avg) ? a.avg : 1e9) - (Number.isFinite(b.avg) ? b.avg : 1e9) || b.n - a.n)[0], e = neg(E), g = neg(G);
  const st = [['calm', 'Calme'], ['tense', 'Tendu'], ['hot', 'Chaud']].map(([k, l]) => ({ k, l, ...evCnt(done.filter(t => stateOf(t) === k)) })), sn = st.reduce((a, x) => a + x.n, 0), calm = st[0], off = { n: st[1].n + st[2].n, ok: st[1].ok + st[2].ok };
  const none = !E.length && !G.length && !sn, low = s => s.replace(/^./, c => c.toLowerCase());
  const h = none ? 'Ton état d’esprit n’est pas encore noté' : e || g ? `Ce qui te pilote : ${low((e || g).l)}${e && g && e.l !== g.l ? `, puis ${low(g.l)}` : ''}` : 'Aucune émotion ne t’a piloté';
  const s = none ? 'Dis comment tu te sens en entrant : tes règles et ton humeur se liront ensemble.' : e || g ? [e ? `${low(e.l)} ${e.n} fois en entrant` : '', g ? `${low(g.l)} ${g.n} fois en position` : ''].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) + '.' : 'Tu as suivi ton plan, avec patience.';
  setHtml($('evMTop'), evHead(esc(h), esc(s)) + (none ? `<button type="button" class="ew-go ev-em" data-ev-act>${hmIc('temp')}Dire comment je suis, là</button>` : '') + (sn >= 3 ? evSec('Ton état et tes règles', `<div class="ev-c"><div class="em-g">${st.map(x => `<div class="${x.n ? '' : 'z'}"><i>${x.n ? `<u style="height:${100 * x.ok / x.n}%"></u>` : ''}</i><b>${x.l}</b><span>${x.n ? evN(x.ok, x.n) : 'jamais'}</span></div>`).join('')}</div>${calm.n >= 3 && off.n >= 3 ? `<p class="en">${hmNb(`Calme, tu tiens tes règles à ${evPc(calm.ok, calm.n)} %. Tendu ou chaud, à ${evPc(off.ok, off.n)} %.`)}</p>` : ''}</div>`) : '') + evAfter(done));
  const rows = (L, p) => { const mx = Math.max(...L.map(x => x.n)); return `<div class="ev-c">${L.slice(0, 6).map((x, i) => evRow(p + i, esc(x.l), x.n, mx, { cls: x.tn === 'neg' ? 'bad' : x.tn === 'pos' ? 'ok' : 'neu', txt: `${x.n} fois${Number.isFinite(x.avg) ? `, ${rR(x.avg)}` : ''}`, list: x.L })).join('')}</div>`; };
  const nE = ['dominated', 'revenge', 'fomo', 'impatience', 'bored', 'quickgain'], pE = ['control', 'patient', 'plan'], nG = ['greed', 'ego', 'fear', 'hope', 'stubborn', 'panic', 'impatience'], pG = ['discipline', 'cool', 'patience'], hs = (A, L) => A.some(k => L.includes(k));
  setHtml($('eMind'), nvEvoHtml(ePer) + cwEvoHtml(PE) + (E.length ? evSec('Ce qui te fait entrer', rows(E, 'me')) : '') + (G.length ? evSec('Ce qui te guide en position', rows(G, 'mg')) : '') + evSec('Émotion ou maîtrise', evDuels([
    evDuel('En entrant', 'Maîtrise', done.filter(t => hs(selfTrue(t), pE) && !hs(selfTrue(t), nE)), 'Émotion', done.filter(t => hs(selfTrue(t), nE)), 1), evDuel('En position', 'Discipline', done.filter(t => hs(t.tSelfG || [], pG) && !hs(t.tSelfG || [], nG)), 'Émotion', done.filter(t => hs(t.tSelfG || [], nG)), 1)]), '<small>R moyen par position</small>')
    + (() => { const P = PRIDE.map(([k]) => { const L = done.filter(t => t.close.pride?.[k]); return { l: ({ entry: 'Ton entrée', flow: 'Le déroulé', secure: 'La protection du gain', exit: 'Ta sortie', risk: 'Ton risque' })[k], n: L.length, g: L.filter(t => t.close.pride[k] === 'good').length, b: L.filter(t => t.close.pride[k] === 'bad') }; }).filter(x => x.n); return P.length ? evSec('Ce dont tu es fier', `<div class="ev-c">${P.sort((a, b) => b.g / b.n - a.g / a.n).map((x, i) => evRow('pr' + i, x.l, x.g, x.n, { cls: 'neu', list: x.b })).join('')}</div>`) : ''; })());
  const cq = trades.filter(t => t.cold && !t.cold.skip && (t.cold.claims || []).length), tot = cq.reduce((a, t) => a + t.cold.claims.length, 0), wr = cq.reduce((a, t) => a + (t.cold.wrong || []).length, 0);
  setHtml($('eCold'), cq.length >= 3 ? coldMindHtml() : ''); evLane('cold', 'mirror', 'violet', cq.length >= 3 ? 'Ta lucidité à chaud' : '', `${evPc(tot - wr, tot)} % de tes déclarations tiennent le lendemain`);
  { const M = msgEvoHtml(), A = agEvo(); setHtml($('eMsg'), M.html); evLane('msg', 'loop', 'violet', M.html ? 'Ce qui te fait renoncer' : '', `${M.ok} fois sur ${M.n} après une phrase de l’appli`); { const F = fwEvo(); setHtml($('eFw'), F.html); evLane('fw', 'star', 'violet', 'Tes phrases', F.sub); } setHtml($('eAg'), A ? A.html : ''); evLane('ag', 'temp', 'grey', A ? 'Ton agitation avant d’entrer' : '', A ? esc(A.sub) : ''); }
  const aP = acts.filter(a => !ePer || toTs(a.date) >= from), T = TAGS.map(t => [String((TAG_UI[t] || [, t])[1]).replace(/^[^\wÀ-ÿ]+/, ''), aP.filter(a => (a.triggers || []).includes(t)).length, t]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  setHtml($('eTrig'), T.length ? `<div class="jz">${T.slice(0, 8).map(([l, n, k]) => `<div><span>${esc(l)}</span><i><u class="${TRIG_RISK.includes(k) ? 'bad' : ''}" style="width:${Math.round(100 * n / T[0][1])}%"></u></i><b>${n}</b></div>`).join('')}</div>` : ''); evLane('trig', 'temp', 'amber', T.length ? 'Tes déclencheurs' : '', T.length ? `Le plus fréquent : ${esc(T[0][0].toLowerCase())}` : '');
  const H = [['yes', 'Franc'], ['half', 'À moitié'], ['no', 'Tu te mentais']].map(([k, l]) => [l, PE.filter(t => t.tHonest === k).length]), hn = H.reduce((a, x) => a + x[1], 0), RP = PE.filter(t => t.source === 'retro' && t.tPrep), rp = [['thought', 'Réfléchie'], ['mixed', 'Au feeling'], ['impulse', 'Impulsive']].map(([k, l]) => [l, RP.filter(t => t.tPrep === k).length]);
  const bars = L => { const m = Math.max(1, ...L.map(x => x[1])); return `<div class="jz">${L.map(([l, n], i) => `<div><span>${l}</span><i><u class="${i === 2 ? 'bad' : i ? '' : 'ok'}" style="width:${Math.round(100 * n / m)}%"></u></i><b>${n}</b></div>`).join('')}</div>`; };
  setHtml($('eHon'), (hn ? bars(H) : '') + (RP.length ? `${hn ? '<p class="en"><b>Tes entrées sans fiche</b></p>' : ''}${bars(rp)}` : '')); evLane('hon', 'loop', 'grey', hn || RP.length ? 'Ton honnêteté' : '', hn ? `Franc avec toi-même ${evN(H[0][1], hn)}` : 'Tes entrées sans fiche');
}

/* ---------- assemblage ---------- */
function renderEvolution() {
  evKey = evKeyNow(); const now = Date.now(), D = 864e5, from = now - ePer * D, cl = trades.filter(isClosed);
  const done = cl.filter(t => !ePer || closeTsOf(t) >= from).sort((a, b) => closeTsOf(a) - closeTsOf(b)), prev = ePer ? cl.filter(t => closeTsOf(t) >= from - ePer * D && closeTsOf(t) < from) : [];
  const PE = trades.filter(t => isExec(t) && (!ePer || execTsOf(t) >= from)); /* règles et mental : date d'entrée ; résultats : date de clôture */
  evLists = {}; if ((evPick[0] === 'l' && !done.length)) evPick = '';
  evBilan(done, prev, from);
  evRules(PE, done); setHtml($('eCal'), discCalHtml()); evResults(done, prev); setHtml($('evPg'), pgEvo()); ftRender(); ftLook(); evResLanes(done, PE, from); evMental(PE, done, from);
}
function setETab(k) {
  const was = $('eTabs').querySelector('.on')?.dataset.etab;
  $('eTabs').querySelectorAll('[data-etab]').forEach(x => { x.classList.toggle('on', x.dataset.etab === k); x.setAttribute('aria-pressed', x.dataset.etab === k); });
  if (k === 'stats') requestAnimationFrame(() => ptAsk(PT.L));
  $('evolution').querySelectorAll('.epanel').forEach(x => x.classList.toggle('on', x.dataset.pe === k));
  if (was !== k) scrollTo(0, 0);
  if (k === 'stats') ftLook();
}
function goCommit() { go('evolution'); setETab('week'); setTimeout(() => $('evCommit').scrollIntoView({ behavior: 'smooth', block: 'center' }), 80); }

/* ---------- gestes ---------- */
$('eTabs').querySelectorAll('[data-etab]').forEach(b => { b.innerHTML = `${hmIc({ week: 'slope', disc: 'shield', stats: 'coin', mind: 'mind' }[b.dataset.etab])}<span>${b.textContent}</span>`; });
$('eTabs').onclick = e => { const b = e.target.closest('[data-etab]'); if (b) { ordVib(8); setETab(b.dataset.etab); } };
$('ePer').onclick = e => {
  const b = e.target.closest('[data-days]'); if (!b) return; ordVib(8);
  ePer = Number(b.dataset.days); evPick = ''; evOpen = {}; $('ePer').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); renderEvolution();
};
$('evolution').addEventListener('click', async e => {
  const q = s => e.target.closest(s); let b;
  if ((b = q('[data-ev-lane]'))) { ordVib(8); const k = b.dataset.evLane, el = $('ev-' + k); evLanes[k] = !evLanes[k]; el.classList.toggle('open', evLanes[k]); el.querySelector('.hl-w').inert = !evLanes[k]; b.setAttribute('aria-expanded', evLanes[k]); return; }
  if ((b = q('.jq [data-v]'))) { const w = b.closest('.jq'); if (!w.classList.contains('busy')) { b.classList.add('on'); await jPlanSave(w.dataset.jq, b.dataset.v, w); } return; }
  if ((b = q('.ev-l [data-t],[data-ev-t]'))) { const id = b.dataset.t || b.dataset.evT, L = b.closest('.ev-l'); go('journal'); if (L) jIds = [...L.querySelectorAll('[data-t]')].map(x => x.dataset.t); showT(id); return; }
  if (q('[data-ev-act]')) { ordVib(8); goAct('now'); return; }
  if (q('[data-ev-wk]')) { ordVib(8); evOpen.wk = !evOpen.wk; setHtml($('evCap'), evSlopeCap()); setHtml($('evWk'), evWk()); if (evOpen.wk) flAfter(evSeeWk, 60, 0); return; }
  if ((b = q('[data-ev-open]'))) { ordVib(8); const k = b.dataset.evOpen; evOpen[k] = !evOpen[k]; renderEvolution(); return; }
  if ((b = q('[data-cm]'))) { $('cmRules').querySelectorAll('[data-cm]').forEach(x => x.classList.toggle('on', x === b)); return; }
  if (q('#weekSave')) evCommitSave();
});
/* les deux graphiques se parcourent au doigt */
{
  let on = '';
  const at = (e, bas) => {
    const el = $(on === 'b' ? 'evSlope' : 'evLines'); if (!el) return; const r = el.getBoundingClientRect(), n = on === 'b' ? evB.length : evSeq.length, x = on === 'b' ? (e.clientX - r.left) / r.width : ((e.clientX - r.left) / r.width * 340 - 4) / 290, i = Math.max(0, Math.min(n - 1, on === 'b' ? Math.floor(x * n) : Math.round(x * n) - 1)), k = on + i;
    if (evPick === k && !(bas && on === 'b')) return; evPick = evPick === k ? '' : k; ordVib(4); /* retoucher la même barre la relâche */
    if (on === 'b') { el.querySelectorAll('.es-c').forEach((c, j) => c.classList.toggle('on', j === i && !!evPick)); setHtml($('evCap'), evSlopeCap()); setHtml($('evWk'), evWk()); } else { $('evCur').innerHTML = evCur(evSeq, i); setHtml($('evCap2'), evLineCap()); }
  };
  /* rien au simple contact : un défilé qui part d'une barre ne la choisit pas et ne fait rien sauter. Glisser de côté parcourt, un appui bref choisit ou relâche. */
  let x0 = 0, glisse = false;
  $('evolution').addEventListener('pointerdown', e => { on = e.target.closest('#evSlope') ? 'b' : e.target.closest('#evLines') ? 'l' : ''; x0 = e.clientX; glisse = false; });
  $('evolution').addEventListener('pointermove', e => { if (on && (glisse || Math.abs(e.clientX - x0) > 8)) { glisse = true; at(e); } });
  $('evolution').addEventListener('pointerup', e => { if (on && !glisse) at(e, true); on = ''; });
  ['pointercancel', 'pointerleave'].forEach(k => $('evolution').addEventListener(k, () => { on = ''; }));
}
